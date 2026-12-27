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
  return 'preview passed';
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
  const evaluate=async expression=>(await send('Runtime.evaluate',{expression})).result.value;
  for(let i=0;i<100;i++){
    if(await evaluate("document.readyState==='complete' && !!document.querySelector('.hero')"))break;
    await delay(50);
  }
  console.log(await evaluate('('+verify.toString()+')()'));
}finally{
  clearTimeout(timer);
  ws?.close();
  if(child.exitCode===null&&child.signalCode===null){
    const closed=once(child,'exit');
    child.kill();
    await closed;
  }
}
