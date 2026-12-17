import {html, nothing, svg} from 'lit-html';
import {repeat} from 'lit-html/directives/repeat.js';
import {roomStatus} from './home-plan-compact-status.js';
import {compactDevices} from './home-plan-compact-extras.js';
import {ref} from 'lit-html/directives/ref.js';
import {lightProgram,offDeadline,scheduledLight} from './home-plan-compact-schedule.js';
import {timeline,timelineClock,timeRail} from './home-plan-compact-timeline.js';
import {extraPrograms,hasOverride,programEvent} from './home-plan-program-model.js';

export const sectionLabels = Object.freeze({
  lights:'Éclairages', covers:'Volets et écrans', openings:'Ouvertures',
  favorites:'Accès rapides', media:'Multimédia', climate:'Chauffage',
});

export function sectionOrder(preferences = []) {
  const keys = Array.isArray(preferences) ? preferences : [];
  return [...new Set([...keys, ...Object.keys(sectionLabels)])]
    .filter(key=>typeof key==='string' && Object.hasOwn(sectionLabels,key));
}

const glyphs = {
  layers: svg`<path d="M2 7.5 12 2l10 5.5L12 13zM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5"/>`,
  thermo: svg`<path d="M9 13.2V5a3 3 0 0 1 6 0v8.2a5 5 0 1 1-6 0ZM12 9v8"/><circle cx="12" cy="17" r="1" fill="currentColor"/>`,
  bulb: svg`<path d="M8.5 16v-1.6C8.5 12.6 5 12 5 8.5a7 7 0 0 1 14 0c0 3.5-3.5 4.1-3.5 5.9V16ZM9 19h6m-5 3h4"/>`,
  clock: svg`<circle cx="12" cy="12" r="9"/><path d="M12 6.7V12l3.5 2"/>`,
  warn: svg`<path d="M10.2 4.5a2.1 2.1 0 0 1 3.6 0l8 13.5a2 2 0 0 1-1.8 3H4a2 2 0 0 1-1.8-3zM12 10v4m0 3v.1"/>`,
  shadeIcon: svg`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 7h18M3 11h18M12 11v10"/>`,
  door: svg`<path d="M3 21h18M5 21V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17M15 12.5h.2"/>`,
  photoIcon: svg`<path d="M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>`,
  planIcon: svg`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 13h7V3m-1 10v3m5-7h7m-6 6h6"/>`,
  full: svg`<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>`,
  close: svg`<path d="m6 6 12 12M18 6 6 18"/>`,
  pine: svg`<path d="M12 2 6.7 8.5h2.7l-4.8 5.3h3.2L3.5 19H20.5l-4.3-5.2h3.2l-4.8-5.3h2.7ZM12 19v3"/>`,
  desk: svg`<path d="M3 11a9 8 0 0 1 18 0c-1.5 2-4.5 2-6 0a4 4 0 0 1-6 0c-1.5 2-4.5 2-6 0ZM11 13v2c0 3-2 4-4 6h10c-2-2-4-3-4-6v-2"/>`,
  lamp: svg`<path d="M7 3h10l4 11H3l4-11Zm5 11v7m-4 0h8M17 14v4"/>`,
  projector: svg`<rect x="2" y="3" width="20" height="3" rx="1"/><path d="M4 6v11h16V6M12 17v4m-2 0h4"/>`,
  up: svg`<path d="m6 15 6-6 6 6"/>`,
  down: svg`<path d="m6 9 6 6 6-6"/>`,
  stop: svg`<rect x="5" y="5" width="14" height="14" rx="2.5"/>`,
  power: svg`<path d="M12 2v10M6.5 5a9 9 0 1 0 11 0"/>`,
  plus: svg`<path d="M12 5v14M5 12h14"/>`,
  resetIcon: svg`<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>`,
  back: svg`<path d="M20 12H4m7-7-7 7 7 7"/>`,
};

const icon = name => html`<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true">${glyphs[name]}</svg>`;
const usable = state => !!state && !['unknown', 'unavailable'].includes(state.state);
const available = (card,id) => usable(card._state(id)) && !card._busy.has(id);
const primary = (card,room,kind) => card._roomGroupEntity(room,kind);

