// Runtime schedule bindings. The card never interprets a service or target from
// form input, and keeps these shared values out of the display preference store.
import {wallSeconds,scheduledLight} from './home-plan-compact-schedule.js';

export const profiles={weekday:'Semaine',weekend:'Week-end',vacation:'Vacances'};
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const formatTime=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
export const minute=v=>clock.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):NaN;
const valid=(s,d)=>typeof s==='string' && s.startsWith(d+'.') && /^[a-z_]+\.[a-z0-9_]+$/.test(s);

// Only these three shapes can produce a write. Guard against duplicate bindings
// so a purportedly scoped edit cannot change another period on the same form.
function fields(rule){
  const result=[];
  const add=(id,label,domain='input_datetime',min=1,max=659)=>result.push({id,label,domain,min,max});
  for(const [key,name] of Object.entries(profiles)){
    const row=rule[key]||{};
    switch(rule.kind){
      case 'bedroom':
        add(row.wake,name+' · Lever');
        add(row.end,name+' · Fin de veilleuse');
        add(row.bed,name+' · Coucher','input_datetime',1080,1439);
        break;
      case 'living':
        add(row.start,name+' · Allumage');
        add(row.end,name+' · Extinction du matin');
        break;
      case 'day':
        add(row.start,name+' · Allumage','input_datetime',1,719);
        break;
      default:throw Error('Type de programme inconnu.');
    }
  }
  if(rule.kind==='day'){
    add(rule.enabled,'Programme','input_boolean');
    add(rule.vacation_mode,'Mode vacances','input_boolean');
    add(rule.stop,'Extinction quotidienne','input_datetime',1080,1409);
  }else{
    add(rule.offset,'Décalage solaire','input_number',0,90);
    if(rule.kind==='living'){
      add(rule.morning_enabled,'Matin','input_boolean');
      add(rule.evening_enabled,'Soir','input_boolean');
      add(rule.stop,'Extinction du soir','input_datetime',1260,1440);
    }else add(rule.enabled,'Veilleuse','input_boolean');
  }
  if(new Set(result.map(f=>f.id)).size!==result.length||result.some(f=>!valid(f.id,f.domain)))
    throw Error('Assistants horaires manquants, dupliqués ou de domaine incorrect.');
  return result;
}

export function validateHours(room) {
  const r=room.lighting_hours;
  if(r===undefined)return;
  if(!r||!['bedroom','living'].includes(r.kind)||!valid(r.dusk,'sensor')||
    (r.kind==='living'&&!valid(r.accent,'light')))throw Error('Programme de pièce invalide.');
  fields(r);
}

export function validateExtras(s){
  if((s.vacation_entity===undefined)!==(s.vacation_mode_entity===undefined)||
     (s.vacation_entity!==undefined && (!valid(s.vacation_entity,'input_datetime')||!valid(s.vacation_mode_entity,'input_boolean')))||
     (s.enabled_entity!==undefined&&!valid(s.enabled_entity,'input_boolean')))
    throw Error('Vérifier les assistants de vacances et d’activation.');
  if(s.enabled_entity&&s.vacation_entity)fields(dayRule(s));
}

function dayRule(s){
  return {kind:'day',weekday:{start:s.weekday_entity},weekend:{start:s.weekend_entity},
    vacation:{start:s.vacation_entity},vacation_mode:s.vacation_mode_entity,
    enabled:s.enabled_entity,stop:s.off_entity};
}

export function hourTargets(p){
  const targets=[];
  if(!p.card.hass?.user?.is_admin)return targets;
  for(const room of p.rooms){
    const add=(name,rule,marker)=>targets.push({room,name,rule,marker});
    for(const m of p.card._markers()){
      if(m.room!==room.id||!m.schedule?.enabled_entity||!m.schedule.vacation_entity)continue;
      add(m.name||p.card._name(m.entity),dayRule(m.schedule),m);
    }
    const rule=room.lighting_hours;
    if(rule?.kind==='living'){
      add('Groupe',rule);
      add(p.card._name(rule.accent)||'Lampe du soir',rule,{entity:rule.accent});
    }else if(rule?.kind==='bedroom')add('Veilleuse',rule);
  }
  return targets;
}

