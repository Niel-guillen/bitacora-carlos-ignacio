const DEV = window.__DEV || 'a';
const call = async (op, args) => JSON.parse(await window.__srv(op, JSON.stringify(args || {})) || 'null');
export const initializeApp = c => ({ c });
export const getFirestore = () => ({});
export const enableIndexedDbPersistence = async () => {};
export const doc = (db, ...segs) => ({ segs, col: segs[0], id: segs[segs.length - 1], path: segs.join('/') });
export const collection = (...a) => { const p = a.slice(1); return { path: p }; };
export const query = (c, ...cons) => ({ path: c.path, cons });
export const where = (f, op, v) => ({ t: 'where', f, op, v });
export const orderBy = (f, d) => ({ t: 'orderBy', f, d });
export const limit = n => ({ t: 'limit', n });
const me = () => DEV + '@x.com';
export const getDocs = async (q) => { const w = (q.cons || []).find(c => c.t === 'where'); if (!w) { const r = await call('plist', { path: q.path.join('/'), me: me() }); if (r && r.error) { const e = new Error(r.error); e.code = r.error; throw e; } return { docs: r.map(d => ({ id: d.id, data: () => d.data })) }; } const r = await call('list', { email: w.v, me: me() }); if (r && r.error) { const e = new Error(r.error); e.code = r.error; throw e; } return { docs: r.map(d => ({ id: d.id, data: () => d.data })) }; };
export const setDoc = async (ref, d) => { if (ref.segs.length > 2) { const r = await call('pset', { path: ref.path, data: d, me: me() }); if (r && r.error) { const e = new Error(r.error); e.code = r.error; throw e; } return; } const r = await call('set', { id: ref.id, data: d, me: me() }); if (r && r.error) { const e = new Error(r.error); e.code = r.error; throw e; } };
export const addDoc = async (c, d) => { const r = await call('add', { bid: c.path[1], data: d, me: me() }); if (r && r.error) { const e = new Error(r.error); e.code = r.error; throw e; } };
export const runTransaction = async (db, fn) => {
 const err = r => { if (r && r.error) { const e = new Error(r.error); e.code = r.error; throw e; } };
 for (let attempt = 0; attempt < 6; attempt++) {
  const reads = {}, writes = [];
  await fn({ get: async (ref) => { const g = await call('tget', { path: ref.path, me: me() }); err(g); reads[ref.segs.length > 2 ? ref.path : 'main:' + ref.id] = g.v; return { exists: () => !!g.data, data: () => g.data }; },
   set: (r, d, o) => { writes.push(r.segs.length > 2 ? { path: r.path, data: d, merge: !!(o && (o.merge || o.mergeFields)) } : { main: true, id: r.id, data: d }); } });
  const r = await call('txcommit', { reads, writes, me: me() });
  if (r && r.error === 'aborted') continue;
  err(r); return;
 }
 err({ error: 'aborted' }); };
export const onSnapshot = (target, cb, errCb) => {
 let last = null, stop = false;
 const tick = async () => { if (stop) return;
  const isQuery = !!target.cons;
  const r = isQuery ? (target.path[2] === 'messages' ? await call('msgs', { bid: target.path[1], me: me() }) : (await call('plist', { path: target.path.join('/'), me: me() }))?.error ? { error: 'permission-denied' } : (await call('plist', { path: target.path.join('/'), me: me() })).map(d => ({ id: d.id, ...d.data }))) : await call('get', { id: target.id, me: me() });
  if (r && r.error) { stop = true; errCb && errCb({ code: r.error }); return; }
  const s = JSON.stringify(r); if (s === last) return; last = s;
  if (isQuery) cb({ docs: (r || []).map(m => ({ id: m.id, data: () => m })) });
  else { window.__ACTIVE = target.id; cb({ exists: () => !!r, data: () => r, metadata: { hasPendingWrites: false } }); } };
 if (!target.cons) window.__ACTIVE = target.id;
 tick(); const t = setInterval(tick, 200); return () => { stop = true; clearInterval(t); };
};
const u = { displayName: 'Dev ' + DEV.toUpperCase(), email: DEV + '@x.com', providerData: [{ providerId: 'password' }], uid: 'u' + DEV };
export const getAuth = () => ({ currentUser: u });
export class GoogleAuthProvider { setCustomParameters() {} };
export const signInWithPopup = async () => ({ user: u }); export const signInWithRedirect = async () => {};
export const getRedirectResult = async () => null; export const signInWithEmailAndPassword = async () => ({ user: u });
export const createUserWithEmailAndPassword = async () => ({ user: u }); export const updateProfile = async () => {};
export const signOut = async () => {}; export const onAuthStateChanged = (a, cb) => { setTimeout(() => cb(u), 30); return () => {}; };

export const writeBatch = () => { const ops = []; return { set: (ref, data) => ops.push({ op: 'set', path: ref.path, data }), delete: (ref) => ops.push({ op: 'del', path: ref.path }), commit: async () => { const r = await call('batch', { ops, me: me() }); if (r && r.error) { const e = new Error(r.error); e.code = r.error; throw e; } } }; };
