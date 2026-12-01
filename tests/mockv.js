const LOGGED = !(window.__LOGGED_OUT);
const now=Date.now();
const remote={events:[
 {id:'ev-1',kind:'feed',timestamp:new Date(now-3*3600e3).toISOString(),ounces:3,feedType:'Fórmula',intervalHours:3,caregiver:'Carlos'},
 {id:'ev-2',kind:'feed',timestamp:new Date(now-20*3600e3).toISOString(),ounces:6,feedType:'Leche Materna',intervalHours:3,caregiver:'Claudia'},
 {id:'dp-1',kind:'diaper',timestamp:new Date(now-2*3600e3).toISOString(),diaperType:'Pipí',caregiver:'Carlos'},
 {id:'dp-2',kind:'diaper',timestamp:new Date(now-5*3600e3).toISOString(),diaperType:'Popó',caregiver:'Claudia'},
 {id:'sl-1',kind:'sleep',timestamp:new Date(now-6*3600e3).toISOString(),durationMinutes:95,caregiver:'Claudia'}],
 growth:[{id:'gr-1',date:'2026-11-20',weightKg:3.3,heightCm:50},{id:'gr-2',date:'2026-11-27',weightKg:3.45,heightCm:50.5}],meds:[],updatedAt:now, babyProfile:{name:'Carlos Ignacio'}};
window.__remote = window.__remote || remote;
export const initializeApp=c=>({c});
export const getFirestore=()=>({});export const doc=(...a)=>({a});
export const setDoc=async(r,d)=>{(window.__pushed=window.__pushed||[]).push(d); window.__remote={...window.__remote,...d}};
export const runTransaction=async(db,fn)=>fn({get:async()=>({exists:()=>!!window.__remote,data:()=>window.__remote}),set:(r,d,o)=>{(window.__pushed=window.__pushed||[]).push(d);window.__remote={...window.__remote,...d}}});
export const enableIndexedDbPersistence=async()=>{};
export const onSnapshot=(r,cb)=>{setTimeout(()=>cb({exists:()=>true,data:()=>window.__remote,metadata:{hasPendingWrites:false}}),50);return()=>{}};
const u={displayName:'Carlos Guillén',email:'p@x.com',providerData:[{providerId:'password'}],uid:'u1'};
export const getAuth=()=>({currentUser:LOGGED?u:null});
export class GoogleAuthProvider{setCustomParameters(){}};
export const signInWithPopup=async()=>({user:u});export const signInWithRedirect=async()=>{};
export const getRedirectResult=async()=>null;export const signInWithEmailAndPassword=async()=>({user:u});
export const createUserWithEmailAndPassword=async()=>({user:u});export const updateProfile=async()=>{};
export const signOut=async()=>{};export const onAuthStateChanged=(a,cb)=>{setTimeout(()=>cb(LOGGED?u:null),30);return()=>{}};
export const collection=(...a)=>({path:a.slice(1)}); export const query=(c,...cons)=>({path:c.path,cons}); export const where=()=>({t:'where'}); export const orderBy=()=>({}); export const limit=()=>({});
export const getDocs=async()=>{throw Object.assign(new Error('unsupported'),{code:'unimplemented'})}; export const addDoc=async()=>{};
export const writeBatch=()=>({set(){},delete(){},commit:async()=>{}});
