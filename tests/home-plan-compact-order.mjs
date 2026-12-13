/** Synthetic scenes and a fake HA host. No real service or network requests. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle = process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js',import.meta.url));
const defaults=['lights','covers','openings','favorites','media','climate'];
const prioritized=['climate','covers','lights','openings','favorites','media'];
const scene={
  version:1, size:[4,3.5], camera:{fit:true},
  objects:[
    {type:'desk',at:[-1,0,0],size:[1,.7,.6],bind:'task'},
    {type:'window',at:[0,1.2,1.75],size:[1.4,2,.1],cover:'shade'},
  ],
  hotspots:[
    {key:'task',label:'Liseuse',at:[-1,1,0]},
    {key:'shade',label:'Volet test',at:[0,1.5,1.75]},
  ],
};
const fixture=(state,friendly_name,attrs={})=>({state,attributes:{friendly_name,...attrs}});
const states={
  'climate.test':fixture('heat','Thermostat test',{temperature:21,current_temperature:18,hvac_action:'idle',
    min_temp:8,max_temp:28,hvac_modes:['off','heat'],supported_features:17,
    preset_modes:['comfort','eco','frost_protection','away','none'],preset_mode:'comfort'}),
  'cover.a':fixture('open','Volet gauche',{current_position:72,supported_features:15}),
  'cover.b':fixture('closed','Volet droit',{current_position:0,supported_features:15}),
  'binary_sensor.left':fixture('on','Verrière gauche',{device_class:'window'}),
  'media_player.demo':fixture('off','Téléviseur',{supported_features:384}),
  'light.demo':fixture('on','Liseuse'),
  'fan.demo':fixture('off','Ventilation'),
};
for (const [id,s] of Object.entries(states))s.entity_id=id;
const model={
  bounds:[0,0,100,100],artwork:'<path d="M0 0H100V100H0Z"/>',
  rooms:[{id:'sample',name:'Pièce témoin',x:0,y:0,w:100,h:100,path:'M0 0H100V100H0Z'}],
};
const room={id:'sample',compact_controls:true,entities:Object.keys(states)};
const first={...room,section_order:['climate','covers','climate'],
  scene,scene_entities:{task:'light.demo',shade:'cover.a'},default_view:'3d'};
const base={type:'custom:home-plan-card',floor:'Niveau A',model,rooms:[room]};
const config={...base,levels:[{id:'upper',floor:'Niveau B',model,rooms:[first]}]};
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync),
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
try {
  const page=await browser.newPage({viewport:{width:1150,height:940},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.route('**/*',r=>r.abort());
  await page.setContent('<!doctype html><style>body{margin:0}home-plan-card{display:block}</style>');
  await page.addScriptTag({path:bundle,type:'module'});
  await page.evaluate(async ({states,base,first})=>{
    await customElements.whenDefined('home-plan-card');
    window.calls=[];
    window.card=document.createElement('home-plan-card');
    card.hass={states,locale:{language:'fr'},callWS:async()=>[],callService:async(...args)=>calls.push(args)};
    card.setConfig({...base,rooms:[first],room_only:true,start_room:first.id});
    document.body.append(card);
    await card.updateComplete;
  },{states,base,first});
  const compact=page.locator('home-plan-card .hp-compact');
  const controls=compact.locator('aside');
  const order=()=>controls.locator('[data-room-group]').evaluateAll(els=>els.map(el=>el.dataset.roomGroup));
  const thermostat=controls.locator('[data-heat-plus]');
  const check=async expected=>{
    await controls.waitFor();
    assert.deepEqual(await order(),expected);
    assert.deepEqual(await controls.locator('[data-room-group]').evaluateAll(els=>
      els.map(el=>[el.getBoundingClientRect().top,el.dataset.roomGroup]).sort((a,b)=>a[0]-b[0]).map(r=>r[1])),expected);
  };
  await compact.locator('home-plan-room-scene canvas').waitFor();
  await check(prioritized);
  assert.ok(await thermostat.isVisible());
  assert.equal(await controls.locator('[data-cover-preset]').count(),3);
  assert.equal(await controls.locator('[data-group=cover]').count(),1);
  assert.equal(await controls.locator('.motor').count(),2);
  for(const width of [320,375,390,540,768,860,861,1024,1366]){
    await page.setViewportSize({width,height:900});
    await check(prioritized);
    const profiles=controls.locator('.hpf-heat-profiles summary');
    await profiles.click();
    assert.ok(await controls.locator('[data-heat-preset]').first().isVisible());
    const overflow=await controls.evaluate(el=>Math.max(document.documentElement.scrollWidth-window.innerWidth,
      ...Array.from(el.querySelectorAll('button,summary,[data-room-group]'),e=>e.scrollWidth-e.clientWidth)));
    assert.ok(overflow<=1,'overflow by '+overflow+' px at '+width);
    await profiles.click();
    if(process.env.ORDER_CAPTURE && [390,1366].includes(width))
      await compact.screenshot({path:process.env.ORDER_CAPTURE+'-'+width+'.png'});
  }
  await controls.locator('[data-room-climate]').click();
  assert.ok(!await thermostat.isVisible());
  await page.evaluate(async ()=>{
    const states=card.hass.states;
    card.hass={...card.hass,states:{...states,'light.demo':{...states['light.demo'],state:'off'}}};
    await card.updateComplete;
  });
  assert.ok(!await thermostat.isVisible(),'refresh must respect a manual collapse');
  await controls.locator('[data-room-climate]').click();
  await thermostat.focus();
  await page.evaluate(async ()=>{
    const states=card.hass.states;
    card.hass={...card.hass,states:{...states,'cover.a':{...states['cover.a'],state:'unavailable'}}};
    await card.updateComplete;
  });
  assert.ok(await thermostat.evaluate(el=>el.getRootNode().activeElement===el),'controls keep focus');
  const setConfig=c=>page.evaluate(async c=>{card.setConfig(c);await card.updateComplete;},c);
  await setConfig(config);
  const zone=page.locator('home-plan-card .hpf-zone');
  await zone.click();
  await check(defaults);
  assert.ok(!await thermostat.isVisible(),'other rooms retain default disclosure');
  await compact.locator('[data-room-back]').click();
  await page.locator('[data-level=upper]').click();
  await zone.click();
  await check(prioritized);
  assert.ok(await thermostat.isVisible(),'map entry honors the upper level order');
  await compact.locator('[data-room-back]').click();
  await page.locator('[data-level=primary]').click();
  await setConfig({...base,rooms:[{...room,section_order:['media','climate','covers'],
    entities:['light.demo','climate.test','cover.b']}],room_only:true,start_room:'sample'});
  await check(['climate','covers','lights']);
  assert.ok(!await thermostat.isVisible(),'climate was not explicitly placed first');
  assert.equal(await controls.locator('[data-group=cover]').count(),0);
  for(const bad of ['climate',null,['heat'],['__proto__'],[{}]]){
    await assert.rejects(setConfig({...base,rooms:[{...room,section_order:bad}]}),/section_order/);
  }
  await check(['climate','covers','lights']);
  await page.evaluate(async config=>{
    card.remove();
    customElements.define('ha-form',class extends HTMLElement {});
    window.editor=customElements.get('home-plan-card').getConfigElement();
    editor.hass=card.hass;
    editor.setConfig(config);
    window.changes=[];
    editor.addEventListener('config-changed',e=>changes.push(e.detail.config));
    document.body.append(editor);
    await editor.updateComplete;
  },config);
  await page.setViewportSize({width:390,height:900});
  const list=page.locator('.section-order');
  await list.locator('summary').click();
  await page.locator('[data-editor-level]').selectOption('upper');
  await list.locator('[data-section-key=covers] [data-step="-1"]').click();
  const saved=await page.evaluate(()=>changes.at(-1));
  assert.deepEqual(saved.levels[0].rooms[0].section_order,['covers','climate',...prioritized.slice(2)]);
  assert.deepEqual(saved.rooms,base.rooms,'other level is untouched');
  assert.deepEqual(saved.levels[0].rooms[0].scene,scene,'scene kept intact');
  assert.ok(await list.locator('[data-section-key=covers] [data-step="-1"]').isDisabled());
  assert.ok(await list.locator('[data-section-key=covers] [data-step="1"]').evaluate(el=>el.getRootNode().activeElement===el));
  await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(()=>changes.at(-1).levels[0].rooms[0].section_order),prioritized);
  await list.locator('[data-order-reset]').click();
  assert.equal(await page.evaluate(()=>Object.hasOwn(changes.at(-1).levels[0].rooms[0],'section_order')),false);
  assert.deepEqual(await page.evaluate(()=>calls),[]);
  assert.deepEqual(errors,[]);
  console.log('Compact order: room-specific sequence, disclosure, focus, 3D, grouped controls, validation and editor passed.');
} finally { await browser.close(); }
