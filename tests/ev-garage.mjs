// Serialized by ev-browser.mjs into an isolated Chromium page. No device services.
export async function verifyGarage(){
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  const visible=node=>!!node?.getClientRects().length&&getComputedStyle(node).visibility==='visible';
  const calls=[],faults=[];
  window.addEventListener('error',e=>faults.push(e.message));
  window.addEventListener('unhandledrejection',e=>faults.push(String(e.reason)));
  // Exercise both an in-place level change and a full shadow DOM refresh.
  class FloorPlan extends HTMLElement{
    constructor(){super();this.attachShadow({mode:'open'});this.level='primary'}
    getCardSize(){return 10}
    setConfig(config){this.config=config}
    connectedCallback(){this.draw()}
    draw(){
      this.shadowRoot.innerHTML='<style>:host{display:block}.hpf-map{position:relative;height:310px}'+
        '.hpf-levels{display:flex}.hpf-levels button{height:36px}</style>'+
        '<section class="hpf-home"><header class="hpf-head"><div class="hpf-heading"><h2>Maison</h2></div>'+
        '<div class="hpf-levels" role="group" aria-label="Niveau affiché">'+
        '<button data-level="primary">RDC</button><button data-level="etage">Étage</button></div></header>'+
        '<div class="hpf-viewport"><div class="hpf-map"><div class="hpf-drawing"></div></div></div></section>';
      const buttons=[...this.shadowRoot.querySelectorAll('button[data-level]')];
      const select=id=>{
        this.level=id;
        for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.level===id));
      };
      for(const b of buttons)b.onclick=()=>select(b.dataset.level);
      select(this.level);
    }
  }
  customElements.define('home-plan-card',FloorPlan);
  const el=document.createElement('home-plan-garage-card'),root=el.shadowRoot;
  const q=selector=>root.querySelector(selector);
  const floor=()=>q('home-plan-card');
  const onPlan=selector=>floor().shadowRoot.querySelector(selector);
  const garage=()=>onPlan('.hpf-levels [data-level=garage]');
  const pin=()=>onPlan('.ev-anchor .car-pin');
  const click=async node=>{check(visible(node),'missing or hidden button');node.click();await settle()};
  const action=act=>click(q('[data-act="'+act+'"]'));
  const ready={active:true,data_available:true,health:'listening',missing_count:0};
  const data={entry_id:'demo',revision:1,can_admin:true,diagnostics:ready,
    preferences:{mode:'daily',daily:80,long_distance:100,vacation:50,manual:95,pre:77,low:15,
      critical:10,recommend:30,vacLow:45,winter:true,capacity:40,efficiency:80,
      tariffs:[{since:'2020-01-01',rate:.30}],notifications:{enabled:true,private:true,
        recipients:['mobile_app_test'],from:'00:00',until:'00:00',temperature:'',
        types:['started','finished','prealert','target']}},
    recipients:['mobile_app_test'],delivery:{enabled:true,available:true,approved:['mobile_app_test'],accepted:0,failed:0},
    report:{zone:'UTC',last_source:new Date().toISOString(),state:'charging',last_soc:46,last_plug:'plugged',
      live:{start:new Date(Date.now()-600000).toISOString(),start_soc:40,location:'home',
        quote:{euros:.90,grid_kwh:3}},history:[]}};
  let failure=null;
  const hass={user:{id:'demo',is_admin:true},themes:{darkMode:true},states:{'sensor.example':{state:'123'}},
    async callWS(message){
      calls.push(message.type);
      if(failure)throw failure;
      return structuredClone(data);
    }};
  const config={type:'custom:home-plan-garage-card',name:'Maison',level_name:'RDC',
    levels:[{id:'etage',level_name:'Étage'}],rooms:[{name:'Hall'}],
    vehicle:{name:'Example',entry_id:'demo',range_entity:'sensor.example'}};
  el.setConfig(config);el.hass=hass;
  document.body.append(el);await settle();
  const original=floor();
  check(original.config.rooms[0].name==='Hall'&&!original.config.vehicle,'unmodified floor configuration');
  check(el.getCardSize()===original.getCardSize()&&!q('.tile')&&el.offsetHeight===original.offsetHeight,
    'no extra dashboard height');
  check(onPlan('.hpf-map').offsetHeight===310&&getComputedStyle(onPlan('.ev-anchor')).position==='absolute',
    'pin stays outside document flow');
  check(visible(garage())&&visible(pin())&&pin().textContent.includes('46 %')&&pin().textContent.includes('123 km'),
    'registered vehicle readings');
  check(garage().getAttribute('aria-pressed')==='false','Garage is initially inactive');
  const map=onPlan('.hpf-map');
  map.style.transform='scale(1.05)';
  onPlan('.hpf-viewport').classList.add('is-zoomed');
  check(!visible(pin())&&visible(garage()),'zoom keeps the pan area clear');
  await click(garage());await action('floor:primary');
  check(map===onPlan('.hpf-map')&&map.style.transform==='scale(1.05)','return preserves map and zoom');
  onPlan('.hpf-viewport').classList.remove('is-zoomed');
  map.style.transform='';
  let gestures=0;
  onPlan('.hpf-viewport').onpointerdown=()=>gestures++;
  pin().dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true}));
  await click(pin());
  check(!gestures&&q('.floors').hidden&&visible(q('.g-summary')),'pin opens Garage without a plan gesture');
  check(q('.g-levels [aria-pressed=true]')?.textContent.includes('Garage'),'active Garage level');
  check(q('.summaryCost b')?.textContent.includes('0,90'),'estimated session cost');
  await action('floor:primary');
  await click(onPlan('[data-level=etage]'));
  check(visible(garage())&&!visible(pin()),'Garage access without upstairs pin');
  await click(garage());check(visible(q('.g-summary')),'same Garage from upstairs');
  await action('floor:primary');
  check(original===floor()&&original.level==='primary'&&visible(pin()),'return to selected floor');
  original.draw();await settle();
  check(visible(garage())&&visible(pin())&&original.shadowRoot.querySelectorAll('[data-level=garage]').length===1,
    'redraw restores controls exactly once');
  el.editMode=true;await settle();
  check(!visible(garage())&&!visible(pin())&&original.editMode,'edit mode');
  el.editMode=false;await settle();
  for(const width of [375,768,1280]){
    el.style.width=width+'px';
    for(const darkMode of [true,false]){
      el.hass={...hass,themes:{darkMode}};await settle();
      check(floor()===original&&q('.ev-surface').classList.contains('light')===!darkMode,'theme without remount');
      check(el.offsetHeight===original.offsetHeight,'preserve floor height at '+width);
      await click(garage());
      for(const index of [0,1,2,3]){
        await click(q('nav [data-act="page:'+index+'"]'));
        check(q('nav [aria-current=page]').dataset.act==='page:'+index,'active tab');
        check(!q('[data-act=scenes],[data-act^="scenario:"],[data-act=advance],[data-act=disconnect]'),'no demo actions');
        check(q('#app').scrollWidth<=q('#app').clientWidth+1,'overflow at '+width+' on page '+index);
        check(parseFloat(getComputedStyle(q('.g-head h1')).fontSize)<=20,'compact heading');
        if(index===1)check(q('#target')?.value==='80'&&q('[data-act="mode:manual"]'),'target and modes');
        if(index===3)check(q('[data-act=add]')&&q('[data-act=rates]'),'history and rates');
      }
      await action('floor:primary');
    }
  }
  await click(pin());await action('calculator');await action('example:0');
  check(q('.estimate strong').textContent.includes('15,00'),'simulator');
  await action('close');await action('config');
  check(q('#settings [name=pre]').value==='77','prealert setting');
  await click(q('#panel [data-act=notifications]'));
  check(q('[name=private]').checked&&q('[name=delivery]').checked&&
    root.querySelectorAll('#alertsForm [name=type]:checked').length===4,'alerts intact');
  await action('close');
  data.report.last_source=new Date(Date.now()-3600000).toISOString();
  data.diagnostics={...ready,health:'stale'};
  await action('refresh');await action('floor:primary');
  check(/ancien|obsolèt|périmé/i.test(pin().textContent),'stale readings labelled');
  failure=Error('offline');
  el.hass={...hass,connection:{}};await settle();
  check(visible(garage())&&/indispo/i.test(pin().textContent),'unavailable state');
  await click(garage());
  check(visible(q('[data-act=refresh]')),'recovery available');
  failure=null;
  data.report.last_soc=null;
  data.diagnostics={...ready,health:'incomplete',data_available:false,missing_count:1};
  await action('refresh');
  check(visible(q('.g-summary')),'connection recovers in place');
  await action('floor:primary');
  check(/indispo/i.test(pin().textContent)&&pin().textContent.includes('— %')&&!pin().textContent.includes('123 km'),
    'missing level never shows zero or reuses range');
  data.can_admin=false;
  el.hass={...hass,user:{id:'reader',is_admin:false}};await settle();
  await click(garage());await click(q('nav [data-act="page:1"]'));
  check(!q('#target,[data-act=config],[data-act=notifications]'),'read-only user');
  await action('floor:etage');
  check(floor().level==='etage'&&visible(garage())&&!visible(pin()),'reader can leave Garage');
  failure={code:'unauthorized'};
  el.hass={...hass,user:{id:'guest',is_admin:false}};await settle();
  check(visible(floor())&&!visible(garage())&&!visible(pin())&&!q('#app').textContent,'access denied still shows plan');
  check(calls.length>0&&calls.every(type=>type==='ev_collector/view'),'read only');
  el.remove();await settle();
  check(!faults.length,faults.join(' / '));
  return 'garage passed';
}
