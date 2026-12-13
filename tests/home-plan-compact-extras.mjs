/** Browser checks with local fixtures. All HA calls are captured by the fake card host. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle = process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js',import.meta.url));
const config = {
  type: 'custom:home-plan-card', room_only: true, start_room: 'studio',
  model: {
    floor: 'Niveau test', bounds: [0,0,120,100],
    artwork: '<path d="M0 0H120V100H0Z"/>',
    rooms: [{id:'studio',name:'Studio fictif',x:0,y:0,w:120,h:100,path:'M0 0H120V100H0Z'}],
  },
  media_options: [{entity:'media_player.tv',aliases:['media_player.panel'],
    state_entity:'media_player.panel',command_entity:'media_player.panel',
    off_service:'samsungtv_smart.set_art_mode'}],
};
const room = {id:'studio',compact_controls:true,default_view:'2d'};
const fixture = (state,friendly_name,attrs={})=>({state,attributes:{friendly_name,...attrs}});
const states = {
  'binary_sensor.left': fixture('on','Verrière gauche',{device_class:'window'}),
  'binary_sensor.right': fixture('off','Verrière droite',{device_class:'window'}),
  'binary_sensor.patio': fixture('unknown','Porte de la petite cour',{device_class:'door'}),
  'binary_sensor.person': fixture('on','Occupation du studio',{device_class:'occupancy'}),
  'binary_sensor.omit': fixture('on','Exclue',{device_class:'door'}),
  'sensor.details': fixture('idle','État du four'),
  'sensor.humidity': fixture('52','Humidité',{device_class:'humidity',unit_of_measurement:'%'}),
  'sensor.reading': fixture('18','Température test',{device_class:'temperature',unit_of_measurement:'°C'}),
  'media_player.panel': fixture('playing','Panneau',{supported_features:384}),
  'media_player.tv': fixture('on','Téléviseur avec nom particulièrement long'),
  'vacuum.demo': fixture('docked','Robot de démonstration Robot de démonstration'),
  'climate.test': fixture('heat','Radiateur',{temperature:21,current_temperature:18,hvac_action:'idle',
    min_temp:8,max_temp:28,hvac_modes:['off','heat'],supported_features:17,
    preset_modes:['comfort','eco','frost_protection','away','none']}),
};
for (const [id,s] of Object.entries(states)) s.entity_id=id;
const browser = await chromium.launch({
  executablePath:process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync),
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({viewport:{width:1024,height:1000}});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4500);
  await page.route('**/*',r=>r.abort());
  await page.setContent('<!doctype html><style>body{margin:0}home-plan-card{display:block}</style><body></body>');
  await page.addScriptTag({path:bundle,type:'module'});
  await page.evaluate(async states=>{
    await customElements.whenDefined('home-plan-card');
    window.details=[];
    window.calls=[];
    window.card=document.createElement('home-plan-card');
    card.hass={states,locale:{language:'fr'},callWS:async()=>[],callService:async(...args)=>{calls.push(args)}};
    card.addEventListener('hass-more-info',e=>details.push(e.detail.entityId));
  },states);
  const mount = options=>page.evaluate(async conf=>{
    card.setConfig(conf);
    if (!card.isConnected) document.body.append(card);
    await card.updateComplete;
  },{...config,rooms:[{...room,...options}]});
  const update = (id,state)=>page.evaluate(async ([id,state])=>{
    card.hass={...card.hass,states:{...card.hass.states,[id]:{...card.hass.states[id],state}}};
    await card.updateComplete;
  },[id,state]);
  const extras=page.locator('home-plan-card .hp-compact aside .room-extras');
  const contact=extras.locator('[data-opening="binary_sensor.left"]');
  const power=extras.locator('[data-media-power]');
  const checkWidth=async width=>{
    await page.setViewportSize({width,height:1000});
    const overflow=await extras.evaluate(el=>Math.max(el.scrollWidth-el.clientWidth,
      ...Array.from(el.querySelectorAll('button,summary'),button=>button.scrollWidth-button.clientWidth)));
    assert.ok(overflow<=1,'extras overflow by '+overflow+' px at width '+width);
  };

  await mount({
    entities:Object.keys(states), excluded_entities:['binary_sensor.omit'],
    temperature_entity:'sensor.reading', presence_entity:'binary_sensor.person',
    favorite_entities:['binary_sensor.left','media_player.tv','media_player.panel','vacuum.demo',
      'sensor.details','climate.test','binary_sensor.person','sensor.reading','binary_sensor.omit'],
  });
  assert.equal(await extras.locator('[data-opening]').count(),3);
  assert.equal(await extras.locator('[data-media]').count(),1);
  assert.equal(await extras.locator('[data-equipment]').count(),2);
  assert.doesNotMatch(await extras.innerText(),/Exclue|Occupation du studio|Température test/);
  assert.match(await extras.innerText(),/État inconnu/);
  assert.match(await contact.innerText(),/Ouverte/);
  await update('binary_sensor.left','unavailable');
  assert.match(await contact.innerText(),/Indisponible/);
  await update('binary_sensor.left','off');
  assert.match(await contact.innerText(),/Fermée/);
  await contact.click();
  assert.equal(await extras.locator('[data-equipment="vacuum.demo"] span').first().innerText(),'Robot de démonstration');
  await extras.locator('[data-equipment="vacuum.demo"]').click();
  await extras.locator('.hpf-media-control .hpf-cover-info').click();
  assert.match(await extras.locator('[data-room-climate]').innerText(),/Consigne 21°/);
  await extras.locator('[data-room-climate]').click();
  assert.equal(await extras.locator('[data-heat-plus]').isVisible(),true);
  await extras.locator('.hpf-thermostat .hpf-cover-info').click();
  assert.deepEqual(await page.evaluate(()=>details),['binary_sensor.left','vacuum.demo','media_player.panel','climate.test']);
  assert.deepEqual(await page.evaluate(()=>calls),[]);
  for (const width of [320,375,390,540,768,861,1024,1366]) await checkWidth(width);
  assert.match(await power.innerText(),/Mode Art/);
  await power.click();
  assert.deepEqual(await page.evaluate(()=>calls.map(c=>c.slice(0,3))),
    [['samsungtv_smart','set_art_mode',{entity_id:'media_player.panel'}]]);
  await update('media_player.panel','unavailable');
  assert.equal(await power.isDisabled(),true);
  assert.match(await extras.locator('[data-media]').innerText(),/Indisponible/);

  await mount({entities:['sensor.details','sensor.humidity','sensor.reading'],temperature_entity:'sensor.reading'});
  assert.match(await extras.innerText(),/52 %/);
  assert.doesNotMatch(await extras.innerText(),/Température test/);
  await mount({entities:['media_player.panel','vacuum.demo']});
  assert.equal(await extras.locator('[data-media]').count(),1);
  assert.match(await extras.innerText(),/Robot de démonstration/);
  await mount({entities:[]});
  assert.match(await extras.innerText(),/Aucun équipement/);
  assert.deepEqual(errors,[]);
  console.log('Room extras: contacts, climate, favorites, media alias and power policy, empty and sensor-only rooms, 8 widths passed.');
} finally {
  await browser.close();
}
