import assert from 'node:assert/strict';
import {ProgramDraft} from '../src/candidate/home-plan-program-draft.js';
import {REGISTER,CYCLE,decode,programEvent} from '../src/candidate/home-plan-program-model.js';

{
  const lamp='light.season', rule={kind:'day',enabled:'active',extension:'extra',stop:'end',weekday:{start:'start'}};
  const opts=['Home Plan v1','M|0|'+JSON.stringify({rules:{[lamp]:rule}}),'L|'+lamp+'|1',
    'P|'+lamp+'|0|0|fixed|420|fixed|1320|bulb||1'];
  const data={active:'on',extra:'2000-01-01 00:00:00',end:'22:00:00',start:'07:00:00',extend:'off',
    [CYCLE]:'v1:[["2026-02-02",490,1055,0,0,0]]'};
  const c={hass:{config:{time_zone:'Europe/Paris'}},_state:id=>id===REGISTER?{attributes:{options:opts}}:{state:data[id]}};
  const event=()=>programEvent(c,lamp,true,new Date('2026-02-02T18:00:00Z'),{script_entity:'extend'});
  assert.equal(event().canExtend,true);
  assert.equal(event().targetTime,'22 h 00');
  data.extra='2026-02-02 22:30:00';
  assert.equal(event().extended,true);
  assert.equal(event().timeline.periods[0].to,81000);
  assert.equal(event().targetTime,'22 h 30');
  data.extra='2026-02-01 22:30:00';
  assert.equal(event().extended,false);
  assert.equal(event().targetTime,'22 h 00');
}

const fixed=n=>({kind:'fixed',n});
const slot=(a,b,action='bulb',value=null,enabled=true)=>({
  a:typeof a==='number'?fixed(a):a,b:typeof b==='number'?fixed(b):b,action,value,enabled,
});
const scene='scene.example_read';
function lamp(id,cap='temp',profile=[],other){
  const origin={profiles:[profile,[],[]],active:!!profile.length};
  return {id:'light.'+id,name:id,icon:'mdi:lamp',state:'off',area_id:'example',
    cap,minK:2500,maxK:6100,custom:false,pair:other&&'light.'+other,origin,...structuredClone(origin)};
}
function fixture(){
  const sceneSlot=slot({kind:'set',n:10},330,'stars',scene);
  const source={
    stamp:'v1',error:'',now:600,sun:{rise:460,set:1040},
    scenes:[{id:scene,area_id:'example'},{id:'scene.elsewhere',area_id:'another'}],
    rooms:[
      {id:'example',name:'Example',lights:[
        lamp('lamp'),lamp('simple','simple'),lamp('dim','dim'),lamp('first','dim',[sceneSlot],'second'),
        lamp('second','dim',[sceneSlot],'first'),{...lamp('unknown'),blocked:'État supposé.'},
      ]},
      {id:'empty',name:'Empty',lights:[]},
    ],linkable:[lamp('extra')],
  };
  const card={hass:{user:{id:'test',is_admin:true}},isConnected:true,requestUpdate(){},_markers:()=>[]};
  const p={card,rooms:source.rooms,roomId:'example'};
  card._prefs=p;
  const writes=[];
  const adapter={catalog:()=>source,persist:async draft=>{
    for(const light of draft.changes){
      writes.push(light.id);
      Object.assign(source.rooms[0].lights.find(x=>x.id===light.id),structuredClone(light));
    }
    source.stamp='v2';
  }};
  const h=p.hours=new ProgramDraft(p,adapter);
  return {card,h,writes,source,adapter};
}

