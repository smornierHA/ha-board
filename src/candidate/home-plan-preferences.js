// Per-account, per-browser presentation. Only validated display fields can leave this module.
import {sectionLabels,sectionOrder} from './home-plan-compact-room.js';

const MODES = ['detaille','arriere-plan','micro-barre','desactive'];
import {hasOverride} from './home-plan-program-model.js';
const MODE='timeline_mode', COMPACT='compact_controls', ORDER='section_order';
const fields=[MODE,COMPACT,ORDER];
const record=x=>!!x && typeof x==='object' && !Array.isArray(x);
const valid=(key,value)=>key===MODE ? MODES.includes(value)
  : key===COMPACT ? typeof value==='boolean'
  : key===ORDER && Array.isArray(value) && value.every(k=>typeof k==='string' && Object.hasOwn(sectionLabels,k));

export function validatePreferences(target,kind){
  if(kind==='home' && target.preferences_id!==undefined &&
     (typeof target.preferences_id!=='string'|| !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,79}$/.test(target.preferences_id))){
    throw Error('Identifiant de préférences invalide.');
  }
  for(const key of (kind==='light'?[MODE]:fields)){
    if(target[key]===undefined)continue;
    if(!valid(key,target[key]))throw Error(key===ORDER
      ? 'section_order doit être une liste de blocs parmi '+Object.keys(sectionLabels).join(', ')+'.'
      : key===MODE ? 'timeline_mode doit valoir '+MODES.join(', ')+'.' : 'Mode compact invalide.');
    if(key===ORDER)target[key]=[...new Set(target[key])];
  }
  if(kind==='room' && target.light_timeline_modes!==undefined){
    const map=target.light_timeline_modes;
    if(!record(map)||Object.entries(map).some(([id,mode])=>!/^light\.[a-z0-9_]+$/.test(id)||!valid(MODE,mode)))
      throw Error('light_timeline_modes attend des lumières et des styles valides.');
  }
}

// A floor label is shared by the standalone room and its floor plan. If none
// is supplied, use the level id to distinguish identical rooms on two levels.
const roomKey=(cfg,room,id)=>JSON.stringify([cfg.floor||cfg.level_name||cfg._levelId||'primary',room.id,...(id?[id]:[])]);
const empty=()=>({home:{},rooms:{},lights:{}});
const filter=(data,light=false)=>Object.fromEntries((light?[MODE]:fields)
  .filter(key=>valid(key,data?.[key])).map(key=>[key,data[key]]));
const LIMIT=131072;

function parse(raw){
  const value=empty();
  if(!raw||raw.length>LIMIT)return value;
  let input;
  try {input=JSON.parse(raw);} catch {return value;}
  value.home=filter(input?.home);
  for(const group of ['rooms','lights']){
    if(!record(input?.[group]))continue;
    for(const [key,data] of Object.entries(input[group])){
      if(!key.startsWith('[')||!key.endsWith(']')||key.length>1024)continue;
      const clean=filter(data,group==='lights');
      if(Object.keys(clean).length)value[group][key]=clean;
    }
  }
  return value;
}

// Storage events only cross documents. This bus covers sibling cards and tabs
// kept mounted by Lovelace. The fallback lasts no longer than the current page.
const updates=new EventTarget();
const temporary=new Map();
export class PreferenceStore {
  data=empty();
  volatile=false;
  constructor(host){this.host=host;}
  connect(){
    updates.addEventListener('change',this.changed);
    window.addEventListener('storage',this.changed);
    this.sync(true);
  }
  disconnect(){
    if(this.pending)temporary.delete(this.key);
    updates.removeEventListener('change',this.changed);
    window.removeEventListener('storage',this.changed);
  }
  changed=e=>{
    const key=e.type==='storage'?e.key:e.detail;
    if(key!==null && key!==this.key)return;
    if(e.type==='storage')temporary.delete(this.key);
    this.sync(true);
    this.host.requestUpdate();
  };
  sync(reload=false){
    const owner=this.host.hass?.user?.id;
    const group=this.host._rootConfig?.preferences_id||'default';
    const key='home-plan-card:prefs:v1:'+(owner?encodeURIComponent(owner):'~pending-'+this.host._instance)+':'+encodeURIComponent(group);
    if(!reload&&key===this.key)return;
    if(this.key!==key && this.host._prefs)this.host._finishPreferences();
    if(this.pending&&this.key!==key)temporary.delete(this.key);
    this.pending=!owner;
    this.key=key;
    this.volatile=!owner||temporary.has(key);
    let raw=temporary.get(key);
    if(!this.volatile)try{raw=window.localStorage.getItem(key);}catch{this.volatile=true;}
    this.data=parse(raw);
  }
  save(next){
    const raw=JSON.stringify(next);
    if(raw.length>LIMIT)throw Error('Trop de préférences. Réduisez le nombre de réglages.');
    const clear=!Object.values(next).some(group=>Object.keys(group).length);
    if(!this.host.hass?.user?.id)temporary.set(this.key,raw);
    else try{
      if(clear)window.localStorage.removeItem(this.key);
      else window.localStorage.setItem(this.key,raw);
      temporary.delete(this.key);
    }catch{temporary.set(this.key,raw);}
    this.data=next;
    this.volatile=temporary.has(this.key);
    updates.dispatchEvent(new CustomEvent('change',{detail:this.key}));
  }
}

