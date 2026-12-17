// A draft belongs to this drawer alone. Only its controller can commit it to HA.
import {html,nothing} from 'lit-html';

const profiles=['Semaine','Week-end','Vacances'];
const keys=['weekday','weekend','vacation'];
const edges={fixed:'Heure fixe',rise:'Lever du soleil',set:'Coucher du soleil'};
const actions={
  bulb:['Allumage simple','lightbulb-outline'],sun:['Luminosité','brightness-6'],
  stars:['Scène','creation-outline'],temp:['Température','thermometer'],
};
const icon=name=>html`<ha-icon aria-hidden="true" icon=${'mdi:'+name}></ha-icon>`;
const lampIcon=l=>icon(/^mdi:[a-z0-9-]+$/.test(l.icon)?l.icon.slice(4):'lightbulb-outline');
const count=list=>list.filter(s=>s.enabled).length;
const plural=n=>n===1?'1 plage':n+' plages';
const hasSlots=l=>l.profiles.some(list=>list.length);
const unavailable=l=>!['on','off'].includes(l.state);
const locked=h=>!!(h.saving||h.reload||h.confirming||h.editor);
const pad=n=>String(n).padStart(2,'0');
const time=n=>Number.isFinite(n)?pad(Math.floor(n/60)%24)+':'+pad(n%60):'—';
const pc=m=>m/14.4+'%';
const validMinute=m=>Number.isInteger(m)&&m>=0&&m<1440;
const solarTime=n=>Number.isFinite(n)&&n>=0&&n<1440?time(Math.floor(n)):'—';
const note=l=>l.note?html`<p>${l.note}</p>`:nothing;
const toggle=(on,label,run,disabled,id)=>html`
  <button type="button" class="hour-switch" data-program-toggle=${id}
    aria-label=${label} title=${label} role="switch" aria-checked=${on}
    ?disabled=${disabled} @click=${run}><i></i></button>`;

function title(h,s) {
  if(s.action==='sun')return s.value+' %';
  if(s.action==='temp')return Number(s.value).toLocaleString('fr-FR')+' K';
  if(s.action==='stars')return (h.sceneList??h.scenes).find(x=>x.id===s.value)?.name||'Scène indisponible';
  return actions[s.action]?.[0]||'Action indisponible';
}
function source(edge) {
  if(edge.kind==='fixed')return time(edge.n);
  return (edge.kind==='rise'?'Lever':'Coucher')+
    (edge.n===0?'':(edge.n<0?' −':' +')+Math.abs(edge.n)+' min');
}
function minute(h,e) {
  if(e.kind==='fixed')return e.n;
  const anchor=h.sun?.[e.kind];
  return Number.isFinite(anchor)?Math.floor(anchor)+e.n:NaN;
}
function bounds(h,s) {
  const a=minute(h,s.a),b=minute(h,s.b);
  if(!validMinute(a)||!validMinute(b)||a===b)return null;
  return [a,b<=a?b+1440:b];
}
function label(h,s) {
  const pair=bounds(h,s);
  return pair?time(pair[0])+' – '+time(pair[1])+(pair[1]>=1440?' (+1 j)':''):
    source(s.a)+' → '+source(s.b);
}
function pieces(h,s) {
  const pair=bounds(h,s);
  if(!pair)return [];
  const [a,b]=pair;
  return b>1440?[[a,1440],[0,b-1440]]:[pair];
}

