// The selected option is never a command. One admin-only HA collection update
// replaces the complete list, including every profile and its ownership flags.
import {bounded,localClock,minute} from './home-plan-hours.js';
import {daylight} from './home-plan-solar.js';
import {wallSeconds} from './home-plan-compact-schedule.js';

export const REGISTER='input_select.home_plan_programmes';
export const CYCLE='input_text.home_plan_cycle';
const KEY='home_plan_programmes';
const HEADER='Home Plan v1';
const isLamp=id=>/^light\.[a-z0-9_]+$/.test(id)&&id!=='light.all';
const fixed=n=>({kind:'fixed',n});
const slot=(a,b,enabled,scene)=>({a,b,enabled,action:scene?'stars':'bulb',value:scene||null});
const days=['weekday','weekend','vacation'];
const copy=o=>JSON.parse(JSON.stringify(o));
const check=(condition)=>{if(!condition)throw Error('Registre de programmation invalide.');};
const cycleIndex=r=>r?.kind==='day'?5:r?.kind==='bedroom'?4:3;
const blank=()=>({profiles:[[],[],[]],active:false});
const cache=new WeakMap();

export function decode(options){
  check(Array.isArray(options)&&options[0]===HEADER&&new Set(options).size===options.length);
  const individual=new Map(), links=new Map(), metadata=[], allowed=new Set();
  for(const row of options.slice(1)){
    check(typeof row==='string'&&row.length<=255);
    const [tag,id,...v]=row.split('|');
    if(tag==='M'){
      check(id===String(metadata.length));metadata.push(v.join('|'));continue;
    }
    check(isLamp(id));
    if(tag==='W'){allowed.add(id);continue;}
    if(tag==='A'){check(v.length===1&&v[0]);links.set(id,v[0]);continue;}
    if(tag==='L'){
      check(v.length===1&&['0','1'].includes(v[0])&&!individual.has(id));
      individual.set(id,{...blank(),active:v[0]==='1'});continue;
    }
    const [p,i,k,a,t,b,action,value,en]=v;
    const dest=individual.get(id)?.profiles[p];
    const edge=(x,n)=>/^-?\d{1,4}$/.test(n)&&
      (x==='fixed'?+n>=0&&+n<1440:['set','rise'].includes(x)&&Math.abs(+n)<=360);
    check(tag==='P'&&v.length===9&&/^[012]$/.test(p)&&dest&&i===String(dest.length)&&
      dest.length<24&&edge(k,a)&&edge(t,b)&&['0','1'].includes(en)&&
      (action==='bulb'&&value===''||action==='stars'&&/^scene\.[a-z0-9_]+$/.test(value)||
       ['temp','sun'].includes(action)&&/^\d{1,5}$/.test(value)));
    dest.push({a:{kind:k,n:+a},b:{kind:t,n:+b},action,
      value:action==='stars'?value:value===''?null:+value,enabled:en==='1'});
  }
  const meta=metadata.length?JSON.parse(metadata.join('')):{};
  return {individual,links,allowed,meta};
}

function register(card){
  const entity=card._state(REGISTER);
  if(!entity)return null;
  if(!cache.has(entity)){
    try{cache.set(entity,decode(entity.attributes?.options));}
    catch{cache.set(entity,null);}
  }
  return cache.get(entity);
}

export function inherited(rule,read,id){
  const origin=blank();
  if(!rule)return origin;
  const time=entity=>fixed(minute(String(read(entity)).slice(0,5)));
  const enabled=entity=>read(entity)==='on';
  origin.profiles=days.map(key=>{
    if(rule.kind==='day')
      return [slot(time(rule[key].start),time(rule.stop),true)];
    const dusk={kind:'set',n:Number(read(rule.offset))};
    if(rule.kind==='bedroom')return [slot(dusk,time(rule[key].end),true,rule.scene)];
    const list=[slot(time(rule[key].start),time(rule[key].end),enabled(rule.morning_enabled))];
    if(rule.accent===id)list.push(slot(dusk,time(rule.stop),enabled(rule.evening_enabled)));
    return list;
  });
  origin.active=rule.kind==='living'?origin.profiles.some(list=>list.some(s=>s.enabled)):enabled(rule.enabled);
  return origin;
}

