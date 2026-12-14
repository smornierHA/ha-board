/** Synthetic HA, two tabs and an intercepted origin. No access to a real dashboard. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle=process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js',import.meta.url));
const fixture=(state,friendly_name,attrs={})=>({state,attributes:{friendly_name,...attrs}});
const states={
  'light.ceiling':fixture('on','Plafonnier'),
  'light.reading':fixture('on','Liseuse de démonstration'),
  'light.simple':fixture('on','Lampe libre'),
  'light.desk':fixture('on','Bureau témoin'),
  'sensor.finish':fixture('2026-02-02T21:15:00Z','Échéance'),
  'climate.test':fixture('heat','Chauffage témoin',{temperature:21,current_temperature:18,
    min_temp:8,max_temp:28,hvac_modes:['off','heat'],supported_features:17}),
};
for(const [id,s] of Object.entries(states))s.entity_id=id;
const config={
  type:'custom:home-plan-card',preferences_id:'test-plan',compact_controls:true,
  floor:'Niveau test',room_only:true,start_room:'study',
  model:{bounds:[0,0,200,100],artwork:'',rooms:[
    {id:'study',name:'Pièce témoin',x:0,y:0,w:100,h:100,path:'M0 0H100V100H0Z'},
    {id:'guest',name:'Autre pièce',x:100,y:0,w:100,h:100,path:'M100 0H200V100H100Z'},
  ]},
  rooms:[
    {id:'study',section_order:['lights','climate'],entities:['light.simple','climate.test']},
    {id:'guest',timeline_mode:'micro-barre'},
  ],
  markers:[
    {id:'ceiling',entity:'light.ceiling',room:'study',point:[12,10],off_deadline_entity:'sensor.finish'},
    {id:'book',entity:'light.reading',room:'study',point:[70,50],off_deadline_entity:'sensor.finish',timeline_mode:'detaille'},
    {id:'desk',entity:'light.desk',room:'guest',point:[130,50],off_deadline_entity:'sensor.finish'},
  ],
};
const origin='https://plan.test/';
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync),
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
try {
  const context=await browser.newContext({viewport:{width:1180,height:940},hasTouch:true});
  const errors=[],calls=[],external=[];
  await context.exposeFunction('trackAction',(...args)=>{calls.push(args);});
  await context.route('**/*',route=>{
    if(route.request().url()===origin && route.request().isNavigationRequest()){
      return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}home-plan-card{display:block}</style>'});
    }
    external.push(route.request().url());
    return route.abort();
  });
  async function tab(blocked=false){
    const p=await context.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror',err=>errors.push(err.message));
    await p.clock.setFixedTime(new Date('2026-02-02T18:15:00Z'));
    if(blocked)await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{
      get(){throw new DOMException('Storage denied','SecurityError');},
    }));
    await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
      value:{writeText:async text=>{window.copied=text;}},
    }));
    await p.goto(origin);
    return p;
  }
  async function mount(p,id,patch={},user='reader-a'){
    if(!await p.evaluate(()=>!!customElements.get('home-plan-card')))await p.addScriptTag({path:bundle,type:'module'});
    await p.evaluate(async ({id,user,states,cfg})=>{
      await customElements.whenDefined('home-plan-card');
      const el=document.createElement('home-plan-card');
      el.id=id;
      el.hass={states,user:{id:user},config:{time_zone:'Europe/Paris'},locale:{language:'fr'},
        callWS:async msg=>{
          if(!/^config\/(entity|device|area|floor)_registry\/list$/.test(msg.type))await window.trackAction(msg);
          return [];
        },callService:window.trackAction};
      el.addEventListener('config-changed',()=>window.trackAction('config-changed'));
      el.setConfig(cfg);
      document.body.append(el);
      await el.updateComplete;
    },{id,user,states,cfg:{...config,...patch}});
    return p.locator('#'+id);
  }
  const expectMode=async (card,key,mode)=>{
    await card.locator('article[data-timeline-mode="'+mode+'"]').filter({
      has:card.page().locator('[data-light="light.'+key+'"]'),
    }).waitFor({state:'attached'});
  };
  const page=await tab(),second=await tab();
  const first=await mount(page,'first'),same=await mount(page,'same'),
    otherUser=await mount(page,'otheruser',{},'reader-b'),
    separate=await mount(page,'otherplan',{preferences_id:'another-plan'}),
    guest=await mount(page,'guest',{start_room:'guest'}),remote=await mount(second,'remote');
  const dialog=first.locator('dialog.hp-pref');
  const open=async ()=>{
    await first.locator('[data-preferences]').click();
    await dialog.waitFor();
    assert.equal(await dialog.locator('[data-pref-scope="room"]').getAttribute('aria-pressed'),'true');
  };
  const pick=(key,value)=>dialog.locator('[data-pref-'+key+(value?'="'+value+'"':'')+']').click();
  const save=async ()=>{await pick('save');await dialog.waitFor({state:'hidden'});};
  const order=()=>first.locator('aside [data-room-group]').evaluateAll(nodes=>nodes.map(el=>el.dataset.roomGroup));
  const baseline=async card=>{
    await expectMode(card,'ceiling','arriere-plan');
    await expectMode(card,'reading','detaille');
    await expectMode(card,'simple','desactive');
  };
  await baseline(first);
  await expectMode(guest,'desk','micro-barre');
  assert.deepEqual(await order(),['lights','climate']);
  await open();
  for(const width of [1180,768,320,390]){
    await page.setViewportSize({width,height:800});
    const fits=await dialog.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.left>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
        el.scrollWidth<=el.clientWidth+1 && el.querySelector('[data-pref-save]').getBoundingClientRect().bottom<=innerHeight+1;
    });
    assert.ok(fits,'drawer and save action fit at '+width);
  }
  await pick('mode','micro-barre');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  await baseline(first);
  assert.equal(await page.evaluate(()=>localStorage.length),0,'escape discards the draft');
  await remote.locator('[data-preferences]').click();
  await remote.locator('[data-pref-mode="detaille"]').click();
  await open();
  await pick('scope','home');
  await pick('mode','desactive');
  await save();
  await page.setViewportSize({width:1180,height:940});
  for(const card of [first,same,remote]){
    await expectMode(card,'ceiling','desactive');
    await expectMode(card,'reading','detaille');
  }
  // An older draft in another tab must not overwrite more recent preferences.
  await remote.locator('[data-pref-save]').click();
  await remote.locator('dialog.hp-pref [role=status]').filter({hasText:/ailleurs/}).waitFor();
  await remote.locator('[data-pref-cancel]').click();
  await expectMode(guest,'desk','micro-barre');
  await baseline(otherUser);
  await baseline(separate);
  await open();
  await pick('mode','micro-barre');
  await dialog.locator('[data-pref-move="climate"][data-dir="-1"]').click();
  await pick('compact');
  await pick('scope','light');
  await dialog.locator('select[data-pref-light]').selectOption('light.simple');
  assert.match(await dialog.innerText(),/Aucun horaire/);
  await pick('mode','detaille');
  await dialog.locator('select[data-pref-light]').selectOption('light.reading');
  await pick('mode','arriere-plan');
  await pick('yaml');
  const yaml=await dialog.locator('[data-pref-code]').inputValue();
  assert.match(yaml,/^timeline_mode: desactive$/m);
  assert.match(yaml,/^  - id: "study"\n    timeline_mode: micro-barre\n    compact_controls: false\n    section_order: \[climate, lights/m);
  assert.match(yaml,/^    light_timeline_modes:\n      light\.simple: detaille$/m);
  assert.match(yaml,/^  - id: "book"\n    timeline_mode: arriere-plan$/m);
  assert.doesNotMatch(yaml,/reader-a|sensor\.finish|\[object Object\]/);
  await pick('copy');
  assert.equal(await page.evaluate(()=>window.copied),yaml);
  await pick('yaml');
  await expectMode(first,'ceiling','desactive');
  assert.deepEqual(await order(),['lights','climate'],'no changes applied until Save');
  await save();
  for(const card of [first,same,remote]){
    await expectMode(card,'ceiling','micro-barre');
    await expectMode(card,'reading','arriere-plan');
    await card.locator('.hp-compact.hp-spacious').waitFor({state:'attached'});
  }
  await expectMode(first,'simple','desactive');
  assert.deepEqual(await order(),['climate','lights']);
  await baseline(otherUser);
  await baseline(separate);
  await second.reload();
  const reloaded=await mount(second,'restored');
  await expectMode(reloaded,'reading','arriere-plan');
  await expectMode(reloaded,'ceiling','micro-barre');
  const plan=await mount(second,'plan',{start_room:undefined,room_only:false});
  await plan.locator('.hpf-zone').first().click();
  await expectMode(plan,'reading','arriere-plan');
  await plan.locator('[data-preferences]').click();
  await plan.locator('select[data-pref-room]').selectOption('guest');
  assert.equal(await plan.locator('[data-pref-mode="micro-barre"]').getAttribute('aria-pressed'),'true');
  assert.equal(await plan.locator('[data-pref-compact]').getAttribute('aria-checked'),'true');
  await plan.locator('[data-pref-mode="detaille"]').click();
  await second.keyboard.press('Escape');
  await plan.locator('[data-room-back]').click();
  await plan.locator('.hpf-zone').last().click();
  await expectMode(plan,'desk','micro-barre');
  const switchUser=user=>reloaded.evaluate(async (el,id)=>{
    el.hass={...el.hass,user:{id}};
    await el.updateComplete;
  },user);
  await reloaded.locator('[data-preferences]').click();
  await reloaded.locator('[data-pref-mode="detaille"]').click();
  await switchUser('reader-b');
  await reloaded.locator('dialog.hp-pref').waitFor({state:'hidden'});
  await baseline(reloaded);
  await switchUser('reader-a');
  await expectMode(reloaded,'reading','arriere-plan');
  await open();
  await pick('scope','light');
  await dialog.locator('select[data-pref-light]').selectOption('light.reading');
  await pick('mode','inherit');
  await save();
  await expectMode(first,'reading','detaille');
  await expectMode(first,'ceiling','micro-barre');
  await open();
  await pick('reset');
  await pick('cancel');
  await expectMode(first,'ceiling','micro-barre');
  await open();
  await pick('reset');
  await save();
  for(const card of [first,same,reloaded])await baseline(card);
  assert.deepEqual(await order(),['lights','climate']);
  assert.equal(await first.locator('.hp-spacious').count(),0);
  assert.equal(await page.evaluate(()=>localStorage.length),0);

  // A dashboard can be mounted before the signed-in user is known.
  const loading=await mount(page,'loading',{},null);
  await loading.locator('[data-preferences]').click();
  await loading.locator('[data-pref-mode="micro-barre"]').click();
  await loading.locator('[data-pref-save]').click();
  await expectMode(loading,'ceiling','micro-barre');
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  await loading.evaluate(el=>{el.hass={...el.hass,user:{id:'reader-b'}};});
  await baseline(loading);

  const invalid=await page.evaluate(cfg=>[
    {timeline_mode:'neon'}, {preferences_id:'bad key'}, {compact_controls:1},
    {section_order:['door']}, {rooms:[{id:'study',timeline_mode:'blue'}]},
    {rooms:[{id:'study',light_timeline_modes:{'switch.one':'desactive'}}]},
    {rooms:[{id:'study',light_programs:{'switch.one':'sensor.one'}}]},
    {rooms:[{id:'study',light_programs:{'light.one':'script.one'}}]},
    {rooms:[{id:'study',light_programs:[]}]},
    {markers:[{...cfg.markers[0],timeline_mode:'on'}]},
  ].map(patch=>{
    try{document.createElement('home-plan-card').setConfig({...cfg,...patch});return false;}
    catch{return true;}
  }),config);
  assert.ok(invalid.every(Boolean),'reject invalid settings on every scope');
  // The same room id on two floors without human-readable labels must stay isolated.
  const floors=await mount(second,'floors',{
    preferences_id:'floors',floor:undefined,start_room:undefined,room_only:false,
    levels:[{id:'upper',model:config.model,rooms:config.rooms,markers:config.markers}],
  });
  const enterStudy=async level=>{
    await floors.locator('[data-level="'+level+'"]').click();
    await floors.locator('.hpf-zone').first().click();
  };
  await enterStudy('upper');
  await floors.locator('[data-preferences]').click();
  await floors.locator('[data-pref-mode="micro-barre"]').click();
  await floors.locator('[data-pref-yaml]').click();
  assert.match(await floors.locator('[data-pref-code]').inputValue(),
    /^levels:\n  - id: "upper"\n    rooms:\n      - id: "study"\n        timeline_mode: micro-barre$/m);
  await floors.locator('[data-pref-save]').click();
  await expectMode(floors,'ceiling','micro-barre');
  await floors.locator('[data-room-back]').click();
  await enterStudy('primary');
  await baseline(floors);
  await floors.locator('[data-room-back]').click();
  await enterStudy('upper');
  await expectMode(floors,'ceiling','micro-barre');

  await second.evaluate(()=>localStorage.setItem('home-plan-card:prefs:v1:reader-a:corrupt','{'));
  await baseline(await mount(second,'corrupt',{preferences_id:'corrupt'}));
  const blocked=await tab(true),temporary=await mount(blocked,'temporary');
  await temporary.locator('[data-preferences]').click();
  await temporary.locator('dialog.hp-pref [role=status]').filter({hasText:/temporaires/}).waitFor();
  await temporary.locator('[data-pref-mode="micro-barre"]').click();
  await temporary.locator('[data-pref-save]').click();
  await expectMode(temporary,'ceiling','micro-barre');
  await blocked.reload();
  await baseline(await mount(blocked,'ephemeral'));
  assert.deepEqual(errors,[]);
  assert.deepEqual(calls,[],'no equipment, schedule, or dashboard configuration writes');
  assert.deepEqual(external,[]);
  console.log('Preferences: scope precedence, drawer, mobile, draft, YAML, multi-card, account and tab isolation, reset and blocked storage passed.');
} finally { await browser.close(); }
