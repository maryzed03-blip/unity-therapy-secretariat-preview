import test from 'node:test';
import assert from 'node:assert/strict';
import {descriptionDocument,descriptionText,descriptionHtml,normalizeDescription,captureDescription,richEditor,canPrintExercise,printExerciseButton,printExerciseMarkup} from '../public/exercise-richtext.js';
import {libraryCourse,libraryExercise,librarySeriesPanel} from '../public/library-view.js';
const text=n=>({nodeType:3,nodeValue:n});
const el=(tag,children=[],style={},attrs={})=>({nodeType:1,tagName:tag.toUpperCase(),style,childNodes:children,getAttribute:k=>attrs[k]??null});
test('capture preserves editable formatting and lists while discarding dangerous DOM',()=>{
 const dom={childNodes:[el('p',[el('strong',[text('Έντονα')]),text(' '),el('u',[text('Υπογράμμιση')]),el('span',[text(' Μεγάλα')],{fontSize:'24px'}),el('script',[text('bad')]),el('img',[],{}, {src:'evil'}),el('font',[text(' ✓')],{fontSize:'18px'})]),el('ul',[el('li',[text('Πρώτο')]),el('li',[text('Δεύτερο')])]),el('ol',[el('li',[text('Αρίθμηση')])])]};
 const doc=captureDescription(dom),html=descriptionHtml(doc);
 assert.match(html,/<strong>Έντονα<\/strong>/);assert.match(html,/<u>Υπογράμμιση<\/u>/);assert.match(html,/font-size:24px/);assert.match(html,/font-size:18px/);assert.match(html,/<ul><li>Πρώτο<\/li><li>Δεύτερο<\/li><\/ul>/);assert.match(html,/<ol><li>Αρίθμηση<\/li><\/ol>/);assert.doesNotMatch(html,/script|<img|bad|evil/);
 assert.equal(descriptionHtml(JSON.parse(JSON.stringify(doc))),html);assert.ok(descriptionText(doc).includes('✓'));
});
test('rich markup allows no arbitrary HTML or CSS and safely preserves legacy plain text',()=>{
 const doc={v:1,nodes:[{type:'span',size:'48;position:fixed',children:[{type:'text',text:'<img src=x onerror=alert(1)>'}],onclick:'alert(1)'}]};
 const html=descriptionHtml(doc);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img|style=| onclick=/);assert.throws(()=>normalizeDescription({v:1,nodes:[{type:'script',children:[]}]}));assert.throws(()=>descriptionDocument('bad JSON'));
 assert.match(descriptionHtml(null,'Πρώτη\nΔεύτερη'),/<p>Πρώτη<\/p><p>Δεύτερη<\/p>/);
});
test('editor includes numeric font size, formatting, lists, and hidden structured document',()=>{
 const html=richEditor({description:'Δοκιμή'},'description');for(const term of ['data-rich-size','type="number"','data-rich-command="bold"','data-rich-command="underline"','data-rich-command="insertUnorderedList"','data-rich-symbol','name="richDescription"','name="description"','contenteditable="true"'])assert.ok(html.includes(term),term);
});
test('theme panel omits repeated heading and uses explanation instead',()=>{
 const theme={title:'Προσωπική δύναμη',description:'Εδώ θα βρεις ασκήσεις για την ανάκτηση της δύναμής σου.',items:[],series:[]};
 const modal=libraryCourse(theme,{showTitle:false,folderAction:()=>'',action:()=>''});
 assert.doesNotMatch(modal,/<h2>Προσωπική δύναμη<\/h2>/);assert.ok(modal.includes(theme.description));assert.match(libraryCourse(theme,{folderAction:()=>'',action:()=>''}),/<h2>Προσωπική δύναμη<\/h2>/);
});
test('exercise view has a description label and prints only explicitly permitted visible content',()=>{
 const item={id:'a',title:'Παρατήρηση',descriptionDoc:descriptionDocument(null,'Κείμενο άσκησης'),allowPrint:true};
 const theme={title:'Θεματική',items:[{...item,seriesId:'s'},{...item,id:'b',allowPrint:false,seriesId:'s'}],series:[{id:'s',title:'Εισαγωγικές ασκήσεις'}]};
 const printAction=x=>'<button data-print="'+x.id+'">Εκτύπωση</button>';
 const a=librarySeriesPanel(theme,'s','a',{printAction}),b=librarySeriesPanel(theme,'s','b',{printAction});
 assert.match(a,/Περιγραφή της άσκησης/);assert.doesNotMatch(a,/<h3>Εισαγωγικές ασκήσεις<\/h3>/);assert.match(a,/data-print="a"/);assert.doesNotMatch(b,/data-print=/);
 for(const value of [false,null,undefined,'true',1]){assert.equal(canPrintExercise({allowPrint:value}),false);assert.equal(printExerciseButton({allowPrint:value},printAction),'');assert.throws(()=>printExerciseMarkup({allowPrint:value}));}
 assert.match(printExerciseMarkup(item),/Κείμενο άσκησης/);assert.match(libraryExercise(item,{printAction}),/data-print="a"/);
});
import {seed} from '../public/model.js';
import {instituteSeed,saveExercise,visibleItems} from '../public/institute.js';
import {brandDefaults,emailHtml,templates} from '../public/email-templates.js';
test('Secretariat save persists rich description and allows client print only when explicitly selected',()=>{
 const s=instituteSeed(seed()),theme=s.libraryThemes[0];
 const doc={v:1,nodes:[{type:'p',children:[{type:'strong',children:[{type:'text',text:'Βήμα'}]}]}]};
 const common={themeId:theme.id,title:'Νέα άσκηση',seriesId:'',richDescription:JSON.stringify(doc),status:'published',scope:'selected',clientIds:[s.clients[0].id]};
 const x=saveExercise(s,{...common,allowPrint:true},'',()=> 'test-exercise');
 assert.equal(x.allowPrint,true);assert.equal(x.text,'Βήμα');assert.deepEqual(x.descriptionDoc,doc);assert.equal(visibleItems(s,s.clients[0].id).find(y=>y.id===x.id).allowPrint,true);
 assert.equal(visibleItems(s,s.clients[1].id).some(y=>y.id===x.id),false);
 const edited=saveExercise(s,{...common,allowPrint:false},x.id);assert.equal(edited.allowPrint,false);assert.equal(descriptionHtml(edited.descriptionDoc),'<p><strong>Βήμα</strong></p>');
 const y=saveExercise(s,common,'',()=> 'default-exercise');assert.equal(y.allowPrint,false);
});
test('supplied Unity logo is used in footer; Therapy banner remains unchanged',()=>{
 assert.equal(brandDefaults.footerLogo,'https://demo.unityenergetics.org/wp-content/uploads/2026/11/9b097d05-f713-4f53-80a3-8ab94c2bcd78.png');
 const html=emailHtml(templates[0]);assert.match(html,/9b097d05-f713-4f53-80a3-8ab94c2bcd78.png/);assert.match(html,/unity-under-sun-stockcake.jpg/);
});