function lightState(card,room,id,marker,now,forecastOnly) {
  const state = card._state(id);
  const name = marker?.name || card._name(id), schedule = marker?.schedule;
  const timeZone=card.hass?.config?.time_zone;
  // Keep the schedule separate from the device's last response. Null is not
  // "off": it cannot be used to predict a next activation or enable an action.
  const known=!forecastOnly && ['on','off'].includes(state?.state), program=room.light_programs?.[id];
  const lit=known ? state.state==='on' : null;
  const deadline=lit && marker?.off_deadline_entity && card._state(marker.off_deadline_entity);
  const override=programEvent(card,id,lit,now,schedule);
  const event = override!==undefined ? override : schedule ? scheduledLight({
    lit, schedule, status:known ? card._state(marker.status_entity)?.state : undefined,
    getState:key=>card._state(key), timeZone, now,
  }) : marker?.off_deadline_entity ? offDeadline(deadline,timeZone,now)
    : program ? lightProgram(card._state(program)?.state,lit,timeZone,now) : null;
  const custom = marker?.icon || state?.attributes?.icon;
  const symbol = custom === 'mdi:pine-tree' ? icon('pine') :
    custom === 'mdi:desk-lamp' ? icon('desk') : custom === 'mdi:lamp' || !custom ? icon('lamp') :
      card._entityIcon(id,custom);
  const mode=event?.timeline ? card._timelineMode(room,id,override?{...marker,individual:true}:marker) : 'desactive';
  const status = override!==undefined ? (!event?'Programme en pause':'') :
    schedule && !event && known ? 'Programme désactivé' : card._lightMarkers.get(id)?.status;
  return {id,lit,name,event,symbol,schedule,known,mode,status,forecastOnly};
}

function summary(card,room,lights,shutters,openings) {
  if(!lights.length && !shutters.length && !openings.length) return nothing;
  const lit = lights.filter(l=>l.lit).length, unavailable = lights.filter(l=>!l.known).length;
  // Keep the extension target in the header when other lights publish forecasts.
  const events=lights.filter(l=>l.known && l.event && (!l.event.timeline?.forecast || l.event.targetTime));
  const event = events.find(l=>l.event.failed)?.event || events.find(l=>l.schedule && l.lit)?.event ||
    events.find(l=>l.lit)?.event || events[0]?.event;
  const details = kind => {
    const id = primary(card,room,kind) || (kind==='openings' && openings.length===1 && openings[0]);
    if(id) return card._more(id);
    const target = card.renderRoot.querySelector(`[data-room-group="${kind}"]`);
    target?.scrollIntoView({block:'nearest'});
  };
  const contact = openings.length===1 ? card._state(openings[0]) : null;
  const opened = openings.filter(id=>card._state(id)?.state==='on').length;
  const door = contact?.attributes?.device_class === 'door';
  const unavailableCount = ids => ids.filter(id=>!usable(card._state(id))).length;
  const tally = (ids,amount,noun) => {
    const missing = unavailableCount(ids);
    return html`${amount}/${ids.length} ${noun}${missing?html`<span class="missing-count"> · ${missing} indispo.</span>`:nothing}`;
  };
  const openCount = shutters.filter(id=>usable(card._state(id)) && (card._coverValue(id)>0 ||
    (card._coverValue(id)===null && ['opening','open','closing'].includes(card._state(id)?.state)))).length;
  return html`<div class="summary" role="group" aria-label="Synthèse de la pièce">
    ${!lights.length?nothing:html`<button data-room-summary="lights" class="s-stat" @click=${()=>details('lights')}>
      ${icon('bulb')}
      <b>${lit}/${lights.length} allumées${unavailable?html`<span class="fault"> · ${unavailable} indisponible${unavailable>1?'s':''}</span><span class="narrow-fault" aria-hidden="true"> · ${unavailable} indispo.</span>`:nothing}</b>
      ${event?html`<span class=${'inline schedule'+(event.failed?' failed':'')}>${icon(event.failed?'warn':'clock')}${event.title}</span>`:html`<span>Lumières</span>`}
    </button>`}
    ${!shutters.length?nothing:html`<button data-room-summary="covers" class="s-stat" @click=${()=>details('covers')}>
      ${icon('shadeIcon')}<span>${shutters.length===1?'Volet':'Volets'}</span>
      <b>${shutters.length===1 ? usable(card._state(shutters[0]))?card._coverLabel(shutters[0]):'Indisponible' : tally(shutters,openCount,'ouverts')}</b>
    </button>`}
    ${!openings.length?nothing:html`<button data-room-summary="openings" class="s-stat" @click=${()=>details('openings')}>
      ${icon('door')}<span>${door?'Porte':openings.length===1?'Fenêtre':'Ouvertures'}</span>
      <b>${openings.length===1 ? !usable(contact)?'Indisponible':opened?'Ouverte':'Fermée' : tally(openings,opened,'ouvertes')}</b>
    </button>`}
  </div>`;
}

