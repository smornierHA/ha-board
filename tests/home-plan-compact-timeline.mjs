/** Synthetic daylight, schedule and one-time deadlines. No HA connection. */
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {daylight} from '../src/candidate/home-plan-solar.js';
import {offDeadline,scheduledLight} from '../src/candidate/home-plan-compact-schedule.js';

const zone={time_zone:'Europe/Paris'};
const place={...zone,latitude:45,longitude:5};
const today=Date.UTC(2025,1,8)/1000;
const solar={next_rising:'2025-02-08T07:00:00Z',next_setting:'2025-02-08T17:00:00Z'};
const tomorrow={next_rising:'2025-02-09T08:30:00Z',next_setting:'2025-02-09T17:55:00Z'};
assert.deepEqual(daylight(zone,solar,today),{rise:8*3600,set:18*3600,estimated:false});
assert.equal(daylight(zone,tomorrow,today),null,'next day is not an alias for today');
const partial=daylight(place,{...solar,next_rising:tomorrow.next_rising},today);
assert.equal(partial.set,18*3600);
assert.ok(partial.estimated && Math.abs(partial.rise-7.85*3600)<2*60);
assert.equal(daylight({...place,time_zone:'Invalid/Zone'},solar,today),null);
assert.equal(daylight({...place,latitude:89},{},today),null);
assert.equal(daylight({...place,longitude:300},{},today),null);
for(const [month,day,rise,set] of [[2,29,7.45,20.06],[9,25,7.15,17.64]]){
  const dst=daylight(place,{},Date.UTC(2026,month,day)/1000);
  assert.ok(Math.abs(dst.rise-rise*3600)<120 && Math.abs(dst.set-set*3600)<120,'solar offset at transition');
}
const now=new Date('2025-02-08T15:40:00Z');
const state=(state,attributes={})=>({state,attributes});
const deadline=state('2025-02-08 18:00:00',{has_date:true,has_time:true,timestamp:Date.parse('2025-02-08T17:00:00Z')/1000});
const event=offDeadline(deadline,zone.time_zone,now);
assert.equal(event.title,'Extinction à 18 h 00');
assert.equal(event.countdown,'Dans 1 h 20');
for(const invalid of ['unknown','unavailable','18:00:00','2025-02-07T18:00:00Z','2025-02-08T18:00:00']){
  assert.equal(offDeadline(state(invalid),zone.time_zone,now),null);
}
const schedule={
  weekday_entity:'input_datetime.workday',weekend_entity:'input_datetime.weekend',
  off_entity:'input_datetime.stop',extension_entity:'input_datetime.once',script_entity:'script.demo',
};
const states={
  'light.festive':state('on'),'light.lamp':state('off'),'light.desk':state('off'),
  'sensor.status':state('Extinction à 22:00 · dans 5 h 20'),
  'sensor.deadline':state('2025-02-08T17:00:00Z'),'sun.sun':state('above_horizon',solar),
  [schedule.weekday_entity]:state('07:00:00'),[schedule.weekend_entity]:state('08:30:00'),
  [schedule.off_entity]:state('22:00:00'),[schedule.extension_entity]:state('2000-01-01 00:00:00'),
  [schedule.script_entity]:state('off'),
};
function scheduleAt(when,changes={}) {
  const values={...states,...changes};
  return scheduledLight({schedule,lit:true,status:values['sensor.status'].state,
    getState:id=>values[id],timeZone:zone.time_zone,now:new Date(when)}).timeline;
}
assert.deepEqual(scheduleAt('2025-02-10T10:00:00Z').periods,[{from:7*3600,to:22*3600}]);
const late={[schedule.off_entity]:state('23:50:00'),[schedule.extension_entity]:state('2025-02-10 00:20:00')};
assert.deepEqual(scheduleAt('2025-02-09T22:58:00Z',late).periods,[{from:8.5*3600,to:24*3600+1200}]);
assert.deepEqual(scheduleAt('2025-02-09T23:01:00Z',late).periods,[{from:0,to:1200},{from:7*3600,to:85800}]);
assert.equal(scheduleAt(now,{[schedule.off_entity]:state('unavailable')}),undefined);

