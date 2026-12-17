/* HA-BOARD Home Plan. Domestic geometry and images belong in private configuration. */
import { LitElement, html, css, unsafeCSS } from 'lit-element';
import { svg, nothing } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import { unsafeSVG } from 'lit-html/directives/unsafe-svg.js';
import preferenceStyles from './home-plan-preference-drawer.css';
import programStyles from './home-plan-program.css';
import {preferenceDrawer} from './home-plan-preference-drawer.js';
import {validateHours,validateExtras} from './home-plan-hours.js';
import {PreferenceStore,PreferenceDraft,displayRoom,modeFor,validatePreferences} from './home-plan-preferences.js';
import productStyles from './home-plan-card.css';
import compactStyles from './home-plan-compact-room.css';
import compactMotors from './home-plan-compact-motors.css';
import compactScene from './home-plan-compact-scene.css';
import compactExtras from './home-plan-compact-extras.css';
import {compactRoom,sectionLabels,sectionOrder} from './home-plan-compact-room.js';
import { buildNotices, conditionMatches, NOTICE_LEVELS, groupEquipmentNotices } from './home-plan-notices.js';
import { climateInfo, climateCommand, climateIncrement, presetLabel, modeLabel } from './home-plan-climate.js';
import {mediaPolicy,mediaPresentation,mediaCommand} from './home-plan-media.js';
import {validateRoomScene} from './home-plan-room-scene.js';
import {exactGroup,roomGroupSummary} from './home-plan-room-groups.js';
import './home-plan-room-editor.js';
import './home-plan-pc-setup.js';

export const VERSION = '0.18.0-rc.8';
const ENTITY = /^[a-z_]+\.[a-z0-9_]+$/;
const BAD = new Set(['unknown', 'unavailable']);
const ALERT_CLASSES = new Set(['smoke','gas','moisture','problem','tamper','battery','safety']);
const OPEN_CLASSES = new Set(['door','window','opening','garage_door']);
const MODES = [['','home','Pièces'],['lights','lightbulb','Lumières'],['temperature','thermometer','Temp.'],['openings','door-open','Ouvertures'],['covers','blinds','Volets']];
const ICON = {home:'mdi:home-outline',house:'mdi:home-outline',lightbulb:'mdi:lightbulb-outline',thermometer:'mdi:thermometer', 'door-open':'mdi:door-open',blinds:'mdi:blinds-horizontal',sofa:'mdi:sofa-outline',waves:'mdi:pool',sun:'mdi:white-balance-sunny',armchair:'mdi:seat-outline',bath:'mdi:bathtub-outline','washing-machine':'mdi:washing-machine','cooking-pot':'mdi:countertop-outline',utensils:'mdi:silverware-fork-knife','briefcase-business':'mdi:desk','bed-double':'mdi:bed-outline','door-closed':'mdi:door-closed',x:'mdi:close','chevron-right':'mdi:chevron-right','chevron-up':'mdi:chevron-up','chevron-down':'mdi:chevron-down',square:'mdi:stop','shield-check':'mdi:shield-check-outline','circle-alert':'mdi:alert-circle-outline',tv:'mdi:television',bot:'mdi:robot-vacuum',refrigerator:'mdi:fridge-outline','panels-top-left':'mdi:window-closed-variant',smoke:'mdi:smoke-detector-variant',plus:'mdi:plus',settings:'mdi:cog-outline'};
const icon = name => html`<ha-icon icon=${ICON[name] || name || 'mdi:circle-small'} aria-hidden="true"></ha-icon>`;
const copy = value => structuredClone(value);
let cardInstance=0;
const LEVEL_FIELDS = ['floor','level_name','model','model_url','rooms','apertures','markers'];
export function planLevels(config) { return [{id:'primary',name:config.level_name||config.floor||'Niveau principal'},...(config.levels||[]).map(l=>({id:l.id,name:l.level_name||l.floor||l.id}))]; }
export function levelConfig(config,id='primary') {
  const result={...config,levels:[],_levelId:id};
  if(id==='primary')return result;
  const level=config.levels?.find(l=>l.id===id);if(!level)throw Error('Niveau introuvable.');
  // Each level owns its geometry and positions; policies and notification rules stay shared.
  for(const key of LEVEL_FIELDS){delete result[key];if(level[key]!==undefined)result[key]=level[key];}
  for(const key of ['rooms','apertures','markers'])result[key]||=[];
  return result;
}
export function validEntity(id) { return typeof id === 'string' && ENTITY.test(id); }
export function known(state) { return !!state && !BAD.has(state.state); }
export function coverPosition(state) {
  const n = state?.attributes?.current_position;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}
