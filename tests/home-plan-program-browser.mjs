/** Browser contract for the shipped bundle. No HA connection or real device. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle=process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js',import.meta.url));
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync),
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
const page=await browser.newPage({viewport:{width:1280,height:920},timezoneId:'Asia/Tokyo',locale:'fr-FR'});
const errors=[];
const origin='https://program.test/';
const register='input_select.home_plan_programmes';
const scene='scene.sample_calm';
const reading='light.sample_lamp';
const offline='light.sample_strip';
const simple='light.sample_plug';
const other='light.sample_spot';
const group='light.sample_group';
const portable='light.sample_portable';
try {
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
    if(route.request().isNavigationRequest()&&route.request().url()===origin)
      return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;background:#383440;color:white;font:16px system-ui}home-plan-card{display:block}</style>'});
    errors.push(route.request().url());return route.abort();
  });
  // Monday in HA. The browser is intentionally in a different time zone.
  await page.clock.setFixedTime(new Date('2026-02-02T11:00:00Z'));
  await page.goto(origin);
  await page.addScriptTag({path:bundle,type:'module'});
  await page.evaluate(async ({register,scene,reading,offline,simple,other,group,portable})=>{
    await customElements.whenDefined('home-plan-card');
    const states={},entities=[];
    function entity(entity_id,state,attributes={},area_id){
      states[entity_id]={entity_id,state,attributes};
      if(area_id)entities.push({entity_id,area_id,platform:'demo'});
    }
    const options=['Home Plan v1'];
    entity(register,options[0],{options,editable:true});
    entity('input_text.home_plan_cycle','v1:'+JSON.stringify([
      ['2026-02-02',510,1020,0,0,0],['2026-02-01',510,1020,1,1,1],
    ]));
    entity('sun.sun','above_horizon',{next_rising:'2026-02-03T07:30:00Z',next_setting:'2026-02-02T16:00:00Z'});
    entity(reading,'off',{friendly_name:'Lampe témoin',supported_color_modes:['color_temp'],
      min_color_temp_kelvin:2300,max_color_temp_kelvin:5500},'studio');
    entity(offline,'unavailable',{friendly_name:'Bandeau témoin'},'studio');
    entity(simple,'off',{friendly_name:'Prise témoin',supported_color_modes:['onoff']},'studio');
    entity(group,'off',{friendly_name:'Groupe témoin',entity_id:[reading,offline]},'studio');
    entity(other,'on',{friendly_name:'Projecteur',supported_color_modes:['brightness']},'workshop');
    entity(scene,'scening',{friendly_name:'Calme'},'studio');
    entity('scene.other_scene','scening',{friendly_name:'Autre scène'},'workshop');
    entity(portable,'off',{friendly_name:'Baladeuse',supported_color_modes:['onoff']});
    entity('input_boolean.sample','on');
    entity('input_datetime.week','06:52:00');
    entity('input_datetime.rest','09:37:00');
    entity('input_datetime.end','21:12:00');
    const rooms=[
      {id:'studio',name:'Studio',x:0,y:0,w:100,h:100,path:'M0 0H100V100H0Z'},
      {id:'workshop',name:'Atelier',x:100,y:0,w:100,h:100,path:'M100 0H200V100H100Z'},
    ];
    const config={type:'custom:home-plan-card',compact_controls:true,floor:'Test',start_room:'studio',
      model:{bounds:[0,0,200,100],artwork:'',rooms},
      rooms:[{id:'studio',area_id:'studio',auto_area:true,entities:[reading,offline],light_group:group},
        {id:'workshop',area_id:'workshop',auto_area:true,entities:[other]}],
      markers:[{id:'desk',room:'studio',point:[12,10],entity:reading}]};
    window.commands=[];window.writes=[];window.options=options;
    window.card=document.createElement('home-plan-card');
    window.mirror=document.createElement('home-plan-card');
    mirror.style.display='none';
    const apply=async patch=>{
      for(const host of [card,mirror])host.hass={...host.hass,...patch};
      await Promise.all([card.updateComplete,mirror.updateComplete]);
    };
    window.publish=next=>{
      window.options=next;
      return apply({states:{...card.hass.states,[register]:{...states[register],attributes:{options:next,editable:true}}}});
    };
    window.admin=enabled=>apply({user:{id:'tester',is_admin:enabled}});
    window.lightState=state=>apply({states:{...card.hass.states,[reading]:{...states[reading],state}}});
    const hass={states,user:{id:'tester',is_admin:false},locale:{language:'fr'},
      config:{time_zone:'Europe/Paris',latitude:47,longitude:3,elevation:120},
      callWS:async msg=>{
        const id='home_plan_programmes';
        switch(msg.type){
          case 'config/entity_registry/list':return entities;
          case 'config/area_registry/list':return rooms.map(r=>({name:r.name,area_id:r.id}));
          case 'config/device_registry/list':
          case 'config/floor_registry/list':return [];
          case 'input_select/list':return [{id,name:'Sample programmes',icon:'mdi:clock',options:window.options}];
          case 'input_select/update':{
            window.writes.push(msg);
            if(msg.input_select_id!==id||msg.name!=='Sample programmes'||msg.icon!=='mdi:clock'||window.rejectWrite)throw Error('Rejected');
            if(!window.delayEcho)await publish(msg.options);
            return {id,options:msg.options};
          }
          default:commands.push(msg);throw Error('Unexpected request');
        }
      },callService:async(...args)=>commands.push(args)};
    for(const host of [card,mirror]){
      host.addEventListener('config-changed',()=>commands.push('config-changed'));
      host.hass=hass;host.setConfig(config);document.body.append(host);
      await host.updateComplete;
    }
  },{register,scene,reading,offline,simple,other,group,portable});

  const host=page.locator('home-plan-card').first();
  const dialog=host.locator('dialog.hp-pref');
  const tab=dialog.locator('[data-pref-hours]');
  const open=()=>host.locator('[data-preferences]').click();
  const btn=(name,value)=>dialog.locator('[data-program-'+name+(value===undefined?'':'="'+value+'"')+']');
  const click=(name,value)=>btn(name,value).click();
  const profile=key=>dialog.locator('[data-hour-profile="'+key+'"]').click();
  const save=dialog.locator('[data-hour-save]');
  const discard=dialog.locator('[data-hour-discard]');
  const report=pattern=>dialog.locator('[role=status]').filter({hasText:pattern}).waitFor();
  const writes=()=>page.evaluate(()=>window.writes);
  const fit=async (width,height,step)=>{
    await page.setViewportSize({width,height});
    const overflow=await dialog.evaluate(el=>[el,...el.querySelectorAll('.pref-body,.pg-main,.pg-side,.pg-box,.pref-foot')]
      .filter(x=>x.scrollWidth>x.clientWidth+1||x.getBoundingClientRect().right>innerWidth+1)
      .map(x=>[x.className,x.scrollWidth,x.clientWidth]));
    assert.deepEqual(overflow,[],step+' fits at '+width);
  };
  await open();
  assert.equal(await tab.count(),0,'no program administration for a non-admin');
  await dialog.locator('[data-pref-close]').click();
  await dialog.waitFor({state:'hidden'});
  await page.evaluate(()=>admin(true));
  await open();
  await tab.click();
  await btn('room').waitFor();
  assert.deepEqual((await btn('light').evaluateAll(nodes=>nodes.map(n=>n.dataset.programLight))).sort(),
    [reading,offline,simple].sort(),'merge registry, markers and group leaves without duplicates');
  await click('light',offline);
  assert.match(await dialog.innerText(),/indisponible/i);
  await btn('room').selectOption({label:'Atelier'});
  assert.equal(await btn('light',other).count(),1);
  assert.equal(await btn('light',reading).count(),0);
  await btn('room').selectOption({label:'Studio'});
  await click('link');
  assert.ok(await btn('accept').isDisabled());
  await btn('link-id').selectOption(portable);
  await click('accept');
  assert.match(await btn('light',portable).innerText(),/Sans programme/);
  await click('light',simple);
  await click('add');
  assert.equal(await btn('action','temp').count()+await btn('action','sun').count(),0);
  await page.keyboard.press('Escape');
  await btn('add').waitFor();
  await click('light',reading);
  await profile('weekday');
  await fit(1280,920,'desktop');
  await fit(320,640,'small mobile');
  await click('add');
  await btn('time','a').fill('0730');
  await btn('time','b').fill('07:30');
  assert.ok(await btn('accept').isDisabled(),'reject duplicate boundaries');
  await btn('time','b').fill('08:15');
  await click('action','temp');
  assert.equal(await btn('value').getAttribute('min'),'2300');
  assert.equal(await btn('value').getAttribute('max'),'5500');
  await btn('value').fill('3100');
  await fit(320,640,'fixed time and temperature');
  await click('accept');
  await click('edit',0);
  await btn('time','a').fill('07:25');
  await click('accept');
  await click('add');
  await btn('time','a').fill('07:40');
  await btn('time','b').fill('21:45');
  assert.ok(await btn('accept').isDisabled(),'prevent overlapping slots');
  await btn('kind','a').selectOption('set');
  await btn('offset','a').fill('361');
  assert.ok(await btn('accept').isDisabled());
  await btn('offset','a').fill('12');
  await btn('sign','a').selectOption('-1');
  await click('action','stars');
  assert.deepEqual(await btn('scene').locator('option').evaluateAll(list=>list.map(x=>x.value)),[scene]);
  await click('action','sun');
  await btn('value').fill('72');
  await fit(390,844,'solar and brightness');
  await click('accept');
  assert.equal(await btn('edit').count(),2);
  await btn('clock').fill('1080');
  assert.match(await dialog.locator('.pg-status').innerText(),/72\s*%/);
  await click('copy');
  assert.ok(await btn('accept').isDisabled());
  for(const key of ['weekend','vacation'])await btn('destination',key).check();
  await click('accept');
  await profile('weekend');
  await click('toggle',0);
  assert.equal(await btn('toggle',0).getAttribute('aria-checked'),'false');
  await profile('vacation');
  assert.equal(await btn('toggle',0).getAttribute('aria-checked'),'true','profile copies are independent');
  await click('remove',0);
  await click('cancel');
  assert.equal(await btn('edit').count(),2);
  await click('remove',0);
  await click('accept');
  assert.equal(await btn('edit').count(),1);
  await click('edit',0);
  await click('action','stars');
  await click('accept');
  await click('toggle',reading);
  assert.equal(await btn('toggle',reading).getAttribute('aria-checked'),'false');
  await click('toggle',reading);
  await profile('weekday');
  await save.click();
  await btn('review').waitFor();
  await fit(390,844,'confirmation');
  assert.equal((await writes()).length,0,'no write before confirmation');
  assert.equal(await host.locator('.timeline').count(),0,'preview cannot modify the saved timeline');
  await page.evaluate(()=>window.delayEcho=true);
  await save.click();
  await page.waitForFunction(()=>window.writes.length>0);
  const [write]=await writes();
  assert.equal(write.input_select_id,'home_plan_programmes');
  assert.equal(write.name,'Sample programmes');
  assert.equal(write.icon,'mdi:clock');
  for(const row of [
    'A|'+portable+'|studio','L|'+portable+'|0',
    'L|'+reading+'|1',
    'P|'+reading+'|0|0|fixed|445|fixed|495|temp|3100|1',
    'P|'+reading+'|0|1|set|-12|fixed|1305|sun|72|1',
    'P|'+reading+'|1|0|fixed|445|fixed|495|temp|3100|0',
    'P|'+reading+'|2|0|set|-12|fixed|1305|stars|'+scene+'|1',
  ])assert.ok(write.options.includes(row),row);
  assert.ok(await save.isDisabled());
  await page.evaluate(async ()=>{window.delayEcho=false;await publish(window.writes[0].options);});
  await report(/confirmés par Home Assistant/i);
  assert.equal(await btn('light',portable).count(),1,'assignment survives the server echo');
  assert.ok(await host.locator('article .timeline').isVisible());
  for(const card of [host,page.locator('home-plan-card').nth(1)]){
    const aria=await card.locator('article .timeline').getAttribute('aria-label');
    assert.match(aria,/Heure locale 12:00.*07:25 – 08:15.*16:48 – 21:45/,'HA update refreshes both cards');
  }
  await page.evaluate(()=>lightState('unavailable'));
  assert.equal(await host.locator('.timeline .time-period').count(),2,'keep the schedule when the lamp is offline');
  await page.evaluate(()=>lightState('off'));
  await click('toggle',reading);
  await discard.click();
  assert.equal(await btn('toggle',reading).getAttribute('aria-checked'),'true');
  await click('toggle',reading);
  await save.click();
  // Another screen publishes the common schedule of the plug during review.
  await page.evaluate(id=>{
    const meta=JSON.stringify({rules:{[id]:{kind:'day',enabled:'input_boolean.sample',
      weekday:{start:'input_datetime.week'},weekend:{start:'input_datetime.rest'},
      vacation:{start:'input_datetime.rest'},stop:'input_datetime.end'}}});
    return publish([...window.options,...meta.match(/.{1,200}/g).map((text,i)=>'M|'+i+'|'+text)]);
  },simple);
  await report(/autre écran/i);
  assert.ok(await save.isDisabled(),'conflicting update stops confirmation');
  assert.equal((await writes()).length,1);
  await discard.click();
  await discard.click();
  await click('light',simple);
  assert.equal(await btn('toggle',simple).getAttribute('aria-checked'),'true');
  for(const [key,start] of [['weekday','06:52'],['weekend','09:37'],['vacation','09:37']]){
    await profile(key);
    await click('edit',0);
    assert.equal(await btn('time','a').inputValue(),start);
    assert.equal(await btn('time','b').inputValue(),'21:12');
    await click('cancel');
  }
  await click('toggle',simple);
  await click('restore');
  await click('accept');
  assert.equal(await btn('toggle',simple).getAttribute('aria-checked'),'true');
  assert.ok(await save.isDisabled(),'restoring the inherited profile clears its override');
  await click('toggle',reading);
  await save.click();
  await page.evaluate(()=>window.rejectWrite=true);
  await save.click();
  await report(/non confirmé/i);
  assert.ok(await save.isDisabled());
  assert.equal((await writes()).length,2,'a rejected request is not retried');
  assert.equal(await host.locator('.timeline').count(),1,'a rejected pause leaves the previous forecast intact');
  await discard.click();
  await click('toggle',reading);
  await save.click();
  await page.evaluate(()=>admin(false));
  await dialog.waitFor({state:'hidden'});
  assert.equal((await writes()).length,2);
  assert.deepEqual(await page.evaluate(()=>window.commands),[],'no commands to devices or unrelated API calls');
  assert.equal(await page.evaluate(()=>localStorage.length),0,'never store device schedules in this browser');
  assert.deepEqual(errors,[]);
  console.log('Program drawer: registry, access, edits, profiles, mobile, shared schedules, live timelines and conflict checks passed.');
}catch(error){
  if(errors.length)console.error(errors);
  throw error;
}finally{
  await browser.close();
}
