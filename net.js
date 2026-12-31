// Réseau de la coop : relie 2 à 4 téléphones, par la « room » de claude.ai (présence uniquement) ou, ailleurs, par salle.js.
// Un téléphone est le patron : il détient l'état et le diffuse. Les autres lui envoient des actions numérotées,
// répétées jusqu'à l'accusé de réception : un message perdu ne casse rien. Tout ce qui arrive est nettoyé avant usage.
(function () {
  const LETTRES = 'ABCDEFGHJKLMNPRSTUVWXYZ', MORCEAU = 1700;
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };
  const deb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const flux = async (u, F) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(F)).arrayBuffer());
  async function coder(o) { const u = new TextEncoder().encode(JSON.stringify(o)); if (typeof CompressionStream === 'function') try { return 'z' + b64(await flux(u, new CompressionStream('deflate-raw'))); } catch (e) { /* sans compression */ } return 'n' + b64(u); }
  async function decoder(t) { const u = deb64(t.slice(1)); return JSON.parse(new TextDecoder().decode(t[0] === 'z' ? await flux(u, new DecompressionStream('deflate-raw')) : u)); }
  // Retire de tout texte reçu les caractères qui pourraient former du HTML ; borne profondeur et tailles
  function propre(x, p = 0) {
    if (typeof x === 'string') return x.slice(0, 400).replace(/'/g, '’').replace(/[<>"`]/g, '');
    if (typeof x === 'number') return Number.isFinite(x) ? x : 0; if (typeof x === 'boolean' || x === null) return x;
    if (p > 8 || typeof x !== 'object') return null; if (Array.isArray(x)) return x.slice(0, 400).map((y) => propre(y, p + 1));
    const o = {}; for (const k of Object.keys(x).slice(0, 120)) if (/^[\w$-]{1,41}$/.test(k) && !(k in Object.prototype)) o[k] = propre(x[k], p + 1); return o;
  }
  const alea = (n, L) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => L[x % L.length]).join('');
  let room = null, essai = null;
  const dispo = () => (essai = essai || (async () => { if (!window.claude || typeof window.claude.use !== 'function') { room = window.Salle ? window.Salle.ouvrir() : null; return room; } room = await window.claude.use('room'); return room; })().catch(() => null));

  // Parties ouvertes autour de moi : le patron s'annonce dans le hall commun
  function annonces(fn) {
    if (!room) return () => {};
    return room.onPeers(({ peers }) => { const vus = new Set(); fn(peers.filter((p) => !p.sameTab && p.presence.hote && /^[A-Z]{4}$/.test(p.presence.hote.c) && !vus.has(p.presence.hote.c) && vus.add(p.presence.hote.c)).map((p) => ({ code: p.presence.hote.c, nom: propre(String(p.presence.hote.n || 'Quelqu’un')).slice(0, 14) }))); }, () => fn([]));
  }

  async function ouvrir({ code, hote, moi, sur }) { // moi = {u, n, c} ; sur = rappels {joueurs, etat, direct, action, perdu, lien}
    if (!(await dispo())) throw new Error('indisponible');
    code = code || alea(4, LETTRES); const nom = 'bc-' + code.toLowerCase(), R = await (room.perso ? room.join(nom, hote) : room.join(nom)), patience = room.perso ? 16000 : 5000;
    const N = { code, hote, moi }; let joueurs = [], ferme = false, seq = 0, file = [], faits = {}, doc = null, docId = 0, tour = 0, recu = {}, lu = 0, dirVu = null, dernierHote = Date.now(), vuHote = false, absent = false;
    const poser = (p) => R.presence(p).catch(() => {});
    const lire = () => {
      const m = new Map(); // un joueur = un identifiant ; le plus récent gagne après un rechargement
      R.peers().forEach((p) => { const x = p.presence; if (p.kind !== 'viewer' || !x || typeof x.u !== 'string' || !/^[a-z0-9]{8}$/.test(x.u)) return; const v = m.get(x.u); if (!v || p.sameTab || (!v.moi && p.updatedAt > v.maj)) m.set(x.u, { u: x.u, n: propre(String(x.n || 'Joueur')).slice(0, 12), c: Math.max(0, Math.min(5, x.c | 0)), hote: x.r === 'h', moi: p.sameTab, x, maj: p.updatedAt, t0: +x.t0 || 0 }); });
      return [...m.values()].sort((a, b) => a.t0 - b.t0 || (a.u < b.u ? -1 : 1)).slice(0, 4);
    };
    async function surPairs() {
      if (ferme) return; joueurs = lire(); sur.joueurs(joueurs);
      if (N.hote) {
        const conflit = joueurs.find((j) => j.hote && !j.moi); if (conflit && conflit.t0 < moi.t0) { sur.perdu('conflit'); return; }
        let neuf = false;
        for (const j of joueurs) { if (j.moi || !Array.isArray(j.x.q)) continue; for (const e of j.x.q.slice(0, 12)) { if (!Array.isArray(e) || !(e[0] > (faits[j.u] || 0))) continue; faits[j.u] = e[0] | 0; neuf = true; try { sur.action(j, propre(e[1])); } catch (err) { console.error(err); } } }
        if (neuf) poser({ a: { ...faits } });
      } else {
        const h = joueurs.find((j) => j.hote); if (!h) return; vuHote = true; dernierHote = Date.now(); if (absent) { absent = false; sur.lien(true); }
        const acq = h.x.a && +h.x.a[moi.u]; if (acq) { const av = file.length; file = file.filter((e) => e[0] > acq); if (file.length !== av) poser({ q: file }); }
        const d = h.x.d; if (Array.isArray(d) && d[0] > lu && d[2] <= 40 && typeof d[3] === 'string') {
          if (recu.id !== d[0]) recu = { id: d[0], m: [], n: 0 }; if (recu.m[d[1]] === undefined) { recu.m[d[1]] = d[3]; recu.n++; }
          if (recu.n === d[2]) { const id = d[0], t = recu.m.join(''); lu = id; try { const o = propre(await decoder(t)); if (lu === id && !ferme) { poser({ k: id }); sur.etat(o); } } catch (err) { lu = id - 1; recu = {}; } }
        }
        if (h.x.l !== undefined && h.x.l !== dirVu) { dirVu = h.x.l; sur.direct(propre(h.x.l)); }
      }
    }
    const off = R.onPeers(surPairs, (e) => { if (!ferme) sur.perdu(e.code); });
    const bat = setInterval(() => { // diffuse les morceaux de l'état tant que quelqu'un ne l'a pas
      if (ferme) return;
      if (N.hote && doc && joueurs.some((j) => !j.moi && j.x.k !== docId)) { tour = (tour + 1) % doc.length; poser({ d: [docId, tour, doc.length, doc[tour]] }); }
      if (!N.hote && !joueurs.some((j) => j.hote)) { if (Date.now() - dernierHote > (vuHote ? 6000 : patience) && !absent) { absent = true; sur.lien(false, vuHote); } }
    }, 110);
    poser({ r: hote ? 'h' : 'g', u: moi.u, n: moi.n, c: moi.c, t0: moi.t0, q: [], k: 0, ...(hote ? { a: {} } : {}) });
    if (hote) room.presence({ hote: { c: code, n: moi.n } }).catch(() => {});
    let enCours = 0;
    Object.assign(N, {
      joueurs: () => joueurs, connecte: () => R.connected(), etat: () => R.etat || null,
      agir(a) { file.push([++seq, a]); if (file.length > 12) file.shift(); poser({ q: file }); },
      async publier(o) { const n = ++enCours, t = await coder(o); if (n !== enCours || ferme) return; docId = Math.max(docId + 1, Date.now() % 1e12); doc = []; for (let i = 0; i < t.length; i += MORCEAU) doc.push(t.slice(i, i + MORCEAU)); tour = 0; poser({ d: [docId, 0, doc.length, doc[0]] }); },
      direct(o) { poser({ l: o }); }, profil(p) { Object.assign(moi, p); poser(p); if (N.hote) room.presence({ hote: { c: code, n: moi.n } }).catch(() => {}); },
      reprendre() { N.hote = true; if (R.devenirHub) R.devenirHub(); absent = false; faits = {}; joueurs.forEach((j) => { if (Array.isArray(j.x.q) && j.x.q.length) faits[j.u] = j.x.q[j.x.q.length - 1][0] | 0; }); moi.t0 = Date.now(); poser({ r: 'h', t0: moi.t0, a: { ...faits }, q: [], l: null }); room.presence({ hote: { c: code, n: moi.n } }).catch(() => {}); },
      fermer() { if (ferme) return; ferme = true; clearInterval(bat); off(); if (N.hote) room.presence({ hote: null }).catch(() => {}); R.leave().catch(() => {}); },
    }); return N;
  }
  window.Net = { coder, decoder, perso: () => !!(room && room.perso), dispo, annonces, ouvrir, propre, alea };
})();
