// Serialized by ev-browser.mjs into an isolated Chromium page. No device services.
export async function verifyGarage(){
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  const visible=node=>!!node?.getClientRects().length&&getComputedStyle(node).visibility==='visible';
  const calls=[],faults=[];
  window.addEventListener('error',e=>faults.push(e.message));
  window.addEventListener('unhandledrejection',e=>faults.push(String(e.reason)));
  // Exercise both an in-place level change and a full shadow DOM refresh.
  class FloorPlan extends HTMLElement{
    constructor(){super();this.attachShadow({mode:'open'});this.level='primary'}
    getCardSize(){return 10}
    setConfig(config){this.config=config}
    connectedCallback(){this.draw()}
    draw(){
      this.shadowRoot.innerHTML='<style>:host{display:block}.hpf-map{position:relative;height:310px}'+
        '.hpf-levels{display:flex}.hpf-levels button{height:36px}</style>'+
        '<section class="hpf-home"><header class="hpf-head"><div class="hpf-heading"><h2>Maison</h2></div>'+
        '<div class="hpf-levels" role="group" aria-label="Niveau affiché">'+
        '<button data-level="primary">RDC</button><button data-level="etage">Étage</button></div></header>'+
        '<div class="hpf-viewport"><div class="hpf-map"><div class="hpf-drawing"></div></div></div></section>';
      const buttons=[...this.shadowRoot.querySelectorAll('button[data-level]')];
      const select=id=>{
        this.level=id;
        for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.level===id));
      };
      for(const b of buttons)b.onclick=()=>select(b.dataset.level);
      select(this.level);
    }
  }
  customElements.define('home-plan-card',FloorPlan);
  const el=document.createElement('home-plan-garage-card'),root=el.shadowRoot;
  const q=selector=>root.querySelector(selector);
  const floor=()=>q('home-plan-card');
  const onPlan=selector=>floor().shadowRoot.querySelector(selector);
  const garage=()=>onPlan('.hpf-levels [data-level=garage]');
  const pin=()=>onPlan('.ev-anchor .car-pin');
  const click=async node=>{check(visible(node),'missing or hidden button');node.click();await settle()};
  const action=act=>click(q('[data-act="'+act+'"]'));
  const ready={active:true,data_available:true,health:'listening',missing_count:0};
  const data={entry_id:'demo',revision:1,can_admin:true,diagnostics:ready,
    preferences:{mode:'daily',daily:80,long_distance:100,vacation:50,manual:95,pre:77,low:15,
      critical:10,recommend:30,vacLow:45,winter:true,capacity:40,efficiency:80,
      tariffs:[{since:'2020-01-01',rate:.30}],notifications:{enabled:true,private:true,
        recipients:['mobile_app_test'],from:'00:00',until:'00:00',temperature:'',
        types:['started','finished','prealert','target']}},
    recipients:['mobile_app_test'],delivery:{enabled:true,available:true,approved:['mobile_app_test'],accepted:0,failed:0},
    report:{zone:'UTC',last_source:new Date().toISOString(),state:'charging',last_soc:46,last_plug:'plugged',
      live:{start:new Date(Date.now()-600000).toISOString(),start_soc:40,location:'home',
        quote:{euros:.90,grid_kwh:3}},history:[]}};
  let failure=null;
  const hass={user:{id:'demo',is_admin:true},themes:{darkMode:true},states:{'sensor.example':{state:'123'}},
    async callWS(message){
      calls.push(message.type);
      if(failure)throw failure;
      return structuredClone(data);
    }};
  const config={type:'custom:home-plan-garage-card',name:'Maison',level_name:'RDC',
    levels:[{id:'etage',level_name:'Étage'}],rooms:[{name:'Hall'}],
    vehicle:{name:'Example',entry_id:'demo',range_entity:'sensor.example'}};
  el.setConfig(config);el.hass=hass;
  document.body.append(el);await settle();
  const original=floor();
  check(original.config.rooms[0].name==='Hall'&&!original.config.vehicle,'unmodified floor configuration');
  check(el.getCardSize()===original.getCardSize()&&!q('.tile')&&el.offsetHeight===original.offsetHeight,
    'no extra dashboard height');
  check(onPlan('.hpf-map').offsetHeight===310&&getComputedStyle(onPlan('.ev-anchor')).position==='absolute',
    'pin stays outside document flow');
  check(visible(garage())&&visible(pin())&&pin().textContent.includes('46 %')&&pin().textContent.includes('123 km'),
    'registered vehicle readings');
  check(garage().getAttribute('aria-pressed')==='false','Garage is initially inactive');
  const map=onPlan('.hpf-map');
  map.style.transform='scale(1.05)';
  onPlan('.hpf-viewport').classList.add('is-zoomed');
  check(!visible(pin())&&visible(garage()),'zoom keeps the pan area clear');
  await click(garage());await action('floor:primary');
  check(map===onPlan('.hpf-map')&&map.style.transform==='scale(1.05)','return preserves map and zoom');
  onPlan('.hpf-viewport').classList.remove('is-zoomed');
  map.style.transform='';
  let gestures=0;
  onPlan('.hpf-viewport').onpointerdown=()=>gestures++;
  pin().dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true}));
  await click(pin());
  check(!gestures&&q('.floors').hidden&&visible(q('.g-summary')),'pin opens Garage without a plan gesture');
  check(q('.g-levels [aria-pressed=true]')?.textContent.includes('Garage'),'active Garage level');
  check(q('.summaryCost b')?.textContent.includes('0,90'),'estimated session cost');
  await action('floor:primary');
  await click(onPlan('[data-level=etage]'));
  check(visible(garage())&&!visible(pin()),'Garage access without upstairs pin');
  await click(garage());check(visible(q('.g-summary')),'same Garage from upstairs');
  await action('floor:primary');
  check(original===floor()&&original.level==='primary'&&visible(pin()),'return to selected floor');
  original.draw();await settle();
  check(visible(garage())&&visible(pin())&&original.shadowRoot.querySelectorAll('[data-level=garage]').length===1,
    'redraw restores controls exactly once');
  el.editMode=true;await settle();
  check(!visible(garage())&&!visible(pin())&&original.editMode,'edit mode');
  el.editMode=false;await settle();
  for(const width of [375,768,1280]){
    el.style.width=width+'px';
    for(const darkMode of [true,false]){
      el.hass={...hass,themes:{darkMode}};await settle();
      check(floor()===original&&q('.ev-surface').classList.contains('light')===!darkMode,'theme without remount');
      check(el.offsetHeight===original.offsetHeight,'preserve floor height at '+width);
      await click(garage());
      for(const index of [0,1,2,3]){
        await click(q('nav [data-act="page:'+index+'"]'));
        check(q('nav [aria-current=page]').dataset.act==='page:'+index,'active tab');
        check(!q('[data-act=scenes],[data-act^="scenario:"],[data-act=advance],[data-act=disconnect]'),'no demo actions');
        check(q('#app').scrollWidth<=q('#app').clientWidth+1,'overflow at '+width+' on page '+index);
        check(parseFloat(getComputedStyle(q('.g-head h1')).fontSize)<=20,'compact heading');
        if(index===1)check(q('#target')?.value==='80'&&q('[data-act="mode:manual"]'),'target and modes');
        if(index===3)check(q('[data-act=add]')&&q('[data-act=rates]'),'history and rates');
      }
      await action('floor:primary');
    }
  }
  await click(pin());await action('calculator');await action('example:0');
  check(q('.estimate strong').textContent.includes('15,00'),'simulator');
  await action('close');await action('config');
  check(q('#settings [name=pre]').value==='77','prealert setting');
  await click(q('#panel [data-act=notifications]'));
  check(q('[name=private]').checked&&q('[name=delivery]').checked&&
    root.querySelectorAll('#alertsForm [name=type]:checked').length===4,'alerts intact');
  await action('close');
  await click(q('nav [data-act="page:3"]'));await action('add');
  check(q('#entryForm [name=where]:checked').value==='unknown'&&
    ['time','mins','a','b'].every(k=>!q('#entryForm [name='+k+']').value),
    'new entries require the actual session data and an explicit site');
  await action('close');await click(q('nav [data-act="page:0"]'));
  // Legacy collectors may drop the live record on age alone. Do not invent
  // a session from fragments or reuse a domestic price for an unknown site.
  const text=sel=>q(sel)?.textContent||'';
  const labels=()=>Array.from(root.querySelectorAll('.summaryCost b'),e=>e.textContent.split(/\s+/)[0]);
  const prior=n=>new Date(Date.now()-n*60000).toISOString();
  const r=data.report;
  if(new Date().getUTCDate()===1&&new Date().getUTCHours()<8)r.zone='Etc/GMT-12';
  r.last_source=prior(-0.05);r.last_received=prior(0);
  await action('refresh');
  check(text('.heroArt').includes('en charge')&&text('.g-tools').includes('instant'),'small clock lead is bounded');
  r.last_source=prior(-1);
  await action('refresh');
  check(!text('.heroArt').includes('en charge')&&text('.notice'),'excessive lead is not fresh');
  r.last_source=prior(60);r.last_received=prior(56);
  data.diagnostics={...ready,health:'stale',data_available:false};
  await action('refresh');await action('floor:primary');
  check(/en attente/i.test(pin().textContent),'delayed charging labelled on old server');
  await click(pin());
  check(labels()[0].startsWith('0,90')&&text('.notice').includes('Actualisation en attente'),'old collector with live quote');
  const current=r.live;
  Object.assign(r,{last_charge:'charge_in_progress',state:'stale',live:null});
  await action('refresh');
  check(!text('.summaryCost').includes('€')&&text('.summaryCost').includes('kWh')&&
    !q('[data-act="place:home"]')&&text('.costNotes').includes('relier'),'unlinked legacy gaps');
  const price=.3017;
  data.preferences.tariffs[0].rate=price;
  Object.assign(current,{start:prior(120),last:r.last_source,end_soc:46,declared_start:prior(124),
    start_estimated:true,gaps:[[prior(102),prior(80)]],location_source:'zone',
    quote:{grid_kwh:3,euros:3*price,energy_source:'estimated',cost_source:'estimated'}});
  Object.assign(r,{live:current,tracking:'delayed'});
  data.forecast={eta:new Date(Date.now()+3600000).toISOString(),minutes:60,target:80,points_per_hour:30};
  await action('refresh');
  check(labels().join('|')==='0,91|5,13|0,91','preserve all provisional quotes during silence');
  check(text('.costNotes').includes('6,03')&&text('.costNotes').includes('provisoire')&&
    text('.costNotes').includes('Aucune recharge terminée chiffrée'),'one rounding at objective, separate month');
  check(!text('.g-strip').includes('kW')&&!text('.g-strip').includes('Heure estimée'),'stale forecast suspended');
  await action('details');
  check(text('#panel').includes('Départ estimé')&&text('#panel').includes('Déclaré')&&
    text('#panel').includes('Réception HA')&&text('#panel').includes('Relevé Renault')&&
    text('#panel').match(/\d\d:\d\d:\d\d/g)?.length===2&&
    text('#panel').includes('Domicile reconnu')&&text('#panel').includes('discontinues'),'traceable estimates');
  await action('close');
  await action('simulate-rest');
  check(q('#panel [name=from]').value==='46'&&q('#panel [name=to]').value==='80','simulation uses last level');
  await action('close');
  const closed={reference:'first',revision:1,start:prior(300),end:prior(180),duration_seconds:7200,
    start_soc:40,end_soc:60,location:'public',receipt_eur:4.2,capacity_kwh:40,efficiency:.8,
    quote:{grid_kwh:10,euros:4.2,cost_source:'receipt'}};
  r.history=[closed,{...closed,reference:'excluded',excluded:true},{...closed,reference:'partial',partial:true}];
  await action('refresh');
  check(labels()[2]==='5,11'&&text('.costNotes').includes('4,20')&&text('.costNotes').includes('1 à vérifier'),
    'finished, provisional, partial and excluded separated');
  r.history.push({...closed,reference:'fragment',start:current.start,end:current.last,partial:true});
  await action('refresh');
  check(labels()[2]==='5,11'&&text('.costNotes').includes('2 à vérifier'),
    'unpriced fragments neither block nor duplicate live estimates');
  r.history.pop();
  const tariff=data.preferences.tariffs.pop(),amount=current.quote.euros;
  current.quote.euros=null;
  await action('refresh');
  check(labels().join('|')==='3,00|17,00|4,20'&&text('.costNotes').includes('Tarif absent'),'undated price excluded');
  data.preferences.tariffs.push(tariff);current.quote.euros=amount;
  current.location_source='unknown';
  await action('refresh');
  check(labels()[2]==='4,20'&&!text('.summaryCost button').includes('€')&&!text('.costNotes').includes('6,03'),
    'untrusted home hint never priced');
  current.location='public';
  await action('refresh');
  check(labels()[2]==='4,20'&&text('.costNotes').includes('Borne publique')&&
    !text('.summaryCost').includes('5,13')&&!q('[data-act="place:home"]'),'no domestic price at public station');
  current.location='unknown';current.readonly_bridge=true;
  await action('refresh');
  check(!q('[data-act="place:home"]')&&text('.costNotes').includes('lecture seule'),'temporary bridge is never writable');
  delete current.readonly_bridge;
  await action('refresh');
  check(q('[data-act="place:home"]')?.dataset.start===current.start&&q('[data-act="place:public"]'),
    'location keys use the immutable observation even after delayed reception');
  data.diagnostics.pending=true;await action('refresh');
  check(!q('[data-act="place:home"]'),'no editing during reconciliation');
  data.diagnostics.pending=false;
  Object.assign(current,{location:'home',location_source:'manual'});
  Object.assign(r,{tracking:'offline',state:'unavailable',live:null,last_live:current,last_soc:null});
  await action('refresh');
  check(labels().join('|')==='0,91|5,13|5,11'&&text('.notice').includes('indisponibles')&&
    text('.heroArt').includes('46 %')&&!q('[data-act="place:home"]'),'offline keeps last dated valuation');
  r.history=[{...closed,start:current.declared_start,end:current.last}];
  await action('refresh');
  check(labels()[2]==='4,20'&&text('.costNotes').includes('Chevauchement'),'cached overlap never double counted');
  Object.assign(r,{tracking:'parked',last_plug:'unplugged',state:'stale',last_soc:46,
    last_charge:'not_in_charge',last_live:null});
  await action('refresh');
  check(labels()[2]==='4,20'&&text('.heroArt').includes('123 km')&&text('.heroArt').includes('veille')&&
    !q('#app>.notice')&&text('.g-tools').includes('Renault'),'parked is informational and retains monthly data');
  await action('floor:primary');
  check(pin().textContent.includes('veille')&&pin().textContent.includes('46 %'),'parked known reading');
  delete r.tracking;
  failure=Error('offline');
  el.hass={...hass,connection:{}};await settle();
  check(visible(garage())&&/indispo/i.test(pin().textContent),'unavailable state');
  await click(garage());
  check(visible(q('[data-act=refresh]')),'recovery available');
  failure=null;
  data.report.last_soc=null;
  data.diagnostics={...ready,health:'incomplete',data_available:false,missing_count:1};
  await action('refresh');
  check(visible(q('.g-summary')),'connection recovers in place');
  await action('floor:primary');
  check(/indispo/i.test(pin().textContent)&&pin().textContent.includes('— %')&&!pin().textContent.includes('123 km'),
    'missing level never shows zero or reuses range');
  data.can_admin=false;
  el.hass={...hass,user:{id:'reader',is_admin:false}};await settle();
  await click(garage());await click(q('nav [data-act="page:1"]'));
  check(!q('#target,[data-act=config],[data-act=notifications]'),'read-only user');
  await action('floor:etage');
  check(floor().level==='etage'&&visible(garage())&&!visible(pin()),'reader can leave Garage');
  failure={code:'unauthorized'};
  el.hass={...hass,user:{id:'guest',is_admin:false}};await settle();
  check(visible(floor())&&!visible(garage())&&!visible(pin())&&!q('#app').textContent,'access denied still shows plan');
  check(calls.length>0&&calls.every(type=>type==='ev_collector/view'),'read only');
  el.remove();await settle();
  // A separate synthetic server accepts exactly one administrative closure.
  // The viewer's timezone must not affect the collector's local calendar.
  const clock=Date.now;
  let now=Date.parse('2032-12-31T22:52:00Z');
  Date.now=()=>now;
  const draft={...current,start:prior(45),declared_start:prior(49),last:prior(.1),gaps:[]};
  Object.assign(r,{zone:'Europe/Paris',last_source:draft.last,last_received:prior(0),
    last_plug:'plugged',last_charge:'charge_in_progress',last_soc:46,state:'charging',
    session_status:'charging',tracking:'charging',live:draft,history:[],can_confirm_end:false,manual_end:null});
  Object.assign(data,{diagnostics:ready,can_admin:true});
  let writes=0;
  const native={...hass,async callWS(m){
    if(m.type==='ev_collector/view')return structuredClone(data);
    check(m.type==='ev_collector/confirm_end'&&++writes===1,'only one local closure permitted');
    check(m.entry_id==='demo'&&m.start===draft.start&&m.last===draft.last&&m.end_soc===46&&
      m.end==='2032-12-31T22:51:00.000Z','local minute and original observations sent to server');
    r.manual_end={end:m.end,end_soc:m.end_soc,approximate:true};
    r.history=[{...draft,start:draft.declared_start,first_observed:draft.start,end:draft.last,end_declared:m.end,end_approximate:true,
      reference:'closed',revision:2,duration_seconds:2934,capacity_kwh:40,efficiency:.8}];
    Object.assign(r,{session_status:'unplugged',live:null,can_confirm_end:false});
    return structuredClone(data);
  }};
  el.setConfig(config);el.hass=native;el.style.width='375px';document.body.append(el);await settle();
  await click(pin());await click(q('nav [data-act="page:3"]'));
  const onlyEntry=state=>root.querySelectorAll('.entry').length===1&&text('.entry').includes(state)&&text('.entry').includes('0,91');
  check(onlyEntry('En cours')&&text('.entry').includes('provisoire')&&!q('[data-act=confirm-end]'),'open history');
  now+=3600000;
  Object.assign(r,{state:'stale',tracking:'delayed',session_status:'waiting'});
  data.diagnostics={...ready,health:'stale'};
  await action('refresh');
  check(onlyEntry('En attente de nouvelles données')&&!q('[data-act=confirm-end]'),'survives change of year');
  r.session_status='unavailable';await action('refresh');
  check(onlyEntry('En attente')&&text('.notice').includes('indisponibles'),'retained across outage');
  Object.assign(r,{session_status:'confirm_end',can_confirm_end:true});
  data.diagnostics.pending=true;await action('refresh');
  check(onlyEntry('Fin à confirmer')&&!q('[data-act=confirm-end]'),'pending work prevents closure');
  data.diagnostics.pending=false;data.can_admin=false;await action('refresh');
  check(!q('[data-act=confirm-end]'),'readers cannot confirm a session');
  data.can_admin=true;await action('refresh');
  await click(q('.entry'));await click(q('#panel [data-act=confirm-end]'));
  const form=q('#confirmEndForm');
  check(form.date.value==='2032-12-31'&&!form.time.value&&!form.end_soc.value,'no invented end');
  form.time.value='23:50';form.end_soc.value='46';form.unplugged.checked=true;
  form.requestSubmit();await settle();
  check(!writes&&text('#confirmEndForm .error'),'reject end before last observation');
  form.time.value='23:51';form.requestSubmit();await settle();
  check(writes===1&&!q('#panel').open&&!q('.entry'),'closed session belongs to previous year');
  await action('move:-1');
  check(onlyEntry('Terminée')&&text('.entry').includes('vers 23:51'),'one manually confirmed entry');
  await click(q('.entry'));check(text('#panel').includes('Fin confirmée manuellement'),'traceable manual ending');
  await action('close');await click(q('nav [data-act="page:0"]'));
  await action('refresh');
  check(text('.heroArt').includes('Débranchée')&&text('.costNotes').includes('Débranchement confirmé')&&
    labels()[2]==='—'&&writes===1,'old plug state cannot reopen a closed session');
  Date.now=clock;
  el.remove();await settle();
  check(!faults.length,faults.join(' / '));
  return 'garage passed';
}
