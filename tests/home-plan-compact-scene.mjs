/** Synthetic scenes, served entirely in the browser fixture. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const bundle = process.env.HOME_PLAN_BUILD_OUTPUT ||
  fileURLToPath(new URL('../candidates/home-plan/home-plan-card.js', import.meta.url));
const scene = {
  version: 1, size: [4, 3.5], camera: {fit: true},
  objects: [
    {type: 'desk', at: [-1.4, 0, 0], size: [1, .7, .6], bind: 'task'},
    {type: 'window', at: [0, 1.2, 1.75], size: [1.4, 2, .1], cover: 'shade'},
    {type: 'tv', at: [1, 1, 0], size: [1.1, .7, .12], bind: 'monitor'},
  ],
  hotspots: [
    {key: 'task', label: 'Lampe de travail', at: [-1.4, 1, 0]},
    {key: 'shade', label: 'Volet de la pièce témoin', at: [0, 1.5, 1.75]},
    {key: 'monitor', label: 'Télévision', at: [1, 1, 0]},
  ],
};
const scene_entities = {task: 'light.example', shade: 'cover.example', monitor: 'media_player.example'};
const states = {
  'light.example': {state: 'on', attributes: {friendly_name: 'Lampe', supported_color_modes: ['brightness'], brightness: 112}},
  'cover.example': {state: 'open', attributes: {friendly_name: 'Volet', current_position: 76, supported_features: 15}},
  'media_player.example': {state: 'off', attributes: {friendly_name: 'Télévision', supported_features: 384}},
};
for (const [id, state] of Object.entries(states)) state.entity_id = id;
const fixture = {
  type: 'custom:home-plan-card', room_only: true, start_room: 'studio',
  model: {
    bounds: [0, 0, 100, 100], floor: 'Niveau test',
    artwork: '<path class="wall" d="M0 0H100V100H0Z"/>',
    rooms: [{
      id: 'studio', name: 'Studio', x: 0, y: 0, w: 100, h: 100, hit: [0, 0, 100, 100],
      path: 'M0 0H100V100H0Z', illustration: '/local/illustration.png',
      photos: ['/local/frame-a.png', '/local/frame-b.png'],
    }],
  },
  rooms: [{
    id: 'studio', scene_url: '/local/studio.json', scene_entities,
    compact_controls: true, entities: Object.values(scene_entities),
  }],
};
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync),
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({viewport: {width: 390, height: 900}, hasTouch: true});
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const origin = 'https://dashboard.test';
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === origin + '/') return route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>body{margin:0;font:15px system-ui}home-plan-card{display:block}</style><body></body>',
    });
    if (url === origin + '/local/studio.json') return route.fulfill({json: scene});
    if (url.endsWith('.png')) return route.fulfill({
      contentType: 'image/png',
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
    });
    return route.fulfill({status: 404});
  });
  await page.goto(origin);
  await page.addScriptTag({path: bundle, type: 'module'});
  await page.evaluate(async ({fixture, states}) => {
    await customElements.whenDefined('home-plan-card');
    window.calls = [];
    window.card = document.createElement('home-plan-card');
    card.hass = {states, callWS: async () => [], callService: async (...args) => calls.push(args)};
    card.setConfig(fixture);
    document.body.append(card);
    await card.updateComplete;
  }, {fixture, states});
  const compact = page.locator('.hp-compact');
  const renderer = compact.locator('home-plan-room-scene');
  const mode = name => compact.locator('[data-room-view="' + name + '"]');
  await renderer.locator('canvas').waitFor();
  assert.equal(await mode('3d').getAttribute('aria-pressed'), 'true');
  assert.equal(await compact.locator('h2').count(), 1);
  assert.equal(await compact.locator('[data-room-back]').count(), 0);
  assert.equal(await compact.locator('[data-scene-equipment]').count(), 3);
  assert.equal(await renderer.count(), 1, 'one live scene, no renderer inside a hidden dialog');
  const before = await renderer.boundingBox();
  await compact.locator('[data-scene-equipment=task]').click();
  const focused = compact.locator('[data-focused-equipment=task]');
  await focused.waitFor();
  const after = await renderer.boundingBox();
  assert.equal(after.height, before.height, 'touch selection keeps the mobile canvas size');
  assert.ok((await focused.boundingBox()).y >= after.y + after.height);
  assert.deepEqual(await page.evaluate(() => calls), []);
  await focused.locator('input').fill('65');
  assert.deepEqual(await page.evaluate(() => calls.at(-1)), ['light', 'turn_on', {brightness_pct: 65}, {entity_id: 'light.example'}]);
  await focused.getByRole('button', {name: 'Fermer la commande sélectionnée'}).click();
  await mode('2d').click();
  await renderer.locator('[data-scene-hotspot=shade]').click();
  const shade = compact.locator('[data-focused-equipment=shade]');
  await shade.waitFor();
  assert.equal(await shade.getByRole('slider', {name: /Ouverture de/}).inputValue(), '76');
  for (const width of [320, 390, 768, 861, 1024, 1366]) {
    await page.setViewportSize({width, height: 980});
    const overflow = await compact.locator('.scene-column').evaluate(el =>
      Math.max(el.scrollWidth - el.clientWidth, document.documentElement.scrollWidth - window.innerWidth));
    assert.ok(overflow <= 1, 'controls fit ' + width + ' px');
    const clipped = await renderer.locator('.stage').evaluate(el => {
      const bounds = el.getBoundingClientRect();
      return [...el.querySelectorAll('[data-scene-hotspot] span')].filter(label => {
        const box = label.getBoundingClientRect();
        return box.top < bounds.top || box.bottom > bounds.bottom || box.left < bounds.left || box.right > bounds.right;
      }).map(label => label.textContent);
    });
    assert.deepEqual(clipped, [], '2D labels stay inside the drawing at ' + width + ' px');
  }
  await compact.locator('[data-scene-equipment=monitor]').click();
  await compact.locator('[data-focused-equipment=monitor]').waitFor();
  await mode('illustration').click();
  assert.equal(await renderer.count(), 0);
  await compact.getByRole('button', {name: 'Agrandir le visuel'}).click();
  await compact.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  await compact.locator('dialog[open]').waitFor({state: 'detached'});
  await mode('photos').click();
  await compact.getByRole('button', {name: 'Photo suivante'}).click();
  assert.equal(await compact.locator('.visual > .photo img').getAttribute('src'), '/local/frame-b.png');
  await mode('3d').click();
  await renderer.locator('canvas').waitFor();
  await page.evaluate(fixture => card.setConfig({...fixture, room_only: false, start_room: undefined}), fixture);
  await page.locator('.hpf-zone').click();
  await renderer.locator('canvas').waitFor();
  await compact.locator('[data-room-back]').click();
  await page.locator('.hpf-zone').waitFor();
  assert.equal(await renderer.count(), 0);
  await page.evaluate(fixture => {
    fixture.rooms[0].scene_url = '/local/missing.json';
    card.setConfig(fixture);
  }, fixture);
  await compact.getByRole('button', {name: 'Afficher le plan 2D'}).click();
  await compact.locator('.visual > .plan').waitFor();
  assert.equal(await compact.locator('[data-room-group=lights]').count(), 1);
  assert.equal(await page.evaluate(() => calls.length), 1, 'no commands from navigation or selection');
  assert.deepEqual(errors, []);
  console.log('Compact scene: direct and map access, 3D, furnished 2D, contextual controls, photo gallery and fallback passed.');
} finally {
  await browser.close();
}