export function displayRoom(cfg,room,data){
  const override=data.rooms[roomKey(cfg,room)];
  const compact=override?.[COMPACT]??room[COMPACT]??data.home[COMPACT]??cfg[COMPACT];
  const order=override?.[ORDER]??room[ORDER]??data.home[ORDER]??cfg[ORDER];
  // Legacy cards without modern room controls retain their original layout.
  // On modern cards, density never removes the timer, the gear or any actions.
  const modern=room[COMPACT]===true||cfg[COMPACT]!==undefined||compact===true;
  return {...room,compact_controls:modern,_spacious:modern&&compact===false,section_order:order};
}

export function modeFor(cfg,room,id,marker,data){
  if(!marker?.individual && !marker?.schedule && !marker?.off_deadline_entity && !room.light_programs?.[id])return 'desactive';
  return data.lights[roomKey(cfg,room,id)]?.[MODE] ?? marker?.[MODE] ??
    room.light_timeline_modes?.[id] ?? data.rooms[roomKey(cfg,room)]?.[MODE] ??
    room[MODE] ?? data.home[MODE] ?? cfg[MODE] ?? 'arriere-plan';
}

function optionsAt(scope,data,cfg,room,id,marker){
  const levels=[];
  if(scope==='light'&&id){
    levels.push([data.lights[roomKey(cfg,room,id)],'Local · Lumière'],
      [{[MODE]:marker?.[MODE]??room.light_timeline_modes?.[id]},'YAML · Lumière']);
  }
  if(scope!=='home'&&room){
    levels.push([data.rooms[roomKey(cfg,room)],'Local · Pièce'],[room,'YAML · Pièce']);
  }
  levels.push([data.home,'Local · Maison'],[cfg,'YAML · Maison'],
    [{[MODE]:'arriere-plan',[COMPACT]:false,[ORDER]:[]},'Défaut']);
  return key=>levels.find(([o])=>valid(key,o?.[key]));
}

// Emit a mergeable *fragment* for the open level, never the rest of the
// dashboard, actual schedules, secrets, registry contents or browser user id.
function fragment(card,rooms,data){
  const cfg=card._config, markers=card._markers();
  const lines=['# Affichage à fusionner par identifiant dans la carte existante.',
    '# Conserver les autres propriétés, entités, commandes et horaires.'];
  function emit(options,space){
    for(const key of fields)if(valid(key,options[key])){
      const v=options[key];
      lines.push(space+key+': '+(Array.isArray(v)?'['+v.join(', ')+']':v));
    }
  }
  if(cfg.preferences_id)lines.push('preferences_id: '+JSON.stringify(cfg.preferences_id));
  emit({[MODE]:'arriere-plan',...filter(cfg),...data.home},'');
  const nested=card._level!=='primary';
  const pad=nested?'    ':'';
  const start=lines.length;
  const markerLines=[];
  for(const r of rooms){
    const options={...filter(r),...data.rooms[roomKey(cfg,r)]};
    const manual={...r.light_timeline_modes};
    const ids=new Set([...card._lights(r),...markers.filter(m=>m.room===r.id&&m.entity?.startsWith('light.')).map(m=>m.entity)]);
    for(const id of ids){
      const m=markers.find(m=>m.room===r.id&&m.entity===id&&!m.notification_only);
      const mode=data.lights[roomKey(cfg,r,id)]?.[MODE]??m?.[MODE];
      if(!valid(MODE,mode))continue;
      if(m?.id)markerLines.push(pad+'  - id: '+JSON.stringify(m.id),pad+'    timeline_mode: '+mode);
      else manual[id]=mode;
    }
    const pairs=Object.entries(manual).filter(([id,m])=>/^light\.[a-z0-9_]+$/.test(id)&&valid(MODE,m));
    if(!Object.keys(options).length&&!pairs.length)continue;
    if(lines.length===start)lines.push(pad+'rooms:');
    lines.push(pad+'  - id: '+JSON.stringify(r.id));
    emit(options,pad+'    ');
    if(pairs.length){
      lines.push(pad+'    light_timeline_modes:');
      for(const [id,m] of pairs)lines.push(pad+'      '+id+': '+m);
    }
  }
  if(markerLines.length)lines.push(pad+'markers:',...markerLines);
  if(nested&&lines.length>start)lines.splice(start,0,'levels:','  - id: '+JSON.stringify(card._level));
  return lines.join('\n')+'\n';
}

