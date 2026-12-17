import {html, nothing} from 'lit-html';
import {repeat} from 'lit-html/directives/repeat.js';
import {sectionLabels} from './home-plan-compact-room.js';
import {hourTargets,HoursDraft} from './home-plan-hours.js';
import {hoursBody,hoursFooter} from './home-plan-hours-view.js';
import {ProgramDraft} from './home-plan-program-draft.js';
import {programBody,programFooter,cancelProgramEditor} from './home-plan-program-view.js';
import {REGISTER} from './home-plan-program-model.js';

const scopes = {
  home:['Maison','home-outline'], room:['Pièce','sofa-outline'], light:['Lumière','lightbulb-outline'],
};
const modes = {
  detaille:'Détaillé', 'arriere-plan':'Arrière-plan', 'micro-barre':'Micro-barre', desactive:'Désactivé',
};
const icon = name => html`<ha-icon icon=${'mdi:'+name} aria-hidden="true"></ha-icon>`;

// These thumbnails illustrate a schedule. They never render actionable HA controls
// or present a made-up deadline as an actual state of the selected light.
function sample(mode, large=false) {
  const sky=mode==='detaille'||mode==='arriere-plan';
  return html`<span aria-hidden="true" class="pref-art" data-style=${mode} ?data-large=${large}>
    ${sky?html`<span class="pref-sky">
      <svg viewBox="0 0 300 50" preserveAspectRatio="none">
        <path d="M92 49Q156 -31 220 49" stroke-dasharray="2 4" vector-effect="non-scaling-stroke" />
      </svg>
      ${large?html`${icon('weather-night')}${icon('white-balance-sunny')}${icon('weather-night')}`:nothing}
    </span>`:nothing}
    ${large?html`<span class="pref-example">
      ${icon('lightbulb-outline')}<b>Lampe</b><span>Allumée · Fin à 21 h</span>
    </span>`:nothing}
    ${mode!=='desactive'?html`<span class="pref-rail"><i></i></span>`:nothing}
    ${large&&mode==='detaille'?html`<span class="pref-ticks">
      <span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span>
    </span>`:nothing}
  </span>`;
}

function options(items,selected) {
  return items.map(({id,name})=>html`<option value=${id} .selected=${selected===id}>${name}</option>`);
}

function controls(card,p) {
  const single=p.scope==='light';
  const lamp=single&&p.lights.find(item=>item.id===p.lightId);
  const hasSelection=p.scope==='home'||(single?lamp:p.rooms.length);
  return html`
    ${p.scope==='home'?nothing:html`<div class="pref-pickers">
      <select aria-label="Pièce à personnaliser" data-pref-room ?disabled=${!p.rooms.length}
        @change=${e=>p.select(p.scope,e.target.value)}>
        ${options(p.rooms,p.roomId)}
      </select>
      ${single?html`<select aria-label="Lumière à personnaliser" data-pref-light ?disabled=${!p.lights.length}
        @change=${e=>p.select('light',p.roomId,e.target.value)}>
        ${options(p.lights,p.lightId)}
      </select>`:nothing}
    </div>`}
    ${hasSelection?html`
      <div class="pref-line"><span>Exemple simulé</span><strong>${modes[p.mode]}</strong></div>
      ${sample(p.mode,true)}
      <section>
        <div class="pref-line">
          <h3>Style de frise</h3>
          <button data-pref-mode="inherit" data-pref-clear="timeline_mode"
            ?disabled=${!p.local('timeline_mode')} @click=${()=>p.clear('timeline_mode')}>Style initial</button>
        </div>
        <div class="pref-choices" role="group" aria-label="Style de frise">
          ${Object.entries(modes).map(([key,label])=>html`
            <button data-pref-mode=${key} aria-pressed=${p.mode===key}
              @click=${()=>p.set('timeline_mode',key)}>
              ${sample(key)}
              <span>${label}${p.mode===key?icon('check'):nothing}</span>
            </button>`)}
        </div>
        <p class="pref-source">${p.source('timeline_mode')}</p>
        <p>${single
          ? lamp.programmed?'Désactiver la frise conserve le programme et ses commandes.'
            :'Aucun horaire connu. Ce style sera utilisé dès qu’un programme ou une échéance sera disponible.'
          :'La frise apparaît uniquement pour les éclairages programmés ou avec une échéance connue. Les réglages plus précis restent prioritaires.'}</p>
      </section>
      ${single?nothing:layoutControls(card,p)}
    `:html`<p>${single?'Aucune lumière dans cette pièce.':'Aucune pièce disponible.'}</p>`}
    <section>
      <button data-pref-reset @click=${()=>p.reset()}>${icon('restore')}Réinitialiser au YAML</button>
      <p>Rétablit les valeurs d’origine pour la maison, les pièces et les lumières de ce navigateur. Enregistrer pour confirmer.</p>
    </section>
  `;
}

async function move(card,key,step,button) {
  const p=card._prefs, order=p.order.slice(), from=order.indexOf(key), to=from+step;
  if(from<0||to<0||to>=order.length)return;
  const row=button.closest('li');
  [order[from],order[to]]=[order[to],order[from]];
  p.set('section_order',order);
  await card.updateComplete;
  // Keep the keyboard on the same section, even when it reaches an end of the list.
  if(row?.isConnected)(button.disabled?row.querySelector('button:enabled'):button)?.focus();
}

