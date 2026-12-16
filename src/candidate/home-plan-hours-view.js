import {html,nothing} from 'lit-html';
import {live} from 'lit-html/directives/live.js';
import {bounded,profiles,minute,localClock,solarStart,hm,summaryValue} from './home-plan-hours.js';
const icon=n=>html`<ha-icon icon=${'mdi:'+n} aria-hidden="true"></ha-icon>`;
const locked=h=>h.saving||h.confirming||h.reload;
function toggle(h,id,label){
  const on=h.values[id]==='on';
  return html`<button type="button" class="hour-switch" data-hour=${id}
    aria-label=${label} role="switch" aria-checked=${on} ?disabled=${locked(h)}
    @click=${()=>h.set(id,on?'off':'on')}><i></i></button>`;
}
function timeInput(h,id,label){
  return html`<label class="hour-field">${label}
    <input type="text" inputmode="numeric" required placeholder="HH:MM" maxlength="5" autocomplete="off"
      data-hour=${id} .value=${live(h.values[id]??'')}
      ?disabled=${locked(h)} @focus=${e=>e.target.select()}
      @input=${e=>{
        const raw=e.target.value;
        h.set(id,/^\d{4}$/.test(raw)?raw.slice(0,2)+':'+raw.slice(2):raw);
      }} />
    </label>`;
}
function offsetInput(h,r){
  const id=r.offset, value=Number(h.values[id]);
  const step=i=>html`<button aria-label=${i===1?'Ajouter une minute':'Retirer une minute'}
    ?disabled=${locked(h)||value+i<0||value+i>90}
    @click=${()=>h.set(id,String(value+i))}>${i===1?'+':'−'}</button>`;
  return html`<div class="hour-step">
    <span>Coucher du soleil<br><small>+ 0 à 90 min</small></span>
    <div>${step(-1)}<input type="number" min="0" max="90" step="1" required
      aria-label="Décalage solaire en minutes" data-hour=${id}
      .value=${live(h.values[id]??'')} ?disabled=${locked(h)}
      @input=${e=>h.set(id,e.target.value)}>${step(1)}</div>
  </div>`;
}
function preview(h){
  const r=h.rule, v=h.values, row=r[h.profile], ranges=[];
  const {now}=localClock(h.card);
  const add=(start,finish)=>{
    if(Number.isFinite(start)&&Number.isFinite(finish)&&start<finish)ranges.push([start,finish]);
  };
  if(r.kind==='day'){
    if(v[r.enabled]==='on')add(minute(v[row.start]),minute(v[r.stop])+(h.extension?.extended?30:0));
  }else{
    const dusk=solarStart(h.card,r,v[r.offset]);
    if(r.kind==='bedroom'){
      if(v[r.enabled]==='on'){
        add(0,minute(v[row.end]));
        if(dusk<minute(v[row.bed]))add(dusk,1440);
      }
    }else{
      if(v[r.morning_enabled]==='on')add(minute(v[row.start]),minute(v[row.end]));
      if(v[r.evening_enabled]==='on')add(dusk,v[r.stop]==='00:00'?1440:minute(v[r.stop]));
    }
  }
  const spans=ranges.map(([a,b])=>hm(a)+' – '+hm(b%1440)).join('  ·  ');
  return html`<div class="hour-preview">
    <div class="pref-line"><b>${spans||'Aucune plage à afficher'}</b><span>${hm(now)}</span></div>
    <div class="hour-band" aria-hidden="true">
      ${ranges.map(([a,b])=>html`<i style=${'left:'+a/14.4+'%;width:'+(b-a)/14.4+'%'}></i>`)}
      ${Number.isFinite(now)?html`<b style=${'left:'+now/14.4+'%'}></b>`:nothing}
    </div>
    <small>Aperçu du profil · heure de la maison${r.kind==='day'?'':' · soleil du jour'}</small>
  </div>`;
}

