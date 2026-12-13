import assert from 'node:assert/strict';
import {scheduledLight} from '../src/candidate/home-plan-compact-schedule.js';

const schedule = {
  weekday_entity: 'input_datetime.demo_weekday',
  weekend_entity: 'input_datetime.demo_weekend',
  off_entity: 'input_datetime.demo_end',
  extension_entity: 'input_datetime.demo_exception',
  script_entity: 'script.demo_control',
};
const base = {
  [schedule.weekday_entity]: '07:00:00',
  [schedule.weekend_entity]: '09:00:00',
  [schedule.off_entity]: '21:00:00',
  [schedule.extension_entity]: '2000-01-01 00:00:00',
  [schedule.script_entity]: 'off',
};
function read(when, status, changes={}, lit=true, timeZone='Europe/Paris') {
  const values = {...base, ...changes};
  return scheduledLight({
    lit, status, schedule, getState: id => ({state: values[id]}), timeZone, now:new Date(when),
  });
}

const sunday = '2025-02-09T14:00:00Z'; // 15:00 in the configured HA timezone.
const label = 'Extinction à 21:00 · dans 6 h 00';
const usual = read(sunday, label);
assert.equal(usual.title, 'Extinction à 21 h 00');
assert.equal(usual.countdown, 'Dans 6 h 00');
assert.equal(usual.canExtend, true);
assert.equal(usual.extended, false);
assert.equal(usual.progress, 50);

const shifted = {[schedule.extension_entity]: '2025-02-09 21:30:00'};
const extra = read(sunday, 'Extinction à 21:30 · dans 6 h 30', shifted);
assert.equal(extra.title, 'Extinction à 21 h 30');
assert.equal(extra.baseTime, '21 h 00');
assert.equal(extra.canExtend, false);
assert.equal(extra.extended, true);
assert.equal(extra.progress, 52);
assert.deepEqual(read(sunday, label), usual, 'cancel restores the original presentation');
assert.equal(read(sunday, label, {[schedule.extension_entity]:'2025-02-08 21:30:00'}).extended, false);
assert.equal(read(sunday, label, {[schedule.extension_entity]:'unavailable'}).canExtend, false);
assert.equal(read(sunday, label, {[schedule.script_entity]:'on'}).canExtend, false);
assert.equal(read(sunday, label, {}, true, 'Invalid/Zone').canExtend, false);
assert.equal(read(sunday, label, shifted, true, 'Pacific/Auckland').extended, false);
assert.equal(read(sunday, label, shifted).extended, true, 'a timezone change must not reuse an old formatter');
assert.equal(read(sunday, label, {[schedule.weekend_entity]:'unavailable'}).canExtend, false);

const nearEnd = read('2025-02-09T20:20:00Z', 'Extinction à 21:30 · dans 10 min', shifted);
assert.equal(nearEnd.extended, true, 'cancellation remains available beyond the regular cutoff');
assert.equal(nearEnd.countdown, 'Dans 10 min');
const late = read('2025-02-09T20:30:00Z', 'Extinction non confirmée · 21:30', shifted);
assert.equal(late.failed, true);
assert.equal(late.canExtend, false);
assert.equal(late.extended, false);
assert.equal(late.progress, 0);
assert.equal(late.targetTime, '21 h 30');
assert.equal(late.countdown, '');
assert.equal(late.title, 'Extinction non confirmée');
const waiting = read(sunday, 'Extinction en cours · 21:00');
assert.equal(waiting.pending, true);
assert.equal(waiting.canExtend, false);

const night = read('2025-02-09T21:15:00Z', 'Allumage à 07:00 · dans 8 h 45', shifted, false);
assert.equal(night.title, 'Allumage à 07 h 00');
assert.equal(night.countdown, 'Dans 8 h 45');
assert.equal(night.canExtend, false);
assert.equal(night.progress, 100*525/570);
const lateShift = {
  [schedule.off_entity]:'23:50:00',
  [schedule.extension_entity]:'2025-02-10 00:20:00',
};
for (const date of ['2025-02-09T22:55:00Z','2025-02-09T23:10:00Z']) {
  const shiftedDay = read(date, 'Extinction à 00:20 · dans 10 min', lateShift);
  assert.equal(shiftedDay.extended, true);
  assert.equal(shiftedDay.progress, 100*10/920);
  assert.equal(shiftedDay.canExtend, false);
}
const next = read('2025-02-10T12:50:00Z', 'Extinction à 23:50 · dans 10 h 00', lateShift);
assert.equal(next.extended, false);
assert.equal(next.canExtend, true);
assert.equal(next.progress, 100*600/1010);
assert.equal(read(sunday, 'unknown').title, 'Horaire indisponible');
assert.equal(read(sunday, 'unavailable').canExtend, false);
console.log('Scheduled light: weekday/weekend, override, cancellation, midnight carry, recovery and pending states passed.');
