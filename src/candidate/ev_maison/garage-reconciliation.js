// Temporary, opt-in projection for a legacy collector. Only an authenticated
// registry response and four local Recorder series can attest this interval.
// Never store a row, mutate the reply or use the session for supervision.
let garageSnapshot=null,garageDeclaration;
const gFields=['soc','source','plug','charge'];
const gTime=value=>typeof value==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(value)?Date.parse(value):NaN;

function garageWindow(data,c,now){
  const r=data.report,d=data.diagnostics;
  if(!c||!r||'tracking' in r||data.error||d?.active!==true||d.pending||
    !['listening','stale'].includes(d.health)||!['charging','stale'].includes(r.state)||
    r.live_conflict||r.conflicts?.length||r.deferred?.length||
    r.last_plug!=='plugged'||r.last_charge!=='charge_in_progress'||!Array.isArray(r.history))return;
  const first=gTime(c.first),declared=gTime(c.declared),level=c.level;
  if(!(0<=level&&level<100&&Number.isFinite(level)&&declared<=first&&first-declared<10*minute&&
    first<=gTime(r.last_source)&&gTime(r.last_source)<=now&&now-declared<=12*60*minute))return;
  const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:r.zone});
  if(calendar.format(declared)!==calendar.format(now))return;
  const affected=r.history.filter(v=>gTime(v.end)>=declared||gTime(v.original?.end)>=declared||
    gTime(v.first_observed)>=declared);
  const fragments=affected.sort((a,b)=>gTime(a.start)-gTime(b.start));
  if(!fragments.length||gTime(fragments[0].start)!==first||fragments[0].start_unconfirmed||
    fragments.some((v,i)=>v.reason!=='gap'||v.operation!=='import'||v.revision!==1||!v.partial||
      v.excluded||v.metered_kwh!=null||v.receipt_eur!=null||v.location!=='unknown'||v.quote?.euros!=null||
      gTime(v.first_observed)!==gTime(v.start)||!(gTime(v.end)>=gTime(v.start))||
      (i&&gTime(v.start)<=gTime(fragments[i-1].end))))return;
  const live=r.live;
  if(live&&(live.location!=='unknown'||live.metered_kwh!=null||live.quote?.euros!=null||
    !(gTime(live.start)>gTime(fragments.at(-1).end))))return;
  const ids=gFields.map(k=>c.entities?.[k]);
  if(new Set(ids).size!==4||!ids.every(id=>typeof id==='string'&&/^sensor\.[a-z0-9_]+$/.test(id)))return;
  return {first,declared,level,fragments,ids,begin:declared-10*minute};
}
function garageProjection(data,c,w,history,states,now){
  const r=data.report,p=data.preferences;
  const {first,declared,level,fragments,ids,begin}=w;
  const cap=r.capacity_kwh,eff=r.efficiency,limit=r.max_input_kw;
  if(!(Number.isFinite(cap)&&cap>0&&Number.isFinite(eff)&&eff>0&&eff<=1&&
    Number.isFinite(limit)&&limit>0&&p.capacity===cap&&Math.abs(eff*100-p.efficiency)<.001))return;
  const series={};
  for(const [i,id] of ids.entries()){
    const raw=history?.[id],state=states[i];
    if(!Array.isArray(raw)||!raw.length||raw.length>500)return;
    const rows=[];
    for(const v of raw){
      const at=v.lu*1000;
      if(!Number.isFinite(v.lu)||at>now||at<begin-1||rows.length&&at<rows.at(-1).at||
        typeof v.s!=='string'||['unknown','unavailable',''].includes(v.s))return;
      if(v.s!==rows.at(-1)?.s)rows.push({at,s:v.s});
    }
    const last=rows.at(-1);
    // Reject a race with Recorder, including a brief stop followed by the same state.
    if(last.s!==state.state||!(gTime(state.last_changed)<=last.at+1000))return;
    series[gFields[i]]=rows;
  }
  const {soc,source,plug,charge}=series;
  const value=(rows,at)=>rows.findLast(v=>v.at<=at)?.s;
  const sources=source.map(v=>({...v,time:gTime(v.s)}));
  const index=sources.findIndex(v=>v.time===first);
  if(index<1||!sources.every(v=>Number.isFinite(v.time)))return;
  const prior=sources[index-1],onset=sources[index],latest=sources.at(-1);
  if(!(prior.time<=declared&&first-prior.time<10*minute&&prior.at<=onset.at-8000&&
    prior.at>=prior.time-5000&&prior.at-prior.time<10*minute&&
    latest.at<=now-8000&&now-latest.time<4*60*minute))return;
  const before=prior.at+8000;
  if(value(plug,before)!=='unplugged'||value(charge,before)!=='not_in_charge'||
    +value(soc,before)!==level)return;
  // Require a single explicit connection. A stop, pause, recovery or unknown
  // cable value invalidates this narrow emergency projection.
  for(const [records,expected] of [[plug,'plugged'],[charge,'charge_in_progress']]){
    const changes=records.filter(v=>v.at>before);
    if(changes.length!==1||changes[0].s!==expected||changes[0].at<declared-5000||
      changes[0].at>onset.at+8000)return;
  }
  const timeline=sources.slice(index),gaps=[],points=new Map();
  let time=declared,prev=level;
  const speed=Math.min(120,100*limit/cap);
  for(const v of timeline){
    const t=v.time,n=+value(soc,v.at+8000);
    if(!(t<=now&&t>=time&&t-time<=4*60*minute&&v.at>=t-5000&&v.at-t<10*minute&&
      n>=prev&&n<100&&n-prev<=1+speed*(t-time)/3600000&&
      n-level<=1+speed*(t-declared)/3600000)||points.has(t))return;
    if(t-time>=10*minute)gaps.push([new Date(time).toISOString(),v.s]);
    points.set(t,n);time=t;prev=n;
  }
  // An unexplained level change, even if later reversed, is not a new sample.
  if(soc.some(v=>v.at>before&&!timeline.some(t=>Math.abs(t.at-v.at)<=8000&&points.get(t.time)===+v.s))||
    points.get(gTime(r.last_source))!==r.last_soc||!gaps.length||
    fragments.some(v=>points.get(gTime(v.start))!==v.start_soc||points.get(gTime(v.end))!==v.end_soc)||
    (r.live&&points.get(gTime(r.live.start))!==r.live.start_soc))return;
  const home=gTime(c.home_at);
  const recognized=home<=now&&Math.abs(home-first)<=5*minute&&Math.abs(home-declared)<=5*minute;
  const grid=cap*(prev-level)/100/eff;
  const rate=fragments[0].tariffs?.filter(t=>gTime(t.since)<=declared)
    .sort((a,b)=>gTime(b.since)-gTime(a.since))[0]?.eur_per_kwh;
  const localDay=new Intl.DateTimeFormat('sv-SE',{timeZone:r.zone}).format(declared);
  const tariff=p.tariffs.filter(t=>t.since<=localDay).sort((a,b)=>b.since.localeCompare(a.since))[0];
  const priced=recognized&&Number.isFinite(rate)&&rate>=0&&rate===tariff?.rate&&
    !fragments[0].tariffs.some(t=>gTime(t.since)>declared&&gTime(t.since)<time&&t.eur_per_kwh!==rate);
  const delayed=now-time>=10*minute||data.diagnostics.health==='stale';
  const live={start:fragments[0].start,declared_start:c.declared,start_soc:level,start_estimated:true,
    last:latest.s,end_soc:prev,gaps,location:recognized?'home':'unknown',location_source:recognized?'zone':'unknown',
    quote:{grid_kwh:grid,euros:priced?grid*rate:null,energy_source:'estimated'},
    readonly_bridge:true,fragment_count:fragments.length,provisional:true};
  // Only fold the exact imports attested above, without mutating the response.
  // This also prevents the legacy edit form from pricing one fragment twice.
  const historyView=r.history.filter(v=>!fragments.includes(v));
  return {...data,forecast:null,analysis:null,report:{...r,history:historyView,live,last_soc:prev,last_source:latest.s,
    last_received:new Date(latest.at).toISOString(),state:delayed?'stale':'charging',
    tracking:delayed?'delayed':'charging'}};
}
async function garagePrivateConfig(path){
  if(typeof path!=='string')return path;
  if(garageDeclaration!==undefined)return garageDeclaration;
  garageDeclaration=null;
  if(path.length>96||!/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(path))return;
  const result=await runtime.call({type:'lovelace/config',url_path:path});
  if(runtime.signal.aborted)return;
  const cards=result.views.flatMap(v=>(v.sections??[]).flatMap(s=>s.cards??[]));
  const matches=cards.filter(v=>['custom:home-plan-garage-check-card','custom:home-plan-garage-card'].includes(v?.type)&&
    v.vehicle?.entry_id===runtime.entry&&v.vehicle.reconciliation&&typeof v.vehicle.reconciliation==='object');
  if(matches.length===1)garageDeclaration=matches[0].vehicle.reconciliation;
  return garageDeclaration;
}
async function reconcileGarage(data){
  if(!runtime.reconciliation||!runtime.admin||data.can_admin!==true||!runtime.entry||data.entry_id!==runtime.entry||
    runtime.signal.aborted||!data.report||'tracking' in data.report||data.error)return data;
  let timeout;
  try{
    const expires=new Promise((_,reject)=>{timeout=setTimeout(reject,3500)});
    const c=await Promise.race([garagePrivateConfig(runtime.reconciliation),expires]);
    if(!c||runtime.signal.aborted)return data;
    const now=Date.now(),w=garageWindow(data,c,now);
    if(!w)return data;
    const sensors=()=>w.ids.map(id=>runtime.localState(id));
    const states=sensors();
    const signature=rows=>JSON.stringify(rows.map(v=>[v.state,v.last_changed]));
    const key=signature(states);
    let history;
    if(garageSnapshot?.history&&garageSnapshot.key===key&&now-garageSnapshot.at<5*minute){
      history=garageSnapshot.history;
    }else{
      // One small read per change, with a throttle on Recorder failures.
      if(garageSnapshot&&now-garageSnapshot.at<(garageSnapshot.history?15000:minute))return data;
      garageSnapshot={key,at:now,history:null};
      const snapshot=garageSnapshot;
      history=await Promise.race([runtime.call({type:'history/history_during_period',
        entity_ids:w.ids,start_time:new Date(w.begin).toISOString(),end_time:new Date(now).toISOString(),
        no_attributes:true,minimal_response:true,significant_changes_only:false}),expires]);
      if(runtime.signal.aborted||snapshot!==garageSnapshot||key!==signature(sensors()))return data;
      snapshot.history=history;
    }
    return garageProjection(data,c,w,history,states,now)??data;
  }catch{return data}
  finally{clearTimeout(timeout)}
}
