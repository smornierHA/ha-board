const root=mounted?runtime.root:document;
const surface=mounted?runtime.surface:document.body;
const listen=(type,fn)=>root.addEventListener(type,fn,mounted?{signal:runtime.signal}:undefined);
const $=q=>root.querySelector(q);
const scrollHome=()=>mounted?runtime.scroll():window.scrollTo(0,0);
const panel=$('#panel');
const pages=[['car','Aperçu'],['bolt','Recharge'],['air','Confort'],['chart','Statistiques & coûts']];
let page=mounted?-1:0,drawer='',picked=null,toastTimer,showAll=false;
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const button=(act,body,cls='',attrs='')=>`<button type="button" class="${cls}" data-act="${act}" ${attrs}>${body}</button>`;
const circle=(act,key,label,extra='')=>button(act,icon(key)+extra,'round',`title="${esc(label)}" aria-label="${esc(label)}"`);
const chip=(act,body,active)=>button(act,body,'chip'+(active?' on':''),`aria-pressed="${active}"`);
const pair=(label,value,detail='',key='')=>`<div class="pair">${key?icon(key):''}<div><small>${label}</small><b>${value}</b>${detail?`<small>${detail}</small>`:''}</div></div>`;
const row=(act,key,title,note='',trailing='')=>button(act,`<i>${icon(key)}</i><span>${title}${note?`<small>${note}</small>`:''}</span>${trailing}${icon('next',16)}`,'row');
const title=(t,sub='')=>`<div class="line"><h2>${t}</h2>${sub}</div>`;
const autoImage=()=>`<img class="auto" alt="${esc(S.cfg.variant)}" src="${S.cfg.image}">`;
const tags=(text,tone='')=>`<span class="tag ${tone}">${text}</span>`;
const backHome=()=>button('page:-1',icon('house',22)+'Maison','brand');
function header(){
  if(!S.admin)return `<header class="line">${backHome()}<div class="actions">${tags('Consultation')+(
    connected?circle('refresh','reset','Relire le registre local'):circle('scenes','play','Simulation et scénarios'))}</div></header>`;
  if(connected)return `<header class="line">${backHome()}<div class="actions">${circle('refresh','reset','Relire le registre local')+(S.notifySettings?circle('inbox','bell','Aperçus iPhone'):'')+circle('config','tune','Réglages')}</div></header>`;
  return `<header class="line"><div class="brandline">${backHome()}${page>=0?icon('next',15)+'<span>Véhicule</span>':''}</div>
    <div class="actions">${button('scenes',icon('play',15)+'Simulation','sim','aria-label="Simulation et scénarios"')}
    ${circle('theme',surface.classList.contains('light')?'moon':'sun','Changer de thème')}
    ${circle('inbox','bell','Notifications simulées',S.unread?'<em></em>':'')}
    ${circle('config','tune','Réglages')}</div></header>`;
}
function navigation(){
  return `<nav>${pages.map(([key,label],i)=>button('page:'+i,icon(key,19)+`<span>${i===3?'<span class="short">Coûts</span><span class="long">'+label+'</span>':label}</span>`,
    page===i?'selected':'',page===i?'aria-current="page"':'')).join('')}</nav>`;
}
function meter(){
  const s=S.scene;
  if(s.soc==null)return '<div class="gauge" aria-label="Niveau inconnu"></div>';
  return `<div class="gauge ${live().active?'flow':''}" style="--pct:${s.soc}%;--goal:${target()}%" role="img" aria-label="Batterie ${s.soc} %, objectif ${target()} %"><div></div><i></i></div>`;
}
function badge(){
  const x=live();
  return tags(icon(x.uncertain?'alert':x.active?'bolt':'plug',15)+x.status,x.uncertain?'warn':x.active?'green':'');
}
function alertText(){
  const s=S.scene,c=S.cfg;
  if(connected&&runtime.garage&&(s.parked||live().uncertain))return s.notice;
  if(connected&&live().uncertain)return (s.notice||'Données à vérifier')+'. Estimations suspendues.';
  if(S.override)return 'Cible exceptionnelle à 100 % pour cette session seulement.';
  if(s.key==='stop_failure')return 'Arrêt non confirmé. La charge continue, sans nouvelle tentative.';
  if(s.status==='glitch')return 'Pic à 100 % ignoré. Dernier niveau cohérent conservé, aucun coût ajouté.';
  if(s.status==='stale')return 'Données obsolètes. Estimations suspendues.';
  if(s.key==='departure'&&S.depart&&s.soc<target())return 'Départ à '+S.depart+' · Objectif à vérifier avant de partir.';
  if(s.status==='interrupted')return 'Arrêt inattendu. Le câble est toujours branché.';
  if(s.status==='failed')return 'Démarrage non confirmé. Aucune relance automatique.';
  if(s.temp<0&&s.soc<c.recommend&&c.winter)return 'Froid · Après le trajet, penser à brancher la voiture.';
  if(s.soc<=c.low)return s.soc<=c.critical?'Batterie critique · Prévoir une recharge.':'Batterie faible · Prévoir une recharge.';
  if(S.mode==='vacation'&&s.soc<=c.vacLow)return 'Réserve basse pendant votre absence.';
  if(s.soc<=c.recommend&&!live().active)return 'Recharge conseillée · '+s.soc+' % de batterie.';
  if(s.where==='public')return 'Borne publique · Tarif domestique écarté.';
  if(s.soc>=target())return 'Objectif atteint. '+(live().active?'La recharge continue.':'');
  if(live().active&&s.soc>=threshold())return 'Votre objectif approche · '+(target()-s.soc)+' points restants.';
  return '';
}
function ageLabel(s){
  if(s.age==null)return 'Renault · date inconnue';
  if(s.age<1)return 'Renault · à l’instant';
  return 'Renault · il y a '+(s.age<1440?duration(s.age):Math.floor(s.age/1440)+' j');
}
function costs(){
  if(connected&&runtime.garage)return garageCosts();
  const x=live(),r=report('month',0,'all'),ok=x.hasSession&&!x.uncertain;
  const stats=r.selected.length?(r.incomplete?'Partiel':r.selected.every(v=>v.ticket!=null)?'Justificatifs':r.selected.every(v=>v.kwh==null&&v.ticket==null)?'Estimé':r.selected.every(v=>v.kwh!=null&&v.ticket==null)?'Sur compteur':'Mixte'):'Indisponible';
  const unit=(act,label,value,note)=>button(act,`<span>${label}</span><b>${money(value)}</b><small>${value==null?'Indisponible':note}</small>`);
  return `<section class="summaryCost" aria-label="Coûts de recharge">
    ${unit('details','En cours',ok?x.spent:null,x.measured?'Compteur':x.partial?'Partiel estimé':'Estimé')}
    ${unit('calculator','Reste à '+target()+' %',ok?x.left:null,'Estimé')}
    ${unit('page:3','Ce mois-ci',r.cash,stats)}</section>`;
}
const levelText=s=>s.soc??'—';
const rangeText=s=>connected?s.range??'—':s.soc*2;
const cableText=s=>connected?s.cable:s.status==='unplugged'?'Débranchée':'Branchée';
function garage(){
  const s=S.scene,x=live(),a=alertText();
  return `<section class="evHome">${button('page:0',`<span class="line"><b>${esc(S.cfg.model)}</b>${badge()}</span>
     <span class="homeHero"><span class="left"><strong>${levelText(s)} %</strong><small>${x.uncertain?'Dernier niveau connu':rangeText(s)==='—'?'Autonomie indisponible':'≈ '+rangeText(s)+' km'}</small>
     <span>${modes[S.mode][0]} · ${target()} %</span></span>
     <span class="miniCar">${autoImage()}</span></span>
     ${meter()}<span class="line small"><span>${cableText(s)}${x.eta?' · Cible vers '+x.eta:''}</span>${ageLabel(s)}</span>
     ${a?'<small class="attention">'+a+'</small>':''}
     <span class="go">Voir le véhicule ${icon('next',16)}</span>`,'card tile')}
     ${costs()}</section>
     <section class="shortcuts card">${row('calculator','euro','Simuler une recharge','Choisir le niveau de départ et la cible')+row('page:3','chart','Statistiques et coûts','Historique, graphiques et tarifs')}</section>`;
}
function home(){
  if(mounted)return garage();
  const s=S.scene,x=live(),a=alertText();
  return `<div class="topline"><div><p class="kicker">${dateStr(day0,{weekday:'long',day:'numeric',month:'long'})}</p><h1>Accueil Maison</h1></div></div>
  <div class="homegrid">${button('page:0',`<span class="line"><b>${esc(S.cfg.model)}</b>${badge()}</span>
  <span class="miniCar">${autoImage()}</span><strong>${s.soc} %</strong> <span>${x.uncertain?'Dernier niveau connu':'≈ '+(s.soc*2)+' km'}</span>${meter()}
  <span class="line small">${modes[S.mode][0]} · ${target()} % <span>${x.eta?'Branchée · '+x.eta+' estimé':x.uncertain?'Dernier niveau connu':s.status==='unplugged'?'Câble retiré':'Câble branché'}</span></span>
  ${a?'<small>'+a+'</small>':''}<span class="go">Ouvrir le véhicule ${icon('next',15)}</span>`,'card tile')}
  <div class="card"><p class="kicker">Maison · Démonstration</p><h2>À portée de main</h2>
  ${row('page:1','bolt','Recharge','Cible de '+target()+' %')+row('page:3','chart','Statistiques & coûts','Consommation et historique')+row('inbox','bell','Notifications','Aperçu iPhone')+row('scenes','play','Tester un scénario',cases[s.key][0])}</div></div>`;
}
function hero(){
  const s=S.scene,x=live();
  return `<section class="hero ${x.uncertain?'uncertain':''}"><div class="line"><div class="tag glass">${icon('pin',15)}${place[s.where]}</div>
  <span class="small">${x.uncertain?'Dernier niveau connu':'Autonomie estimée'}</span></div>
  <div class="line level"><strong>${levelText(s)}<sup>%</sup></strong><b>${x.uncertain?'—':rangeText(s)} <small>km</small></b></div>
  <div class="vehicle">${autoImage()}</div>
  <div class="bottom">${meter()}<div class="line"><span>${icon(x.uncertain?'clock':'plug',16)} ${x.uncertain?'À vérifier':cableText(s)}</span><b>Objectif · ${target()} %</b></div></div></section>`;
}
function modesPanel(){
  return `<div class="modes">${Object.entries(modes).map(([v,[label,key]])=>chip('mode:'+v,icon(key,17)+label,S.mode===v)).join('')}</div>
    <p class="muted">${{daily:'Seuil conseillé pour vos trajets du quotidien.',long_distance:connected?'Cible locale. Revenir au quotidien après le trajet.':'Retour au quotidien au départ prévu ou après débranchement.',vacation:'Surveillance de la réserve pendant votre absence.',manual:'Alertes conservées. Aucun pilotage automatique.'}[S.mode]}</p>`;
}
function targetPanel(){
  const c=S.cfg,mode=S.mode;
  if(!S.admin||S.override)return `<section class="card goal">${title('Objectif de charge','<strong id="percent">'+target()+' %</strong>')}
  <div class="fine line">${S.override?'Dérogation pour cette session':modes[mode][0]}<span>Préalerte à ${threshold()} %</span></div>
  <p class="muted">${S.override?'Retour à la cible habituelle en fin de session.':'Modification réservée aux administrateurs.'}</p></section>`;
  const min=mode==='manual'?1:mode==='vacation'?c.vacLow+1:mode==='daily'?c.vacation+1:c.daily;
  const max=mode==='vacation'?c.daily-1:mode==='daily'?c.long_distance:100;
  return `<section class="card goal">${title('Objectif de charge','<strong id="percent">'+target()+' %</strong>')}
    <input id="target" aria-label="Objectif de charge en pourcentage" style="--range:${(target()-min)/Math.max(1,max-min)*100}%" type="range" min="${min}" max="${max}" value="${target()}">
    <div class="line ticks"><small>${min} %</small><small id="pre">Préalerte à ${threshold()} %</small><small>${max} %</small></div>
    ${modesPanel()}${!connected&&S.mode==='long_distance'?row('depart','calendar','Départ',S.depart||'Définir une heure'):''}
    </section>`;
}
function confirmPlace(){
  if(connected&&runtime.garage)return garagePlace();
  if(!S.admin||!live().active||S.scene.where!=='unknown')return '';
  return `<p class="muted">Confirmer le lieu pour cette recharge uniquement. Un tarif à domicile ne s’applique jamais à une borne publique.</p>
    <div class="twocol">${button('place:home','Domicile','soft')+button('place:public','Borne publique','soft')}</div>`;
}
function sessionCard(){
  if(connected&&runtime.garage)return garageSessionCard();
  const s=S.scene,x=live();
  return `<section class="card cost">${title('Cette recharge',button('calculator',icon('euro',15)+'Simuler','text'))}
    ${x.uncertain||!x.hasSession?'<p class="muted">'+(x.uncertain?'Estimation suspendue.':'Aucune charge en cours.')+'</p>':
    `${x.partial?'<p class="notice">Début incomplet. Seule la partie observée est comptée.</p>':''}<div class="twocol">${pair(x.measured?'Coût calculé':'Coût estimé',money(x.spent),energy(x.grid)+(x.measured?' mesurés':' estimés'))+pair('Jusqu’à '+target()+' %',money(x.left),energy(x.rest)+' estimés')}</div>
    <div class="line fine">${x.rate==null?(s.where==='unknown'?'Lieu à confirmer':s.where==='home'?'Aucun tarif applicable':'Prix de la borne non renseigné'):fmt(x.rate,4)+' €/kWh · Rendement '+S.cfg.efficiency+' %'}${button('details','Détail '+icon('next',14),'text')}</div>${confirmPlace()}`}
    </section>`;
}
function overview(){
  const s=S.scene,x=live();
  return `${costs()}<div class="layout"><div class="stack">${hero()}
    <section class="readouts">${pair('Objectif estimé',x.eta??'—',x.minutes?'Dans '+duration(x.minutes):'Pas de prévision','clock')}
    ${pair('Puissance',x.active&&s.slope?fmt(S.cfg.capacity*s.slope/S.cfg.efficiency,1)+' kW':'—','Estimation','bolt')}
    ${pair('Temp. ext.',s.temp==null?'—':s.temp+' °C',connected?s.temp==null?'Indisponible':'Mesure locale':'Simulation','temp')}</section></div>
    <div class="stack">${targetPanel()}${sessionCard()}</div></div>
    <div class="layout below"><section class="card">${title('Véhicule')+row('page:2','air','Confort',S.comfort?'Préconditionnement simulé':'Départ et température')}
    <div class="line fine">${esc(S.cfg.variant)} <span>${connected?s.odometer==null?'Kilométrage indisponible':fmt(s.odometer,0)+' km':'28 640 km · simulés'}</span></div></section>
    <section class="card">${title('Ce mois-ci',button('page:3','Statistiques '+icon('next',14),'text'))}
    ${miniStats()}</section></div>`;
}
function miniStats(){
  const r=report('month',0,'all'),a=series(r,'month',0),max=Math.max(.1,...a.map(v=>v.value));
  return `<div class="spark"><div><strong>${money(r.cash)}</strong><small>${r.selected.length} charges · ${energy(r.grid)}</small></div>
  <div>${a.map(v=>`<i style="height:${Math.max(6,100*v.value/max)}%"></i>`).join('')}</div></div>`;
}
function recharge(){
  const s=S.scene,x=live();
  if(connected||!S.admin)return `${costs()}<div class="layout"><div class="stack"><section class="card">${title('Progression',badge())}
    <div class="line battery"><b>${levelText(s)} %</b><span>${target()} % visés</span></div>${meter()}
    <div class="twocol">${pair('Heure estimée',x.eta||'—',x.minutes?'Dans '+duration(x.minutes):'Prévision indisponible')+pair('Câble',cableText(s),connected&&runtime.garage&&!x.hasSession?'':place[s.where])}</div>
    <p class="muted">${ageLabel(s)}. Objectif local, sans commande du véhicule.</p>
    </section>${sessionCard()}</div><div class="stack">${targetPanel()}${toolsCard()}</div></div>`;
  return `${costs()}<div class="layout"><div class="stack"><section class="card">
   ${title('Progression',badge())}<div class="line battery"><b>${levelText(s)} %</b><span>${target()} % visés</span></div>${meter()}
   <div class="twocol">${pair('Heure estimée',x.eta||'—',x.minutes?'Dans '+duration(x.minutes):'Estimation suspendue')+pair('Câble',x.uncertain?'Inconnu':s.status==='unplugged'?'Retiré':'Branché',place[s.where])}</div>
   <div class="actions wrap">${x.active?button('advance','Avancer de 15 min','primary')+button('scenario:pause','Simuler une pause','soft'):''}
   ${s.status==='waiting'?button('resume','Simuler la reprise','primary'):''}
   ${s.status==='unplugged'||x.uncertain?button('scenario:home','Simuler un branchement','primary'):button('disconnect','Simuler le retrait','soft')}</div>
   <p class="muted">L’objectif déclenche une alerte. L’arrêt automatique à distance n’est pas disponible sur ce profil.</p>
   </section>${sessionCard()}</div><div class="stack">${targetPanel()}
   <section class="card">${row('depart','calendar','Départ programmé',S.depart||'Aucune heure définie')+row('inbox','bell','Notifications iPhone','Aperçu sans envoi')}</section></div></div>`;
}
function comfort(){
  if(!S.admin)return `<section class="card">${title('Confort',tags('Consultation'))}
    <p class="muted">Protection hivernale ${S.cfg.winter?'activée':'désactivée'} · Température extérieure ${S.scene.temp==null?'indisponible':S.scene.temp+' °C'}</p></section>`;
  if(connected)return `<div class="layout"><section class="card">${title('Confort',tags('Indisponible'))}
    <p class="muted">Aucune commande de préconditionnement ni programmation transmise à la voiture.</p></section>
    <section class="card">${title('Protection hivernale')+toggle('winter','Surveillance du froid',S.cfg.winter,'Alerte selon le capteur et les réglages iPhone')}</section></div>`;
  return `<div class="layout"><div class="stack"><section class="card">${title('Préconditionnement',tags('Simulation'))}
  <div class="dial"><div>${icon('air',30)}<strong>${S.temp}°</strong><small>Température visée</small></div></div>
  <div class="line">${button('temp:-1','−','round','aria-label="Diminuer"')}<span>${S.comfort?'Confort en cours · simulé':'Habitacle · 18 °C simulés'}</span>${button('temp:1','+','round','aria-label="Augmenter"')}</div>
  ${button('comfort',S.comfort?'Terminer la simulation':S.temp>=18?'Simuler le préchauffage':'Simuler la climatisation','primary wide')}
  <p class="muted">La compatibilité de la commande de confort reste à vérifier.</p></section></div>
  <div class="stack"><section class="card">${title('Avant le départ')+row('depart','calendar','Heure de départ',S.depart||'Non programmée')}
  ${toggle('plan','Préparer l’habitacle',S.plan,'Simulation 15 min avant le départ')}
  ${row('scenario:departure','clock','Tester un départ imminent','Alerte si la charge est insuffisante')}</section>
  <section class="card">${title('Protection hivernale')+toggle('winter','Alerte de froid',S.cfg.winter,'Température négative et batterie sous '+S.cfg.recommend+' %')+row('scenario:winter','temp','Simuler un retour par −4 °C','Conseil après roulage')}</section></div></div>`;
}
function toggle(k,label,val,note=''){
  return button('toggle:'+k,`<span>${label}<small>${note}</small></span><i class="switch"></i>`,'toggle',`role="switch" aria-checked="${!!val}"`);
}

