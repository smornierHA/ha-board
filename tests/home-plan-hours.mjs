/** Local browser, intercepted origin, synthetic helpers and explicit HA state acknowledgements. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle=process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js',import.meta.url));
const states={};
function entity(id,state,attributes={}){
  states[id]={entity_id:id,state,attributes};
  return id;
}
const clock=(id,time)=>entity('input_datetime.'+id,time+':00',{has_date:false,has_time:true});
const toggle=(id,on=true)=>entity('input_boolean.'+id,on?'on':'off');
const morning=(prefix,start,end)=>({start:clock(prefix+'_start',start),end:clock(prefix+'_end',end)});
const night=(prefix,wake,end,bed)=>({
  wake:clock(prefix+'_wake',wake),end:clock(prefix+'_end',end),bed:clock(prefix+'_bed',bed),
});
const bedroom={
  kind:'bedroom',weekday:night('school','06:55','08:20','20:15'),
  weekend:night('rest','08:25','09:45','21:15'),vacation:night('free','08:45','10:15','22:00'),
  enabled:toggle('night'),dusk:entity('sensor.night_start','2026-02-02T17:20:00Z'),
  offset:entity('input_number.night_delay','20.0',{min:0,max:90,step:1}),
};
const living={
  kind:'living',weekday:morning('work','07:00','08:10'),weekend:morning('weekend','08:00','10:00'),
  vacation:morning('holiday','08:50','10:45'),morning_enabled:toggle('dawn'),evening_enabled:toggle('dusk'),
  dusk:entity('sensor.accent_start','2026-02-02T17:25:00Z'),stop:clock('last','00:00'),
  offset:entity('input_number.accent_delay','25.0',{min:0,max:90,step:1}),
  accent:entity('light.lamp','on',{friendly_name:'Lampe de lecture'}),
};
const reset='2000-01-01 00:00:00';
const schedule={
  weekday_entity:clock('regular','07:15'),weekend_entity:clock('late','09:00'),
  vacation_entity:clock('holiday_tree','09:15'),vacation_mode_entity:toggle('vacation',false),
  enabled_entity:toggle('daily'),off_entity:clock('stop','22:00'),
  extension_entity:entity('input_datetime.once',reset,{has_date:true,has_time:true}),
  script_entity:entity('script.extend','off'),
};
const marker={
  id:'tree',entity:entity('light.tree','on'),room:'lounge',point:[12,10],name:'Sapin témoin',
  status_entity:entity('sensor.next_action','Extinction à 22:00 · dans 2 h 45'),
  hide_when_unavailable:true,schedule,timeline_mode:'detaille',
};
const config={
  type:'custom:home-plan-card',compact_controls:true,floor:'Étage témoin',start_room:'lounge',
  model:{bounds:[0,0,200,100],artwork:'',rooms:[
    {id:'lounge',name:'Pièce de vie',x:0,y:0,w:100,h:100,path:'M0 0H100V100H0Z'},
    {id:'sleep',name:'Chambre',x:100,y:0,w:100,h:100,path:'M100 0H200V100H100Z'},
  ]},
  rooms:[{id:'lounge',entities:[living.accent],lighting_hours:living},
    {id:'sleep',entities:[entity('light.night','off')],lighting_hours:bedroom}],
  markers:[marker],
};
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync),
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
try {
  const page=await browser.newPage({viewport:{width:1280,height:950},timezoneId:'Asia/Tokyo',locale:'fr-FR'});
  const errors=[],origin='https://hours.test/';
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
    if(route.request().url()===origin && route.request().isNavigationRequest())
      return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;background:#383440;color:white;font:16px system-ui}home-plan-card{display:block}</style>'});
    errors.push(route.request().url());
    return route.abort();
  });
  await page.clock.setFixedTime(new Date('2026-02-02T18:15:00Z'));
  await page.goto(origin);
  await page.addScriptTag({path:bundle,type:'module'});
  await page.evaluate(async ({states,config})=>{
    await customElements.whenDefined('home-plan-card');
    window.calls=[];
    window.card=document.createElement('home-plan-card');
    card.hass={states,user:{id:'viewer',is_admin:false},config:{time_zone:'Europe/Paris'},locale:{language:'fr'},
      callWS:async msg=>{
        if(!/^config\/(entity|device|area|floor)_registry\/list$/.test(msg.type))calls.push(msg);
        return [];
      },
      callService:async(...args)=>{
        calls.push(args);
        if(args[3]?.entity_id===window.refuse)throw Error('Rejected');
        // A successful RPC never simulates a state update. Each update comes from the test.
      }};
    card.addEventListener('config-changed',()=>calls.push('config-changed'));
    card.setConfig(config);
    document.body.append(card);
    await card.updateComplete;
  },{states,config});
  const update=(patch,user)=>page.evaluate(async ({patch,user})=>{
    const states={...card.hass.states};
    for(const [id,state] of Object.entries(patch))states[id]={...states[id],state};
    card.hass={...card.hass,user:user||card.hass.user,states};
    await card.updateComplete;
  },{patch,user});
  const calls=()=>page.evaluate(()=>calls);
  const expectCall=async (domain,service,data,entity_id)=>{
    await page.waitForFunction(()=>calls.length>0);
    assert.deepEqual(await page.evaluate(()=>calls.shift()),[domain,service,data,{entity_id}]);
  };
  const dialog=page.locator('dialog.hp-pref');
  const open=()=>page.locator('[data-preferences]').click();
  const tab=dialog.locator('[data-pref-hours]'),save=dialog.locator('[data-hour-save]');
  const discard=dialog.locator('[data-hour-discard]'),status=dialog.locator('[role=status]');
  const room=dialog.getByLabel('Pièce programmée'),program=dialog.getByLabel('Programme',{exact:true});
  const field=id=>dialog.locator('[data-hour="'+id+'"]');
  const profile=key=>dialog.locator('[data-hour-profile="'+key+'"]').click();
  const preview=async text=>assert.match(await dialog.locator('.hour-preview').innerText(),text);
  const report=text=>status.filter({hasText:text}).waitFor();
  const invalid=async text=>{await report(text);assert.ok(await save.isDisabled());};
  const review=async ()=>{
    await save.click();
    assert.equal(await save.innerText(),'Confirmer');
    assert.deepEqual(await calls(),[],'review must not send a service call');
  };
  const admin={id:'editor',is_admin:true};
  await open();
  assert.equal(await tab.count(),0,'non-admin can edit only display preferences');
  await update({},admin);
  await dialog.waitFor({state:'hidden'});
  await open();
  await dialog.locator('[data-pref-mode="micro-barre"]').click();
  await tab.click();
  assert.equal(await dialog.locator('[data-pref-yaml]').count(),0);
  await preview(/07:15 – 22:00.*19:15/s);
  await profile('weekend');
  await preview(/09:00 – 22:00/);
  await profile('vacation');
  await preview(/09:15 – 22:00/);
  await field(schedule.vacation_mode_entity).click();
  assert.ok(await tab.isDisabled()&&await room.isDisabled()&&await program.isDisabled());
  await field(schedule.off_entity).fill('23:30');
  await invalid(/23:29/);
  await field(schedule.off_entity).fill('19:00');
  await invalid(/échéance/);
  await discard.click();
  await field(schedule.enabled_entity).click();
  await preview(/Aucune plage/);
  assert.ok(await dialog.locator('[data-hour-extra]').isDisabled());
  await review();
  assert.match(await dialog.innerText(),/Activé → En pause/);
  await discard.click();
  await discard.click();
  await tab.click();
  assert.equal(await dialog.locator('[data-pref-mode="micro-barre"]').getAttribute('aria-pressed'),'true');
  await tab.click();

  // Distinguish a profile preview from enabling the holiday schedule in HA.
  await profile('vacation');
  await field(schedule.vacation_entity).fill('0925');
  assert.equal(await field(schedule.vacation_entity).inputValue(),'09:25');
  await field(schedule.vacation_mode_entity).click();
  await review();
  assert.match(await dialog.innerText(),/09:15 → 09:25/);
  assert.match(await dialog.innerText(),/En pause → Activé/);
  await save.click();
  await expectCall('input_datetime','set_datetime',{time:'09:25:00'},schedule.vacation_entity);
  await update({[schedule.vacation_entity]:'09:25:00'});
  await expectCall('input_boolean','turn_on',{},schedule.vacation_mode_entity);
  await update({[schedule.vacation_mode_entity]:'on'});
  await report(/confirmés par Home Assistant/);
  assert.match(await page.locator('article .timeline').getAttribute('aria-label'),/09:25 – 22:00/);
  await field(schedule.vacation_mode_entity).click();
  await review();
  await save.click();
  await expectCall('input_boolean','turn_off',{},schedule.vacation_mode_entity);
  await update({[schedule.vacation_mode_entity]:'off'});
  await report(/confirmés par Home Assistant/);
  await profile('weekday');

  // Two-step extension and cancellation act only on the configured script.
  for(const operation of ['extend','cancel']){
    const extra=dialog.locator('[data-hour-extra="'+operation+'"]');
    await extra.click();
    await discard.click();
    await extra.click();
    assert.deepEqual(await calls(),[]);
    await save.click();
    await expectCall('script','turn_on',{variables:{operation}},schedule.script_entity);
    assert.ok(await save.isDisabled());
    const extended=operation==='extend';
    await update({[schedule.extension_entity]:extended?'2026-02-02 22:30:00':reset,
      [marker.status_entity]:extended?'Extinction à 22:30 · dans 3 h 15':states[marker.status_entity].state});
    await report(/Échéance confirmée/);
    await preview(extended?/07:15 – 22:30/:/07:15 – 22:00/);
    if(extended){
      await field(schedule.enabled_entity).click();
      await invalid(/prolongation/);
      await discard.click();
    }
  }
  await dialog.locator('[data-hour-extra="extend"]').click();
  await update({[marker.entity]:'unavailable'});
  await save.click();
  await report(/Échéance modifiée ou indisponible/);
  assert.deepEqual(await calls(),[],'do not apply an obsolete extra confirmation');
  assert.ok(await dialog.locator('[data-hour-extra]').isDisabled());
  await update({[marker.entity]:'on'});
  await page.evaluate(id=>window.refuse=id,schedule.script_entity);
  await dialog.locator('[data-hour-extra="extend"]').click();
  await save.click();
  await expectCall('script','turn_on',{variables:{operation:'extend'}},schedule.script_entity);
  await report(/Modification non confirmée/);
  await page.evaluate(()=>window.refuse=null);
  await preview(/07:15 – 22:00/);

  // The accent and common group share the same schedule. No write when switching target.
  await program.selectOption('1');
  await preview(/07:00 – 08:10.*18:25 – 00:00/s);
  assert.ok(await field(living.morning_enabled).isVisible());
  await program.selectOption('2');
  assert.equal(await field(living.morning_enabled).count(),0);
  assert.ok(await field(living.evening_enabled).isVisible());
  await preview(/07:00 – 08:10.*18:25 – 00:00/s);
  for(const [width,height,device] of [[1280,950,'desktop'],[320,640],[390,844,'mobile']]){
    await page.setViewportSize({width,height});
    const fits=await dialog.evaluate(el=>{
      const body=el.querySelector('.pref-body'),action=el.querySelector('[data-hour-save]');
      return body.scrollWidth<=body.clientWidth+1&&el.scrollWidth<=el.clientWidth+1&&
        el.getBoundingClientRect().left>=-1&&action.getBoundingClientRect().bottom<=innerHeight+1;
    });
    assert.ok(fits,'drawer, fields and confirmation fit at '+width);
    if(device&&process.env.HOURS_SCREENSHOTS)
      await page.screenshot({path:process.env.HOURS_SCREENSHOTS+'-'+device+'.png'});
  }
  await program.selectOption('1');
  await field(living.morning_enabled).click();
  await preview(/18:25 – 00:00/);
  assert.equal(await dialog.locator('.hour-band i').count(),1);
  await field(living.evening_enabled).click();
  await preview(/Aucune plage/);
  await discard.click();
  await field(living.offset).fill('91');
  await invalid(/0 à 90/);
  await field(living.offset).fill('35');
  await preview(/18:35 – 00:00/);
  await field(living.weekday.start).fill('08:15');
  await invalid(/fin doit suivre/);
  await field(living.weekday.end).fill('09:00');
  await profile('weekend');
  await preview(/08:00 – 10:00.*18:35 – 00:00/s);
  await profile('weekday');
  await preview(/08:15 – 09:00.*18:35 – 00:00/s);
  await review();
  assert.match(await dialog.innerText(),/07:00 → 08:15/);
  assert.match(await dialog.innerText(),/\+25 min → \+35 min/);
  await save.click();
  await expectCall('input_datetime','set_datetime',{time:'09:00:00'},living.weekday.end);
  await page.keyboard.press('Escape');
  assert.ok(await dialog.isVisible()&&await save.isDisabled()&&await discard.isDisabled());
  assert.deepEqual(await calls(),[],'wait for an HA state update before sending the next write');
  await update({[living.weekday.end]:'09:00:00'});
  await expectCall('input_number','set_value',{value:35},living.offset);
  await update({[living.offset]:'35.0',[living.dusk]:'2026-02-02T17:35:00Z'});
  await expectCall('input_datetime','set_datetime',{time:'08:15:00'},living.weekday.start);
  await update({[living.weekday.start]:'08:15:00'});
  await report(/confirmés par Home Assistant/);
  assert.ok(await save.isDisabled());

  await room.selectOption('sleep');
  await profile('vacation');
  await preview(/00:00 – 10:15.*18:20 – 00:00/s);
  await field(bedroom.vacation.bed).fill('17:59');
  await invalid(/18:00/);
  await discard.click();
  await field(bedroom.enabled).click();
  await preview(/Aucune plage/);
  await review();
  await update({[bedroom.weekday.end]:'08:30:00'});
  await invalid(/autre écran/);
  await discard.click();
  await discard.click();
  await update({[bedroom.offset]:'unavailable'});
  await invalid(/indisponible/);
  await update({[bedroom.offset]:'20.0'});
  await discard.click();
  await field(bedroom.enabled).click();
  await field(bedroom.vacation.bed).fill('21:40');
  await review();
  await page.evaluate(id=>window.refuse=id,bedroom.vacation.bed);
  await save.click();
  await expectCall('input_boolean','turn_off',{},bedroom.enabled);
  await update({[bedroom.enabled]:'off'});
  await expectCall('input_datetime','set_datetime',{time:'21:40:00'},bedroom.vacation.bed);
  await invalid(/1 \/ 2 confirmés/);
  await discard.click();
  assert.equal(await field(bedroom.vacation.bed).inputValue(),'22:00');
  assert.equal(await field(bedroom.enabled).getAttribute('aria-checked'),'false');
  await page.evaluate(()=>window.refuse=null);
  await field(bedroom.enabled).click();
  await review();
  await save.click();
  await expectCall('input_boolean','turn_on',{},bedroom.enabled);
  // The promise resolved, but HA never echoed the value. Do not retry or pretend success.
  await status.filter({hasText:/0 \/ 1 confirmés/}).waitFor({timeout:9000});
  assert.ok(await save.isDisabled());
  await discard.click();
  assert.equal(await field(bedroom.enabled).getAttribute('aria-checked'),'false');
  await field(bedroom.enabled).click();
  await review();
  await update({},{...admin,is_admin:false});
  assert.equal(await save.count(),0,'loss of admin role revokes pending confirmation');
  assert.equal(await page.evaluate(()=>localStorage.length),0,'never store shared hours locally');
  assert.deepEqual(await calls(),[]);
  assert.deepEqual(errors,[]);

  const rejected=await page.evaluate(config=>{
    const bad=mutate=>{
      const c=structuredClone(config);
      mutate(c.rooms[0].lighting_hours,c.rooms[1].lighting_hours,c.markers[0].schedule);
      try{document.createElement('home-plan-card').setConfig(c);return false;}catch{return true;}
    };
    return [
      bad(l=>l.accent='switch.bad'),bad(l=>l.weekday.end=l.weekday.start),
      bad((l,b)=>b.offset='script.bad'),bad((l,b)=>delete b.weekend.bed),
      bad((l,b,s)=>s.enabled_entity='light.bad'),bad((l,b,s)=>delete s.vacation_entity),
    ];
  },config);
  assert.ok(rejected.every(Boolean),'reject unsafe or ambiguous schedule bindings');
  console.log('Hours: profiles, preview, pause, role, confirmation, acknowledgements, stale drafts, partial failure and one-off extension passed.');
} finally { await browser.close(); }
