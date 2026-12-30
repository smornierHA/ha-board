// Optional HA profile. No service call, vehicle command, geolocation or simulated fallback.
let linked=null,epoch=0,busy=false,pendingWrite=null,settingsAtRead='',zone='UTC',failure='',timer,disposed=false,denied=false;
const keys=['daily','manual','vacation','long_distance','pre','low','critical','recommend','vacLow','winter','capacity','efficiency'];
const prefs=()=>({...Object.fromEntries(keys.map(k=>[k,S.cfg[k]])),mode:S.mode,tariffs:S.tariffs,
  ...(S.notifySettings?{notifications:S.notifySettings}:{}),
  ...(S.delivery&&S.sendChoice!==S.delivery.enabled?{delivery:S.sendChoice}:{})});
function civil(ms){
  // Calendar projections group by local end date, even if the viewer is abroad.
  const bits=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',
    month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
    .formatToParts(ms).map(p=>[p.type,+p.value]));
  return Date.UTC(bits.year,bits.month-1,bits.day,bits.hour,bits.minute,bits.second);
}
function absolute(t){
  const guess=t-(civil(t)-t);
  const hits=[...new Set([-DAY,0,DAY].map(d=>t-(civil(guess+d)-(guess+d))).filter(ms=>civil(ms)===t))];
  if(hits.length!==1)throw Error('Heure locale ambiguë ou inexistante.');
  return hits[0];
}
function sample(key){
  const raw=runtime.readSensor(key);
  return raw!=null&&String(raw).trim()!==''&&Number.isFinite(+raw)?+raw:null;
}
function mapped(item,i){
  const q=item.quote,when=civil(Date.parse(item.start)),end=civil(Date.parse(item.end));
  const location=runtime.garage?garageLocation(item):item.location;
  const withheld=location!=='home'&&item.receipt_eur==null;
  return {id:i+1,reference:item.reference,revision:item.revision,when,end,
    mins:Math.max(1,Math.round(item.duration_seconds/60)),a:item.start_soc,b:item.end_soc,
    where:location,rate:location==='home'?q.tariff?.eur_per_kwh??null:null,kwh:item.metered_kwh??null,
    ticket:item.receipt_eur??null,eff:Math.round(item.efficiency*100),capacity:item.capacity_kwh,
    partial:item.partial,startUnconfirmed:item.start_unconfirmed,startConfirmed:item.start_confirmed,
    original:item.original,firstObserved:civil(Date.parse(item.first_observed??item.start)),
    rawStart:item.start,rawEnd:item.end,excluded:!!item.excluded,grid:q.grid_kwh,cash:withheld?null:q.euros,
    estimatedStart:!!item.start_estimated,declaredStart:!!item.declared_start,gaps:item.gaps?.length??0,
    declaredEnd:item.end_declared,approximateEnd:!!item.end_approximate,
    lastObserved:item.last_observed,observedEnd:item.observed_end_soc,
    terminalMissing:item.partial&&item.reason==='terminal_level_missing',
    cashKind:withheld?'À compléter':({receipt:'Justificatif',meter:'Sur compteur',estimated:'Estimé'})[q.cost_source]??'Indisponible',
    energyKind:q.grid_kwh==null?'Indisponible':item.metered_kwh!=null?'Compteur':'Estimée'};
}
function collectorNotice(d){
  if(!d)return 'Diagnostic indisponible';
  if(d.active===false||d.health==='stopped')return 'Collecte arrêtée';
  if(d.terminal_missing>0&&d.health==='review')return 'Fin de recharge à vérifier';
  if(d.health==='consolidating')return 'Fin en cours de consolidation';
  if(d.pending)return 'Actualisation en cours';
  if(d.health==='stale')return 'Données anciennes';
  if(d.health==='conflict'||d.health==='review')return 'Données à vérifier';
  if(d.health!=='listening'||d.active!==true||d.data_available!==true||d.missing_count!==0)
    return 'Données Renault incomplètes';
  return '';
}
function receive(data){
  if(!data?.entry_id||!data.report||!data.preferences||!Object.hasOwn(modes,data.preferences.mode))
    throw Error('Format du registre incompatible.');
  if(runtime.garage)data=garageDeclaredView(data);
  const p=data.preferences,r=data.report;
  zone=r.zone;
  S.admin=runtime.admin&&data.can_admin===true;
  S.notifySettings=S.admin&&p.notifications?structuredClone(p.notifications):null;
  const d=data.delivery;
  S.delivery=S.notifySettings&&d?.available===true&&typeof d.enabled==='boolean'&&Array.isArray(d.approved)?d:null;
  S.sendChoice=S.delivery?.enabled;
  S.alerts=S.admin?data.alerts:null;
  S.recipients=S.admin?data.recipients??[]:[];
  S.temperatures=S.admin?data.temperatures??[]:[];
  S.diagnostic=data.analysis;S.supervisionError=!!data.supervision_error;
  S.override=!!data.alerts?.override_start&&Date.parse(data.alerts.override_start)===Date.parse(r.live?.start);
  S.overriddenTarget=S.override?data.alerts.target:null;
  const now=civil(Date.now());
  day0=stamp(iso(now));
  S.cfg={...S.cfg,...Object.fromEntries(keys.map(k=>[k,p[k]]))};
  S.mode=p.mode;S.tariffs=p.tariffs.map(v=>({since:v.since,rate:v.rate}));
  const age=r.last_source?Math.floor((Date.now()-Date.parse(r.last_source))/minute):null;
  const notice=collectorNotice(data.diagnostics);
  const stale=!!notice||!Number.isFinite(age)||age<0||age>=10||data.error||['stale','conflict','unavailable'].includes(r.state);
  S.scene={notice,slope:data.forecast?.points_per_hour,historyIncomplete:!!data.diagnostics?.history_incomplete,
    age:age>=0?age:null,soc:r.last_soc,from:r.live?.start_soc,now,where:r.live?.location??'unknown',
    status:stale?'stale':r.state,range:sample('range_entity'),odometer:sample('odometer_entity'),
    temp:data.temperature_c??null,cable:stale?'À vérifier':({unplugged:'Débranchée',plugged:'Branchée'})[r.last_plug]??'Câble inconnu'};
  if(runtime.garage)readGarageScene(r,data.diagnostics);
  S.items=r.history.map(mapped);
  linked=data;failure='';settingsAtRead=JSON.stringify(prefs());
}
function linkedLive(){
  if(runtime.garage)return garageLive();
  const s=S.scene,l=linked.report.live,uncertain=s.status==='stale'||s.soc==null;
  const active=!uncertain&&!!l&&['charging','probable'].includes(s.status);
  const rate=s.where==='home'?rateAt(s.now):null;
  const rest=active?estimate(s.soc,target()):null;
  const f=linked.forecast;
  const future=active&&f&&target()===f.target&&Date.parse(f.eta)>Date.now();
  return {active,uncertain,hasSession:active,spent:active?l.quote.euros:null,grid:active?l.quote.grid_kwh:null,
    measured:l?.quote?.energy_source==='meter'||l?.metered_kwh!=null,partial:l?.partial||l?.start_unconfirmed,rest,rate,left:rate==null||rest==null?null:rate*rest,
    minutes:future?Math.ceil(f.minutes):null,eta:future?timeStr(civil(Date.parse(f.eta))):null,status:uncertain?(s.notice||'À vérifier'):({charging:'En charge',probable:'Charge probable',
      waiting:'En attente',unplugged:'Débranchée',idle:'Au repos'})[s.status]??'Non confirmé'};
}
function queueEntry(v,old){
  const operation=!old?'add':old.excluded!==v.excluded?(v.excluded?'exclude':'restore'):'edit';
  const data={operation};
  if(old){data.reference=old.reference;data.expected_revision=old.revision}
  if(operation==='add'||operation==='edit'){
    const f=data.fields={start_soc:v.a,end_soc:v.b,location:v.where,partial:v.partial,
      metered_kwh:v.kwh,receipt_eur:v.ticket};
    if(!old||old.startUnconfirmed&&!v.partial||Math.floor(v.when/minute)!==Math.floor(old.when/minute)||old.mins!==v.mins){
      let ms;
      try{ms=absolute(v.when)}catch(e){failure=e.message;return}
      const sameMinute=old&&Math.floor(old.when/minute)===Math.floor(v.when/minute);
      f.start=sameMinute?old.rawStart:new Date(ms).toISOString();
      f.end=old&&v.preserveEnd?old.rawEnd:new Date(Date.parse(f.start)+v.mins*minute).toISOString();
    }
  }
  pendingWrite={op:'session',data};
}
function syncView(){
  if(denied){
    // Keep the entire plan for an account outside the vehicle's access list.
    page=-1;runtime.showPlan(true);surface.classList.remove('widePlan');
    runtime.garage?.draw('','');
    $('#app').replaceChildren();panel.replaceChildren();$('#toast').hidden=true;
    return true;
  }
  if(failure||!linked){
    if(runtime.garage){renderGarage();return true}
    page=-1;runtime.showPlan(true);
    $('#app').innerHTML=`<section class="card">${title('Véhicule')}<p role="status">${esc(failure||'Lecture du registre local…')}</p>${failure?button('refresh','Relire le registre','soft wide'):''}</section>`;
    return true;
  }
  const dirty=settingsAtRead!==JSON.stringify(prefs());
  if((pendingWrite||dirty)&&(!S.admin||linked.diagnostics?.active===false)){
    pendingWrite=null;
    receive(linked);
    toast('Collecte arrêtée. Aucune modification enregistrée.');
    return false;
  }
  if(!busy&&(pendingWrite||dirty)){
    const req=pendingWrite??{op:'preferences',data:{revision:linked.revision,preferences:prefs()}};
    pendingWrite=null;
    refreshVehicle(true,req);
  }
  return false;
}
async function refreshVehicle(force=false,write=null){
  if(disposed||busy&&!write||(!force&&(drawer||root.activeElement?.id==='target')))return;
  const turn=++epoch;
  if(write){busy=true;surface.inert=true;panel.inert=true;surface.setAttribute('aria-busy','true')}
  let deadline;
  try{
    const entry_id=linked?.entry_id||runtime.entry;
    const message={type:'ev_collector/'+(write?.op??'view'),...(entry_id?{entry_id}:{}),...write?.data};
    const result=await Promise.race([runtime.call(message),new Promise((_,reject)=>{
      deadline=setTimeout(()=>reject(Error('timeout')),12000);
    })]);
    if(disposed||turn!==epoch||(!force&&(drawer||root.activeElement?.id==='target')))return;
    if(result.error)throw Error('État du registre non confirmé');
    if(entry_id&&result.entry_id!==entry_id)throw Error('Mauvais véhicule');
    const sentPreference=message.preferences?.delivery;
    if(sentPreference!==undefined&&result.delivery?.enabled!==sentPreference)
      throw Error('Envoi non confirmé');
    if(write?.op==='confirm_end'&&!garageEndRecorded(result.report,message))
      throw Error('Fin non confirmée dans le registre');
    const snapshot=runtime.garage&&!write&&runtime.reconciliation?await reconcileGarage(result):result;
    if(disposed||turn!==epoch||(!force&&(drawer||root.activeElement?.id==='target')))return;
    receive(snapshot);
    if(write){
      dismiss();
      toast(write.op!=='answer'?'Enregistré dans le registre local':
        result.alerts?.reply==='accepted'?'Objectif temporaire accepté. Aucun pilotage.':'Proposition expirée ou refusée.');
    }
  }catch(err){
    if(disposed||turn!==epoch)return;
    if(err?.code==='unauthorized'&&!write){denied=true;linked=null;clearInterval(timer)}
    failure=write?'Enregistrement non confirmé. Relire le registre avant toute nouvelle saisie.':
      'Registre inaccessible. Vérifier la connexion, les droits et le profil Maison.';
    if(drawer)dismiss();
  }finally{
    clearTimeout(deadline);
    if(!disposed&&turn===epoch){
      busy=false;surface.inert=false;panel.inert=false;surface.removeAttribute('aria-busy');
      if(force||failure||(!drawer&&root.activeElement?.id!=='target'))render();
    }
  }
}
function begin(){
  if(connected){render();refreshVehicle();timer=setInterval(()=>refreshVehicle(),30000)}
  return ()=>{disposed=true;clearInterval(timer);clearTimeout(toastTimer);if(panel.open)panel.close()};
}
