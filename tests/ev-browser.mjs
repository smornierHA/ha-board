// Public fixture only. Use the same headless Chrome and built-in Node WebSocket as Garage.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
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
  const data={entry_id:'demo',revision:1,diagnostics:ready,preferences:{daily:80,manual:80,vacation:50,long_distance:100,
    pre:77,low:15,critical:10,recommend:30,vacLow:45,winter:true,capacity:40,efficiency:80,
    tariffs:[{since:'2020-01-01',rate:.30}],mode:'daily'},error:false,
    report:{zone:'UTC',last_source:new Date().toISOString(),state:'charging',last_soc:42,
      last_plug:'plugged',live:{start:new Date(Date.now()-600000).toISOString(),
        start_soc:40,location:'unknown',quote:{euros:null,grid_kwh:1}},history:[]}};
  const hass={user:{id:'demo',is_admin:true},themes:{darkMode:true},states:{'sensor.demo':{state:'120'}},
    async callWS(m){
      calls.push(structuredClone(m));
      if(m.type==='ev_collector/place'){
        test(m.start===data.report.live.start&&m.location==='home','scoped place');
        data.report.live.location=m.location;data.report.live.quote.euros=0.3;
      }else if(m.type==='ev_collector/preferences'){
        test(m.entry_id==='demo'&&m.revision===data.revision,'stale preferences');
        data.preferences=m.preferences;data.revision++;
      }else if(m.type==='ev_collector/session'){
        test(m.entry_id==='demo'&&m.operation==='add','scoped session');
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
  await click('move:-1');await click('move:1');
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
  const count=calls.length;el.hass={...hass,user:{id:'guest',is_admin:false}};await settle();
  test(calls.length===count&&!find('.tile')&&find('home-plan-card'),'no data exposed on user change');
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
  await send('Emulation.setDeviceMetricsOverride',{width:402,height:874,mobile:true,deviceScaleFactor:1});
  await send('Page.navigate',{url});
  const evaluate=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true})).result.value;
  const connected=process.argv.includes('--connected');
  for(let i=0;i<100;i++){
    if(await evaluate(connected?"!!customElements.get('home-plan-ev-card')":"document.readyState==='complete' && !!document.querySelector('.hero')"))break;
    await delay(50);
  }
  console.log(await evaluate('('+(connected?verifyCard:verify).toString()+')()'));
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