function clock(card,now=new Date()){
  const cfg=card.hass?.config;
  const seconds=wallSeconds(now,cfg?.time_zone);
  const today=Math.floor(seconds/86400)*86400;
  const solar=daylight(cfg,card._state('sun.sun')?.attributes,today);
  let snapshot=[];
  try{snapshot=JSON.parse(card._state(CYCLE)?.state?.replace(/^v1:/,''));}catch{}
  const day=(offset)=>{
    if(!Number.isFinite(today))return undefined;
    const date=new Date((today+offset*86400)*1000).toISOString().slice(0,10);
    return Array.isArray(snapshot)&&snapshot.find(d=>Array.isArray(d)&&d[0]===date);
  };
  const current=day(0),previous=day(-1);
  const sunKey=(n,key)=>Number.isInteger(current?.[n])&&current[n]>=0?current[n]:
    Number.isFinite(solar?.[key])?Math.floor(solar[key]/60):null;
  return {today,seconds,current,previous,sun:{rise:sunKey(1,'rise'),set:sunKey(2,'set')}};
}

export function catalog(p){
  const card=p.card, hass=card.hass, reg=card._registry||{};
  const data=register(card);
  const {sun,current}=clock(card);
  const byArea=new Map(), owner=new Map(), rooms=[],scenes=[],linkable=[];
  const revisions=[card._state(REGISTER)?.attributes?.options,current];
  const read=id=>{const state=card._state(id)?.state;revisions.push([id,state]);return state;};
  const addRoom=(id,name,area_id)=>{
    const r={id,name,area_id,lights:[]};
    rooms.push(r);
    if(area_id)byArea.set(area_id,r);
    return r;
  };
  for(const r of p.rooms){
    const room=addRoom(r.id,r.name||r.id,r.area_id);
    for(const id of [...card._lights(r),...card._markers().filter(m=>m.room===r.id).map(m=>m.entity)])
      if(isLamp(id))owner.set(id,room);
  }
  for(const area of Object.values(reg.areas||{})){
    if(!byArea.has(area.area_id))addRoom('area-'+area.area_id,area.name,area.area_id);
  }
  // An isolated room card need not know the plan geometry for the other floors.
  const areaFor=id=>{
    const row=reg.entities?.[id]||hass.entities?.[id]||{};
    return row.area_id||reg.devices?.[row.device_id]?.area_id||hass.devices?.[row.device_id]?.area_id;
  };
  const ids=new Set([...owner.keys(),...Object.keys(hass.states||{}).filter(isLamp)]);
  for(const id of Object.keys(hass.states||{})){
    if(!/^scene\.[a-z0-9_]+$/.test(id)||id==='scene.all')continue;
    if(data?.meta.scenes&&!data.meta.scenes.includes(id))continue;
    const area_id=areaFor(id);
    if(area_id&&hass.states[id].state!=='unavailable')scenes.push({id,name:card._name(id),area_id});
  }
  for(const id of ids){
    const item=reg.entities?.[id],state=card._state(id),a=state?.attributes||{};
    if(!state||Array.isArray(a.entity_id)||Array.isArray(a.group_entities)||item?.disabled_by||
       item?.entity_category||item?.platform==='group'||(item?.hidden_by&&!owner.has(id)))continue;
    const area_id=areaFor(id)||owner.get(id)?.area_id;
    const ref=data?.links.get(id);
    const room=byArea.get(area_id)||owner.get(id)||byArea.get(ref)||rooms.find(r=>r.id===ref);
    const rule=data?.meta.rules?.[id],custom=data?.individual.get(id);
    const origin=inherited(rule,read,id);
    const modes=a.supported_color_modes||[];
    const cap=modes.includes('color_temp')?'temp':modes.some(m=>!['onoff','unknown'].includes(m))?'dim':'simple';
    const blocked=a.assumed_state?'État supposé. Activation suspendue en attente d’un retour fiable.':
      data?.allowed.size&&!data.allowed.has(id)?'Lumière à autoriser dans le moteur Home Assistant.':
      rule?.kind==='day'&&String(read(rule.extension)).slice(0,10)===current?.[0]?
        'Prolongation datée en cours. Vérifiez la tuile avant de changer de programme.':'';
    const note=blocked||(custom?'Programme individuel · indépendant des réglages communs.':
      rule?.kind==='bedroom'?'Scène de nuit liée à deux lampes. Présence, retour et coucher gérés par la règle commune.':
      data?.meta.bedroom?.includes(id)?'Extinction commune en cas d’absence. Un programme individuel remplace cette règle.':
      rule?.kind==='living'?'Ambiance commune avec arrêt du soir et coupure à minuit. Une personnalisation remplace ces arrêts pour cette lampe.':
      rule?.kind==='day'?'Programme saisonnier avec prolongation. Le bouton +30 min reste lié à la fin habituelle.':'');
    const light={id,name:card._name(id)||id,icon:a.icon||'mdi:lightbulb-outline',roomId:room?.id,
      area_id,state:state.state,cap,minK:a.min_color_temp_kelvin||2000,maxK:a.max_color_temp_kelvin||6500,
      note,blocked,pair:rule?.pair,season:rule?.kind==='day',origin,custom:!!custom,...copy(custom||origin)};
    if(room)room.lights.push(light);else linkable.push(light);
  }
  return {rooms,scenes,linkable,sun,now:localClock(card).now,stamp:JSON.stringify(revisions),
    error:!data?'Registre indisponible. Rechargez les horaires.':!current?'Calendrier du jour indisponible. Réessayez dans une minute.':''};
}

