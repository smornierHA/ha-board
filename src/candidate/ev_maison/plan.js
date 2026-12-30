const carGlyph='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16v-5l2-5q.5-1.6 2.4-1.6h9.2Q18.5 4.4 19 6l2 5v5q0 1.5-1.5 1.5h-15Q3 17.5 3 16ZM4 10h16M6.5 14h2M15.5 14h2M5.5 18v2M18.5 18v2"/></svg>';

// Keep the original plan instance and let it own floor changes, preferences and gestures.
// Only the two additions below are reattached if Lit replaces the header or map.
function connectGarage(host, runtime){
  const pill=document.createElement('button'),mini=document.createElement('button');
  const anchor=document.createElement('div'),css=document.createElement('style');
  const levels=[{id:'primary',name:host.config.level_name||host.config.floor||'RDC'},
    ...(host.config.levels||[]).map(l=>({id:l.id,name:l.level_name||l.floor||l.id}))];
  css.textContent=planStyle;
  pill.type=mini.type='button';
  pill.className='ev-level';pill.dataset.level='garage';pill.setAttribute('aria-pressed','false');
  pill.innerHTML=carGlyph+'Garage';
  anchor.className='ev-anchor';mini.className='car-pin';anchor.append(mini);
  anchor.onpointerdown=e=>e.stopPropagation();
  pill.onclick=mini.onclick=e=>{
    e.stopPropagation();
    if(!host.editMode&&enabled)garage.open();
  };
  let enabled=false,root=null,markup='';
  function attach(){
    if(!root)return;
    const bar=root.querySelector('.hpf-levels'),map=root.querySelector('.hpf-map');
    if(!enabled||host.editMode){
      pill.remove();anchor.remove();css.remove();return;
    }
    if(!root.contains(css))root.append(css);
    if(bar&&!bar.contains(pill))bar.append(pill);
    const primary=bar?.querySelector('[data-level="primary"][aria-pressed="true"]');
    anchor.hidden=!primary;
    if(map&&!map.contains(anchor))map.append(anchor);
  }
  const observer=new MutationObserver(attach);
  const garage={
    levels,open(){},theme(){},leave(){},
    bind(plan){
      root=plan.shadowRoot;
      if(!root)return;
      observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
      attach();
    },
    edit(){if(host.editMode)garage.leave();attach()},
    floor(id){
      const choice=[...root?.querySelectorAll('.hpf-levels [data-level]')||[]]
        .find(b=>b!==pill&&b.dataset.level===id);
      if(choice?.getAttribute('aria-pressed')==='false')choice.click();
    },
    draw(svg,label){
      enabled=!!svg;
      if(markup!==svg){mini.innerHTML=svg;markup=svg}
      mini.setAttribute('aria-label',label);mini.title=label;
      attach();
    }
  };
  runtime.signal.addEventListener('abort',()=>{observer.disconnect();root=null},{once:true});
  return garage;
}
