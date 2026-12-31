import {normalize} from './therapists.js';
import {today,validDate} from './education.js';
export const instituteTherapist={id:'institute',name:'Unity Energetics Institute — προς ανάθεση σε θεραπευτή'};
export const therapistChoices=s=>[instituteTherapist,...s.therapists.filter(t=>t.active)];
const emailKey=x=>String(x??'').trim().toLowerCase();
const validEmail=x=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
export const registryRows=s=>[...s.clients,...(s.interested??[]),...s.therapists];
export function saveInterested(s,id,v,{uuid=()=>crypto.randomUUID()}={}){
 s.interested??=[];const previous=id?s.interested.find(p=>p.id===id):null;
 if(id&&!previous)throw Error('Η εγγραφή δεν βρέθηκε.');
 const p={...previous};for(const k of ['name','email','phone','city','registered'])if(Object.hasOwn(v,k))p[k]=String(v[k]??'').trim();
 p.registered||=today();if(!p.name||!validEmail(p.email)||!validDate(p.registered)||p.registered>today())throw Error('Απαιτούνται ονοματεπώνυμο, έγκυρο email και ημερομηνία.');
 if(registryRows(s).some(x=>x.id!==id&&emailKey(x.email)===emailKey(p.email)))throw Error('Το email υπάρχει ήδη στο μητρώο. Χρειάζεται έλεγχος ταυτότητας.');
 if(previous?.account==='connected'&&emailKey(previous.email)!==emailKey(p.email))throw Error('Απαιτείται επαληθευμένη αλλαγή email.');
 if(previous){if(emailKey(previous.email)!==emailKey(p.email))p.account='none';Object.assign(previous,p);return previous;}
 p.id=uuid();p.account='none';p.portalAccess='interested';s.interested.push(p);return p;
}
export function parseContacts(raw,s){
 const seen=new Set(),rows=[];
 for(const [index,line] of String(raw??'').split(/\r?\n/).entries()){
  if(!line.trim())continue;let parts=line.trim().split(/\t|;|,(?=\s|[^,])/).map(x=>x.trim()).filter(Boolean);if(parts.length===1){const email=line.match(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/),phone=line.match(/(?:^|\s)(\+?\d[\d ().-]{6,19}\d)(?:$|\s)/);if(email){let rest=line.replace(email[0],'');if(phone)rest=rest.replace(phone[1],'');parts=[rest.trim(),email[0],phone?.[1]].filter(Boolean);}}
  if(parts.every(x=>/^(ονοματεπώνυμο|όνομα|επώνυμο|name|email|e-mail|τηλέφωνο|phone|πόλη|περιοχή)$/i.test(x)))continue;
  const emails=parts.filter(validEmail);const phones=parts.filter(x=>/^\+?[\d\s().-]{7,20}$/.test(x)&&x.replace(/\D/g,'').length>=7);
  const rest=parts.filter(x=>!emails.includes(x)&&!phones.includes(x));const name=rest[0]??'',email=emails[0]??'',phone=phones[0]??'',city=rest.slice(1).join(', ');
  const key=emailKey(email);let error='';
  if(!name||emails.length!==1||phones.length>1)error='Ελέγξτε όνομα, email και τηλέφωνο';
  else if(seen.has(key)||registryRows(s).some(p=>emailKey(p.email)===key))error='Υπάρχει ήδη — δεν δημιουργείται δεύτερη εγγραφή';
  if(key)seen.add(key);rows.push({line:index+1,name,email,phone,city,error});
 }
 return rows;
}
export function invitationCandidates(rows){return rows.filter(p=>validEmail(p.email)&&p.account!=='connected'&&p.account!=='pending'&&p.account!=='preview');}
export function previewInvitations(rows){const candidates=invitationCandidates(rows);for(const p of candidates)p.account='preview';return candidates.length;}
export function searchInterested(s,q=''){const words=normalize(q).split(/\s+/).filter(Boolean);return (s.interested??[]).filter(p=>words.every(w=>normalize([p.name,p.email,p.phone,p.city].join(' ')).includes(w))).sort((a,b)=>a.name.localeCompare(b.name,'el'));}

export function promoteInterested(s,id,saveClient,values){const p=s.interested.find(x=>x.id===id);if(!p)throw Error('Η εγγραφή δεν βρέθηκε.');if(p.account==='connected'&&emailKey(values.email)!==emailKey(p.email))throw Error('Απαιτείται επαληθευμένη αλλαγή email.');const staged={...s,interested:s.interested.filter(x=>x.id!==id),clients:[...s.clients]};const c=saveClient(staged,null,{...p,...values,portalAccess:'interested'},{uuid:()=>id});c.account=p.account;s.interested=staged.interested;s.clients=staged.clients;return c;}
