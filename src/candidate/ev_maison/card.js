// Optional composition for the unmodified Home Plan card. No prototype or global DOM changes.
const TYPE=withGarage?garageTag:'home-plan-ev-card';
const original='home-plan-card';
const timeout=6000;
const unbox=({vehicle,type,...cfg})=>({...cfg,type:'custom:'+original});
function planElement(){
  return Promise.race([customElements.whenDefined(original),new Promise((_,reject)=>
    setTimeout(()=>reject(Error('Ressource Maison absente')),timeout))]);
}
class MaisonVehicle extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this.generation=0}
  static getStubConfig(){
    return {...(customElements.get(original)?.getStubConfig?.()||{name:'Maison'}),vehicle:{name:'Véhicule'}};
  }
  static getConfigElement(){return document.createElement(TYPE+'-editor')}
  getCardSize(){return (this.plan?.getCardSize?.()||10)+(withGarage?0:4)}
  getGridOptions(){return this.plan?.getGridOptions?.()||{columns:12,rows:'auto',min_columns:6}}
  setConfig(config){
    if(!config||typeof config!=='object')throw Error('Configuration requise.');
    const v=config.vehicle||{};
    for(const k of ['range_entity','odometer_entity']){
      if(v[k]&&!/^sensor\.[a-z0-9_]+$/.test(v[k]))throw Error('Capteur attendu.');
    }
    if(v.entry_id&&!/^[\w-]{1,80}$/.test(v.entry_id))throw Error('Entrée de collecte invalide.');
    this.config=config;
    if(this.isConnected)this.mount();
  }
  get editMode(){return !!this._editing}
  set editMode(value){
    this._editing=!!value;this.garage?.edit();
    if(this.plan)this.plan.editMode=this.editMode;
    if(this.surface)this.surface.querySelector('#app').inert=this.editMode;
    if(this.editMode)this.surface?.querySelector('#panel')?.close();
  }
  set hass(value){
    const changed=this._hass?.user?.id!==value?.user?.id||this._hass?.user?.is_admin!==value?.user?.is_admin
      ||this._hass?.connection!==value?.connection;
    const palette=this._hass?.themes?.darkMode!==value?.themes?.darkMode;
    this._hass=value;
    if(changed&&this.isConnected&&this.config){this.mount();return}
    if(this.plan)this.plan.hass=value;
    this.surface?.classList.toggle('light',!value?.themes?.darkMode);
    if(palette)this.garage?.theme();
  }
  get hass(){return this._hass}
  connectedCallback(){if(this.config)this.mount()}
  disconnectedCallback(){this.generation++;this.dispose?.();this.dispose=null;this.garage=null;this.shadowRoot.replaceChildren();this.plan=null}
  mount(){
    this.dispose?.();this.dispose=null;this.plan=null;this.garage=null;
    const generation=++this.generation;
    const root=this.shadowRoot,vehicle=this.config.vehicle||{};
    root.innerHTML='<div class="ev-surface"><main><div id="app"></div><div class="floors" role="region" aria-label="Plan de la maison">Chargement du plan…</div></main><dialog id="panel" aria-labelledby="heading"></dialog><div id="toast" role="status" hidden></div></div>';
    const style=document.createElement('style');style.textContent=styleText;root.prepend(style);
    const surface=this.surface=root.querySelector('.ev-surface'),floors=root.querySelector('.floors');
    surface.classList.toggle('widePlan',true);surface.classList.toggle('light',!this.hass?.themes?.darkMode);
    const planReady=async()=>{
      try{
        await planElement();
        if(generation!==this.generation)return;
        const plan=document.createElement(original);
        plan.editMode=this.editMode;
        plan.addEventListener('config-changed',event=>{
          event.stopPropagation();
          if(generation!==this.generation)return;
          const config={...event.detail.config,type:this.config.type,vehicle};
          this.config=config;
          this.dispatchEvent(new CustomEvent('config-changed',{detail:{config},bubbles:true,composed:true}));
        });
        plan.setConfig(unbox(this.config));
        plan.hass=this.hass;this.plan=plan;floors.replaceChildren(plan);this.garage?.bind(plan);
      }catch{
        if(generation!==this.generation)return;
        const retry=document.createElement('button');retry.type='button';
        retry.textContent='Plan indisponible · Réessayer';retry.onclick=planReady;floors.replaceChildren(retry);
      }
    };
    planReady();
    surface.querySelector('#app').inert=this.editMode;
    if(!demo&&!this.hass?.user?.id){
      surface.classList.add('homeScreen');
      surface.querySelector('#app').textContent='Connexion à Maison…';
      this.removeAttribute('detail');return;
    }
    const controller=new AbortController();
    const runtime={root,surface,demo,admin:this.hass?.user?.is_admin===true,signal:controller.signal,entry:vehicle.entry_id,
      showPlan:visible=>{
        floors.hidden=!visible;this.toggleAttribute('detail',!visible);
        surface.classList.toggle('homeScreen',visible);
      },
      scroll:()=>this.scrollIntoView({block:'start'}),
      theme:darkMode=>{if(demo)this.dispatchEvent(new CustomEvent('demo-theme',{detail:{darkMode}}));if(demo&&this.plan)this.plan.hass={...this.hass,themes:{darkMode}}},
      readSensor:key=>this.hass?.states?.[vehicle[key]]?.state,
      reconciliation:withGarage?vehicle.reconciliation:null,
      localState:entity=>this.hass?.states?.[entity],
      call:msg=>this.hass.callWS(msg)};
    if(withGarage)this.garage=runtime.garage=connectGarage(this,runtime);
    const preset={...defaults,model:String(vehicle.name||defaults.model),variant:String(vehicle.variant||defaults.variant)};
    const stop=startSurface(runtime,preset);
    this.dispose=()=>{controller.abort();stop()};
  }
}

class MaisonVehicleEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  setConfig(config){this.config=config;this.render()}
  set hass(hass){this._hass=hass;if(this.editor)this.editor.hass=hass}
  connectedCallback(){this.render()}
  disconnectedCallback(){this.serial=(this.serial||0)+1;this.editor=null}
  emit(config){
    this.config=config;
    this.dispatchEvent(new CustomEvent('config-changed',{detail:{config},bubbles:true,composed:true}));
  }
  async render(){
    if(!this.isConnected||!this.config)return;
    const serial=this.serial=(this.serial||0)+1;
    const root=this.shadowRoot;
    root.innerHTML='<style>label{display:grid;gap:6px;margin:12px 0}input{font:inherit;color:inherit;background:var(--card-background-color);padding:10px;border:1px solid var(--divider-color);border-radius:8px}</style><b>Véhicule</b>';
    for(const [key,label] of Object.entries({name:'Nom affiché',variant:'Modèle',entry_id:'Entrée du collecteur (facultative si unique)',range_entity:'Capteur d’autonomie (km)',odometer_entity:'Capteur kilométrique (km)'})){
      const wrap=document.createElement('label'),input=document.createElement('input');
      input.value=this.config.vehicle?.[key]||'';input.name=key;
      input.onchange=()=>this.emit({...this.config,vehicle:{...this.config.vehicle,[key]:input.value.trim()}});
      wrap.append(label,input);root.append(wrap);
    }
    try{
      const Base=await planElement();
      if(serial!==this.serial)return;
      const child=this.editor=Base.getConfigElement();
      child.addEventListener('config-changed',e=>{
        e.stopPropagation();
        this.emit({...e.detail.config,type:this.config.type,vehicle:this.config.vehicle||{}});
      });
      child.hass=this._hass;child.setConfig(unbox(this.config));root.append(child);
    }catch{if(serial===this.serial)root.append('Charger la ressource originale du plan pour retrouver son éditeur.')}
  }
}
if(!customElements.get(TYPE)){
  customElements.define(TYPE,MaisonVehicle);
  customElements.define(TYPE+'-editor',MaisonVehicleEditor);
  if(!TYPE.endsWith('check-card'))(window.customCards??=[]).push({type:TYPE,name:withGarage?'Maison avec Garage':'Maison avec véhicule',
    description:'Plan de la maison et registre de recharge local',
    documentationURL:'https://github.com/smornierHA/ha-board/blob/feat/ev-charging-costs-0.1.4/docs/EV-MAISON.md'});
}
