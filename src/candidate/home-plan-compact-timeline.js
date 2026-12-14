import {html, svg, nothing} from 'lit-html';
import {daylight} from './home-plan-solar.js';

const DAY=86400;
const pc=seconds=>(seconds/DAY*100).toFixed(4)+'%';
const pad=n=>String(n).padStart(2,'0');
const time=s=>pad(Math.floor(s/3600)%24)+':'+pad(Math.floor(s/60)%60);
const shortPeriod=({from,to})=>time(from)+' – '+time(to)+(to>=DAY?' (+1 j)':'');
const hours=[0,6,12,18,24];
const stars=Array.from({length:20},(_,i)=>({x:(i*31.61+2)%100,y:(i*17)%47+9}));
const moon=svg`<path d="M20 14a9 9 0 0 1-10-11A9 9 0 1 0 20 14Z"/>`;
const sun=svg`<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>`;

// A single Lit ref per visible room. It receives undefined on removal, navigation
// or host disconnect. Re-render on minute boundaries even if HA stays quiet.
export function timelineClock(element) {
  this._stopTimeline?.();
  if (!element) return;
  let timer;
  const refresh=()=>{
    clearTimeout(timer);
    if(document.hidden || !this.isConnected) return;
    this.requestUpdate();
    tick();
  };
  const tick=()=>{timer=setTimeout(refresh,60000-Date.now()%60000+5);};
  this._stopTimeline=()=>{
    clearTimeout(timer);
    document.removeEventListener('visibilitychange',refresh);
    this._stopTimeline=null;
  };
  document.addEventListener('visibilitychange',refresh);
  if(!document.hidden) tick();
}

function sky({rise,set},backdrop) {
  const x=rise/DAY*1000,y=set/DAY*1000;
  // Extend only the haze into the tile padding. Its edges must stay aligned
  // with the ticks on the inner rail at every container width.
  const blend=t=>'calc('+pc(t)+' + '+(1-2*t/DAY).toFixed(6)+' * var(--bleed))';
  const body=(position,symbol)=>html`<svg class=${symbol===moon?'sky-moon':'sky-sun'}
    viewBox="0 0 24 24" style=${'left:'+pc(position)}>${symbol}</svg>`;
  return html`<div class="sky-haze" style=${'--rise:'+blend(rise)+';--set:'+blend(set)}></div>
    <svg class="sky-arc" viewBox="0 0 1000 100" preserveAspectRatio="none">
      <path d=${backdrop?`M${x} 100 Q${(x+y)/2} -86 ${y} 100`:`M${x} 61 Q${(x+y)/2} -17 ${y} 61`} vector-effect="non-scaling-stroke"/>
    </svg>
    ${stars.map(s=>s.x<x/10-1||s.x>y/10+1?html`<i class="sky-star" style=${`left:${s.x}%;top:${s.y}%`}></i>`:nothing)}
    ${rise>3600?body(rise/2,moon):nothing}${body((rise+set)/2,sun)}
    ${set<DAY-3600?body((set+DAY)/2,moon):nothing}
    ${[rise,set].map(v=>html`<i class="sky-edge" style=${'left:'+pc(v)}></i>`)}`;
}

function windowBar({from,to},micro) {
  return html`<span class="time-period" style=${'left:'+pc(from)+';right:'+pc(DAY-Math.min(to,DAY))}>
    ${!micro && to<=DAY?html`<i class="time-stop"></i>`:nothing}
  </span>`;
}

export function timeRail(card,light) {
  const {event,name,mode}=light;
  const micro=mode==='micro-barre', detailed=mode==='detaille';
  const {today,cursor,periods,remaining,forecast}=event.timeline;
  const solar=daylight(card.hass.config,card._state('sun.sun')?.attributes,today);
  const skyLabel=solar?(solar.estimated?'Soleil estimé':'Soleil')+' · Lever '+time(solar.rise)+' · Coucher '+time(solar.set):
    'Horaires solaires indisponibles';
  const ranges=periods.map(shortPeriod).join(' et ');
  const scheduled=remaining?'Extinction prévue à '+time(periods[0].to)+(periods[0].to>=DAY?' demain':'')
    : forecast ? ranges?'Plages prévues '+ranges:'Aucune plage aujourd’hui' : 'Programme '+ranges;
  const label=[name,'Heure locale '+time(cursor),scheduled,skyLabel].join(' · ');
  return html`<div class="timeline" role="img" aria-label=${label} title=${label}>
      <div class="day-band" aria-hidden="true">
        ${solar&&!micro?sky(solar,!detailed):nothing}
        <div class="time-rail" style=${micro&&solar?'--rise:'+pc(solar.rise)+';--set:'+pc(solar.set):nothing}>
          ${periods.map(p=>windowBar(p,micro))}
        </div>
        <i class="time-cursor" style=${'left:'+pc(cursor)}></i>
      </div>
      ${detailed?html`<div class="day-hours" aria-hidden="true">${hours.map(h=>html`<span>${h} h</span>`)}</div>`:nothing}
    </div>`;
}

export function timeline(card,light,operation,clockIcon) {
  const {event}=light;
  const {periods,remaining}=event.timeline;
  const ranges=periods.map(shortPeriod).join(' et ');
  return html`<div class="timer day-timer">
    ${timeRail(card,light)}
    <div class="line">
      <div class="time-info">
        <b class="inline">${clockIcon}${event.title}</b>
        <small>${event.countdown && Number.isFinite(event.progress)
          ?html`<span role="progressbar" aria-label="Temps restant"
            aria-valuenow=${Math.round(event.progress)} aria-valuetext=${event.countdown}>${event.countdown}</span>`
          :event.countdown}${remaining||!ranges?nothing:html`<span class=${event.timeline.forecast?'forecast-ranges':nothing}>${event.countdown?' · ':''}${ranges}</span>`}</small>
      </div>
      ${operation}
    </div>
  </div>`;
}
