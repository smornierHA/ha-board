// Home Assistant owns the next event and the countdown. The browser only
// formats the sensor and relates the reported minutes to the scheduled cycle.
const DAY = 86400;
const EXTRA = 30 * 60;
const invalid = new Set([undefined, null, '', 'unknown', 'unavailable']);
const hourText = (h, m) => String(h).padStart(2, '0') + ' h ' + m;

// input_datetime has no timezone offset. Compare calendar fields in HA's
// timezone, including when a late extension ends on the following day.
let cachedFormatter;
function wallSeconds(date, timeZone) {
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
  return {...event, baseTime, progress, extended, canExtend};
}
