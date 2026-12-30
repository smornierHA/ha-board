function garageArt(d,picture,big=false,light=false){
 const l=light,ink=l?'#202535':'#f6f7fc',muted=l?'#566073':'#c0c6d9';
 const accent=l?'#127453':'#91ebc0',warm=l?'#9b5912':'#ffd491';
 const size=big?[352,156]:[162,90],k=big?'carG':'carM';
 const {soc,range,goal,uncertain,low,mode,short}=d,col=d.parked?muted:uncertain||low?warm:accent;
 const T=(x,y,n,s,w=500,fill=ink,a="start",sp=0)=>'<text x="'+x+'" y="'+y+'" font-size="'+n+'" text-anchor="'+a+'" letter-spacing="'+sp+'" font-weight="'+w+'" fill="'+fill+'">'+esc(s)+'</text>';
 const R=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
 const P=(d,c,w=1.5)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
 const photo=(x,y,w,h)=>'<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet" xlink:href="'+picture+'"/>';
 const bar=(x,y,w,h)=>goal==null?'':R(x,y,w,h,h/2,l?'#ccd3df':'#474c5e')+R(x,y,w*(Number.isFinite(soc)?soc:0)/100,h,h/2,col)+R(x+goal*w/100-1,y-2,2,h+4,1,ink);
 const grad='<defs><linearGradient id="'+k+'base" x2="1" y2="0.4"><stop stop-color="'+(l?'#f5f8ff':'#303341')+'"/><stop offset="1" stop-color="'+(l?'#e7edf7':'#292c39')+'"/></linearGradient><radialGradient id="'+k+'light"><stop stop-color="'+(l?'#fff':'#cdd8f6')+'" stop-opacity="'+(l?'.96':'.56')+'"/><stop offset="1" stop-color="'+(l?'#fff':'#9aacd2')+'" stop-opacity="0"/></radialGradient><radialGradient id="'+k+'shade"><stop stop-color="#02040e" stop-opacity=".57"/><stop offset="1" stop-color="#02040e" stop-opacity="0"/></radialGradient></defs>';
 const ellipse=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="url(#'+k+fill+')"/>';
 const shape='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" role="presentation" width="'+size[0]+'" height="'+size[1]+'" viewBox="0 0 '+size.join(' ')+'" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">'+grad+
 '<rect x=".6" y=".6" width="'+(size[0]-1.2)+'" height="'+(size[1]-1.2)+'" rx="'+(big?17:14)+'" fill="url(#'+k+'base)" stroke="'+(l?'#cdd5e6':'#505568')+'" stroke-width="1"/>';
 if(!big){
   return shape+ellipse(118,27,45,34,'light')+ellipse(116,48,37,5.5,'shade')+photo(78,0,74,55)+
     T(11,21,13,S.cfg.model.split(' ')[0].slice(0,10),650,ink,'start',-.33)+
     dot(14,36,2.7,col)+T(21,39.6,short.length>10?9.5:10.4,short,550,col,'start',-.16)+
     T(11,67,20,soc+' %',650,ink,'start',-.7)+T(137,66,12.6,range+' km',550,muted,'end',-.2)+
     P('M146 58l4 4-4 4',muted,1.55)+bar(12,76,138,4)+'</svg>';
 }
 return shape+ellipse(256,72,115,93,'light')+ellipse(250,119,96,12,'shade')+photo(157,7,181,125)+
   T(17,26,15,S.cfg.model.slice(0,20),650,ink,'start',-.4)+
   T(16,65,33,soc+' %',650,ink,'start',-1.25)+
   T(18,86,14,range==='—'?'Autonomie inconnue':range+(uncertain||d.parked?' km au relevé':' km d’autonomie'),520,muted,'start',-.18)+
   dot(21,106,3,col)+T(30,110,d.status.length>21?10:d.status.length>18?11:12,d.status,600,col)+
   T(17,130,11.3,mode,550,muted)+T(335,130,11.3,'Objectif '+goal+' %',600,ink,'end')+bar(17,139,318,5)+'</svg>';
}