function view(card,room,photo,illustration) {
  const kind = card._roomView;
  const furnished = !!(room.scene_url || room.scene);
  const is3d = furnished && kind==='3d';
  const img = kind==='photos'?photo:illustration;
  const plan = !is3d && (kind==='2d' || !img);
  const gallery = kind==='photos' && room.photos?.length>1;
  const slide = offset => {
    const i = card._photos[room.id] || 0, n = room.photos.length;
    card._photos = {...card._photos,[room.id]:(i+offset+n)%n};
  };
  const content = mode => plan ? html`<div class="plan">${card._roomPlan(room,mode)}</div>` :
    html`<div class="photo"><img alt=${'Photo de '+room.name} src=${img}></div>`;
  const show = e => e.currentTarget.closest('.visual').querySelector('dialog').showModal();
  const selector = html`<div class="view-switch" role="group" aria-label="Vue de la pièce">
    ${furnished?html`<button aria-pressed=${is3d} data-room-view="3d" @click=${()=>card._roomView='3d'}>
      <ha-icon icon="mdi:cube-outline" aria-hidden="true"></ha-icon>3D</button>`:nothing}
    ${illustration?html`<button aria-pressed=${!plan && !is3d && kind!=='photos'} data-room-view="illustration"
      @click=${()=>card._roomView='illustration'}>${icon('photoIcon')}Photo</button>`:nothing}
    <button aria-pressed=${plan} data-room-view="2d" @click=${()=>card._roomView='2d'}>${icon('planIcon')}Plan 2D</button>
    ${photo && (photo!==illustration||room.photos?.length>1)?html`<button
      aria-pressed=${kind==='photos'} data-room-view="photos" @click=${()=>card._roomView='photos'}>Galerie</button>`:nothing}
  </div>`;
  // Only flat images and floor plans are duplicated in a dialog. Keep one live renderer.
  const flat = () => html`<div class="visual">
    ${content()}
    <div class="view-buttons">
      ${furnished?nothing:selector}
      <button class="expand" aria-label="Agrandir le visuel" @click=${show}>${icon('full')}</button>
    </div>
    ${gallery?html`<div class="gallery">
      <button aria-label="Photo précédente" @click=${()=>slide(-1)}>‹</button>
      <span>${(card._photos[room.id]||0)+1} / ${room.photos.length}</span>
      <button aria-label="Photo suivante" @click=${()=>slide(1)}>›</button>
    </div>`:nothing}
    <dialog aria-label=${'Agrandissement de '+room.name} @keydown=${e=>e.stopPropagation()}
      @click=${e=>{if(e.target===e.currentTarget)e.currentTarget.close();}}>
      ${content('expanded')}
      <button class="expand" aria-label="Refermer le visuel" @click=${e=>e.currentTarget.closest('dialog').close()}>${icon('close')}</button>
    </dialog>
  </div>`;
  if (!furnished) return flat();
  // The scene owns its zoom, rotation and hit testing. Keep tabs clear of those controls.
  return html`<div class="scene-column">
    ${selector}
    ${(is3d || plan) && card._roomScene ? html`<home-plan-room-scene
      .scene=${card._roomScene} .signals=${card._sceneSignals(room)}
      .environment=${card._sceneEnvironment(room)} .mode=${is3d?'3d':'2d'}
      .activeKey=${card._activeHotspot}
      @room-equipment-selected=${e=>{card._activeHotspot=e.detail.key;}}>
    </home-plan-room-scene>` : is3d ? html`<div class="scene-loading" role="status">
      ${card._sceneError || 'Préparation de la pièce…'}
      ${card._sceneError?html`<button class="pill" @click=${()=>card._roomView='2d'}>Afficher le plan 2D</button>`:nothing}
    </div>` : flat()}
    ${card._roomScene?html`${card._sceneControl(room,id=>motor(card,id,false))}${card._sceneEquipment(room)}`:nothing}
  </div>`;
}

