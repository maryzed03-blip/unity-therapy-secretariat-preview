import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,decide} from '../public/model.js';
import {instituteSeed,report} from '../public/institute.js';
import {cooperationPage,financeFilters} from '../public/cooperation-ui.js';
import {chargeBalance,financialSummary,savePayment} from '../public/cooperation.js';
test('each finance tab has exactly one workflow; pending and historical entries are isolated',()=>{
 const s=seed();const open=cooperationPage(s,'finance'),review=cooperationPage(s,'review'),history=cooperationPage(s,'history');
 assert.match(open,/openCharge/);assert.doesNotMatch(open,/data-action="payment"/);
 assert.match(review,/data-action="payment" data-id="P01"/);assert.doesNotMatch(review,/data-id="P02"|openCharge/);
 assert.match(history,/data-action="paymentDetail" data-id="P02"/);assert.doesNotMatch(history,/data-id="P01"|openCharge/);
 assert.match(cooperationPage(s,'agreements'),/openAgreement/);
 assert.match(financeFilters(s,{},'','finance'),/Ληξιπρόθεσμη/);assert.doesNotMatch(financeFilters(s,{},'','finance'),/Απορριφθείσα/);
 assert.match(financeFilters(s,{},'','history'),/Απορριφθείσα/);
});
test('review actions move associated payment to history, reduce balance once, and reject with a reason',()=>{
 const s=seed(),c=s.charges[0];assert.equal(chargeBalance(s,c).remaining,3500);
 assert.throws(()=>decide(s,'payments','P01','rejected'));
 decide(s,'payments','P01','rejected',{reason:'Δεν εντοπίστηκε η συναλλαγή'});
 assert.equal(s.payments[0].reason,'Δεν εντοπίστηκε η συναλλαγή');assert.equal(chargeBalance(s,c).remaining,3500);
 assert.doesNotMatch(cooperationPage(s,'review'),/data-id="P01"/);assert.match(cooperationPage(s,'history'),/data-id="P01"/);
 const p=savePayment(s,{chargeId:c.id,amount:35,date:'2026-12-10',reference:'retry',method:'bank'},{id:()=> 'retry'});
 decide(s,'payments',p.id,'confirmed');assert.equal(chargeBalance(s,c).remaining,0);assert.throws(()=>decide(s,'payments',p.id,'confirmed'));
});
test('missing charge cannot be approved and unallocated money never counts as confirmed against charges',()=>{
 const s=seed();s.payments.push({id:'missing',therapist:'T01',cents:100,status:'pending'});
 assert.throws(()=>decide(s,'payments','missing','confirmed'));
 s.payments.push({id:'unallocated',therapist:'T02',cents:100,status:'confirmed'});
 assert.equal(financialSummary(s,'T02').confirmed,2500);assert.equal(financialSummary(s,'T02').unallocated,100);
});
test('empty financial register renders without fabricated rows; stats have no community data',()=>{
 const s=instituteSeed(seed());s.charges=[];s.payments=[];assert.equal(financialSummary(s).remaining,0);assert.doesNotMatch(cooperationPage(s,'finance'),/DEMO-ROOM/);assert.doesNotMatch(cooperationPage(s,'review'),/data-action="payment"/);assert.equal('communities' in s,false);assert.equal('communities' in report(s),false);
});