// Keep keyboard focus in the native dialog during inline edits, including on mobile.
async function focusAfter(h,host,selector,opener) {
  await h.card?.updateComplete;
  if(!host?.isConnected)return;
  const el=opener?.isConnected&&!opener.disabled?opener:
    host.querySelector(selector)||host.querySelector('.pg-title h3');
  el?.focus({preventScroll:true});
  el?.scrollIntoView({block:el.matches('h3')?'start':'nearest'});
}
function openEditor(h,event,editor) {
  if(locked(h))return;
  h.message='';
  h.editor={...editor,host:event.currentTarget.closest('dialog'),opener:event.currentTarget};
  h.update();
  focusAfter(h,h.editor.host,'[data-program-editor]');
}
export function cancelProgramEditor(h) {
  const e=h.editor;
  if(!e||h.saving)return;
  h.editor=null;h.update();
  focusAfter(h,e.host,'[data-program-add]',e.opener);
}
function lampStatus(h,l) {
  if(!hasSlots(l))return 'Sans programme';
  if(!l.active)return 'En pause';
  const n=count(l.profiles[h.profile]);
  return n?plural(n):'Aucune plage active';
}
function sidebar(h) {
  const guard=locked(h);
  const pick=(event,l,switching)=>{
    const host=event.currentTarget.closest('dialog');
    if(switching&&hasSlots(l)){h.toggleLight(l.id);return;}
    h.selectLight(l.id);
    if(switching&&h.light?.id===l.id&&!hasSlots(h.light))edit(h,event,-1);
    else focusAfter(h,host,'.pg-title h3');
  };
  return html`<aside class="pg-side" aria-label="Lumières par pièce">
    <span class="pg-label">Pièce</span>
    <select aria-label="Choisir une pièce" data-program-room ?disabled=${guard||h.rooms.length<2}
      @change=${e=>h.selectRoom(e.target.value)}>
      ${h.rooms.map(r=>html`<option value=${r.id} .selected=${r.id===h.roomId}>${r.name}</option>`)}
    </select>
    <div class="pg-row"><span class="pg-label">Lumières</span><small>${h.lights.length}</small></div>
    <div class="pg-lamps">
      ${h.lights.map(l=>html`<div class="pg-lamp" ?data-selected=${l.id===h.light?.id}>
        <button type="button" class="pg-pick" data-program-light=${l.id}
          ?disabled=${guard} aria-pressed=${l.id===h.light?.id} @click=${e=>pick(e,l,false)}>
          <span class="pg-icon" ?data-enabled=${l.active}>${lampIcon(l)}</span>
          <span class="pg-meta"><b>${l.name}</b><small>${lampStatus(h,l)}${unavailable(l)?' · Indispo.':''}</small></span>
        </button>
        ${toggle(l.active,(l.active?'Suspendre':'Activer')+' la programmation de '+l.name,
          e=>pick(e,l,true),guard,l.id)}
      </div>`)}
    </div>
    ${h.linkable?.length?html`<button data-program-link ?disabled=${guard}
      @click=${e=>openEditor(h,e,{kind:'link',id:''})}>${icon('plus')}Ajouter une lumière</button>`:nothing}
    ${h.hasLegacy?html`<button data-program-legacy ?disabled=${guard||!!h.changes.length}
      @click=${()=>h.legacy()}>${icon('tune-variant')}Réglages communs</button>`:nothing}
    <div class="pg-legend">${icon('information-outline')}
      <span>Les interrupteurs règlent la programmation. Enregistrez pour appliquer les changements sur tous les écrans.</span>
    </div>
  </aside>`;
}
function selection(h) {
  const l=h.light;
  return html`
    <div class="pg-title">
      <span class="pg-icon" ?data-enabled=${l.active}>${lampIcon(l)}</span>
      <div><h3 tabindex="-1">${l.name}</h3>
        <p><b>${l.active?'Programmation active':hasSlots(l)?'Programmation en pause':'Sans programme'}</b>
          · ${l.cap==='temp'?'Blanc variable':l.cap==='dim'?'Intensité variable':'Marche / arrêt'}</p>
      </div>
    </div>
    ${unavailable(l)?html`<div class="pg-alert">${icon('alert-circle-outline')} État de la lumière indisponible. Les horaires restent visibles.</div>`:nothing}
    ${note(l)}
    <div class="pg-profile">
      <div class="pg-tabs" role="group" aria-label="Profil de journée">
        ${profiles.map((p,i)=>html`<button data-hour-profile=${keys[i]} aria-pressed=${h.profile===i} ?disabled=${locked(h)}
          @click=${()=>h.selectProfile(i)}>${p}<small>${count(l.profiles[i])}</small></button>`)}
      </div>
      <button data-program-copy aria-label="Copier vers un autre profil" title="Copier vers un autre profil"
        ?disabled=${locked(h)||!h.slots.length}
        @click=${e=>openEditor(h,e,{kind:'copy',targets:new Set()})}>
        ${icon('content-copy')}<span class="pg-copy-text">Copier</span>
      </button>
    </div>`;
}

