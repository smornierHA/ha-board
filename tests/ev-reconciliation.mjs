// Isolated legacy transport. Inputs and prices are synthetic, no service exists.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source=readFileSync(new URL('../src/candidate/ev_maison/garage-reconciliation.js', import.meta.url),'utf8');
const minute=60000,base=Date.parse('2021-06-02T07:00:00Z');
const at=n=>new Date(base+n*minute).toISOString();
const event=(n,s)=>({s,lu:base/1000+n*60});
const old='sample-private',id='sample';
const historyRead='history/history_during_period',privateRead='lovelace/config';
function scenario(){
  const h={};
  const entities={soc:'sensor.demo_soc',source:'sensor.demo_source',charge:'sensor.demo_charge',plug:'sensor.demo_plug'};
  const c={first:at(3),declared:at(0),level:40,home_at:at(1),entities};
  h[entities.soc]=[event(-5,'40'),event(4,'41'),event(34,'47'),event(72.95,'53')];
  h[entities.source]=[event(-5,at(-6)),event(4,at(3)),event(34,at(33)),event(72.95,at(73))];
  h[entities.charge]=[event(-10,'not_in_charge'),event(4,'charge_in_progress')];
  h[entities.plug]=[event(-10,'unplugged'),event(4,'plugged')];
  const fragment=(n,v)=>({start:at(n),end:at(n),first_observed:at(n),reason:'gap',operation:'import',
    start_soc:v,end_soc:v,revision:1,partial:true,excluded:false,location:'unknown',quote:{euros:null},
    tariffs:[{since:at(-1440),eur_per_kwh:.3}]});
  const data={entry_id:id,can_admin:true,diagnostics:{health:'stale',active:true,pending:false},
    preferences:{capacity:40,efficiency:80,tariffs:[{since:'2021-06-01',rate:.3}]},
    report:{zone:'UTC',capacity_kwh:40,efficiency:.8,max_input_kw:20,state:'stale',
      last_plug:'plugged',last_charge:'charge_in_progress',last_soc:47,last_source:at(33),
      live:null,history:[fragment(3,41),fragment(33,47)]}};
  const calls=[];
  const cards=[{type:'custom:home-plan-garage-check-card',vehicle:{entry_id:id,reconciliation:c}}];
  const runtime={admin:true,entry:id,signal:{aborted:false},reconciliation:old,
    localState(key){const v=h[key].at(-1);return {state:v.s,last_changed:new Date(v.lu*1000).toISOString()}},
    async call(msg){
      calls.push(msg.type);
      if(msg.type===privateRead&&msg.url_path===old)return {views:[{sections:[{cards}]}]};
      if(msg.type===historyRead&&msg.no_attributes&&msg.minimal_response&&msg.start_time===at(-10)&&
        msg.end_time===at(80)&&msg.entity_ids.length===4&&msg.entity_ids.every(v=>v in h))return h;
      throw new Error('unexpected command');
    }};
  const clock={value:80};
  const run=runInNewContext("'use strict';\n"+source+'\n;reconcileGarage',
    {runtime,Date:class extends Date{static now(){return base+clock.value*minute}},minute,setTimeout,clearTimeout},
    {filename:'garage-reconciliation.js',timeout:1500});
  return {c,data,h,entities,r:data.report,fragment:data.report.history[0],calls,cards,runtime,clock,run};
}
{
  const {data,calls,run}=scenario(),before=structuredClone(data);
  const a=await run(data),b=await run(data);
  assert.deepEqual(data,before);
  assert.deepEqual(calls,[privateRead,historyRead]);
  for(const x of [a,b]){
    assert.equal(x.report.last_soc,53);
    assert.equal(x.report.last_received,at(72.95));
    assert.equal(x.report.last_source,at(73));
    assert.equal(x.report.live.start_soc,40);
    assert.equal(x.report.live.start,at(3));
    assert.equal(x.report.live.gaps.length,2);
    assert.equal(x.report.live.readonly_bridge,true);
    assert.equal(x.report.live.location_source,'zone');
    assert.equal(x.report.live.quote.grid_kwh,6.5);
    assert.equal(x.report.live.quote.euros.toFixed(2),'1.95');
    assert.equal(x.report.history.length,0);
    assert.equal(x.report.live.fragment_count,2);
    assert.equal(data.report.history.length,2);
    assert.equal(x.forecast,null);
  }
}
{
  const {data,runtime,c,run,calls}=scenario();
  runtime.reconciliation=c;
  c.home_at=at(-30);
  const a=await run(data);
  assert.equal(a.report.live.location,'unknown');
  assert.equal(a.report.live.quote.euros,null);
  assert.deepEqual(calls,[historyRead]);
}
{
  const {data,run}=scenario();
  data.preferences.tariffs[0].rate=.45;
  assert.equal((await run(data)).report.live.quote.euros,null);
}
// A new backend, an unauthorized view or an invalid path must make no reads.
for(const update of [
  ({r})=>r.tracking='delayed',({data})=>data.can_admin=false,({data})=>data.error='fault',
  ({runtime})=>runtime.admin=false,({runtime})=>runtime.entry='wrong',({runtime})=>runtime.signal.aborted=true,
  ({runtime})=>runtime.reconciliation='../other'
]){
  const ctx=scenario();update(ctx);
  assert.equal(await ctx.run(ctx.data),ctx.data);
  assert.deepEqual(ctx.calls,[]);
}
for(const update of [
  ({cards})=>cards.push(cards[0]),({cards})=>cards[0].vehicle.entry_id='wrong',
  ({cards})=>cards[0].type='custom:other-card',({runtime})=>runtime.call=async()=>{throw Error('denied')},
  ({c})=>c.first=at(1),({c})=>c.level=38,({clock})=>clock.value=1500,({clock})=>clock.value=800,
  ({fragment})=>fragment.revision++,({fragment})=>fragment.operation='edit',({fragment})=>fragment.excluded=true,
  ({fragment})=>fragment.partial=false,({fragment})=>fragment.location='public',({fragment})=>fragment.receipt_eur=3,
  ({fragment})=>fragment.start_soc=42,({fragment})=>fragment.reason='unplugged',({r})=>r.history=[],
  ({r})=>r.history[1].reason='idle',({r})=>r.live={location:'public'},({r})=>r.live_conflict=true,
  ({r})=>r.last_plug='unplugged',({r})=>r.last_charge='charge_ended',({r})=>r.last_soc=49,
  ({data})=>data.diagnostics.pending=true,({data})=>data.diagnostics.active=false,
  ({h,entities:e})=>h[e.plug].push(event(36,'unplugged'),event(37,'plugged')),
  ({h,entities:e})=>h[e.charge].push(event(50,'not_in_charge'),event(51,'charge_in_progress')),
  ({h,entities:e})=>h[e.charge].push(event(60,'unavailable'),event(62,'charge_in_progress')),
  ({h,entities:e})=>h[e.soc].at(-1).s='100',({h,entities:e})=>h[e.soc].at(-1).s='99',
  ({h,entities:e})=>h[e.soc].at(-1).s='45',({h,entities:e})=>h[e.source].at(-1).s=at(74),
  ({h,entities:e})=>h[e.source].at(-1).s=at(55),({h,entities:e})=>delete h[e.plug],
  ({c})=>c.entities.charge=c.entities.soc,({runtime})=>runtime.localState=()=>({state:'unavailable'})
]){
  const ctx=scenario();update(ctx);
  assert.equal(await ctx.run(ctx.data),ctx.data,String(update));
  assert.ok(ctx.calls.every(v=>v===privateRead||v===historyRead));
}