function garageData(){
  if(!linked||failure)return {soc:'—',range:'—',goal:null,uncertain:true,
    short:failure?'Indisponible':'Lecture…',status:'Données indisponibles'};
  const s=S.scene,x=live();
  const short=s.unavailable?'Indisponible':s.manual||s.phase==='unplugged'?'Débranchée':
    s.parked?'En veille':s.phase==='confirm_end'?'Fin à valider':s.delayed?'En attente':x.uncertain?'Indisponible':
    s.status==='probable'?'Probable':s.status==='charging'?'En charge':
    s.status==='waiting'&&s.cable==='Branchée'?'En attente':
    s.cable==='Débranchée'?'Débranchée':s.cable==='Branchée'?'Branchée':'À vérifier';
  const status=s.phase==='unplugged'||s.manual?x.status:s.parked&&s.cable==='Débranchée'?'Débranchée · veille':x.uncertain?x.status:
    s.cable==='Branchée'&&s.status==='charging'?'Branchée · en charge':
    s.cable==='Branchée'&&s.status==='waiting'?'Branchée · en attente':
    s.cable==='Branchée'&&s.status==='idle'?'Branchée · au repos':x.status;
  return {soc:levelText(s),range:s.soc==null?'—':rangeText(s),goal:target(),uncertain:x.uncertain,
    parked:s.parked,low:s.soc!=null&&s.soc<=S.cfg.low,mode:modes[S.mode][0],short,status};
}
function garageHeader(){
  const choices=runtime.garage.levels.map(l=>button('floor:'+esc(l.id),esc(l.name),'','aria-pressed="false"'));
  return '<header class="g-head"><div class="g-brand"><span class="g-logo">'+icon('house',20)+
    '</span><div><h1>Maison</h1><small>Garage</small></div></div>'+
    '<div role="group" aria-label="Niveau affiché" class="g-levels">'+choices.join('')+
    button('page:0',carGlyph+'Garage','','aria-pressed="true"')+'</div></header>';
}
function quickLook(){
  const s=S.scene,x=live(),d=garageData();
  const eta=!s.fresh?target()+' %':s.soc>=target()?'Atteint':x.eta??target()+' %';
  const more=x.uncertain?x.status:x.active?x.minutes?duration(x.minutes):'Charge active':x.status;
  const power=x.active&&s.slope?fmt(S.cfg.capacity*s.slope/S.cfg.efficiency,1)+' kW':'—';
  const item=(act,k,label,val,sub)=>button(act,'<span>'+icon(k,14)+label+'</span><b>'+val+'</b><small>'+sub+'</small>','glanceItem');
  const enabled=S.delivery?.enabled&&S.notifySettings?.enabled;
  const alerts=!enabled?'Désactivées':S.notifySettings.types.length+' alertes · '+(S.notifySettings.private?'Mode privé':'Détails visibles');
  return '<div class="g-summary"><div class="g-vehicle">'+
    button('page:1',garageArt(d,S.cfg.image,true,surface.classList.contains('light')),'heroArt',
      'aria-label="'+esc(S.cfg.model+', '+d.soc+' %, '+d.status+', voir la recharge')+'"')+
    '<section class="g-strip">'+item('page:1','clock',x.eta?'Heure estimée':'Objectif',eta,more)+
    item('page:1','bolt','Puissance',power,power!=='—'?'Estimée':'Indisponible')+
    item('page:2','temp','Extérieur',s.temp==null?'—':s.temp+' °C',s.temp==null?'Indisponible':'Mesure locale')+
    '</section><div class="line fine">'+esc(S.cfg.variant)+'<span>'+
    (s.odometer==null?'Kilométrage indisponible':fmt(s.odometer,0)+' km')+'</span></div></div>'+
    '<div class="g-next"><section class="expense">'+title('Coûts de recharge',button('calculator',icon('euro',15)+'Simuler','text'))+
    costs()+confirmPlace()+'</section><div class="shortList">'+
    row('page:1','bolt','Recharge',modes[S.mode][0]+' · Objectif '+target()+' %')+
    (S.admin&&S.notifySettings?row('notifications','bell','Notifications iPhone',alerts):'')+
    row('page:3','chart','Historique et statistiques','Voir le détail des coûts')+'</div></div></div>';
}
function renderGarage(){
  const g=runtime.garage,app=$('#app');
  if(denied){g.draw('','');return}
  const d=garageData();
  g.draw(garageArt(d,S.cfg.image,false,surface.classList.contains('light')),
    'Ouvrir le garage · '+S.cfg.model+' · '+d.status+' · '+d.soc+' %'+(d.range==='—'?'':' · '+d.range+' km')+
    (d.goal==null?'':' · Objectif '+d.goal+' %')+(linked&&!failure?' · Relevé '+garageDate(S.scene):''));
  if(page<0){app.replaceChildren();return}
  if(failure||!linked){
    app.innerHTML=garageHeader()+'<section class="card"><p role="status">'+esc(failure||'Lecture du registre local…')+
      '</p>'+button('refresh','Relire le registre','soft wide')+'</section>';
    return;
  }
  const notice=alertText();
  app.innerHTML=garageHeader()+'<div class="g-tools"><span>'+icon('clock',14)+'<span>Renault · '+garageDate(S.scene)+'<small>'+ageLabel(S.scene).replace('Renault · ','')+'</small></span>'+'</span><div>'+
    circle('refresh','reset','Relire le registre local')+(S.admin?
      (S.notifySettings?circle('inbox','bell','Aperçus iPhone'):'')+circle('config','tune','Réglages'):'<span>Consultation</span>')+
    '</div></div>'+navigation()+
    (S.supervisionError?'<p role="status" class="notice">Prévisions et alertes indisponibles.</p>':'')+
    (notice?button('details',icon('alert',16)+'<span>'+notice+'</span>'+icon('next',16),'notice'):'')+
    '<div class="g-subview" data-p="'+page+'">'+[quickLook,recharge,comfort,statistics][page]()+'</div>';
}
runtime.garage.open=()=>{page=0;render();scrollHome()};
runtime.garage.leave=()=>{if(page>=0){page=-1;runtime.showPlan(true);$('#app').replaceChildren()}};
runtime.garage.theme=()=>{if(!drawer&&root.activeElement?.id!=='target')renderGarage()};
