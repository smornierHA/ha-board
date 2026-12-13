import {html, nothing} from 'lit-html';
import {repeat} from 'lit-html/directives/repeat.js';
import {climateInfo} from './home-plan-climate.js';
import {mediaPolicy} from './home-plan-media.js';

function contact(card, id) {
  const value = card._state(id)?.state;
  const label = value==='on' ? 'Ouverte' : value==='off' ? 'Fermée' :
    value==='unavailable' ? 'Indisponible' : 'État inconnu';
  const tone = value==='on' ? 'open' : value==='off' ? 'closed' : 'missing';
  return html`<button class=${'extra-contact '+tone} data-opening=${id}
    @click=${()=>card._more(id)}>
    ${card._entityIcon(id)}
    <span><b>${card._name(id)}</b><small>${label}</small></span>
  </button>`;
}

function heating(card, ids, first) {
  const labels = ids.map(id=>{
    const info = climateInfo(card._state(id));
    return info.target===null ? info.label : 'Consigne '+card._degree(info.target)+' · '+info.label;
  });
  // Set a default, not a forced property. Lit leaves a user's toggle alone on state updates.
  return html`<details class="extra-heating" data-room-group="climate" ?open=${first || card._mode==='temperature'}>
    <summary data-room-climate>
      <ha-icon icon="mdi:thermostat" aria-hidden="true"></ha-icon>
      <span><b>Chauffage</b><small>${labels.join(' / ')}</small></span>
      <ha-icon icon="mdi:chevron-down" aria-hidden="true"></ha-icon>
    </summary>
    ${repeat(ids,id=>id,id=>card._thermostat(id,ids.length>1))}
    ${card._config.room_only ? nothing : html`<button class="pill" data-floor-climate
      @click=${e=>card._openFloorClimate(e.currentTarget)}>Chauffage du niveau</button>`}
  </details>`;
}

function readings(card, ids) {
  const preferred = new Set(['humidity','carbon_dioxide','illuminance','pm25','temperature']);
  const candidates = ids.filter(id=>/^(?:sensor|binary_sensor|switch|fan)\./.test(id));
  const rank = id=>preferred.has(card._state(id)?.attributes?.device_class) ? 0 : 1;
  return candidates.sort((a,b)=>rank(a)-rank(b)).slice(0,3);
}

export function compactDevices(card, room, openings) {
  const ids = card._entities(room);
  const climates = card._climates(room).filter(id=>!room.excluded_entities?.includes(id));
  const occupied = new Set([...openings, room.opening_group, room.presence_entity, card._temperature(room)]);
  const remaining = ids.filter(id=>!occupied.has(id) && !/^(?:climate|light|cover)\./.test(id));
  // Match aliases before selecting favorites so that the state and command entity
  // of a single device never appear as two independent controls.
  const preferred = room.favorite_entities?.map(id=>mediaPolicy(id,card._config.media_options).entity || id);
  const shortcuts = preferred
    ? [...new Set(preferred)].filter(id=>remaining.includes(id))
    : remaining.filter(id=>/^(?:fan|vacuum|media_player)\./.test(id)).slice(0,3);
  const players = shortcuts.filter(id=>id.startsWith('media_player.'));
  const devices = shortcuts.filter(id=>!id.startsWith('media_player.'));
  const fallback = !openings.length && !climates.length && !shortcuts.length &&
    !card._lights(room).length && !card._covers(room).length;
  const other = fallback ? readings(card,remaining) : devices;
  const sections = {};
  if (openings.length) sections.openings = html`<section class="extra-openings" aria-label="Ouvertures" data-room-group="openings">
      ${repeat(openings,id=>id,id=>contact(card,id))}
    </section>`;
  if (other.length) sections.favorites = html`<section class="extra-devices" data-room-group="favorites" aria-label=${fallback?'Données de la pièce':'Accès rapides'}>
      ${repeat(other,id=>id,id=>card._equipment(id))}
    </section>`;
  if (players.length) sections.media = html`<section class="extra-media" data-room-group="media" aria-label="Multimédia">
      ${repeat(players,id=>id,id=>card._mediaControl(id))}
    </section>`;
  if (climates.length) sections.climate = heating(card,climates,room.section_order?.[0]==='climate');
  if (fallback && !other.length) sections.favorites = ids.length ? html`<button class="pill" @click=${()=>{
      const list = card.renderRoot.querySelector('.equipment');
      if (!list) return;
      list.open = true;
      list.querySelector('summary')?.focus();
      list.scrollIntoView({block:'nearest'});
    }}>Consulter les équipements</button>` : html`<p>Aucun équipement associé à cette pièce.</p>`;
  return sections;
}