function layoutControls(card,p) {
  const clear=(key,label)=>p.local(key)?html`<button data-pref-clear=${key} aria-label=${label}
    @click=${()=>p.clear(key)}>Rétablir</button>`:nothing;
  return html`
    <section>
      <div class="pref-line">
        <div><h3>Mode compact</h3><span class="pref-source">${p.source('compact_controls')}</span></div>
        ${clear('compact_controls','Rétablir le mode compact')}
        <button data-pref-compact aria-label="Mode compact" role="switch" aria-checked=${p.compact}
          @click=${()=>p.set('compact_controls',!p.compact)}><span></span></button>
      </div>
      <p>${p.compact?'Les commandes occupent moins de hauteur.':'Les commandes sont plus espacées.'}</p>
    </section>
    <section>
      <div class="pref-line">
        <div><h3>Ordre des sections</h3><span class="pref-source">${p.source('section_order')}</span></div>
        ${clear('section_order','Rétablir l’ordre des sections')}
      </div>
      <ol aria-label="Ordre des sections">
        ${repeat(p.order,k=>k,(key,index)=>html`<li>
          <span aria-hidden="true">${index+1}</span><b>${sectionLabels[key]}</b>
          ${[-1,1].map(step=>html`<button data-pref-move=${key} data-dir=${step}
            aria-label=${(step<0?'Monter · ':'Descendre · ')+sectionLabels[key]}
            ?disabled=${index+step<0||index+step>=p.order.length}
            @click=${e=>move(card,key,step,e.currentTarget)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${step<0?'M5 15l7-7 7 7':'M5 9l7 7 7-7'}/></svg>
          </button>`)}
        </li>`)}
      </ol>
      <p>Seules les sections qui ont du contenu apparaissent dans la pièce.</p>
    </section>
  `;
}

function yaml(p) {
  return html`
    <h3>Aperçu YAML</h3>
    <p>Extrait des préférences en cours à intégrer aux réglages existants. La copie et l’enregistrement local préservent le YAML d’origine.</p>
    <textarea data-pref-code rows="12" aria-label="YAML des préférences" readonly
      spellcheck="false" .value=${p.yaml}></textarea>
    <button data-pref-copy @click=${()=>p.copy()}>${icon('content-copy')}Copier le YAML</button>
  `;
}

function containKeys(event) {
  // A native modal makes the rest of the page inert. Don't let room or HA shortcuts
  // react to input inside it. Escape is handled once by the dialog's cancel event.
  event.stopPropagation();
  if(event.key!=='Tab')return;
  const dialog=event.currentTarget;
  const entries=dialog.querySelectorAll('button:enabled, select:enabled, input:enabled, textarea');
  const first=entries[0],last=entries[entries.length-1];
  if(event.target===(event.shiftKey?first:last)){
    event.preventDefault();
    (event.shiftKey?last:first).focus();
  }
}

export function preferenceDrawer(card) {
  const p=card._prefs;
  if(!p)return nothing;
  const h=p.hours;
  const canEdit=card.hass?.user?.is_admin && (!h||h.active);
  const universal=!!card._state(REGISTER);
  const programs=h instanceof ProgramDraft;
  const cancel=()=>{
    if(programs&&h.editor)return cancelProgramEditor(h);
    if(!h?.saving)p.cancel();
  };
  p.openSharedHours=()=>{p.hours=new HoursDraft(p);card.requestUpdate();};
  const changeView=(event,apply)=>{
    const body=event.currentTarget.closest('dialog').querySelector('.pref-body');
    apply();
    body.scrollTop=0;
  };
  return html`
    <dialog class=${programs?'hp-pref hp-program':'hp-pref'} aria-label="Préférences" @keydown=${containKeys}
      @cancel=${e=>{e.preventDefault();e.stopPropagation();cancel();}}
      @click=${e=>{
        e.stopPropagation();
        if(e.target!==e.currentTarget)return;
        const rect=e.currentTarget.getBoundingClientRect();
        if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)cancel();
      }}>
      <div class="pref-head">
        <div class="pref-top">
          <h2>${icon('cog-outline')}${h?'Horaires':'Préférences'}</h2>
          ${!p.showYaml&&canEdit&&(universal||hourTargets(p).length)?html`
            <button data-pref-hours aria-pressed=${!!h} ?disabled=${!!(h?.saving||h?.changes.length||h?.extra||h?.editor)}
              @click=${e=>changeView(e,()=>{
                p.hours=universal&&!programs?new ProgramDraft(p):h?null:new HoursDraft(p);card.requestUpdate();
              })}>${icon(h?'tune':'clock-outline')}${h?(universal&&!programs?'Par lumière':'Affichage'):'Horaires'}</button>`:nothing}
          ${h?nothing:html`<button data-pref-yaml aria-pressed=${p.showYaml} @click=${e=>changeView(e,()=>p.toggleYaml())}>
            ${p.showYaml?'Retour':'YAML'}
          </button>`}
          <button data-pref-close aria-label="Fermer sans enregistrer" ?disabled=${!!h?.saving} @click=${cancel} autofocus>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19"/></svg>
          </button>
        </div>
        ${p.showYaml||h?nothing:html`<nav aria-label="Portée des préférences">
          ${Object.entries(scopes).map(([key,[label,symbol]])=>html`
            <button data-pref-scope=${key} aria-pressed=${p.scope===key} @click=${e=>changeView(e,()=>p.select(key))}>
              ${icon(symbol)}${label}
            </button>`)}
        </nav>`}
      </div>
      <div class="pref-body">${h?canEdit?programs?programBody(h):hoursBody(h):'Session terminée.':p.showYaml?yaml(p):controls(card,p)}</div>
      <div class="pref-foot">
        ${h?canEdit?programs?programFooter(h):hoursFooter(h):nothing:html`
        <div class="pref-buttons">
          <button data-pref-cancel @click=${()=>p.cancel()}>Annuler</button>
          <button data-pref-save @click=${()=>p.save()}>${icon('check')}Enregistrer</button>
        </div>
        <p role="status">${p.message||'Préférences propres à ce navigateur.'}</p>
        `}
      </div>
    </dialog>
  `;
}