const periods={week:'Semaine',month:'Mois',year:'Année'};
const tabs=(key,data)=>`<div class="tabs">${Object.entries(data).map(([v,label])=>chip(key+':'+v,label,S[key]===v)).join('')}</div>`;
function chart(r,prev){
  const cur=series(r,S.period,S.offset),old=series(prev,S.period,S.offset-1);
  const max=Math.max(.1,...cur.map(x=>x.value),...old.map(x=>S.compare?x.value:0));
  const unit=S.unit==='cash'?money:energy;
  const total=r[S.unit],before=prev[S.unit],value=picked===null?total:cur[picked]?.value;
  const compare=picked===null?before:old[picked]?.value;
  const has=picked===null?value!=null:!!cur[picked]?.n;
  const delta=has&&compare&&(!r.incomplete&&!prev.incomplete)?100*(value/compare-1):null;
  const dayLabel=(x)=>dateStr(x.start,S.period==='year'?{month:'long',year:'numeric'}:{day:'numeric',month:'long'});
  const selected=picked!==null?cur[picked]:null;
  return `<section class="card chart">${title('Évolution',tabs('unit',{cash:'€',grid:'kWh'}))}
    <div class="line summary"><div><strong>${has?unit(value):'—'}</strong>
      ${S.compare&&delta!=null?tags((delta>0?'+':'')+fmt(delta,1)+' %'):''}</div>
      ${selected?button('clear',dayLabel(selected)+icon('close',14),'text'):tags(S.unit==='cash'?'Dépenses':'Électricité')}</div>
    <div class="fine line"><span>${has?selected?selected.n+' recharge(s)':r.selected.length===1?'1 recharge retenue':r.selected.length+' recharges retenues':'Aucune valeur'}</span>
    ${S.compare?'<span>Précédent · '+(selected&&!old[picked]?.n?'—':unit(compare))+'</span>':''}</div>
    <div class="plot ${S.period}">${cur.map((v,i)=>{
      const height=v.value*100/max,ratio=v.value?v.known/v.value*100:0;
      const label=dayLabel(v)+' · '+(v.n?unit(v.value):'Aucune valeur');
      return button('bar:'+i,`${S.compare?`<i style="height:${(old[i]?.value||0)*100/max}%"></i>`:''}
      <b style="height:${height}%;--known:${ratio}%"></b><small>${cur.length<28||i%5===0?v.label:''}</small>`,picked===i?'focus':'',`aria-label="${label}" title="${label}"`);
    }).join('')}</div>
    <div class="legend"><span>${S.unit==='cash'?'Justificatif':'Compteur'}</span><span>${S.unit==='cash'?'Calculé ou estimé':'Estimation'}</span>${S.compare?'<span>Précédent</span>':''}</div>
    ${toggle('compare','Comparer',S.compare,S.compare?'Période précédente · '+prev.days+' jours, contre '+r.days+' jours':'Afficher la période précédente')}
    </section>`;
}
function displayedMinutes(v){
  if(!v.declaredEnd)return v.mins;
  // Compare absolute instants across DST. Keep the technical interval for
  // editing and respect any later change of the end to another minute.
  const end=Date.parse(v.declaredEnd),start=Date.parse(v.rawStart);
  return end>start&&Math.floor(end/minute)===Math.floor(Date.parse(v.rawEnd)/minute)
    ?Math.max(1,Math.round((end-start)/minute)):v.mins;
}
function historyLine(v){
  const state=v.excluded?'Exclue':v.partial&&v.estimatedStart?'Partielle':v.estimatedStart?'Départ estimé':v.startUnconfirmed?'Début à confirmer':v.startConfirmed?'Début validé':v.terminalMissing?'Fin à vérifier':v.partial?'Partielle':place[v.where];
  const closed=connected&&runtime.garage&&!v.excluded&&!v.partial;
  const label=v.state??((closed?'Terminée · ':'')+state+' · '+duration(displayedMinutes(v)));
  const end=closed&&v.declaredEnd?' · Fin '+(v.approximateEnd?'vers ':'à ')+timeStr(instantLocal(v.declaredEnd)):'';
  return button(v.state?'details':'edit:'+v.id,`<i>${icon(v.where==='home'?'house':'plug')}</i><span>${dateStr(v.when)} · ${timeStr(v.when)}
    <small>${label}${end}</small></span><span>${v.a??'—'} → ${v.b??'—'} %<small>${energy(v.grid)} · ${v.energyKind}</small></span>
    <span>${money(v.cash)}<small>${v.cashKind}</small></span>${icon('next',16)}`,'entry'+(v.excluded||v.partial?' skip':''));
}
function statistics(){
  const r=report(),prev=report(S.period,S.offset-1,S.location,r.days);
  const provisional=connected&&runtime.garage&&!S.offset?garageOpenRow():null;
  const rows=provisional&&(S.location==='all'||provisional.where===S.location)?[provisional,...r.list]:r.list;
  const cap=showAll?rows.length:5;
  return `<section class="toolbar card"><div class="line">${tabs('period',periods)}
  <div class="range">${circle('move:-1','back','Période précédente')}<b>${periodName(interval())}</b>${button('move:1',icon('next'),'round','aria-label="Période suivante" '+(!S.offset?'disabled':''))}</div></div>
  ${tabs('location',{all:'Tous',home:'Domicile',public:'Bornes',unknown:'Inconnu'})}</section>
  <div class="layout stats"><div class="stack">${chart(r,prev)}
  <section class="card">${title('Cumuls',tags(connected&&runtime.garage?'Recharges terminées':S.offset?'Période passée':'À ce jour'))}
  ${connected&&runtime.garage&&S.period==='month'&&!S.offset&&S.location==='all'?'<p class="muted">'+garageMonthInfo(garageMonth(live()))+'</p>':''}
  <div class="twocol">${pair('Énergie',energy(r.grid),r.grid!=null?energy(r.measured)+' au compteur':'')+pair('Dépenses connues',money(r.cash),r.cash!=null?money(r.receipts)+' sur justificatifs':'')}
  ${pair('Coût aux 100 km',money(r.per100),r.per100==null?(!r.km?'Distance indisponible':'Données incomplètes ou filtrées'):fmt(r.km,0)+' km '+(S.distances[r.distanceKey]?'saisis':'simulés')+' · '+(r.selected.some(x=>x.ticket==null&&x.kwh==null)?'Estimé':'Calculé'))+pair('Coût moyen',money(r.cash==null||r.unknown?null:r.cash/r.selected.length),'Par recharge')}</div>
  ${S.location==='all'?row('distance','route','Distance parcourue','Renseigner les kilomètres de la période') :''}
  ${r.incomplete?`<p class="notice">${r.unknown?r.unknown+' coût(s) à compléter. ':''}Les sessions partielles sont hors cumul.</p>`:''}
  <div class="fine line">${r.grid!=null?energy(r.grid-r.measured)+' estimés':'Énergie inconnue'} <span>${r.cash!=null?money(r.cash-r.receipts)+' calculés ou estimés':''}</span></div></section>
  </div><div class="stack">${sessionCard()}${toolsCard()}
  <section class="card">${title('Répartition',icon('layers'))}${Object.entries(place).map(([key,label])=>{
    const a=r.selected.filter(x=>x.where===key),b=a.filter(x=>x.cash!=null);
    if(!a.length)return '';
    return `<div class="breakdown"><span>${label} · ${a.length}</span><span>${energy(a.some(v=>v.grid!=null)?sum(a,v=>v.grid??0):null)}</span><b>${money(b.length?sum(b,v=>v.cash):null)}</b></div>`;
  }).join('')||'<p class="muted">Aucune recharge retenue.</p>'}
  ${row('rates','euro','Tarifs et rendement',fmt(S.cfg.capacity,1)+' kWh utiles · '+S.cfg.efficiency+' %')}</section>
  <section class="card">${title('Batterie')}${connected?'<p class="muted">Courbe d’autonomie indisponible.</p>':row('range','gauge','Évolution de l’autonomie','Exemple sur sept jours')}<small>Santé de la batterie (SOH) indisponible.</small></section></div></div>
  <section class="card below">${title('Historique',S.admin?button('add',icon('plus',17)+'Ajouter','soft'):'')}
  ${connected&&S.scene.historyIncomplete?'<p class="notice">Historique incomplet. Vérifier les sessions partielles et les éventuelles lacunes avant de comparer les périodes.</p>':''}
  <p class="muted">${rows.length} ${rows.length>1?'sessions':'session'} · Ouvrir une ligne pour la consulter. ${connected&&runtime.garage?'Les statistiques excluent les charges en cours, partielles ou écartées. Le cumul provisoire de l’aperçu inclut la recharge en cours si son coût est connu et son dernier relevé date de ce mois.':'Les cumuls excluent les charges en cours, partielles ou écartées.'}</p>
  ${rows.slice(0,cap).map(historyLine).join('')||'<p>Aucun enregistrement pour cette période.</p>'}
  ${rows.length>5?button('more',showAll?'Réduire':'Voir les '+rows.length+' sessions','soft wide'):''}</section>`;
}
function render(){
  if(mounted)runtime.showPlan(page<0);
  if(connected&&syncView())return;
  if(connected&&runtime.garage)return renderGarage();
  const s=S.scene,a=alertText();
  $('#app').innerHTML=(mounted&&(page<0&&connected)?'':header())+(page<0?home():`<div class="topline line"><div>
    <p class="kicker">${page===0?'Mon véhicule':page===3&&!connected?'Historique simulé':esc(S.cfg.model)}</p>
    <h1>${page===0?esc(S.cfg.model):pages[page][1]}</h1></div>
    <div class="status">${badge()}<small>${icon('clock',13)} ${ageLabel(s)}</small></div></div>
    ${navigation()}${S.supervisionError?'<p role="status" class="notice">Prévisions et alertes indisponibles. Le registre de recharge reste accessible.</p>':''}${a?button(connected||!S.admin?'details':'inbox',icon('alert',17)+'<span>'+a+'</span>'+icon('next',16),'notice'):''}
    ${[overview,recharge,comfort,statistics][page]()}`)
    +(mounted&&page<0?'':connected?'<footer>Maison · Registre local · Aucune commande véhicule</footer>':`<footer><span>Maquette ${mounted?'0.5.0':'0.3.1'} · Données simulées</span>${button('scenes','Tester un scénario '+icon('next',14),'text')}</footer>`);
}
function toast(message){
  const t=$('#toast');clearTimeout(toastTimer);t.textContent=message;t.hidden=false;
  toastTimer=setTimeout(()=>t.hidden=true,3200);
}
function dismiss(){drawer='';panel.close()}
function openPanel(k,heading,body){
  drawer=k;
  panel.innerHTML=`<div class="panelHead line"><h2 id="heading">${heading}</h2>${circle('close','close','Fermer')}</div>
  <div class="panelBody">${body}</div>`;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
const field=(name,label,value,min=0,max=100,step=1,optional=false)=>`<label>${label}<input type="number" inputmode="${step===1?'numeric':'decimal'}" name="${name}" min="${min}" max="${max}" step="${step}" value="${value??''}" ${optional?'':'required'}></label>`;
const dateField=(name,label,value,type='date')=>`<label>${label}<input type="${type}" name="${name}" required value="${value}"></label>`;
const submit=label=>`<p class="error" role="alert"></p><button class="primary wide">${label}</button>`;
function settings(){
  const c=S.cfg;
  openPanel('config','Réglages',`${row('calculator','bolt','Simuler un coût','Départ et cible libres')+row('rates','euro','Tarifs et rendement','Prix du kWh et capacité utile')+(S.notifySettings?row('notifications','bell','Notifications iPhone',alertStatus()):'')}
  <form id="settings"><h3>Seuils de batterie (%)</h3><div class="fields">
  ${Object.entries({recommend:'Recharge conseillée',low:'Batterie faible',critical:'Batterie critique',pre:'Préalerte quotidienne',daily:'Quotidien',manual:'Manuel',long_distance:'Long trajet',vacation:'Vacances',vacLow:'Alerte vacances'}).map(([k,label])=>field(k,label,c[k],1)).join('')}</div>
  <p class="muted">La préalerte des autres modes conserve l’écart choisi pour le quotidien.</p>
  ${submit('Appliquer les seuils')}</form>${toggle('winter','Protection hivernale',c.winter)}
  ${connected?'':row('scenes','play','Changer de scénario',cases[S.scene.key][0])}
  <p class="muted">${connected?'Réglages de ce véhicule uniquement. Aucun tarif général ne change.':'Toutes les modifications restent dans cette démonstration jusqu’à la fermeture ou l’actualisation de la page.'}</p>`);
}
function rates(index){
  const c=S.cfg,v=S.tariffs[index]||{since:iso(day0),rate:rateAt(day0)??preset.rate??null};
  if(!S.admin)return openPanel('rates','Tarifs et rendement',`<p class="muted">${fmt(c.capacity,1)} kWh utiles · ${c.efficiency} % de rendement estimé</p>
  ${S.tariffs.map(r=>`<div class="line fine">${dateStr(stamp(r.since),{day:'numeric',month:'long',year:'numeric'})}<b>${fmt(r.rate,4)} €/kWh</b></div>`).join('')||'Aucun tarif enregistré.'}
  ${row('calculator','bolt','Simuler une recharge')}`);
  openPanel('rates','Tarifs et rendement',`<p class="muted">Prix TTC à domicile. Les anciennes sessions gardent le tarif, la capacité et le rendement utilisés lors de leur création.</p>
  ${row('calculator','bolt','Simuler une recharge','Pourcentages de départ et d’arrivée')}
  <div class="price">${pair('Actuellement',rateAt(day0)==null?'—':fmt(rateAt(day0),4)+' €/kWh','Tarif de base')+pair('20 → 80 %',rateAt(day0)==null?'—':money(estimate(20,80)*rateAt(day0)),energy(estimate(20,80))+' estimés')}</div>
  <form id="rateForm" data-index="${index??''}"><h3>${index!=null?'Modifier le tarif':'Nouveau tarif'}</h3>
  <div class="fields">${dateField('since','Date d’effet',v.since)+field('rate','Prix TTC (€/kWh)',v.rate,0,20,.0001)}</div>
  ${submit(index!=null?'Modifier':'Enregistrer le tarif')}</form>
  ${S.tariffs.map((r,i)=>row('rate:'+i,'calendar',dateStr(stamp(r.since),{day:'numeric',month:'long',year:'numeric'}),fmt(r.rate,4)+' €/kWh')).join('')}
  ${S.tariffs.length>1&&index!=null?button('remove:'+index,'Retirer ce tarif','soft wide'):''}
  <form id="effForm"><h3>Hypothèses de calcul</h3><div class="fields">
  ${field('efficiency','Rendement (%)',c.efficiency,1,100)+field('capacity','Capacité utile (kWh)',c.capacity,1,300,.1)}</div>
  <p class="muted">Énergie estimée au compteur = capacité utile × gain de batterie en points ÷ rendement en pourcentage.</p>
  ${submit('Actualiser les estimations')}</form>`);
}
function calculator(from=20,to=target()>20?target():80){
  const c=S.cfg;
  openPanel('calculator','Simulateur de coût',`<p class="muted">À domicile · ${fmt(c.capacity,1)} kWh utiles · ${c.efficiency} % de rendement</p>
  <div class="fields">${field('from','Départ (%)',from,0,99)+field('to','Arrivée (%)',to,1,100)}</div>
  <div class="presets">${button('example:0','0 → 100 %','soft')+button('example:20','20 → 80 %','soft')+button('example:30','30 → 80 %','soft')}</div>
  <div class="estimate" aria-live="polite"></div>
  ${row('rates','tune','Tarif et rendement',rateAt(day0)==null?'Aucun tarif à cette date':fmt(rateAt(day0),4)+' €/kWh TTC')}
  <small>Estimation uniquement. Aucun ajout à l’historique.</small>`);
  simulate();
}
function simulate(){
  const start=$('#panel [name=from]'),end=$('#panel [name=to]'),out=$('.estimate');
  const a=start.valueAsNumber,b=end.valueAsNumber;
  if(!start.validity.valid||!end.validity.valid||!(b>a)){
    out.innerHTML='<p class="error">Choisir deux niveaux entiers de 0 à 100 %, avec une arrivée supérieure au départ.</p>';return;
  }
  const grid=estimate(a,b),rate=rateAt(day0),stored=S.cfg.capacity*(b-a)/100;
  out.innerHTML=`<div class="line"><div>${a} → ${b} %<small>Coût estimé TTC</small></div><strong>${rate==null?'—':money(rate*grid)}</strong></div>
    <div class="twocol">${pair('À la prise',energy(grid),'Estimation')+pair('Stockés',energy(stored),'Estimation')}</div>
    <small>${energy(grid-stored)} de pertes estimées</small>`;
}
function toolsCard(){
  return `<section class="card tools">
    ${row('diagnostic','chart','Diagnostic de recharge',!connected?'Relevés simulés et fréquence':S.supervisionError?'Analyse indisponible':S.diagnostic?S.diagnostic.live?'Session en cours':'Dernière session':'Aucune session analysable')}
    ${S.admin&&S.notifySettings?row('notifications','bell','Notifications iPhone','Destinataires, horaires et alertes'):''}
    ${!connected&&S.admin?row('partial','clock','Compléter un début manquant','Essayer sur une session après stationnement'):''}
  </section>`;
}
function distanceForm(){
  const r=report();
  openPanel('distance','Distance parcourue',`<p class="muted">${periodName(interval())} · Toutes les bornes</p>
  <form id="distanceForm">${field('km','Distance sur la période (km)',S.distances[r.distanceKey],.1,1000000,.1,true)}
    <p class="muted">Renseigner la différence entre les relevés kilométriques du début et de la fin de la période. Le résultat suppose que toutes les dépenses sont connues.</p>
    <p class="muted">Valeur locale pour ce calcul uniquement. Un champ vide annule la saisie.</p>${submit('Calculer le coût aux 100 km')}</form>`);
}
function demoDiagnostic(){
  const x=live(),s=S.scene;
  if(!x.hasSession||x.uncertain)return null;
  const duration_min=Math.round((s.soc-s.from)*60/s.slope),count=Math.max(2,Math.round(duration_min/5));
  const points=Array.from({length:count+1},(_,i)=>({at:s.now-(count-i)*duration_min/count*minute,soc:Math.round(s.from+(s.soc-s.from)*i/count)}));
  return {start:points[0].at,end:s.now,start_soc:s.from,end_soc:s.soc,live:x.active,points,
    samples:points.length,median_min:duration_min/count,max_gap_min:Math.ceil(duration_min/count),gaps:0,losses:0,delayed:0,
    lag_seconds:s.age*60,grid_kwh:x.grid,euros:x.spent,energy_source:'estimated',cost_source:'estimated',location:s.where,duration_min};
}
function instantLocal(v){return v==null?null:typeof v==='number'?v:civil(Date.parse(v))}
function timed(v){const t=instantLocal(v);return Number.isFinite(t)?dateStr(t)+' · '+timeStr(t):'—'}
function diagnostic(){
  const a=connected?S.diagnostic:demoDiagnostic();
  if(S.supervisionError)return openPanel('diagnostic','Diagnostic de recharge','<p class="muted">Analyse temporairement indisponible. Le registre reste accessible dans les statistiques.</p>');
  if(!a)return openPanel('diagnostic','Diagnostic de recharge','<p class="muted">Aucune session analysable. Le diagnostic affichera les horaires, la progression et les écarts entre remontées dès que les relevés seront disponibles.</p>');
  const declared=connected&&runtime.garage&&!a.live?garageConfirmedRow():null;
  const elapsed=declared&&Date.parse(declared.rawEnd)===Date.parse(a.end)&&declared.b===a.end_soc?
    displayedMinutes(declared):a.duration_min;
  const pts=(a.points||[]).map(p=>({t:instantLocal(p.at),v:p.soc})).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.v));
  const span=pts.length>1?pts.at(-1).t-pts[0].t:0;
  const mins=v=>v==null?'—':fmt(v,1)+' min';
  const date=t=>t==null?'—':timeStr(t);
  const x=p=>12+Math.round(296*(p.t-pts[0].t)/span),y=p=>112-p.v;
  const graph=span>0?`<div class="trend"><svg viewBox="0 0 320 124" role="img" aria-label="Progression du niveau de batterie selon les heures de relevé">
    <path d="M12 12H308M12 62H308M12 112H308" stroke="var(--line)"/>
    <polyline fill="none" points="${pts.map(p=>x(p)+','+y(p)).join(' ')}" stroke="var(--green)" stroke-width="2.5" stroke-dasharray="${a.gaps?'4 5':'none'}"/>
    ${pts.map(p=>`<circle cx="${x(p)}" cy="${y(p)}" r="2.4" fill="var(--green)"><title>${date(p.t)} · ${p.v} %</title></circle>`).join('')}</svg>
    <div class="line"><small>${date(pts[0].t)}</small><small>${a.samples} relevés</small><small>${date(pts.at(-1).t)}</small></div></div>`:'<p class="muted">Relevés insuffisants pour tracer une évolution.</p>';
  openPanel('diagnostic','Diagnostic de recharge',`<div class="line fine">${tags(a.live?'En cours':'Dernière recharge','green')}${tags(connected?'Collecte locale':'Simulation')}</div>
    <div class="twocol">${pair('Début retenu',(a.start_soc??'—')+' %',timed(a.start))+pair(a.live?'Dernier niveau':'Fin',(a.end_soc??'—')+' %',timed(a.end))}</div>${graph}
    ${a.partial||a.gaps||a.losses||a.delayed?'<p class="notice">Session à vérifier. Les relevés manquants ne sont pas reconstitués.</p>':''}
    <div class="twocol">${pair('Durée retenue',elapsed==null?'—':duration(Math.round(elapsed)),place[a.location]??'Lieu inconnu')+pair('Délai de réception',a.lag_seconds==null?'—':fmt(a.lag_seconds,0)+' s','Médiane des relevés')}
      ${pair('Intervalle médian',mins(a.median_min),'Entre les relevés')+pair('Plus grand écart',mins(a.max_gap_min),'Entre les relevés')}
      ${pair('Lacunes possibles',a.gaps??'—')+pair('Champs indisponibles',a.losses??'—')}
      ${pair('À la prise',energy(a.grid_kwh),a.grid_kwh==null?'Indisponible':a.energy_source==='meter'?'Mesure compteur':'Estimation')+pair('Coût',money(a.euros),a.euros==null?'Indisponible':a.cost_source==='receipt'?'Justificatif':a.cost_source==='meter'?'Calcul sur compteur':'Estimation')}
    </div>
    <div class="line fine">Remontées tardives ou incohérentes <b>${a.delayed??'—'}</b></div>
    ${pts.length?`<details><summary>Relevés de batterie</summary>${pts.map(p=>`<div class="line fine">${timed(p.t)}<b>${p.v} %</b></div>`).join('')}</details>`:''}
    <p class="muted">Un long intervalle peut aussi correspondre à un véhicule silencieux. Le rendement reste estimatif sans mesure à la prise.</p>`);
}
function originalRecord(v){
  const original=v.original||v.revisions?.[0];
  if(!original)return '';
  const src=original.start!=null?{a:original.start_soc,b:original.end_soc,when:original.start,end:original.end,
    where:original.location,kwh:original.metered_kwh,ticket:original.receipt_eur,partial:original.partial}:original;
  return `<details class="original"><summary>Consulter les données d’origine</summary><div class="twocol">
  ${pair('Début',(src.a??'—')+' %',timed(src.when))+pair('Fin',(src.b??'—')+' %',timed(src.end??endTime(src)))}
  ${pair('Compteur',energy(src.kwh),place[src.where])+pair('Justificatif',money(src.ticket),src.partial?'Partielle':'Complète')}</div></details>`;
}
function editor(id){
  const item=S.items.find(x=>x.id===id);
  const v=item||(connected&&runtime.garage?{when:day0,where:'unknown'}:
    {when:connected?Math.floor((S.scene.now-180*minute)/minute)*minute:day0+8*60*minute,mins:180,a:25,b:65,where:'home'});
  const x=item?priced(item):null;
  const heading=`<div class="line fine">${timed(v.when)} · ${timed(endTime(v))}</div><div class="line fine"><b>${v.a??'—'} → ${v.b??'—'} %</b> ${place[v.where]}</div>
    ${v.estimatedStart?'<p class="muted">Niveau de départ estimé. Premier relevé de charge à '+timeStr(v.firstObserved)+'.</p>':''}
    ${v.declaredEnd?'<p class="muted">Fin confirmée manuellement le '+timed(v.declaredEnd)+(v.approximateEnd?' environ':'')+'.</p>':''}
    ${v.lastObserved?'<p class="muted">Dernier relevé Renault le '+timed(v.lastObserved)+' · '+esc(v.observedEnd??'—')+' %.</p>':''}
    ${v.gaps?'<p class="muted">Certains relevés intermédiaires sont manquants.</p>':''}`;
  if(!S.admin)return openPanel('edit','Détail de la recharge',`${heading}<div class="price">${pair(x.energyKind,energy(x.grid),duration(displayedMinutes(v)))+pair(x.cashKind,money(x.cash),v.excluded?'Exclue':v.partial?'Partielle':'Retenue')}</div>${originalRecord(v)}`);
  openPanel('edit',item?'Détail de la recharge':'Ajouter une recharge',`${x?`<div class="price">${pair(x.energyKind,energy(x.grid),duration(displayedMinutes(v)))+pair(x.cashKind,money(x.cash),v.rate!=null?fmt(v.rate,4)+' €/kWh':place[v.where])}</div>
    <p class="muted">${v.eff} % de rendement · ${fmt(v.capacity,1)} kWh utiles · ${v.excluded?'Exclue':v.partial?'Partielle':'Retenue'} · Révision ${v.revision??((v.revisions?.length||0)+1)}</p>`:''}
  ${item?heading:''}${originalRecord(v)}
  ${v.startUnconfirmed?`<p class="notice">Début non observé. Premier relevé le ${timed(v.firstObserved)} · ${v.original?.start_soc??v.revisions?.[0]?.a??v.a??'—'} %. Vérifiez le début réel avant de valider la session.</p>`:''}
  ${v.terminalMissing?'<p class="notice">Niveau final non confirmé. Renseignez la valeur vérifiée pour retenir cette session.</p>':''}
  <form id="entryForm" data-index="${id??''}"><div class="fields">
  ${dateField('date','Date',iso(v.when))+dateField('time','Début',v.mins==null?'':timeStr(v.when),'time')}
  ${v.startUnconfirmed?`<label>Fin conservée<b class="fixedEnd">${timed(endTime(v))}</b></label>`:field('mins','Durée (min)',v.mins,1,4320)}<fieldset class="places"><legend>Lieu de recharge</legend>${Object.entries(place).map(([k,n])=>`<label><input type="radio" name="where" value="${k}" ${k===v.where?'checked':''}><span>${n}</span></label>`).join('')}</fieldset>
  ${field('a','Départ (%)',v.a,0,100,.1,!!v.partial)+field('b','Arrivée (%)',v.b,0,100,.1,!!v.partial)+field('kwh','Compteur (kWh)',v.kwh,.01,500,.01,true)+field('ticket','Montant payé (€)',v.ticket,0,1000,.01,true)}
  </div><p class="muted">Laisser le compteur ou le montant vide pour estimer. Hors domicile, le prix reste inconnu sans justificatif.</p>
  ${v.startUnconfirmed||v.terminalMissing?'<label class="check"><input type="checkbox" name="verified">J’ai vérifié les horaires et les niveaux. Valider cette session.</label><small>Sans confirmation, elle reste partielle et hors cumul.</small>':`<label class="check"><input type="checkbox" name="partial" ${v.partial?'checked':''}>Session incomplète</label>`}
  ${submit('Enregistrer la session')}</form>${item?button('exclude:'+id,v.excluded?'Réintégrer dans les cumuls':'Exclure des cumuls','soft wide'):''}
  ${v.revisions?.length?button('undo:'+id,'Rétablir la version précédente','soft wide'):''}`);
}

