/** Synthetic multi-room fixtures only. No real device calls. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
const path = fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js',import.meta.url));
const browser = await chromium.launch({
  executablePath:process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync),
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(4500);
  await page.route('**/*',r=>r.abort());
  await page.setContent('<!doctype html><style>body{margin:0}home-plan-card{display:block}</style>');
  await page.addScriptTag({path,type:'module'});
  await page.evaluate(async()=>{
    await customElements.whenDefined('home-plan-card');
    const card = window.card = document.createElement('home-plan-card');
    const states = {};
    const add=(id,value,attributes={})=>{
      states[id]={entity_id:id,state:value,attributes:{friendly_name:'Appareil test',...attributes}};
      return id;
    };
    const devices = Array.from({length:7},(_,i)=>add('light.test_'+i,i<3?'unavailable':i===3?'on':'off',
      {friendly_name:'Éclairage test '+(i+1)}));
    const issues = Array.from({length:7},(_,i)=>add('binary_sensor.test_'+i,'on',{device_class:'problem'}));
    const entities = [
      ...issues,
      add('binary_sensor.low','on',{device_class:'battery'}),
      add('binary_sensor.contact','off',{device_class:'window'}),
      add('cover.test','closed',{supported_features:15,current_position:0}),
      add('sensor.degrees','20.3',{unit_of_measurement:'°C'}),
    ];
    add('binary_sensor.occupied','on',{device_class:'occupancy'});
    add('light.set','on',{entity_id:devices});
    add('binary_sensor.other','on',{device_class:'battery'});
    window.calls=[];window.infos=[];
    card.hass={states,callWS:async()=>[],callService:async(...a)=>calls.push(a)};
    card.addEventListener('hass-more-info',e=>infos.push(e.detail.entityId));
    const rooms = ['alpha','beta'].map((id,i)=>({
      id, name:i?'Autre pièce':'Pièce de démonstration', x:100*i, y:0, w:100, h:100,
      path:i?'M100 0H200V100H100Z':'M0 0H100V100H0Z',
    }));
    const config={room_only:true,start_room:'alpha',floor:'Niveau test',
      model:{bounds:[0,0,200,100],rooms,artwork:'',apertures:[
        {id:'opening',room:'alpha',opening_entity:'binary_sensor.contact',x:10,y:0,w:8,h:4}
      ]},
      rooms:[{id:'alpha',compact_controls:true,entities,light_group:'light.set',
        opening_group:'binary_sensor.reconnecting',temperature_entity:'sensor.degrees',presence_entity:'binary_sensor.occupied'},
        {id:'beta',compact_controls:true,entities:['binary_sensor.other']}],
    };
    card.setConfig(config);
    window.testConfig=config;
    document.body.append(card);
    await card.updateComplete;
    window.setState=async(id,state)=>{
      const s=card.hass.states;
      card.hass={...card.hass,states:{...s,[id]:{...s[id],state}}};
      await card.updateComplete;
    };
  });
  const room=page.locator('.hp-compact');
  const signal=k=>room.locator('[data-room-notice="'+k+'"]');
  const occupied=room.locator('[data-room-presence]');
  await occupied.waitFor();
  assert.equal(await room.locator('h2').count(),1);
  assert.equal(await room.locator('[data-opening]').count(),1,'a reconnecting group is not an extra opening');
  assert.equal(await room.locator('.temp').count(),1);
  assert.equal(await room.locator('.lights .tile').count(),7);
  assert.equal(await room.locator('.lights .warn').count(),3);
  assert.equal(await room.locator('.lights .warn [role=switch]').count(),0);
  assert.equal(await room.locator('.lights [role=switch]').count(),4);
  assert.match(await room.locator('[data-room-summary=lights]').innerText(),/1\/7 allumées · 3 indisponibles/);
  assert.equal(await signal('battery').innerText(),'1 pile faible');
  assert.equal(await signal('maintenance').innerText(),'7 entretiens');
  assert.equal(await occupied.innerText(),'Présence détectée');
  await occupied.click();
  await signal('maintenance').click();
  assert.equal(await room.locator('[data-notice]').count(),7);
  await signal('battery').click();
  assert.equal(await room.locator('[data-notice]').count(),1);
  await room.locator('[data-notice]').click();
  await room.locator('[data-notice]').press('Escape');
  assert.equal(await signal('battery').getAttribute('aria-expanded'),'false');
  assert.deepEqual(await page.evaluate(()=>infos),['binary_sensor.occupied','binary_sensor.low']);
  for (const width of [320,350,390,540,541,690,768,860,861,1000,1024,1110,1111,1350]) {
    await page.setViewportSize({width,height:900});
    const result=await room.evaluate(el=>({
      overflow: Math.max(...[el,...el.querySelectorAll('.tile,.s-stat,.frame,.room-signals,.room-title')].map(e=>e.scrollWidth-e.clientWidth)),
      visible:el.querySelector('[data-room-summary=lights]').innerText,
    }));
    assert.ok(result.overflow<=1,'overflow at '+width+': '+result.overflow);
    assert.match(result.visible,/3 indispo/);
    if(process.env.ROOM_STATUS_CAPTURE && [390,1024,1350].includes(width))
      await room.screenshot({path:process.env.ROOM_STATUS_CAPTURE+'-'+width+'.png'});
  }
  await page.evaluate(async()=>{
    await setState('binary_sensor.occupied','off');
    await setState('binary_sensor.low','off');
    await setState('light.test_2','off');
  });
  assert.equal(await room.locator('.lights .warn').count(),2);
  assert.equal(await signal('battery').count(),0);
  assert.equal(await occupied.innerText(),'Aucune présence');
  await page.evaluate(()=>setState('binary_sensor.occupied','unavailable'));
  assert.equal(await occupied.innerText(),'Présence indisponible');
  await page.evaluate(async()=>{
    card.setConfig({...testConfig,start_room:'beta'});
    await card.updateComplete;
  });
  assert.equal(await occupied.count(),0);
  assert.equal(await signal('battery').innerText(),'1 pile faible');
  assert.equal(await signal('maintenance').count(),0);
  assert.deepEqual(await page.evaluate(()=>calls),[]);
  assert.deepEqual(errors,[]);
  console.log('Compact status: presence, room-scoped maintenance, details, 7 lights, recovery and 14 widths passed.');
} finally { await browser.close(); }