function daily(h,r,row){
  const m=h.target.marker, e=h.extension;
  const extended=!!e?.extended;
  const op=extended?'cancel':'extend';
  const script=m.schedule.script_entity;
  const available=!locked(h)&&!h.changes.length&&!h.issue()&&(extended||e?.canExtend)&&h.card._state(script)?.state==='off';
  return html`<section class="hour-slot">
    <div class="pref-line"><h3>${icon('calendar-clock')} Programme quotidien</h3>
      ${toggle(h,r.enabled,'Programme quotidien')}</div>
    <div class="hour-row">${timeInput(h,row.start,'Allumage') }${timeInput(h,r.stop,'Fin · tous les jours')}</div>
    <p>Matin avant midi · fin de 18 h à 23 h 29.</p>
    <div class="pref-line hour-line"><b>Mode vacances</b>${toggle(h,r.vacation_mode,'Mode vacances')}</div>
    <p>${h.values[r.vacation_mode]==='on'?'L’heure Vacances remplace tous les matins, week-end compris.':'Les horaires de semaine et de week-end s’appliquent.'}</p>
  </section>
  <section class="hour-slot">
    <div class="pref-line"><h3>${icon('clock-outline')} Ce soir uniquement</h3>
      <button data-hour-extra=${op} ?disabled=${!available}
        @click=${()=>{if(available&&h.active){h.extra=op;h.update();}}}>${extended?'Annuler +30 min':'+30 min'}</button></div>
    <p>${h.card._state(m.status_entity)?.state?.match(/^(unavailable|unknown)$/)?'État indisponible':h.card._state(m.status_entity)?.state||'État inconnu'}</p>
  </section>`;
}

function shared(h,r,row){
  const scene=r.kind==='bedroom';
  const lamp=scene?'Veilleuse':h.card._name(r.accent);
  const focus=!scene&&h.target.marker;
  const solar=solarStart(h.card,r,h.values[r.offset]);
  const morning=html`<section class="hour-slot">
    <div class="pref-line"><h3>${icon('weather-sunset-up')} ${scene?'Matin':'Matin · groupe'}</h3>
      ${scene?nothing:toggle(h,r.morning_enabled,'Allumage du matin')}</div>
    <div class="hour-row">${scene?timeInput(h,row.wake,'Lever'):timeInput(h,row.start,'Allumage')}
      ${timeInput(h,row.end,scene?'Fin de veilleuse':'Extinction')}</div>
    <p>${scene?'Le lever change le statut de sommeil. Seule la scène Nuit est arrêtée en fin de matinée.':'Réglage commun au salon et à la salle à manger.'} Avant 11 h.</p>
  </section>`;
  const evening=html`<section class="hour-slot">
    <div class="pref-line"><h3>${icon('weather-sunset-down')} ${lamp}</h3>
      ${toggle(h,scene?r.enabled:r.evening_enabled,'Allumage du soir')}</div>
    ${offsetInput(h,r)}
    <div class="hour-row"><div class="hour-field">Début aujourd’hui<strong>${hm(solar)}</strong></div>
      ${scene?timeInput(h,row.bed,'Coucher'):timeInput(h,r.stop,'Fin commune')}</div>
    <p>${scene?'Décalage commun aux trois profils. Le coucher dépend du calendrier du lendemain et ne rallume rien.':'Décalage et fin pour tous les jours. Cette lampe seule s’allume le soir. Arrêt du groupe entre 21 h et minuit.'}</p>
  </section>`;
  return focus?html`${evening}<p>Le matin, cette lampe suit le programme commun. Sélectionnez le groupe pour ajuster ses horaires.</p>`:html`${morning}${evening}`;
}

