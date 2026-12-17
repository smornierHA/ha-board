// A single draft spans the whole house. Keep HA's catalogue immutable and
// compare the full source revision again immediately before confirmation.
import {bounded,hourTargets} from './home-plan-hours.js';
import {catalog,persist} from './home-plan-program-model.js';

const clone=x=>JSON.parse(JSON.stringify(x));
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const validId=id=>typeof id==='string'&&id!=='light.all'&&/^light\.[a-z0-9_]+$/.test(id);
const signature=l=>JSON.stringify([!!l.custom,l.roomId,l.active,l.profiles]);
const labels=['Semaine','Week-end','Vacances'];
const hasSlots=l=>l.profiles.some(list=>list.length);
const solarMinute=(sun,e)=>{
  if(e?.kind==='fixed')return e.n;
  return ['set','rise'].includes(e?.kind)&&Number.isFinite(sun?.[e.kind])&&within(e.n,-360,360)
    ?Math.floor(sun[e.kind])+e.n:NaN;
};
const sameScene=(s,t)=>t.enabled&&t.action==='stars'&&t.value===s.value&&
  ['a','b'].every(k=>s[k].kind===t[k].kind&&s[k].n===t[k].n);

function eligibleScenes(light,scenes){
  if(light.noScenes||light.season)return [];
  return scenes.filter(s=>/^scene\.[a-z0-9_]+$/.test(s.id)&&s.id!=='scene.all'&&
    light.area_id&&s.area_id===light.area_id);
}
function actionError(light,s,scenes){
  if(light.season&&s.action!=='bulb')return 'La prise saisonnière prend en charge la marche et l’arrêt.';
  switch(s.action){
    case 'bulb':return s.value===null?'':'Allumage simple sans paramètre.';
    case 'sun':return ['dim','temp'].includes(light.cap)&&within(s.value,1,100)?'':
      'Luminosité incompatible ou hors limites (1 à 100 %).';
    case 'temp':return light.cap==='temp'&&within(s.value,light.minK,light.maxK)?'':
      'Température incompatible ou hors limites pour cette lumière.';
    case 'stars':return eligibleScenes(light,scenes).some(x=>x.id===s.value)?'':
      'Choisissez une scène disponible dans cette pièce.';
    default:return 'Action inconnue.';
  }
}

// Intervals are half-open. A late start belongs to its original profile,
// but its end can collide with an early start in *any* following profile.
function validate(light,profiles,sun,scenes){
  if(!Array.isArray(profiles)||profiles.length!==3)return 'Trois profils sont nécessaires.';
  let latestCarry=0,earliestStart=1440;
  for(const [p,slots] of profiles.entries()){
    if(!Array.isArray(slots)||slots.length>24)return 'Maximum de 24 plages par profil.';
    const active=[];
    for(const [i,s] of slots.entries()){
      if(!s||typeof s.enabled!=='boolean')return 'Plage non valide.';
      const a=solarMinute(sun,s.a),b=solarMinute(sun,s.b);
      if(!within(a,0,1439)||!within(b,0,1439))return 'Horaire indisponible ou en dehors de la journée.';
      if(a===b)return 'Choisissez deux horaires distincts.';
      const error=actionError(light,s,scenes);
      if(error)return error;
      if(['P',light.id,p,i,s.a.kind,s.a.n,s.b.kind,s.b.n,s.action,s.value,+s.enabled].join('|').length>255)
        return 'L’identifiant de la lumière ou de la scène est trop long.';
      if(!s.enabled)continue;
      const end=a>b?b+1440:b;
      if(active.some(([x,y])=>a<y&&end>x))return labels[p]+' · chevauchement avec une autre plage active.';
      active.push([a,end]);
      latestCarry=Math.max(latestCarry,end-1440);
      earliestStart=Math.min(earliestStart,a);
    }
  }
  return latestCarry>earliestStart?'Chevauchement entre une plage de nuit et le début du jour suivant.':'';
}