function read(card,f){
  const state=card._state(f.id), v=state?.state;
  if(f.domain==='input_boolean')return ['on','off'].includes(v)?v:null;
  if(f.domain==='input_number')return /^\d+(?:\.0+)?$/.test(v)?String(Number(v)):null;
  if(state?.attributes?.has_date||state?.attributes?.has_time===false)return null;
  return typeof v==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(v)?v.slice(0,5):null;
}
export function localClock(card){
  const wall=wallSeconds(new Date(),card.hass?.config?.time_zone);
  return {today:Math.floor(wall/86400)*86400,now:Math.floor(wall%86400/60)};
}
export function solarStart(card,r,value){
  const stamp=Date.parse(card._state(r.dusk)?.state);
  const old=Number(card._state(r.offset)?.state);
  if(!Number.isFinite(stamp)||!Number.isFinite(old)||value==='')return NaN;
  const seconds=wallSeconds(new Date(stamp),card.hass.config.time_zone)-localClock(card).today;
  return seconds<0||seconds>=86400?NaN:Math.floor(seconds/60)-old+Number(value);
}
export const hm=t=>Number.isFinite(t)&&t>=0&&t<1440?formatTime(t):'—';
export const summaryValue=(f,v)=>f.domain==='input_boolean'?(v==='on'?'Activé':'En pause'):
  f.domain==='input_number'?'+'+v+' min':v;

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function bounded(promise,limit=8000){
  let timer;
  try{return await Promise.race([promise,new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('Délai dépassé')),limit);
  })]);}finally{clearTimeout(timer);}
}
function check(f,v){
  if(f.domain==='input_boolean')return ['on','off'].includes(v);
  if(f.domain==='input_number')return /^\d{1,2}$/.test(v)&&Number(v)>=f.min&&Number(v)<=f.max;
  const n=minute(v);
  return n>=f.min&&n<=f.max||(f.max===1440&&n===0);
}
function command(f,value){
  if(f.domain==='input_boolean')return [value==='on'?'turn_on':'turn_off',{}];
  if(f.domain==='input_number')return ['set_value',{value:Number(value)}];
  return ['set_datetime',{time:value+':00'}];
}