function scheduleControl(card,light) {
  const {event,schedule}=light;
  if(!light.known || !event || !(event.canExtend || event.extended)) return nothing;
  const operation = event.extended?'cancel':'extend';
  const id = schedule.script_entity;
  return html`<button class="pill" data-schedule-operation=${operation}
    aria-label=${event.extended?'Annuler la prolongation et revenir à '+event.baseTime:'Prolonger de 30 minutes ce soir'}
    ?disabled=${!available(card,id) || card._state(id)?.state!=='off'}
    @click=${()=>card._send(id,'script.turn_on',{variables:{operation}})}>
    ${icon(event.extended?'resetIcon':'plus')}${event.extended?'Annuler':'30 min'}
  </button>`;
}

function timer(card,light) {
  const {id,event,lit}=light;
  if(!event) return nothing;
  // HA can refresh the light before the status sensor. A retry must never
  // reverse a successful command in the interval between these updates.
  const retry = lit && /^Extinction /i.test(event.title) ? 'light.turn_off' :
    !lit && /^Allumage /i.test(event.title) ? 'light.turn_on' : null;
  if(event.failed || event.pending) return html`<div class="failed-alert" role="status">
    <span class="inline">${icon(event.failed?'warn':'clock')}${event.title}</span>
    ${event.failed && retry ? html`<button class="pill" ?disabled=${!available(card,id)}
      @click=${()=>card._send(id,retry)}>${icon('resetIcon')}Réessayer</button>`:nothing}
  </div>`;
  if(event.timeline) return timeline(card,light,scheduleControl(card,light),icon('clock'));
  return html`<div class="timer">
    <div class="legend"><span class="inline">${icon('clock')}${event.title}</span><strong>${event.countdown}</strong></div>
    ${event.countdown && Number.isFinite(event.progress)?html`<div class="track" role="progressbar" aria-label="Temps restant"
      aria-valuenow=${Math.round(event.progress)} aria-valuetext=${event.countdown}>
      <span class="fill" style=${'width:'+event.progress+'%'}></span>
    </div>`:nothing}
  </div>`;
}

function lightTile(card,light) {
  const {id,known,lit,event,name,symbol,status,mode,schedule}=light;
  const short=!!event?.timeline && mode!=='detaille';
  // Recurring schedules keep room for extension/cancel. Dated deadlines can
  // share a row with an ordinary light unless the detailed view is selected.
  const wide=event && (schedule || !short);
  const target=short && event.targetTime ? event.targetTime.replace(' h ',':') : '';
  const verb=/^(Allumage|Début) /i.test(event?.title)?'Dès ':/^(Extinction|Fin) /i.test(event?.title)?'Fin ':'';
  const hint=short?[event.title,event.countdown].filter(Boolean).join(' · '):'';
  const labels = event?.failed && event.targetTime?
    `${lit?'Allumé':'Éteint'} · ${/^Extinction /i.test(event.title)?'arrêt':'allumage'} prévu à ${event.targetTime}` :
    known ? (lit?'Allumé':'Éteint') : light.forecastOnly?'État incertain':'Indisponible';
  const info = html`<button class="device light-info" data-light-info=${id}
     title=${'Détails de '+name+(hint?' · '+hint:'')}
     aria-label=${short?[name,labels,hint].join(' · '):nothing}
     @click=${()=>card._more(id)}>
    <span class=${'well'+(wide?' pine':'')}>${symbol}</span>
    <span class="device-title"><b>${name}</b>
      <span class="state">${known?nothing:icon('warn')}${labels}
        ${target?html`<span class="until">· <span>${verb}</span>${target}${/demain/i.test(event.title)?' (+1 j)':''}</span>`:nothing}
      </span>
      ${status && !event ? html`<span class="state">${status}</span>`:nothing}
    </span>
  </button>`;
  const toggle = known ? html`<button class="switch" role="switch" data-light=${id}
    aria-label=${name} aria-checked=${lit} ?disabled=${card._busy.has(id)}
    @click=${()=>card._send(id,lit?'light.turn_off':'light.turn_on')}></button>`:nothing;
  const style = (!known?'warn':event?.failed?'lit failed':lit?'lit':'')+(short?' brief':'');
  const rail=short && mode!=='desactive'?timeRail(card,light):nothing;
  if(!wide) return html`<article class=${'tile compact device '+style} data-timeline-mode=${mode}>${info}${toggle}${rail}</article>`;
  const action=known && mode!=='detaille'?scheduleControl(card,light):nothing;
  return html`<article class=${'tile scheduled '+style} data-timeline-mode=${mode}>
    <div class="line">${info}<div class="quick">${action}${toggle}</div></div>
    ${!short && (known || event.timeline)?timer(card,light):rail}
  </article>`;
}