export function hoursBody(h){
  const r=h.rule, room=h.target.room, row=r[h.profile];
  const rooms=[...new Set(h.targets.map(t=>t.room))];
  const options=h.targets.filter(t=>t.room===room);
  if(h.extra){
    return html`<h3>${h.target.name}</h3><p>${h.extra==='cancel'?'Annuler la prolongation de ce soir ? Si l’heure habituelle est passée, la prise peut s’éteindre immédiatement.':'Décaler l’extinction de 30 minutes pour ce soir uniquement ?'}</p>`;
  }
  if(h.confirming)return html`<h3>Confirmer les horaires</h3>
    <p>${room.name} · ${h.target.name}. Ces changements s’appliqueront sur tous les écrans.</p>
    <div class="hour-slot">${h.changes.map(f=>html`<div class="hour-review"><b>${f.label}</b>
      <span>${summaryValue(f,h.original[f.id])} → ${summaryValue(f,h.values[f.id])}</span></div>`)}</div>
    <p>Les nouvelles heures passées ne seront pas rejouées. La mise en pause suspend les allumages automatiques et conserve la sécurité d’extinction.</p>`;
  const guard=locked(h)||h.changes.length>0;
  return html`<div class="pref-pickers">
    <label class="hour-field">Pièce<select aria-label="Pièce programmée" ?disabled=${guard||rooms.length===1}
      @change=${e=>h.select(h.targets.find(t=>t.room.id===e.target.value))}>
      ${rooms.map(t=>html`<option value=${t.id} .selected=${t===room}>${t.name}</option>`)}
    </select></label>
    <label class="hour-field">Programme<select aria-label="Programme" ?disabled=${guard||options.length===1}
      @change=${e=>h.select(options[Number(e.target.value)])}>
      ${options.map((t,i)=>html`<option value=${i} .selected=${t===h.target}>${t.name}</option>`)}
    </select></label>
  </div>
  <nav aria-label="Profil horaire">${Object.entries(profiles).map(([key,title])=>html`<button
    data-hour-profile=${key} aria-pressed=${key===h.profile} @click=${()=>{h.profile=key;h.update();}}>${title}</button>`)}</nav>
  ${preview(h)}
  ${r.kind==='day'?daily(h,r,row):shared(h,r,row)}
  <p>Changer d’onglet ou de profil ne change pas le calendrier de la maison. Les heures sont partagées. Une pause conserve l’arrêt de sécurité.</p>`;
}

async function applyExtra(h){
  const op=h.extra,m=h.target.marker,id=m.schedule.script_entity;
  const eligible=op==='extend'?h.extension?.canExtend:h.extension?.extended;
  if(!h.active||h.saving||!eligible||h.card._state(id)?.state!=='off'||h.issue()){
    h.message='Échéance modifiée ou indisponible. Vérifiez la tuile.';h.extra=null;h.update();return;
  }
  h.saving=true;h.update();
  try{
    if(!await bounded(h.card._send(id,'script.turn_on',{variables:{operation:op}})))throw Error('refused');
    for(let i=0;i<50&&h.active&&h.extension?.extended!==(op==='extend');i++)
      await new Promise(resolve=>setTimeout(resolve,100));
    h.message=h.extension?.extended===(op==='extend')?'Échéance confirmée.':'Retour non confirmé. Vérifiez la prise.';
  }catch{h.message='Modification non confirmée. Vérifiez la tuile.';}
  finally{h.saving=false;h.extra=null;h.update();}
}

export function hoursFooter(h){
  const issue=h.saving?'':h.issue(), review=h.confirming||h.extra;
  return html`<div class="pref-buttons">
    <button data-hour-discard ?disabled=${h.saving}
      @click=${()=>{
        if(review){h.extra=null;h.confirming=false;h.update();}
        else h.select(h.target);
      }}>${review?'Retour':issue||h.reload?'Recharger':'Annuler'}</button>
    <button class="hour-save" data-hour-save ?disabled=${!!issue||h.saving||h.reload||(!h.extra&&!h.changes.length)}
      @click=${()=>h.extra?applyExtra(h):h.save()}>
      ${h.saving?'Enregistrement…':review?'Confirmer':'Appliquer à la maison'}</button>
  </div>
  <p role="status" class=${issue||h.reload?'hour-error':''}>${h.reload?h.message:issue||h.message||
    (h.changes.length?'Appliquez ou annulez avant de changer de programme.':'Horaires Home Assistant · tous les écrans')}</p>`;
}