export class PreferenceDraft {
  showYaml=false;
  message='';
  constructor(card,initial){
    this.card=card;
    this.cfg=card._config;
    this.rooms=card._baseRooms().filter(r=>!this.cfg.room_only||r.id===initial.id);
    this.baseline=JSON.stringify(card._preferenceStore.data);
    this.data=JSON.parse(this.baseline);
    if(card._preferenceStore.volatile)this.message='Stockage bloqué. Modifications temporaires sur cette page.';
    this.select('room',initial.id);
  }
  select(scope,roomId=this.roomId,lightId=this.lightId){
    this.room=this.rooms.find(r=>r.id===roomId)||this.rooms[0];
    this.roomId=this.room.id;
    const byId=new Map(this.card._markers().filter(m=>m.room===this.roomId&&!m.notification_only).map(m=>[m.entity,m]));
    this.lights=this.card._lights(this.room).map(id=>{
      const m=byId.get(id);
      return {id,name:m?.name||this.card._name(id),programmed:!!(m?.schedule||m?.off_deadline_entity||this.room.light_programs?.[id]||hasOverride(this.card,id))};
    });
    this.lightId=this.lights.find(l=>l.id===lightId)?.id||this.lights[0]?.id;
    this.marker=byId.get(this.lightId);
    this.scope=scope;
    this.showYaml=false;
    this.card.requestUpdate();
  }
  lookup(key){
    return optionsAt(this.scope,this.data,this.cfg,this.room,this.lightId,this.marker)(key);
  }
  get mode(){return this.lookup(MODE)[0][MODE];}
  get compact(){return this.lookup(COMPACT)[0][COMPACT];}
  get order(){return sectionOrder(this.lookup(ORDER)[0][ORDER]);}
  source(key){return this.lookup(key)[1];}
  get yaml(){return fragment(this.card,this.rooms,this.data);}
  get slot(){
    if(this.scope==='home')return [this.data,'home'];
    const light=this.scope==='light';
    return [light?this.data.lights:this.data.rooms,roomKey(this.cfg,this.room,light?this.lightId:null)];
  }
  local(key){
    const [group,id]=this.slot;
    return Object.hasOwn(group[id]||{},key);
  }
  set(key,value){
    if(!fields.includes(key)||!valid(key,value)||(this.scope==='light'&&key!==MODE))return;
    const [group,id]=this.slot;
    group[id]={...group[id],[key]:value};
    this.card.requestUpdate();
  }
  clear(key){
    if(!fields.includes(key))return;
    const [group,id]=this.slot;
    if(group[id]){
      delete group[id][key];
      if(this.scope!=='home'&&!Object.keys(group[id]).length)delete group[id];
    }
    this.card.requestUpdate();
  }
  reset(){
    this.data=empty();
    this.message='Référence YAML rétablie pour ce plan. Enregistrez pour effacer les réglages locaux.';
    this.card.requestUpdate();
  }
  toggleYaml(){this.showYaml=!this.showYaml;this.card.requestUpdate();}
  async copy(){
    try{await navigator.clipboard.writeText(this.yaml);this.message='YAML copié.';}
    catch{
      this.card.renderRoot.querySelector('[data-pref-code]')?.select();
      this.message='Copie automatique indisponible. Copiez le texte sélectionné.';
    }
    this.card.requestUpdate();
  }
  cancel(){this.card._finishPreferences();}
  save(){
    const store=this.card._preferenceStore;
    if(this.card._prefs!==this)return;
    store.sync(true);
    if(this.card._prefs!==this)return;
    if(this.baseline!==JSON.stringify(store.data)){
      this.message='Préférences modifiées ailleurs. Fermez puis rouvrez le panneau.';
      this.card.requestUpdate();return;
    }
    try{store.save(this.data);}
    catch(e){this.message=e.message;this.card.requestUpdate();return;}
    this.card._finishPreferences(store.volatile?'Stockage bloqué · réglages temporaires sur cette page':'Préférences enregistrées');
  }
}