export function encode(old,changes,rooms){
  const touched=new Set(changes.map(l=>l.id));
  const options=old.filter(row=>!['P','L','A'].includes(row.split('|')[0])||!touched.has(row.split('|')[1]));
  for(const l of changes){
    if(!l.custom)continue;
    if(!l.area_id){
      const room=rooms.find(r=>r.id===l.roomId);
      options.push(['A',l.id,room?.area_id||l.roomId].join('|'));
    }
    options.push(['L',l.id,+l.active].join('|'));
    l.profiles.forEach((list,p)=>list.forEach((s,i)=>{
      options.push(['P',l.id,p,i,s.a.kind,s.a.n,s.b.kind,s.b.n,s.action,s.value,+s.enabled].join('|'));
    }));
  }
  decode(options);
  return options;
}

export async function persist(h){
  const {card}=h;
  const live=async()=>{
    const items=await bounded(card.hass.callWS({type:'input_select/list'}),4000);
    return items.find(item=>item.id===KEY);
  };
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const original=card._state(REGISTER)?.attributes?.options;
  const record=await live();
  check(typeof record?.name==='string'&&record.name.trim()&&same(original,record.options)&&
    h.active&&h.saving&&!h.issue());
  const options=encode(original,h.changes,h.rooms);
  // The storage collection requires the name on update. Retain the icon
  // and explicit initial selection without forwarding unrelated properties.
  const fields={name:record.name};
  if(record.icon)fields.icon=record.icon;
  if(record.initial!=null){
    check(options.includes(record.initial));fields.initial=record.initial;
  }
  await bounded(card.hass.callWS({type:'input_select/update',input_select_id:KEY,...fields,options}),5500);
  for(let n=0;n<36&&h.active&&!same(card._state(REGISTER)?.attributes?.options,options);n++)
    await new Promise(resolve=>setTimeout(resolve,100));
  check(h.active&&same(card._state(REGISTER)?.attributes?.options,options)&&same((await live())?.options,options));
}

export function hasOverride(card,id){return !!register(card)?.individual.has(id);}

