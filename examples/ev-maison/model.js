// Shared presentation model. The isolated demo is the only mode that seeds synthetic data.
const mounted=typeof runtime!=='undefined', connected=mounted&&!runtime.demo;
const DAY=86400000, minute=60000;
let day0=Date.parse(preset.day+'T00:00:00Z');
const iso=t=>new Date(t).toISOString().slice(0,10);
const stamp=(day,time='00:00')=>Date.parse(day+'T'+time+':00Z');
const timeStr=t=>new Date(t).toISOString().slice(11,16);
const dateStr=(t,opts={day:'numeric',month:'short'})=>new Date(t).toLocaleDateString('fr-FR',{...opts,timeZone:'UTC'});
const fmt=(x,n=2)=>Number.isFinite(x)?x.toLocaleString('fr-FR',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';
const money=x=>Number.isFinite(x)?fmt(x)+' €':'—';
const energy=x=>Number.isFinite(x)?fmt(x)+' kWh':'—';
const duration=m=>Math.floor(m/60)?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+' min';
const sum=(rows,f)=>rows.reduce((s,v)=>s+f(v),0);
const place={home:'Domicile',public:'Borne publique',unknown:'Lieu inconnu'};
const modes={daily:['Quotidien','house'],long_distance:['Long trajet','route'],vacation:['Vacances','tree'],manual:['Manuel','hand']};
const cases={
 home:['À la maison','En charge · relevés récents',62,'home','charging'],
 approach:['Préalerte','Trois points avant la cible',77,'home','charging'],
 goal:['Objectif atteint','Fin de charge, câble en place',80,'home','done'],
 pause:['Pause','Câble branché · attente',48,'home','waiting'],
 unplug:['Débranchée','Durée Renault résiduelle masquée',65,'home','unplugged'],
 public:['Borne publique','Tarif domestique désactivé',47,'public','charging'],
 winter:['Retour par temps froid','Après trajet · −4 °C',24,'home','unplugged'],
 recommended:['Recharge conseillée','À domicile depuis 20 min',30,'home','unplugged'],
 low:['Batterie faible','À domicile · câble débranché',15,'home','unplugged'],
 critical:['Batterie critique','Alerte prioritaire',10,'home','unplugged'],
 away:['Absence prolongée','Surveillance à 50 %',43,'home','unplugged'],
 departure:['Départ dans 45 min','Cible de trajet compromise',55,'home','charging'],
 interrupted:['Interruption','Arrêt inattendu, câble en place',51,'home','interrupted'],
 glitch:['Faux 100 %','Variation impossible en 5 minutes',67,'home','glitch'],
 offline:['Renault indisponible','Dernier relevé il y a 45 min',54,'unknown','stale'],
 stop_failure:['Arrêt non confirmé','La charge reste active',83,'home','charging'],
 failure:['Échec simulé','Aucune confirmation du démarrage',37,'home','failed'],
 unlocated:['Lieu à confirmer','Tarif suspendu jusqu’au choix du lieu',42,'unknown','charging']
};
const offers={battery:'Batterie et seuils',charge:'Recharge et objectif',winter:'Froid et stationnement',
 depart:'Départ et autonomie',anomaly:'Anomalies et coupures'};
const alarmGroups={
  'Batterie':{recommended:'Recharge conseillée',low:'Batterie faible',critical:'Batterie critique'},
  'Session':{started:'Début de recharge',interrupted:'Interruption inattendue',finished:'Fin de recharge',unplugged:'Câble retiré'},
  'Objectif':{prealert:'Préalerte',target:'Objectif atteint',override:'Proposer 100 % cette fois'},
  'Vigilance':{cold:'Gel et batterie basse',offline:'Communication perdue en charge'}
};
const alarmTypes=Object.keys(Object.assign({},...Object.values(alarmGroups)));
function base(){
  return {admin:!connected,distances:{},override:false,
    recipients:['mobile_app_iphone_a','mobile_app_iphone_b'],temperatures:['sensor.exterieur'],
    notifySettings:{enabled:true,recipients:['mobile_app_iphone_a'],from:'00:00',until:'00:00',
      types:[...alarmTypes],private:false,temperature:'sensor.exterieur'},
    cfg:{...preset,low:15,critical:10,recommend:30,daily:80,manual:80,long_distance:100,vacation:50,
    pre:77,vacLow:45,winter:true,alerts:Object.keys(offers),notify:true},
    tariffs:[{since:preset.since,rate:preset.rate}], mode:'daily',period:'month',offset:0,compare:true,
    unit:'cash',location:'all',items:[],events:[],unread:false,depart:'',comfort:false,temp:21,plan:false};
}
let S=base();
const rateAt=t=>S.tariffs.filter(x=>x.since<=iso(t)).sort((a,b)=>b.since.localeCompare(a.since))[0]?.rate??null;
const target=()=>S.override?(S.overriddenTarget??100):S.cfg[S.mode];
const threshold=()=>Math.max(1,target()-(S.cfg.daily-S.cfg.pre));
function estimate(a,b,eff=S.cfg.efficiency){
  return S.cfg.capacity*Math.max(0,b-a)/eff;
}
function priced(item){
  if(item.reference)return item;
  const grid=item.kwh??(item.a!=null&&item.b!=null?item.capacity*(item.b-item.a)/item.eff:null);
  const cash=item.ticket??(item.where==='home'&&item.rate!=null&&grid!=null?grid*item.rate:null);
  return {...item,grid,cash,energyKind:grid==null?'Indisponible':item.kwh!=null?'Compteur':'Estimée',
    cashKind:item.ticket!=null?'Justificatif':cash==null?'Non renseigné':item.kwh!=null?'Calculé au compteur':'Estimé'};
}
function seed(){
  // Frozen illustrative records, including earlier periods for comparisons.
  const source=[];
  for(let i=1;i<759;i+=3+(i%5===1?1:0)){
    const when=day0-i*DAY+(10+i%8)*3600000, a=17+(i*19)%37,b=i%9===1?94:80;
    const external=i%11===1||i%13===0, meter=external||i%4===0;
    const grid=meter?+((b-a)*S.cfg.capacity/(76+i%7)).toFixed(2):null;
    const rate=rateAt(when), ticket=external?+(grid*.39+.65).toFixed(2):rate===null?+(estimate(a,b)*.24).toFixed(2):null;
    source.push({id:i,when,a,b,mins:Math.round((b-a)*(external?1.2:5.7)),capacity:S.cfg.capacity,where:external?'public':'home',
      rate:external?null:rate,ticket,kwh:grid,eff:S.cfg.efficiency,partial:false,excluded:false});
  }
  S.items=source;
}
function interval(period=S.period,offset=S.offset){
  const d=new Date(day0),y=d.getUTCFullYear(),m=d.getUTCMonth();
  if(period==='week'){
    const a=day0-((d.getUTCDay()+6)%7)*DAY+7*offset*DAY;
    return [a,a+7*DAY];
  }
  if(period==='year')return [Date.UTC(y+offset,0,1),Date.UTC(y+offset+1,0,1)];
  return [Date.UTC(y,m+offset,1),Date.UTC(y,m+offset+1,1)];
}
function periodName([a,b],period=S.period){
  if(period==='week')return dateStr(a)+' – '+dateStr(b-DAY,{day:'numeric',month:'short',year:'numeric'});
  const name=dateStr(a,period==='year'?{year:'numeric'}:{month:'long',year:'numeric'});
  return name[0].toUpperCase()+name.slice(1);
}
const endTime=x=>x.end??(x.when+x.mins*minute);
function report(period=S.period,offset=S.offset,where=S.location,limit=Infinity){
  const [a,b]=interval(period,offset);
  const end=Math.min(b,day0+DAY,a+limit*DAY);
  const list=S.items.filter(x=>endTime(x)>=a&&endTime(x)<end&&(where==='all'||x.where===where))
    .sort((x,y)=>y.when-x.when).map(priced);
  const selected=list.filter(x=>!x.excluded&&!x.partial);
  const known=selected.filter(x=>x.cash!==null);
  const days=(end-a)/DAY,distanceKey=a+'_'+end;
  const km=S.distances[distanceKey]??(connected?null:Array.from({length:days},(_,i)=>6+Math.abs(Math.round(a/DAY+i)*137)%37).reduce((a,b)=>a+b,0));
  const cash=known.length?sum(known,x=>x.cash):null;
  const grid=selected.some(x=>x.grid!=null)?sum(selected,x=>x.grid??0):null;
  const unknown=selected.length-known.length;
  const incomplete=unknown||selected.some(x=>x.grid==null)||list.some(x=>x.partial&&!x.excluded);
  return {list,selected,days,km,distanceKey,grid,cash,unknown,incomplete,
    per100:where==='all'&&!incomplete&&cash!=null&&km>0?cash*100/km:null,
    measured:sum(selected.filter(x=>x.kwh!=null),x=>x.grid),
    receipts:sum(known.filter(x=>x.ticket!=null),x=>x.cash)};
}
function series(r,period,offset){
  const [a,b]=interval(period,offset);
  const count=period==='year'?12:period==='week'?7:Math.round((b-a)/DAY);
  return Array.from({length:count},(_,i)=>{
    const start=period==='year'?Date.UTC(new Date(a).getUTCFullYear(),i,1):a+i*DAY;
    const list=r.selected.filter(x=>period==='year'?new Date(endTime(x)).getUTCMonth()===i:iso(endTime(x))===iso(start));
    const valid=list.filter(x=>x[S.unit]!=null);
    const value=sum(valid,x=>x[S.unit]);
    return {start,value,n:valid.length,known:sum(valid.filter(x=>S.unit==='cash'?x.ticket!=null:x.kwh!=null),x=>x[S.unit]),
      label:period==='year'?dateStr(start,{month:'short'}):period==='week'?dateStr(start,{weekday:'short'}):i+1};
  });
}
function live(){
  if(connected)return linkedLive();
  const s=S.scene,active=s.status==='charging', uncertain=['glitch','stale'].includes(s.status);
  const hasSession=['charging','done','waiting','interrupted'].includes(s.status);
  const rate=s.where==='home'?rateAt(s.now):null;
  const grid=estimate(s.from,s.soc),rest=estimate(s.soc,target());
  const minutes=active&&s.soc<target()?Math.ceil((target()-s.soc)*60/s.slope):null;
  return {active,uncertain,hasSession,grid,rest,rate,spent:rate==null?null:rate*grid,
    left:rate==null?null:rate*rest,minutes,eta:minutes==null?null:timeStr(s.now+minutes*minute),
    status:({charging:'En charge',done:'Charge terminée',waiting:'En attente',unplugged:'Débranchée',
      interrupted:'Charge interrompue',stale:'Données anciennes',glitch:'Mesure rejetée',failed:'Échec de démarrage'})[s.status]};
}
function notify(code,group,title,body,action=false){
  if(!S.cfg.notify||!S.cfg.alerts.includes(group)||S.events.some(e=>e.key===S.cycle+':'+code))return;
  const opt=S.notifySettings, time=timeStr(S.scene.now);
  const type=code.startsWith('pre')?'prealert':code.startsWith('goal')?'target':
    ({'batterycritique':'critical','batteryfaible':'low','batteryà surveiller':'recommended',winter:'cold',
      start:'started',interrupted:'interrupted',stale:'offline',finished:'finished',unplugged:'unplugged'})[code];
  const inHours=opt.from===opt.until||(opt.from<opt.until?time>=opt.from&&time<opt.until:time>=opt.from||time<opt.until);
  if(!opt.enabled||!opt.recipients.length||!inHours||type&&!opt.types.includes(type))return;
  action=action&&opt.types.includes('override')&&S.cfg.long_distance===100&&!S.override;
  if(opt.private){title='Maison';body='Une information sur la recharge est disponible dans Maison.'}
  S.events.unshift({key:S.cycle+':'+code,group,title,body,action,at:S.scene.now,time,
    recipient:opt.recipients.map(x=>x.replace('mobile_app_','').replaceAll('_',' ')).join(' · ')});
  S.unread=true;
}
function assess(){
  if(connected)return;
  const s=S.scene,c=S.cfg,x=live(),level=s.soc;
  if(x.uncertain){
    notify(s.status,'anomaly',x.status,s.status==='glitch'?'Un saut isolé à 100 % est ignoré. Dernier niveau cohérent conservé.':'Aucune mesure récente depuis 45 min. Estimations suspendues.');
    return;
  }
  if(level<=c.recommend){
    const severity=level<=c.critical?'critique':level<=c.low?'faible':'à surveiller';
    notify('battery'+severity,'battery','Batterie '+severity+' · '+level+' %',s.status==='unplugged'?'Prévoir une recharge.':'Suivre la progression de la charge.');
  }
  if(S.mode==='vacation'&&level<=c.vacLow)notify('vac','battery','Absence prolongée','Le niveau passe sous la réserve de '+c.vacLow+' %.');
  if(c.winter&&s.temp<0&&level<c.recommend)notify('winter','winter','Froid · '+s.temp+' °C','Après le trajet, penser à brancher la voiture.');
  if(s.where==='home'&&s.status==='unplugged'&&level<=c.recommend)notify('cable','charge','Câble débranché','À domicile depuis 20 min avec '+level+' % de batterie.');
  if(x.active||s.status==='done'){
    const canTrip=s.key!=='stop_failure'&&S.mode==='daily'&&s.where==='home'&&c.long_distance>c.daily;
    if(level>=target())notify('goal'+target(),'charge','Objectif de '+target()+' % atteint',x.active?'La charge continue. Aucune coupure automatique.':'La voiture est encore branchée.',canTrip);
    else if(x.active&&level>=threshold())notify('pre'+target(),'charge','Bientôt à '+target()+' %',level+' % de batterie. Objectif estimé à '+x.eta+'.',canTrip);
    else if(x.active)notify('start','charge','Recharge en cours',place[s.where]+' · '+s.from+' % au départ.');
  }
  if(s.status==='interrupted')notify('interrupted','charge','Recharge interrompue','Câble présent. Vérifier la borne.');
  if(s.key==='stop_failure')notify('stop_failed','anomaly','Arrêt non confirmé','La charge continue. Vérifier la borne.');
  if(s.status==='failed')notify('failed','anomaly','Échec de démarrage','Le changement attendu n’a pas été confirmé.');
  if(S.depart&&level<target()){
    const left=(stamp(iso(s.now),S.depart)-s.now)/minute;
    const delta=left<0?left+1440:left;
    if(delta<=60&&(!x.minutes||x.minutes>delta))notify('depart','depart','Départ à '+S.depart,'Le niveau visé risque de ne pas être atteint.');
  }
}
function scenario(k){
  const [, ,soc,where,status]=cases[k];
  S.override=false;S.cycle=(S.cycle||0)+1;
  S.scene={key:k,soc:({recommended:S.cfg.recommend,low:S.cfg.low,critical:S.cfg.critical,approach:S.cfg.pre,goal:S.cfg.daily})[k]??soc,where,status,
    age:k==='offline'?45:k==='glitch'?7:2,now:day0+(17*60+20)*minute,from:20,slope:where==='public'?38:13,temp:k==='winter'?-4:7};
  S.scene.from=Math.max(0,Math.min(20,S.scene.soc-1));
  S.comfort=false;
  S.mode=k==='away'?'vacation':k==='departure'?'long_distance':'daily';
  S.depart=k==='departure'?'18:05':'';
  assess();
}
function partialExample(){
  const item=S.items.find(x=>x.example);
  if(item)return item;
  const entry={id:Math.max(...S.items.map(x=>x.id))+1,example:true,
    when:day0+6*60*minute,firstObserved:day0+6*60*minute,mins:30,a:74,b:80,
    capacity:S.cfg.capacity,eff:S.cfg.efficiency,rate:rateAt(day0),where:'home',
    partial:true,startUnconfirmed:true,excluded:false};
  S.items.unshift(entry);
  return entry;
}
function reset(){
  S=base();seed();scenario('home');
}
if(!connected)reset();
