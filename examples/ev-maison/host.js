// Standalone demonstration. No HA connection, service forwarding or real house geometry.
const iconPaths={
 'home-outline':'M3 11 12 3 21 11V21H15V14H9V21H3Z',
 'thermometer':'M10 15V5A2 2 0 0 1 14 5V15A4 4 0 1 1 10 15M12 12V18',
 'lightbulb-outline':'M9 17V15C2 8 7 3 12 3S22 8 15 15V17ZM10 21H14',
 'door-open':'M2 21H22M5 21V4H18V21M6 4L14 7V21M10 13H11',
 'blinds-horizontal':'M4 20V4H20V20M4 8H20M4 12H20M4 16H20',
 'close':'M5 5L19 19M5 19L19 5',
 'chevron-right':'M9 5 16 12 9 19','chevron-left':'M15 5 8 12 15 19',
 'arrow-left':'M11 5L4 12L11 19M4 12H21',
 'sofa-outline':'M5 12V7Q5 5 8 5H16Q19 5 19 7V12M6 14H18V11H21V18H3V11H6Z',
 'countertop-outline':'M3 9H21V19H3ZM12 9V19M15 8V4H18',
 'desk':'M3 9H21M5 9V19M19 9V19M8 3H16V9H8Z',
 'seat-outline':'M6 13V4H18V13M4 12V17H20V12M7 17V20M17 17V20M6 13H18',
 'plus':'M5 12H19M12 5V19','minus':'M5 12H19'
};
customElements.define('ha-icon',class extends HTMLElement{
  connectedCallback(){
    const path=iconPaths[(this.getAttribute('icon')||'').slice(4)]||'M4 12a8 8 0 1 1 16 0 8 8 0 1 1 -16 0M12 8V12M12 16V16.1';
    this.innerHTML=`<svg width="100%" height="100%" style="max-width:24px;max-height:24px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${path}"/></svg>`;
  }
});
const defs=[
  ['living','Salon','sofa',44,45,468,237,21.5],
  ['office','Bureau','briefcase-business',512,45,344,237,19.5],
  ['kitchen','Cuisine','cooking-pot',44,282,344,221,20],
  ['dining','Séjour','armchair',388,282,468,221,21]
];
const rooms=defs.map(([id,name,icon,x,y,w,h])=>({id,name,icon,x,y,w,h,label:[x+w/2,y+h/2],
  path:`M${x} ${y}h${w}v${h}h-${w}Z`}));
const model={bounds:[0,0,900,548],floor:'Rez-de-chaussée',rooms,
  artwork:'<path class="wall" d="M44 45H856V503H44Z M44 282H180 M250 282H560 M640 282H856 M512 45V155 M512 221V282 M388 282V350 M388 420V503"/><path class="furniture" d="M85 76H214V110H116V185H85Z M760 87H810V227H760Z M92 365H124V461H268V428H124V365Z"/><rect class="furniture" x="735" y="338" width="68" height="120" rx="26"/>'};
const card=document.querySelector('home-plan-ev-card');
card.addEventListener('demo-theme',e=>document.body.classList.toggle('day',!e.detail.darkMode));
const states={};
for(const [id,,,,,,,temp] of defs){
  const entity_id='sensor.demo_'+id;
  states[entity_id]={entity_id,state:String(temp),attributes:{device_class:'temperature',unit_of_measurement:'°C'}};
}
card.hass={themes:{darkMode:true},states,callWS:async()=>[],user:{id:'demo',is_admin:false},
  entities:{},devices:{},config:{time_zone:'UTC'},locale:{language:'fr'},formatEntityState:s=>s.state+(s.attributes.unit_of_measurement?' °C':''),
  connection:{subscribeEvents:async()=>()=>{}},callService:async()=>{throw Error('Simulation isolée')}};
card.setConfig({type:'custom:home-plan-ev-card',name:'Maison',floor:'Rez-de-chaussée',model,vehicle:{},
  rooms:rooms.map(({id,name,icon})=>({id,name,icon,entities:['sensor.demo_'+id],temperature_entity:'sensor.demo_'+id}))});