export function extraPrograms(card,room){
  const data=register(card);
  if(!data)return [];
  return [...data.individual.keys()].filter(id=>{
    const entity=card._registry?.entities?.[id]||card.hass?.entities?.[id];
    if(entity?.disabled_by||entity?.hidden_by||room.excluded_entities?.includes(id)||
       card._lightMarkers.get(id)?.hidden||!card._state(id))return false;
    const area=entity?.area_id||card._registry?.devices?.[entity?.device_id]?.area_id||
      card.hass?.devices?.[entity?.device_id]?.area_id||data.links.get(id);
    return !!area&&(area===room.area_id||area===room.id);
  });
}

export function programEvent(card,id,lit,now,schedule){
  const data=register(card), value=data?.individual.get(id);
  if(!value)return undefined;
  if(!value.active)return null;
  const {today,seconds,current,previous}=clock(card,now);
  const rule=data.meta.rules?.[id],key=data.meta.bedroom?.includes(id)?4:cycleIndex(rule);
  if(!current||!Number.isInteger(current[key])||current[key]<0)return {title:'Profil indisponible'};
  const periods=[], next=[];
  const read=key=>card._state(key)?.state;
  const base=rule?.kind==='day'?minute(String(read(rule.stop)).slice(0,5)):NaN;
  const baseTime=Number.isFinite(base)?String(Math.floor(base/60)).padStart(2,'0')+' h '+String(base%60).padStart(2,'0'):'';
  const after=new Date((today+(base+30)*60)*1000);
  const exception=rule?.kind==='day'?read(rule.extension):'';
  const defer=Number.isFinite(base)&&exception===after.toISOString().slice(0,19).replace('T',' ');
  let canExtend=false,extended=false;
  const at=(e,d)=>e.kind==='fixed'?e.n:d?.[e.kind==='rise'?1:2]>=0?d[e.kind==='rise'?1:2]+e.n:NaN;
  for(const [delta,d] of [[-1,previous],[0,current]]){
    for(const s of value.profiles[d?.[key]]||[]){
      if(!s.enabled)continue;
      let a=at(s.a,d),b=at(s.b,d);
      if(!(a>=0&&a<1440&&b>=0&&b<1440&&a!==b))continue;
      if(b<a)b=1440+at(s.b,delta===-1?current:d);
      if(!Number.isFinite(b))continue;
      const from=(a+delta*1440)*60;
      let to=(b+delta*1440)*60;
      if(to===base*60){
        if(defer)to+=1800;
        if(schedule?.script_entity&&lit!==null&&read(rule.enabled)==='on'&&seconds-today<to){
          extended=defer;
          const regularStart=minute(String(read(rule[days[current[key]]].start)).slice(0,5));
          canExtend=!defer&&lit&&read(schedule.script_entity)==='off'&&base<=1409&&base>=1080&&
            seconds-today>=Math.max(from,regularStart*60)&&/^\d{4}-\d\d-\d\d /.test(exception);
        }
      }
      if(to<=0)continue;
      periods.push({from:Math.max(0,from),to});
      if(lit!==null&&(lit?to:from)>seconds-today)next.push(lit?to:from);
    }
  }
  periods.sort((a,b)=>a.from-b.from);
  if(!periods.length)return {title:'Aucune plage aujourd’hui'};
  const timeline={today,cursor:seconds-today,periods,forecast:true};
  if(!next.length)return {title:'Plages prévues',timeline,extended,baseTime};
  const stamp=Math.min(...next);
  const minutes=Math.ceil((stamp-timeline.cursor)/60);
  const targetTime=String(Math.floor(stamp/3600)%24).padStart(2,'0')+' h '+String(Math.floor(stamp/60)%60).padStart(2,'0');
  return {timeline,extended,baseTime,canExtend:canExtend&&!periods.some(p=>p.from>=base*60&&p.from<(base+30)*60),
    title:(lit?'Fin prévue':'Début prévu')+(stamp>=86400?' demain':'')+' à '+targetTime,
    targetTime,countdown:'Dans '+(minutes<60?minutes+' min':Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0'))};
}
