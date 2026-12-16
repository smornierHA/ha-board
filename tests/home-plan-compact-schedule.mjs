import assert from 'node:assert/strict';
import {lightProgram,scheduledLight} from '../src/candidate/home-plan-compact-schedule.js';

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

const managed = {
  ...schedule, enabled_entity:'input_boolean.demo_enabled',
  vacation_mode_entity:'input_boolean.demo_break', vacation_entity:'input_datetime.demo_break_start',
};
function holiday(when, changes={}, lit=true) {
  const values = {...base,[managed.enabled_entity]:'on',[managed.vacation_mode_entity]:'on',
    [managed.vacation_entity]:'10:00:00',...changes};
  return scheduledLight({lit, schedule:managed, status:label, getState:id=>({state:values[id]}),
    timeZone:'Europe/Paris', now:new Date(when)});
}
for(const day of [sunday,'2025-02-10T14:00:00Z']) {
  assert.deepEqual(holiday(day).timeline.periods,[{from:36000,to:75600}]);
  assert.equal(holiday(day).progress,600/11);
  assert.equal(holiday(day,{[managed.enabled_entity]:'off'}),null);
  assert.equal(holiday(day,{[managed.vacation_mode_entity]:'off'}).timeline.periods[0].from,
    day===sunday?32400:25200);
  for(const key of ['enabled_entity','vacation_mode_entity','vacation_entity']){
    const invalid=holiday(day,{[managed[key]]:'unavailable'});
    assert.ok(!invalid.timeline && !invalid.canExtend && !invalid.extended);
  }
}
assert.equal(holiday('2025-02-09T08:30:00Z').canExtend,false,'before the holiday start');
const holidayCarry=holiday('2025-02-09T23:10:00Z',lateShift);
assert.deepEqual(holidayCarry.timeline.periods,[{from:0,to:1200},{from:36000,to:85800}]);
assert.equal(holidayCarry.extended,true);
const noReply=holiday(sunday,shifted,null);
assert.equal(noReply.title,'Plages prévues');
assert.deepEqual(noReply.timeline.periods,[{from:36000,to:77400}]);
assert.ok(!noReply.targetTime && !noReply.countdown && !noReply.extended && !noReply.canExtend);

const windows=[
  ['2025-02-09T18:15:00+01:00','2025-02-10T07:10:00+01:00'],
  ['2025-02-09T08:00:00+01:00','2025-02-09T11:00:00+01:00'],
];
const program=(when,lit=false,data=JSON.stringify(windows),zone='Europe/Paris')=>
  lightProgram(data,lit,zone,new Date(when));
const nextWindow=program(sunday);
assert.deepEqual(program(sunday,null),{title:'Plages prévues',timeline:nextWindow.timeline});
assert.equal(nextWindow.title,'Début prévu à 18 h 15');
assert.equal(nextWindow.countdown,'Dans 3 h 15');
assert.deepEqual(nextWindow.timeline.periods,[{from:28800,to:39600},{from:65700,to:112200}]);
assert.equal(nextWindow.canExtend,undefined);
assert.deepEqual(program(sunday,false,JSON.stringify(windows).replaceAll('"',"'")),nextWindow);
assert.deepEqual(program(sunday,false,JSON.stringify([null,[],['none'],...windows])),nextWindow);
const evening='2025-02-09T19:00:00Z';
assert.equal(program(evening,true).title,'Fin prévue demain à 07 h 10');
assert.equal(program(evening).targetTime,undefined,'early manual off never invents a second activation');
assert.deepEqual(program(evening).timeline.periods,nextWindow.timeline.periods);
const carry=program('2025-02-10T00:00:00Z',true);
assert.equal(carry.title,'Fin prévue à 07 h 10');
assert.deepEqual(carry.timeline.periods,[{from:0,to:25800}]);
assert.equal(program('2025-02-10T06:10:00Z',true).countdown,undefined);
assert.equal(program('2025-02-10T23:10:00Z',true),null);
assert.equal(program(sunday,true,JSON.stringify(windows),'Invalid/Zone'),null);
const dst=program('2025-03-30T00:30:00Z',true,'[["2025-03-30T01:00:00+01:00","2025-03-30T03:30:00+02:00"]]');
assert.equal(dst.countdown,'Dans 1 h 00','real elapsed minutes across spring DST');
assert.equal(dst.targetTime,'03 h 30','HA wall time for the planned cutoff');
for(const bad of ['unknown','unavailable','',null,'not json','{}','[]','[["2025-02-09T16:00","2025-02-09T17:00"]]',
  '[["2025-02-09T18:00Z","2025-02-09T17:00Z"]]','[["2025-02-09T18:00Z","2025-02-10T19:00Z"]]',
  JSON.stringify([windows[0],windows[0]])])assert.equal(program(sunday,false,bad),null);
assert.equal(program('2025-03-03T11:30:00Z',false,'[["2025-02-31T12:00Z","2025-03-03T13:00Z"]]'),null);
console.log('Scheduled light: weekday/weekend, override, cancellation, midnight carry, recovery and pending states passed.');