function lightControls(card,room,lights) {
  if(!lights.length) return nothing;
  const ids = lights.filter(l=>!l.extra && l.known && available(card,l.id)).map(l=>l.id);
  const group = primary(card,room,'lights');
  const groupOffline=room.light_group && !usable(card._state(room.light_group));
  const watch = lights.some(l=>l.event?.timeline || l.event?.countdown && !l.schedule);
  return html`<section data-room-group="lights" aria-label="Éclairages" ${watch?ref(timelineClock):nothing}>
    <div class="line"><h3>Éclairages</h3>
      ${lights.length>1 ? html`<div class="group" data-group="light">
        ${[['turn_on','Tout allumer','bulb'],['turn_off','Tout éteindre','power']].map(([action,label,symbol])=>html`<button
          class="pill" ?disabled=${!ids.length || card._busy.has(group)}
          @click=${()=>card._groupAction(ids,group,action)}>${icon(symbol)}${label}</button>`)}
      </div>`:nothing}
    </div>
    ${groupOffline?html`<div class="inline group-fault" role="status">${icon('warn')}Groupe indisponible</div>`:nothing}
    <div class="lights" data-density=${lights.length>=5?"dense":"normal"}>${repeat(lights,l=>l.id,l=>lightTile(card,l))}</div>
  </section>`;
}


function positionFeedback(element,position,limit) {
  const output = element.parentElement.querySelector('output');
  element.style.setProperty('--pc',Math.max(0,Math.min(100,position/limit*100))+'%');
  output.value = position+' %';
}

function motor(card,id,single) {
  const state = card._state(id), features = state?.attributes?.supported_features || 0;
  const policy = card._policy(id), screen = policy.kind==='screen', limit = policy.max_position || 100;
  const position = card._coverValue(id);
  const known = usable(state), active = known && !card.editMode && !card._busy.has(id);
  const value = known && position!==null ? Math.min(position,limit) : 0;
  const label = screen ? card._name(id) : single ? 'Volet' : card._name(id);
  const moving = ['opening','closing'].includes(state?.state);
  const feature = action => action==='stop_cover' ? 8 :
    policy.invert_position || (action==='open_cover' && limit<100) ? 4 : action==='open_cover' ? 1 : 2;
  const up = screen?'close_cover':'open_cover', down = screen?'open_cover':'close_cover';
  const actions = [[up,screen?'Rentrer':'Ouvrir','up'],['stop_cover','Arrêter','stop'],[down,screen?'Déployer':'Fermer','down']];
  const atLimit = action => !moving && position!==null &&
    (action==='close_cover' && position===0 || action==='open_cover' && position>=limit);
  return html`<div class=${'motor'+(screen?' projector':'')+(known?'':' offline')} data-entity=${id}>
    <div class="line"><button class="device" title=${'Détails de '+card._name(id)} @click=${()=>card._more(id)}>
      <span class="well">${icon(screen?'projector':'shadeIcon')}</span>
      <span class="device-title"><b>${label}</b>
        <span class="state">${known?card._coverLabel(id):html`${icon('warn')}Indisponible`}${limit<100?' · max. '+limit+' %':''}</span>
      </span>
    </button>
    <div class="stepper">${actions.map(([action,text,glyph])=>html`<button
      class=${glyph+(moving?' running':'')} data-cover-action=${action}
      aria-label=${text+' · '+label} title=${text}
      ?disabled=${!active || !(features&feature(action)) || atLimit(action)}
      @click=${()=>available(card,id) && card._send(id,'cover.'+action)}>${icon(glyph)}</button>`)}
    </div></div>
    <div class="slider"><input type="range" min="0" max=${limit} step="1" .value=${String(value)}
      aria-label=${(screen?'Déploiement de ':'Ouverture de ')+label} style=${'--pc:'+value/limit*100+'%'}
      ?disabled=${!active || position===null || !(features&4)}
      @input=${e=>positionFeedback(e.target,Number(e.target.value),limit)}
      @change=${e=>{
        const target = Number(e.target.value);
        // Keep the measured position on display until Home Assistant reports movement.
        e.target.value = String(value);
        positionFeedback(e.target,value,limit);
        if(available(card,id)) card._send(id,'cover.set_cover_position',{position:target});
      }}>
      <output .value=${known && position!==null?position+' %':'—'}></output>
    </div>
  </div>`;
}

