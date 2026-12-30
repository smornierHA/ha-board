// The transport already enforces access control. Never infer a charging site
// from a parked car or join historical fragments in the dashboard.
function garageLocation(row){
  if(row?.location==='public')return 'public';
  if(row?.location!=='home')return 'unknown';
  // Older registries only stored explicit, session-specific confirmations.
  return !Object.hasOwn(row,'location_source')||['zone','manual'].includes(row.location_source)?'home':'unknown';
}
// A previous collector can read a confirmed revision while still projecting
// the same old open frame. Never suppress a different or newer observation.
function garageDeclaredView(data){
  const {report:r,diagnostics:d}=data,l=r.live;
  if('session_status' in r||data.error||!l||d?.active!==true||d.pending||!r.live_conflict||
      r.tracking!=='delayed'||r.state!=='stale'||r.deferred?.length||r.conflicts?.length||
      Date.parse(l.last)!==Date.parse(r.last_source))return data;
  const ends=r.history.filter(v=>v.operation==='confirm_end'&&!v.excluded&&v.end_approximate&&
    Number.isFinite(v.end_soc)&&Number.isFinite(Date.parse(v.end_declared))&&
    Date.parse(v.first_observed)===Date.parse(l.start)&&Date.parse(v.last_observed)===Date.parse(l.last)&&
    Number(v.observed_end_soc)===l.end_soc&&Date.parse(v.end)>=Date.parse(l.last));
  if(ends.length!==1)return data;
  const row=ends[0],manual_end={end:row.end_declared,end_soc:row.end_soc,approximate:true};
  const analysis=data.analysis?.live?{...data.analysis,live:false,reason:row.reason,end:row.end,
    end_soc:row.end_soc,grid_kwh:row.quote.grid_kwh,euros:row.quote.euros}:data.analysis;
  return {...data,analysis,forecast:null,report:{...r,live:null,last_live:null,manual_end,
    session_status:'unplugged',can_confirm_end:false}};
}
function readGarageScene(r,d){
  const s=S.scene;
  // A local reception is not a newer battery measurement.
  const source=Date.parse(r.last_source),now=Date.now();
  const valid=Number.isFinite(source)&&source<=now+5000;
  const age=valid?Math.max(0,Math.floor((now-source)/minute)):null;
  const old=age>=10||d?.health==='stale'||r.state==='stale';
  const phase=r.session_status;
  const unavailable=phase?phase==='unavailable':r.tracking==='offline'||r.state==='unavailable';
  const l=r.live??((unavailable||phase==='waiting'||phase==='confirm_end')&&!r.manual_end?r.last_live:null);
  const manual=!l&&r.manual_end&&Number.isFinite(Date.parse(r.manual_end.end))?r.manual_end:null;
  const plugged=['plugged','plugged_waiting_for_charge'].includes(r.last_plug);
  const known=Number.isFinite(r.last_soc);
  const conflict=d?.active!==true||d.pending||['stopped','review','conflict','consolidating'].includes(d.health)||
    ['conflict','uncertain'].includes(r.state)||r.tracking==='uncertain';
  const parked=phase?!l&&['sleeping','unplugged'].includes(phase):
    old&&valid&&known&&!conflict&&!unavailable&&!l&&
      (r.tracking==='parked'||(!r.tracking&&r.last_plug==='unplugged'&&r.last_charge!=='charge_in_progress'));
  const delayed=phase?['waiting','confirm_end'].includes(phase):!unavailable&&!conflict&&known&&!parked&&valid&&
    (r.tracking==='delayed'||old&&plugged&&(!!r.live||r.last_charge==='charge_in_progress'));
  const fresh=!conflict&&!unavailable&&!parked&&!delayed&&!old&&valid&&known&&!s.notice;
  const notice=parked||fresh?'':unavailable?'Données Renault indisponibles. Dernier relevé conservé.':
    phase==='confirm_end'?'Fin à confirmer. Le dernier relevé ne prouve pas la fin de charge.':
    delayed?'Actualisation en attente. Les estimations datent du dernier relevé.':
    s.notice||'Mesure à vérifier. Les prévisions sont suspendues.';
  const current=manual?.end_soc??((unavailable||delayed||!known)?l?.end_soc??r.last_soc:r.last_soc);
  const last=(unavailable||delayed)&&l?.last?l.last:r.last_source;
  const sampled=Number.isFinite(Date.parse(last))?last:null;
  Object.assign(s,{parked,delayed,unavailable,fresh,notice,sampled,phase,manual,
    received:sampled===r.last_source&&Number.isFinite(Date.parse(r.last_received))?r.last_received:null,
    age:sampled?Math.max(0,Math.floor((now-Date.parse(sampled))/minute)):null,
    soc:Number.isFinite(current)?current:null,from:l?.start_soc,where:garageLocation(l),
    status:parked?phase??'parked':fresh?r.state:'stale',
    cable:manual?'Débranchée (confirmée)':phase==='unplugged'?'Débranchée':
      unavailable||conflict||delayed?'À vérifier':plugged?'Branchée':r.last_plug==='unplugged'?'Débranchée':'Câble inconnu'});
}
function garageLive(){
  const s=S.scene,r=linked.report,d=linked.diagnostics;
  const l=r.live??((s.unavailable||s.delayed)&&!r.manual_end?r.last_live:null);
  const uncertain=!s.fresh&&!s.parked;
  const active=s.fresh&&!!l&&['charging','probable'].includes(s.status);
  const hasSession=!!l&&(s.phase!=null||active||s.delayed||s.unavailable);
  const canConfirm=!!(S.admin&&r.live?.start&&!l?.readonly_bridge&&l?.location==='unknown'&&
    (active||s.delayed&&s.age<240&&r.tracking==='delayed')&&d?.active&&!d.pending&&
    ['listening','stale','delayed'].includes(d.health)&&
    (r.tracking==null||['charging','delayed'].includes(r.tracking)));
  const rate=s.where==='home'&&hasSession?
    rateAt((s.unavailable||s.delayed)&&s.sampled?instantLocal(s.sampled):s.now):null;
  const q=l?.quote, measured=q?.energy_source==='meter'||l?.metered_kwh!=null;
  const grid=hasSession?q?.grid_kwh??null:null;
  const spent=hasSession&&s.where==='home'?q?.euros??null:null;
  const rest=s.soc==null||uncertain&&!s.delayed&&!s.unavailable?null:estimate(s.soc,target());
  const left=rest!=null&&rate!=null?rest*rate:null;
  const f=linked.forecast;
  const future=active&&f&&target()===f.target&&Date.parse(f.eta)>Date.now();
  const status=s.unavailable?'Renault indisponible':s.manual||s.phase==='unplugged'?'Débranchée':
    s.parked?'En veille':s.phase==='confirm_end'?'Fin à confirmer':s.delayed?'Actualisation en attente':
    uncertain?'À vérifier':({charging:'En charge',probable:'Charge probable',waiting:'En attente',
      unplugged:'Débranchée',idle:'Au repos'})[s.status]??'Non confirmé';
  return {active,uncertain,hasSession,canConfirm,session:l,spent,grid,rest,rate,left,status,measured,
    estimatedStart:!!l?.start_estimated,partial:!!(l?.partial||l?.start_unconfirmed),
    total:spent!=null&&left!=null?spent+left:null,
    minutes:future?Math.ceil(f.minutes):null,eta:future?timeStr(civil(Date.parse(f.eta))):null};
}
function garageOverlap(x){
  const start=Date.parse(x.session?.declared_start??x.session?.start);
  const last=Date.parse(x.session?.last??S.scene.sampled);
  // A cached session that has already closed must not re-enter the cumulative amount.
  return x.hasSession&&S.items.some(v=>!v.excluded&&!v.partial&&
    (Date.parse(v.rawStart)===start||Date.parse(v.rawStart)<last&&Date.parse(v.rawEnd)>start));
}
// One read-only row projected from the collector. No local copy, no editable
// duplicate and no cut-off at midnight. Closed statistics use only S.items.
function garageOpenRow(){
  const s=S.scene,x=live(),l=x.session;
  if(!x.hasSession||garageOverlap(x))return null;
  const first=Date.parse(l.declared_start??l.start);
  if(!Number.isFinite(first))return null;
  const state=s.phase==='confirm_end'?'Fin à confirmer':x.active?'En cours':'En attente de nouvelles données';
  return {when:civil(first),where:s.where,a:l.start_soc,b:l.end_soc??s.soc,
    state:state+(x.estimatedStart?' · Départ estimé':''),grid:x.grid,cash:x.spent,
    energyKind:x.grid==null?'Indisponible':x.measured?'Compteur':'Estimée',
    cashKind:x.spent==null?'Indisponible':x.measured?'Calculé · provisoire':'Estimé · provisoire'};
}
function garageMonth(x){
  const r=report('month',0,'all');
  const payable=r.selected.filter(v=>v.cash!=null);
  const pending=r.unknown+r.list.filter(v=>v.partial&&!v.excluded).length;
  const [a,b]=interval('month',0);
  const last=Date.parse(x.session?.last??S.scene.sampled);
  const overlap=garageOverlap(x);
  const include=x.hasSession&&!overlap&&Number.isFinite(last)&&civil(last)>=a&&civil(last)<b;
  const current=include?x.spent:null;
  const total=current==null?r.cash:(r.cash??0)+current;
  const source=payable.every(v=>v.ticket!=null)?'Justificatifs':
    payable.every(v=>v.kwh!=null&&v.ticket==null)?'Compteur':
    payable.every(v=>v.kwh==null&&v.ticket==null)?'Estimé':'Mixte';
  return {closed:r.cash,count:payable.length,total,source,pending,include,current,overlap};
}
function garageDate(s){
  if(!s.sampled)return 'Heure du relevé inconnue';
  const t=instantLocal(s.sampled);
  return iso(t)===iso(s.now)?timeStr(t):timed(t);
}
function garageTime(when){
  if(!when)return '—';
  const t=instantLocal(when);
  return (iso(t)===iso(S.scene.now)?'':dateStr(t)+' · ')+new Date(t).toISOString().slice(11,19);
}
function garageReason(x){
  const s=S.scene;
  if(!x.hasSession){
    if(s.manual)return 'Débranchement confirmé le '+timed(s.manual.end)+(s.manual.approximate?' environ':'')+
      ' · '+s.manual.end_soc+' %.';
    if(s.delayed)return 'Dernière charge signalée. Le registre ne permet pas de relier les relevés. Vérifier les sessions dans Coûts.';
    if(s.unavailable)return 'Aucune recharge récente dans le registre. Attendre la prochaine mesure Renault.';
    if(x.uncertain)return 'Session non confirmée. Ouvrir le diagnostic de recharge.';
    return 'Aucune recharge en cours.';
  }
  if(s.where==='public')return 'Borne publique. Ajouter le justificatif dans Coûts en fin de recharge.';
  if(s.where==='unknown'){
    if(x.canConfirm)return 'Confirmer le lieu de cette recharge pour calculer son coût.';
    if(!S.admin)return 'Lieu inconnu. Un administrateur peut confirmer cette recharge.';
    if(x.session.readonly_bridge)return 'Lieu incertain. Suivi en lecture seule. Confirmer le lieu dans l’historique après la recharge.';
    return 'Lieu inconnu. Confirmer après actualisation ou dans l’historique en fin de recharge.';
  }
  if(x.grid==null)return 'Énergie inconnue. Compléter les niveaux ou le compteur dans l’historique après la recharge.';
  if(x.rate==null||x.spent==null)return 'Tarif absent ou modifié en cours de recharge. Vérifier les dates dans Tarifs et rendement.';
  return '';
}
function garagePlace(){
  const x=live();
  const finish=garageMayFinish(x)?button('confirm-end','Confirmer la fin de recharge','primary wide'):'';
  if(!x.canConfirm)return finish;
  const token='data-start="'+esc(x.session.start)+'"';
  return '<div class="twocol siteChoice">'+button('place:home','Domicile','soft',token)+
    button('place:public','Borne publique','soft',token)+'</div>'+finish;
}
function garageMayFinish(x){
  const {diagnostics:d,report:r}=linked,l=x.session;
  return S.admin&&!busy&&d?.active===true&&!d.pending&&r.can_confirm_end===true&&
    x.hasSession&&!x.active&&!l.readonly_bridge&&!garageOverlap(x)&&
    Number.isFinite(Date.parse(l.start))&&Number.isFinite(Date.parse(l.last));
}
function garageEndPanel(){
  const x=live(),l=x.session;
  if(!garageMayFinish(x))return;
  openPanel('confirm-end','Confirmer la fin de recharge',
    '<p class="muted">Dernier relevé le '+timed(l.last)+' · '+(l.end_soc??'—')+
    ' %. Le silence de Renault ne suffit pas à clôturer la recharge.</p>'+
    '<form id="confirmEndForm" data-start="'+esc(l.start)+'" data-last="'+esc(l.last)+'">'+
    '<div class="fields">'+dateField('date','Date de fin',iso(instantLocal(l.last)))+
    dateField('time','Heure approximative','','time')+field('end_soc','Niveau final (%)','',0,100,1)+'</div>'+
    '<p class="muted">Heure locale du domicile ('+esc(zone)+'). Les relevés d’origine restent accessibles. '+
    'Aucune commande au véhicule.</p>'+
    '<label class="check"><input type="checkbox" name="unplugged" required>Je confirme avoir débranché le véhicule.</label>'+
    submit('Enregistrer la fin de recharge')+'</form>');
}
function garageEndRequest(form,data){
  const x=live(),l=x.session;
  if(!garageMayFinish(x)||form.dataset.start!==l.start||form.dataset.last!==l.last)
    throw Error('La session a changé. Relisez le registre avant de confirmer.');
  if(!data.unplugged||!data.time||!data.date||!data.end_soc)throw Error('Confirmez le débranchement et renseignez la fin.');
  const soc=Number(data.end_soc);
  if(!Number.isInteger(soc)||soc<0||soc>100||soc<(l.end_soc??l.start_soc??0))
    throw Error('Vérifiez le niveau final par rapport au dernier relevé.');
  let end;
  try{end=absolute(stamp(data.date,data.time))}catch{throw Error('Heure locale ambiguë ou inexistante.')}
  if(end>Date.now()||end<Math.floor(Date.parse(l.last)/minute)*minute)
    throw Error('La fin doit se situer entre le dernier relevé à la minute près et maintenant.');
  return {op:'confirm_end',data:{start:l.start,last:l.last,end:new Date(end).toISOString(),end_soc:soc}};
}
function garageSaveEnd(form,data,fail){
  try{pendingWrite=garageEndRequest(form,data)}catch(e){return fail(e.message)}
  render();
}
function garageEndRecorded(r,request){
  const first=Date.parse(request.start),same=v=>Date.parse(v)===first;
  return !same(r?.live?.start)&&!same(r?.last_live?.start)&&r?.history?.filter(row=>
    !row.excluded&&(same(row.first_observed)||same(row.start)||same(row.reference))&&
    Date.parse(row.end_declared)===Date.parse(request.end)&&row.end_soc===request.end_soc).length===1;
}
function garageMonthInfo(m){
  const parts=[];
  if(m.closed!=null)parts.push(m.count+' terminée'+(m.count>1?'s':'')+' · '+money(m.closed)+' ('+m.source.toLowerCase()+')');
  else parts.push('Aucune recharge terminée chiffrée');
  if(m.include)parts.push(m.current==null?'En cours non chiffrée':'En cours '+money(m.current)+' (provisoire)');
  if(m.pending)parts.push(m.pending+' à vérifier dans Coûts');
  if(m.overlap)parts.push('Chevauchement à vérifier. Recharge en cours exclue du cumul.');
  return parts.join(' · ');
}
function garageCosts(){
  const s=S.scene,x=live(),m=garageMonth(x);
  const unit=(act,label,value,note)=>button(act,'<span>'+label+'</span><b>'+value+'</b><small>'+note+'</small>');
  const spent=x.spent!=null?money(x.spent):x.grid!=null?energy(x.grid):'—';
  const origin=x.measured?'Compteur':x.partial?'Partie estimée':'Estimation';
  const remain=x.left!=null?money(x.left):x.rest!=null?energy(x.rest):'—';
  const missing=s.where==='unknown'&&x.hasSession?'Lieu à préciser':s.where==='public'?'Borne publique':'À vérifier';
  const projection=x.total==null?'':(x.partial?'Du premier relevé à ':'Total estimé à ')+target()+' % · '+money(x.total);
  const reason=garageReason(x);
  const hint=x.grid!=null?energy(x.grid)+(x.measured?' mesurés':' estimés')+' · Provisoire':'';
  const line=[hint,projection].filter(Boolean).join(' · ');
  const interim=x.session?.readonly_bridge?'Départ déclaré à '+garageTime(x.session.declared_start).slice(0,5)+' · '+x.session.start_soc+
    ' % estimés · '+x.session.fragment_count+' fragments rapprochés en lecture seule. '+
    (s.soc>=target()?'Objectif atteint au dernier relevé.':s.soc>=threshold()?'Seuil de préalerte atteint.':''):'';
  return '<section class="summaryCost" aria-label="Coûts de recharge">'+
    unit('details','En cours',spent,x.grid!=null?origin:x.hasSession?missing:s.delayed?'En attente':'Aucune')+
    unit('simulate-rest','Reste à '+target()+' %',remain,x.rest!=null?'Estimation':'Niveau inconnu')+
    unit('page:3','Ce mois-ci',money(m.total),m.current!=null?'Provisoire':m.closed!=null?m.source:m.pending?'À vérifier':'Aucune clôturée')+
    '</section><div class="costNotes">'+(line?'<span class="costTarget">'+line+'</span>':'')+
    '<span>'+garageMonthInfo(m)+'</span>'+(interim?'<span>'+interim+'</span>':'')+
    (reason?'<span>'+reason+'</span>':'')+'</div>';
}
// Match the declared end only to its own retained revision. The site belongs
// to this past session, never to the vehicle's current location or tariff.
function garageConfirmedRow(){
  const m=S.scene.manual;
  if(!Number.isFinite(m?.end_soc))return null;
  const matches=S.items.filter(v=>!v.excluded&&v.b===m.end_soc&&Date.parse(v.declaredEnd)===Date.parse(m.end));
  return matches.length===1?matches[0]:null;
}
function garageSessionCard(){
  const s=S.scene,x=live(),reason=garageReason(x);
  const where=x.hasSession?s.where:garageConfirmedRow()?.where;
  const site=where&&(x.hasSession||where!=='unknown')?' · '+place[where]:'';
  const details=x.hasSession?'<div class="twocol">'+
    pair(x.measured?'Coût sur compteur':'Coût estimé',money(x.spent),energy(x.grid)+(x.grid==null?'':x.measured?' mesurés':' estimés'))+
    pair('Jusqu’à '+target()+' %',money(x.left),energy(x.rest)+(x.rest==null?'':' estimés'))+'</div>':'';
  return '<section class="card cost">'+title('Cette recharge',button('calculator',icon('euro',15)+'Simuler','text'))+
    details+(x.partial?'<p class="muted">Début incomplet. Seule la partie observée est comptée.</p>':'')+
    (reason?'<p class="muted">'+reason+'</p>':'')+garagePlace()+
    '<div class="line fine">'+garageDate(s)+site+button('details','Détail '+icon('next',14),'text')+'</div></section>';
}
function garageDetails(){
  const s=S.scene,x=live(),l=x.session,reason=garageReason(x);
  const first=l?.declared_start??l?.start;
  const provenance=l?.location_source==='zone'?'Domicile reconnu par la zone':s.where==='home'?'Domicile confirmé':place[s.where];
  const measurements='<div class="twocol">'+pair('Relevé Renault',garageTime(s.sampled),ageLabel(s))+
    pair('Réception HA',garageTime(s.received),s.received?'Pour ce relevé':'Non horodatée')+'</div>'+
    (s.manual?'<p class="muted">Dernière valeur Renault · '+(linked.report.last_soc??'—')+
      ' %. Le niveau affiché correspond à votre déclaration de fin.</p>':'');
  const breakdown=!x.hasSession?'':'<div class="price">'+
    pair(x.estimatedStart?'Départ estimé':'Niveau initial',(s.from??'—')+' %',first?timed(first)+(l.declared_start?' · Déclaré':''):'')+
    pair('Dernier niveau',levelText(s)+' %',x.status)+'</div><div class="twocol">'+
    pair('À la prise',energy(x.grid),x.measured?'Mesure compteur':'Estimation')+
    pair('Déjà consommé',money(x.spent),x.measured?'Coût calculé':'Estimation')+
    pair('Reste à '+target()+' %',money(x.left),energy(x.rest)+' estimés')+
    pair('Total à la cible',money(x.total),x.partial?'Estimé depuis le premier relevé':'Estimation')+'</div>'+
    '<p class="muted">'+provenance+(x.rate==null?'':' · '+fmt(x.rate,4)+' €/kWh')+' · Rendement estimé à '+S.cfg.efficiency+' %.</p>'+
    (l.readonly_bridge?'<p class="muted">Estimation provisoire en lecture seule. Les fragments restent dans le registre. Aucun envoi depuis cette vue.</p>':'')+
    (l.gaps?.length?'<p class="muted">Données discontinues. Seuls les relevés disponibles sont utilisés.</p>':'')+
    (x.total!=null?'<small>Le total est arrondi une seule fois après addition.</small>':'');
  openPanel('details','Cette recharge',measurements+breakdown+(reason?'<p class="muted">'+reason+'</p>':'')+
    garagePlace()+row('rates','euro','Tarifs et rendement')+row('page:3','chart','Historique et statistiques'));
}
