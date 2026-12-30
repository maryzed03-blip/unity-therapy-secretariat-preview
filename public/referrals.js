// Local synthetic referral inbox. The production portal must replace this with an authenticated API.
export const referralKey='unity-referrals-synthetic-v1';
export const referralTypes={individual:'Ατομική ψυχοθεραπεία',group:'Ομαδική ψυχοθεραπεία',both:'Ατομική και ομαδική ψυχοθεραπεία'};
export const modes={physical:'Διά ζώσης',online:'Διαδικτυακά',either:'Και τα δύο / ευέλικτα'};
export const experiences={yes:'Ναι',no:'Όχι',undisclosed:'Προτιμώ να μην απαντήσω'};
export const sources={form:'Φόρμα ενδιαφέροντος',portal:'Client Portal',secretariat:'Γραμματεία'};
const clean=(v,n=180)=>String(v??'').trim().slice(0,n);
export function createReferral(values,{id=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),source='form'}={}){
 const name=clean(values.name),email=clean(values.email).toLowerCase(),phone=clean(values.phone,40),city=clean(values.city),type=clean(values.type),mode=clean(values.mode),experience=clean(values.experience);
 if(!name||!email||!phone||!city||!Object.hasOwn(referralTypes,type)||!Object.hasOwn(modes,mode)||!Object.hasOwn(experiences,experience))throw Error('Συμπληρώστε όλα τα πεδία ενδιαφέροντος.');
 if(!/^[^\s@]+@[^\s@]+\.invalid$/i.test(email))throw Error('Στη δοκιμή χρησιμοποιήστε μόνο επινοημένο email με κατάληξη .invalid.');
 if(!/^[+\d\s().-]{5,40}$/.test(phone)||phone.replace(/\D/g,'').length<5)throw Error('Συμπληρώστε ένα δοκιμαστικό τηλέφωνο.');
 if(values.demoConsent!==true)throw Error('Επιβεβαιώστε ότι χρησιμοποιείτε αποκλειστικά επινοημένα δεδομένα.');
 return {id:id(),name,email,phone,city,type,mode,experience,source:Object.hasOwn(sources,source)?source:'form',createdAt:now(),status:'new',therapist:null,requestedTypes:type==='both'?['individual','group']:[type]};
}
export function readReferrals(storage){try{const data=JSON.parse(storage.getItem(referralKey)||'[]');return Array.isArray(data)?data.filter(r=>r&&typeof r.id==='string'&&typeof r.email==='string'&&/\.invalid$/i.test(r.email)):[];}catch{return []}}
export function saveReferral(storage,r){const rows=readReferrals(storage);
 // An unprocessed duplicate is flagged, not silently added. A new enquiry after a closed one is allowed.
 const duplicate=rows.find(x=>x.email===r.email&&x.requestedTypes?.some(t=>r.requestedTypes.includes(t))&&['new','assigned','accepted'].includes(x.status));
 if(duplicate)throw Error('Υπάρχει ήδη ανοικτό αίτημα για το ίδιο email και είδος θεραπείας.');
 storage.setItem(referralKey,JSON.stringify([...rows,r]));return r;
}
export function syncReferrals(state,storage){const rows=readReferrals(storage);const ids=new Set(rows.map(r=>r.id));state.requests=state.requests.filter(r=>!r.localReferral||ids.has(r.id));for(const row of rows){const existing=state.requests.find(r=>r.id===row.id);if(existing)Object.assign(existing,row,{localReferral:true});else state.requests.push({...row,localReferral:true});}return state.requests;}
export function persistReferralState(state,storage,id){const records=readReferrals(storage),r=state.requests.find(x=>x.id===id&&x.localReferral);if(!r)return;storage.setItem(referralKey,JSON.stringify(records.map(x=>x.id===id?{...x,status:r.status,therapist:r.therapist}:x)));}
export function requestRows(rows){return [['Κωδικός','Ημερομηνία υποβολής','Ονοματεπώνυμο','Email','Τηλέφωνο','Περιοχή','Ενδιαφέρον','Τρόπος','Προηγούμενη ψυχοθεραπεία','Προέλευση','Κατάσταση','Κωδικός θεραπευτή'],...rows.map(r=>[r.id,r.createdAt||'',r.name,r.email||'',r.phone||'',r.city,referralTypes[r.type]||r.type,modes[r.mode]||'',experiences[r.experience]||'',sources[r.source]||'Δοκιμαστική εγγραφή',({new:'Νέο αίτημα',assigned:'Προς αποδοχή',accepted:'Αποδεκτό',closed:'Αρχειοθετημένο'})[r.status]||r.status,r.therapist||''])];}
