import {normalize} from './therapists.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function personMatches(records,query=''){
 const words=normalize(query).split(/\s+/).filter(Boolean);
 return records.filter(p=>words.every(w=>normalize([p.name,p.city,p.email].filter(Boolean).join(' ')).includes(w))).sort((a,b)=>a.name.localeCompare(b.name,'el'));
}
export function personPicker(key,label,records,value='',required=false){
 const selected=records.find(p=>p.id===value);const base='picker-'+key;
 return `<div class="person-picker" data-picker><label for="${esc(base)}">${esc(label)}</label><div class="picker-input"><input id="${esc(base)}" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${esc(base)}-options" placeholder="${required?'Πληκτρολόγησε όνομα…':'Όνομα ή επώνυμο…'}" value="${esc(selected?.name||'')}" ${required?'required':''}><button type="button" class="picker-clear" aria-label="Καθαρισμός ${esc(label)}">×</button></div><select hidden aria-hidden="true" tabindex="-1" id="${esc(key)}" name="${esc(key)}"><option value="">Όλα</option>${records.map(p=>`<option value="${esc(p.id)}" data-name="${esc(p.name)}" data-city="${esc(p.city)}" data-email="${esc(p.email)}" ${p.id===selected?.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select><div class="picker-options" id="${esc(base)}-options" role="listbox" hidden></div></div>`;
}
export function bindPersonPickers(root){
 for(const el of root.querySelectorAll('[data-picker]')){
  if(el.dataset.bound)continue;el.dataset.bound='1';
  const input=el.querySelector('input'),select=el.querySelector('select'),list=el.querySelector('[role=listbox]');
  const records=[...select.options].filter(o=>o.value).map(o=>({id:o.value,name:o.dataset.name,city:o.dataset.city,email:o.dataset.email}));
  let shown=[],index=-1;
  const close=()=>{list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');index=-1;};
  const validate=()=>input.setCustomValidity(!select.value&&(input.value.trim()||input.required)?'Επίλεξε ένα όνομα από τις προτάσεις.':'');
  const highlight=()=>{[...list.querySelectorAll('[role=option]')].forEach((o,i)=>o.setAttribute('aria-selected',String(i===index)));if(index>=0){const o=list.children[index];input.setAttribute('aria-activedescendant',o.id);o.scrollIntoView({block:'nearest'});}else input.removeAttribute('aria-activedescendant');};
  const show=()=>{shown=personMatches(records,select.value?'':input.value);index=-1;list.innerHTML=shown.map((p,i)=>`<button type="button" tabindex="-1" id="${esc(input.id)}-option-${i}" role="option" aria-selected="false" data-pick-index="${i}"><strong>${esc(p.name)}</strong><small>${esc([p.city,p.email].filter(Boolean).join(' · ')||p.id)}</small></button>`).join('')||'<p class="picker-empty">Δεν βρέθηκαν ονόματα.</p>';list.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');};
  const choose=p=>{if(!p)return;select.value=p.id;input.value=p.name;validate();close();};
  input.addEventListener('focus',show);input.addEventListener('input',()=>{select.value='';validate();show();});
  input.addEventListener('keydown',e=>{if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close();}else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();if(list.hidden)show();if(shown.length){index=e.key==='ArrowDown'?Math.min(index+1,shown.length-1):Math.max(index-1,0);highlight();}}else if(e.key==='Enter'&&!list.hidden){e.preventDefault();if(index>=0)choose(shown[index]);else if(shown.length===1)choose(shown[0]);}});
  list.addEventListener('pointerdown',e=>e.preventDefault());list.addEventListener('click',e=>{const b=e.target.closest('[data-pick-index]');if(b)choose(shown[Number(b.dataset.pickIndex)]);});
  el.querySelector('.picker-clear').addEventListener('click',()=>{select.value='';input.value='';validate();input.focus();show();});
  el.addEventListener('focusout',e=>{if(!el.contains(e.relatedTarget))close();});validate();
 }
}
