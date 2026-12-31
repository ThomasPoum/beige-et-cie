// Hors de claude.ai, remplace la connexion « room » : même contrat, pour que net.js et coop.js ne voient pas la différence.
// Deux chemins, utilisés ensemble : liaison directe entre téléphones (WebRTC, mise en relation par PeerJS),
// et relais MQTT public, chiffré avec le code de la partie, seulement tant qu'un joueur n'est pas joignable en direct.
(function () {
  const RELAIS = window.BEIGE_RELAIS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], VIE = 900, MORT = 5000, moi = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => (x % 36).toString(36)).join('');
  const charger = {}, script = (src) => (charger[src] = charger[src] || new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete charger[src]; ko(new Error('chargement')); }; document.head.append(s); }));
  const cleDe = async (nom) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('beige-et-cie/' + nom)), 'AES-GCM', false, ['encrypt', 'decrypt']);

  async function rejoindre(nom, hub) {
    const P = new Map(), ecoute = [], vu = new Map(), etat = { direct: 0, relais: 0 }; let mien = {}, n = 0, ferme = false, prevu = false, att = 0, attR = 0, pair = null, liens = [], hubMoi = hub, clients = [], vueAv = [];
    P.set(moi, { p: Object.freeze({}), t: Date.now(), vu: Infinity, direct: Infinity });
    const photo = () => Object.freeze([...P.entries()].map(([peer, v]) => Object.freeze({ peer, by: null, isMe: peer === moi, sameTab: peer === moi, kind: 'viewer', guest: false, presence: v.p, updatedAt: v.t })));
    let vue = photo(); const dire = () => { if (prevu || ferme) return; prevu = true; setTimeout(() => { prevu = false; if (ferme) return; vueAv = vue; vue = photo(); const c = { peers: vue, joined: vue.filter((p) => !vueAv.some((q) => q.peer === p.peer)), left: vueAv.filter((p) => !vue.some((q) => q.peer === p.peer)), updated: vue }; ecoute.slice().forEach((f) => f(c)); }, 16); };
    function recevoir(m, direct) { // m = {q: qui, n, p: présence} ; un message peut arriver par les deux chemins
      if (ferme || !m || typeof m.q !== 'string' || !/^[a-z0-9]{8}$/.test(m.q) || m.q === moi) return false; const v = P.get(m.q); if (direct && v) v.direct = Date.now(); if (!(m.n > (vu.get(m.q) || 0))) return false; vu.set(m.q, m.n);
      if (m.f) { if (P.delete(m.q)) dire(); return true; } if (!m.p || typeof m.p !== 'object' || (!v && P.size >= 12)) return false;
      const j = JSON.stringify(m.p); if (j.length > 6000) return false; if (v && v.j === j) { v.vu = Date.now(); return true; } P.set(m.q, { p: Object.freeze(m.p), j, t: Date.now(), vu: Date.now(), direct: direct ? Date.now() : v ? v.direct : 0 }); if (!v) bientot(); dire(); return true;
    }
    // --- Liaison directe, en étoile autour du patron
    const idHub = 'beigecie1-' + nom.replace(/[^a-z0-9]/g, '');
    const envoyerDirect = (m, sauf) => liens.forEach((l) => { if (l !== sauf && l.open && !(l.dataChannel && l.dataChannel.bufferedAmount > 60000)) try { l.send(m); } catch (e) { /* lien en train de tomber */ } });
    function brancher(l) { l.vu = Date.now(); l.on('open', () => { l.vu = Date.now(); if (!liens.includes(l)) liens.push(l); etat.direct = liens.length; bientot(); }); l.on('data', (m) => { l.vu = Date.now(); if (recevoir(m, true) && hubMoi) envoyerDirect(m, l); }); const fin = () => { liens = liens.filter((x) => x !== l); etat.direct = liens.length; }; l.on('close', fin); l.on('error', fin); }
    function ouvrirPair() { // le patron prend l'identifiant de la partie, les autres s'y connectent
      if (ferme || pair) return; const X = new window.Peer(...(hubMoi ? [idHub, window.BEIGE_PEER || {}] : [window.BEIGE_PEER || {}])); pair = X; X.on('connection', (l) => { if (hubMoi) brancher(l); else l.close(); }); X.on('open', () => { if (!hubMoi) appeler(); }); X.on('disconnected', () => { if (!ferme && pair === X && !X.destroyed) setTimeout(() => { if (pair === X && !X.destroyed && !ferme) try { X.reconnect(); } catch (e) { /* on réessaiera */ } }, 1500); });
      X.on('error', (e) => { if (ferme || pair !== X) return; if (e.type === 'peer-unavailable') return; pair = null; try { X.destroy(); } catch (e2) { /* déjà fermé */ } setTimeout(ouvrirPair, 1500); });
    }
    let essaiT = 0, essaiL = null;
    function appeler() { // un seul appel à la fois, relancé s'il n'aboutit pas
      if (ferme || hubMoi || !pair || !pair.open || liens.length || Date.now() - essaiT < 4500) return; if (essaiL && !essaiL.open) essaiL.close(); essaiT = Date.now(); essaiL = pair.connect(idHub, { reliable: true, serialization: 'json' }); if (essaiL) brancher(essaiL);
    }
    function nettoyer() { liens.slice().forEach((l) => { if (!l.open || Date.now() - l.vu > 3600) { liens = liens.filter((x) => x !== l); try { l.close(); } catch (e) { /* déjà fermé */ } } }); etat.direct = liens.length; } // un lien silencieux est un lien mort
    // --- Relais de secours, chiffré
    const sujet = 'beigecie1/' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sujet/' + nom)))].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join(''), cle = await cleDe(nom);
    async function envoyerRelais(m) { const L = clients.filter((c) => c.connected); if (!L.length) return; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(JSON.stringify(m)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); L.forEach((k) => k.publish(sujet, u)); }
    function ouvrirRelais() { clients = RELAIS.map((u) => { const c = window.mqtt.connect(u, { reconnectPeriod: 4000, connectTimeout: 8000, clean: true, keepalive: 30 }); c.on('connect', () => { c.subscribe(sujet, { qos: 0 }); etat.relais = clients.filter((x) => x.connected).length; envoyer(true); }); c.on('close', () => { etat.relais = clients.filter((x) => x.connected).length; }); c.on('error', () => {}); c.on('message', async (t, b) => { if (ferme || b.length > 9000) return; try { const u = new Uint8Array(b), d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, cle, u.slice(12)); recevoir(JSON.parse(new TextDecoder().decode(d)), false); } catch (e) { /* message étranger ou abîmé */ } }); return c; }); }
    const aider = () => P.size < 2 || [...P.values()].some((v) => Date.now() - v.direct > 2500); // quelqu'un n'est pas (encore) joignable en direct
    function envoyer(relais) { if (ferme) return; const m = { q: moi, n: (n = Math.max(n + 1, Date.now())), p: mien }; envoyerDirect(m); if (relais && aider()) envoyerRelais(m); }
    const bientot = () => { if (!att) att = setTimeout(() => { att = 0; const r = Date.now() - attR > 95; if (r) attR = Date.now(); envoyer(r); if (!r) setTimeout(() => bientot(), 60); }, 33); };
    const vie = setInterval(() => { nettoyer(); envoyer(true); appeler(); for (const [k, v] of P) if (Date.now() - v.vu > MORT) { P.delete(k); dire(); } }, VIE);
    const partir = () => { const m = { q: moi, n: Math.max(n + 1, Date.now()), f: 1 }; envoyerDirect(m); envoyerRelais(m); }; addEventListener('pagehide', partir);
    script('lib/peerjs.min.js').then(ouvrirPair, () => {}); script('lib/mqtt.min.js').then(() => { if (!ferme) ouvrirRelais(); }, () => {});
    return { name: nom, etat, peers: () => vue, connected: () => etat.direct + etat.relais > 0, onConnection: (f) => { const i = setInterval(() => f(etat.direct + etat.relais > 0), 1000); return () => clearInterval(i); },
      async presence(x) { const y = { ...mien }; for (const k in x) if (x[k] === null) delete y[k]; else y[k] = x[k]; const s = JSON.stringify(y); if (new TextEncoder().encode(s).length > 4096) throw Object.assign(new Error('présence trop grosse'), { code: 'invalid_argument' }); mien = JSON.parse(s); P.set(moi, { p: Object.freeze(mien), t: Date.now(), vu: Infinity, direct: Infinity }); dire(); bientot(); },
      onPeers(f) { ecoute.push(f); setTimeout(() => f({ peers: vue, joined: vue, left: [], updated: [] }), 0); return () => { const i = ecoute.indexOf(f); if (i >= 0) ecoute.splice(i, 1); }; },
      devenirHub() { if (hubMoi) return; hubMoi = true; essaiL = null; liens.forEach((l) => l.close()); liens = []; if (pair) { const X = pair; pair = null; X.destroy(); } ouvrirPair(); },
      async leave() { if (ferme) return; partir(); ferme = true; clearInterval(vie); removeEventListener('pagehide', partir); setTimeout(() => { if (pair) pair.destroy(); clients.forEach((c) => c.end(true)); }, 250); } };
  }
  const possible = () => !!(window.isSecureContext && window.crypto && crypto.subtle && location.protocol !== 'file:');
  window.Salle = { ouvrir: () => (possible() ? { perso: true, join: rejoindre, presence: async () => {}, onPeers: () => () => {}, connected: () => true } : null) };
})();