export function coverText(state) {
  if (!state) return 'Entité introuvable';
  if (state.state === 'unavailable') return 'Indisponible';
  if (state.state === 'opening') return 'Ouverture…';
  if (state.state === 'closing') return 'Fermeture…';
  const p=coverPosition(state);
  return p===0?'Fermé':p===100?'Ouvert':p!==null?`${p} % ouvert`:state.state==='closed'?'Fermé':state.state==='open'?'Ouvert · position inconnue':'Position inconnue';
}
export function validateConfig(config) {
  if (!config || typeof config !== 'object') throw Error('Configuration du plan requise.');
  const result = copy(config);
  validatePreferences(result,'home');
  for (const key of ['rooms','apertures','markers','cover_options','cover_groups','notification_rules']) {
    if (result[key]!==undefined && !Array.isArray(result[key])) throw Error(`${key} doit être une liste.`);
    result[key] ||= [];
    if (result[key].length>200) throw Error('Trop d’éléments dans le plan.');
    const seen = new Set();
    for(const item of result[key]){
      const identity=key==='cover_options'?item.entity:item.id;
      if(!identity || typeof identity!=='string' || seen.has(identity)) throw Error(`Identifiant ${key} absent ou dupliqué.`);
      seen.add(identity);
      if(key==='notification_rules'){
        if(!validEntity(item.entity)||!['priority','ready','battery','maintenance','info','ignore'].includes(item.level||'maintenance'))throw Error('Règle de signalement invalide.');
        if(item.fallback_for&&(!Array.isArray(item.fallback_for)||item.fallback_for.some(id=>typeof id!=='string')))throw Error('Règles détaillées invalides.');
        if(item.aliases&&(!Array.isArray(item.aliases)||item.aliases.some(e=>!validEntity(e))))throw Error('Alias de signalement invalide.');
        if(item.unless&&(!validEntity(item.unless.entity)||!Array.isArray(item.unless.states)))throw Error('Exception de signalement invalide.');
        if(item.states&&(!Array.isArray(item.states)||item.states.some(v=>typeof v!=='string')))throw Error('États de signalement invalides.');
        if(['below','above'].some(k=>item[k]!==undefined&&!Number.isFinite(item[k])))throw Error('Seuil de signalement invalide.');
      }
      if(key==='cover_groups'&&item.id==='current')throw Error('Identifiant de groupe réservé.');
      if(key==='cover_options'&&item.max_position!==undefined&&(!Number.isFinite(item.max_position)||item.max_position<1||item.max_position>100))throw Error('Limite de course invalide.');
      for(const [field,value] of Object.entries(item)) if(field.endsWith('_entity') && value && !validEntity(value)) throw Error(`Entité invalide : ${field}`);
      if(item.entity&&!validEntity(item.entity))throw Error('Équipement de repère invalide.');
      if(key==='markers' && item.hide_when_unavailable!==undefined && typeof item.hide_when_unavailable!=='boolean')throw Error('Visibilité de repère invalide.');
      if(key==='rooms')validatePreferences(item,'room');
      if(key==='rooms')validateHours(item);
      if(key==='rooms' && item.light_programs!==undefined) {
        const map=item.light_programs;
        if(!map || typeof map!=='object' || Array.isArray(map) ||
          Object.entries(map).some(([light,sensor])=>!validEntity(light) || !light.startsWith('light.') ||
            !validEntity(sensor) || !sensor.startsWith('sensor.')))
          throw Error('light_programs attend des lumières associées à des capteurs de programme.');
      }
      if(key==='markers')validatePreferences(item,'light');
      if(key==='rooms' && item.presence_entity && !item.presence_entity.startsWith('binary_sensor.'))throw Error('Le capteur de présence doit être binaire.');
      if(key==='markers' && item.off_deadline_entity && (!item.entity?.startsWith('light.') ||
        item.schedule || !/^(sensor|input_datetime)\./.test(item.off_deadline_entity))){
        throw Error('Une échéance datée nécessite une lumière sans programme et un capteur ou un assistant de date et heure.');
      }
      if(key==='markers' && item.schedule!=null){
        if(!item.entity?.startsWith('light.') || !item.status_entity?.startsWith('sensor.'))throw Error('Le repère programmé nécessite une lumière et son capteur de suivi.');
        const schedule=item.schedule;
        validateExtras(schedule);
        if(!['weekday_entity','weekend_entity','off_entity','extension_entity'].every(k=>validEntity(schedule[k]) && schedule[k].startsWith('input_datetime.')) ||
          !validEntity(schedule.script_entity) || !schedule.script_entity.startsWith('script.'))throw Error('Les quatre horaires et le script de prolongation sont requis.');
      }
      if(item.excluded_entities&&(!Array.isArray(item.excluded_entities)||item.excluded_entities.some(e=>!validEntity(e))))throw Error('Liste d’exclusions invalide.');
      if(item.climate_entities&&(!Array.isArray(item.climate_entities)||item.climate_entities.some(e=>!validEntity(e)||!e.startsWith('climate.'))))throw Error('Thermostats invalides.');
      for(const [key,domain] of [['light_group','light'],['cover_group','cover'],['opening_group','binary_sensor']])if(item[key]!==undefined&&item[key]!==''&&(!validEntity(item[key])||!item[key].startsWith(domain+'.')))throw Error('Groupe de pièce invalide.');
      if(item.favorite_entities&&(!Array.isArray(item.favorite_entities)||item.favorite_entities.some(e=>!validEntity(e))))throw Error('Liste d’accès rapides invalide.');
      if(item.entities && (!Array.isArray(item.entities)||item.entities.some(e=>!validEntity(e)))) throw Error('Liste d’équipements invalide.');
      if(item.default_view!==undefined&&!['illustration','2d','3d'].includes(item.default_view))throw Error('Vue initiale de pièce invalide.');
      if(item.scene)validateRoomScene(item.scene);
      if(item.scene_url&&(typeof item.scene_url!=='string'||!/^\/local\//.test(item.scene_url)||item.scene_url.includes('..')))throw Error('La scène doit être locale.');
      if(item.scene_entities&&(typeof item.scene_entities!=='object'||Array.isArray(item.scene_entities)||Object.keys(item.scene_entities).length>30||Object.entries(item.scene_entities).some(([k,v])=>!/^[-a-z0-9_]{1,40}$/.test(k)||!validEntity(v))))throw Error('Associations de la scène invalides.');
      if(item.shutter_offset!==undefined&&(!Number.isFinite(item.shutter_offset)||Math.abs(item.shutter_offset)>40))throw Error('Décalage de volet invalide.');
      if(item.point && (!Array.isArray(item.point)||item.point.length!==2||!item.point.every(Number.isFinite))) throw Error('Position de repère invalide.');
    }
  }
  if(result.notification_scope&&!['plan','home'].includes(result.notification_scope))throw Error('Périmètre de signalements invalide.');
  for(const key of ['notification_excluded_entities','notification_opening_entities'])if(result[key]&&(!Array.isArray(result[key])||result[key].some(e=>!validEntity(e))))throw Error('Liste de signalements invalide.');
  if(result.notification_excluded_areas&&(!Array.isArray(result.notification_excluded_areas)||result.notification_excluded_areas.some(e=>typeof e!=='string')))throw Error('Zones exclues invalides.');
  if(result.levels!==undefined){
    if(!Array.isArray(result.levels)||result.levels.length>10)throw Error('Liste des niveaux invalide.');
    const ids=new Set(['primary']);
    result.levels=result.levels.map(level=>{
      if(!level||typeof level.id!=='string'||!level.id||ids.has(level.id)||Object.keys(level).some(k=>!['id',...LEVEL_FIELDS].includes(k)))throw Error('Configuration de niveau invalide ou dupliquée.');
      ids.add(level.id);const checked=validateConfig(level);return Object.fromEntries(['id',...LEVEL_FIELDS].filter(k=>checked[k]!==undefined).map(k=>[k,checked[k]]));
    });
  }
  if(result.start_room!==undefined&&(typeof result.start_room!=='string'||!result.start_room))throw Error('Pièce initiale invalide.');
  if(result.room_only!==undefined&&typeof result.room_only!=='boolean')throw Error('Vue dédiée invalide.');
  if(result.media_options!==undefined){
    if(!Array.isArray(result.media_options)||result.media_options.length>30)throw Error('Options multimédia invalides.');
    for(const p of result.media_options)if(!validEntity(p.entity)||!p.entity.startsWith('media_player.')||['state_entity','command_entity'].some(k=>p[k]&&(!validEntity(p[k])||!p[k].startsWith('media_player.')))||p.aliases&&(!Array.isArray(p.aliases)||p.aliases.some(id=>!validEntity(id)||!id.startsWith('media_player.')))||p.off_service&&p.off_service!=='samsungtv_smart.set_art_mode')throw Error('Commande multimédia invalide.');
  }
  return result;
}
export function sanitizeArtwork(markup) {
  const doc=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup||''}</svg>`,'image/svg+xml');
  if(doc.querySelector('parsererror')) throw Error('Tracé du plan invalide.');
  const tags=new Set(['svg','g','path','rect','line','polyline','polygon','circle','ellipse']);
  const attrs=new Set(['class','d','x','y','x1','x2','y1','y2','width','height','rx','ry','cx','cy','r','points','transform']);
  for(const el of [...doc.documentElement.querySelectorAll('*')]){
    if(!tags.has(el.localName)){el.remove();continue;}
    for(const a of [...el.attributes])if(!attrs.has(a.name))el.removeAttribute(a.name);
  }
  return doc.documentElement.innerHTML;
}
function safeImage(url) { return typeof url==='string' && (/^\/local\//.test(url)||/^data:image\/(jpeg|png|webp);base64,/.test(url)) ? url : ''; }
function validateModel(model) {
  if(!model||!Array.isArray(model.rooms)||model.rooms.length>200)throw Error('Pièces du plan invalides.');
  if(!Array.isArray(model.bounds)||model.bounds.length!==4||!model.bounds.every(Number.isFinite)||model.bounds[2]<=0||model.bounds[3]<=0)throw Error('Dimensions du plan invalides.');
  const seen=new Set();
  for(const r of model.rooms){if(!r.id||seen.has(r.id))throw Error('Identifiant de pièce absent ou dupliqué.');seen.add(r.id);}
  return {...copy(model),artwork:sanitizeArtwork(model.artwork)};
}

export class HomePlanCard extends LitElement {
  static properties={hass:{},editMode:{type:Boolean},_config:{state:true},_model:{state:true},_registry:{state:true},_registryError:{state:true},_selected:{state:true},_quick:{state:true},_view:{state:true},_mode:{state:true},_error:{state:true},_feedback:{state:true},_busy:{state:true},_photoMode:{state:true},_photos:{state:true},_showAlerts:{state:true},_noticeFilter:{state:true},_compactNotice:{state:true},_noticeFloor:{state:true},_noticeRoom:{state:true},_noticeEquipmentKey:{state:true},_floorCovers:{state:true},_floorLights:{state:true},_floorClimate:{state:true},_heatPending:{state:true},_heatBatchChoice:{state:true},_floorGroup:{state:true},_equipmentTab:{state:true},_editSelection:{state:true},_zoom:{state:true},_pan:{state:true},_roomPanel:{state:true},_roomView:{state:true},_roomScene:{state:true},_sceneError:{state:true},_activeHotspot:{state:true},_previewRoom:{state:true}};
  static styles=[unsafeCSS(productStyles),unsafeCSS(compactStyles),unsafeCSS(compactMotors),unsafeCSS(compactScene),unsafeCSS(compactExtras),unsafeCSS(preferenceStyles),unsafeCSS(programStyles),css`
    :host{--ha-card-border-width:0} .hpf-home{max-width:none;border-radius:var(--ha-card-border-radius,24px);box-shadow:none;background:var(--ha-card-background,var(--card-background-color,#fff));--hp-paper:var(--ha-card-background,var(--card-background-color,#fff));--hp-ink:var(--primary-text-color);--hp-secondary:var(--secondary-text-color)}
    ha-icon{--mdc-icon-size:18px;width:18px;height:18px;display:inline-flex;flex-shrink:0}button{cursor:pointer}button:focus-visible{outline:2px solid var(--hp-blue);outline-offset:2px}
    .hpf-home-mark ha-icon{--mdc-icon-size:22px;width:22px;height:22px}.hpf-glance ha-icon{--mdc-icon-size:15px;width:15px;height:15px}.hpf-modebar ha-icon{--mdc-icon-size:19px;width:19px;height:19px}.hpf-cover-actions ha-icon,.hpf-aperture ha-icon{--mdc-icon-size:14px;width:14px;height:14px}
    .hpf-sheet{position:absolute;inset:auto 0 0;border:0;border-top:1px solid var(--hp-line);border-radius:23px 23px 0 0;max-height:95%;overflow-y:auto;margin-top:8px;width:auto}.hpf-sheet-head h3{font-size:19px}.hpf-sheet[hidden]{display:none}
    .hpf-sheet-head{margin-bottom:10px}.hpf-close ha-icon{--mdc-icon-size:20px}.hpf-state{font-size:12px;color:var(--hp-secondary);padding:5px 16px 12px}.hpf-state.is-error{color:var(--error-color,#b3261e)}
    .hpf-cover-caption{flex-wrap:wrap;gap:6px}.hpf-cover-caption span{flex:1;min-width:110px}.hpf-cover-caption output{font-size:12px}.hpf-cover input{min-height:44px;margin:2px 0}.hpf-cover-actions button{min-height:44px}.hpf-room-tile ha-icon{display:block;margin-bottom:8px;--mdc-icon-size:20px}
    .hpf-more{display:flex;width:100%;gap:8px;align-items:center;justify-content:space-between;min-height:44px;text-align:left;border:0;border-bottom:1px solid var(--hp-line);padding:9px 0;background:transparent;font-size:12px}.hpf-more span:last-child{margin-left:auto;text-align:right;color:var(--hp-secondary)}
    .hpf-map .hpf-room-marker{position:absolute;z-index:3;transform:translate(-50%,-50%);display:grid;place-items:center;width:44px;height:44px;border:0;background:transparent;border-radius:10px}.hpf-room-marker ha-icon{background:var(--hp-paper);border-radius:5px;padding:2px;box-sizing:content-box;color:var(--hp-secondary)}.hpf-room-marker.is-alert ha-icon{color:var(--error-color,#b3261e);background:var(--hp-alert-bg)}
    .hpf-room-name .hpf-problem{color:var(--error-color,#b3261e)}.hpf-empty{padding:16px}.hpf-photo-caption ha-icon{width:14px;height:14px;--mdc-icon-size:14px}.hpf-device-grid{grid-template-columns:repeat(auto-fit,minmax(125px,1fr))}.hpf-device ha-icon{width:22px;height:22px;--mdc-icon-size:22px}.hpf-opening strong{white-space:nowrap}.hpf-cover-state{color:var(--hp-blue)}.hpf-footer .hpf-footer-copy{line-height:1.4}.hpf-danger{color:var(--error-color,#b3261e)}
    .hpf-home button[data-preferences]{display:inline-grid;place-items:center;box-sizing:border-box;flex:0 0 38px;width:38px;height:38px;min-height:38px;padding:0;margin-inline-start:4px;border-radius:50%;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 16%,transparent);color:inherit;background:color-mix(in srgb,currentColor 7%,transparent);cursor:pointer}
    .hpf-home button[data-preferences]:focus-visible{outline:2px solid currentColor;outline-offset:2px}
    .hpf-home button[data-preferences] ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  `];
  _preferenceStore=new PreferenceStore(this);
  _preferencesButton(room){
    return this.editMode?nothing:html`<button data-preferences type="button" aria-label="Préférences d’affichage"
      aria-haspopup="dialog" title="Préférences d’affichage" @click=${()=>this._openPreferences(room)}>${icon('mdi:cog-outline')}</button>`;
  }
  async _openPreferences(room){
    if(this._prefs||this.editMode)return;
    const draft=this._prefs=new PreferenceDraft(this,room);
    this.requestUpdate();
    await this.updateComplete;
    if(!this.isConnected||this._prefs!==draft)return;
    const dialog=this.renderRoot.querySelector('dialog.hp-pref');
    if(dialog&&!dialog.open)dialog.showModal();
  }
  _finishPreferences(message){
    this.renderRoot?.querySelector('dialog.hp-pref[open]')?.close();
    this._prefs=null;
    this.requestUpdate();
    if(message&&!this._busy.size){
      clearTimeout(this._feedbackTimer);
      this._feedback=message;
      this._feedbackTimer=setTimeout(()=>{this._feedback='';},4200);
    }
  }
  _timelineMode(room,id,marker){return modeFor(this._config,room,id,marker,this._preferenceStore.data);}
  constructor(){super();this._instance=++cardInstance;this._roomPanel='';this._config={rooms:[],apertures:[],markers:[]};this._view='plan';this._mode='';this._selected=null;this._quick=null;this._showAlerts=false;this._error='';this._feedback='';this._busy=new Set();this._heatPending=new Map();this._heatTimers=new Map();this._photoMode=new Set();this._photos={};this._epoch=0;this._unsubs=[];this._pulseTimers=new Set();this._observed=new Set();this._registry={entities:{},devices:{},areas:{},floors:{}};this._zoom=1;this._pan=[0,0];this._roomView="2d";this._sceneCache=new Map();this._sceneEpoch=0;}
  static getConfigElement(){return document.createElement('home-plan-card-editor');}
  static getStubConfig(){return {name:'Maison',floor:'Rez-de-chaussée',rooms:[],apertures:[],markers:[]};}
  setConfig(config){this._rootConfig=validateConfig(config);if(!planLevels(this._rootConfig).some(l=>l.id===this._level))this._level='primary';this._activateLevel();}
  _switchLevel(id){if(id===this._level)return;this._level=id;this._photos={};this._photoMode=new Set();this._editSelection=null;this._floorGroup='current';this._activateLevel();}
  _activateLevel(){if(this._prefs)this._finishPreferences();this._compactNotice=null;this._cancelScene();this._zoom=1;this._pan=[0,0];this._gesture=null;this._resetHeatPending();this._commandEpoch=(this._commandEpoch||0)+1;clearTimeout(this._feedbackTimer);this._pulseTimers.forEach(clearTimeout);this._pulseTimers.clear();this._busy=new Set();this._feedback='';this._config=levelConfig(this._rootConfig,this._level);this._selected=null;this._previewRoom=null;this._quick=null;this._showAlerts=false;this._floorCovers=false;this._floorLights=false;this._floorClimate=false;this._equipmentTab=false;this._drag=null;this._error='';this._noticeCache=null;this._roomEntityCache=new Map();if(this._config.model||this._loadedSource!==this._config.model_url)this._model=null;this.requestUpdate();this._loadModel();}
  _levelSelector(){return planLevels(this._rootConfig||this._config).length>1?html`<div class="hpf-levels" role="group" aria-label="Niveau affiché">${planLevels(this._rootConfig).map(l=>html`<button data-level=${l.id} aria-pressed=${this._level===l.id} @click=${()=>this._switchLevel(l.id)}>${l.name}</button>`)}</div>`:nothing;}
  getCardSize(){return 10;}
  getGridOptions(){return {columns:12,rows:'auto',min_columns:6};}
  connectedCallback(){super.connectedCallback();this._preferenceStore.connect();this._epoch++;this._loadModel();this._startRegistry();}
  disconnectedCallback(){this._preferenceStore.disconnect();if(this._prefs)this._finishPreferences();this._cancelScene();this._gesture=null;this._resetHeatPending();this._drag=null;this._epoch++;this._modelRequest?.abort();this._modelRequest=null;this._modelLoading=false;this._registryLoading=false;this._unsubs.splice(0).forEach(fn=>fn());clearTimeout(this._feedbackTimer);this._pulseTimers.forEach(clearTimeout);this._pulseTimers.clear();this._busy=new Set();super.disconnectedCallback();}
  willUpdate(){
    this._preferenceStore.sync();
    if(this._prefs&&(this.editMode||!this._isRoomWorkspace()||(this._prefs.hours&&!this._prefs.hours.active)))this._finishPreferences();
  }
  updated(changed){if(changed.has('hass')){this._reconcileHeatPending();this.toggleAttribute('dark',!!this.hass?.themes?.darkMode);if(!this._registryLoaded&&!this._registryLoading)this._startRegistry();}}
  shouldUpdate(changed){if(changed.size===1&&changed.has('hass')){const old=changed.get('hass');if(old&&old.user?.id===this.hass?.user?.id&&old.user?.is_admin===this.hass?.user?.is_admin&&old.config===this.hass?.config&&old.entities===this.hass?.entities&&old.devices===this.hass?.devices&&old.themes===this.hass?.themes&&old.locale===this.hass?.locale&&[...this._observed].every(id=>old.states?.[id]===this.hass?.states?.[id]))return false;}return true;}
  _startRoom(){
    if(!this._config.start_room)return;
    const r=this._rooms().find(r=>r.id===this._config.start_room);
    if(!r)return;
    this._selected=r.id;
    this._roomView=r.default_view||(r.scene_url||r.scene?'3d':r.compact_controls?'illustration':'3d');
    this._loadScene(r);
  }
  async _loadModel(){
    if(!this.isConnected)return;
    if(this._model&&this._config.model_url&&this._loadedSource===this._config.model_url&&!this._config.model){if(!this._selected)this._startRoom();return;}
    this._modelRequest?.abort();const abort=new AbortController();this._modelRequest=abort;const epoch=this._epoch;
    try{
      let model=this._config.model;
      if(!model&&this._config.model_url){const u=new URL(this._config.model_url,location.origin);if(u.origin!==location.origin||!u.pathname.startsWith('/local/'))throw Error('Le plan doit être un fichier local Home Assistant.');const response=await fetch(u,{signal:abort.signal});if(!response.ok)throw Error(`Chargement du plan : HTTP ${response.status}`);const text=await response.text();if(text.length>3_000_000)throw Error('Plan trop volumineux.');model=JSON.parse(text);}
      if(!model)model={bounds:[0,0,100,100],rooms:[],artwork:''};
      const prepared=validateModel(model);if(abort.signal.aborted||epoch!==this._epoch||!this.isConnected)return;this._model=prepared;this._startRoom();this._loadedSource=this._config.model_url;this._error='';this.dispatchEvent(new CustomEvent('plan-model-loaded',{detail:{model:prepared},bubbles:true,composed:true}));
    }catch(e){if(e.name!=='AbortError'&&epoch===this._epoch&&this.isConnected)this._error=e.message;}
  }
  async _startRegistry(){
    if(!this.isConnected||!this.hass?.callWS||this._registryLoading)return;
    this._registryLoading=true;const epoch=this._epoch;
    try{
      if(!this._unsubs.length&&this.hass.connection?.subscribeEvents){for(const type of ['entity_registry_updated','device_registry_updated','area_registry_updated','floor_registry_updated']){const fn=await this.hass.connection.subscribeEvents(()=>{this._registryLoaded=false;this._registryDirty=true;this._startRegistry();},type);if(epoch!==this._epoch||!this.isConnected){fn();return;}this._unsubs.push(fn);}}
      this._registryDirty=false;
      const [entities,devices,areas,floors]=await Promise.all(['entity','device','area','floor'].map(k=>this.hass.callWS({type:`config/${k}_registry/list`})));
      if(epoch!==this._epoch||!this.isConnected)return;
      this._registry={entities:Object.fromEntries(entities.map(e=>[e.entity_id,e])),devices:Object.fromEntries(devices.map(d=>[d.id||d.device_id,d])),areas:Object.fromEntries(areas.map(a=>[a.area_id,a])),floors:Object.fromEntries(floors.map(f=>[f.floor_id,f]))};this._registryLoaded=true;this._registryError='';
    }catch{if(epoch===this._epoch){this._registryLoaded=true;this._registryError='Associations automatiques indisponibles · équipements configurés conservés';}}finally{if(epoch===this._epoch){this._registryLoading=false;if(this._registryDirty)this._startRegistry();}}
  }
  _state(id){if(id)this._observed.add(id);return this.hass?.states?.[id];}
  set editorConfig(value){if(value!==this._editorConfig){this._editorConfig=value;this.setConfig(value);}}
  _entityIcon(id,override){return html`<ha-state-icon .hass=${this.hass} .stateObj=${this._state(id)} .icon=${override||this._registry.entities[id]?.icon||undefined} aria-hidden="true"></ha-state-icon>`;}
  _name(id){
    const name=this._state(id)?.attributes?.friendly_name||id;
    // Some vacuums prepend the full device name to the same entity name.
    if(!id?.startsWith('vacuum.')||typeof name!=='string')return name;
    const words=name.trim().split(/\s+/);
    const half=words.length/2;
    if(half<2||!Number.isInteger(half))return name;
    const device=words.slice(0,half).join(' ');
    return device===words.slice(half).join(' ')?device:name;
  }
  _media(id){return mediaPresentation(id,e=>this._state(e),this._config.media_options);}
  _format(id){if(mediaPolicy(id,this._config.media_options).entity)return this._media(id).label;const rest=this._config.notification_rules.find(r=>r.idle_label&&(r.entity===id||r.aliases?.includes(id))&&r.unless&&conditionMatches(r.unless,e=>this._state(e))===true);if(rest)return rest.idle_label;const s=this._state(id);if(!s)return 'Entité introuvable';if(s.state==='unavailable')return 'Indisponible';if(s.state==='unknown')return 'Inconnu';if(this.hass?.formatEntityState)return this.hass.formatEntityState(s);return s.state+(s.attributes?.unit_of_measurement?' '+s.attributes.unit_of_measurement:'');}
  _rooms(){return this._baseRooms().map(r=>displayRoom(this._config,r,this._preferenceStore.data));}
  _baseRooms(){const overrides=new Map(this._config.rooms.map(r=>[r.id,r]));return (this._model?.rooms||[]).map(r=>({...r,...overrides.get(r.id)}));}
  _apertures(){const overrides=new Map(this._config.apertures.map(a=>[a.id,a]));return (this._model?.apertures||[]).map(a=>({...a,...overrides.get(a.id)}));}
  _markers(){const overrides=new Map(this._config.markers.map(a=>[a.id,a]));const base=(this._model?.markers||[]).map(a=>({...a,...overrides.get(a.id)}));const ids=new Set(base.map(m=>m.id));return [...base,...this._config.markers.filter(m=>!ids.has(m.id))];}
  _lightMarkers = new Map();
  _lightMarkerLabel(id) {
    const marker = this._lightMarkers.get(id);
    return [marker?.name || this._name(id),this._format(id),marker?.status].filter(Boolean).join(', ');
  }
  _prepareLightMarkers() {
    // Keep unavailable lights and their status sources observed so they can reappear.
    this._lightMarkers.clear();
    for (const marker of this._markers()) {
      if (!marker.entity?.startsWith('light.') || !(marker.status_entity || marker.hide_when_unavailable)) continue;
      const light = this._state(marker.entity);
      const status = marker.status_entity ? this._state(marker.status_entity) : null;
      const available = known(light) && (!marker.status_entity || known(status));
      this._lightMarkers.set(marker.entity, {
        name: marker.name || this._name(marker.entity),
        icon: ICON[marker.icon] || marker.icon,
        status: available && status ? this._format(marker.status_entity) : '',
        hidden: !this.editMode && marker.hide_when_unavailable && !available,
      });
    }
  }
  _entities(r){
    if(this._roomEntityCache?.has(r.id))return this._roomEntityCache.get(r.id);
    const explicit=[...(r.entities||[]),...(r.favorite_entities||[]),...(r.climate_entities||[]),r.temperature_entity,r.presence_entity,r.light_entity,r.light_group,r.cover_group,r.opening_group,...Object.values(r.scene_entities||{}),...this._apertures().filter(a=>a.room===r.id).flatMap(a=>[a.cover_entity,a.opening_entity,a.command_entity]),...this._markers().filter(a=>a.room===r.id).map(a=>a.entity)];
    const reg=this._registry.entities,devices=this._registry.devices;
    if(r.auto_area&&r.area_id)for(const e of Object.values(reg)){if(e.disabled_by||e.hidden_by||e.entity_category||r.excluded_entities?.includes(e.entity_id))continue;const area=e.area_id||devices[e.device_id]?.area_id;if(area!==r.area_id)continue;const d=e.entity_id.split('.')[0];if(['light','cover','fan','climate','vacuum','media_player','sensor','binary_sensor','switch','select','number','button','scene','humidifier','water_heater','lock'].includes(d))explicit.push(e.entity_id);}
    const ids=[...new Set(explicit.filter(validEntity).map(id=>mediaPolicy(id,this._config.media_options).entity||id))]
      .filter(id=>!r.excluded_entities?.includes(id) && !this._lightMarkers.get(id)?.hidden);
    ids.forEach(id=>this._observed.add(id));this._roomEntityCache?.set(r.id,ids);return ids;
  }
  _leaves(ids,domain,excluded=[]){const result=new Set(),seen=new Set();const visit=id=>{if(seen.has(id)||excluded.includes(id)||!id.startsWith(domain+'.'))return;seen.add(id);const members=this._state(id)?.attributes?.entity_id;if(Array.isArray(members)&&members.length)members.forEach(visit);else result.add(id);};ids.forEach(visit);return [...result];}
  _lights(r){
    return this._leaves(r.light_group?[r.light_group]:this._entities(r),'light',r.excluded_entities).filter(id=>{
      // Check individual members after expanding the native group, before exactGroup().
      if (this._lightMarkers.get(id)?.hidden) return false;
      if(r.entities?.includes(id)||this._markers().some(m=>m.entity===id&&m.room===r.id))return true;
      const e=this._registry.entities[id],area=e?.area_id||this._registry.devices[e?.device_id]?.area_id;
      return !r.area_id||!area||area===r.area_id;
    });
  }
  _covers(r){return this._leaves(this._entities(r),'cover',r.excluded_entities);}
  _openings(r){
    const contacts=[
      ...this._apertures().filter(a=>a.room===r.id&&a.opening_entity).map(a=>a.opening_entity),
      ...Object.values(r.scene_entities||{}).filter(id=>id.startsWith('binary_sensor.')&&OPEN_CLASSES.has(this._state(id)?.attributes?.device_class)),
    ];
    // During startup a group can be missing its attributes. Do not count it as an extra window.
    const group=r.opening_group;
    if(group&&(!r.compact_controls||!contacts.length||this._state(group)?.attributes?.entity_id?.length))contacts.unshift(group);
    return this._leaves(contacts,'binary_sensor',r.excluded_entities);
  }
  _roomGroupEntity(r,kind){
    const ids=kind==='lights'?this._lights(r):kind==='covers'?this._windowCovers([r]):this._openings(r),domain={lights:'light',covers:'cover',openings:'binary_sensor'}[kind],preferred=r[{lights:'light_group',covers:'cover_group',openings:'opening_group'}[kind]],candidates=[preferred,...this._entities(r).filter(id=>id.startsWith(domain+'.'))].filter(Boolean);
    return candidates.find(id=>exactGroup(id,ids,e=>this._state(e)))||(ids.length===1?ids[0]:null);
  }
  _roomSummary(r){
    return html`<div class="hpf-room-summary" role="group" aria-label="Synthèse de la pièce">${[['lights','Lumières','mdi:lightbulb-outline'],['covers','Volets','mdi:blinds-horizontal'],['openings','Fenêtres','mdi:window-closed-variant']].map(([kind,label,i])=>{const ids=kind==='lights'?this._lights(r):kind==='covers'?this._windowCovers([r]):this._openings(r);if(!ids.length)return nothing;if(kind==='openings'&&ids.some(id=>this._state(id)?.attributes?.device_class==='door'))label='Ouvertures';const entity=this._roomGroupEntity(r,kind),v=roomGroupSummary(kind,ids,e=>this._state(e),id=>this._coverValue(id));return html`<button class=${kind+(v.active?' is-active':'')+(v.unknown?' has-unknown':'')} data-room-summary=${kind} aria-label=${label+' : '+v.text} title=${v.text} @click=${()=>{if(entity)this._more(entity);else{this._roomPanel='commands';this._equipmentTab=false;this.updateComplete.then(()=>this.renderRoot.querySelector('[data-room-group="'+kind+'"]')?.scrollIntoView({behavior:'smooth',block:'nearest'}));}}}>${icon(i)}<span><strong>${label}</strong><small>${v.text}</small></span></button>`;})}</div>`;
  }
  _climates(r){return [...new Set([...(r.climate_entities||[]),...this._entities(r).filter(id=>id.startsWith('climate.'))])];}
  _climateRows(rooms){const seen=new Set();return rooms.flatMap(room=>this._climates(room).filter(id=>{if(seen.has(id))return false;seen.add(id);return true;}).map(id=>({id,room,info:climateInfo(this._state(id))})));}
  _temperature(r){return r.temperature_entity||this._climates(r)[0];}
  _temperatureText(r){const id=this._temperature(r),s=this._state(id);const attribute=r.temperature_attribute||(id?.startsWith('climate.')?'current_temperature':null);if(!attribute||!known(s))return this._format(id);const value=s.attributes?.[attribute];return typeof value==='number'&&Number.isFinite(value)?new Intl.NumberFormat(this.hass?.locale?.language||'fr',{maximumFractionDigits:1}).format(value)+' '+(this.hass?.config?.unit_system?.temperature||'°C'):'Température inconnue';}
  _temperatureMapText(r){if(!this._model?.compact_temperatures)return this._temperatureText(r);const s=this._state(this._temperature(r)),attribute=r.temperature_attribute||(this._temperature(r)?.startsWith('climate.')?'current_temperature':null),raw=attribute?s?.attributes?.[attribute]:s?.state,value=raw===null||raw===''?NaN:Number(raw);return known(s)&&Number.isFinite(value)?new Intl.NumberFormat(this.hass?.locale?.language||'fr',{maximumFractionDigits:1}).format(value)+'°':'—';}
  _degree(value){return typeof value==='number'&&Number.isFinite(value)?new Intl.NumberFormat(this.hass?.locale?.language||'fr',{maximumFractionDigits:1}).format(value)+'°':'—';}
  _resetHeatPending(){this._heatTimers?.forEach(clearTimeout);this._heatTimers=new Map();this._heatPending=new Map();}
  _clearHeatPending(id){clearTimeout(this._heatTimers.get(id));this._heatTimers.delete(id);if(this._heatPending.has(id)){const next=new Map(this._heatPending);next.delete(id);this._heatPending=next;}}
  _reconcileHeatPending(){for(const [id,request] of this._heatPending||[]){const state=this.hass?.states?.[id],value=state?.attributes?.temperature;if(known(state)&&typeof value==='number'&&Math.abs(value-request.target)<.001)this._clearHeatPending(id);}}
  _expireHeatPending(id,request){if(this._heatPending.get(id)!==request)return;this._heatTimers.delete(id);this._heatPending=new Map(this._heatPending).set(id,{...request,status:'unconfirmed'});}
  async _changeClimate(id,direction){
    if(this.editMode||this._busy.has(id))return;const s=this._state(id),previous=this._heatPending.get(id),target=climateIncrement(s,direction,previous?.status==='sent'?previous.target:undefined);if(target===null)return;
    this._clearHeatPending(id);const request={target,status:'sent'},generation=this._commandEpoch;this._heatPending=new Map(this._heatPending).set(id,request);
    const sent=await this._send(id,'climate.set_temperature',{temperature:target});if(generation!==this._commandEpoch||!this.isConnected)return;
    if(!sent){this._clearHeatPending(id);return;}this._reconcileHeatPending();if(this._heatPending.get(id)===request)this._heatTimers.set(id,setTimeout(()=>this._expireHeatPending(id,request),15000));
  }
  async _climateMode(id,action,value){const key=action==='set_preset_mode'?'preset_mode':'hvac_mode';if(!climateCommand(this._state(id),action,{[key]:value})||this.editMode||this._busy.has(id))return;this._clearHeatPending(id);return this._send(id,'climate.'+action,{[key]:value});}
  _openFloorClimate(opener){this._opener=opener;this._selected=null;this._quick=null;this._floorCovers=false;this._floorLights=false;this._showAlerts=false;this._floorClimate=true;this._heatBatchChoice='';this._focusSheet();}
  _heatChoices(rows){
    const available=rows.filter(r=>r.info.available&&!this._busy.has(r.id));if(!available.length)return [];
    const presets=available[0].info.presets.filter(p=>available.every(r=>r.info.presets.includes(p))),modes=available[0].info.modes.filter(m=>available.every(r=>r.info.modes.includes(m)));
    return [...modes.map(value=>({key:'mode:'+value,value,label:modeLabel(value),action:'set_hvac_mode'})),...presets.map(value=>({key:'preset:'+value,value,label:presetLabel(value),action:'set_preset_mode'}))];
  }
  async _climateBatch(rows,choice){
    if(this.editMode||!choice)return;const key=choice.action==='set_preset_mode'?'preset_mode':'hvac_mode',data={[key]:choice.value},ids=[...new Set(rows.map(r=>r.id))],allowed=ids.filter(id=>!this._busy.has(id)&&climateCommand(this._state(id),choice.action,data)),generation=this._commandEpoch;
    if(!allowed.length)return;this._haptic('light');allowed.forEach(id=>this._clearHeatPending(id));const result=await Promise.all(allowed.map(id=>this._send(id,'climate.'+choice.action,data,false)));if(generation!==this._commandEpoch||!this.isConnected)return;
    if(result.some(v=>!v))this._haptic('failure');else if(allowed.length<ids.length)this._haptic('warning');this._feedback=`${result.filter(Boolean).length}/${ids.length} commande${ids.length>1?'s':''} envoyée${ids.length>1?'s':''} · ${choice.label}${allowed.length<ids.length?' · zones indisponibles ignorées':''}${result.some(v=>!v)?' · au moins un échec':''}`;
  }
  _climateMapReading(r){const infos=this._climates(r).map(id=>climateInfo(this._state(id))),active=infos.some(i=>i.status==='heating'),conflict=infos.some(i=>i.status==='conflict'),targets=[...new Set(infos.map(i=>i.target).filter(t=>t!==null))];return html`<small class=${'hpf-temperature-reading '+(conflict?'is-conflict':active?'is-heating':'')}>${active||conflict?icon(conflict?'mdi:alert-circle-outline':'mdi:fire'):nothing}${this._temperatureMapText(r)}</small>${this._mode==='temperature'&&infos.length?html`<small class="hpf-heat-map-target" aria-label=${targets.length===1?'Consigne '+this._degree(targets[0]):'Plusieurs thermostats'}>${targets.length===1?'→ '+this._degree(targets[0]):targets.length>1?'Consignes multiples':'Consigne inconnue'}</small>`:nothing}`;}
  _thermostat(id,showName=true){
    const s=this._state(id),info=climateInfo(s),pending=this._heatPending.get(id),base=pending?.status==='sent'?pending.target:info.target,disabled=this._busy.has(id)||!info.canSet;
    return html`<article class=${'hpf-thermostat '+info.status} data-thermostat=${id}>
      <div class="hpf-thermostat-head"><span>${this._entityIcon(id,'mdi:thermostat')}<strong>${showName?this._name(id):'Thermostat'}</strong></span><button class="hpf-cover-info" aria-label=${'Détails du thermostat '+this._name(id)} @click=${()=>this._more(id)}>${icon('settings')}</button></div>
      <div class=${'hpf-heat-status '+info.status}>${icon(info.status==='conflict'?'mdi:alert-circle-outline':info.status==='heating'?'mdi:fire':info.enabled?'mdi:power':'mdi:power-off')}${info.label}</div>
      <div class="hpf-heat-modes" style=${'--preset-count:'+Math.max(1,info.modes.length)} role="group" aria-label="Activation du chauffage">${info.modes.map(value=>html`<button data-heat-mode=${value} aria-pressed=${s?.state===value} ?disabled=${!info.available||this._busy.has(id)} @click=${()=>this._climateMode(id,'set_hvac_mode',value)}>${modeLabel(value)}</button>`)}</div>
      <div class="hpf-thermostat-dial"><button data-heat-minus aria-label="Baisser la consigne" ?disabled=${disabled||base===null||base<=info.min} @click=${()=>this._changeClimate(id,-1)}>${icon('mdi:minus')}</button><div><span class="hpf-heat-setpoint-label">Consigne ${pending?.status==='sent'?'demandée':''}</span><output data-setpoint>${this._degree(base)}</output></div><button data-heat-plus aria-label="Augmenter la consigne" ?disabled=${disabled||base===null||base>=info.max} @click=${()=>this._changeClimate(id,1)}>${icon('mdi:plus')}</button></div>
      <div class="hpf-heat-measurement">Mesurée par le thermostat <strong>${this._degree(info.current)}</strong><span>Pas de ${this._degree(info.step)}</span></div>
      ${pending?html`<p class="hpf-heat-pending" role="status">${pending.status==='sent'?'En attente du retour de l’équipement':'Demande '+this._degree(pending.target)+' sans retour confirmé'}</p>`:nothing}
      ${info.status==='conflict'?html`<p class="hpf-heat-conflict">Mode Éteint, mais une activité est signalée par l’équipement.</p>`:nothing}
      ${info.presets.length?html`<details class="hpf-heat-profiles"><summary>Profils du thermostat${info.preset?' · '+presetLabel(info.preset):''}</summary><div class="hpf-heat-presets" style=${'--preset-count:'+Math.max(1,Math.min(5,info.presets.length))} role="group" aria-label="Profil du thermostat">${info.presets.map(value=>html`<button data-heat-preset=${value} aria-pressed=${info.preset===value} ?disabled=${!info.available||this._busy.has(id)} @click=${()=>this._climateMode(id,'set_preset_mode',value)}>${presetLabel(value)}</button>`)}</div><p>L’activation dépend du mode Chauffage ou Éteint ci-dessus.</p></details>`:nothing}
      ${!info.canSet&&info.available?html`<p class="hpf-sheet-sub">Réglage de température non disponible · modes de l’équipement conservés.</p>`:nothing}
    </article>`;
  }
  _climateRoomSheet(r,close){return html`<section class="hpf-sheet hpf-climate-sheet" role="region" aria-label=${'Chauffage · '+r.name} @keydown=${e=>{if(e.key==='Escape')this._close();}}><div class="hpf-sheet-head"><div><h3>${r.name}</h3><span class="hpf-sheet-sub">Chauffage</span></div>${close()}</div><button class="hpf-more" data-room-commands @click=${()=>{this._roomPanel='commands';this._equipmentTab=false;}}>${icon('mdi:arrow-left')}Toutes les commandes de la pièce</button>${repeat(this._climates(r),id=>id,id=>this._thermostat(id,this._climates(r).length>1))}<button class="hpf-quick-room" @click=${()=>this._openFloorClimate(this._opener)}>${icon('mdi:thermostat')}Tous les chauffages du niveau${icon('chevron-right')}</button><button class="hpf-more" data-climate-other @click=${()=>this._equipmentTab=true}>Autres équipements de la pièce${icon('chevron-right')}</button></section>`;}
  _climateFloorSheet(rooms,close){const rows=this._climateRows(rooms),choices=this._heatChoices(rows),choice=choices.find(c=>c.key===this._heatBatchChoice),unavailable=rows.filter(r=>!r.info.available).length;return html`<section class="hpf-sheet hpf-climate-sheet" role="region" aria-label="Chauffage du niveau" @keydown=${e=>{if(e.key==='Escape')this._close();}}><div class="hpf-sheet-head"><div><h3>Chauffage</h3><span class="hpf-sheet-sub">${this._config.floor||this._model.floor} · ${rows.length} zones</span></div>${close()}</div><div class="hpf-heat-overview"><span>${rows.filter(r=>r.info.enabled===true).length} activé${rows.filter(r=>r.info.enabled===true).length>1?'s':''}</span><span>${rows.filter(r=>r.info.status==='heating').length} en chauffe</span>${rows.some(r=>r.info.status==='conflict')?html`<span class="hpf-danger">${rows.filter(r=>r.info.status==='conflict').length} à vérifier</span>`:nothing}${unavailable?html`<span>${unavailable} indisponible${unavailable>1?'s':''}</span>`:nothing}</div><div class="hpf-heat-room-list">${rows.map(({id,room,info})=>html`<button data-climate-room=${room.id} class=${'hpf-heat-room '+info.status} @click=${e=>this._select(room,e.currentTarget)}>${icon('mdi:thermostat')}<span><strong>${room.name}</strong><small>${info.label}</small></span><span class="hpf-heat-room-values"><strong>${this._temperatureMapText(room)}</strong><small>→ ${this._degree(info.target)}</small></span>${icon('chevron-right')}</button>`)}</div>${choices.length?html`<details class="hpf-heat-batch"><summary>Réglage pour tout le niveau</summary><label>Choisir une action<select data-climate-batch-choice .value=${this._heatBatchChoice||''} @change=${e=>this._heatBatchChoice=e.target.value}><option value="">Choisir…</option>${['set_hvac_mode','set_preset_mode'].map(action=>html`<optgroup label=${action==='set_hvac_mode'?'Activation':'Profils du thermostat'}>${choices.filter(c=>c.action===action).map(c=>html`<option value=${c.key}>${c.label}</option>`)}</optgroup>`)}</select></label><p>${rows.length-unavailable} zone${rows.length-unavailable>1?'s':''} disponible${rows.length-unavailable>1?'s':''} · les consignes restent propres à chaque pièce.</p><button data-climate-batch-apply ?disabled=${!choice} @click=${()=>this._climateBatch(rows,choice)}>Appliquer ${choice?.label||'le réglage'} au niveau</button></details>`:nothing}</section>`;}
  _notices(rooms=this._rooms()){
    if(this._noticeCache)return this._noticeCache;
    this._noticeCache=buildNotices({states:this.hass?.states,registry:this._registry,rooms:rooms.map(r=>({...r,entity_ids:this._entities(r)})),apertures:this._apertures(),rules:this._config.notification_rules,scope:this._config.notification_scope||'plan',excludedAreas:this._config.notification_excluded_areas,excludedEntities:this._config.notification_excluded_entities,openingEntities:this._config.notification_opening_entities,planFloor:this._config.floor||this._model?.floor,getState:id=>this._state(id)});return this._noticeCache;
  }
  _roomNotices(r,level){return this._notices().filter(n=>n.location.room===r.id&&(!level||n.level===level));}
  _problems(r){return this._roomNotices(r,'priority').filter(n=>n.kind!=='opening').map(n=>n.entity);}
  _markerNotice(m){const device=this._registry.entities[m.entity]?.device_id;return this._notices().find(n=>['priority','battery','maintenance'].includes(n.level)&&(n.entities.includes(m.entity)||device&&n.device_id===device));}
  _markerVisible(m){if(!m.entity||!m.point)return false;if(this.editMode)return true;if(m.noticeGroup)return true;if(m.notification_only)return false;const cls=this._state(m.entity)?.attributes?.device_class;if(['smoke','gas','moisture','carbon_monoxide'].includes(cls))return !!this._markerNotice(m);return !this._mode||this._mode==='openings'&&!m.entity.startsWith('light.')||this._mode==='lights'&&m.entity.startsWith('light.')||this._state(m.entity)?.state==='on';}
  _markerMuted(m){if(this.editMode||!this._mode)return false;const ids=m.noticeGroup?.entities||[m.entity];return !ids.some(id=>this._mode==='lights'?id.startsWith('light.'):this._mode==='covers'?id.startsWith('cover.'):this._mode==='temperature'?this._rooms().some(r=>this._temperature(r)===id):this._mode==='openings'?this._apertures().some(a=>a.opening_entity===id||a.command_entity===id):false);}
  _openNotices(level,opener,room=''){this._noticeEquipmentKey=null;this._opener=opener;this._noticeFilter=level;this._noticeFloor='';this._noticeRoom=room;this._showAlerts=true;this._floorCovers=false;this._floorLights=false;this._floorClimate=false;this._focusSheet();}
  _roomNoticeButtons(r){const list=this._roomNotices(r);return list.length?html`<div class="hpf-room-notices">${NOTICE_LEVELS.map(level=>{const rows=list.filter(n=>n.level===level);return rows.length?html`<button class=${'hpf-notice-chip '+level} @click=${e=>this._openNotices(level,e.currentTarget,r.id)}>${icon(level==='priority'?'circle-alert':level==='ready'?'mdi:check-circle-outline':level==='battery'?'mdi:battery-alert-variant-outline':level==='maintenance'?'mdi:wrench-outline':'mdi:information-outline')}${rows.length} ${{priority:'priorité',ready:'à récupérer',battery:'pile faible',maintenance:'entretien',info:'en service'}[level]}${rows.length>1&&level==='priority'?'s':''}</button>`:nothing;})}</div>`:nothing;}
  _noticeGroups(){return groupEquipmentNotices(this._notices());}
  _groupForMarker(m,groups=this._noticeGroups()){
    const device=this._registry.entities[m.entity]?.device_id;
    return groups.find(g=>g.entities.includes(m.entity)||device&&g.device_id===device);
  }
  _equipmentRepresentative(group){
    if(group.equipment_entity)return group.equipment_entity;
    const entries=Object.values(this._registry.entities).filter(e=>group.device_id&&e.device_id===group.device_id&&!e.disabled_by&&!e.hidden_by);
    const priority=['vacuum','fan','climate','media_player','light','switch','sensor','binary_sensor'];
    return entries.sort((a,b)=>priority.indexOf(a.entity_id.split('.')[0])-priority.indexOf(b.entity_id.split('.')[0])).find(e=>!['battery','problem','tamper','safety'].includes(this._state(e.entity_id)?.attributes?.device_class))?.entity_id||group.entity;
  }
  _equipmentNoticeIcon(group){
    if(group.equipment_icon)return group.equipment_icon;
    const d=this._registry.devices[group.device_id],name=[d?.name_by_user,d?.name,group.label,this._name(group.equipment_entity||group.entity)].join(' ').toLowerCase();
    for(const [pattern,value]of [[/dishwasher|lave.?vaisselle/,'mdi:dishwasher'],[/four|oven/,'mdi:stove'],[/réfrig|refrig|fridge/,'mdi:fridge-outline'],[/sèche|seche|dryer/,'mdi:tumble-dryer'],[/laver|washing/,'mdi:washing-machine'],[/robot|vacuum/,'mdi:robot-vacuum'],[/purificat|dyson/,'mdi:air-purifier']])if(pattern.test(name))return value;
    const id=this._equipmentRepresentative(group),domain=id.split('.')[0];return this._state(id)?.attributes?.icon||({media_player:'mdi:television',fan:'mdi:fan',light:'mdi:lightbulb-outline',climate:'mdi:thermostat',cover:'mdi:blinds-horizontal'}[domain])||'mdi:devices';
  }
  _mapMarkers(rooms){
    const markers=this._markers(),groups=this._noticeGroups(),claimed=new Set(),result=[];
    for(const m of markers){
      if (this._lightMarkers.get(m.entity)?.hidden) continue;
      const group=this._groupForMarker(m,groups);
      if(group&&!this.editMode&&claimed.has(group.key))continue;
      if(group)claimed.add(group.key);
      result.push({...m,noticeGroup:group});
    }
    const perRoom=new Map();
    for(const group of groups){
      if(claimed.has(group.key))continue;
      const r=rooms.find(r=>r.id===group.location.room);if(!r)continue;
      const aperture=this._apertures().find(a=>[a.opening_entity,a.cover_entity,a.command_entity].filter(Boolean).some(id=>group.entities.includes(id)||group.device_id&&this._registry.entities[id]?.device_id===group.device_id));
      if(aperture){const seg=aperture.segment,point=aperture.control||[(seg[0]+seg[2])/2,(seg[1]+seg[3])/2],equipmentEntity=aperture.opening_entity||aperture.cover_entity||aperture.command_entity,dc=this._state(equipmentEntity)?.attributes?.device_class,window=dc==='window'||/fen[eê]tre|baie/i.test(aperture.name||'');result.push({id:'notice-'+group.key,room:r.id,entity:group.entity,name:group.label,point,icon:group.equipment_icon||(window?'mdi:window-closed-variant':dc==='door'?'mdi:door-closed':this._equipmentNoticeIcon(group)),equipmentEntity,notification_only:true,generated:true,anchored:true,noticeGroup:group});continue;}
      const index=perRoom.get(r.id)||0;perRoom.set(r.id,index+1);
      const unit=this._model.bounds[2]/Math.max(Math.min((this.clientWidth||350)-24,560),250),point=group.level==='info'?[(r.label?.[0]||r.x+r.w/2)+index*32*unit,(r.label?.[1]||r.y+r.h/2)+28]:[r.x+r.w/2+(index%2?1:-1)*25*unit,r.y+30+Math.floor(index/2)*48*unit];
      result.push({id:'notice-'+group.key,room:r.id,entity:group.entity,name:group.label,icon:this._equipmentNoticeIcon(group),equipmentEntity:this._equipmentRepresentative(group),point,notification_only:true,generated:true,noticeGroup:group});
    }
    return result;
  }
  _openEquipmentNotices(group,opener){this._openNotices(group.level,opener,group.location.room);this._noticeEquipmentKey=group.key;}
  _noticeRow(n){return html`<button data-notice=${n.key} class=${'hpf-notice-row '+n.level+(n.critical?' is-critical':'')} @click=${()=>this._more(n.entity)}>${icon(n.icon)}<span><strong>${n.label}</strong><span class="hpf-notice-reason">${n.details.join(' · ')}</span><small>${n.location.floor_name} · ${n.location.room_name}</small></span>${icon('chevron-right')}</button>`;}
  _noticeSheet(rooms,close){
    if(this._noticeEquipmentKey){const group=this._noticeGroups().find(g=>g.key===this._noticeEquipmentKey);return html`<section class="hpf-sheet hpf-notice-sheet" role="region" aria-label="Signalements de l’appareil" @keydown=${e=>{if(e.key==='Escape')this._close();}}><div class="hpf-sheet-head"><div><h3>${group?.label||'Équipement'}</h3><span class="hpf-sheet-sub">${group?`${group.notices.length} signalement${group.notices.length>1?'s':''} · ${group.location.room_name}`:'Plus aucun signalement en cours'}</span></div>${close()}</div><div class="hpf-notice-list">${group?.notices.map(n=>this._noticeRow(n))}</div><button class="hpf-quick-room" @click=${e=>this._openNotices('priority',e.currentTarget)}>Tous les signalements${icon('chevron-right')}</button></section>`;}

    const all=this._notices(rooms),floor=this._noticeFloor||'',room=this._noticeRoom||'',level=this._noticeFilter||'priority',scoped=all.filter(n=>(!floor||n.location.floor_id===floor)&&(!room||n.location.room===room)),shown=scoped.filter(n=>n.level===level);
    const floors=new Map(all.map(n=>[n.location.floor_id,n.location.floor_name])),roomOptions=new Map(all.filter(n=>!floor||n.location.floor_id===floor).map(n=>[n.location.room,n.location.room_name]));
    if(floor&&!floors.has(floor))floors.set(floor,this._registry.floors?.[floor]?.name||'Niveau sélectionné');if(room&&!roomOptions.has(room))roomOptions.set(room,rooms.find(r=>r.id===room)?.name||'Pièce sélectionnée');
    return html`<section class="hpf-sheet hpf-notice-sheet" role="region" aria-label="Signalements" @keydown=${e=>{if(e.key==='Escape')this._close();}}><div class="hpf-sheet-head"><h3>À suivre</h3>${close()}</div><div class="hpf-notice-tabs" role="group" aria-label="Niveau de signalement">${NOTICE_LEVELS.map(l=>html`<button data-notice-level=${l} aria-pressed=${level===l} @click=${()=>this._noticeFilter=l}>${{priority:'Priorités',ready:'À récupérer',battery:'Piles',maintenance:'Entretien',info:'Infos'}[l]}<span>${scoped.filter(n=>n.level===l).length}</span></button>`)}</div><div class="hpf-notice-filters"><label>Niveau<select aria-label="Niveau de la maison" .value=${floor} @change=${e=>{this._noticeFloor=e.target.value;this._noticeRoom='';}}><option value="">Tous les niveaux</option>${[...floors].map(([id,name])=>html`<option value=${id}>${name}</option>`)}</select></label><label>Pièce<select aria-label="Pièce des signalements" .value=${room} @change=${e=>this._noticeRoom=e.target.value}><option value="">Toutes les pièces</option>${[...roomOptions].map(([id,name])=>html`<option value=${id}>${name}</option>`)}</select></label></div><div class="hpf-notice-list">${shown.map(n=>this._noticeRow(n))}${!shown.length?html`<p class="hpf-empty">Aucun signalement en cours dans cette catégorie.</p>`:nothing}</div></section>`;
  }

  _matches(r){return !this._mode||this._mode==='lights'&&this._lights(r).length||this._mode==='covers'&&this._covers(r).length||this._mode==='temperature'&&this._temperature(r)||this._mode==='openings'&&this._apertures().some(a=>a.room===r.id&&(a.opening_entity||a.command_entity));}
  _status(r){const p=this._problems(r),o=this._openings(r).filter(id=>this._state(id)?.state==='on'),temp=this._temperature(r);if(p.length)return `${p.length} alerte${p.length>1?'s':''}`;if(o.length)return `${o.length} ouverture${o.length>1?'s':''}`;if(temp)return this._temperatureText(r);const c=this._covers(r);return c.length===1?this._coverLabel(c[0]):c.length?`${c.length} volets`:this._entities(r).length?'Équipements de la pièce':'Aucun équipement associé';}
  _photo(r){return safeImage(r.illustration&&!this._photoMode.has(r.id)?r.illustration:r.photos?.[this._photos[r.id]||0]);}
  _more(id){this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));}
  _select(r,opener){if(this.editMode||performance.now()<(this._suppressMapClick||0))return;this._roomPanel='';this._activeHotspot=null;const hasScene=!!(r.scene_url||r.scene),hasImage=!!(safeImage(r.illustration)||safeImage(r.photos?.[0])),preferred=r.default_view;this._roomView=preferred==='2d'?'2d':preferred==='illustration'?(hasImage?'illustration':'2d'):preferred==='3d'?(hasScene?'3d':'2d'):hasScene?'3d':hasImage?'illustration':'2d';this._loadScene(r);this._opener=opener;this._selected=r.id;this._quick=null;this._floorCovers=false;this._floorLights=false;this._floorClimate=false;this._equipmentTab=false;this._showAlerts=false;this._focusSheet();}
  _aperture(a,opener){if(this.editMode||performance.now()<(this._suppressMapClick||0))return;this._opener=opener;this._selected=a.room;this._quick=a.id;this._floorCovers=false;this._floorLights=false;this._floorClimate=false;this._showAlerts=false;this._focusSheet();}
  async _focusSheet(){await this.updateComplete;this.renderRoot.querySelector('.hpf-sheet [data-close]')?.focus({preventScroll:true});if(this._isRoomWorkspace())this.renderRoot.querySelector('[data-room-back]')?.focus({preventScroll:true});else this.renderRoot.querySelector('.hpf-sheet')?.scrollIntoView({behavior:'auto',block:'nearest'});}
  _close(){this._compactNotice=null;this._roomPanel='commands';if(this._config.room_only){this._quick=null;this._showAlerts=false;this._floorCovers=false;this._floorLights=false;this._floorClimate=false;this._equipmentTab=false;this._activeHotspot=null;return;}this._cancelScene();this._selected=null;this._previewRoom=null;this._quick=null;this._showAlerts=false;this._floorCovers=false;this._floorLights=false;this._floorClimate=false;this.updateComplete.then(()=>this._opener?.isConnected&&this._opener.focus({preventScroll:true}));}
  _policy(entity){return (this._config.cover_options||[]).find(p=>p.entity===entity)||{};}
  _coverValue(entity){const p=coverPosition(this._state(entity));return p===null?null:this._policy(entity).invert_position?100-p:p;}
  _coverLabel(entity){const s=this._state(entity),p=this._coverValue(entity);if(this._policy(entity).kind!=='screen'){if(!this._policy(entity).invert_position||!known(s)||p===null)return coverText(s);return p===0?'Fermé':p===100?'Ouvert':`${p} % ouvert`;}if(!known(s)||p===null)return !s?'Entité introuvable':s.state==='unavailable'?'Indisponible':'Déploiement inconnu';return p===0?'Rentré':`${p} % déployé`;}
  _shutters(ids){return [...new Set(ids)].filter(id=>this._policy(id).kind!=='screen'&&!['awning','garage','gate','door'].includes(this._state(id)?.attributes?.device_class));}
  _windowCovers(rooms){
    return this._shutters(rooms.flatMap(r=>{
      if(!r.cover_group)return this._covers(r);
      const group=this._state(r.cover_group);
      // A disconnected group may lose its member list. Never expand to the whole area.
      if(r.compact_controls&&!known(group)&&!group?.attributes?.entity_id?.length){
        const assigned=[...this._apertures().filter(a=>a.room===r.id).map(a=>a.cover_entity),
          ...(r.entities||[]),...Object.values(r.scene_entities||{})]
          .filter(id=>id?.startsWith('cover.')&&id!==r.cover_group);
        if(assigned.length)return this._leaves(assigned,'cover',r.excluded_entities);
      }
      return this._leaves([r.cover_group],'cover',r.excluded_entities);
    }));
  }
  _coverGroups(rooms){
    const groups=[{id:'current',name:this._config.floor||this._model.floor||'Ce niveau',ids:this._windowCovers(rooms)}],currentFloors=new Set(rooms.map(r=>this._registry.areas[r.area_id]?.floor_id).filter(Boolean));
    const add=g=>{if(g.ids.length&&!groups.some(x=>x.ids.length===g.ids.length&&x.ids.every(id=>g.ids.includes(id))))groups.push(g);};
    for(const g of this._config.cover_groups||[])add({...g,ids:this._shutters(this._leaves(g.entities||[],'cover'))});
    for(const f of Object.values(this._registry.floors).sort((a,b)=>(a.level??0)-(b.level??0))){if(currentFloors.has(f.floor_id))continue;const areas=Object.values(this._registry.areas).filter(a=>a.floor_id===f.floor_id),ids=this._shutters([...new Set(areas.flatMap(a=>this._covers({id:'area-'+a.area_id,area_id:a.area_id,auto_area:true,entities:[],excluded_entities:[]})))]);add({id:'floor-'+f.floor_id,name:f.name,ids});}
    return groups;
  }


  _lightGroups(rooms){
    const currentFloors=new Set(rooms.map(r=>this._registry.areas[r.area_id]?.floor_id).filter(Boolean));
    const groups=[{id:'current',name:this._config.floor||this._model.floor||'Ce niveau',ids:[...new Set(rooms.flatMap(r=>this._lights(r)))]}];
    for(const f of Object.values(this._registry.floors).sort((a,b)=>(a.level??0)-(b.level??0))){
      if(currentFloors.has(f.floor_id))continue;
      const areas=Object.values(this._registry.areas).filter(a=>a.floor_id===f.floor_id),ids=[...new Set(areas.flatMap(a=>this._lights({id:'area-'+a.area_id,area_id:a.area_id,auto_area:true,entities:[],excluded_entities:[]})))];
      if(ids.length)groups.push({id:'floor-'+f.floor_id,name:f.name,ids});
    }
    return groups;
  }
  _haptic(type){if(this.editMode||!this.isConnected)return;const event=new Event('haptic',{bubbles:true,composed:true});event.detail=type;this.dispatchEvent(event);}

  async _batch(ids,action,data={}){
    const feature={open_cover:1,close_cover:2,stop_cover:8,set_cover_position:4,turn_on:0,turn_off:0}[action],unique=[...new Set(ids)],available=unique.filter(id=>{const s=this._state(id);return s&&s.state!=='unavailable'&&(!id.startsWith('light.')||known(s))&&!this._busy.has(id)&&(!feature||s.attributes.supported_features&feature);}),epoch=this._epoch,generation=this._commandEpoch;
    if(available.length)this._haptic('light');
    const result=await Promise.all(available.map(id=>this._send(id,id.split('.')[0]+'.'+action,data,false)));
    if(epoch!==this._epoch||generation!==this._commandEpoch||!this.isConnected)return;
    if(result.some(v=>!v))this._haptic('failure');else if(available.length<unique.length)this._haptic('warning');
    this._feedback=`${result.filter(Boolean).length}/${unique.length} commande${unique.length>1?'s':''} envoyée${unique.length>1?'s':''}${unique.length>available.length?' · équipements indisponibles ou non compatibles ignorés':''}${result.some(v=>!v)?' · au moins un échec':''}`;
  }
  async _send(entity,service,data={},haptic=true){
    let [domain,action]=service.split('.');const state=this._state(domain==='media_player'?mediaPolicy(entity,this._config.media_options).state_entity||entity:entity);if(!validEntity(entity)||!state||state.state==='unavailable')return false;
    if(domain==='script'){
      if(!['extend','cancel'].includes(data.variables?.operation) ||
         !this._config.markers.some(m=>m.schedule?.script_entity===entity && this._state(m.entity) && !this._lightMarkers.get(m.entity)?.hidden))return false;
      data={variables:{operation:data.variables.operation}};
    }
    const allowed={script:['turn_on'],light:['turn_on','turn_off'],cover:['open_cover','close_cover','stop_cover','set_cover_position'],switch:['turn_on','turn_off'],media_player:['turn_on','turn_off'],climate:['set_temperature','set_preset_mode','set_hvac_mode']};if(!allowed[domain]?.includes(action)||entity.split('.')[0]!==domain)throw Error('Commande non autorisée.');
    let media;if(domain==='media_player'){media=mediaCommand(entity,action,e=>this._state(e),this._config.media_options);if(!media)return false;entity=media.entity;}
    if(domain==='light'&&data.brightness_pct!==undefined){if(!Number.isFinite(data.brightness_pct))return false;data={brightness_pct:Math.max(1,Math.min(100,Math.round(data.brightness_pct)))};}
    if(domain==='climate'){const checked=climateCommand(state,action,data);if(!checked)return false;data=checked;}
    if(domain==='cover'){const policy=this._policy(entity),limit=policy.max_position||100;if(action==='open_cover'&&(limit<100||policy.invert_position)){action='set_cover_position';data={position:limit};}if(action==='close_cover'&&policy.invert_position){action='set_cover_position';data={position:0};}if(action==='set_cover_position'){const p=Number(data.position);if(!Number.isFinite(p))return false;const logical=Math.max(0,Math.min(limit,p));data={...data,position:policy.invert_position?100-logical:logical};}const bit={open_cover:1,close_cover:2,stop_cover:8,set_cover_position:4}[action];if(!(state.attributes.supported_features&bit))return false;}
    if(this._busy.has(entity)||this.editMode)return false;if(haptic)this._haptic('light');const epoch=this._epoch,generation=this._commandEpoch;this._busy=new Set([...this._busy,entity]);this._feedback='Envoi de la commande…';clearTimeout(this._feedbackTimer);
    try{await this.hass.callService(media?.domain||domain,media?.action||action,media?.data||data,media?.nativeTarget===false?undefined:{entity_id:entity});if(epoch===this._epoch&&generation===this._commandEpoch&&this.isConnected)this._feedback=domain==='switch'?'Impulsion envoyée · état physique non suivi':'Commande envoyée · état affiché selon le retour de l’équipement';return true;}
    catch(e){if(epoch===this._epoch&&generation===this._commandEpoch&&this.isConnected){if(haptic)this._haptic('failure');this._feedback='Échec de la commande : '+(e.message||String(e));}return false;}
    finally{if(epoch===this._epoch&&generation===this._commandEpoch&&this.isConnected){if(domain==='switch'){const timer=setTimeout(()=>{this._pulseTimers.delete(timer);if(epoch===this._epoch&&generation===this._commandEpoch&&this.isConnected)this._busy=new Set([...this._busy].filter(id=>id!==entity));},2000);this._pulseTimers.add(timer);}else this._busy=new Set([...this._busy].filter(id=>id!==entity));this._feedbackTimer=setTimeout(()=>{this._feedback='';},7000);}}
  }
  _cover(entity,name){
    const s=this._state(entity),p=this._coverValue(entity),f=s?.attributes?.supported_features||0,policy=this._policy(entity),screen=policy.kind==='screen',max=policy.max_position||100,disabled=!s||s.state==='unavailable'||this._busy.has(entity);
    return html`<div class="hpf-cover" data-entity=${entity}><div class="hpf-cover-caption">${this._entityIcon(entity,screen?'mdi:projector-screen-outline':undefined)}<span>${name||this._name(entity)}</span><output>${this._coverLabel(entity)}</output><button class="hpf-cover-info" aria-label=${'Détails de '+this._name(entity)} @click=${()=>this._more(entity)}>${icon('settings')}</button></div><div class="hpf-position-control"><span class=${'hpf-cover-preview '+(screen?'is-screen':'')} style=${`--closed:${p===null?50:100-p}%`} aria-hidden="true"></span><div><input aria-label=${(screen?'Déploiement de ':'Fermeture de ')+(name||this._name(entity))} type="range" min="0" max=${screen?max:100} aria-valuetext=${this._coverLabel(entity)} .value=${String(p===null?50:screen?p:100-p)} ?disabled=${disabled||p===null||!(f&4)} @change=${e=>this._send(entity,'cover.set_cover_position',{position:screen?Number(e.target.value):100-Number(e.target.value)})}><div class="hpf-range-labels"><span>${screen?'Rentré':'Ouvert'}</span><span>${screen?`Course limitée à ${max} %`:'Fermé'}</span></div></div></div><div class="hpf-cover-actions"><button ?disabled=${disabled||!(f&(max<100||policy.invert_position?4:1))} @click=${()=>this._send(entity,'cover.open_cover')}>${icon(screen?'chevron-down':'chevron-up')}${screen?'Déployer':'Ouvrir'}</button><button ?disabled=${disabled||!(f&8)} @click=${()=>this._send(entity,'cover.stop_cover')}>${icon('square')}Arrêter</button><button ?disabled=${disabled||!(f&(policy.invert_position?4:2))} @click=${()=>this._send(entity,'cover.close_cover')}>${icon(screen?'chevron-up':'chevron-down')}${screen?'Rentrer':'Fermer'}</button></div>${this._coverPresets([entity])}</div>`;
  }
  async _groupAction(ids,entity,action,data={}){
    if(entity&&this._busy.has(entity))return;
    const feature={open_cover:1,close_cover:2,stop_cover:8,set_cover_position:4}[action],native=entity&&known(this._state(entity))&&exactGroup(entity,ids,e=>this._state(e))&&ids.every(id=>!this._policy(id).invert_position&&!this._policy(id).max_position&&!this._busy.has(id))&&(!feature||this._state(entity).attributes.supported_features&feature);
    if(native){const sent=await this._send(entity,entity.split('.')[0]+'.'+action,data);if(sent)this._feedback='Commande envoyée au groupe · état à confirmer';return;}
    return this._batch(ids,action,data);
  }
  _coverPresets(ids,entity=null){
    if(!ids.length)return nothing;const screen=ids.length===1&&this._policy(ids[0]).kind==='screen',max=screen?(this._policy(ids[0]).max_position||100):100,enabled=ids.some(id=>known(this._state(id))&&(this._state(id).attributes.supported_features&4)&&!this._busy.has(id))&&(!entity||!this._busy.has(entity));
    return html`<div class="hpf-cover-presets" role="group" aria-label=${screen?'Déploiement rapide':'Ouverture rapide'}><span>${screen?'Déployer à':'Ouvrir à'}</span>${[25,50,75].filter(p=>p<=max).map(p=>html`<button data-cover-preset=${p} aria-label=${(screen?'Déployer à ':'Ouvrir à ')+p+' %'} aria-pressed=${ids.every(id=>this._coverValue(id)!==null&&Math.abs(this._coverValue(id)-p)<1)} ?disabled=${!enabled} @click=${()=>this._groupAction(ids,entity,'set_cover_position',{position:p})}>${p} %</button>`)}</div>`;
  }
  _groupControls(ids,label,domain='cover',entity=null){
    if(ids.length<2&&!entity)return nothing;if(!ids.length)return nothing;
    const actions=domain==='light'?[['turn_on','Tout allumer','lightbulb'],['turn_off','Tout éteindre','lightbulb']]:[['open_cover','Tout ouvrir','chevron-up'],['stop_cover','Tout arrêter','square'],['close_cover','Tout fermer','chevron-down']];
    return html`<div class="hpf-group" data-group=${domain} data-room-group=${domain==='light'?'lights':'covers'}><div class="hpf-group-caption"><strong>${label}</strong><span>${ids.length} ${domain==='light'?'lumières':'volets'}</span>${entity?html`<button class="hpf-group-info" data-group-info=${domain} aria-label=${'Détails du groupe '+label} @click=${()=>this._more(entity)}>${icon('settings')}</button>`:nothing}</div><div class=${'hpf-group-actions '+(domain==='light'?'two':'')}>${actions.map(([action,label,i])=>html`<button ?disabled=${entity&&this._busy.has(entity)||ids.every(id=>{const s=this._state(id);return !known(s)||this._busy.has(id);})} @click=${()=>this._groupAction(ids,entity,action)}>${icon(i)}${label}</button>`)}</div>${domain==='cover'?this._coverPresets(ids,entity):nothing}</div>`;
  }
  _opening(entity,name){const s=this._state(entity);return html`<div class=${'hpf-opening '+(s?.state==='on'?'is-open':'')}>${this._entityIcon(entity)}<span>${name||this._name(entity)}</span><strong>${known(s)?s.state==='on'?'Ouverte':'Fermée':s?.state==='unavailable'?'Indisponible':'État inconnu'}</strong></div>`;}
  _light(id) {
    const state = this._state(id);
    const marker = this._lightMarkers.get(id);
    const name = marker?.name || this._name(id);
    return html`<div class="hpf-light-control">
      <button class=${'hpf-device '+(state?.state==='on'?'is-lit':'')} data-light=${id}
        ?disabled=${!known(state)||this._busy.has(id)} aria-pressed=${state?.state==='on'}
        @click=${()=>this._send(id,state.state==='on'?'light.turn_off':'light.turn_on')}>
        ${this._entityIcon(id,marker?.icon)}
        <span><strong>${name}</strong><small>${this._format(id)}</small>
          ${marker?.status ? html`<small class="hpf-light-status">${marker.status}</small>` : nothing}
        </span>
      </button>
      <button class="hpf-light-info hpf-cover-info" data-light-info=${id}
        aria-label=${'Détails de '+name} @click=${()=>this._more(id)}>${icon('settings')}</button>
    </div>`;
  }
  _mediaControl(id){const v=this._media(id),action=v.active?'turn_off':'turn_on',command=mediaCommand(id,action,e=>this._state(e),this._config.media_options);return html`<div class="hpf-media-control" data-media=${id}>${this._entityIcon(id)}<span><strong>${this._name(id)}</strong><small>${v.label}</small></span><button data-media-power=${id} ?disabled=${!command||this._busy.has(command.entity)} @click=${()=>this._send(id,'media_player.'+action)} aria-label=${(v.active?v.policy.off_service?'Passer en mode Art : ':'Éteindre : ':'Allumer : ')+this._name(id)}>${icon('mdi:power')}${v.active?v.policy.off_service?'Mode Art':'Éteindre':'Allumer'}</button><button class="hpf-cover-info" aria-label=${'Détails de '+this._name(id)} @click=${()=>this._more(v.policy.command_entity||id)}>${icon('settings')}</button></div>`;}
  _equipment(id) {
    if (id.startsWith('media_player.')) return this._mediaControl(id);
    const marker = this._lightMarkers.get(id);
    if (marker?.hidden) return nothing;
    return html`<button class="hpf-more" data-equipment=${id} @click=${()=>this._more(id)}>
      ${this._entityIcon(id,marker?.icon)}<span>${marker?.name || this._name(id)}</span>
      <span>${this._format(id)}${marker?.status ? html`<br>${marker.status}` : nothing}</span>
    </button>`;
  }
  _equipmentGroups(r){
    const groups=new Map();
    for(const id of this._entities(r)){
      const e=this._registry.entities[id],d=this._registry.devices[e?.device_id],key=d?.id||d?.device_id||((id.startsWith('light.')||id.startsWith('scene.'))?id.split('.')[0]:id),name=d?.name_by_user||d?.name||(key==='light'?'Éclairages':key==='scene'?'Scènes':this._name(id));
      if(!groups.has(key))groups.set(key,{key,name,ids:[]});groups.get(key).ids.push(id);
    }
    return html`<div class="hpf-equipment-groups">${[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name)).map(g=>html`<details class="hpf-equipment-group"><summary>${this._entityIcon(g.ids[0])}<span><strong>${g.name}</strong><small>${g.ids.length} information${g.ids.length>1?'s':''}</small></span>${icon('chevron-down')}</summary>${g.ids.map(id=>this._equipment(id))}</details>`)}</div>`;
  }
  _sheet(rooms){
    const r=rooms.find(r=>r.id===this._selected),a=this._apertures().find(a=>a.id===this._quick);
    const close=()=>html`<button class="hpf-close" data-close aria-label="Revenir au plan" @click=${this._close}>${icon('x')}</button>`;
    if(this._floorClimate)return this._climateFloorSheet(rooms,close);
    if(this._floorCovers||this._floorLights){const lights=this._floorLights,groups=lights?this._lightGroups(rooms):this._coverGroups(rooms),group=groups.find(g=>g.id===this._floorGroup)||groups[0],ids=group.ids;return html`<section class="hpf-sheet" role="region" aria-label=${lights?'Lumières du niveau':'Volets du niveau'} @keydown=${e=>{if(e.key==='Escape')this._close();}}><div class="hpf-sheet-head"><div><h3>${lights?'Lumières':'Volets'}</h3><span class="hpf-sheet-sub">${ids.length} ${lights?'lumières':'volets'}</span></div>${close()}</div>${groups.length>1?html`<label class="hpf-level-picker">Niveau<select aria-label=${lights?'Niveau des lumières':'Niveau des volets'} .value=${group.id} @change=${e=>this._floorGroup=e.target.value}>${groups.map(g=>html`<option value=${g.id}>${g.name}</option>`)}</select></label>`:nothing}${this._groupControls(ids,group.name,lights?'light':'cover')}${lights?html`<div class="hpf-device-grid">${repeat(ids,id=>id,id=>this._light(id))}</div>`:ids.map(id=>this._cover(id))}${!ids.length?html`<p class="hpf-empty">Aucun équipement associé à ce niveau.</p>`:nothing}</section>`;}


    if(this._showAlerts)return this._noticeSheet(rooms,close);
    if(!r)return nothing;
    if(!a&&(this._roomPanel==='climate'||this._mode==='temperature'&&this._roomPanel!=='commands')&&this._climates(r).length&&!this._equipmentTab)return this._climateRoomSheet(r,close);
    const covered=a?.cover_entity?[a.cover_entity]:this._covers(r),opening=a?.opening_entity?[a.opening_entity]:this._openings(r),lights=this._lights(r),photo=this._photo(r),shutters=this._windowCovers([r]);
    const favorite=(r.favorite_entities||this._entities(r).filter(id=>['fan','vacuum','media_player'].includes(id.split('.')[0])).slice(0,3));
    return html`<section class="hpf-sheet" role="region" aria-label=${a?.name||r.name} @keydown=${e=>{if(e.key==='Escape')this._close();}}><div class="hpf-sheet-head"><div><h3>${a?.name||r.name}</h3><span class="hpf-sheet-sub">${a?r.name:this._temperature(r)?this._temperatureText(r):this._config.floor||this._model?.floor||''}</span></div>${close()}</div>
      ${!a?this._roomNoticeButtons(r):nothing}
      ${!a?html`<div class="hpf-sheet-tabs" role="group" aria-label="Vue de la pièce"><button aria-pressed=${!this._equipmentTab} @click=${()=>{this._roomPanel='commands';this._equipmentTab=false;}}>Commandes</button><button aria-pressed=${!!this._equipmentTab} @click=${()=>this._equipmentTab=true}>Équipements</button></div>`:nothing}
      ${!a&&this._equipmentTab?this._equipmentGroups(r):html`
        ${!a&&photo&&!this._isRoomWorkspace()?html`<div class="hpf-room-photo"><img src=${photo} alt=${(r.illustration&&!this._photoMode.has(r.id)?'Illustration de ':'Photo de ')+r.name}>${r.illustration?html`<button class="hpf-photo-style" @click=${()=>{const set=new Set(this._photoMode);set.has(r.id)?set.delete(r.id):set.add(r.id);this._photoMode=set;}}>${this._photoMode.has(r.id)?'Voir l’illustration':'Voir la photo'}</button>`:nothing}${r.photos?.length>1&&this._photoMode.has(r.id)?html`<button class="hpf-photo-next" @click=${()=>this._photos={...this._photos,[r.id]:((this._photos[r.id]||0)+1)%r.photos.length}}>${(this._photos[r.id]||0)+1} / ${r.photos.length}</button>`:nothing}</div>`:nothing}
        ${!a&&this._climates(r).length?html`<button class="hpf-climate-shortcut" data-room-climate @click=${()=>{this._roomPanel='climate';this._equipmentTab=false;}}>${icon('mdi:thermostat')}<span>Chauffage<strong>${this._climates(r).map(id=>{const i=climateInfo(this._state(id));return i.target===null?i.label:this._degree(i.target)+' · '+i.label;}).join(' · ')}</strong></span>${icon('chevron-right')}</button>`:nothing}
        ${!a?this._groupControls(lights,'Éclairages','light',this._roomGroupEntity(r,'lights')):nothing}
        ${!a&&lights.length?html`<div class="hpf-device-grid">${repeat(lights,id=>id,id=>this._light(id))}</div>`:nothing}
        ${!a?this._groupControls(shutters,'Volets de la pièce','cover',this._roomGroupEntity(r,'covers')):nothing}
        ${repeat(covered,id=>id,id=>this._cover(id))}${opening.map(id=>this._opening(id))}
        ${a?.command_entity?html`<div class="hpf-cover"><div class="hpf-cover-caption">${this._entityIcon(a.command_entity)}<span>Porte motorisée</span></div><p class="hpf-sheet-sub">État physique non suivi · commande par impulsion</p><button class="hpf-device" data-command=${a.command_entity} ?disabled=${!this._state(a.command_entity)||this._state(a.command_entity)?.state==='unavailable'||this._busy.has(a.command_entity)} @click=${()=>this._send(a.command_entity,'switch.turn_on')}>${icon('door-open')}Actionner la porte</button><button class="hpf-more" @click=${()=>this._more(a.command_entity)}>${icon('settings')}Détails de l’équipement${icon('chevron-right')}</button></div>`:nothing}
        ${!a?html`<div class="hpf-favorites">${favorite.map(id=>this._equipment(id))}</div>`:html`<button class="hpf-quick-room" @click=${e=>this._select(r,e.currentTarget)}>${icon(r.icon)}Voir la pièce${icon('chevron-right')}</button>`}
      `}
      ${!this._entities(r).length?html`<p class="hpf-empty">Aucun équipement associé. Ajoutez-les dans l’éditeur de la carte.</p>`:nothing}
    </section>`;
  }
  _isRoomWorkspace(){return !!this._selected&&!this._quick&&!this._showAlerts&&!this._floorCovers&&!this._floorLights&&!this._floorClimate;}
  _cancelScene(){this._sceneEpoch++;this._sceneRequest?.abort();this._sceneRequest=null;this._roomScene=null;this._sceneError='';this._activeHotspot=null;}
  async _loadScene(r){
    this._cancelScene();if(r.scene){this._roomScene=validateRoomScene(r.scene);return;}if(!r.scene_url)return;
    const epoch=this._sceneEpoch,abort=new AbortController();this._sceneRequest=abort;
    try{const u=new URL(r.scene_url,location.origin);if(u.origin!==location.origin||!u.pathname.startsWith('/local/'))throw Error('La scène doit être locale.');
      let scene=this._sceneCache.get(u.href);if(!scene){const response=await fetch(u,{signal:abort.signal});if(!response.ok)throw Error(`Vue meublée : HTTP ${response.status}`);const text=await response.text();if(text.length>1_000_000)throw Error('Scène trop volumineuse.');scene=validateRoomScene(JSON.parse(text));if(abort.signal.aborted||epoch!==this._sceneEpoch||!this.isConnected)return;if(this._sceneCache.size>=8)this._sceneCache.delete(this._sceneCache.keys().next().value);this._sceneCache.set(u.href,scene);}
      if(!abort.signal.aborted&&epoch===this._sceneEpoch&&this.isConnected)this._roomScene=scene;
    }catch(e){if(e.name!=='AbortError'&&epoch===this._sceneEpoch&&this.isConnected)this._sceneError=e.message;}
  }
  _sceneEnvironment(r){return {sun:this._state(r.scene_sun_entity||'sun.sun')};}
  _sceneSignals(r){return Object.fromEntries(Object.entries(r.scene_entities||{}).map(([key,id])=>{if(id.startsWith('media_player.')){const v=this._media(id);return [key,v.art?{...v.state,state:'off'}:v.state];}return [key,this._state(id)];}));}
  _sceneControl(r,renderCover=id=>this._cover(id)){
    const key=this._activeHotspot,id=r.scene_entities?.[key];if(!key)return nothing;if(!id)return html`<section class="hpf-scene-control"><strong>${this._roomScene?.hotspots.find(h=>h.key===key)?.label||'Composant'}</strong><p>Associer un équipement dans Modifier la carte → Pièce 2D / 3D.</p></section>`;
    if (this._lightMarkers.get(id)?.hidden) return nothing;
    const s=this._state(id),domain=id.split('.')[0],label=this._roomScene?.hotspots.find(h=>h.key===key)?.label||this._name(id);
    return html`<section class="hpf-scene-control" aria-label=${label} data-focused-equipment=${key}><div class="hpf-scene-control-title"><strong>${label}</strong><button aria-label="Fermer la commande sélectionnée" @click=${()=>this._activeHotspot=null}>${icon('x')}</button></div>
      ${domain==='light'?html`${this._light(id)}${known(s)&&s.attributes?.supported_color_modes?.some(m=>!['onoff','unknown'].includes(m))?html`<label class="hpf-brightness">Luminosité<output>${s.state==='on'&&Number.isFinite(s.attributes.brightness)?Math.round(s.attributes.brightness/255*100)+' %':'Éteint'}</output><input type="range" min="1" max="100" .value=${String(Math.round((s.attributes.brightness||128)/255*100))} aria-label=${'Luminosité '+label} ?disabled=${this._busy.has(id)} @change=${e=>this._send(id,'light.turn_on',{brightness_pct:Number(e.target.value)})}></label>`:nothing}<button class="hpf-more" @click=${()=>this._more(id)}>${icon('settings')}Couleurs et détails${icon('chevron-right')}</button>`:domain==='cover'?renderCover(id):domain==='climate'?this._thermostat(id):domain==='binary_sensor'?this._opening(id):domain==='device_tracker'?html`<p class="hpf-sheet-sub">${known(s)?s.state==='home'?'Équipement détecté sur le réseau':'Équipement non détecté sur le réseau':'Détection réseau indisponible'}</p>${this._equipment(id)}`:domain==='media_player'?this._mediaControl(id):this._equipment(id)}
    </section>`;
  }
  _roomPlan(r,mode='inline'){const crop='room-crop-'+this._instance+'-'+mode,margin=10,box=[r.x-margin,r.y-margin,r.w+margin*2,r.h+margin*2];return html`<div class="hpf-room-flat"><svg viewBox=${box.join(' ')} role="img" aria-label=${'Plan de '+r.name}>${svg`<defs><clipPath id=${crop}><path d=${r.path}/></clipPath></defs><path class="hpf-room-floor" d=${r.path}/><g clip-path=${'url(#'+crop+')'}>${unsafeSVG(this._model.artwork)}</g><path class="hpf-room-outline" d=${r.path}/>`}</svg><span>${r.name} · vue du plan</span></div>`;}
  _sceneEquipment(r){
    const category=id=>({light:0,media_player:1,device_tracker:1,cover:2,binary_sensor:2}[id?.split('.')[0]]??3);
    const items=this._roomScene.hotspots.filter(h=>r.scene_entities?.[h.key] && !this._lightMarkers.get(r.scene_entities[h.key])?.hidden).sort((a,b)=>category(r.scene_entities[a.key])-category(r.scene_entities[b.key])||(a.label||this._name(r.scene_entities[a.key])).localeCompare(b.label||this._name(r.scene_entities[b.key]),'fr'));
    return html`<div class="hpf-scene-equipment" role="group" aria-label="Équipements représentés">${items.map(h=>html`<button data-scene-equipment=${h.key} aria-pressed=${this._activeHotspot===h.key} @click=${()=>this._activeHotspot=h.key}>${icon(h.icon)}<span>${h.label||this._name(r.scene_entities[h.key])}</span></button>`)}</div>`;
  }
  _cyclePreview(rooms,delta){const candidates=rooms.filter(r=>this._photo(r));if(!candidates.length)return;const current=candidates.findIndex(r=>r.id===(this._previewRoom||this._model.preview?.room));this._previewRoom=candidates[((current<0?0:current)+delta+candidates.length)%candidates.length].id;}
  _roomWorkspace(rooms){const r=rooms.find(r=>r.id===this._selected);if(!r)return nothing;const hasScene=!!(r.scene_url||r.scene),view=this._roomView,photo=safeImage(r.photos?.[this._photos[r.id]||0]),illustration=safeImage(r.illustration)||photo,tabs=[...(illustration?[['illustration','Illustration']]:[]),['2d','2D'],...(hasScene?[['3d','3D']]:[]),...(photo?[['photos','Photos']]:[])];
    if(r.compact_controls)return compactRoom(this,r,{illustration,photo});
    return html`<ha-card><section class="hpf-home hpf-room-workspace" aria-label=${'Explorer '+r.name} @keydown=${e=>{if(e.key==='Escape')this._close();}}><header class="hpf-explorer-head">${this._config.room_only?nothing:html`<button data-room-back @click=${this._close} aria-label="Revenir au plan">${icon('mdi:arrow-left')}</button>`}<div><span class="hpf-explorer-level">${this._config.floor||this._model.floor}</span><h2>${r.name}</h2></div><span class="hpf-explorer-temp">${this._temperature(r)?this._temperatureText(r):''}</span>${this._roomSummary(r)}${this._preferencesButton(r)}</header>
      <div class="hpf-explorer-layout"><div class="hpf-room-visual"><div class="hpf-visual-tabs" role="group" aria-label="Vue de la pièce">${tabs.map(([mode,label])=>html`<button aria-pressed=${view===mode} data-room-view=${mode} @click=${()=>this._roomView=mode}>${mode==='3d'?icon('mdi:cube-outline'):nothing}${label}</button>`)}</div>
        ${['3d','2d'].includes(view)&&this._roomScene?html`<home-plan-room-scene .scene=${this._roomScene} .signals=${this._sceneSignals(r)} .environment=${this._sceneEnvironment(r)} .mode=${view} .activeKey=${this._activeHotspot} @room-equipment-selected=${e=>{this._activeHotspot=e.detail.key;}}></home-plan-room-scene>`:view==='3d'?html`<div class="hpf-room-flat" role="status">${this._sceneError||'Préparation de la pièce…'}${this._sceneError?html`<button @click=${()=>this._roomView='2d'}>Afficher le plan 2D</button>`:nothing}</div>`:view==='2d'?this._roomPlan(r):html`<div class="hpf-explorer-photo"><img src=${view==='photos'?photo:illustration} alt=${(view==='photos'?'Photo de ':'Illustration de ')+r.name}>${view==='photos'&&r.photos?.length>1?html`<div class="hpf-gallery-controls"><button aria-label="Photo précédente" @click=${()=>this._photos={...this._photos,[r.id]:((this._photos[r.id]||0)+r.photos.length-1)%r.photos.length}}>‹</button><span>${(this._photos[r.id]||0)+1} / ${r.photos.length}</span><button aria-label="Photo suivante" @click=${()=>this._photos={...this._photos,[r.id]:((this._photos[r.id]||0)+1)%r.photos.length}}>›</button></div>`:nothing}</div>`}
        <div class="hpf-scene-caption">${hasScene?'Toucher un objet pour le sélectionner et afficher ses commandes.':'La pièce et ses commandes, réunies dans une seule vue.'}</div>
        ${hasScene&&this._roomScene?this._sceneEquipment(r):nothing}
      </div><div class="hpf-room-commands">${this._sceneControl(r)}${this._sheet(rooms)}</div></div>
      ${this._feedback?html`<div class="hpf-state" role="status" aria-live="polite">${this._feedback}</div>`:nothing}${this._error?html`<div class="hpf-state is-error" role="alert">${this._error}</div>`:nothing}
    </section></ha-card>`;
  }
  _planZoom(delta){this._zoom=Math.max(1,Math.min(3,Math.round((this._zoom+delta)*10)/10));this._pan=this._clampPan(this._pan);}
  _clampPan(p){const box=this.renderRoot.querySelector('.hpf-viewport')?.getBoundingClientRect();if(!box)return [0,0];return p.map((v,i)=>Math.max(-[box.width,box.height][i]*(this._zoom-1)/2,Math.min([box.width,box.height][i]*(this._zoom-1)/2,v)));}
  _planKey(e){if(e.target.matches('input,select,textarea'))return;if(['+','=','-','0'].includes(e.key)){e.preventDefault();e.key==='0'?(this._zoom=1,this._pan=[0,0]):this._planZoom(e.key==='-'?-.3:.3);}}
  _planDown(e){if(this.editMode||e.button>0||e.target.closest('.hpf-plan-camera,.hpf-photo-shortcut,input,select')||e.target.closest('.hpf-aperture,.hpf-room-marker')&&this._zoom===1)return;this._gesture={id:e.pointerId,x:e.clientX,y:e.clientY,pan:[...this._pan],time:performance.now(),moved:false,el:e.currentTarget};}
  _planMove(e){const g=this._gesture;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(dx,dy)<9)return;g.moved=true;if(this._zoom>1){if(!g.el.hasPointerCapture(e.pointerId))g.el.setPointerCapture(e.pointerId);this._pan=this._clampPan([g.pan[0]+dx,g.pan[1]+dy]);}else if(Math.abs(dx)>Math.abs(dy)*1.4&&Math.abs(dx)>14){if(!g.el.hasPointerCapture(e.pointerId))g.el.setPointerCapture(e.pointerId);}}
  _planUp(e,cancel=false){const g=this._gesture;if(!g||g.id!==e.pointerId)return;this._gesture=null;if(g.el.hasPointerCapture(e.pointerId))g.el.releasePointerCapture(e.pointerId);if(!g.moved)return;this._suppressMapClick=performance.now()+350;if(cancel||this._zoom>1)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5&&performance.now()-g.time<900){const levels=planLevels(this._rootConfig),i=levels.findIndex(l=>l.id===this._level),next=levels[i+(dx<0?1:-1)];if(next)this._switchLevel(next.id);}}

  _markerTap(m){if(this.editMode||performance.now()<(this._suppressMapClick||0))return;const s=this._state(m.entity);if(m.entity?.startsWith('light.')&&known(s))this._send(m.entity,s.state==='on'?'light.turn_off':'light.turn_on');else this._more(m.entity);}
  _editPick(kind,item){this._editSelection=kind+':'+item.id;this.dispatchEvent(new CustomEvent('plan-item-selected',{detail:{kind,id:item.id,room:item.room},bubbles:true,composed:true}));}
  _dragStart(e,kind,item){if(!this.editMode||e.button>0)return;e.preventDefault();this._editPick(kind,item);const el=e.currentTarget;el.setPointerCapture(e.pointerId);this._drag={id:item.id,kind,el,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originalStyle:el.getAttribute('style'),moved:false};}
  _dragMove(e){const d=this._drag;if(!d||d.pointerId!==e.pointerId)return;const box=this.renderRoot.querySelector('.hpf-map').getBoundingClientRect(),b=this._model.bounds;d.moved ||= Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>3;if(!d.moved)return;const x=Math.max(22,Math.min(box.width-22,e.clientX-box.left)),y=Math.max(22,Math.min(box.height-22,e.clientY-box.top));d.point=[Math.round(b[0]+x/box.width*b[2]),Math.round(b[1]+y/box.height*b[3])];d.el.style.left=x/box.width*100+'%';d.el.style.top=y/box.height*100+'%';}
  _dragEnd(e,cancel=false){const d=this._drag;if(!d||d.pointerId!==e.pointerId)return;this._drag=null;if(d.el.hasPointerCapture(e.pointerId))d.el.releasePointerCapture(e.pointerId);if(d.moved&&!cancel)this.dispatchEvent(new CustomEvent('plan-position-changed',{detail:{kind:d.kind,id:d.id,point:d.point},bubbles:true,composed:true}));else if(cancel)d.el.setAttribute('style',d.originalStyle);}
  _editKey(e,kind,item){if(!this.editMode)return;const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!delta)return;e.preventDefault();this._editPick(kind,item);const p=kind==='marker'?item.point:item.control||[(item.segment[0]+item.segment[2])/2,(item.segment[1]+item.segment[3])/2],b=this._model.bounds,step=e.shiftKey?1:5;this.dispatchEvent(new CustomEvent('plan-position-changed',{detail:{kind,id:item.id,point:p.map((v,i)=>Math.max(b[i],Math.min(b[i]+b[i+2],v+delta[i]*step)))},bubbles:true,composed:true}));}
  _map(rooms){
    const b=this._model.bounds,apertures=this._apertures(),markers=this._mapMarkers(rooms),pct=(v,i)=>(v-b[i])/b[i+2]*100;
    const pointStyle=p=>`left:clamp(22px,${pct(p[0],0)}%,calc(100% - 22px));top:${pct(p[1],1)}%`;
    const previews=rooms.filter(r=>this._photo(r)),selected=previews.find(r=>r.id===this._previewRoom)||previews.find(r=>r.id===this._model.preview?.room)||previews[0];
    return html`<div class=${'hpf-viewport '+(this._zoom>1?'is-zoomed':'')} style=${`aspect-ratio:${b[2]}/${b[3]}`} @pointerdown=${this._planDown} @pointermove=${this._planMove} @pointerup=${this._planUp} @pointercancel=${e=>this._planUp(e,true)} @click=${e=>{if(performance.now()<(this._suppressMapClick||0)){e.preventDefault();e.stopImmediatePropagation();}}} @keydown=${this._planKey}>
    <div class=${'hpf-map '+(this.editMode?'is-editing':'')} style=${`aspect-ratio:${b[2]}/${b[3]};transform:translate(${this.editMode?0:this._pan[0]}px,${this.editMode?0:this._pan[1]}px) scale(${this.editMode?1:this._zoom})`}>
      <svg class="hpf-drawing" viewBox=${b.join(' ')} role="img" aria-label=${'Plan du '+(this._config.floor||this._model.floor||'niveau')}><title>Pièces et équipements</title><defs>${rooms.map((r,i)=>svg`<clipPath id=${'hpf-room-'+this._instance+'-'+i} clipPathUnits="objectBoundingBox"><path d=${r.path||`M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`} transform=${`scale(${1/r.w} ${1/r.h}) translate(${-r.x} ${-r.y})`}/></clipPath>`)}</defs>${rooms.map(r=>svg`<path class=${`hpf-room-floor ${this._lights(r).some(id=>this._state(id)?.state==='on')?'is-lit':''} ${r.id===this._selected?'is-selected':''} ${this._matches(r)?'':'is-muted'}`} d=${r.path||''}/>`)}${unsafeSVG(this._model.artwork)}</svg>
      ${repeat(rooms,r=>r.id,r=>{const [x,y,w,h]=[r.x,r.y,r.w,r.h],l=r.label||[x+w/2,y+h/2],temp=this._temperature(r),opens=this._openings(r).some(id=>this._state(id)?.state==='on'),problems=this._problems(r);return html`<button class=${`hpf-zone ${opens?'has-opening':''} ${this._matches(r)?'':'is-muted'}`} style=${`left:${pct(x,0)}%;top:${pct(y,1)}%;width:${w/b[2]*100}%;height:${h/b[3]*100}%;clip-path:url(#hpf-room-${this._instance}-${rooms.indexOf(r)})`} aria-label=${r.name+', '+this._status(r)} aria-pressed=${r.id===this._selected} @pointerenter=${e=>{if(e.pointerType==='mouse'&&this._photo(r))this._previewRoom=r.id;}} @focus=${()=>{if(this._photo(r))this._previewRoom=r.id;}} @click=${e=>this._select(r,e.currentTarget)}><span class="hpf-room-name" ?hidden=${r.hide_label} style=${`left:${(l[0]-x)/w*100}%;top:${(l[1]-y)/h*100}%`}><strong><span class="hpf-name-full">${r.short||r.name}</span><span class="hpf-name-micro">${r.micro||r.short||r.name}</span>${opens||problems.length?html`<span class=${'hpf-room-alert '+(problems.length?'hpf-problem':'')}>!</span>`:nothing}</strong>${temp?this._climateMapReading(r):this._lights(r).some(id=>this._state(id)?.state==='on')?html`<span class="hpf-dot"></span>`:nothing}</span></button>`;})}
      <svg class="hpf-aperture-layer" viewBox=${b.join(' ')} aria-hidden="true">${apertures.map(a=>{const s=a.segment;if(!s||s.length!==4)return nothing;const p=`M${s[0]} ${s[1]}L${s[2]} ${s[3]}`,o=this._state(a.opening_entity),c=this._state(a.cover_entity),pos=this._coverValue(a.cover_entity),vertical=s[0]===s[2],shift=Number.isFinite(a.shutter_offset)?Math.max(-40,Math.min(40,a.shutter_offset)):(vertical?-12:12),parallel=`M${s[0]+(vertical?shift:0)} ${s[1]+(vertical?0:shift)}L${s[2]+(vertical?shift:0)} ${s[3]+(vertical?0:shift)}`;return svg`${o?.state==='on'?svg`<path class="aperture-halo" d=${p}/>`:nothing}<path class=${'aperture-line '+(o?.state==='on'?'is-open':'')} d=${p} data-map-aperture=${a.cover_entity||a.command_entity||a.opening_entity?a.id:nothing} @click=${e=>this._aperture(a,this.renderRoot.querySelector(`[data-aperture="${CSS.escape(a.id)}"]`))}/>${a.leaf?svg`${a.show_swing===false?nothing:svg`<path class=${'aperture-swing '+(o?.state==='on'?'is-open':'')} d=${`M${s[2]} ${s[3]}Q${a.leaf[2]} ${s[3]} ${a.leaf[2]} ${a.leaf[3]}`}/>`}<path class=${'aperture-leaf '+(o?.state==='on'?'is-open':'')} d=${o?.state==='on'?`M${a.leaf[0]} ${a.leaf[1]}L${a.leaf[2]} ${a.leaf[3]}`:p}/>`:nothing}${a.cover_entity?svg`<path class="shutter-track" d=${parallel}/>${pos!==null?svg`<path class="shutter-fill" d=${parallel} pathLength="100" stroke-dasharray=${`${100-pos} 100`}/>`:nothing}${this._mode==='covers'&&a.control?svg`<path class="aperture-leader" d=${`M${(s[0]+s[2])/2} ${(s[1]+s[3])/2}L${a.control[0]} ${a.control[1]}`}/>`:nothing}`:nothing}`;})}</svg>
      ${apertures.filter(a=>a.cover_entity||a.command_entity||a.opening_entity).map(a=>{const p=a.control||[(a.segment[0]+a.segment[2])/2,(a.segment[1]+a.segment[3])/2],o=this._state(a.opening_entity),c=this._state(a.cover_entity),r=rooms.find(r=>r.id===a.room);return html`<button data-aperture=${a.id} class=${`hpf-aperture ${a.cover_entity?'has-cover':''} ${this._mode==='covers'?'show-value':''} ${o?.state==='on'?'is-open':''} ${r&&this._matches(r)?'':'is-muted'}`} style=${pointStyle(p)} aria-label=${a.name+(a.cover_entity?', '+this._coverLabel(a.cover_entity):'')} @pointerdown=${e=>this._dragStart(e,'aperture',a)} @pointermove=${this._dragMove} @pointerup=${e=>this._dragEnd(e)} @pointercancel=${e=>this._dragEnd(e,true)} @keydown=${e=>this._editKey(e,'aperture',a)} @click=${e=>this._aperture(a,e.currentTarget)} data-edit-selected=${this._editSelection==='aperture:'+a.id}><span class="hpf-aperture-mark">${icon(a.cover_entity?'blinds':o?.state==='off'?'door-closed':'door-open')}${a.cover_entity?html`<span>${this._coverValue(a.cover_entity)===0?'Fermé':this._coverValue(a.cover_entity)===100?'Ouvert':this._coverValue(a.cover_entity)!==null?this._coverValue(a.cover_entity)+' %':'?'}</span>`:nothing}</span></button>`;})}
      ${markers.filter(m=>this._markerVisible(m)).map(m=>{const state=this._state(m.entity),light=m.entity.startsWith('light.'),group=m.noticeGroup,level=group?.level,alert=level==='priority';return html`<button data-marker=${m.id} data-equipment-notice=${group?.key||nothing} data-edit-selected=${this._editSelection==='marker:'+m.id} class=${'hpf-room-marker '+(this._markerMuted(m)?'is-muted ':'')+(alert?'is-alert ':'')+(group?'hpf-equipment-notice '+level+' ':'')+(m.anchored?'hpf-notice-anchor ':'')+(group?.critical?'is-critical ':'')+(light?'is-light ':'')+(light&&state?.state==='on'?'is-on':'')} style=${pointStyle(m.point)} aria-label=${group?`${m.name||group.label}, ${group.notices.length} signalement${group.notices.length>1?'s':''} : ${group.notices.map(n=>n.details.join(', ')).join('; ')}`:this._lightMarkerLabel(m.entity)} @pointerdown=${e=>this._dragStart(e,'marker',m)} @pointermove=${this._dragMove} @pointerup=${e=>this._dragEnd(e)} @pointercancel=${e=>this._dragEnd(e,true)} @keydown=${e=>this._editKey(e,'marker',m)} @click=${e=>group&&!this.editMode?this._openEquipmentNotices({...group,label:m.name||group.label},e.currentTarget):this._markerTap(m)}>${this._entityIcon(m.equipmentEntity||m.entity,m.icon&&m.icon!=='smoke'?ICON[m.icon]||m.icon:undefined)}${group?html`<span class="hpf-notice-count" aria-hidden="true">${group.notices.length}</span>`:nothing}</button>`;})}

    </div>
      ${!this.editMode&&selected&&this._model.preview?html`<div class="hpf-photo-shortcut hpf-scene-entry" style=${`left:${pct(this._model.preview.x,0)}%;top:${pct(this._model.preview.y,1)}%;width:${this._model.preview.w/b[2]*100}%;height:${this._model.preview.h/b[3]*100}%`}><button class="hpf-preview-image" data-preview-open @click=${e=>this._select(selected,e.currentTarget)} aria-label=${'Explorer '+selected.name}><img src=${this._photo(selected)} alt=""><span class="hpf-entry-label">Explorer la pièce ${icon('mdi:arrow-expand-all')}</span></button><div class="hpf-preview-navigation">${previews.length>1?html`<button data-preview-prev aria-label="Pièce précédente" @click=${()=>this._cyclePreview(rooms,-1)}>‹</button>`:nothing}<button data-preview-name @click=${e=>this._select(selected,e.currentTarget)} aria-label=${'Explorer '+selected.name}>${selected.short||selected.name}</button>${previews.length>1?html`<button data-preview-next aria-label="Pièce suivante" @click=${()=>this._cyclePreview(rooms,1)}>›</button>`:nothing}</div></div>`:nothing}
      ${!this.editMode?html`<div class="hpf-plan-camera" role="group" aria-label="Zoom du plan"><button data-plan-zoom="out" aria-label="Réduire le plan" ?disabled=${this._zoom<=1} @click=${()=>this._planZoom(-.3)}>−</button><button data-plan-zoom="reset" aria-label="Recentrer le plan" @click=${()=>{this._zoom=1;this._pan=[0,0];}}>${Math.round(this._zoom*100)} %</button><button data-plan-zoom="in" aria-label="Agrandir le plan" ?disabled=${this._zoom>=3} @click=${()=>this._planZoom(.3)}>+</button></div>`:nothing}
    </div>`;
  }

  render(){
    this._observed=new Set();this._roomEntityCache=new Map();this._noticeCache=null;if(!this._model)return html`<ha-card><section class="hpf-home">${this._levelSelector()}<div class="hpf-empty" role="status">${this._error||'Chargement du plan…'}</div></section></ha-card>`;
    this._prepareLightMarkers();
    const rooms=this._rooms(),lights=[...new Set(rooms.flatMap(r=>this._lights(r)))].filter(id=>this._state(id)?.state==='on'),openingIds=[...new Set(rooms.flatMap(r=>this._openings(r)))],open=openingIds.filter(id=>this._state(id)?.state==='on'),unknown=openingIds.filter(id=>!known(this._state(id))),problems=[...new Set(rooms.flatMap(r=>this._problems(r)))];
    if(this.editMode)return html`<ha-card><section class="hpf-home hpf-placement">${this._map(rooms)}<div class="hpf-placement-caption">Glisser un repère · flèches du clavier pour ajuster</div></section></ha-card>`;
    if(this._isRoomWorkspace())return html`${this._roomWorkspace(rooms)}${this._prefs?preferenceDrawer(this):nothing}`;
    const climateRows=this._climateRows(rooms),hasClimate=climateRows.length>0,heatConflicts=climateRows.filter(r=>r.info.status==='conflict').length;
    return html`<ha-card><section class="hpf-home" aria-label="Plan et commandes de la maison"><header class="hpf-head"><div class="hpf-heading"><span class="hpf-home-mark">${icon('house')}</span><div><h2>${this._config.name||'Maison'}</h2><span class="hpf-floor-name">${this._config.floor||this._model.floor}</span></div></div>${this._levelSelector()}</header>
      <div class="hpf-tools"><div class="hpf-glance"><button data-light-count aria-pressed=${this._mode==='lights'} @click=${()=>this._mode=this._mode==='lights'?'':'lights'}>${icon('lightbulb')}${lights.length} lumière${lights.length>1?'s':''}</button><button data-open-count aria-pressed=${this._mode==='openings'} @click=${()=>this._mode=this._mode==='openings'?'':'openings'}>${icon('door-open')}${open.length} ouverture${open.length>1?'s':''}${unknown.length?' · '+unknown.length+' ?':''}</button></div><div class="hpf-view" role="group" aria-label="Présentation"><button aria-pressed=${this._view==='plan'} @click=${()=>this._view='plan'}>Plan</button><button aria-pressed=${this._view==='rooms'} @click=${()=>this._view='rooms'}>Pièces</button></div></div>
      <div class="hpf-modebar" role="group" aria-label="Informations sur le plan">${MODES.map(([mode,i,rawLabel])=>{const climate=mode==='temperature'&&hasClimate,label=climate?'Chauffage':rawLabel;return html`<button data-mode=${mode} aria-pressed=${this._mode===mode} aria-label=${label} @click=${()=>this._mode=mode}>${icon(climate?'mdi:thermostat':i)}${mode==='openings'||climate?html`<span class="hpf-mode-long">${label}</span><span class="hpf-mode-short">${climate?'Chauff.':'Ouv.'}</span>`:label}</button>`;})}</div>
      ${this._mode==='lights'?html`<button class="hpf-floor-covers" data-floor-lights @click=${e=>{this._opener=e.currentTarget;this._selected=null;this._quick=null;this._floorLights=true;this._floorClimate=false;this._floorCovers=false;this._floorGroup='current';this._showAlerts=false;this._focusSheet();}}>${icon('lightbulb')}Toutes les lumières du niveau · ${this._lightGroups(rooms)[0].ids.length}${icon('chevron-right')}</button>`:nothing}
      ${this._mode==='temperature'&&hasClimate?html`<button class="hpf-floor-covers" data-floor-climate @click=${e=>this._openFloorClimate(e.currentTarget)}>${icon('mdi:thermostat')}Chauffage du niveau · ${this._climateRows(rooms).length} zones${icon('chevron-right')}</button>`:nothing}
      ${this._mode==='covers'?html`<button class="hpf-floor-covers" data-floor-covers @click=${e=>{this._opener=e.currentTarget;this._selected=null;this._quick=null;this._floorCovers=true;this._floorClimate=false;this._floorLights=false;this._floorGroup='current';this._showAlerts=false;this._focusSheet();}}>${icon('blinds')}Tous les volets du niveau · ${this._windowCovers(rooms).length}${icon('chevron-right')}</button>`:nothing}
      ${!rooms.length?html`<div class="hpf-empty">Ajoutez un plan local et ses pièces dans l’éditeur de la carte.</div>`:this._view==='plan'?this._map(rooms):html`<div class="hpf-room-grid">${rooms.filter(r=>this._matches(r)).map(r=>html`<button class=${'hpf-room-tile '+(this._problems(r).length?'has-opening':'')} data-room=${r.id} @click=${e=>this._select(r,e.currentTarget)}>${icon(r.icon)}<strong>${r.name}</strong><small>${this._status(r)}</small></button>`)}</div>`}
      ${this._view==='plan'?html`<div class="hpf-map-legend"><span class="opening-key">${icon('door-open')}Ouverture physique</span><span class="cover-key">${icon('blinds')}${this._mode==='covers'?'Volet · % d’ouverture':'Toucher pour commander'}</span></div>`:nothing}
      <footer class="hpf-notice-footer" aria-label="Résumé des signalements"><span class="hpf-footer-copy" aria-live="polite">${!this._notices(rooms).length?heatConflicts?`${heatConflicts} retour${heatConflicts>1?'s':''} de chauffage à vérifier`:unknown.length?`${unknown.length} état${unknown.length>1?'s':''} d’ouverture inconnu${unknown.length>1?'s':''}`:'Rien à signaler':nothing}</span>${NOTICE_LEVELS.map(level=>{const rows=this._notices(rooms).filter(n=>n.level===level);return rows.length?html`<button data-alerts=${level==='priority'?'':nothing} data-notice-summary=${level} class=${'hpf-notice-chip '+level+(rows.some(n=>n.critical)?' is-critical':'')} @click=${e=>this._openNotices(level,e.currentTarget)}>${icon(level==='priority'?'circle-alert':level==='ready'?'mdi:check-circle-outline':level==='battery'?'mdi:battery-alert-variant-outline':level==='maintenance'?'mdi:wrench-outline':'mdi:information-outline')}<span>${{priority:'Alertes',ready:'À récupérer',battery:'Piles',maintenance:'Entretien',info:'Actifs'}[level]}</span><strong>${rows.length}</strong></button>`:nothing;})}</footer>
      ${this._sheet(rooms)}${this._feedback?html`<div class="hpf-state" role="status" aria-live="polite">${this._feedback}</div>`:nothing}${this._registryError?html`<div class="hpf-state">${this._registryError}</div>`:nothing}${this._error?html`<div class="hpf-state is-error" role="alert">${this._error}</div>`:nothing}
    </section></ha-card>`;
  }
}

export class HomePlanCardEditor extends LitElement {
  static properties={hass:{},_config:{state:true},_room:{state:true},_marker:{state:true},_formReady:{state:true},_formError:{state:true},_baseModel:{state:true},_apertureId:{state:true},_coverEdit:{state:true},_noticeDraft:{state:true},_editorTab:{state:true}};
  static styles=css`:host{display:block} .fields{display:grid;gap:14px}.fields>[hidden]{display:none!important}.fields>home-plan-card{width:100%;min-width:0}.fields details{border-top:1px solid var(--divider-color);padding:8px 0}.fields summary{padding:8px 0;cursor:pointer}select,input{box-sizing:border-box;font:inherit;width:100%;min-height:44px;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:8px}label{display:grid;gap:8px}h3{font-size:16px;margin:8px 0}p{font-size:13px;color:var(--secondary-text-color)}.row{display:flex;gap:8px}.row>*{flex:1}button{font:inherit;min-height:44px;border:0;border-radius:8px;padding:8px 12px;background:var(--secondary-background-color);color:var(--primary-text-color);cursor:pointer}a{color:var(--primary-color)}
    .section-order ol{margin:0 0 8px;padding:0;list-style:none}
    .section-order li{display:grid;grid-template-columns:minmax(0,1fr) 44px 44px;align-items:center;gap:6px;padding:4px 0}
    .section-order li span{overflow-wrap:anywhere}
    .section-order li button{display:grid;place-items:center;padding:0}
    .section-order button:disabled{opacity:.38;cursor:default}
    .section-order button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
  `;
  constructor(){super();this._instance=++cardInstance;this._roomPanel='';this._config={rooms:[],apertures:[],markers:[]};this._room='';this._marker='';this._formReady=!!customElements.get('ha-form');this._formError='';this._editorEpoch=0;this._editorTab='plan';}
  connectedCallback(){super.connectedCallback();const epoch=++this._editorEpoch;this._prepareForm(epoch);}
  disconnectedCallback(){this._editorEpoch++;clearTimeout(this._editorWait);super.disconnectedCallback();}
  async _prepareForm(epoch){
    if(customElements.get('ha-form')){this._formReady=true;return;}
    try{const helpers=await window.loadCardHelpers?.();const tile=helpers?.createCardElement({type:'tile',entity:'sun.sun'});await tile?.constructor.getConfigElement?.();}catch{}
    if(epoch!==this._editorEpoch||!this.isConnected)return;
    const ready=await Promise.race([customElements.whenDefined('ha-form').then(()=>true),new Promise(resolve=>{this._editorWait=setTimeout(()=>resolve(false),6000);})]);clearTimeout(this._editorWait);
    if(epoch===this._editorEpoch&&this.isConnected){this._formReady=ready;this._formError=ready?'':'Éditeur natif indisponible. Fermez puis rouvrez l’éditeur de la carte.';}
  }
  setConfig(config){this._rootConfig=validateConfig(config);if(!planLevels(this._rootConfig).some(l=>l.id===this._level))this._level='primary';this._config=levelConfig(this._rootConfig,this._level);if(!this._config.rooms.some(r=>r.id===this._room))this._room=this._config.rooms[0]?.id||'';}
  _switchLevel(id){this._level=id;this._baseModel=null;this._marker='';this._apertureId='';this._coverEdit=null;this.setConfig(this._rootConfig);this.requestUpdate();}
  _change(patch){const local={},shared={};for(const [k,v]of Object.entries(patch))(LEVEL_FIELDS.includes(k)?local:shared)[k]=v;let root={...this._rootConfig,...shared};if(this._level==='primary')root={...root,...local};else root={...root,levels:root.levels.map(l=>l.id===this._level?{...l,...local}:l)};this._rootConfig=root;this._config=levelConfig(root,this._level);this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:copy(root)},bubbles:true,composed:true}));}
  _roomChange(patch){this._change({rooms:this._config.rooms.map(r=>r.id===this._room?{...r,...patch}:r)});}
  _sectionEditor(room){
    const order=sectionOrder(room.section_order??this._config.section_order);
    const move=async (key,step)=>{
      const i=order.indexOf(key), next=i+step;
      if(i<0||next<0||next>=order.length)return;
      [order[i],order[next]]=[order[next],order[i]];
      this._roomChange({section_order:order});
      await this.updateComplete;
      const row=this.renderRoot.querySelector('[data-section-key="'+key+'"]');
      const button=row?.querySelector('[data-step="'+step+'"]:enabled')||row?.querySelector('button:enabled');
      button?.focus();
    };
    const reset=()=>this._change({rooms:this._config.rooms.map(r=>{
      if(r.id!==this._room)return r;
      const next={...r};
      delete next.section_order;
      return next;
    })});
    return html`<details class="section-order">
      <summary>Ordre des blocs de commande</summary>
      <p>Les blocs sans équipement restent masqués. En première position, le chauffage s’ouvre automatiquement.</p>
      <ol aria-label="Ordre des blocs" aria-live="polite">
        ${repeat(order,key=>key,(key,i)=>html`<li data-section-key=${key}>
          <span>${i+1}. ${sectionLabels[key]}</span>
          ${[-1,1].map(step=>html`<button type="button" data-step=${step}
            aria-label=${(step<0?'Monter · ':'Descendre · ')+sectionLabels[key]}
            ?disabled=${i+step<0||i+step>=order.length} @click=${()=>move(key,step)}>
            ${icon(step<0?'chevron-up':'chevron-down')}
          </button>`)}
        </li>`)}
      </ol>
      <button type="button" data-order-reset ?disabled=${!room.section_order?.length}
        @click=${reset}>Rétablir l’ordre par défaut</button>
    </details>`;
  }
  _noticeChange(id,patch){if('entity' in patch&&!validEntity(patch.entity))return;this._change({notification_rules:this._config.notification_rules.map(r=>{if(r.id!==id)return r;const next={...r,...patch};if(next.states===null)next.states=[];for(const k of ['below','above'])if(next[k]===null||next[k]==='')delete next[k];return next;})});}
  _noticeEditor(form){
    const draft=this._noticeDraft||{entity:'',level:'maintenance',label:''};
    return html`<details><summary>Alertes et informations</summary>${form(this._config,[{name:'notification_scope',selector:{select:{options:[{value:'plan',label:'Pièces du plan'},{value:'home',label:'Toutes les zones de la maison'}]}}},{name:'notification_excluded_areas',selector:{area:{multiple:true}}},{name:'notification_excluded_entities',selector:{entity:{multiple:true}}},{name:'notification_opening_entities',selector:{entity:{multiple:true,filter:{domain:'binary_sensor'}}}}],{notification_scope:'Périmètre du résumé',notification_excluded_areas:'Zones à exclure du résumé',notification_excluded_entities:'Équipements à exclure du résumé',notification_opening_entities:'Contacts physiques supplémentaires'},value=>this._change(value))}
      ${this._config.notification_rules.map(rule=>{const source=this.hass?.states[rule.state_entity||rule.entity],options=[...new Set([...(source?.attributes?.options||[]),...(rule.states||[]),source?.state,'on','off','finished','replace','empty','low'].filter(Boolean))],mode=rule.below!==undefined?'below':rule.above!==undefined?'above':'states';return html`<details><summary>${rule.label||this.hass?.states[rule.entity]?.attributes.friendly_name||rule.entity}</summary>${form(rule,[{name:'entity',selector:{entity:{}}},{name:'state_entity',selector:{entity:{}}},{name:'level',selector:{select:{options:[{value:'priority',label:'Priorité'},{value:'ready',label:'À récupérer'},{value:'battery',label:'Piles'},{value:'maintenance',label:'Entretien'},{value:'info',label:'Information'},{value:'ignore',label:'Ne pas signaler'}]}}},{name:'label',selector:{text:{}}},{name:'icon',selector:{icon:{}}}],{icon:'Icône (facultative)',entity:'Équipement',state_entity:'Source de l’état (facultative)',level:'Catégorie',label:'Libellé'},value=>this._noticeChange(rule.id,value))}<label>Condition<select .value=${mode} @change=${e=>{const next={...rule};delete next.states;delete next.below;delete next.above;next[e.target.value]=e.target.value==='states'?['on']:e.target.value==='below'?20:0;this._change({notification_rules:this._config.notification_rules.map(r=>r.id===rule.id?next:r)});}}><option value="states">État précis</option><option value="below">Valeur inférieure ou égale</option><option value="above">Valeur supérieure ou égale</option></select></label>${form(rule,mode==='states'?[{name:'states',selector:{select:{multiple:true,custom_value:true,options}}}]:[{name:mode,selector:{number:{mode:'box',min:-100000,max:100000,step:0.1}}}],{states:'États à signaler',below:'Seuil bas (≤)',above:'Seuil haut (≥)'},value=>this._noticeChange(rule.id,value))}${rule.unless?html`<p>Une exception d’état est configurée et conservée pour cet équipement.</p>`:nothing}<button @click=${()=>this._change({notification_rules:this._config.notification_rules.filter(r=>r.id!==rule.id)})}>Retirer cette règle</button></details>`;})}
      <h3>Ajouter un signalement</h3>${form(draft,[{name:'entity',selector:{entity:{}}},{name:'label',selector:{text:{}}},{name:'level',selector:{select:{options:[{value:'priority',label:'Priorité'},{value:'ready',label:'À récupérer'},{value:'battery',label:'Piles'},{value:'maintenance',label:'Entretien'},{value:'info',label:'Information'}]}}}],{entity:'Équipement',label:'Libellé',level:'Catégorie'},value=>this._noticeDraft=value)}<button ?disabled=${!validEntity(draft.entity)} @click=${()=>{const id='notice-'+Date.now().toString(36);this._change({notification_rules:[...this._config.notification_rules,{...draft,id,states:['on']}]});this._noticeDraft=null;}}>Ajouter la règle</button><p>Seuls les états en cours sont comptés. Les règles modifient ce résumé, sans créer de notification externe ni commander d’équipement.</p></details>`;
  }
  _allMarkers(){const map=new Map((this._baseModel?.markers||[]).map(m=>[m.id,m]));for(const m of this._config.markers)map.set(m.id,{...map.get(m.id),...m});const preview=this.renderRoot.querySelector('home-plan-card');for(const m of preview?._model?preview._mapMarkers(preview._rooms()):[]){if(m.generated&&!map.has(m.id))map.set(m.id,{id:m.id,room:m.room,entity:m.entity,name:m.name,point:m.point,notification_only:true});}return [...map.values()];}
  _allApertures(){const map=new Map((this._baseModel?.apertures||[]).map(m=>[m.id,m]));for(const m of this._config.apertures)map.set(m.id,{...map.get(m.id),...m});return [...map.values()];}
  _markerChange(patch){
    const current=this._allMarkers().find(m=>m.id===this._marker);
    if(!current)return;
    const next={...current,...patch};
    if(next.schedule && (current.entity!==next.entity || !next.status_entity?.startsWith('sensor.')))next.schedule=null;
    if(next.off_deadline_entity && current.entity!==next.entity)next.off_deadline_entity=null;
    const markers=[...this._config.markers],index=markers.findIndex(m=>m.id===next.id);
    if(index<0)markers.push(next);
    else markers[index]=next;
    this._change({markers});
  }
  _apertureChange(id,patch){const merged=this._allApertures().find(m=>m.id===id);if(!merged)return;this._change({apertures:[...this._config.apertures.filter(m=>m.id!==id),{...merged,...patch}]});}
  _position(e){e.stopPropagation();const {kind,id,point}=e.detail;if(kind==='marker'){this._marker=id;this._markerChange({point});}else{this._apertureId=id;this._apertureChange(id,{control:point});}}
  _picked(e){e.stopPropagation();this._room=e.detail.room;if(e.detail.kind==='marker'){this._marker=e.detail.id;this._apertureId='';}else{this._apertureId=e.detail.id;this._marker='';}}
  _newMarker(entity){const r=this._config.rooms.find(r=>r.id===this._room),base=this._baseModel?.rooms?.find(x=>x.id===this._room),id='marker-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),point=copy(r?.label||base?.label||[0,0]);this._change({markers:[...this._config.markers,{id,room:this._room,name:entity?this.hass?.states[entity]?.attributes.friendly_name||entity:'Équipement',point,...(entity?{entity}:{})}]});this._marker=id;this._apertureId='';}
  _placeLights(){const preview=this.renderRoot.querySelector('home-plan-card'),r=preview?._rooms().find(r=>r.id===this._room);if(!r)return;const existing=new Set(this._allMarkers().map(m=>m.entity)),ids=preview._lights(r).filter(id=>!existing.has(id));const markers=ids.map((entity,i)=>({id:'light-'+entity.replaceAll('.','-'),room:r.id,entity,name:preview._name(entity),point:[(r.label?.[0]||r.x+r.w/2)+(i-(ids.length-1)/2)*35,(r.label?.[1]||r.y+r.h/2)-40]}));this._change({markers:[...this._config.markers,...markers]});if(markers.length)this._marker=markers[0].id;}
  render(){
    if(!this._formReady)return html`<p>${this._formError||'Chargement de l’éditeur natif…'}</p>`;
    const r=this._config.rooms.find(r=>r.id===this._room),m=this._allMarkers().find(m=>m.id===this._marker),a=this._allApertures().find(a=>a.id===this._apertureId),cover=this._coverEdit||a?.cover_entity,policy=this._config.cover_options.find(p=>p.entity===cover)||{entity:cover,kind:'shutter',max_position:100};
    const form=(data,schema,labels,change)=>html`<ha-form .hass=${this.hass} .data=${data} .schema=${schema} .computeLabel=${s=>labels[s.name]||s.name} @value-changed=${e=>{e.stopPropagation();change(e.detail.value);}}></ha-form>`;
    return html`<div class="fields">
      ${planLevels(this._rootConfig||this._config).length>1?html`<label>Niveau<select data-editor-level .value=${this._level} @change=${e=>this._switchLevel(e.target.value)}>${planLevels(this._rootConfig).map(l=>html`<option value=${l.id}>${l.name}</option>`)}</select></label>`:nothing}
      <label>Pièce<select .value=${this._room} @change=${e=>{this._room=e.target.value;this._marker='';this._apertureId='';}}><option value="">Choisir une pièce</option>${this._config.rooms.map(r=>html`<option value=${r.id}>${r.name||r.id}</option>`)}</select></label>
      ${r ? html`<label><input type="checkbox" .checked=${!!(r.compact_controls??this._config.compact_controls)} @change=${e=>this._roomChange({compact_controls:e.target.checked})}> Commandes compactes de la pièce</label>`:nothing}
      ${r&&(r.compact_controls??this._config.compact_controls) ? this._sectionEditor(r) : nothing}
      ${r?html`<label>Vue par défaut de cette pièce<select data-room-default-view .value=${r.default_view||((r.scene_url||r.scene)?'3d':'illustration')} @change=${e=>this._roomChange({default_view:e.target.value})}><option value="illustration">Illustration</option><option value="2d">Plan 2D</option><option value="3d" ?disabled=${!(r.scene_url||r.scene)}>Vue 3D</option></select></label>`:nothing}
      ${r&&(r.scene_url||r.scene)?html`<div class="row" role="group" aria-label="Écrans de configuration"><button data-editor-tab="plan" aria-pressed=${this._editorTab==='plan'} @click=${()=>this._editorTab='plan'}>Plan et repères</button><button data-editor-tab="scene" aria-pressed=${this._editorTab==='scene'} @click=${()=>this._editorTab='scene'}>Pièce 2D / 3D</button></div>`:nothing}
      ${this._editorTab==='scene'&&r&&(r.scene_url||r.scene)?html`<home-plan-room-editor .room=${r} .hass=${this.hass} @room-scene-changed=${e=>{e.stopPropagation();this._roomChange({scene:e.detail.scene});}} @room-binding-changed=${e=>{e.stopPropagation();this._roomChange({scene_entities:e.detail.entities});}} @room-scene-reset=${e=>{e.stopPropagation();this._change({rooms:this._config.rooms.map(x=>{if(x.id!==r.id)return x;const next={...x};delete next.scene;return next;})});}}></home-plan-room-editor>`:nothing}
      <home-plan-card ?hidden=${this._editorTab==='scene'&&!!(r?.scene_url||r?.scene)} .editorConfig=${this._config} .hass=${this.hass} .editMode=${true} @plan-model-loaded=${e=>{e.stopPropagation();this._baseModel=e.detail.model;}} @plan-item-selected=${this._picked} @plan-position-changed=${this._position}></home-plan-card>
      ${r?html`<div class="row"><button @click=${()=>this._newMarker()}>Ajouter un repère</button><button @click=${this._placeLights}>Placer les lumières</button></div>
        <label>Repère<select .value=${this._marker} @change=${e=>{this._marker=e.target.value;this._apertureId='';}}><option value="">Choisir sur le plan</option>${this._allMarkers().filter(m=>m.room===r.id).map(m=>html`<option value=${m.id}>${m.name||m.entity||m.id}</option>`)}</select></label>
        ${m?html`${form(m,[{name:'name',selector:{text:{}}},{name:'entity',selector:{entity:{}}},{name:'icon',selector:{icon:{}}},{name:'notification_only',selector:{boolean:{}}},
          ...(m.entity?.startsWith('light.') ? [
            {name:'status_entity',selector:{entity:{}}},
            ...(!m.schedule?[{name:'off_deadline_entity',selector:{entity:{filter:{domain:['sensor','input_datetime']}}}}]:[]),
            {name:'hide_when_unavailable',selector:{boolean:{}}},
          ] : [])],{name:'Libellé',entity:'Équipement',icon:'Icône personnalisée (facultative)',notification_only:'Afficher seulement si un signalement est actif',
          status_entity:'Entité de suivi (facultative)',
          off_deadline_entity:'Extinction prévue (capteur horodaté ou date et heure)',
          hide_when_unavailable:'Masquer si la lumière ou le suivi est indisponible',
        },value=>this._markerChange({...value,
          ...(m.status_entity && !value.status_entity?{status_entity:null}:{}),
          ...(m.off_deadline_entity && !value.off_deadline_entity?{off_deadline_entity:null}:{})}))}
        ${m.schedule ? html`<details><summary>Horaires et prolongation</summary>
          ${form(m.schedule,['weekday_entity','weekend_entity','off_entity','extension_entity','script_entity',
            ...['enabled_entity','vacation_entity','vacation_mode_entity'].filter(k=>m.schedule[k])].map(name=>({
            name,required:true,selector:{entity:{filter:{domain:name==='script_entity'?'script':
              ['enabled_entity','vacation_mode_entity'].includes(name)?'input_boolean':'input_datetime'}}}
          })),{weekday_entity:'Allumage en semaine',weekend_entity:'Allumage le week-end',off_entity:'Extinction',
            enabled_entity:'Programme actif',vacation_mode_entity:'Mode vacances',vacation_entity:'Allumage en vacances',
            extension_entity:'Extinction exceptionnelle (date et heure)',script_entity:'Script de prolongation'},value=>{
            if(Object.keys(m.schedule).every(key=>validEntity(value[key])))this._markerChange({schedule:value});
          })}
          <button @click=${()=>this._markerChange({schedule:null})}>Retirer la prolongation du repère</button>
        </details>`:nothing}
        <div class="row"><label>Position X<input type="number" .value=${String(m.point?.[0]??0)} @change=${e=>this._markerChange({point:[Number(e.target.value),m.point?.[1]||0]})}></label><label>Position Y<input type="number" .value=${String(m.point?.[1]??0)} @change=${e=>this._markerChange({point:[m.point?.[0]||0,Number(e.target.value)]})}></label></div><button @click=${()=>{this._change({markers:this._config.markers.filter(x=>x.id!==m.id),...(this._baseModel?.markers?.some(x=>x.id===m.id)?{markers:[...this._config.markers.filter(x=>x.id!==m.id),{...m,entity:null,schedule:null,off_deadline_entity:null}]}:{})});this._marker='';}}>Retirer ce repère</button>`:nothing}
        <details><summary>Équipements et zone de la pièce</summary>${form(r,[{name:'name',selector:{text:{}}},{name:'area_id',selector:{area:{}}},{name:'auto_area',selector:{boolean:{}}},{name:'entities',selector:{entity:{multiple:true}}},{name:'favorite_entities',selector:{entity:{multiple:true}}},{name:'excluded_entities',selector:{entity:{multiple:true}}},{name:'temperature_entity',selector:{entity:{filter:{domain:['sensor','climate']}}}},{name:'presence_entity',selector:{entity:{filter:{domain:'binary_sensor'}}}},{name:'temperature_attribute',selector:{select:{options:[{value:'',label:'État du capteur'},{value:'current_temperature',label:'Température ambiante du chauffage'}]}}},{name:'climate_entities',selector:{entity:{multiple:true,filter:{domain:'climate'}}}},{name:'light_entity',selector:{entity:{filter:{domain:'light'}}}},{name:'light_group',selector:{entity:{filter:{domain:'light'}}}},{name:'cover_group',selector:{entity:{filter:{domain:'cover'}}}},{name:'opening_group',selector:{entity:{filter:{domain:'binary_sensor'}}}}],{name:'Nom de la pièce',area_id:'Zone Home Assistant',auto_area:'Suivre les équipements de cette zone',entities:'Équipements ajoutés à cette pièce',favorite_entities:'Accès rapides dans la fiche',excluded_entities:'Équipements automatiques à masquer',temperature_entity:'Température ambiante (facultative)',presence_entity:'Capteur de présence de la pièce',temperature_attribute:'Valeur à afficher',climate_entities:'Thermostats ajoutés (facultatif)',light_entity:'Éclairage principal',light_group:'Groupe natif des lumières',cover_group:'Groupe natif des volets',opening_group:'Groupe natif des fenêtres'},value=>this._roomChange(value))}<p>La température ambiante est explicitement choisie. Les mesures du four, du réfrigérateur et autres appareils restent dans leurs fiches.</p></details>
        <details ?open=${!!a}><summary>Fenêtres et portes</summary><label>Ouverture<select .value=${this._apertureId||''} @change=${e=>{this._apertureId=e.target.value;this._marker='';}}><option value="">Choisir une ouverture</option>${this._allApertures().filter(a=>a.room===r.id).map(a=>html`<option value=${a.id}>${a.name||a.id}</option>`)}</select></label>${a?html`${form(a,[{name:'opening_entity',selector:{entity:{filter:{domain:'binary_sensor'}}}},{name:'cover_entity',selector:{entity:{filter:{domain:'cover'}}}},{name:'command_entity',selector:{entity:{filter:{domain:'switch'}}}}],{opening_entity:'Contact physique',cover_entity:'Volet associé',command_entity:'Commande motorisée'},value=>this._apertureChange(a.id,value))}<div class="row">${[0,1].map((i)=>html`<label>${i?'Position Y':'Position X'}<input type="number" .value=${String(a.control?.[i]??0)} @change=${e=>{const p=copy(a.control||[0,0]);p[i]=Number(e.target.value);this._apertureChange(a.id,{control:p});}}></label>`)}</div>`:nothing}</details>
        <details><summary>Course et type d’un volet / écran</summary>${form({entity:cover},[{name:'entity',selector:{entity:{filter:{domain:'cover'}}}}],{entity:'Volet ou écran'},value=>this._coverEdit=value.entity)}${cover?form(policy,[{name:'kind',selector:{select:{options:[{value:'shutter',label:'Volet'},{value:'screen',label:'Écran de projection'}]}}},{name:'max_position',selector:{number:{min:1,max:100,mode:'box',unit_of_measurement:'%'}}},{name:'invert_position',selector:{boolean:{}}}],{kind:'Type',max_position:'Course maximale depuis cette carte',invert_position:'Inverser le sens de la position'},value=>this._change({cover_options:[...this._config.cover_options.filter(p=>p.entity!==cover),{...policy,...value}]})):nothing}<p>Les écrans sont exclus des commandes de volets groupées. La limite s’applique aux commandes de cette carte.</p></details>
      `:nothing}
      ${this._noticeEditor(form)}
      <details><summary>Groupes de volets par niveau</summary>${this._config.cover_groups.map(g=>html`${form(g,[{name:'name',selector:{text:{}}},{name:'entities',selector:{entity:{multiple:true,filter:{domain:'cover'}}}}],{name:'Nom du niveau',entities:'Volets ou groupes de ce niveau'},value=>this._change({cover_groups:this._config.cover_groups.map(x=>x.id===g.id?{...x,...value}:x)}))}<button @click=${()=>this._change({cover_groups:this._config.cover_groups.filter(x=>x.id!==g.id)})}>Retirer ce niveau</button>`)}<button @click=${()=>this._change({cover_groups:[...this._config.cover_groups,{id:'level-'+Date.now().toString(36),name:'Autre niveau',entities:[]}]})}>Ajouter un niveau</button></details>
      <details><summary>Réglages de la carte</summary><label>Nom de la carte<input .value=${this._config.name||'Maison'} @change=${e=>this._change({name:e.target.value})}></label><label>Fichier du plan<input .value=${this._config.model_url||''} placeholder="/local/maison/plan.json" @change=${e=>this._change({model_url:e.target.value})}></label></details>
      <p>Enregistrer la carte pour conserver les positions. Les associations ci-dessus concernent cette carte ; elles ne déplacent pas les appareils dans les zones HA.</p><a href=${this._config.documentation_url||'https://github.com/smornierHA/ha-board'} target="_blank" rel="noopener noreferrer">Documentation du plan</a>
    </div>`;
  }

}
if(!customElements.get('home-plan-card'))customElements.define('home-plan-card',HomePlanCard);
if(!customElements.get('home-plan-card-editor'))customElements.define('home-plan-card-editor',HomePlanCardEditor);
window.customCards ||= [];
if(!window.customCards.some(c=>c.type==='home-plan-card'))window.customCards.push({type:'home-plan-card',name:'Plan de la maison',description:'Pièces, volets, lumières, ouvertures et équipements',preview:true,documentationURL:'https://github.com/smornierHA/ha-board'});
