import {html, nothing} from 'lit-html';

const levels = [
  ['priority', 'alert-circle-outline', n=>n>1?'alertes':'alerte'],
  ['battery', 'battery-alert-variant-outline', n=>n>1?'piles faibles':'pile faible'],
  ['maintenance', 'wrench-outline', n=>n>1?'entretiens':'entretien'],
  ['ready', 'check-circle-outline', ()=>'à récupérer'],
  ['info', 'information-outline', ()=>'en service'],
];
const glyph = name => html`<ha-icon icon=${'mdi:'+name} aria-hidden="true"></ha-icon>`;

function occupancy(card,room) {
  const id = room.presence_entity;
  if (!id || room.excluded_entities?.includes(id)) return nothing;
  const state = card._state(id)?.state;
  const label = state==='on' ? 'Présence détectée' : state==='off' ? 'Aucune présence' : 'Présence indisponible';
  const style = state==='on' ? 'occupied' : state==='off' ? 'vacant' : 'missing';
  return html`<button data-room-presence=${id} class=${'room-chip '+style}
      title=${card._name(id)} @click=${()=>card._more(id)}>
    ${glyph('motion-sensor')}<span aria-live="polite">${label}</span>
  </button>`;
}

// Show only this room's signals. Opening them never switches the map, the camera or the selected floor.
export function roomStatus(card,room) {
  const notices = card._roomNotices(room);
  const presence = occupancy(card,room);
  if (!notices.length && presence===nothing) return nothing;
  const active = card._compactNotice;
  const selected = active?.room===room.id ? active.level : null;
  const rows = notices.filter(n=>n.level===selected);
  const panel = 'signals-'+card._instance;
  const close = () => {
    card._compactNotice = null;
    card.renderRoot.querySelector('[data-room-notice][aria-expanded=true]')?.focus();
  };
  return html`<div class="room-status">
    <div class="room-signals" role="group" aria-label="Présence et signalements">
      ${presence}
      ${levels.map(([level,icon,label])=>{
        const count = notices.filter(n=>n.level===level).length;
        if(!count) return nothing;
        return html`<button class=${'room-chip '+level} data-room-notice=${level}
          aria-expanded=${selected===level} aria-controls=${panel}
          @click=${()=>{card._compactNotice=selected===level?null:{room:room.id,level};}}>
          ${glyph(icon)}${count} ${label(count)}
        </button>`;
      })}
    </div>
    <div id=${panel} class="signal-panel" ?hidden=${!rows.length}
      @keydown=${e=>{if(e.key==='Escape'){e.stopPropagation();close();}}}>
      <div class="line"><strong>À suivre</strong><button class="pill" @click=${close}>Fermer</button></div>
      ${rows.map(n=>html`<button class="signal-item" data-notice=${n.key} @click=${()=>card._more(n.entity)}>
        <span><b>${n.label}</b><small>${n.details.join(' · ')}</small></span>${glyph('chevron-right')}
      </button>`)}
    </div>
  </div>`;
}
