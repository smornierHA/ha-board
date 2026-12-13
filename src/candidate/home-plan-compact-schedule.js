// Home Assistant owns the next event and the countdown. The browser only
// formats the sensor and relates the reported minutes to the scheduled cycle.
const DAY = 86400;
const EXTRA = 30 * 60;
const invalid = new Set([undefined, null, '', 'unknown', 'unavailable']);
const hourText = (h, m) => String(h).padStart(2, '0') + ' h ' + m;

// input_datetime has no timezone offset. Compare calendar fields in HA's
// timezone, including when a late extension ends on the following day.
let cachedFormatter;
export function wallSeconds(date, timeZone) {
  try {
    if (!cachedFormatter || cachedFormatter.timeZone !== timeZone) {
      const format = new Intl.DateTimeFormat('en-GB', {
        timeZone, year:'numeric', month:'2-digit', day:'2-digit',
        hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23',
      });
      cachedFormatter = {timeZone, format};
    }
    const parts = cachedFormatter.format.formatToParts(date);
    const p = Object.fromEntries(parts.map(({type, value}) => [type, Number(value)]));
    return Date.UTC(p.year, p.month-1, p.day, p.hour, p.minute, p.second) / 1000;
  } catch {
    return NaN;
  }
}

function timeSeconds(text) {
  const match = /^(\d|[01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(text);
  return match ? Number(match[1])*3600 + Number(match[2])*60 + Number(match[3] || 0) : NaN;
}

function dateSeconds(text) {
  const parts = /^(\d{4})-(\d\d)-(\d\d)[ T](.+)$/.exec(text);
  return parts ? Date.UTC(+parts[1], +parts[2]-1, +parts[3]) / 1000 + timeSeconds(parts[4]) : NaN;
}

function eventText(status) {
  const text = String(status || '').trim().replace(/\s+/gu,' ');
  const [label, detail = ''] = text.split(/\s*·\s*/);
  const target = /(?:^|\s)(\d|[01]\d|2[0-3]):([0-5]\d)\b/.exec(text);
  const targetTime = target ? hourText(target[1], target[2]) : '';
  const pending = /en cours/i.test(label);
  const failed = /non confirm/i.test(label);
  const duration = /^dans (\d+) (?:h (\d\d)|min)$/i.exec(detail);
  const minutes = duration ? (duration[2] ? +duration[1]*60 + Number(duration[2]) : +duration[1]) : 0;
  return {
    title: invalid.has(status) ? 'Horaire indisponible' : label.replace(/\d{1,2}:\d\d/, targetTime),
    countdown: pending || failed || !duration ? '' : 'D' + detail.slice(1),
    targetTime, pending, failed, minutes,
  };
}

export function scheduledLight({lit, status, schedule={}, getState, timeZone, now=new Date()}) {
  const read = id => id ? getState(id)?.state : undefined;
  const weekday = timeSeconds(read(schedule.weekday_entity));
  const weekend = timeSeconds(read(schedule.weekend_entity));
  const off = timeSeconds(read(schedule.off_entity));
  const exception = dateSeconds(read(schedule.extension_entity));
  const script = read(schedule.script_entity);
  const {minutes, ...event} = eventText(status);
  const clock = wallSeconds(now, timeZone);
  const today = Math.floor(clock / DAY)*DAY;
  const start = day => {
    const dow = new Date(day*1000).getUTCDay();
    return day + (dow === 0 || dow === 6 ? weekend : weekday);
  };
  const finish = day => day + off + (exception === day + off + EXTRA ? EXTRA : 0);
  const carry = exception === today - DAY + off + EXTRA && clock < exception;
  const extended = carry || (exception === today + off + EXTRA && clock < exception);
  const baseTime = Number.isFinite(off)
    ? hourText(Math.floor(off/3600), String(Math.floor(off/60)%60).padStart(2, '0')) : '';
  const canExtend = !!lit && !extended && !event.failed && !event.pending && minutes > 0
    && Number.isFinite(exception) && script === 'off' && clock < today + off && clock >= start(today);
  const onset = lit ? (carry ? today-DAY : today) : (clock < start(today) ? today : today+DAY);
  const seconds = lit ? finish(onset) - start(onset) : start(onset) - finish(onset-DAY);
  const progress = seconds > 0 && minutes > 0 && !event.failed && !event.pending
    ? Math.min(100, 100*minutes*60/seconds) : 0;
  // Draw today's programme independently of actual state. An early manual
  // switch-off must not turn tomorrow's next activation into today's start.
  let timeline;
  if(timeZone && Number.isFinite(clock) && !invalid.has(status) && !event.failed && !event.pending &&
    start(today) < today + off && Number.isFinite(exception)) {
    const periods = [];
    if (finish(today-DAY) > today) periods.push({from:0,to:finish(today-DAY)-today});
    periods.push({from:start(today)-today,to:finish(today)-today});
    timeline={today, cursor:clock-today, periods};
  }
  return {...event, baseTime, progress, extended, canExtend, timeline};
}

// A timestamp sensor or dated input_datetime can declare the next switch-off
// without a recurring programme. Never infer a start from a state restoration.
export function offDeadline(state, timeZone, now=new Date()) {
  if(!timeZone || invalid.has(state?.state)) return null;
  const attr=state.attributes;
  const stamp=attr?.has_date && attr.has_time && Number.isFinite(attr.timestamp)
    ? attr.timestamp*1000
    : /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(state.state)
      ? Date.parse(state.state) : NaN;
  const clock=wallSeconds(now,timeZone);
  const today=Math.floor(clock/DAY)*DAY;
  if(!Number.isFinite(clock) || !Number.isFinite(stamp) || stamp<=now.getTime()) return null;
  const cursor=clock-today, end=wallSeconds(new Date(stamp),timeZone)-today;
  if(end>=2*DAY) return null;
  const targetTime=hourText(Math.floor(end%DAY/3600),String(Math.floor(end%3600/60)).padStart(2,'0'));
  const title=(end>=DAY?'Extinction demain à ':'Extinction à ')+targetTime;
  const minutes=Math.ceil((stamp-now.getTime())/60000);
  const countdown='Dans '+(minutes<60?minutes+' min':Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0'));
  // During a repeated hour the future deadline can precede the cursor on
  // a wall-clock axis. Keep the true duration and omit the ambiguous bar.
  const timeline=end>cursor ? {today,cursor,periods:[{from:cursor,to:end}],remaining:true} : null;
  return {title,targetTime,countdown,timeline};
}
