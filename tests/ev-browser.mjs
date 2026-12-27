// Public fixture only. Use the same headless Chrome and built-in Node WebSocket as Garage.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {verifyGarage} from './ev-garage.mjs';
const [chrome, url, directory] = process.argv.slice(2);
const child = spawn(chrome, ['--headless=new','--disable-background-networking','--no-sandbox',
  '--disable-gpu','--remote-debugging-port=0','--user-data-dir='+directory+'/profile','about:blank'],
  {stdio:['ignore','ignore','pipe']});
const timer=setTimeout(()=>child.kill(),16000);
let ws;

function verify(){
  const click=k=>document.querySelector('[data-act="'+k+'"]').click();
  const test=value=>{if(!value)throw Error('preview assertion')};
  for(const page of [-1,0,1,2,3]){
    click('page:'+page);
    test(document.documentElement.scrollWidth<=innerWidth);
  }
  click('page:0');click('mode:manual');
  const targetInput=document.querySelector('#target');
  targetInput.value='95';targetInput.dispatchEvent(new Event('change',{bubbles:true}));
  test(target()===95);
  click('mode:daily');test(target()===80);
  click('mode:manual');test(target()===95);
  click('mode:daily');
  test(document.querySelectorAll('.summaryCost b').length===3);
  click('calculator');
  click('example:0');
  test(document.querySelector('.estimate strong').textContent===money(estimate(0,100)*rateAt(day0)));
  const start=document.querySelector('[name=from]');
  start.value='99';
  document.querySelector('[name=to]').value='50';
  start.dispatchEvent(new Event('input',{bubbles:true}));
  test(document.querySelector('.estimate .error'));
  click('close');click('page:3');
  click('period:year');click('unit:grid');
  test(document.querySelectorAll('.plot b').length===12);
  click('period:month');click('add');
  document.querySelector('#entryForm').requestSubmit();
  test(!panel.open&&report().list[0].a===25);
  const id=report().list[0].id;
  click('edit:'+id);click('exclude:'+id);
  test(report().list[0].excluded);
  click('edit:'+id);click('exclude:'+id);
  test(!report().list[0].excluded);
  click('scenes');click('scenario:approach');click('inbox');click('trip');
  test(target()===100);
  click('disconnect');test(target()===80);
  click('scenes');click('scenario:glitch');test(live().uncertain&&!live().eta);
  click('scenes');click('scenario:public');test(live().spent===null);
  click('scenes');click('scenario:unlocated');click('page:0');test(live().spent===null);
  click('place:home');test(live().spent>0);
  click('scenes');click('scenario:unlocated');click('place:public');test(live().spent===null);
  click('scenes');click('partial');
  const submit=selector=>document.querySelector(selector).requestSubmit();
  test(document.querySelector('[name=verified]')&&!document.querySelector('[name=verified]').checked);
  document.querySelector('[name=time]').value='05:40';
  document.querySelector('[name=a]').value=70;
  document.querySelector('[name=verified]').checked=true;
  submit('#entryForm');const corrected=report().list.find(x=>x.example);test(!panel.open&&corrected.a===70&&corrected.startConfirmed);
  click('edit:'+corrected.id);test(document.querySelector('.original').innerText.includes('origine'));
  click('close');click('distance');document.querySelector('[name=km]').value='300';submit('#distanceForm');
  test(report().km===300);click('period:year');test(report().km!==300);
  click('diagnostic');test(document.querySelector('.trend svg'));click('close');
  click('notifications');click('hours:night');
  document.querySelector('[value=target]').click();
  submit('#alertsForm');test(!S.notifySettings.types.includes('target')&&S.notifySettings.from==='22:00');
  click('scenes');click('reader');test(!document.querySelector('[data-act=add]'));
  click('page:0');test(!document.querySelector('#target')&&!document.querySelector('[data-act=config]'));
  click('scenes');click('reader');test(document.querySelector('#target'));
  return 'preview passed';
}