const config={type:'custom:home-plan-card',room_only:true,start_room:'sample',floor:'Niveau test',
  model:{bounds:[0,0,100,100],artwork:'',rooms:[{id:'sample',name:'Pièce témoin',x:0,y:0,w:100,h:100,path:'M0 0H100V100H0Z'}]},
  rooms:[{id:'sample',compact_controls:true,timeline_mode:'detaille',entities:['light.lamp','light.festive','light.desk']}],
  markers:[
    {id:'garland',room:'sample',name:'Guirlande',entity:'light.festive',point:[12,10],icon:'mdi:pine-tree',
      schedule,status_entity:'sensor.status',hide_when_unavailable:true},
    {id:'desk',room:'sample',name:'Liseuse',entity:'light.desk',point:[43,10],off_deadline_entity:'sensor.deadline'},
  ]};
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync),
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
try {
  const page=await browser.newPage({viewport:{width:1160,height:1000},timezoneId:'Asia/Tokyo'});
  const errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>r.abort());
  await page.clock.install({time:new Date(now.getTime()-15000)});
  await page.clock.pauseAt(now);
  await page.setContent('<!doctype html><style>body{margin:0}home-plan-card{display:block}</style>');
  await page.addScriptTag({path:process.env.HOME_PLAN_BUILD_OUTPUT ||
    fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js',import.meta.url)),type:'module'});
  await page.evaluate(async ({states,config,place})=>{
    await customElements.whenDefined('home-plan-card');
    window.calls=[];
    window.card=document.createElement('home-plan-card');
    card.hass={states,config:place,locale:{language:'fr'},callWS:async()=>[],callService:async(...a)=>calls.push(a)};
    card.setConfig(config);
    document.body.append(card);
    await card.updateComplete;
  },{states,config,place});
  const compact=page.locator('home-plan-card .hp-compact');
  const tile=compact.locator('article').filter({has:page.locator('[data-light="light.festive"]')});
  const timeline=tile.locator('.timeline');
  const label=()=>timeline.getAttribute('aria-label');
  const update=(patch,config)=>page.evaluate(async ({patch,config})=>{
    card.hass={...card.hass,states:{...card.hass.states,...patch},config:config||card.hass.config};
    await card.updateComplete;
  },{patch,config});
  await timeline.waitFor();
  assert.equal(await tile.getAttribute('data-timeline-mode'),'detaille');
  assert.match(await label(),/16:40 · Programme 08:30 – 22:00 .*Lever 08:00 · Coucher 18:00/);
  assert.equal(await compact.locator('.timeline').count(),1,'off lamp and ordinary lights remain compact');
  for(const width of [320,350,390,540,768,860,861,1024,1366]){
    await page.setViewportSize({width,height:1000});
    const result=await timeline.evaluate(el=>{
      const {x,width}=el.getBoundingClientRect();
      const position=sel=>{const b=el.querySelector(sel).getBoundingClientRect();return (b.x+b.width/2-x)/width;};
      return {
        overflow:Math.max(document.documentElement.scrollWidth-window.innerWidth,
          ...Array.from(el.closest('article').querySelectorAll('button,.time-info,.line'),e=>e.scrollWidth-e.clientWidth)),
        cursor:position('.time-cursor'), stop:position('.time-stop'),
        backdrop:getComputedStyle(el.querySelector('.sky-haze')).backgroundImage,
      };
    });
    assert.ok(result.overflow<=1,'no overflow at '+width);
    assert.ok(Math.abs(result.cursor-1000/1440)<.002 && Math.abs(result.stop-22/24)<.002);
    assert.match(result.backdrop,/gradient/);
    if(process.env.HOME_PLAN_QA_OUTPUT && [320,390,1366].includes(width)){
      mkdirSync(process.env.HOME_PLAN_QA_OUTPUT,{recursive:true});
      await tile.screenshot({path:process.env.HOME_PLAN_QA_OUTPUT+'/day-'+width+'.png'});
    }
  }
  await page.clock.fastForward(60100);
  assert.match(await label(),/16:41/,'the minute advances without HA events');
  await update({'sun.sun':state('below_horizon',tomorrow)});
  assert.match(await label(),/Soleil estimé/);
  assert.doesNotMatch(await label(),/09:30|18:55/);
  await update({},zone);
  assert.equal(await timeline.locator('.sky-arc').count(),0,'no false daylight without local events or coordinates');
  await update({'sun.sun':state('above_horizon',solar)});
  assert.equal(await timeline.locator('.sky-arc').count(),1);
  await update({[schedule.extension_entity]:state('2025-02-08 22:30:00'),'sensor.status':state('Extinction à 22:30 · dans 5 h 49')});
  assert.match(await label(),/08:30 – 22:30/);
  assert.equal(await tile.locator('[data-schedule-operation=cancel]').count(),1);
  await update({[schedule.extension_entity]:states[schedule.extension_entity],'sensor.status':states['sensor.status']});
  assert.match(await label(),/08:30 – 22:00/);
  await update({'light.festive':state('off'),'sensor.status':state('Allumage à 08:30 · dans 15 h 49')});
  assert.match(await label(),/08:30 – 22:00/,'manual off leaves the planned interval intact');
  assert.match(await tile.innerText(),/Éteint/);
  await update({'sensor.status':state('Allumage non confirmé · 08:30')});
  assert.equal(await timeline.count(),0,'failures take precedence over illustration');
  await update({'sensor.status':state('unavailable'),'light.desk':state('on')});
  assert.equal(await tile.count(),0,'seasonal marker hidden');
  assert.equal(await compact.locator('.timeline').count(),1);
  assert.match(await compact.locator('.timeline').getAttribute('aria-label'),/Liseuse .*Extinction prévue à 18:00/);
  assert.equal(await compact.locator('[data-schedule-operation]').count(),0);
  await update({'sensor.deadline':state('2025-02-08T23:20:00Z')});
  assert.match(await compact.locator('.day-timer').innerText(),/demain/);
  assert.equal(await compact.locator('.time-stop').count(),0,'never draw tomorrow’s cutoff today');
  await update({'sensor.deadline':state('2025-02-08T15:42:00Z')});
  await page.clock.fastForward(60100);
  assert.equal(await compact.locator('.timeline').count(),0);
  const stopped=()=>page.evaluate(()=>!card._stopTimeline);
  assert.ok(await stopped(),'room clock removed when last visible schedule expires');
  await update(states);
  assert.ok(!await stopped());
  await page.evaluate(()=>card.remove());
  assert.ok(await stopped(),'disconnect removes clock');
  await page.evaluate(async()=>{document.body.append(card);await card.updateComplete;});
  assert.ok(!await stopped(),'reconnect reinstates one clock');

  const desk=compact.locator('article').filter({has:page.locator('[data-light="light.desk"]')});
  const modeOf=tile=>tile.getAttribute('data-timeline-mode');
  const grid=compact.locator('.lights');
  const ordinary=grid.locator('article').filter({has:page.locator('[data-light="light.lamp"]')});
  await update({'light.desk':state('on')});
  for(const mode of ['arriere-plan','micro-barre','desactive']){
    const settings=structuredClone(config);
    // Exercise both the default and an explicit room preference.
    if(mode==='arriere-plan') delete settings.rooms[0].timeline_mode;
    else settings.rooms[0].timeline_mode=mode;
    await page.evaluate(async cfg=>{card.setConfig(cfg);await card.updateComplete;},settings);
    assert.equal(await modeOf(tile),mode);
    assert.equal(await modeOf(desk),mode);
    assert.equal(await modeOf(ordinary),'desactive');
    assert.equal(await grid.locator('.timeline').count(),mode==='desactive'?0:2);
    assert.equal(await grid.locator('.sky-arc').count(),mode==='arriere-plan'?2:0);
    assert.equal(await grid.locator('.day-hours,.day-timer').count(),0);
    assert.equal(await tile.locator('[data-schedule-operation=extend]').count(),1);
    assert.match(await desk.innerText(),/18:00/);
    if(mode!=='desactive'){
      const rail=timeline.locator('.time-rail');
      assert.equal((await rail.boundingBox()).height,3);
      assert.match(await label(),/16:42 · Programme 08:30 – 22:00/);
      if(mode==='micro-barre'){
        assert.equal(await rail.locator('.time-stop').count(),0);
        const paint=()=>rail.evaluate(el=>getComputedStyle(el).backgroundImage);
        assert.match(await paint(),/gradient/);
        await update({'sun.sun':state('unavailable')},zone);
        assert.equal(await paint(),'none','missing solar times leave the rail neutral');
        await update({'sun.sun':states['sun.sun']},place);
      }
    }
    await update({[schedule.extension_entity]:state('2025-02-08 22:30:00'),'sensor.status':state('Extinction à 22:30 · dans 5 h 48')});
    assert.match(await tile.innerText(),/22:30/);
    assert.equal(await tile.locator('[data-schedule-operation=cancel]').count(),1);
    for(const width of [320,350,390,540,768,860,861,1024,1366]){
      await page.setViewportSize({width,height:1000});
      const overflow=await grid.evaluate(el=>Math.max(el.scrollWidth-el.clientWidth,
        ...[...el.querySelectorAll('button,.state,.line')].map(e=>e.scrollWidth-e.clientWidth)));
      assert.ok(overflow<=1,mode+' no overflow at '+width);
      const box=await tile.boundingBox(), narrow=await desk.boundingBox();
      assert.ok(narrow.width<box.width/2,'single deadline shares a row');
      assert.equal(box.height,96,mode+' recurring light at '+width);
      assert.equal(narrow.height,96,mode+' one-time light at '+width);
      if(process.env.HOME_PLAN_QA_OUTPUT && [320,390,861,1366].includes(width)){
        await grid.screenshot({path:process.env.HOME_PLAN_QA_OUTPUT+'/'+mode+'-'+width+'.png'});
      }
    }
    await update({'sensor.status':state('Extinction non confirmée · 22:30')});
    assert.equal(await tile.locator('.failed-alert').count(),1);
    assert.equal(await modeOf(tile),'desactive');
    await update({...states,'light.desk':state('on')});
  }
  // A light without a marker can display two periods, including a night
  // spanning midnight. More specific marker controls still win.
  const native=structuredClone(config);
  native.rooms[0].light_programs={'light.lamp':'sensor.windows','light.festive':'sensor.windows','light.desk':'sensor.windows'};
  const windows=state(JSON.stringify([
    ['2025-02-08T06:00:00+01:00','2025-02-08T09:00:00+01:00'],
    ['2025-02-08T17:10:00+01:00','2025-02-09T08:20:00+01:00'],
  ]));
  await update({'sensor.windows':windows});
  for(const mode of ['detaille','arriere-plan','micro-barre','desactive']){
    native.rooms[0].light_timeline_modes={'light.lamp':mode};
    await page.evaluate(async cfg=>{card.setConfig(cfg);await card.updateComplete;},native);
    assert.equal(await modeOf(ordinary),mode);
    assert.equal(await ordinary.locator('[data-schedule-operation]').count(),0);
    assert.equal(await ordinary.locator('.time-period').count(),mode==='desactive'?0:2);
    if(mode!=='desactive'){
      const forecast=await ordinary.locator('.timeline').getAttribute('aria-label');
      assert.match(forecast,/Plages prévues 06:00 – 09:00 et 17:10 – 08:20 \(\+1 j\)/);
    }
    assert.match(await ordinary.locator('.light-info').getAttribute('title')+' '+await ordinary.innerText(),/Début prévu à 17 h 10/);
    await update({'light.lamp':state('on')});
    assert.match(await ordinary.locator('.light-info').getAttribute('title')+' '+await ordinary.innerText(),/Fin prévue demain à 08 h 20/);
    assert.match(await compact.locator('[data-room-summary=lights]').textContent(),/Extinction à 22 h 00/);
    assert.match(await desk.innerText(),/18 h 00/);
    for(const width of [320,390,861,1366]){
      await page.setViewportSize({width,height:1000});
      const overflow=await ordinary.evaluate(el=>Math.max(el.scrollWidth-el.clientWidth,
        ...[...el.querySelectorAll('button,.state,.line,.time-info')].map(e=>e.scrollWidth-e.clientWidth)));
      assert.ok(overflow<=1,mode+' forecast overflow '+overflow+' px at '+width);
      if(mode!=='detaille')assert.equal((await ordinary.boundingBox()).height,96);
    }
    await update({'light.lamp':state('off')});
  }
  await page.locator('[data-preferences]').click();
  await page.locator('[data-pref-scope=light]').click();
  await page.locator('select[data-pref-light]').selectOption('light.lamp');
  assert.match(await page.locator('dialog.hp-pref').innerText(),/conserve le programme/);
  await page.locator('[data-pref-cancel]').click();
  delete native.rooms[0].light_timeline_modes;
  await page.evaluate(async cfg=>{card.setConfig(cfg);await card.updateComplete;},native);
  for(const invalid of ['unavailable','unknown','[]','bad data']){
    await update({'sensor.windows':state(invalid)});
    assert.equal(await modeOf(ordinary),'desactive');
    assert.equal(await ordinary.locator('.timeline').count(),0);
  }
  const setRoom=cfg=>page.evaluate(async cfg=>{card.setConfig(cfg);await card.updateComplete;},cfg);
  const forecastTile=grid.locator('article').filter({has:page.locator('[data-light-info="light.lamp"]')});
  await update({'sensor.windows':windows});
  for(const mode of ['detaille','micro-barre','arriere-plan','desactive']){
    native.rooms[0].timeline_mode=mode;
    await setRoom(native);
    for (const value of ['unavailable','unknown',null]) {
      await update({'light.lamp':value===null?null:state(value)});
      assert.equal(await forecastTile.locator('.time-period').count(), mode==='desactive'?0:2);
      assert.match(await forecastTile.innerText(),/Indisponible/);
      assert.doesNotMatch(await forecastTile.innerText(),/Éteint|Allumé|Début prévu|Fin prévue|Dans /);
      assert.equal(await forecastTile.locator('.switch,.pill').count(),0);
      assert.equal(await modeOf(forecastTile),mode);
      assert.match(await compact.locator('[data-room-summary=lights]').textContent(),/1 indisponible/);
    }
    await update({'sensor.windows':state('[]')});
    assert.equal(await forecastTile.locator('.timeline').count(),0,'no stale periods after a programme is removed');
    await update({'light.lamp':state('on'),'sensor.windows':windows});
    assert.equal(await forecastTile.locator('.switch').count(),1);
    assert.doesNotMatch(await forecastTile.innerText(),/Indisponible/);
  }
  const managed=structuredClone(native);
  managed.rooms[0].timeline_mode='micro-barre';
  managed.rooms[0].light_group='light.test_group';
  managed.markers[0].hide_when_unavailable=false;
  Object.assign(managed.markers[0].schedule,{
    enabled_entity:'input_boolean.test_enable',vacation_mode_entity:'input_boolean.test_vacation',
    vacation_entity:'input_datetime.test_vacation',
  });
  const members={entity_id:['light.lamp','light.festive']};
  await update({
    'light.test_group':state('on',members),'input_boolean.test_enable':state('on'),
    'input_boolean.test_vacation':state('on'),'input_datetime.test_vacation':state('09:30:00'),
  });
  await setRoom(managed);
  assert.match(await label(),/09:30 – 22:00/);
  await update({'input_boolean.test_enable':state('off')});
  assert.equal(await tile.locator('.timeline,[data-schedule-operation]').count(),0);
  assert.match(await tile.innerText(),/Programme désactivé/);
  await update({'input_boolean.test_enable':state('on'),'input_boolean.test_vacation':state('off')});
  assert.match(await label(),/08:30 – 22:00/);
  await update({'light.festive':state('unavailable'),'sensor.status':state('unavailable'),
    [schedule.extension_entity]:state('2025-02-08 22:30:00')});
  assert.equal(await grid.locator('.warn .time-period').count(),1);
  assert.equal(await grid.locator('.warn .switch,[data-schedule-operation]').count(),0);
  await update({'light.test_group':state('unavailable',members)});
  assert.match(await compact.locator('.group-fault').innerText(),/Groupe indisponible/);
  assert.equal(await forecastTile.locator('.time-period').count(),2);
  await update({'light.test_group':state('unavailable')}); // HA also lost the member list.
  assert.equal(await grid.locator('.time-period').count(),3);
  assert.equal(await grid.locator('.switch,[data-schedule-operation]').count(),0);
  assert.equal(await compact.locator('[data-group="light"] button:enabled').count(),0);
  assert.doesNotMatch(await compact.locator('[data-room-summary=lights]').textContent(),/Début prévu|Fin prévue/);
  await update({'light.test_group':state('on',members),...states});
  assert.equal(await compact.locator('.group-fault').count(),0);
  assert.equal(await grid.locator('.switch').count(),2);
  await update({'light.test_group':state('unavailable')});
  await setRoom(managed);
  assert.equal(await grid.locator('.time-period').count(),0,'never reuse a previous dashboard’s members');
  await setRoom(config);
  await update(states);
  assert.deepEqual(await page.evaluate(()=>calls),[],'no equipment action during display, clock or controls refresh');
  // Hiding the drawing must never remove or change the extension controls.
  await tile.locator('[data-schedule-operation=extend]').click();
  await update({[schedule.extension_entity]:state('2025-02-08 22:30:00'),'sensor.status':state('Extinction à 22:30 · dans 5 h 48')});
  await tile.locator('[data-schedule-operation=cancel]').click();
  assert.deepEqual(await page.evaluate(()=>calls),['extend','cancel'].map(operation=>[
    'script','turn_on',{variables:{operation}},{entity_id:schedule.script_entity},
  ]));

  const dense=structuredClone(config);
  dense.rooms[0].timeline_mode='micro-barre';
  const patch={...states,'light.desk':state('on')};
  for(let i=0;i<4;i++){
    const entity='light.extra_'+i;
    dense.rooms[0].entities.push(entity);
    dense.markers.push({...config.markers[1],entity,id:'extra_'+i,name:'Spot '+i,point:[60,10+i*10]});
    patch[entity]=state(i?'unavailable':'on');
  }
  await update(patch);
  await page.evaluate(async cfg=>{card.setConfig(cfg);await card.updateComplete;},dense);
  assert.equal(await grid.locator('article').count(),7);
  assert.equal(await grid.locator('.warn[data-timeline-mode=desactive]').count(),3);
  assert.equal(await grid.locator('.timeline').count(),3);
  for(const width of [320,390,861,1366]){
    await page.setViewportSize({width,height:1000});
    assert.equal((await desk.boundingBox()).height,96,'dense one-time lights at '+width);
    if(process.env.HOME_PLAN_QA_OUTPUT) await grid.screenshot({path:process.env.HOME_PLAN_QA_OUTPUT+'/dense-'+width+'.png'});
  }
  assert.deepEqual(errors,[]);
  console.log('Four timeline modes, daylight, extension, separate deadline, placement at nine widths and cleanup passed.');
} finally {
  await browser.close();
}
