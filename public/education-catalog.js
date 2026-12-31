// Canonical catalogue read-model. Never invent programme lengths or required hours.
import {tracks,studyLabel,programmes} from './education.js';
export function catalogTracks(s){if(Array.isArray(s.educationCatalog))return Object.fromEntries(s.educationCatalog.filter(p=>p.active!==false).map(p=>[p.code,p.title]));return tracks;}
export function catalogStages(s){const labels=new Set();for(const p of s.educationCatalog??[]){if(p.active===false)continue;for(let i=1;i<=Number(p.duration_years||0)&&i<=20;i++)labels.add(i+'ο έτος');}for(const t of s.therapists??[])for(const [k,p] of Object.entries(programmes(t)))if(p.enabled)labels.add(studyLabel(t,k));return [...labels].sort((a,b)=>a.localeCompare(b,'el',{numeric:true}));}