async function verifyCard(){
  const test=(ok,why)=>{if(!ok)throw Error(why)};
  const settle=()=>new Promise(resolve=>setTimeout(resolve,10));
  const calls=[];
  class Plan extends HTMLElement{
    static getConfigElement(){
      const node=document.createElement('section');
      node.setConfig=x=>node.cfg=x;
      return node;
    }
    setConfig(cfg){this.cfg=cfg}
  }
  customElements.define('home-plan-card',Plan);
  const el=document.createElement('home-plan-ev-card'),root=el.shadowRoot;
  const find=q=>root.querySelector(q);
  const click=async act=>{find('[data-act="'+act+'"]').click();await settle()};
  const cfg={type:'custom:home-plan-ev-card',rooms:[{name:'Hall'}],vehicle:{name:'Example',range_entity:'sensor.demo'}};
  const ready={active:true,data_available:true,health:'listening',missing_count:0,
    pending:false,history_incomplete:false,terminal_missing:0,partial_sessions:0};
  const data={entry_id:'demo',can_admin:true,revision:1,diagnostics:ready,preferences:{daily:80,manual:80,vacation:50,long_distance:100,
    pre:77,low:15,critical:10,recommend:30,vacLow:45,winter:true,capacity:40,efficiency:80,
    tariffs:[{since:'2020-01-01',rate:.30}],mode:'daily'},error:false,
    report:{zone:'UTC',last_source:new Date().toISOString(),state:'charging',last_soc:42,
      last_plug:'plugged',live:{start:new Date(Date.now()-600000).toISOString(),
        start_soc:40,location:'unknown',quote:{euros:null,grid_kwh:1}},history:[]}};
  let denied=false;
  const hass={user:{id:'demo',is_admin:true},themes:{darkMode:true},states:{'sensor.demo':{state:'120'}},
    async callWS(m){
      calls.push(structuredClone(m));
      if(denied)throw {code:'unauthorized'};
      if(m.type==='ev_collector/place'){
        test(m.start===data.report.live.start&&m.location==='home','scoped place');
        data.report.live.location=m.location;data.report.live.quote.euros=0.3;
      }else if(m.type==='ev_collector/preferences'){
        test(m.entry_id==='demo'&&m.revision===data.revision,'stale preferences');
        if(m.preferences.delivery!==undefined){
          data.delivery.enabled=m.preferences.delivery;
          delete m.preferences.delivery;
        }
        data.preferences=m.preferences;data.revision++;
      }else if(m.type==='ev_collector/answer'){
        test(m.action===data.alerts.offer,'answer scoped to the offer');
        data.alerts={queue:[],target:100,override_start:data.report.live.start,offer:null,reply:'accepted'};
      }else if(m.type==='ev_collector/session'){
        test(m.entry_id==='demo','scoped session');
        if(m.operation==='edit'){
          test(m.reference==='abc'&&m.fields.start&&m.fields.start_soc===25&&m.fields.partial===false&&
            m.fields.end===data.report.history[0].end,'explicit start and stable end');
          Object.assign(data.report.history[0],{...m.fields,start_confirmed:true,start_unconfirmed:false});
          return structuredClone(data);
        }
        test(m.operation==='add','add');
        data.report.history=[{...m.fields,reference:'abc',revision:1,duration_seconds:10800,efficiency:.8,
          capacity_kwh:40,quote:{euros:6,grid_kwh:20,cost_source:'estimated'}}];
      }else test(m.type==='ev_collector/view','unexpected request');
      return structuredClone(data);
    }};
  el.setConfig(cfg);el.hass=hass;document.body.append(el);await settle();
  test(find('home-plan-card').cfg.rooms[0].name==='Hall'&&!find('home-plan-card').cfg.vehicle,'base plan');
  test(find('.tile').textContent.includes('120 km')&&find('.summaryCost b').textContent==='—','unknown location');
  el.editMode=true;test(find('home-plan-card').editMode&&find('#app').inert,'edit guard');
  let amended;
  el.addEventListener('config-changed',e=>amended=e.detail.config);
  find('home-plan-card').dispatchEvent(new CustomEvent('config-changed',{bubbles:true,composed:true,
    detail:{config:{...find('home-plan-card').cfg,name:'Updated'}}}));
  test(amended.type===cfg.type&&amended.vehicle.name==='Example'&&amended.name==='Updated','preserve vehicle');
  el.editMode=false;
  await click('page:0');test(find('.floors').hidden&&!find('[data-act=scenes]'),'live mode');
  data.diagnostics={...ready,history_incomplete:true,terminal_missing:1,partial_sessions:1};
  data.forecast={eta:new Date(Date.now()+300000).toISOString(),minutes:5,points_per_hour:18,target:80};
  await click('refresh');
  test(find('.gauge.flow')&&find('[data-act="place:home"]')&&find('.readouts').textContent.includes('5 min'),
    'old incomplete charge cannot suppress a reliable live session');
  data.diagnostics=ready;
  await click('place:home');test(find('.summaryCost b').textContent.includes('0,30'),'confirmed');
  await click('mode:manual');
  const target=find('#target');
  target.value='95';target.dispatchEvent(new Event('change',{bubbles:true}));await settle();
  await click('mode:daily');
  test(data.preferences.manual===95&&data.preferences.daily===80&&find('#target').value==='80','two goals');
  await click('page:3');await click('rates');
  find('[name=rate]').value='0.4';find('#rateForm').requestSubmit();await settle();
  test(data.preferences.tariffs[0].rate===.4,'tariffs');
  await click('add');find('#entryForm').requestSubmit();await settle();
  test(calls.at(-1).fields.end_soc===65&&data.report.history.length===1,'session');
  Object.assign(data.report.history[0],{partial:true,start_unconfirmed:true,first_observed:data.report.history[0].start});
  await click('refresh');await click('edit:1');
  find('[name=verified]').click();find('#entryForm').requestSubmit();await settle();
  test(data.report.history[0].start_confirmed&&calls.at(-1).operation==='edit','manual correction');
  data.preferences.notifications={enabled:false,recipients:[],from:'00:00',until:'00:00',types:['started','target'],private:true,temperature:''};
  data.recipients=['mobile_app_test'];
  await click('refresh');await click('notifications');await click('toggle:notify');await click('hours:night');
  test(!find('[name=delivery]'),'no transport in preview only builds');
  find('[name=recipient]').click();find('[value=target]').click();
  find('#alertsForm').requestSubmit();await settle();
  const settings=data.preferences.notifications;
  test(settings.enabled&&settings.from==='22:00'&&settings.until==='07:00'&&settings.recipients[0]==='mobile_app_test'
       &&settings.types.join()==='started','notification preferences saved');
  data.delivery={available:true,enabled:false,approved:[],accepted:0,failed:0};
  await click('refresh');await click('notifications');
  test(!find('[name=delivery]').checked&&find('#panel').textContent.includes('Réception à confirmer'),'no automatic activation');
  find('[name=delivery]').click();
  const startCalls=calls.length;
  find('#alertsForm').requestSubmit();await settle();
  test(calls.length===startCalls&&find('#alertsForm .error').textContent.includes('confirmés'),'unverified recipient');
  await click('close');
  data.delivery.approved=['mobile_app_test'];
  await click('refresh');await click('notifications');find('[name=delivery]').click();
  find('#alertsForm').requestSubmit();await settle();
  test(data.delivery.enabled&&calls.at(-1).preferences.delivery===true&&calls.at(-1).preferences.notifications.private,'explicit real delivery');
  data.delivery.accepted=1;
  await click('refresh');await click('inbox');
  test(find('#panel').textContent.includes('Envoi configuré')&&find('#panel').textContent.includes('non vérifiée')&&
       !find('#panel').textContent.includes('Aucun envoi réel'),'submission is not a receipt');
  await click('notifications');await click('toggle:notify');
  test(!find('[name=delivery]').checked,'master switch disables dispatch');
  find('#alertsForm').requestSubmit();await settle();
  test(!data.delivery.enabled&&!data.preferences.notifications.enabled,'dispatch disabled');
  delete data.delivery;
  data.alerts={queue:[{recipient:'mobile_app_test',created:new Date().toISOString(),
    payload:{title:'Maison',message:'Aperçu',data:{actions:[{action:'EV_TRIP_TEST'}]}}}],
    target:80,offer:'EV_TRIP_TEST'};
  await click('refresh');await click('inbox');await click('trip');
  test(find('#percent').textContent==='100 %'&&data.preferences.daily===80&&!find('#target'),'temporary target');
  data.alerts={queue:[],target:80,offer:null};await click('refresh');
  test(find('#percent').textContent==='80 %','return to daily');
  await click('page:3');await click('move:-1');await click('move:1');
  for(const [patch,label] of [
    [{health:'incomplete',data_available:false,missing_count:3},'Données Renault incomplètes'],
    [{health:'review',terminal_missing:1,history_incomplete:true},'Fin de recharge à vérifier'],
    [{health:'stopped',active:false},'Collecte arrêtée'],
    [{health:'consolidating'},'Fin en cours de consolidation']
  ]){
    data.diagnostics={...ready,...patch};
    await click('refresh');
    test(find('#app').textContent.includes(label)&&!find('.gauge.flow'),'explicit status '+label);
    if(patch.terminal_missing)test(find('#app').textContent.includes('Historique incomplet'),'history guard');
    await click('page:1');
    test(find('.summaryCost b').textContent==='—'&&!find('[data-act="place:home"]'),'no live estimate');
    await click('page:3');
  }
  data.diagnostics=ready;
  await click('refresh');
  await click('page:1');data.error=true;await click('mode:manual');
  test(!find('.floors').hidden&&!find('#target')&&find('#app').textContent.includes('non confirmé'),'unconfirmed write');
  data.error=false;data.report.last_source=new Date(Date.now()-700000).toISOString();
  await click('refresh');test(find('.tile').textContent.includes('vérifier')&&!find('.gauge.flow'),'stale');
  el.remove();document.body.append(el);await settle();
  el.setConfig(cfg);await settle();
  const previous=calls.length;await click('page:0');await click('mode:daily');
  test(calls.length===previous+1,'one listener after remount');
  const editor=el.constructor.getConfigElement();
  editor.hass=hass;editor.setConfig(cfg);document.body.append(editor);await settle();
  let changed;
  editor.addEventListener('config-changed',e=>changed=e.detail.config);
  const field=editor.shadowRoot.querySelector('[name=name]');field.value='Test';field.onchange();
  editor.shadowRoot.querySelector('section').dispatchEvent(new CustomEvent('config-changed',
    {detail:{config:{name:'Home',type:'custom:home-plan-card'}}}));
  test(changed.name==='Home'&&changed.vehicle.name==='Test'&&changed.type===cfg.type,'editor roundtrip');
  const count=calls.length;
  data.delivery={available:true,enabled:true,approved:['mobile_app_test'],accepted:1,failed:0};
  data.can_admin=false;
  el.hass={...hass,user:{id:'approved',is_admin:false}};await settle();
  test(calls.length===count+1&&calls.at(-1).type==='ev_collector/view'&&find('.tile'),'approved read');
  await click('page:0');
  test(!find('#target')&&!find('[data-act=config]')&&!find('[data-act=inbox]'),'viewer cannot administer');
  await click('page:3');test(!find('[data-act=add]'),'viewer cannot add');
  await click('edit:1');test(!find('#entryForm'),'viewer cannot edit');await click('close');
  denied=true;el.hass={...hass,user:{id:'guest',is_admin:false}};
  test(!find('.tile')&&!find('[data-act="edit:1"]'),'clear old data synchronously');
  await settle();
  test(calls.length===count+2&&calls.at(-1).type==='ev_collector/view'&&!find('#app').textContent&&
       !find('.widePlan')&&find('home-plan-card'),
    'denied view keeps plan without exposing data');
  el.remove();editor.remove();
  return 'card passed';
}