// The rail is illustrative and uses the selected profile, never the physical state.
const stars=Array.from({length:46},(_,i)=>({x:(i*41.758)%100,y:(i*128.726)%71+3}));
function daylight(sun) {
  if(!sun||!Number.isFinite(sun.rise)||!Number.isFinite(sun.set)||sun.rise<0||
    sun.set>=1440||sun.set<=sun.rise)return nothing;
  const r=sun.rise,s=sun.set,mid=(r+s)/2;
  const path=`M0 72 Q${r*.77} 87 ${r} 64 Q${mid} -36 ${s} 64 Q${s+(1440-s)*.4} 87 1440 72`;
  return html`
    ${stars.map(({x,y},i)=>x<r/14.4||x>s/14.4?html`<i class="pg-star"
      style=${`left:${x}%;top:${y}%;opacity:${.15+i%5*.1}`}></i>`:nothing)}
    <svg viewBox="0 0 1440 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="pg-haze" x2="0" y2="1">
          <stop stop-color="#f8be70" stop-opacity=".38"/><stop offset="1" stop-color="#f3a45e" stop-opacity=".02"/>
        </linearGradient>
        <linearGradient id="pg-line">
          <stop stop-color="#5965a6"/><stop offset=${pc(r)} stop-color="#c5a5c4"/>
          <stop offset=${pc(mid)} stop-color="#ffe294"/><stop offset=${pc(s)} stop-color="#eab88d"/>
          <stop offset="1" stop-color="#5965a6"/>
        </linearGradient>
      </defs>
      <path d="M0 64H1440" stroke="#c3ccff44" vector-effect="non-scaling-stroke" stroke-dasharray="3 5"/>
      <path d=${path+' L1440 90 H0 Z'} fill="url(#pg-haze)"/>
      <path d=${path} stroke="url(#pg-line)" fill="none" stroke-width="1.7" vector-effect="non-scaling-stroke"/>
      <path d=${`M${r} 64V89M${s} 64V89`} stroke="#fdd79c" vector-effect="non-scaling-stroke" stroke-dasharray="3 3"/>
    </svg>
    <i class="pg-sun" style=${'left:'+pc(mid)}></i>
    ${[r,s].map((x,i)=>html`<span class="pg-event"
      style=${'left:clamp(23px,'+pc(x+(i?135:-135))+',100% - 23px)'}>${time(Math.floor(x))}</span>`)}`;
}
function preview(h) {
  const clock=h.clock,now=validMinute(clock),pos=pc(clock);
  const list=h.slots.filter(s=>s.enabled);
  const runs=list.flatMap(s=>pieces(h,s).map(([a,b])=>({a,b,s})));
  const current=h.light.active&&now&&runs.find(({a,b})=>a<=clock&&clock<b)?.s;
  const unknown=list.some(s=>!bounds(h,s));
  const status=!hasSlots(h.light)?'Sans programme':!h.light.active?'En pause':!now?'Heure indisponible':
    current?title(h,current):unknown?'Aperçu incomplet':'Hors plage';
  return html`<div>
    <div class="pg-graph" role="group" aria-label="Aperçu de la programmation">
      <div class="pg-row">
        <h4>Aperçu sur 24 h</h4>
        <span class="pg-status ${current?'pg-highlight':''}">
          ${icon(actions[current?.action]?.[1]||'lightbulb-outline')}${status}
        </span>
      </div>
      <div class="pg-plot">
        <div aria-hidden="true">
          ${daylight(h.sun)}
          <div class="pg-band" ?data-paused=${!h.light.active}>
            ${runs.map(({a,b})=>html`<i style=${'left:'+pc(a)+';width:'+pc(b-a)}></i>`)}
          </div>
          ${now?html`<i class="pg-pointer" style=${'left:'+pos}></i>
            <b class="pg-clock" style=${'left:clamp(19px,'+pos+',100% - 19px)'}>${time(clock)}</b>`:nothing}
        </div>
        <input data-program-clock type="range" min="0" max="1439" step="1" .value=${String(now?clock:0)}
          aria-label="Simuler une heure de la journée" aria-valuetext=${time(clock)+' · '+status}
          @input=${e=>h.setClock(e.target.valueAsNumber)}>
      </div>
      <div class="pg-ticks">${[0,6,12,18,24].map(t=>html`<span>${t} h</span>`)}</div>
    </div>
    <div class="pg-row pg-hint"><span>Déplacez le curseur pour simuler l’heure.</span>
      <span>Lever ${solarTime(h.sun?.rise)} · coucher ${solarTime(h.sun?.set)}</span>
    </div>
  </div>`;
}
function slotRow(h,s,i) {
  const pair=bounds(h,s);
  const clock=pair?time(pair[0])+' → '+time(pair[1]):'Heure indisponible';
  const solar=[s.a,s.b].filter(e=>e.kind!=='fixed').map(source).join(' → ');
  const description=label(h,s);
  const glyph=s.a.kind==='set'?'weather-sunset-down':s.a.kind==='rise'?'weather-sunset-up':'clock-outline';
  return html`<div class="pg-slot" ?data-paused=${!s.enabled}>
    <button class="pg-time" ?disabled=${locked(h)} aria-label=${'Modifier la plage de '+description}
      @click=${e=>edit(h,e,i)}>
      <span class="pg-icon" ?data-enabled=${s.enabled}>${icon(glyph)}</span>
      <span><strong>${clock}</strong> ${pair?.[1]>=1440?html`<em>+1 j</em>`:nothing}
        <small>${s.enabled?(solar||'Heures fixes'):'Plage en pause'}</small>
      </span>
      <span class="pg-action">${icon(actions[s.action]?.[1]||'alert')}${title(h,s)}</span>
    </button>
    <div class="pg-tools">
      ${toggle(s.enabled,(s.enabled?'Suspendre':'Activer')+' la plage '+description,()=>h.toggleSlot(i),locked(h),i)}
      <button data-program-edit=${i} ?disabled=${locked(h)} title="Modifier" aria-label=${'Modifier '+description}
        @click=${e=>edit(h,e,i)}>${icon('pencil-outline')}</button>
      <button data-program-remove=${i} ?disabled=${locked(h)} title="Supprimer" aria-label=${'Supprimer '+description}
        @click=${e=>openEditor(h,e,{kind:'delete',slot:s,index:i})}>${icon('trash-can-outline')}</button>
    </div>
  </div>`;
}

