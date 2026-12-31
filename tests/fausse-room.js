(() => {
  const perte = 0.08, lat = 90, moi = Math.random().toString(36).slice(2, 12);
  function salle(nom) {
    const ch = new BroadcastChannel('salle-' + nom), P = new Map(), L = []; let mien = {}, ferme = false, prevu = false;
    const snap = () => Object.freeze([...P.entries()].map(([peer, v]) => ({ peer, by: null, isMe: peer === moi, sameTab: peer === moi, kind: 'viewer', guest: false, presence: v.p, updatedAt: v.t })));
    let vue = snap(); const dire = () => { if (prevu) return; prevu = true; setTimeout(() => { prevu = false; const av = vue; vue = snap(); L.forEach((f) => f({ peers: vue, joined: vue.filter((p) => !av.some((q) => q.peer === p.peer)), left: av.filter((p) => !vue.some((q) => q.peer === p.peer)), updated: vue })); }, 16); };
    P.set(moi, { p: {}, t: Date.now(), vu: Infinity }); const envoyer = (force) => { if (!ferme && (force || Math.random() > perte)) { const m = { peer: moi, p: JSON.parse(JSON.stringify(mien)) }; setTimeout(() => { if (!ferme) ch.postMessage(m); }, lat * (0.6 + Math.random() * 0.8)); } };
    let att = 0; const bientot = () => { if (!att) att = setTimeout(() => { att = 0; envoyer(); }, 33); }; const vie = setInterval(() => { envoyer(); for (const [k, v] of P) if (Date.now() - v.vu > 2500) { P.delete(k); dire(); } }, 700);
    ch.onmessage = ({ data: d }) => { if (d.bye) { P.delete(d.peer); dire(); return; } const v = P.get(d.peer); if (!v) envoyer(true); const j = JSON.stringify(d.p); if (v && v.j === j) { v.vu = Date.now(); return; } P.set(d.peer, { p: d.p, j, t: Date.now(), vu: Date.now() }); dire(); };
    addEventListener('pagehide', () => ch.postMessage({ peer: moi, bye: 1 })); envoyer(true);
    return { name: nom, presence: async (x) => { const n = { ...mien }; for (const k in x) if (x[k] === null) delete n[k]; else n[k] = JSON.parse(JSON.stringify(x[k])); const o = new TextEncoder().encode(JSON.stringify(n)).length; window.__max = Math.max(window.__max || 0, o); if (o > 4096) { window.__trop = (window.__trop || 0) + 1; throw Object.assign(new Error('trop gros ' + o), { code: 'invalid_argument' }); } mien = n; P.set(moi, { p: Object.freeze(n), t: Date.now(), vu: Infinity }); dire(); bientot(); },
      peers: () => vue, onPeers: (f) => { L.push(f); setTimeout(() => f({ peers: vue, joined: vue, left: [], updated: [] }), 0); return () => L.splice(L.indexOf(f), 1); }, connected: () => true, onConnection: (f) => { setTimeout(() => f(true)); return () => {}; }, leave: async () => { ferme = true; clearInterval(vie); ch.postMessage({ peer: moi, bye: 1 }); setTimeout(() => ch.close(), 50); } };
  }
  const hall = salle('hall'); window.claude = { use: async (n) => (n === 'room' && !/sansroom/.test(location.hash) ? { ...hall, join: async (x) => salle(x) } : null) };
})();