// Native transport, using the shipped presentation functions with no browser,
// storage, network or service. Reload the context to simulate a closed tab.
{
  const code=['icons','model','app'].map(k=>'examples/ev-maison/'+k)
    .concat(['bridge','garage-costs','garage'].map(k=>'src/candidate/ev_maison/'+k))
    .map(k=>readFileSync(new URL('../'+k+'.js',import.meta.url),'utf8')).join('\n');
  const last=at(40.9),draft={start:at(2),declared_start:at(0),last,start_estimated:true,
    start_soc:40,end_soc:46,location:'home',location_source:'manual',
    quote:{grid_kwh:3,euros:.9,cost_source:'estimated',energy_source:'estimated'}};
  const r={zone:'Europe/Paris',last_source:last,last_received:at(41),last_soc:46,last_plug:'plugged',
    last_charge:'charge_in_progress',state:'charging',tracking:'charging',session_status:'charging',live:draft,history:[]};
  const view={entry_id:'sample',can_admin:true,report:r,
    preferences:{mode:'daily',daily:80,efficiency:80,capacity:40,tariffs:[{since:'2021-06-01',rate:.3}]},
    diagnostics:{active:true,pending:false,health:'listening',data_available:true,missing_count:0}};
  function project(now){
    const node={addEventListener(){},showModal(){this.open=true}};
    const runtime={admin:true,readSensor:()=>null,garage:{},root:{addEventListener(){},querySelector:()=>node}};
    return runInNewContext(code+
      '\nreceive(view);({statistics,garageData,garageOpenRow,garageMonth,garagePlace,report,live,'+
      'garageSessionCard,displayedMinutes,edit:()=>{editor(1);return panel.innerHTML},'+
      'diagnosis:()=>{diagnostic();return panel.innerHTML},'+
      'garageEndRequest,garageEndRecorded,toUTC:t=>absolute(Date.parse(t)),mayFinish:()=>garageMayFinish(live())})',
      {runtime,view:structuredClone(view),structuredClone,preset:{day:'2021-06-01'},
        Date:class extends Date{static now(){return Date.parse(at(now))}}},{timeout:2000});
  }
  const rows=ui=>ui.statistics().match(/class="entry"/g)?.length??0;
  for(const [phase,now,state,status] of [
    ['charging',41,'En cours','Branchée · en charge'],
    ['waiting',100,'En attente de nouvelles données','Actualisation en attente'],
    ['unavailable',200,'En attente de nouvelles données','Renault indisponible'],
    ['confirm_end',1600,'Fin à confirmer','Fin à confirmer']
  ]){
    r.session_status=phase;r.can_confirm_end=phase==='confirm_end';
    const ui=project(now);
    assert.equal(rows(ui),1);
    assert.equal(ui.garageOpenRow().state,state+' · Départ estimé');
    assert.equal(ui.garageData().status,status);
    assert.equal(ui.garageMonth(ui.live()).total,.9);
    assert.equal(ui.report().cash,null);
    assert.equal(ui.mayFinish(),phase==='confirm_end');
  }
  const form={dataset:{start:draft.start,last:draft.last}};
  const fields={date:'2021-06-02',time:'09:40',end_soc:'46',unplugged:'on'};
  const request=project(1600).garageEndRequest;
  assert.deepEqual(structuredClone(request(form,fields)),{op:'confirm_end',
    data:{start:draft.start,last:draft.last,end:at(40),end_soc:46}});
  Object.assign(r,{live:null,last_live:draft,session_status:'unavailable'});
  const offline=project(1600);
  assert.equal(offline.garageOpenRow().cash,.9);
  assert.deepEqual(structuredClone(offline.garageEndRequest(form,fields)),structuredClone(request(form,fields)));
  Object.assign(r,{live:draft,last_live:null,session_status:'confirm_end'});
  for(const delta of [{time:'09:39'},{date:'2021-06-04'},{end_soc:'42'},{end_soc:'103'},{unplugged:''}]){
    assert.throws(()=>request(form,{...fields,...delta}));
  }
  assert.throws(()=>request({dataset:{...form.dataset,last:at(41)}},fields),/changé/);
  view.can_admin=false;
  assert.throws(()=>project(1600).garageEndRequest(form,fields),/changé/);
  assert.equal(project(1600).garagePlace(),'');
  view.can_admin=true;
  assert.equal(project(1600).toUTC('2021-06-02T09:40:00Z'),Date.parse(at(40)));
  assert.throws(()=>project(1600).toUTC('2021-10-31T02:30:00Z'),/ambiguë/);
  assert.throws(()=>project(1600).toUTC('2021-03-28T02:30:00Z'),/inexistante/);
  r.history=[{...draft,start:draft.declared_start,first_observed:draft.start,end:last,end_declared:at(40),end_approximate:true,
    reference:'closed',revision:2,duration_seconds:2454,capacity_kwh:40,efficiency:.8}];
  const duplicate=project(1600);
  assert.equal(duplicate.garageEndRecorded(r,request(form,fields).data),false);
  assert.equal(rows(duplicate),1);
  assert.equal(duplicate.garageMonth(duplicate.live()).total,.9);
  assert.equal(duplicate.mayFinish(),false);
  const old=structuredClone(r);
  delete r.session_status;
  Object.assign(r,{tracking:'delayed',state:'stale',live_conflict:true,last_source:last});
  Object.assign(r.history[0],{operation:'confirm_end',last_observed:last,observed_end_soc:String(draft.end_soc)});
  assert.equal(project(1600).garageData().status,'Débranchée');
  assert.match(project(1600).garageSessionCard(),/Domicile/);
  assert.equal(project(1600).garageOpenRow(),null);
  assert.equal(project(1600).garageMonth(project(1600).live()).total,.9);
  r.last_source=at(45);
  assert.notEqual(project(1600).garageData().status,'Débranchée');
  r.last_source=last;r.history[0].excluded=true;
  assert.notEqual(project(1600).garageData().status,'Débranchée');
  Object.assign(r,old);
  Object.assign(r,{live:null,manual_end:{end:at(40),end_soc:46,approximate:true},session_status:'unplugged'});
  view.analysis={live:false,start:at(0),end:last,end_soc:46,duration_min:40.9};
  const ui=project(1600);
  assert.equal(ui.garageEndRecorded(r,request(form,fields).data),true);
  assert.equal(ui.garageData().status,'Débranchée');
  assert.match(ui.statistics(),/Terminée · Départ estimé · 40 min · Fin vers 09:40/);
  assert.match(ui.garageSessionCard(),/Domicile/);
  assert.equal(ui.live().rate,null);
  assert.match(ui.diagnosis(),/Durée retenue<\/small><b>40 min/);
  assert.match(ui.edit(),/40 min/);
  assert.match(ui.edit(),/name="mins"[^>]+value="41"/);
  assert.equal(ui.report().selected[0].mins,41);
  for(const [rawStart,declaredEnd] of [
    ['2021-03-28T01:30:00+01:00','2021-03-28T03:30:00+02:00'],
    ['2021-10-31T02:30:00+02:00','2021-10-31T02:30:00+01:00']
  ]){
    const rawEnd=new Date(Date.parse(declaredEnd)+30000).toISOString();
    assert.equal(ui.displayedMinutes({rawStart,declaredEnd,rawEnd,mins:61}),60);
    assert.equal(ui.displayedMinutes({rawStart,declaredEnd,rawEnd:at(0),mins:61}),61);
  }
  assert.equal(rows(ui),1);
  for(const period of ['week','month','year']){
    const totals=ui.report(period);
    assert.equal(totals.selected.length,1);
    assert.equal(totals.grid,3);assert.equal(totals.cash,.9);
  }
  const original=r.history[0];
  for(const change of [{excluded:true},{end_soc:47},{end_declared:at(41)},
                       {location:'unknown'},{location_source:'unknown'}]){
    r.history=[{...original,...change}];
    assert.doesNotMatch(project(1600).garageSessionCard(),/Domicile|Borne publique|Lieu inconnu/);
  }
  r.history=[{...original,location:'public'}];
  assert.match(project(1600).garageSessionCard(),/Borne publique/);
  r.history.push(original);
  assert.doesNotMatch(project(1600).garageSessionCard(),/Domicile|Borne publique|Lieu inconnu/);
  r.manual_end=null;r.history=[original];
  assert.doesNotMatch(project(1600).garageSessionCard(),/Domicile|Borne publique|Lieu inconnu/);
}