export class ProgramDraft {
  profile=0;
  editor=null;
  message='';
  saving=false;
  confirming=false;
  reload=false;
  constructor(p,adapter={catalog,persist}){
    this.p=p;
    this.card=p.card;
    this.user=this.card.hass?.user?.id;
    this.adapter=adapter;
    this.roomId=p.roomId;
    this.lightId=p.scope==='light'?p.lightId:null;
    this.read();
  }
  read(){
    const source=this.adapter.catalog(this.p);
    this.stamp=source.stamp;
    this.error=source.error;
    this.sun=source.sun;
    this.clock=source.now;
    this.sceneList=source.scenes||[];
    this.rooms=clone(source.rooms);
    this.linkable=clone(source.linkable||[]);
    this.byId=new Map();
    this.original=Object.create(null);
    // The same lamp may appear both as a marker and as an area member.
    for(const room of this.rooms){
      room.lights=room.lights.filter(l=>validId(l.id)).map(l=>{
        if(!this.byId.has(l.id)){
          this.byId.set(l.id,l);
          this.original[l.id]=clone(l);
        }
        return this.byId.get(l.id);
      });
    }
    this.roomId=this.room?.id??this.rooms[0]?.id;
    this.lightId=this.lights.find(l=>l.id===this.lightId)?.id??this.lights[0]?.id;
    this.editor=null;
    this.reload=this.confirming=false;
  }
  get active(){
    const c=this.card;
    return !!(c.isConnected&&c._prefs===this.p&&this.p.hours===this&&c.hass?.user?.is_admin&&
      this.user&&c.hass.user.id===this.user&&!c.editMode);
  }
  get editable(){return this.active&&!this.saving&&!this.confirming&&!this.reload;}
  get room(){return this.rooms.find(r=>r.id===this.roomId);}
  get lights(){return this.room?.lights||[];}
  get light(){return this.byId.get(this.lightId);}
  get slots(){return this.light?.profiles[this.profile]||[];}
  get scenes(){return this.light?eligibleScenes(this.light,this.sceneList):[];}
  get hasLegacy(){return this.active&&hourTargets(this.p).some(t=>t.room.id===this.roomId);}
  get changes(){
    return [...this.byId.values()].filter(l=>!this.original[l.id]||signature(l)!==signature(this.original[l.id]));
  }
  get pairNotice(){
    const pair=this.changes.filter(l=>l.pair);
    if(!pair.length)return '';
    return pair.some(l=>l.custom)
      ?'La scène commune est remplacée pour les deux lumières. Les plages désynchronisées utilisent un allumage simple.'
      :'Les deux lumières reprennent la scène commune.';
  }
  update(){this.card.requestUpdate();}
  notify(message,ok=false){this.message=message;this.update();return ok;}
  legacy(){
    if(!this.editable||this.editor||this.changes.length||!this.hasLegacy)return;
    this.p.openSharedHours();
    const shared=this.p.hours;
    const here=shared.targets.filter(t=>t.room.id===this.roomId);
    shared.select(here.find(t=>t.marker?.entity===this.lightId)||here[0]);
  }
  selectRoom(id){
    if(!this.editable||this.editor||!this.rooms.some(r=>r.id===id))return false;
    this.roomId=id;this.lightId=this.lights[0]?.id;
    return this.notify('',true);
  }
  selectLight(id){
    if(!this.editable||this.editor||!this.lights.some(l=>l.id===id))return false;
    this.lightId=id;
    return this.notify('',true);
  }
  selectProfile(i){
    if(!this.editable||this.editor||!within(i,0,2))return false;
    this.profile=i;return this.notify('',true);
  }
  setClock(n){
    if(!this.active||!within(n,0,1439))return;
    this.clock=n;this.update();
  }
  link(id){
    if(!this.editable||!this.room||!validId(id)||this.byId.has(id))return false;
    const i=this.linkable.findIndex(l=>l.id===id);
    if(i<0)return false;
    const [l]=this.linkable.splice(i,1);
    l.roomId=this.roomId;l.custom=true;
    this.room.lights.push(l);this.byId.set(id,l);this.lightId=id;
    return this.notify('Lumière ajoutée au brouillon.',true);
  }
  check(slot,index){
    if(!this.light||!within(index,-1,this.slots.length-1))return 'Plage introuvable.';
    const list=this.slots.slice();
    list[index===-1?list.length:index]=slot;
    const next=this.light.profiles.slice();
    next[this.profile]=list;
    return validate(this.light,next,this.sun,this.sceneList);
  }
  // A native whole-room scene cannot target just one of its members. Migrate
  // both members together and never recall it for an unmatched inherited run.
  modified(){
    const l=this.light,other=this.byId.get(l.pair);
    // Saving an untouched form must never detach a light from its shared rule.
    const members=other?[l,other]:[l];
    if(members.every(m=>{
      const base=this.original[m.id];
      return base&&!base.custom&&signature({...m,custom:false})===signature(base);
    })){
      for(const m of members)m.custom=false;
      return this.notify('Horaires inchangés.',true);
    }
    l.custom=true;
    if(other){
      other.custom=true;
      for(const [member,peer] of [[l,other],[other,l]]){
        const shared=new Set(member.origin?.profiles.flat().filter(s=>s.action==='stars').map(s=>s.value));
        member.profiles.forEach((list,p)=>{
          for(const s of list){
            if(!member.active||!s.enabled||s.action!=='stars'||!shared.has(s.value))continue;
            if(peer.active&&peer.profiles[p].some(t=>sameScene(s,t)))continue;
            s.action='bulb';s.value=null;
          }
        });
      }
    }
    return this.notify(this.pairNotice||'Modification dans le brouillon.',true);
  }
  put(slot,index,activate){
    if(!this.editable)return false;
    const error=this.check(slot,index);
    if(error)return this.notify(error);
    const l=this.light;
    if(!l.active&&(activate??!hasSlots(l)))l.active=true;
    this.slots[index===-1?this.slots.length:index]=clone(slot);
    this.slots.sort((x,y)=>solarMinute(this.sun,x.a)-solarMinute(this.sun,y.a));
    return this.modified();
  }
  toggleLight(id){
    if(!this.selectLight(id))return false;
    if(!hasSlots(this.light))return this.notify('Ajoutez une plage pour activer la programmation.');
    this.light.active=!this.light.active;
    return this.modified();
  }
  toggleSlot(i){
    if(!within(i,0,this.slots.length-1))return false;
    return this.put({...this.slots[i],enabled:!this.slots[i].enabled},i,false);
  }
  remove(i){
    if(!this.editable||!within(i,0,this.slots.length-1))return false;
    this.slots.splice(i,1);
    if(!hasSlots(this.light))this.light.active=false;
    return this.modified();
  }
  checkCopy(targets){
    if(!this.light||!Array.isArray(targets)||!targets.length||
      !targets.every(i=>within(i,0,2)&&i!==this.profile))return 'Choisissez un autre profil.';
    return validate(this.light,this.light.profiles.map((list,i)=>targets.includes(i)?this.slots:list),
      this.sun,this.sceneList);
  }
  copy(targets){
    if(!this.editable)return false;
    const error=this.checkCopy(targets);
    if(error)return this.notify(error);
    for(const i of targets)this.light.profiles[i]=clone(this.slots);
    return this.modified();
  }
  restore(){
    if(!this.editable||!this.light?.custom)return false;
    const pair=[this.light,this.byId.get(this.light.pair)].filter(Boolean);
    if(pair.some(l=>!l.origin))return this.notify('Programme d’origine indisponible.');
    for(const l of pair){
      l.profiles=clone(l.origin.profiles);l.active=l.origin.active;l.custom=false;
    }
    return this.notify(this.pairNotice||'Horaires d’origine rétablis dans le brouillon.',true);
  }
  issue(){
    if(!this.active)return 'Session modifiée. Rouvrez les horaires.';
    if(this.error)return this.error;
    const live=this.adapter.catalog(this.p);
    if(live.error)return live.error;
    if(typeof this.stamp!=='string'||!this.stamp||live.stamp!==this.stamp)
      return 'Horaires modifiés sur un autre écran. Rechargez les valeurs.';
    const allowed=new Map([...live.rooms.flatMap(r=>r.lights),...(live.linkable||[])].map(l=>[l.id,l]));
    for(const l of this.changes){
      const source=allowed.get(l.id);
      if(!validId(l.id)||!source||this.byId.get(l.id)!==l)return 'Lumière introuvable. Rechargez les valeurs.';
      if(source.pair&&this.byId.get(source.pair)?.custom!==l.custom)return 'Scène commune incomplète.';
      if(source.season&&source.blocked)return source.blocked;
      if(!l.custom)continue;
      if(l.active&&source.blocked)return source.blocked;
      const error=validate(source,l.profiles,live.sun,live.scenes||[]);
      if(error)return l.name+' · '+error;
    }
    return '';
  }
  discard(){
    if(!this.active||this.saving)return false;
    this.read();
    return this.notify('Horaires rechargés.',true);
  }
  unconfirm(){if(!this.saving){this.confirming=false;this.update();}}
  async save(){
    if(!this.active||this.editor||this.saving||this.reload||!this.changes.length)return;
    const error=this.issue();
    if(error)return this.notify(error);
    if(!this.confirming){this.confirming=true;this.update();return;}
    this.saving=true;this.notify('Enregistrement en cours…');
    try{
      await bounded(this.adapter.persist(this),20000);
      if(!this.active)return;
      this.read();
      this.message='Horaires confirmés par Home Assistant.';
    }catch{
      this.reload=true;
      this.message='Enregistrement non confirmé. Rechargez les horaires avant toute nouvelle tentative.';
    }finally{
      this.confirming=false;this.saving=false;
      if(this.active)this.update();
    }
  }
}
