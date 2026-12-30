// test_ev_preview.py supplies the builder's public DEMO on stdin.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const preset = JSON.parse(readFileSync(0, 'utf8'));
const model = readFileSync(new URL('../examples/ev-maison/model.js', import.meta.url), 'utf8');
const api = runInNewContext("'use strict';\n" + model + `
  ;({ get state() { return S; }, day0, DAY, minute, estimate, live, rateAt, priced,
      reset, scenario, assess, target, threshold, interval, report, series })
`, {preset}, {filename: 'model.js', timeout: 5000});
const {day0, DAY, minute, estimate, live, rateAt, priced, reset, scenario, assess,
       target, threshold, interval, report, series} = api;
const close = (x, y) => assert.ok(Number.isFinite(x) && Math.abs(x - y) < 1e-8, x + ' != ' + y);
const total = (rows, key) => rows.reduce((v, row) => v + row[key], 0);
const events = () => api.state.events.filter(e => e.key.startsWith(api.state.cycle + ':'));

// Gross grid energy, spent and remaining costs use the same efficiency convention.
{
  const {scene} = api.state;
  const step = preset.capacity / preset.efficiency;
  close(estimate(20, 80), 60 * step);
  assert.equal(estimate(80, 20), 0);
  close(live().spent, (scene.soc - scene.from) * step * preset.rate);
  close(live().left, (target() - scene.soc) * step * preset.rate);
  assert.equal(live().minutes, Math.ceil((target() - scene.soc) * 60 / scene.slope));
  assert.equal(live().eta, '18:44');
  scenario('goal');
  assert.equal(live().left, 0);
  assert.equal(live().eta, null);
  scenario('public');
  assert.equal(live().spent, null);
  assert.equal(live().left, null);
  for (const key of ['pause', 'unplug', 'interrupted', 'failure']) {
    scenario(key);
    assert.equal(live().eta, null);
  }
}

// A notification stays tied to one simulation cycle, without a real transport.
{
  reset();
  for (const [mode, goal] of Object.entries({daily:80, long_distance:100, vacation:50, manual:80})) {
    api.state.mode = mode;
    assert.equal(target(), goal);
    assert.equal(threshold(), goal - 3);
  }
  for (const [name, group] of Object.entries({
    home:'charge', approach:'charge', goal:'charge', low:'battery', critical:'battery',
    winter:'winter', away:'battery', departure:'depart', interrupted:'charge', failure:'anomaly'
  })) {
    scenario(name);
    assert.ok(events().some(e => e.group === group), name);
    const count = events().length;
    assess();
    assert.equal(events().length, count);
    assert.equal(events().some(e => e.action), name === 'approach' || name === 'goal');
  }
  for (const key of ['glitch', 'offline']) {
    scenario(key);
    assert.ok(live().uncertain);
    assert.equal(live().eta, null);
    assert.deepEqual(Array.from(events(), e => e.group), ['anomaly']);
  }
  api.state.cfg.alerts = ['charge'];
  scenario('offline');
  assert.equal(events().length, 0);
  api.state.cfg.notify = false;
  scenario('approach');
  assert.equal(events().length, 0);
}

// Pricing changes affect the live calculation, not frozen historical entries.
{
  reset();
  const before = report().cash;
  const newRate = preset.rate + 0.1;
  api.state.tariffs.push({since:preset.day, rate:newRate});
  assert.equal(rateAt(day0 - 1), preset.rate);
  assert.equal(rateAt(day0), newRate);
  assert.equal(rateAt(Date.parse(preset.since) - 1), null);
  api.state.cfg.efficiency = 65;
  close(live().spent, preset.capacity * (api.state.scene.soc - api.state.scene.from) / 65 * newRate);
  close(report().cash, before);
}

// Chart bars match filtered totals for the same elapsed part of both periods.
{
  reset();
  for (const period of ['week','month','year']) {
    const current = report(period);
    assert.ok(current.cash > 0 && current.grid > 0);
    const previous = report(period, -1, 'all', current.days);
    assert.equal(previous.days, current.days);
    for (const [offset, r] of [[0, current], [-1, previous]]) {
      const expected = {week:7, month:offset === 0 ? 30 : 31, year:12}[period];
      for (const unit of ['cash', 'grid']) {
        api.state.unit = unit;
        const bars = series(r, period, offset);
        assert.equal(bars.length, expected);
        close(total(bars, 'value'), r[unit]);
        close(total(bars, 'known'), unit === 'cash' ? r.receipts : r.measured);
      }
    }
    const home = report(period, 0, 'home'), away = report(period, 0, 'public');
    close((home.cash ?? 0) + (away.cash ?? 0), current.cash);
    assert.equal(home.per100, null);
    assert.equal(away.per100, null);
    close(current.per100, 100 * current.cash / current.km);
  }
}

// Finishing at the exact month boundary counts once, in the new month.
{
  reset();
  const [start] = interval('month');
  const item = {id:1, when:start - 30*minute, mins:30, a:30, b:50,
    capacity:preset.capacity, eff:preset.efficiency, where:'home', rate:preset.rate};
  const meter = {...item, id:2, when:start + DAY, kwh:14};
  const receipt = {...item, id:3, when:start + 2*DAY, where:'public', ticket:8};
  assert.equal(priced(item).energyKind, 'Estimée');
  assert.equal(priced(meter).energyKind, 'Compteur');
  assert.equal(priced(receipt).cashKind, 'Justificatif');
  assert.equal(priced({...item, where:'public'}).cash, null);
  assert.equal(priced({...item, where:'unknown'}).cash, null);
  assert.equal(priced({...receipt, ticket:0}).cash, 0);
  api.state.items = [item, meter, receipt];
  assert.equal(report('month', -1).selected.length, 0);
  const known = report();
  assert.equal(known.selected.length, 3);
  close(known.grid, 2 * estimate(30, 50) + meter.kwh);
  close(known.cash, (estimate(30, 50) + meter.kwh) * preset.rate + receipt.ticket);
  receipt.ticket = null;
  assert.equal(report().unknown, 1);
  assert.equal(report().per100, null);
  receipt.partial = true;
  assert.equal(report().selected.length, 2);
  assert.equal(report().per100, null);
  receipt.excluded = true;
  assert.equal(report().list.length, 3);
  assert.ok(report().per100 > 0);
  meter.excluded = item.excluded = true;
  assert.equal(report().cash, null);
  assert.equal(report().grid, null);
}

// A second session in the same simulated hour and a one-time target have distinct events.
{
  reset();
  for(let i=0;i<2;i++){
    scenario('approach');
    const {scene}=api.state;
    const setLevel=soc=>{scene.soc=soc;assess();assess()};
    setLevel(80);
    api.state.override=true;
    setLevel(97);setLevel(100);
    assert.deepEqual(Array.from(events()).filter(e=>e.action).map(e=>e.key.split(':')[1]).sort(),['goal80','pre80']);
    assert.deepEqual(Array.from(events()).map(e=>e.key.split(':')[1]).sort(),['goal100','goal80','pre100','pre80']);
  }
  api.state.notifySettings.types=['prealert'];
  scenario('approach');api.state.scene.soc=80;assess();
  assert.equal(events().length,1);
  assert.equal(events()[0].action,false);
  api.state.notifySettings.from='22:00';api.state.notifySettings.until='07:00';
  scenario('approach');assert.equal(events().length,0);
}