function alertStatus(){
  const o=S.notifySettings,d=S.delivery;
  if(S.supervisionError)return 'Supervision indisponible';
  if(!o?.enabled)return 'Alertes désactivées';
  if(!d?.enabled)return 'Aperçus locaux uniquement';
  return o.recipients.length&&o.recipients.every(x=>d.approved.includes(x)&&S.recipients.includes(x))?
    'Envoi configuré · '+o.types.length+' alertes':'Vérifier les destinataires';
}
function lastSubmission(){
  const d=S.delivery;
  if(!d||!Number.isInteger(d.accepted)||!Number.isInteger(d.failed)||!(d.accepted+d.failed))return '';
  return `<p class="muted">Dernier lot · ${d.accepted} accepté(s) par HA, ${d.failed} échec(s). Réception sur le téléphone non vérifiée.</p>`;
}
function inbox(){
  S.unread=false;render();
  const messages=connected?(S.alerts?.queue||[]).map(e=>({
    time:timed(e.created),recipient:e.recipient?.replace('mobile_app_','').replaceAll('_',' '),
    title:e.payload?.title,body:e.payload?.message,
    action:!!S.alerts.offer&&e.payload?.data?.actions?.[0]?.action===S.alerts.offer&&Date.now()-Date.parse(e.created)<5*minute
  })):S.events;
  openPanel('inbox','Aperçus iPhone',`<p class="muted">${S.delivery?'Ces aperçus ne confirment pas la réception sur le téléphone.':'Aperçus locaux · Aucun envoi réel.'} Une dérogation ne modifie que l’objectif de la recharge en cours.</p>
    ${lastSubmission()+row('notifications','tune','Gérer les alertes',alertStatus())}
    ${messages.map(e=>`<article class="push"><div class="line"><span>${icon('house',15)} Maison</span><small>${esc(e.time)}</small></div>
      <b>${esc(e.title)}</b><p>${esc(e.body)}</p><small>${esc(e.recipient||'')}</small>
      ${e.action&&(connected||e.key.startsWith(S.cycle+':')&&S.scene.now-e.at<5*minute)&&S.mode==='daily'&&S.scene.where==='home'&&live().active&&!live().session?.readonly_bridge&&!S.override?button('trip','Viser 100 % cette fois','primary wide'):''}</article>`).join('')||'<p>Aucune alerte.</p>'}
    ${connected?'':button('scenes','Autre scénario','soft wide')}`);
}
function notifConfig(){
  const o=S.notifySettings,d=S.delivery;
  if(!o||!S.admin)return;
  const switchInput=(name,value,label,selected,hint='',kind='checkbox')=>`<label class="choice">
    <input type="${kind}" name="${name}" value="${esc(value)}" ${selected?'checked':''}>
    <span>${esc(label)}${hint?'<small>'+esc(hint)+'</small>':''}</span><i class="switch"></i></label>`;
  const thresholds={recommended:S.cfg.recommend,low:S.cfg.low,critical:S.cfg.critical,prealert:threshold(),target:target()};
  const missing=o.recipients.filter(x=>!S.recipients.includes(x));
  openPanel('notifications','Notifications iPhone',`<form id="alertsForm">
  <div class="pushSample"><div class="line"><b>${icon('bell',17)} Maison</b>${tags(d?'Exemple':'Sans envoi','green')}</div>
    <p>${o.private?'Une information sur la recharge est disponible dans Maison.':'Bientôt à '+target()+' % · '+threshold()+' % de batterie.'}</p>
    <small>Exemple sur écran verrouillé</small></div>
  ${d?'<p class="muted" role="status">'+alertStatus()+'</p>'+lastSubmission():''}
  ${toggle('notify',d?'Préparer les alertes':'Aperçus iPhone',o.enabled,d?'Conserver les aperçus dans Maison':'Activer la préparation des alertes')}
  ${d?switchInput('delivery','1','Envoyer sur les appareils confirmés',d.enabled,
    'Enregistrer pour appliquer ce choix aux prochaines alertes. Aucun aperçu passé ne sera renvoyé.') :''}
  ${switchInput('private','1','Masquer les détails',o.private,d?'Message discret. La dérogation reste accessible dans Maison uniquement.':'Message discret sur l’écran verrouillé')}
  <h3>Destinataires</h3>
  ${S.recipients.map(x=>switchInput('recipient',x,x.replace('mobile_app_','').replaceAll('_',' ').replace(/^iphone /,'iPhone '),o.recipients.includes(x),
    d?d.approved.includes(x)?'Appareil confirmé':'Aperçu uniquement · Réception à confirmer':'')).join('')||'<small>Aucun appareil mobile disponible.</small>'}
  ${missing.length?'<p class="notice">Un destinataire est indisponible. Vérifiez la sélection avant d’enregistrer.</p>':''}
  <h3>Plage autorisée</h3>
  <div class="fields">${dateField('from','De',o.from,'time')+dateField('until','À',o.until,'time')}</div>
  <div class="presets">${button('hours:all','24 h / 24','soft')+button('hours:day','7 h – 22 h','soft')+button('hours:night','22 h – 7 h','soft')}</div>
  <small>Heure de Maison. Deux horaires identiques autorisent les alertes 24 h sur 24. La plage vaut aussi pour les alertes critiques.</small>
  ${Object.entries(alarmGroups).map(([name,group])=>`<h3>${name}</h3>${Object.entries(group).map(([code,n])=>switchInput('type',code,n+(thresholds[code]?' · '+thresholds[code]+' %':''),o.types.includes(code))).join('')}`).join('')}
  <h3>Température extérieure</h3>
  <small>${S.cfg.winter?'Choisir le capteur utilisé pour le risque de gel.':'Protection hivernale désactivée dans les réglages.'}</small>
  ${switchInput('temperature','','Aucun capteur',!o.temperature,'Alerte de gel indisponible','radio')}
  ${S.temperatures.map(x=>switchInput('temperature',x,x.replace('sensor.','').replaceAll('_',' '),x===o.temperature,'°C','radio')).join('')}
  ${submit('Enregistrer les alertes')}</form>
  ${button('inbox','Voir les aperçus','soft wide')}`);
}
function rangeInfo(){
  const v=[154,138,121,99,82,61,S.scene.soc*2];
  openPanel('range','Autonomie estimée',`<p class="muted">Sept jours fictifs. L’autonomie varie aussi avec la conduite et la température.</p>
    ${v.map((n,i)=>`<div class="autoline">${dateStr(day0-(6-i)*DAY)} <b>${n} km</b><div style="width:${n/2}%"></div></div>`).join('')}`);
}
function conflict(v){
  return !v.excluded&&S.items.some(x=>x.id!==v.id&&!x.excluded&&x.when<endTime(v)&&v.when<endTime(x));
}
function saveEntry(v){
  const pos=S.items.findIndex(x=>x.id===v.id);
  if(connected){queueEntry(v,S.items[pos]);return}
  if(pos===-1)S.items.push(v);
  else{
    const {revisions=[],...old}=S.items[pos];
    S.items[pos]={...v,revisions:[...revisions,old]};
  }
  S.location='all';picked=null;
  const d=new Date(endTime(v)),t=new Date(day0);
  S.offset=S.period==='week'?Math.floor((endTime(v)-interval('week',0)[0])/(DAY*7)):
    (d.getUTCFullYear()-t.getUTCFullYear())*(S.period==='year'?1:12)+(S.period==='month'?d.getUTCMonth()-t.getUTCMonth():0);
  showAll=false;
}
function setMode(mode){
  S.mode=mode;if(mode!=='long_distance')S.depart='';
}
function advance(){
  const s=S.scene;
  const until=S.depart?(stamp(iso(s.now),S.depart)-s.now)/minute:null;
  s.now+=15*minute;
  s.exact=Math.min(100,(s.exact??s.soc)+s.slope/4);s.soc=Math.round(s.exact);
  if(s.soc>=100)s.status='done';
  if(S.depart&&until>0&&until<=30&&S.plan)S.comfort=true;
  if(S.depart&&until>=0&&until<=15){S.depart='';if(S.mode==='long_distance')setMode('daily')}
}
function changeTarget(n){
  const c=S.cfg,key=S.mode,delta=c.daily-c.pre;
  c[key]=n;
  if(key==='daily')c.pre=Math.max(c.recommend+1,n-delta);
}
listen('input',e=>{
  if(drawer==='calculator')return simulate();
  if(drawer==='notifications'&&e.target.name==='private'){
    $('.pushSample p').textContent=e.target.checked?'Une information sur la recharge est disponible dans Maison.':
      'Bientôt à '+target()+' % · '+threshold()+' % de batterie.';
  }
  const t=e.target;if(t.id!=='target')return;
  $('#percent').textContent=t.value+' %';
  $('#pre').textContent='Préalerte à '+Math.max(S.mode==='daily'?S.cfg.recommend+1:1,+t.value-S.cfg.daily+S.cfg.pre)+' %';
  t.style.setProperty('--range',100*(+t.value-t.min)/Math.max(1,t.max-t.min)+'%');
});
listen('change',e=>{
  if(drawer==='notifications'&&e.target.name==='delivery'&&e.target.checked)
    $('#alertsForm [data-act="toggle:notify"]').setAttribute('aria-checked','true');
  if(!S.admin||e.target.id!=='target')return;
  changeTarget(+e.target.value);assess();render();$('#target').focus({preventScroll:true});
});
listen('click',e=>{
  const btn=e.target.closest('[data-act]');if(!btn)return;
  if(connected&&runtime.garage&&btn.dataset.act.startsWith('floor:')){
    runtime.garage.leave();runtime.garage.floor(btn.dataset.act.slice(6));scrollHome();return;
  }
  if(connected&&runtime.garage&&btn.dataset.act==='simulate-rest'){
    if(S.scene.soc!=null&&S.scene.soc<target())return calculator(S.scene.soc,target());
    return calculator();
  }
  if(connected&&btn.dataset.act==='refresh'){refreshVehicle(true);return}
  const [k,v]=btn.dataset.act.split(':'),n=Number(v),s=S.scene;
  if(!S.admin&&!['page','close','theme','reader','scenes','details','calculator','example','rates','range',
    'diagnostic','distance','edit','bar','clear','period','unit','location','move','more'].includes(k)
    &&!(k==='toggle'&&v==='compare'))return;
  switch(k){
    case 'theme':surface.classList.toggle('light');if(mounted)runtime.theme(!surface.classList.contains('light'));break;
    case 'close':return dismiss();
    case 'page':if(btn.closest('.summaryCost')&&n===3){S.period='month';S.offset=0;S.location='all';picked=null}page=n;scrollHome();break;
    case 'config':return settings();
    case 'reader':if(!connected){S.admin=!S.admin;toast(S.admin?'Administration simulée':'Consultation seule')}break;
    case 'diagnostic':return diagnostic();
    case 'distance':return distanceForm();
    case 'partial':{
      if(connected)return;
      const item=partialExample();
      page=3;S.period='month';S.offset=0;S.location='all';picked=null;render();
      return editor(item.id);
    }
    case 'hours':{
      const [a,b]=v==='all'?['00:00','00:00']:v==='day'?['07:00','22:00']:['22:00','07:00'];
      $('#alertsForm [name=from]').value=a;$('#alertsForm [name=until]').value=b;return;
    }
    case 'calculator':return calculator();
    case 'confirm-end':if(connected&&runtime.garage)return garageEndPanel();return;
    case 'example':$('#panel [name=from]').value=n;$('#panel [name=to]').value=n===0?100:80;return simulate();
    case 'notifications':return notifConfig();
    case 'rates':return rates();
    case 'rate':return rates(n);
    case 'remove':S.tariffs.splice(n,1);render();return rates();
    case 'range':return rangeInfo();
    case 'place':{
      if(s.where!=='unknown'||!['home','public'].includes(v))return;
      if(connected&&runtime.garage){
        if(!live().canConfirm||btn.dataset.start!==linked.report.live.start)return;
      }else if(!live().active)return;
      if(!connected){s.where=v;assess();break}
      pendingWrite={op:'place',data:{start:linked.report.live.start,location:v}};break;
    }
    case 'details':{
      if(connected&&runtime.garage)return garageDetails();
      const x=live();
      return openPanel('details','Cette recharge',x.uncertain||!x.hasSession?`<p class="muted">${x.status} · Aucune estimation en cours.</p>`:
        `<div class="price">${pair('Niveau initial',s.from==null?'—':s.from+' %',place[s.where])+pair('Niveau actuel',s.soc+' %',x.status)}</div>
          <div class="twocol">${pair('Stocké',energy(s.from==null?null:S.cfg.capacity*(s.soc-s.from)/100),'Estimation batterie')+pair('Prélevé',energy(x.grid),'Estimation réseau')}
          ${pair('Déjà consommé',money(x.spent),'Coût estimé')+pair('Complément',money(x.left),'Estimation à '+target()+' %')}</div>
          <p class="muted">${x.spent==null||x.left==null?'Prix inconnu. Confirmer le lieu ou saisir un justificatif dans l’historique après la recharge.':'Coût total estimé à la cible · '+money(x.spent+x.left)+' avec '+S.cfg.efficiency+' % de rendement.'}</p>
          ${confirmPlace()}${row('rates','euro','Tarifs et rendement')+row('page:3','chart','Historique et statistiques')}`);
    }
    case 'inbox':return inbox();
    case 'depart':return openPanel('depart','Heure de départ',`<form id="departure">${dateField('time','Prochain départ',S.depart||'08:00','time')}
      <p class="muted">Activer le mode long trajet pour ce départ. Une alerte prévient si la cible semble hors d’atteinte dans l’heure.</p>
      ${submit('Programmer le départ')}</form>${button('cancel','Annuler le départ','soft wide')}`);
    case 'cancel':setMode('daily');break;
    case 'scenes':return openPanel('scenes','Simulation',`${row('reader','hand',S.admin?'Passer en consultation':'Revenir à l’administration','Tester le rôle dans la maquette uniquement')}
      ${S.admin?row('partial','clock','Début de charge à confirmer','Après stationnement · 74 à 80 %'):''}
      ${S.admin?`<p class="muted">Choisir un scénario pour remplacer l’état de la voiture. Les réglages et l’historique de démonstration sont conservés.</p>
      ${Object.entries(cases).map(([key,[label,note]])=>row('scenario:'+key,key===s.key?'check':'play',label,note)).join('')}
      ${button('reset',icon('reset',17)+'Réinitialiser la démo','soft wide')}`:'<p class="muted">Consultation simulée. La modification des données est réservée aux administrateurs.</p>'}`);
    case 'scenario':if(v==='pause'&&!drawer&&live().active){s.status='waiting';s.key='pause'}else{scenario(v);if(page!==1)page=0;scrollHome()}
      toast(cases[v][0]+' · Simulation');break;
    case 'reset':reset();page=0;picked=null;showAll=false;scrollHome();break;
    case 'toggle':
      if(v==='notify'){
        const active=btn.getAttribute('aria-checked')==='true';
        if(active&&S.delivery)$('#alertsForm [name=delivery]').checked=false;
        btn.setAttribute('aria-checked',String(!active));return;
      }
      if(v in offers){S.cfg.alerts=S.cfg.alerts.includes(v)?S.cfg.alerts.filter(x=>x!==v):[...S.cfg.alerts,v]}
      else if(v==='compare'||v==='plan')S[v]=!S[v];
      else S.cfg[v]=!S.cfg[v];
      if(drawer==='notifications')return notifConfig();
      if(drawer==='config'){render();return settings()}
      break;
    case 'mode':setMode(v);assess();break;
    case 'trip':
      if(connected){
        if(!S.alerts?.offer||live().session?.readonly_bridge)return;
        pendingWrite={op:'answer',data:{action:S.alerts.offer}};
      }else{
        S.override=true;toast('Cible temporaire · 100 %');
      }
      page=1;scrollHome();break;
    case 'advance':advance();assess();break;
    case 'resume':s.status='charging';s.key=s.where==='home'?'home':'public';assess();break;
    case 'disconnect':{
      const mins=Math.max(1,Math.round((s.soc-s.from)*60/s.slope));
      const entry={id:Math.max(...S.items.map(x=>x.id))+1,when:s.now-mins*minute,mins,a:s.from,b:s.soc,
        where:s.where,rate:live().rate,kwh:null,ticket:null,eff:S.cfg.efficiency,capacity:S.cfg.capacity,partial:false,excluded:false};
      if(live().hasSession&&s.soc>s.from){
        if(!conflict(entry)){saveEntry(entry);toast('Session simulée ajoutée à l’historique')}
        else toast('Chevauchement · Aucun nouvel ajout');
      }
      if(live().hasSession){
        notify('finished','charge','Fin de recharge',s.soc+' % observés à la fin de la session.');
        notify('unplugged','charge','Câble retiré','Véhicule débranché.');
      }
      S.override=false;s.status='unplugged';s.key='unplug';if(S.mode==='long_distance')setMode('daily');break;
    }
    case 'temp':S.temp=Math.max(16,Math.min(28,S.temp+n));break;
    case 'comfort':S.comfort=!S.comfort;break;
    case 'bar':picked=picked===n?null:n;break;
    case 'clear':picked=null;break;
    case 'period':S.offset=0;S.period=v;picked=null;showAll=false;break;
    case 'unit':case 'location':S[k]=v;picked=null;showAll=false;break;
    case 'move':S.offset=Math.min(0,S.offset+n);picked=null;showAll=false;break;
    case 'more':showAll=!showAll;break;
    case 'add':return editor();
    case 'edit':return editor(n);
    case 'exclude':case 'undo':{
      const current=S.items.find(x=>x.id===n);
      const entry=k==='exclude'?{...current,excluded:!current.excluded}:current.revisions.at(-1);
      if(!connected&&conflict(entry)){$('.error').textContent='Chevauchement avec une session existante.';return}
      saveEntry(entry);if(!connected)toast('Historique actualisé');break;
    }
  }
  if(panel.open)dismiss();
  render();
});
panel.addEventListener('close',()=>{if(!panel.open)drawer=''});
panel.addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.target,data=Object.fromEntries(new FormData(form)),v=Object.fromEntries(Object.entries(data).map(([k,n])=>[k,n===''?null:+n]));
  const index=form.dataset.index,fail=msg=>{
    const error=form.querySelector('.error');error.textContent=msg;
    error.scrollIntoView({block:'center'});
  };
  if(!S.admin&&form.id!=='distanceForm')return;
  switch(form.id){
    case 'confirmEndForm':if(connected&&runtime.garage)return garageSaveEnd(form,data,fail);return;
    case 'distanceForm':{
      const key=report().distanceKey;
      if(v.km)S.distances[key]=v.km;else delete S.distances[key];
      dismiss();render();return;
    }
    case 'alertsForm':{
      const fields=new FormData(form);
      const recipients=fields.getAll('recipient'),types=fields.getAll('type');
      const enabled=form.querySelector('[data-act="toggle:notify"]').getAttribute('aria-checked')==='true';
      if(enabled&&!recipients.length)return fail('Sélectionnez un destinataire.');
      if(recipients.length>12)return fail('Sélectionnez douze destinataires au maximum.');
      if(enabled&&!types.length)return fail('Sélectionnez au moins une alerte.');
      if(S.delivery){
        const send=enabled&&!!data.delivery;
        if(send&&recipients.some(x=>!S.delivery.approved.includes(x)))
          return fail('Pour un envoi réel, sélectionnez uniquement des appareils confirmés.');
        S.sendChoice=send;
      }
      if(!connected&&data.private&&!S.notifySettings.private){S.events=[];S.unread=false}
      S.notifySettings={enabled,recipients,types,from:data.from,until:data.until,
        private:!!data.private,temperature:data.temperature||''};
      S.cfg.notify=enabled;
      break;
    }
    case 'settings':
      if(!(v.critical<v.low&&v.low<v.recommend&&v.recommend<v.vacLow&&v.vacLow<v.vacation&&v.vacation<v.daily&&v.daily<=v.long_distance&&v.pre<v.daily&&v.pre>v.recommend))
        return fail('Respecter l’ordre critique < faible < conseillé < alerte vacances < vacances < quotidien ≤ long trajet. Placer la préalerte entre conseillé et quotidien.');
      Object.assign(S.cfg,v);assess();break;
    case 'rateForm':{
      const same=S.tariffs.findIndex(x=>x.since===data.since);
      if(same>=0&&index!==''&&+index!==same)return fail('Un tarif existe déjà à cette date.');
      const i=index===''?same:+index,r={since:data.since,rate:v.rate};
      if(i>=0)S.tariffs[i]=r;else S.tariffs.push(r);
      S.tariffs.sort((a,b)=>b.since.localeCompare(a.since));render();return rates();
    }
    case 'effForm':Object.assign(S.cfg,v);render();return rates();
    case 'departure':S.depart=data.time;setMode('long_distance');assess();break;
    case 'entryForm':{
      const old=S.items.find(x=>x.id===+index);
      const when=stamp(data.date,data.time),where=data.where;
      const preserveEnd=!!old?.startUnconfirmed;
      const partial=preserveEnd||old?.terminalMissing?!data.verified:!!data.partial;
      if(preserveEnd){
        v.mins=(endTime(old)-when)/minute;
        if(when>old.firstObserved||v.mins<=0)return fail('Le début doit précéder ou correspondre au premier relevé.');
        const first=old.original?.start_soc??old.revisions?.[0]?.a??old.a;
        if(!partial&&first!=null&&v.b<first)return fail('Le niveau final ne peut pas être inférieur au premier relevé.');
        if(first!=null&&v.a!=null&&(v.a>first||Math.floor(when/minute)===Math.floor(old.firstObserved/minute)&&v.a!==first))
          return fail('Le niveau initial doit être compatible avec le premier relevé.');
      }
      if(!Number.isFinite(when)||when+v.mins*minute>S.scene.now)return fail('La session doit être terminée à la date affichée.');
      if(!partial&&(v.a==null||v.b==null))return fail('Renseigner les deux niveaux pour valider cette session.');
      if(v.a!=null&&v.b!=null&&v.a>=v.b)return fail('Le niveau final doit dépasser le niveau initial.');
      const locked=old&&old.when===when&&old.mins===v.mins&&old.where===where;
      const rate=locked?old.rate:where==='home'&&rateAt(when)===rateAt(when+v.mins*minute-1)?rateAt(when):null;
      const entry={id:old?.id??Math.max(0,...S.items.map(x=>x.id))+1,when,where,rate,
        mins:v.mins,a:v.a,b:v.b,kwh:v.kwh,ticket:v.ticket,partial,preserveEnd,example:old?.example,
        startUnconfirmed:preserveEnd&&partial,startConfirmed:old?.startConfirmed||preserveEnd&&!partial,firstObserved:old?.firstObserved,
        excluded:old?.excluded||false,eff:old?.eff??S.cfg.efficiency,capacity:old?.capacity??S.cfg.capacity};
      if(!connected&&conflict(entry))return fail('Cette session chevauche une recharge existante.');
      saveEntry(entry);break;
    }
  }
  dismiss();render();if(!connected)toast('Modifications simulées enregistrées');
});
if(!connected)render();