export class HoursDraft {
  profile='weekday';
  message='';
  saving=false;
  confirming=false;
  reload=false;
  constructor(p){
    this.p=p;
    this.card=p.card;
    this.user=p.card.hass.user.id;
    this.targets=hourTargets(p);
    const here=this.targets.filter(t=>t.room.id===p.roomId);
    this.select((p.scope==='light'&&here.find(t=>t.marker?.entity===p.lightId))||here[0]||this.targets[0]);
  }
  update(){this.card.requestUpdate();}
  select(t){
    if(!t||this.saving)return;
    this.target=t;
    this.rule=t.rule;
    this.fields=fields(t.rule);
    this.original=Object.fromEntries(this.fields.map(f=>[f.id,read(this.card,f)]));
    this.values={...this.original};
    this.confirming=this.reload=false;this.message='';this.update();
  }
  get active(){
    const c=this.card;
    return c.isConnected&&c._prefs===this.p&&this.p.hours===this&&c.hass?.user?.is_admin&&
      c.hass.user.id===this.user&&!c.editMode;
  }
  get changes(){return this.fields.filter(f=>this.original[f.id]!==this.values[f.id]);}
  set(id,v){
    if(!this.active||this.saving||this.confirming||this.reload||!this.fields.some(f=>f.id===id))return;
    if(id.startsWith('input_number.')&&/^\d{1,2}$/.test(v))v=String(Number(v));
    this.message='';this.values[id]=v;this.update();
  }
  get extension(){
    const m=this.target.marker;
    if(!m?.schedule)return null;
    const state=this.card._state(m.entity)?.state;
    const event=scheduledLight({schedule:m.schedule,lit:state==='on',
      status:this.card._state(m.status_entity)?.state,
      getState:id=>this.card._state(id),timeZone:this.card.hass.config.time_zone});
    return ['on','off'].includes(state)?event:null;
  }
  issue(){
    const r=this.rule,v=this.values;
    if(!this.active)return 'Session modifiée. Rouvrez les horaires.';
    for(const f of this.fields){
      const live=read(this.card,f);
      if(live===null||this.original[f.id]===null)return f.label+' indisponible. Rechargez les valeurs.';
      if(live!==this.original[f.id])return 'Horaires modifiés sur un autre écran. Rechargez les valeurs.';
      if(!check(f,v[f.id]))return f.label+' · '+(f.domain==='input_number'?'0 à 90 min':
        'heure attendue entre '+hm(f.min)+' et '+hm(f.max%1440)+(f.max===1440?' (minuit)':''));
    }
    for(const [key,name] of Object.entries(profiles)){
      const s=r[key];
      if(s.end&&minute(v[s.wake||s.start])>=minute(v[s.end]))return name+' · la fin doit suivre le début.';
    }
    if(r.kind==='day'&&this.changes.some(f=>[r.stop,r.enabled].includes(f.id))){
      const m=this.target.marker,ex=this.card._state(m.schedule.extension_entity)?.state;
      const {today}=localClock(this.card);
      if(!Number.isFinite(today)||!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(ex))
        return 'Date exceptionnelle indisponible.';
      const stamp=Date.parse(ex.replace(' ','T')+'Z')/1000;
      if(stamp>=today && stamp<today+86400 && stamp===today+minute(this.original[r.stop])*60+1800)
        return 'Une prolongation est enregistrée pour ce soir. Annulez-la sur la tuile avant de changer la fin ou de suspendre.';
    }
    if(r.stop&&v[r.stop]!==this.original[r.stop]){
      const {now}=localClock(this.card),old=minute(this.original[r.stop])||1440,next=minute(v[r.stop])||1440;
      if((now>=next-1&&now<old)||(now>=old-1&&now<next))
        return 'Changement trop proche ou au-delà de l’échéance. Réessayez après les deux heures de fin.';
    }
    return '';
  }
  async save(){
    if(this.saving||this.reload||!this.changes.length||this.issue())return;
    if(!this.confirming){this.confirming=true;this.update();return;}
    // For coupled start / end edits, avoid a transient reversed interval.
    const rank=f=>f.domain==='input_boolean'?(this.values[f.id]==='on'?2:-1):
      Number(this.values[f.id]>this.original[f.id]&&this.isStart(f.id));
    const writes=this.changes.sort((a,b)=>rank(a)-rank(b));
    this.saving=true;this.message='Enregistrement en cours…';this.update();
    let done=0;
    try{
      for(const f of writes){
        if(this.issue())throw Error('stale');
        const next=this.values[f.id],[service,data]=command(f,next);
        await bounded(this.card.hass.callService(f.domain,service,data,{entity_id:f.id}));
        for(let i=0;i<45&&this.active&&read(this.card,f)!==next;i++)await wait(100);
        if(!this.active||read(this.card,f)!==next)throw Error('unconfirmed');
        this.original[f.id]=next;done++;
      }
      this.message='Horaires confirmés par Home Assistant.';
    }catch{
      this.reload=true;
      this.message=done+' / '+writes.length+' confirmés. Enregistrement interrompu. Rechargez avant de réessayer.';
    }finally{
      this.confirming=false;this.saving=false;this.update();
    }
  }
  isStart(id){return Object.keys(profiles).some(k=>[this.rule[k].wake,this.rule[k].start].includes(id));}
}