function blankSlot(h) {
  const slot=(a,b)=>({a:{kind:'fixed',n:a},b:{kind:'fixed',n:b},action:'bulb',value:null,enabled:true});
  for(const [a,b] of [[420,510],[1020,1320],[720,780],[30,90]]) {
    const s=slot(a,b);
    if(!h.check(s,-1))return s;
  }
  for(let n=0;n<1440;n+=15) {
    const s=slot(n,(n+15)%1440);
    if(!h.check(s,-1))return s;
  }
  return slot(720,780);
}
function edit(h,event,index) {
  if(locked(h)||!h.light)return;
  const slot=index<0?blankSlot(h):structuredClone(h.slots[index]);
  const display={},sign={};
  for(const k of ['a','b']) {
    const e=slot[k];
    display[k]=e.kind==='fixed'?time(e.n):String(Math.abs(e.n));
    sign[k]=e.n<0?-1:1;
  }
  openEditor(h,event,{kind:'slot',slot,index,display,sign,activate:h.light.active||!hasSlots(h.light)});
}
function edgeField(h,k) {
  const {slot,sign,display}=h.editor,edge=slot[k],start=k==='a';
  const label=start?'début':'fin';
  const changeKind=kind=>{
    const resolved=minute(h,edge);
    edge.kind=kind;
    edge.n=kind==='fixed'&&validMinute(resolved)?resolved:0;
    display[k]=kind==='fixed'?time(edge.n):'0';
    sign[k]=1;
    h.update();
  };
  const setOffset=raw=>{
    display[k]=raw;
    edge.n=/^\d{1,3}$/.test(raw)?Number(raw)*sign[k]:NaN;
    h.update();
  };
  const setTime=raw=>{
    const v=/^\d{4}$/.test(raw)?raw.slice(0,2)+':'+raw.slice(2):raw;
    display[k]=v;
    edge.n=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):NaN;
    h.update();
  };
  return html`<fieldset>
    <legend>${start?'Début · allumage':'Fin · extinction'}</legend>
    <div class="pg-inputs">
      <select aria-label=${'Repère de '+label} data-program-kind=${k}
        @change=${e=>changeKind(e.target.value)}>
        ${Object.entries(edges).map(([id,name])=>html`<option value=${id} .selected=${edge.kind===id}>${name}</option>`)}
      </select>
      ${edge.kind==='fixed'?html`<input type="text" aria-label=${'Heure de '+label} data-program-time=${k}
        placeholder="HH:MM" inputmode="numeric" autocomplete="off" maxlength="5" required
        .value=${display[k]} @focus=${e=>e.target.select()} @input=${e=>setTime(e.target.value)}
        @blur=${e=>{const v=e.target.value;if(/^\d:\d\d$/.test(v))setTime('0'+v);else if(/^\d{3}$/.test(v))setTime('0'+v);}}>`:
      html`<div class="pg-shift">
        <select aria-label=${'Sens du décalage · '+label} data-program-sign=${k}
          @change=${e=>{sign[k]=Number(e.target.value);setOffset(display[k]);}}>
          <option value="-1" .selected=${sign[k]===-1}>Avant</option>
          <option value="1" .selected=${sign[k]===1}>Après</option>
        </select>
        <input type="number" aria-label=${'Décalage en minutes · '+label} data-program-offset=${k}
          inputmode="numeric" required step="1" min="0" max="360" .value=${display[k]}
          @input=${e=>setOffset(e.target.value)}><small>min</small>
      </div>`}
    </div>
  </fieldset>`;
}
function actionFields(h) {
  const l=h.light,s=h.editor.slot;
  const available=['bulb'];
  if(l.cap==='dim'||l.cap==='temp')available.push('sun');
  if(h.scenes.length)available.push('stars');
  if(l.cap==='temp')available.push('temp');
  const min=l.minK??2000,max=l.maxK??6500;
  const pick=kind=>{
    if(s.action===kind)return;
    s.action=kind;
    s.value={bulb:null,sun:65,temp:Math.min(max,Math.max(min,3000)),stars:h.scenes[0]?.id}[kind];
    h.update();
  };
  const isTemp=s.action==='temp',lo=isTemp?min:1,hi=isTemp?max:100;
  return html`<fieldset>
    <legend>Action au début de la plage</legend>
    <div class="pg-choices">
      ${available.map(a=>html`<button data-program-action=${a} aria-pressed=${s.action===a}
        @click=${()=>pick(a)}>${icon(actions[a][1])}${actions[a][0]}</button>`)}
    </div>
  </fieldset>
  ${s.action==='stars'?html`
    <label>Scène
      <select aria-label="Scène" data-program-scene @change=${e=>{s.value=e.target.value;h.update();}}>
        ${h.scenes.some(x=>x.id===s.value)?nothing:html`<option value="" selected disabled>Scène indisponible</option>`}
        ${h.scenes.map(x=>html`<option value=${x.id} .selected=${x.id===s.value}>${x.name}</option>`)}
      </select>
    </label>
    <p>La scène peut agir sur plusieurs équipements. À la fin de la plage, seule cette lumière reçoit l’ordre d’extinction.</p>`:
    isTemp||s.action==='sun'?html`
      <label>
        <span class="pg-row"><span>${isTemp?'Température de couleur':'Luminosité'}</span><b class="pg-highlight">${title(h,s)}</b></span>
        <input data-program-value type="range" min=${lo} max=${hi} step="1" .value=${String(s.value)}
          aria-label=${isTemp?'Température de couleur':'Luminosité'} aria-valuetext=${title(h,s)}
          @input=${e=>{s.value=e.target.valueAsNumber;h.update();}}>
        <small class="pg-row"><span>${isTemp?'Chaud · '+lo+' K':'1 %'}</span><span>${isTemp?'Froid · '+hi+' K':'100 %'}</span></small>
      </label>`:html`<p>La lumière s’allumera avec son réglage habituel.</p>`}`;
}
function slotError(h) {
  const {slot:s,index}=h.editor;
  for(const e of [s.a,s.b]) {
    if(e.kind==='fixed'&&!validMinute(e.n))return 'Saisissez une heure entre 00:00 et 23:59.';
    if(e.kind!=='fixed'&&(!Number.isInteger(e.n)||Math.abs(e.n)>360))return 'Choisissez un décalage de 0 à 360 minutes.';
  }
  return h.check(s,index);
}
function slotEditor(h,issue) {
  const e=h.editor,s=e.slot,pair=bounds(h,s);
  const minutes=pair&&pair[1]-pair[0];
  return html`
    <div class="pg-summary" ?data-invalid=${!!issue} aria-live="polite">
      ${issue||html`<strong>${label(h,s)}</strong>
        <p>${title(h,s)}${pair?' · '+Math.floor(minutes/60)+' h '+pad(minutes%60):' · Soleil indisponible'}${!s.enabled?' · En pause':''}</p>`}
    </div>
    ${edgeField(h,'a')}${edgeField(h,'b')}
    <p>Lever ${solarTime(h.sun?.rise)} · coucher ${solarTime(h.sun?.set)}.
      Si la fin précède le début, elle passe au lendemain.</p>
    ${actionFields(h)}
    <div>
      <label class="pg-check"><input type="checkbox" data-program-enabled .checked=${s.enabled}
        @change=${ev=>{s.enabled=ev.target.checked;h.update();}}>Activer cette plage</label>
      ${h.light.active?nothing:html`<label class="pg-check"><input type="checkbox" data-program-activate
        .checked=${e.activate} @change=${ev=>{e.activate=ev.target.checked;h.update();}}>Activer la programmation de cette lumière</label>`}
    </div>`;
}
function copyEditor(h,e) {
  return html`<p>Choisissez les profils à remplacer avec les plages du profil ${profiles[h.profile]}.
      La copie inclut les plages en pause.</p>
    ${profiles.map((name,i)=>i===h.profile?nothing:html`
      <label class="pg-check">
        <input data-program-destination=${keys[i]} type="checkbox" .checked=${e.targets.has(i)}
          @change=${ev=>{if(ev.target.checked)e.targets.add(i);else e.targets.delete(i);h.update();}}>
        ${name}<small>${plural(h.light.profiles[i].length)}</small>
      </label>`)}`;
}
function editor(h) {
  const e=h.editor;
  const [heading,ok]={
    slot:e.index<0?['Ajouter une plage','Ajouter']:['Modifier la plage','Valider'],
    copy:['Copier les plages','Copier et remplacer'],delete:['Supprimer la plage ?','Supprimer'],
    restore:['Rétablir les horaires d’origine ?','Rétablir'],link:['Ajouter une lumière','Ajouter'],
  }[e.kind];
  const slot=e.kind==='slot',copy=e.kind==='copy',link=e.kind==='link';
  const error=slot?slotError(h):copy&&e.targets.size?h.checkCopy?.([...e.targets]):'';
  const disabled=!!error||h.saving||h.reload||(copy&&!e.targets.size)||(link&&!h.linkable.some(x=>x.id===e.id));
  const apply=()=>{
    if(disabled||h.editor!==e)return;
    const result={
      slot:()=>h.put(e.slot,e.index,e.activate),copy:()=>h.copy([...e.targets]),
      delete:()=>h.remove(e.index),restore:()=>h.restore(),link:()=>h.link(e.id),
    }[e.kind]();
    if(result!==false)cancelProgramEditor(h);
  };
  return html`<div class="pg-box">
    <div><h3 tabindex="-1" data-program-editor=${e.kind}>${heading}</h3>
      <p>${link?h.rooms.find(x=>x.id===h.roomId)?.name:h.light.name+' · '+profiles[h.profile]}</p>
    </div>
    ${slot?slotEditor(h,error):copy?copyEditor(h,e):link?html`
      <label>Lumière existante
        <select data-program-link-id @change=${ev=>{e.id=ev.target.value;h.update();}}>
          <option value="" disabled .selected=${!e.id}>Choisir une lumière</option>
          ${h.linkable.map(l=>html`<option value=${l.id} .selected=${l.id===e.id}>${l.name}</option>`)}
        </select>
      </label>`:e.kind==='delete'?html`<p>${label(h,e.slot)} · ${title(h,e.slot)}. Les autres profils resteront inchangés.</p>`:
        html`<p>Les trois profils personnalisés de cette lumière seront remplacés par leurs horaires d’origine.
          ${h.light.pair?'Les deux lumières reprendront leur scène commune.':''}</p>`}
    ${!slot&&error?html`<div class="pg-alert" role="alert">${error}</div>`:nothing}
    <div class="pg-return">
      <button data-program-cancel @click=${()=>cancelProgramEditor(h)}>Annuler</button>
      <button data-program-accept class=${['delete','restore'].includes(e.kind)?'pg-danger':'pg-accept'}
        ?disabled=${disabled} @click=${apply}>${ok}</button>
    </div>
  </div>`;
}
function review(h) {
  return html`<div class="pg-main">
    <h3 data-program-review tabindex="-1">Confirmer les horaires</h3>
    <p>Ces changements s’appliqueront sur tous les écrans. Les heures passées ne seront pas rejouées.</p>
    ${h.changes.some(l=>l.custom)?html`<p>Le programme individuel remplace la règle commune. La pause suspend aussi ses extinctions et laisse la lampe dans son état actuel.</p>`:nothing}
    ${h.pairNotice?html`<div class="pg-alert">${h.pairNotice}</div>`:nothing}
    ${h.changes.map(l=>html`<div class="pg-box">
      <div class="pg-row"><h4>${l.name}</h4>
        <b class="pg-highlight">${l.active?'Programmation active':hasSlots(l)?'En pause':'Sans programme'}</b>
      </div>
      ${l.profiles.map((list,i)=>html`<div>
        <b>${profiles[i]}</b>
        ${list.length?list.map(s=>html`<p>${source(s.a)} → ${source(s.b)}
          ${bounds(h,s)?.[1]>=1440?' (+1 j)':''} · ${title(h,s)}${s.enabled?'':' · En pause'}</p>`):html`<p>Aucune plage</p>`}
      </div>`)}
    </div>`)}
  </div>`;
}
function schedule(h) {
  if(!h.light)return html`<div class="pg-empty">${icon('lightbulb-outline')}
    <strong>Aucune lumière déclarée dans cette pièce.</strong>
    ${h.linkable?.length?html`<p>Choisissez « Ajouter une lumière » pour préparer son programme.</p>`:nothing}
  </div>`;
  return html`${selection(h)}${preview(h)}
    <div class="pg-row">
      <h4>Créneaux <small>${h.slots.length}</small></h4>
      <button data-program-add class="pg-add" ?disabled=${locked(h)}
        @click=${e=>edit(h,e,-1)}>${icon('plus')}Ajouter une plage</button>
    </div>
    <div class="pg-slots">
      ${h.slots.length?h.slots.map((s,i)=>slotRow(h,s,i)):html`<div class="pg-empty">
        ${icon('calendar-clock')}<strong>Ce profil n’a pas encore de plage.</strong>
        <p>Choisissez une heure fixe, le lever ou le coucher du soleil.</p>
      </div>`}
    </div>
    ${h.slots.length?html`<p>${h.light.active?'Extinction en fin de plage. Le repère +1 j indique le lendemain.':
      'Les plages sont conservées. Réactivez la programmation avec l’interrupteur de la lumière.'}</p>`:nothing}
    ${h.light.custom?html`<div><button data-program-restore ?disabled=${locked(h)}
      @click=${e=>openEditor(h,e,{kind:'restore'})}>${icon('restore')}Rétablir les horaires d’origine</button></div>`:nothing}`;
}
export function programBody(h) {
  if(h.confirming)return review(h);
  return html`<div class="pg-layout" ?data-editing=${!!h.editor}>
    ${sidebar(h)}
    <div class="pg-main">${h.editor?editor(h):schedule(h)}</div>
  </div>`;
}
export function programFooter(h) {
  const issue=h.saving||h.editor?'':h.issue();
  const status=h.reload?h.message:issue||h.message||(h.editor?'Les modifications restent dans le brouillon.':
    h.changes.length?'Modifications en attente sur '+h.changes.length+' lumière'+(h.changes.length>1?'s':'')+'.':
    'Horaires Home Assistant · tous les écrans');
  const reviewDraft=ev=>{
    const dialog=ev.currentTarget.closest('dialog');
    const confirm=h.confirming;
    h.save();
    if(!confirm)focusAfter(h,dialog,'[data-program-review]');
  };
  return html`<p role="status" class=${h.reload||issue?'hour-error':''}>${status}</p>
    ${h.editor?nothing:html`<div class="pref-buttons">
      <button data-hour-discard ?disabled=${h.saving}
        @click=${()=>h.confirming?h.unconfirm():h.discard()}>
        ${h.confirming?'Retour':h.reload||!h.changes.length?'Recharger':'Annuler'}
      </button>
      <button data-hour-save class="pg-accept"
        ?disabled=${!!issue||h.saving||h.reload||!h.changes.length}
        @click=${reviewDraft}>${h.saving?'Enregistrement…':h.confirming?'Confirmer':'Enregistrer'}</button>
    </div>`}`;
}
