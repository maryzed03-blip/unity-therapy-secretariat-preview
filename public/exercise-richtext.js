// A small, portable description document. Never store or render arbitrary HTML.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const allowed=new Set(['p','div','ul','ol','li','strong','em','u','span','br','text']);
const clampSize=n=>Number.isInteger(Number(n))&&Number(n)>=10&&Number(n)<=48?Number(n):null;
const fromPlain=text=>({v:1,nodes:String(text??'').split(/\r?\n/).map(line=>({type:'p',children:line?[{type:'text',text:line}]:[{type:'br'}]}))});
export function normalizeDescription(value){
 const doc=typeof value==='string'?JSON.parse(value):value;
 if(!doc||doc.v!==1||!Array.isArray(doc.nodes))throw Error('Μη έγκυρο περιεχόμενο άσκησης.');
 let count=0,length=0;
 const walk=(n,depth)=>{
  if(++count>10000||depth>32||!n||!allowed.has(n.type))throw Error('Μη έγκυρη ή υπερβολικά μεγάλη περιγραφή.');
  if(n.type==='text'){if(typeof n.text!=='string')throw Error('Μη έγκυρη περιγραφή.');length+=n.text.length;if(length>60000)throw Error('Η περιγραφή μπορεί να έχει έως 60.000 χαρακτήρες.');return {type:'text',text:n.text};}
  if(n.type==='br')return {type:'br'};
  if(!Array.isArray(n.children))throw Error('Μη έγκυρη περιγραφή.');
  const result={type:n.type,children:n.children.map(x=>walk(x,depth+1))};
  if(n.type==='span'&&clampSize(n.size))result.size=clampSize(n.size);
  return result;
 };
 return {v:1,nodes:doc.nodes.map(x=>walk(x,0))};
}
export function descriptionDocument(value,plain=''){return value===undefined||value===null||value===''?normalizeDescription(fromPlain(plain)):normalizeDescription(value);}
export function descriptionText(doc){
 const block=new Set(['p','div','li','ul','ol']);
 const walk=n=>n.type==='text'?n.text:n.type==='br'?'\n':n.children.map(walk).join('')+(block.has(n.type)?'\n':'');
 return normalizeDescription(doc).nodes.map(walk).join('').replace(/\n+$/,'');
}
export function descriptionHtml(doc,plain=''){
 let safe;try{safe=descriptionDocument(doc,plain);}catch{safe=fromPlain(String(plain??'').slice(0,60000));}
 const walk=n=>{if(n.type==='text')return esc(n.text);if(n.type==='br')return '<br>';const attr=n.type==='span'&&n.size?' style="font-size:'+n.size+'px"':'';return '<'+n.type+attr+'>'+n.children.map(walk).join('')+'</'+n.type+'>';};
 return safe.nodes.map(walk).join('');
}
export const canPrintExercise=item=>item?.allowPrint===true;
export const printPermissionLabel=item=>canPrintExercise(item)?'Εκτύπωση: Επιτρέπεται':'Εκτύπωση: Δεν επιτρέπεται';
export function printExerciseButton(item,makeButton){return canPrintExercise(item)?makeButton(item):'';}
export function printExerciseMarkup(item){
 if(!canPrintExercise(item))throw Error('Δεν επιτρέπεται η εκτύπωση αυτής της άσκησης.');
 return '<header class="unity-print-brand">Unity Energetics Institute</header><h1>'+esc(item.title)+'</h1><h2>Περιγραφή της άσκησης</h2><div class="unity-rich-content">'+descriptionHtml(item.descriptionDoc,item.text||item.description||'')+'</div>';
}
export function printExercise(item){
 const html=printExerciseMarkup(item);
 const doc=document,body=doc.body;
 if(body.classList.contains('unity-exercise-printing'))return;
 const sheet=doc.createElement('article');sheet.className='unity-exercise-print-sheet';sheet.innerHTML=html;body.appendChild(sheet);body.classList.add('unity-exercise-printing');
 let cleanupTimer;const cleanup=()=>{clearTimeout(cleanupTimer);sheet.remove();body.classList.remove('unity-exercise-printing');window.removeEventListener('afterprint',cleanup);};
 window.addEventListener('afterprint',cleanup,{once:true});
 try{window.print();}catch(err){cleanup();throw err;}
 // afterprint is the normal cleanup; this is a fallback for browsers that never fire it.
 if(body.classList.contains('unity-exercise-printing'))cleanupTimer=setTimeout(cleanup,120000);
}
// Interpret only known DOM nodes, discard everything else (including all attributes except numeric size).
const fontSizeMap={1:10,2:13,3:16,4:18,5:24,6:32,7:48};
export function captureDescription(editor){
 const drop=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','IMG','VIDEO','AUDIO','INPUT','BUTTON','LINK','META','TEMPLATE']);
 const walk=node=>{
  if(node.nodeType===3)return [{type:'text',text:node.nodeValue||''}];
  if(node.nodeType!==1||drop.has(node.tagName))return [];
  const tag=node.tagName.toLowerCase(),children=[...node.childNodes].flatMap(walk),style=node.style||{};
  if(tag==='br')return [{type:'br'}];
  let out=children;
  if(['p','div','ul','ol','li'].includes(tag))out=[{type:tag,children:out}];
  else if(['b','strong','i','em','u'].includes(tag))out=[{type:({b:'strong',i:'em'})[tag]||tag,children:out}];
  // Browser editing commands may emit CSS rather than semantic tags.
  if(!['b','strong'].includes(tag)&&(/^(bold|[6-9]00)$/.test(style.fontWeight||'')))out=[{type:'strong',children:out}];
  if(!['i','em'].includes(tag)&&style.fontStyle==='italic')out=[{type:'em',children:out}];
  if(tag!=='u'&&/(^|\s)underline(\s|$)/.test(style.textDecorationLine||style.textDecoration||''))out=[{type:'u',children:out}];
  const px=/^(\d+)px$/.exec(style.fontSize||''),size=px?clampSize(px[1]):tag==='font'?fontSizeMap[node.getAttribute('size')]:null;
  if(size)out=[{type:'span',size,children:out}];
  return out;
 };
 return normalizeDescription({v:1,nodes:[...editor.childNodes].flatMap(walk)});
}
const btn=(command,label,title)=>'<button type="button" class="unity-rich-tool" data-rich-command="'+command+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+label+'</button>';
export function richEditor(item={},plainName='text'){
 const doc=descriptionDocument(item.descriptionDoc,item.text||item.description||'');
 return '<section class="unity-rich-editor" data-rich-editor><div class="unity-rich-label" id="exercise-description-label">Περιγραφή της άσκησης</div><div class="unity-rich-toolbar" role="toolbar" aria-label="Μορφοποίηση περιγραφής"><label class="unity-rich-size">Μέγεθος <input data-rich-size type="number" min="10" max="48" step="1" value="16" aria-label="Μέγεθος γραμματοσειράς σε pixel"><span>px</span></label>'+btn('bold','<b>B</b>','Έντονα')+btn('italic','<i>I</i>','Πλάγια')+btn('underline','<u>U</u>','Υπογράμμιση')+btn('insertUnorderedList','• ≡','Λίστα με κουκκίδες')+btn('insertOrderedList','1. ≡','Αριθμημένη λίστα')+'<label class="unity-rich-symbol"><select data-rich-symbol aria-label="Εισαγωγή συμβόλου"><option value="">Σύμβολα ▾</option>'+['•','◦','▪','✓','★','→','—','♥','☀','❖','✦','…'].map(s=>'<option>'+s+'</option>').join('')+'</select></label>'+btn('removeFormat','Tx','Καθαρισμός μορφοποίησης')+btn('undo','↶','Αναίρεση')+btn('redo','↷','Επανάληψη')+'</div><div class="unity-rich-content unity-rich-editable" data-rich-content contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="exercise-description-label" data-placeholder="Γράψε την περιγραφή, τις οδηγίες ή τα βήματα της άσκησης…">'+descriptionHtml(doc)+'</div><input type="hidden" name="richDescription" data-rich-value value="'+esc(JSON.stringify(doc))+'"><input type="hidden" name="'+esc(plainName)+'" data-rich-plain value="'+esc(descriptionText(doc))+'"><small class="unity-rich-help">Επίλεξε κείμενο για να αλλάξεις τη μορφοποίηση.</small></section>';
}
export function syncRichEditors(root){
 for(const box of root.querySelectorAll('[data-rich-editor]')){
  const doc=captureDescription(box.querySelector('[data-rich-content]'));
  box.querySelector('[data-rich-value]').value=JSON.stringify(doc);
  box.querySelector('[data-rich-plain]').value=descriptionText(doc);
 }
}
export function bindRichEditors(root){
 if(!root?.querySelectorAll)return;
 for(const box of root.querySelectorAll('[data-rich-editor]')){
  if(box.dataset.richBound)continue;box.dataset.richBound='true';
  const editor=box.querySelector('[data-rich-content]'),toolbar=box.querySelector('.unity-rich-toolbar'),size=toolbar.querySelector('[data-rich-size]'),symbol=toolbar.querySelector('[data-rich-symbol]');
  const document=editor.ownerDocument,win=document.defaultView;
  let saved=null,nextFontSize=16;
  const valid=r=>r&&editor.contains(r.startContainer)&&editor.contains(r.endContainer);
  const remember=()=>{const sel=win.getSelection();if(sel?.rangeCount&&valid(sel.getRangeAt(0)))saved=sel.getRangeAt(0).cloneRange();};
  const restore=()=>{editor.focus({preventScroll:true});const sel=win.getSelection();if(!valid(saved)){saved=document.createRange();saved.selectNodeContents(editor);saved.collapse(false);}sel.removeAllRanges();sel.addRange(saved);};
  const convertFont=()=>{for(const f of editor.querySelectorAll('font[size="7"]')){f.style.fontSize=nextFontSize+'px';f.removeAttribute('size');}};
  const sync=()=>{try{convertFont();syncRichEditors(box.parentElement);box.classList.remove('rich-error');}catch{box.classList.add('rich-error');}};
  const exec=(cmd,val)=>{restore();if(cmd==='fontSize')document.execCommand('styleWithCSS',false,false);document.execCommand(cmd,false,val);convertFont();remember();sync();};
  for(const name of ['mouseup','keyup','focusout'])editor.addEventListener(name,remember);
  editor.addEventListener('input',()=>{sync();remember();});
  toolbar.addEventListener('pointerdown',ev=>{remember();if(ev.target.closest('button'))ev.preventDefault();});
  toolbar.addEventListener('mousedown',ev=>{if(ev.target.closest('button'))ev.preventDefault();});
  toolbar.addEventListener('click',ev=>{const b=ev.target.closest('[data-rich-command]');if(b)exec(b.dataset.richCommand,null);});
  size.addEventListener('change',()=>{const n=clampSize(size.value);if(!n){size.value=nextFontSize;return;}nextFontSize=n;exec('fontSize','7');});
  size.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();size.dispatchEvent(new win.Event('change'));}});
  symbol.addEventListener('change',()=>{if(symbol.value){exec('insertText',symbol.value);symbol.value='';}});
  editor.addEventListener('paste',ev=>{ev.preventDefault();remember();exec('insertText',ev.clipboardData?.getData('text/plain')||'');});
  editor.addEventListener('drop',ev=>{ev.preventDefault();remember();exec('insertText',ev.dataTransfer?.getData('text/plain')||'');});
 }
}