try{
  let port;
  let log='';
  for await (const chunk of child.stderr) {
    log+=chunk;
    port=log.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)?.[1];
    if(port)break;
  }
  if(!port)throw Error('Cannot start Chrome');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await once(ws,'open');
  let serial=0;
  async function send(method,params){
    const id=++serial;
    ws.send(JSON.stringify({id,method,params}));
    for(;;){
      const response=JSON.parse((await once(ws,'message'))[0].data);
      if(response.id!==id)continue;
      if(response.error||response.result.exceptionDetails)throw Error(JSON.stringify(response));
      return response.result;
    }
  }
  const garage=process.argv.includes('--garage');
  await send('Emulation.setDeviceMetricsOverride',{width:garage?1440:402,height:874,mobile:!garage,deviceScaleFactor:1});
  await send('Page.navigate',{url});
  const evaluate=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true})).result.value;
  const connected=process.argv.includes('--connected');
  const ready=garage?"!!customElements.get('home-plan-garage-card')":
    connected?"!!customElements.get('home-plan-ev-card')":"document.readyState==='complete' && !!document.querySelector('.hero')";
  for(let i=0;i<100;i++){
    if(await evaluate(ready))break;
    await delay(50);
  }
  console.log(await evaluate('('+(garage?verifyGarage:connected?verifyCard:verify).toString()+')()'));
}finally{
  // Let Chrome flush its profile before the Python harness removes it.
  if(child.exitCode===null&&child.signalCode===null){
    const closed=once(child,'exit');
    if(ws?.readyState===WebSocket.OPEN){
      ws.send(JSON.stringify({id:0,method:'Browser.close'}));
    }else child.kill();
    const fallback=setTimeout(()=>child.kill(),3000);
    await closed;
    clearTimeout(fallback);
  }
  clearTimeout(timer);
  ws?.close();
}
