/** Browser contract for the compiled card. All fixture data is synthetic. */
import assert from 'node:assert/strict';
import {existsSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle = process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js', import.meta.url));
const schedule = {
  weekday_entity: 'input_datetime.workday',
  weekend_entity: 'input_datetime.weekend',
  off_entity: 'input_datetime.end',
  extension_entity: 'input_datetime.once',
  script_entity: 'script.test_extension',
};
const base = {
  type: 'custom:home-plan-card', room_only: true, start_room: 'test',
  model: {
    bounds: [0, 0, 100, 100], floor: 'Niveau test',
    artwork: '<path class="wall" d="M0 0H100V100H0Z"/>',
    rooms: [{
      id: 'test', name: 'Atelier test', x: 0, y: 0, w: 100, h: 100,
      path: 'M0 0H100V100H0Z', hit: [0, 0, 100, 100],
      illustration: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    }],
  },
  rooms: [{
    id: 'test', compact_controls: true, default_view: 'illustration',
    entities: ['cover.shutter', 'cover.display', 'binary_sensor.contact', 'sensor.ambient'],
    light_group: 'light.room', temperature_entity: 'sensor.ambient',
  }],
  cover_options: [{entity: 'cover.display', kind: 'screen', max_position: 90, invert_position: true}],
  markers: [
    {id: 'second', room: 'test', point: [5, 25], entity: 'light.b', name: 'Liseuse test'},
    {
      id: 'season', room: 'test', timeline_mode: 'detaille', point: [10, 15], entity: 'light.scheduled', name: 'Guirlande test', icon: 'mdi:pine-tree',
      status_entity: 'sensor.next', hide_when_unavailable: true, schedule,
    },
    {id: 'first', room: 'test', point: [80, 10], entity: 'light.a', name: 'Lampe de bureau'},
  ],
};
const state = (state, attributes = {}) => ({state, attributes});
const states = {
  'sensor.ambient': state('19.8', {unit_of_measurement: '°C'}),
  'binary_sensor.contact': state('off', {device_class: 'door', friendly_name: 'Contact test'}),
  'cover.shutter': state('open', {current_position: 100, supported_features: 15, friendly_name: 'Store test'}),
  'cover.display': state('open', {current_position: 100, supported_features: 15, friendly_name: 'Écran test'}),
  'light.room': state('on', {entity_id: ['light.a', 'light.b', 'light.scheduled']}),
  'light.a': state('off', {friendly_name: 'Lampe A'}),
  'light.b': state('unavailable', {friendly_name: 'Lampe B'}),
  'light.scheduled': state('on', {friendly_name: 'Commande test'}),
  'sensor.next': state('Extinction à 21:00 · dans 3 h 00'),
  [schedule.weekday_entity]: state('07:00:00'),
  [schedule.weekend_entity]: state('09:00:00'),
  [schedule.off_entity]: state('21:00:00'),
  [schedule.extension_entity]: state('2000-01-01 00:00:00'),
  [schedule.script_entity]: state('off'),
};
for (const [id, value] of Object.entries(states)) value.entity_id = id;

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  // The client's day and hour differ from Home Assistant's.
  const page = await browser.newPage({viewport: {width: 1120, height: 980}, timezoneId: 'Asia/Tokyo'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  const origin = 'https://dashboard.test';
  const modelUrl = '/local/demo.json';
  let modelLoads = 0;
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === origin + '/') return route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>body{margin:0;font:15px system-ui}home-plan-card{display:block}</style><body></body>',
    });
    if (url === origin + modelUrl) {
      modelLoads++;
      return route.fulfill({json: base.model});
    }
    return route.abort();
  });
  await page.clock.setFixedTime(new Date('2025-02-08T17:00:00Z'));
  await page.goto(origin);
  await page.addScriptTag({path: bundle, type: 'module'});
  await page.evaluate(async ({base, states}) => {
    await customElements.whenDefined('home-plan-card');
    window.calls = [];
    window.details = [];
    window.card = document.createElement('home-plan-card');
    card.hass = {
      states, config: {time_zone: 'Europe/Paris'}, locale: {language: 'fr'},
      callWS: async () => [],
      callService: async (...args) => { calls.push(args); },
    };
    card.addEventListener('hass-more-info', e => details.push(e.detail.entityId));
    card.setConfig(base);
    document.body.append(card);
    await card.updateComplete;
  }, {base, states});
  const compact = page.locator('home-plan-card .hp-compact');
  const summary = compact.locator('[data-room-summary=lights]');
  const groupOn = compact.locator('[data-group=light]').getByRole('button', {name: 'Tout allumer'});
  const extension = compact.locator('[data-schedule-operation=extend]');
  const cancel = compact.locator('[data-schedule-operation=cancel]');
  const scheduled = compact.locator('[data-light="light.scheduled"]');
  const shutter = compact.locator('[data-entity="cover.shutter"]');
  const screen = compact.locator('[data-entity="cover.display"]');
  const calls = () => page.evaluate(() => window.calls.splice(0));
  const progress = () => compact.locator('.timer [role=progressbar]').evaluate(
    el => Number(el.getAttribute('aria-valuenow'))
  );
  const publish = changes => page.evaluate(async changes => {
    const next = {...card.hass.states};
    for (const [id, update] of Object.entries(changes)) {
      if (typeof update === 'string') next[id] = {...next[id], state: update};
      else next[id] = {...next[id], attributes: {...next[id].attributes, ...update}};
    }
    card.hass = {...card.hass, states: next};
    await card.updateComplete;
  }, changes);

  await compact.waitFor();
  if (process.env.HOME_PLAN_QA_OUTPUT) {
    const out = process.env.HOME_PLAN_QA_OUTPUT;
    mkdirSync(out, {recursive: true});
    for (const width of [320, 390, 768, 1120, 1350]) {
      await page.setViewportSize({width, height: 980});
      await compact.screenshot({path: path.join(out, 'compact-room-' + width + '.png')});
    }
    await page.setViewportSize({width: 1120, height: 980});
  }
  const text = await compact.innerText();
  assert.equal(text.match(/Atelier test/g)?.length, 1, 'one room name');
  assert.equal(text.match(/19[.,]8/g)?.length, 1, 'one temperature');
  assert.doesNotMatch(text, /simulation hors ligne/i);
  assert.match(text, /Guirlande test/);
  const lightOrder = () => compact.locator('[data-light-info]').evaluateAll(
    buttons => buttons.map(button => button.dataset.lightInfo)
  );
  assert.deepEqual(await lightOrder(), ['light.scheduled', 'light.b', 'light.a'],
    'scheduled light first, then marker order rather than native group order');
  assert.match(await compact.locator('.warn').innerText(), /Liseuse test/);
  assert.match(text, /Dans 3 h 00/i);
  assert.match(await summary.innerText(), /1\/3 allumées/i);
  assert.match(await summary.innerText(), /1 indisponible/i);
  assert.match(await compact.locator('.warn').innerText(), /Indisponible/i);
  assert.equal(await compact.locator('.warn [data-light]').count(), 0, 'unavailable light has no toggle');
  assert.match(await compact.locator('[data-room-summary=covers]').innerText(), /Ouvert/);
  const door = compact.locator('[data-room-summary=openings]');
  assert.match(await door.innerText(), /Fermée/);
  await publish({'binary_sensor.contact': 'on'});
  assert.match(await door.innerText(), /Ouverte/);
  await publish({'binary_sensor.contact': 'off'});
  assert.match(await summary.innerText(), /Extinction à 21 h 00/);
  assert.equal(await compact.locator('[data-group=cover]').count(), 0, 'a screen is not a second shutter');
  await compact.locator('[data-room-view="2d"]').click();
  await compact.getByRole('button', {name: 'Agrandir le visuel'}).click();
  assert.equal(await compact.getByRole('dialog').isVisible(), true);
  await page.keyboard.press('Escape');
  await compact.getByRole('dialog').waitFor({state: 'hidden'});
  await compact.locator('[data-room-view="illustration"]').click();
  await compact.locator('[data-light-info="light.a"]').click();
  assert.deepEqual(await page.evaluate(() => details), ['light.a']);
  assert.deepEqual(await calls(), [], 'navigation does not actuate any equipment');

  // Extend and undo issue only the authorized script call. HA state is authoritative.
  const expectedRequest = operation => [[
    'script', 'turn_on', {variables: {operation}}, {entity_id: schedule.script_entity},
  ]];
  const initialProgress = await progress();
  assert.equal(initialProgress, 25, 'three hours remain in a twelve-hour Saturday cycle');
  await extension.click();
  assert.deepEqual(await calls(), expectedRequest('extend'));
  await publish({[schedule.extension_entity]: '2025-02-08 21:30:00', 'sensor.next': 'Extinction à 21:30 · dans 3 h 30'});
  assert.match(await summary.innerText(), /Extinction à 21 h 30/);
  assert.match(await compact.innerText(), /Dans 3 h 30/i);
  assert.equal(await progress(), 28, 'three and a half hours remain in the extended cycle');
  assert.equal(await extension.count(), 0, 'extension cannot be stacked');
  await cancel.click();
  assert.deepEqual(await calls(), expectedRequest('cancel'));
  await publish({[schedule.extension_entity]: '2000-01-01 00:00:00', 'sensor.next': states['sensor.next'].state});
  assert.equal(await progress(), initialProgress);
  assert.match(await summary.innerText(), /Extinction à 21 h 00/);
  await extension.focus();
  await publish({'sensor.next': 'Extinction à 21:00 · dans 2 h 59'});
  assert.equal(await extension.evaluate(el => el.getRootNode().activeElement === el), true);
  assert.match(await compact.innerText(), /Dans 2 h 59/i);

  // The backend device receives the inverse position, clamped to 90% deployment.
  const slider = block => block.locator('input[type=range]');
  assert.equal(await slider(shutter).inputValue(), '100');
  assert.equal(await slider(screen).inputValue(), '0');
  assert.equal(await slider(screen).getAttribute('max'), '90');
  assert.equal(await screen.locator('[data-cover-action=close_cover]').isDisabled(), true);
  assert.equal(await shutter.locator('[data-cover-action=open_cover]').isDisabled(), true);
  await slider(shutter).fill('37');
  assert.deepEqual(await calls(), [['cover', 'set_cover_position', {position: 37}, {entity_id: 'cover.shutter'}]]);
  await slider(screen).fill('40');
  assert.deepEqual(await calls(), [['cover', 'set_cover_position', {position: 60}, {entity_id: 'cover.display'}]]);
  await screen.locator('[data-cover-action=open_cover]').click();
  assert.deepEqual(await calls(), [['cover', 'set_cover_position', {position: 10}, {entity_id: 'cover.display'}]]);
  await publish({'cover.display': {current_position: 50}});
  assert.equal(await slider(screen).inputValue(), '50');
  assert.match(await screen.locator('output').innerText(), /50 %/);
  await screen.locator('[data-cover-action=stop_cover]').click();
  assert.deepEqual(await calls(), [['cover', 'stop_cover', {}, {entity_id: 'cover.display'}]]);
  await screen.locator('[data-cover-action=close_cover]').click();
  assert.deepEqual(await calls(), [['cover', 'set_cover_position', {position: 100}, {entity_id: 'cover.display'}]]);

  await groupOn.click();
  const targets = (await calls()).map(([domain, action, , target]) => {
    assert.equal(domain + '.' + action, 'light.turn_on');
    return target.entity_id;
  });
  assert.ok(targets.includes('light.a'));
  assert.ok(targets.every(id => ['light.a', 'light.scheduled'].includes(id)), 'an offline light excludes the full native group');
  await publish({'light.b': 'off'});
  assert.doesNotMatch(await summary.innerText(), /indispo/i);
  assert.equal(await compact.locator('.warn').count(), 0, 'unavailable warning clears when the device recovers');
  await publish({'light.b': 'unavailable'});
  await scheduled.click();
  assert.deepEqual(await calls(), [['light', 'turn_off', {}, {entity_id: 'light.scheduled'}]]);
  await publish({'sensor.next': 'Extinction en cours · 21:00'});
  assert.match(await summary.innerText(), /Extinction en cours/);
  assert.equal(await extension.count(), 0);
  assert.equal(await compact.getByRole('button', {name: 'Réessayer'}).count(), 0);
  await publish({'sensor.next': 'Extinction non confirmée · 21:00'});
  assert.match(await summary.innerText(), /Extinction non confirmée/);
  assert.equal(await compact.locator('.failed-alert').isVisible(), true);
  assert.doesNotMatch(await compact.innerText(), /Dans 2 h 59/i);
  assert.equal(await extension.count(), 0);
  await compact.getByRole('button', {name: 'Réessayer'}).click();
  assert.deepEqual(await calls(), [['light', 'turn_off', {}, {entity_id: 'light.scheduled'}]]);
  await publish({'light.scheduled': 'off'});
  const retry = compact.getByRole('button', {name: 'Réessayer'});
  assert.ok(!(await retry.count()) || await retry.isDisabled(),
    'a stale failed shutdown must never offer to turn the light back on');
  await publish({'sensor.next': 'Allumage à 09:00 · dans 15 h 00'});
  assert.match(await summary.innerText(), /Allumage à 09 h 00/);
  await publish({'sensor.next': 'unavailable'});
  assert.equal(await scheduled.count(), 0);
  assert.doesNotMatch(await summary.innerText(), /Allumage à/);
  await publish({'light.scheduled': 'unavailable', 'sensor.next': states['sensor.next'].state});
  assert.equal(await scheduled.count(), 0);
  assert.match(await summary.innerText(), /0\/2 allumées/);
  await publish({'light.scheduled': 'on'});
  assert.equal(await scheduled.count(), 1);
  assert.deepEqual(await lightOrder(), ['light.scheduled', 'light.b', 'light.a']);
  // Exercise both sides of the responsive breakpoints with live controls.
  for (const width of [320, 350, 351, 370, 371, 390, 391, 540, 541, 768, 860, 861,
    1000, 1001, 1024, 1110, 1111, 1160, 1161, 1350]) {
    await page.setViewportSize({width, height: 960});
    await page.evaluate(() => card.updateComplete);
    const overflow = await compact.evaluate(el => Math.max(
      el.scrollWidth - el.clientWidth,
      document.documentElement.scrollWidth - window.innerWidth,
      ...[...el.querySelectorAll('[data-room-summary]')].map(button => button.scrollWidth - button.clientWidth),
    ));
    assert.ok(overflow <= 1, 'No horizontal overflow at ' + width + ' px');
    assert.ok(await extension.isVisible());
    assert.ok(await slider(screen).isVisible());
  }
  // The same layout is available from the floor plan, including the return path.
  await page.evaluate(async config => {
    delete config.start_room;
    delete config.room_only;
    card.setConfig(config);
    await card.updateComplete;
  }, base);
  const zone = page.locator('home-plan-card .hpf-zone');
  await zone.click();
  await compact.waitFor();
  await compact.locator('[data-room-back]').click();
  await zone.waitFor();
  assert.deepEqual(await calls(), [], 'opening and closing a room cannot actuate devices');

  // Lovelace can reuse the same card after editing its local model configuration.
  const local = {...base, model: null, model_url: modelUrl};
  await page.evaluate(config => card.setConfig(config), local);
  await compact.waitFor();
  assert.equal(modelLoads, 1);
  const {changes: [renamed, cleared], fields} = await page.evaluate(async config => {
    if (!customElements.get('ha-form')) customElements.define('ha-form', class extends HTMLElement {});
    const editor = customElements.get('home-plan-card').getConfigElement();
    editor.hass = card.hass;
    editor.setConfig(config);
    editor._marker = 'season';
    const changes = [];
    editor.addEventListener('config-changed', e => changes.push(e.detail.config));
    document.body.append(editor);
    await editor.updateComplete;
    const form = [...editor.shadowRoot.querySelectorAll('ha-form')].find(f => f.data?.script_entity);
    const fields = form?.schema.map(field => [field.name, field.selector.entity.filter.domain, field.required]);
    editor._markerChange({name: 'Nouvelle valeur'});
    editor._markerChange({status_entity: null});
    editor.remove();
    return {changes, fields};
  }, base);
  assert.deepEqual(fields, Object.keys(schedule).map(name => [
    name, name === 'script_entity' ? 'script' : 'input_datetime', true,
  ]));
  assert.deepEqual(renamed.markers.map(m => m.id), base.markers.map(m => m.id));
  assert.deepEqual(renamed.markers[1], {...base.markers[1], name: 'Nouvelle valeur'});
  assert.equal(cleared.markers[1].status_entity, null);
  assert.equal(cleared.markers[1].schedule, null);
  for (const edited of [renamed, cleared]) {
    await page.evaluate(async config => {
      card.setConfig(config);
      await card.updateComplete;
    }, {...local, markers: edited.markers});
    assert.equal(await compact.isVisible(), true, 'cached model must re-open the configured room');
    assert.match(await compact.innerText(), /Nouvelle valeur/);
    assert.equal(await extension.count(), edited === renamed ? 1 : 0);
    assert.equal(modelLoads, 1, 'the same URL should reuse the validated local model');
  }
  assert.deepEqual(await calls(), [], 'editing a room cannot actuate devices');
  assert.deepEqual(errors, []);
  console.log('Compact room: summaries, details, extension, cancellation, progress, availability, group safety, inverted screen, responsive widths, local model and editor passed.');
} finally {
  await browser.close();
}