function coverControls(card,room,shutters,screens) {
  if(!shutters.length && !screens.length) return nothing;
  const title = [shutters.length>1?'Volets':shutters.length?'Volet':'',
    screens.length>1?'écrans':screens.length?'écran':''].filter(Boolean).join(' et ');
  const grouped = shutters.length>1;
  const group = grouped ? primary(card,room,'covers') : null;
  const offline = shutters.filter(id=>!usable(card._state(id))).length;
  // Keep the shortcuts in place when a motor drops offline. Recheck each target
  // on click and let _groupAction use the native group only for an exact match.
  const targets = bit => card.editMode || card._busy.has(group) ? [] :
    shutters.filter(id=>available(card,id) && (card._state(id).attributes?.supported_features & bit));
  const commands = [
    ['open_cover',1,'Tout ouvrir','up'],
    ['stop_cover',8,'Tout arrêter','stop'],
    ['close_cover',2,'Tout fermer','down'],
  ];
  return html`<section class="shades" data-room-group="covers" aria-label=${title}>
    <div class="line"><h3>${title.charAt(0).toUpperCase()+title.slice(1)}</h3>
      ${grouped && offline ? html`<span class="shutter-alert inline">${icon('warn')}${offline} indisponible${offline>1?'s':''}</span>`:nothing}
    </div>
    ${grouped ? html`<div class="shutter-group" data-group="cover" role="group" aria-label="Commandes groupées des volets">
      ${commands.map(([action,bit,label,symbol])=>html`<button class=${'pill '+symbol}
        ?disabled=${!targets(bit).length} @click=${()=>card._groupAction(targets(bit),group,action)}>
        ${icon(symbol)}${label}</button>`)}
      ${[25,50,75].map(position=>html`<button data-cover-preset=${position}
        aria-label=${'Ouvrir à '+position+' %'} title=${'Ouvrir à '+position+' %'}
        aria-pressed=${shutters.every(id=>usable(card._state(id)) && card._coverValue(id)===position)}
        ?disabled=${!targets(4).length}
        @click=${()=>card._groupAction(targets(4),group,'set_cover_position',{position})}>${position} %</button>`)}
    </div>`:nothing}
    <div class="motions">${repeat([...shutters,...screens],id=>id,id=>motor(card,id,shutters.length===1))}</div>
  </section>`;
}

function equipment(card,room,lights) {
  const settings = new Set(lights.flatMap(l=>l.schedule?
    [l.schedule.weekday_entity,l.schedule.weekend_entity,l.schedule.off_entity]:[]));
  return html`<details class="equipment">
    <summary>Équipements et réglages</summary>
    ${settings.size ? html`<div class="settings">
      ${Array.from(settings,id=>html`<button @click=${()=>card._more(id)}>
        <span>${card._name(id)}</span><b>${card._state(id)?.state?.slice(0,5)||'—'}</b>
      </button>`)}
    </div>`:nothing}
    ${card._equipmentGroups(room)}
  </details>`;
}

function commands(card,room,lights,shutters,screens,openings) {
  const extras=compactDevices(card,room,openings);
  const sections={
    lights:lightControls(card,room,lights),
    covers:coverControls(card,room,shutters,screens),
    ...extras,
  };
  if (!room.section_order?.length) {
    // Keep the original grouping and spacing for rooms without an override.
    const keys=Object.keys(extras);
    return html`${sections.lights}${sections.covers}
      ${keys.length ? html`<div class="room-extras">${repeat(keys,key=>key,key=>extras[key])}</div>` : nothing}`;
  }
  // DOM order is also keyboard order. Key by room and section so adding a device
  // does not reset a neighboring slider, a pending thermostat change or a disclosure.
  const visible=sectionOrder(room.section_order).filter(key=>sections[key] && sections[key]!==nothing);
  return repeat(visible,key=>room.id+'/'+key,key=>extras[key]
    ? html`<div class="room-extras">${sections[key]}</div>`
    : sections[key]);
}

