import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../public/model.js';
import {instituteSeed,groupAudience} from '../public/institute.js';
import {library,communication,bindInstitute} from '../public/institute-ui.js';

test('theme opens immediately, series returns to same panel; group selection, search, preview and simulated send',async()=>{
 const s=instituteSeed(seed()),listeners={},elements=new Map();let view='communication',body='',title='',classes=new Set(),closed=false;
 const element=id=>{
   if(!elements.has(id))elements.set(id,{id,value:'',checked:false,disabled:false,innerHTML:'',textContent:'',classList:{add(...c){c.forEach(x=>classes.add(x))}},close(){closed=true},querySelectorAll(){return []}});
   return elements.get(id);
 };
 globalThis.document={getElementById:element,addEventListener:(name,fn)=>{listeners[name]=fn}};
 const render=()=>{element('page').innerHTML=view==='library'?library(s):communication(s);};
 const modal=(name,html)=>{title=name;body=html;classes.clear();closed=false};
 const finish=()=>{closed=true;render()};
 bindInstitute(s,{render,modal,finish});
 const click=async(action,id='')=>{const btn={dataset:{action:'inst-'+action,id},disabled:false};await listeners.click({target:{closest:()=>btn}})};
 const change=(id,value,checked=false)=>{const x=element(id);Object.assign(x,{value,checked});listeners.change({target:x})};
 const type=(id,value)=>{const x=element(id);x.value=value;listeners.input({target:x})};
 const select=(id,checked=true)=>listeners.change({target:{name:'ids',value:id,checked,closest:()=>true}});
 // Theme is opened immediately while background remains catalog.
 view='library';render();const theme=s.libraryThemes[0];
 await click('theme',theme.id);assert.equal(title,theme.title);assert(classes.has('unity-series-modal'));assert.match(body,/Σειρές και φάκελοι ασκήσεων/);assert.match(element('page').innerHTML,/Άνοιγμα θεματικής/);
 const series=s.librarySeries.find(x=>x.themeId===theme.id);
 if(series){await click('folder',series.id);assert.match(body,/unity-series-layout/);assert.match(body,/inst-themeview/);assert.match(body,/Περιγραφή της άσκησης/);assert.doesNotMatch(body,/<h3>Εισαγωγικές ασκήσεις<\/h3>/);const exercise=s.libraryItems.find(x=>x.seriesId===series.id);await click('editexercise',exercise.id);assert.match(body,/data-rich-editor/);assert.match(body,/name="allowPrint" checked/);assert.match(body,/name="richDescription"/);await click('themeview');assert.equal(title,theme.title);}
 // Individual tab contains every client, no misleading group selector.
 view='communication';await click('kind','clients');assert.doesNotMatch(element('page').innerHTML,/id="inst-recipient-group"/);for(const x of s.clients)assert.ok(element('page').innerHTML.includes(x.name));
 type('inst-recipient-query','Αλεξανδρα');assert.match(element('inst-recipient-list').innerHTML,/Αλεξάνδρα/);assert.doesNotMatch(element('inst-recipient-list').innerHTML,/Μιχάλης/);
 select(s.clients[0].id);type('inst-recipient-query','Μιχάλης');assert.equal(element('inst-to-count').textContent,1);
 await click('kind','therapists');assert.doesNotMatch(element('page').innerHTML,/id="inst-recipient-group"/);for(const x of s.therapists)assert.ok(element('page').innerHTML.includes(x.name));
 // Group checkbox is independent of the client membership selection.
 await click('kind','group');assert.match(element('page').innerHTML,/inst-include-therapists/);
 element('inst-recipient-query').value='';const group=s.groups[0];type('inst-group-query','no-match-zzz');assert.doesNotMatch(element('inst-recipient-group').innerHTML,new RegExp(group.id));type('inst-group-query',group.name);assert.ok(element('inst-recipient-group').innerHTML.includes(group.id));change('inst-recipient-group',group.id);
 const clients=groupAudience(s,group.id,false),all=groupAudience(s,group.id,true);
 assert(clients.length>0&&all.length>clients.length);assert.equal(element('inst-to-count').textContent,clients.length);
 change('inst-include-therapists','on',true);assert.equal(element('inst-to-count').textContent,all.length);
 change('inst-include-therapists','on',false);assert.equal(element('inst-to-count').textContent,clients.length);
 change('inst-include-therapists','on',true);
 type('inst-subject','Ενημέρωση');type('inst-body','Δοκιμαστικό κείμενο');
 await click('messagepreview');assert.equal(title,'Προεπισκόπηση email');assert(classes.has('mail-preview-modal'));assert.match(body,/compose-mail-frame/);assert.match(body,/unity-under-sun-stockcake.jpg/);assert.match(body,/inst-send/);
 await click('messageedit');assert(closed);await click('send');assert.equal(s.messages.length,0);
 await click('messagepreview');await click('send');assert.equal(s.messages.length,1);assert.equal(s.messages[0].ids.length,all.length);assert.match(s.messages[0].emailHtml,/unity-under-sun-stockcake.jpg/);assert.equal(s.messages[0].status,'simulated');
 await click('message',s.messages[0].id);assert.match(body,/compose-mail-frame/);assert.doesNotMatch(body,/data-action="inst-send"/);
 delete globalThis.document;
});