{
  const {h,writes,source}=fixture();
  assert.equal(h.light.id,'light.lamp');
  assert.equal(h.clock,600);
  h.setClock(1400);
  assert.equal(h.clock,1400);
  assert.ok(h.put(slot({kind:'set',n:-20},0,'sun',75),-1));
  assert.ok(h.put(slot(420,{kind:'rise',n:20},'temp',3000),-1));
  assert.equal(h.slots[0].a.n,420);
  assert.ok(h.light.active);
  assert.equal(h.check(slot(480,600),-1),'');
  assert.match(h.check(slot(479,600),-1),/chevauchement/i);
  assert.ok(h.put(slot(425,465,'bulb',null,false),-1));
  assert.equal(h.toggleSlot(1),false);
  assert.equal(h.slots[1].enabled,false);
  assert.ok(h.copy([1,2]));
  assert.equal(h.selectProfile(3),false);
  assert.ok(h.selectProfile(1));
  assert.ok(h.remove(1));
  assert.ok(h.remove(0));
  assert.equal(h.light.profiles[2].length,3);
  assert.ok(h.toggleLight('light.simple')===false);
  assert.ok(h.put(slot(0,20),-1,false));
  assert.equal(h.light.active,false);
  assert.equal(h.changes.length,2);
  assert.equal(source.rooms[0].lights[0].profiles[0].length,0);
  assert.equal(h.issue(),'');
  await h.save();
  assert.equal(h.confirming,true);
  assert.deepEqual(writes,[]);
  assert.equal(h.remove(0),false);
  h.unconfirm();
  assert.equal(h.confirming,false);
  await h.save();
  await Promise.all([h.save(),h.save()]);
  assert.deepEqual(writes,['light.lamp','light.simple']);
  assert.equal(h.changes.length,0);
  assert.equal(h.stamp,'v2');
  assert.ok(h.restore());
  assert.ok(!h.light.custom);
  assert.equal(h.slots.length,0);
  h.discard();
  assert.equal(h.slots.length,1);
}
{
  const {h,source}=fixture();
  assert.ok(h.check(slot(60,60),-1));
  assert.ok(h.check(slot(-1,500),-1));
  assert.ok(h.check(slot(500,1440),-1));
  assert.ok(h.check(slot({kind:'rise',n:-361},800),-1));
  assert.ok(h.check(slot({kind:'dusk',n:0},800),-1));
  assert.equal(h.check(slot({kind:'set',n:-360},800),-1),'');
  assert.ok(h.put(slot(1330,180),-1));
  assert.ok(h.check(slot(179,210),-1));
  assert.equal(h.check(slot(180,210),-1),'');
  h.selectProfile(2);
  assert.ok(h.check(slot(90,180),-1));
  assert.equal(h.check(slot(180,190),-1),'');
  h.selectProfile(0);
  h.remove(0);
  assert.equal(h.light.active,false);
  for(const [action,value] of [['sun',0],['sun','80'],['temp',6500],['temp',2499],['stars','scene.elsewhere'],
    ['stars','scene.fake'],['bulb','on'],['bad',null]])assert.ok(h.check(slot(10,30,action,value),-1));
  assert.equal(h.check(slot(0,25,'stars',scene),-1),'');
  h.selectLight('light.dim');
  assert.equal(h.check(slot(10,20,'sun',100),-1),'');
  assert.ok(h.check(slot(10,20,'temp',3000),-1));
  h.selectLight('light.simple');
  assert.ok(h.check(slot(10,20,'sun',10),-1));
  assert.ok(h.put(slot(10,20),-1));
  source.sun=null;
  h.discard();
  assert.ok(h.check(slot({kind:'rise',n:0},800),-1));
  assert.equal(h.check(slot(10,20),-1),'');
  for(let i=0;i<24;i++)assert.ok(h.put(slot(i,i+1),-1));
  assert.ok(h.check(slot(24,25),-1));
  assert.equal(h.check(slot(24,25),0),'');
}
{
  const {h}=fixture();
  h.selectLight('light.first');
  assert.ok(h.put(structuredClone(h.slots[0]),0));
  assert.equal(h.changes.length,0);
  assert.ok(h.toggleLight('light.first'));
  assert.equal(h.changes.length,2);
  assert.equal(h.light.active,false);
  assert.match(h.pairNotice,/deux lumières/);
  h.selectLight('light.second');
  assert.equal(h.light.active,true);
  assert.equal(h.slots[0].action,'bulb');
  assert.equal(h.slots[0].value,null);
  assert.equal(h.issue(),'');
  assert.ok(h.restore());
  assert.equal(h.changes.length,0);
  h.put(slot(1030,330,'stars',scene),0);
  assert.ok(h.changes.every(l=>l.profiles[0][0].action==='bulb'));
}
{
  const {h}=fixture();
  const [first,other]=h.p.rooms;
  first.lighting_hours={kind:'bedroom'};
  assert.equal(h.hasLegacy,true);
  h.selectRoom(other.id);
  assert.equal(h.hasLegacy,false);
  other.lighting_hours={kind:'bedroom'};
  let selected;
  h.p.openSharedHours=()=>{
    h.p.hours={targets:[{room:first},{room:other}],select:t=>{selected=t.room.id;}};
  };
  h.legacy();
  assert.equal(selected,other.id);
}
{
  const {h}=fixture();
  assert.equal(h.selectRoom('fake'),false);
  assert.equal(h.selectLight('switch.fake'),false);
  h.selectRoom('empty');
  assert.ok(!h.light);
  assert.equal(h.link('light.fake'),false);
  assert.equal(h.link('light.lamp'),false);
  assert.ok(h.link('light.extra'));
  assert.equal(h.light.roomId,'empty');
  assert.ok(h.put(slot(30,40),-1));
  assert.equal(h.issue(),'');
  assert.equal(h.linkable.length,0);
  h.discard();
  assert.equal(h.lights.length,0);
  assert.equal(h.linkable.length,1);
}
{
  const {h,source,writes}=fixture();
  h.selectLight('light.unknown');
  h.put(slot(0,20),-1);
  assert.equal(h.issue(),'État supposé.');
  await h.save();
  assert.equal(h.confirming,false);
  h.discard();
  h.selectLight('light.lamp');
  h.put(slot(620,630),-1);
  await h.save();
  source.stamp='v3';
  await h.save();
  assert.match(h.issue(),/autre écran/);
  assert.equal(writes.length,0);
  h.discard();
  h.put(slot(650,660),-1);
  h.light.id='light.unknown_target';
  assert.match(h.issue(),/introuvable/);
}
for(const revoke of [c=>{c.isConnected=false;},c=>{c.hass.user.id='next';},c=>{c.hass.user.is_admin=false;},
  c=>{c.editMode=true;},c=>{c._prefs=null;},c=>{c._prefs.hours=null;}]){
  const {h,card,writes}=fixture();
  h.put(slot(30,40),-1);
  await h.save();
  revoke(card);
  assert.equal(h.active,false);
  await h.save();
  assert.deepEqual(writes,[]);
}
{
  const {h,adapter}=fixture();
  let attempts=0;
  adapter.persist=async()=>{attempts++;throw Error('Network response not received');};
  h.put(slot(0,15),-1);
  await h.save();await h.save();
  assert.equal(h.reload,true);
  assert.equal(h.saving,false);
  await h.save();
  assert.equal(attempts,1);
  h.discard();
  assert.equal(h.reload,false);
}
// Exercise the real read, encode, commit and read-back path using a synthetic
// HA collection. A linked scene must never relight the suspended member.
{
  const first='light.left_sample',second='light.right_sample',season='light.season_example';
  const night={kind:'bedroom',scene,offset:'input_number.shift',enabled:'input_boolean.night'};
  const daily={kind:'day',enabled:'input_boolean.daily',extension:'input_datetime.exception',
    stop:'input_datetime.stop'};
  const states={},entities={};
  const put=(id,state,attributes={})=>{
    states[id]={state,attributes};
    entities[id]={area_id:'example'};
  };
  for(const key of ['weekday','weekend','vacation']){
    night[key]={end:'input_datetime.end_'+key};daily[key]={start:'input_datetime.start_'+key};
    put(night[key].end,'06:00:00');put(daily[key].start,key==='weekday'?'07:00:00':'10:00:00');
  }
  const meta=JSON.stringify({rules:{
    [first]:{...night,pair:second},[second]:{...night,pair:first},[season]:daily,
  }});
  const options=['Home Plan v1',...meta.match(/.{1,190}/g).map((text,i)=>'M|'+i+'|'+text)];
  const today=new Date().toISOString().slice(0,10);
  put(REGISTER,options[0],{options,editable:true});
  put(CYCLE,JSON.stringify([[today,400,1100,0,0,0]]));
  put(night.offset,'10');put(night.enabled,'on');put(daily.enabled,'on');put(daily.stop,'21:00:00');
  put(daily.extension,'2000-01-01 00:00:00');
  for(const id of [first,second,season])put(id,'off',{supported_color_modes:['onoff']});
  put(scene,'unknown');
  const calls=[];
  const card={isConnected:true,requestUpdate(){},_lights:()=>[first,second,season],_markers:()=>[],
    _name:id=>id,_state:id=>states[id],_registry:{entities},hass:{
      user:{id:'sample',is_admin:true},config:{time_zone:'UTC'},states,entities,
      callWS:async msg=>{
        calls.push(msg.type);
        if(msg.type==='input_select/list')return [{id:'home_plan_programmes',name:'Schedule',initial:'Home Plan v1',options:states[REGISTER].attributes.options}];
        assert.equal(msg.type,'input_select/update');
        assert.equal(msg.input_select_id,'home_plan_programmes');
        assert.equal(msg.name,'Schedule');
        assert.equal(msg.initial,'Home Plan v1');
        put(REGISTER,msg.options[0],{options:msg.options,editable:true});
      },
    }};
  const p=card._prefs={card,roomId:'example',rooms:[{id:'example',area_id:'example'}]};
  const h=p.hours=new ProgramDraft(p);
  assert.equal(h.slots[0].value,scene);
  assert.ok(h.toggleLight(first));
  assert.equal(h.issue(),'');
  await h.save();await h.save();
  assert.equal(h.reload,false);
  const {individual}=decode(states[REGISTER].attributes.options);
  assert.equal(individual.size,2);
  assert.equal(individual.get(first).active,false);
  assert.equal(individual.get(second).profiles[0][0].action,'bulb');
  assert.equal(h.changes.length,0);
  h.restore();
  await h.save();await h.save();
  assert.deepEqual(states[REGISTER].attributes.options,options);
  assert.equal(calls.filter(k=>k==='input_select/update').length,2);
  h.selectLight(season);
  assert.equal(h.slots[0].a.n,420);
  assert.equal(h.light.profiles[2][0].a.n,600);
  assert.deepEqual(h.scenes,[]);
  put(daily.extension,today+' 21:30:00');
  h.discard();h.toggleLight(season);
  assert.match(h.issue(),/prolongation/i);
  await h.save();
  assert.equal(h.confirming,false);
}
console.log('Home Plan · brouillon individuel, conflits, profils, scènes et sessions validés.');
