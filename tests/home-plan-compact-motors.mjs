/** Synthetic compact-room shutter controls. No service request leaves the page. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle = process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js', import.meta.url));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

try {
  const page = await browser.newPage({viewport: {width: 1024, height: 900}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', route => route.abort());
  await page.setContent('<!doctype html><style>body{margin:0}home-plan-card{display:block}</style>');
  await page.addScriptTag({path:bundle, type:'module'});
  await page.evaluate(async () => {
    await customElements.whenDefined('home-plan-card');
    window.calls = [];
    window.card = document.createElement('home-plan-card');
    document.body.append(card);
  });
  const ids = ['cover.one','cover.two','cover.three'];
  const group = 'cover.test_group', screen = 'cover.test_screen';
  const load = (count, options = {}) => page.evaluate(async ({ids,group,screen,options}) => {
    const state = (id, attributes = {}) => ({
      entity_id:id, state:'open',
      attributes:{friendly_name:'Volet de la grande fenêtre '+id.split('.')[1],
        supported_features:15, current_position:50, ...attributes},
    });
    const states = Object.fromEntries(ids.map(id=>[id,state(id)]));
    states[screen] = state(screen,{friendly_name:'Écran',current_position:100});
    states[group] = state(group,{entity_id:options.members || ids});
    const room = {id:'test', compact_controls:true, default_view:'2d', entities:[...ids,screen]};
    if (!options.noGroup) room.cover_group = group;
    card.hass = {states, locale:{language:'fr'}, callWS:async()=>[],
      callService:async(...data)=>{calls.push(data);}};
    card.setConfig({
      type:'custom:home-plan-card',room_only:true,start_room:room.id,
      model:{bounds:[0,0,100,100],floor:'Test',artwork:'<path d="M0 0H100V100H0Z"/>',
        rooms:[{id:room.id,name:'Pièce témoin',x:0,y:0,w:100,h:100,path:'M0 0H100V100H0Z'}]},
      rooms:[room],
      cover_options:[{entity:screen,kind:'screen',max_position:90,invert_position:true},
        ...(options.policy || [])],
    });
    await card.updateComplete;
  },{ids:ids.slice(0,count),screen,group,options});
  const update = changes => page.evaluate(async changes => {
    const states = {...card.hass.states};
    for (const [id,value] of Object.entries(changes)) {
      const current = states[id];
      states[id] = typeof value==='string' ? {...current,state:value} :
        {...current,attributes:{...current.attributes,...value}};
    }
    card.hass = {...card.hass,states};
    await card.updateComplete;
  },changes);
  const room = page.locator('home-plan-card .hp-compact');
  const block = room.locator('[data-group=cover]');
  const button = name => block.getByRole('button',{name,exact:true});
  const preset = pct => block.locator('[data-cover-preset="'+pct+'"]');
  const call = (id,action,data={}) => ['cover',action,data,{entity_id:id}];
  const position = (id,pct) => call(id,'set_cover_position',{position:pct});
  const verify = async (target,expected) => {
    await target.click();
    assert.deepEqual(await page.evaluate(()=>calls.splice(0)),expected);
  };

  await load(1);
  await room.waitFor();
  assert.equal(await block.count(),0,'one shutter plus a screen has no grouped controls');
  assert.equal(await room.locator('.motor input[type=range]').count(),2);
  assert.equal(await room.locator('.motor.projector input').getAttribute('max'),'90');
  await load(2);
  assert.equal(await block.getByRole('button').count(),6);
  for (const [name,action] of [['Tout ouvrir','open_cover'],['Tout arrêter','stop_cover'],['Tout fermer','close_cover']]) {
    await verify(button(name),[call(group,action)]);
  }
  for (const pct of [25,50,75]) await verify(preset(pct),[position(group,pct)]);
  assert.equal(await preset(50).getAttribute('aria-pressed'),'true');
  await update({[ids[0]]:'unavailable'});
  assert.equal(await block.isVisible(),true);
  assert.equal(await preset(50).getAttribute('aria-pressed'),'false');
  await verify(preset(75),[position(ids[1],75)]);
  await verify(button('Tout arrêter'),[call(ids[1],'stop_cover')]);
  await update({[ids[1]]:'unknown'});
  assert.equal(await block.locator('button:disabled').count(),6);
  await update({[ids[0]]:'open',[ids[1]]:'open'});
  await verify(preset(25),[position(group,25)]);
  await update({[group]:'unavailable'});
  await update({[group]:{entity_id:[]}});
  await verify(preset(75),[position(ids[0],75),position(ids[1],75)]);
  assert.equal(await room.locator('.motor:not(.projector)').count(),2,
    'a missing group membership list falls back to the assigned shutters only');

  await load(3);
  await verify(preset(50),[position(group,50)]);
  await update({[ids[1]]:{supported_features:11}});
  await verify(preset(75),[position(ids[0],75),position(ids[2],75)]);
  await verify(button('Tout ouvrir'),[call(group,'open_cover')]);
  await update({[ids[1]]:'unavailable'});
  await verify(button('Tout fermer'),[call(ids[0],'close_cover'),call(ids[2],'close_cover')]);
  await load(3,{noGroup:true});
  await verify(preset(25),ids.map(id=>position(id,25)));
  await load(3,{members:[...ids,screen]});
  await verify(preset(50),ids.map(id=>position(id,50)));
  await load(3,{policy:[{entity:ids[1],kind:'shutter',max_position:60}]});
  await verify(preset(75),[position(ids[0],75),position(ids[1],60),position(ids[2],75)]);
  assert.equal(await room.locator('.motor:not(.projector)').count(),3);
  for (const width of [320,375,390,440,441,540,768,861,1024,1366]) {
    await page.setViewportSize({width,height:900});
    const fits = await room.locator('.shades').evaluate(el =>
      [el,...el.querySelectorAll('.motor,.line,button,.stepper,.slider')].every(node =>
        node.scrollWidth<=node.clientWidth+1 && node.getBoundingClientRect().right<=innerWidth+1
      ));
    assert.ok(fits,'visible shutter labels and actions at '+width+'px');
  }
  assert.deepEqual(errors,[]);
  console.log('Compact shutters: single, double and triple controls, exact targets, partial outages and responsive layout passed.');
} finally {
  await browser.close();
}
