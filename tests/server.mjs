// Simula Firestore + las reglas nuevas (memberEmails) en memoria
export function makeServer(initial) {
 const docs = JSON.parse(JSON.stringify(initial)); const msgs = {}; const store = {};
 const member = (id, me) => docs[id] && (docs[id].memberEmails || []).includes(me);
 const okPath = (path, me) => member(path.split('/')[1], me);
 const vers = {}; const bump = k => { vers[k] = (vers[k] || 0) + 1; };
 const api = { docs, msgs, store, handle(op, a) {
  if (op === 'tget') { const k = a.path.split('/').length > 2 ? a.path : 'main:' + a.path.split('/')[1]; const g = a.path.split('/').length > 2 ? api.handle('pget', { path: a.path, me: a.me }) : api.handle('get', { id: a.path.split('/')[1], me: a.me }); if (g && g.error) return g; return { data: g, v: vers[k] || 0 }; }
  if (op === 'txcommit') { for (const [k, ver] of Object.entries(a.reads)) if ((vers[k] || 0) !== ver) return { error: 'aborted' }; for (const w of a.writes) { const r = w.main ? api.handle('merge', { id: w.id, data: w.data, me: a.me }) : api.handle(w.merge ? 'pmerge' : 'pset', { path: w.path, data: w.data, me: a.me }); if (r && r.error) return r; } return {}; }
  if (['pset','pmerge'].includes(op)) bump(a.path); if (op === 'merge' || op === 'set') bump('main:' + a.id); if (op === 'batch') a.ops.forEach(o => bump(o.path));
  if (op === 'pset') { if (!okPath(a.path, a.me)) return { error: 'permission-denied' }; store[a.path] = a.data; return {}; }
  if (op === 'pget') { if (!okPath(a.path, a.me)) return { error: 'permission-denied' }; return store[a.path] || null; }
  if (op === 'pmerge') { if (!okPath(a.path, a.me)) return { error: 'permission-denied' }; store[a.path] = { ...(store[a.path] || {}), ...a.data }; return {}; }
  if (op === 'plist') { if (!okPath(a.path, a.me)) return { error: 'permission-denied' }; const depth = a.path.split('/').length + 1; return Object.entries(store).filter(([p]) => p.startsWith(a.path + '/') && p.split('/').length === depth).map(([p, data]) => ({ id: p.split('/').pop(), data })).sort((x, y) => (y.data.createdAt || 0) - (x.data.createdAt || 0)); }
  if (op === 'batch') { for (const o of a.ops) if (!okPath(o.path, a.me)) return { error: 'permission-denied' }; for (const o of a.ops) { if (o.op === 'set') store[o.path] = o.data; else delete store[o.path]; } return {}; }
  if (op === 'list') { if (a.email !== a.me) return { error: 'permission-denied' }; return Object.entries(docs).filter(([id, d]) => (d.memberEmails || []).includes(a.email)).map(([id, data]) => ({ id, data })); }
  if (op === 'get') { if (!docs[a.id]) return null; return member(a.id, a.me) ? docs[a.id] : { error: 'permission-denied' }; }
  if (op === 'set') { if (docs[a.id]) return { error: 'already-exists' }; if (!(a.data.memberEmails || []).includes(a.me)) return { error: 'permission-denied' }; docs[a.id] = a.data; return {}; }
  if (op === 'merge') { if (docs[a.id]) { if (!member(a.id, a.me) || !(a.data.memberEmails || []).includes(a.me)) return { error: 'permission-denied' };
   const old = docs[a.id], owner = old.ownerEmail || old.createdBy || '';
   if (a.data.memberEmails && (old.memberEmails || []).some(e => !a.data.memberEmails.includes(e)) && a.me !== owner) return { error: 'permission-denied' };
   if ('removedMembers' in a.data && JSON.stringify(a.data.removedMembers || {}) !== JSON.stringify(old.removedMembers || {}) && a.me !== owner) return { error: 'permission-denied' };
   if ('ownerEmail' in a.data && a.data.ownerEmail !== (old.ownerEmail || '')) { if (old.ownerEmail || a.data.ownerEmail !== a.me || a.me !== ((old.babyProfile?.family || [])[0]?.email || '').toLowerCase()) return { error: 'permission-denied' }; } docs[a.id] = { ...docs[a.id], ...a.data }; } else { if (!(a.data.memberEmails || []).includes(a.me)) return { error: 'permission-denied' }; docs[a.id] = a.data; } return {}; }
  if (op === 'msgs') { if (!member(a.bid, a.me)) return { error: 'permission-denied' }; return (msgs[a.bid] || []).slice(-150); }
  if (op === 'add') { if (!member(a.bid, a.me) || a.data.authorEmail !== a.me) return { error: 'permission-denied' }; (msgs[a.bid] = msgs[a.bid] || []).push({ id: 'm' + Math.random().toString(36).slice(2), ...a.data }); return {}; }
 } }; return api;
}