// A temporarily unavailable HA group may lose its member list. Keep only the
// identities of previously visible, programmed lights, never states or hours.
// Such rows are read-only and never expand the set of controllable entities.
const visiblePrograms=new WeakMap();
function roomLights(card,room,markers) {
  const ids=card._lights(room), group=room.light_group;
  if(group) {
    const source=card._state(group), last=visiblePrograms.get(card);
    if(!usable(source) && ids.length===1 && ids[0]===group &&
       last?.config===card._config && last.room===room.id && last.user===card.hass?.user?.id) {
      const previous=last.ids.filter(id=>!card._lightMarkers.get(id)?.hidden);
      if(previous.length) return {ids:previous,forecastOnly:true};
    }
    if(source?.attributes?.entity_id?.length) {
      const programmed=ids.filter(id=>room.light_programs?.[id] || markers.get(id)?.schedule || hasOverride(card,id));
      visiblePrograms.set(card,{config:card._config,room:room.id,user:card.hass?.user?.id,ids:programmed});
    }
  }
  return {ids,forecastOnly:false};
}

export function compactRoom(card,room,{illustration,photo}) {
  const markers = new Map(card._markers().filter(m=>m.room===room.id && !m.notification_only)
    .map(m=>[m.entity,m]));
  const current = roomLights(card,room,markers);
  const ids = new Set(current.ids);
  const extra=extraPrograms(card,room);
  const ordered = [...new Set([...markers.keys(),...ids,...extra])].filter(id=>ids.has(id)||extra.includes(id));
  const now=new Date();
  const lights = ordered.map(id=>({...lightState(card,room,id,markers.get(id),now,current.forecastOnly),extra:!ids.has(id)}))
    .sort((a,b)=>Number(!!b.event)-Number(!!a.event));
  const shutters = card._windowCovers([room]);
  const screens = card._covers(room).filter(id=>card._policy(id).kind==='screen');
  // A mapped window group takes precedence over appliance doors in the same room.
  const mapped = card._openings(room);
  const openings = mapped.length ? mapped : (room.entities||[]).filter(id=>
    id.startsWith('binary_sensor.') && ['door','window','opening','garage_door'].includes(card._state(id)?.attributes?.device_class) &&
    !room.excluded_entities?.includes(id));
  const temperature = card._temperature(room);
  return html`<ha-card><section class=${'hpf-home hp-compact'+(room._spacious?' hp-spacious':'')} aria-label=${'Explorer '+room.name}
    @keydown=${e=>{if(e.key==='Escape')card._close();}}>
    <div class="frame"><header>
      <div class="title-group">
        <div class="location inline">${card._config.room_only ? icon('layers') : html`<button data-room-back
           aria-label="Revenir au plan" @click=${()=>card._close()}>${icon('back')}</button>`}
          ${card._config.floor||card._config.level_name||card._model.floor}
          ${card._preferencesButton(room)}
        </div>
        <div class="room-title"><h2>${room.name}</h2>${temperature?html`<button class="temp" @click=${()=>card._more(temperature)}>
          ${icon('thermo')}${usable(card._state(temperature))?card._temperatureText(room):'—'}
        </button>`:nothing}</div>
      </div>
      ${summary(card,room,lights,shutters,openings)}
    </header>
    ${roomStatus(card,room)}
    <div class="layout">
      ${view(card,room,photo,illustration)}
      <aside ?data-ordered=${!!room.section_order?.length}>
        ${commands(card,room,lights,shutters,screens,openings)}
      </aside>
    </div>
    ${equipment(card,room,lights)}
    ${card._feedback?html`<div class="compact-feedback" role="status" aria-live="polite">${card._feedback}</div>`:nothing}
    ${card._error?html`<div role="alert">${card._error}</div>`:nothing}
    </div>
  </section></ha-card>`;
}
