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
  const enabled = schedule.enabled_entity ? read(schedule.enabled_entity) : 'on';
  if (enabled === 'off') return null;
  const vacationMode = schedule.vacation_mode_entity ? read(schedule.vacation_mode_entity) : 'off';
  const vacation = vacationMode === 'on' ? timeSeconds(read(schedule.vacation_entity)) : NaN;
  if (enabled !== 'on' || (vacationMode !== 'off' && !Number.isFinite(vacation))) {
    return {title:'Horaire indisponible'};
  }
  const weekday = timeSeconds(read(schedule.weekday_entity));
  const weekend = timeSeconds(read(schedule.weekend_entity));
  const off = timeSeconds(read(schedule.off_entity));
  const exception = dateSeconds(read(schedule.extension_entity));
  const script = read(schedule.script_entity);
  const {minutes, ...event} = eventText(status);
  const clock = wallSeconds(now, timeZone);
  const today = Math.floor(clock / DAY)*DAY;
  const start = day => {
    if (vacationMode === 'on') return day + vacation;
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
  if(timeZone && Number.isFinite(clock) && (!invalid.has(status) || lit===null) && !event.failed && !event.pending &&
    start(today) < today + off && Number.isFinite(exception)) {
    const periods = [];
    if (finish(today-DAY) > today) periods.push({from:0,to:finish(today-DAY)-today});
    periods.push({from:start(today)-today,to:finish(today)-today});
    timeline={today, cursor:clock-today, periods};
  }
  if(lit===null) return timeline ? {title:'Plages prévues', timeline} : null;
  return {...event, baseTime, progress, extended:extended && !invalid.has(status), canExtend, timeline};
}

function clockLabel(offset) {
  return hourText(Math.floor(offset%DAY/3600),String(Math.floor(offset%3600/60)).padStart(2,'0'));
}

function remainingText(stamp, now) {
  const minutes=Math.ceil((stamp-now.getTime())/60000);
  return 'Dans '+(minutes<60?minutes+' min':Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0'));
}

// Timed periods are forecasts published by HA. Only accept dated instants,
// never a browser-local time. Reject dates JS would silently roll into March.
function instant(value) {
  if(typeof value!=='string') return NaN;
  const match=/^(\d{4})-(\d\d)-(\d\d)[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.exec(value);
  if(!match || new Date(Date.UTC(+match[1],+match[2]-1,+match[3])).getUTCDate()!==+match[3])return NaN;
  return Date.parse(value);
}

export function lightProgram(state, lit, timeZone, now=new Date()) {
  if(!timeZone || typeof state!=='string' || state.length>255 || invalid.has(state))return null;
  // HA may render a native list using single quotes. No expression evaluation.
  let pairs;
  try {pairs=JSON.parse(state.replaceAll("'",'"'));} catch {return null;}
  if(!Array.isArray(pairs))return null;
  const clock=wallSeconds(now,timeZone);
  if(!Number.isFinite(clock))return null;
  const today=Math.floor(clock/DAY)*DAY;
  const offset=stamp=>wallSeconds(new Date(stamp),timeZone)-today;
  const periods=[];
  let next=Infinity;
  for(const pair of pairs) {
    if(!Array.isArray(pair) || pair.length!==2)continue;
    const [start,end]=pair.map(instant);
    if(!(start<end && end-start<=DAY*1000))continue;
    const from=offset(start), to=offset(end);
    if(!(from<to) || to<=0 || from>=2*DAY)continue;
    if(from<DAY)periods.push({from:Math.max(0,from),to});
    const stamp=lit?end:start;
    if(stamp>now.getTime() && (lit?to:from)<2*DAY)next=Math.min(next,stamp);
  }
  periods.sort((a,b)=>a.from-b.from);
  if(periods.some((p,i)=>i && p.from<periods[i-1].to))return null;
  if(!periods.length && !Number.isFinite(next))return null;
  const timeline={today,cursor:clock-today,periods,forecast:true};
  // Manual changes never rewrite a planned period or invent a next action.
  if(lit===null || !Number.isFinite(next))return {title:'Plages prévues',timeline};
  const target=offset(next), targetTime=clockLabel(target);
  const title=(lit?'Fin prévue':'Début prévu')+(target>=DAY?' demain':'')+' à '+targetTime;
  return {title,targetTime,countdown:remainingText(next,now),timeline};
}

// A timestamp sensor or dated input_datetime can declare the next switch-off
// without a recurring programme. Never infer a start from a state restoration.
export function offDeadline(state, timeZone, now=new Date()) {
  if(!timeZone || invalid.has(state?.state)) return null;
  const attr=state.attributes;
  const stamp=attr?.has_date && attr.has_time && Number.isFinite(attr.timestamp)
    ? attr.timestamp*1000
    : instant(state.state);
  const clock=wallSeconds(now,timeZone);
  const today=Math.floor(clock/DAY)*DAY;
  if(!Number.isFinite(clock) || !Number.isFinite(stamp) || stamp<=now.getTime()) return null;
  const cursor=clock-today, end=wallSeconds(new Date(stamp),timeZone)-today;
  if(end>=2*DAY) return null;
  const targetTime=clockLabel(end);
  const title=(end>=DAY?'Extinction demain à ':'Extinction à ')+targetTime;
  const countdown=remainingText(stamp,now);
  // During a repeated hour the future deadline can precede the cursor on
  // a wall-clock axis. Keep the true duration and omit the ambiguous bar.
  const timeline=end>cursor ? {today,cursor,periods:[{from:cursor,to:end}],remaining:true} : null;
  return {title,targetTime,countdown,timeline};
}
