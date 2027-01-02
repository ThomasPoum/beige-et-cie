// « Coup de feu » : les règles de la manche coop en temps réel. Pur calcul, exécuté par le téléphone du patron seulement.
// Chacun a un poste, et l'information utile s'affiche toujours chez quelqu'un d'autre : il faut se parler.
(function (root) {
  const J = root.Jeu, POSTES = {
    achats: { nom: 'Achats', v: 'achète les pièces', x: 'Achetez les pièces qui manquent au montage.' },
    montage: { nom: 'Montage', v: 'monte les PC', x: 'Choisissez un PC, puis posez les pièces qui s’allument.' },
    controle: { nom: 'Contrôle', v: 'répare les PC', x: 'Touchez l’outil qui répare le défaut affiché.' },
    ventes: { nom: 'Ventes', v: 'vend aux clients', x: 'Touchez un client vert pour lui vendre son PC.' },
  };
  const PIECES = ['cpu', 'mb', 'gpu', 'ecr'], MODS = ['bureau', 'famille', 'gamer', 'serveur', 'ia'], PRO = { serveur: [4], ia: [4, 5] }, OUTILS = ['tournevis', 'chiffon', 'disquette', 'pince'], SIGNES = ['souris', 'disquette', 'café', 'fusée', 'clé', 'lunettes'];
  // Les bidules : la consigne est chez l'un, le bouton chez l'autre
  const BIDULES = ['Déflouxer le bignoufleur', 'Secouer la moulinette', 'Dégivrer le modem', 'Peigner les câbles', 'Souffler dans la cartouche', 'Réveiller Gérard', 'Graisser le tamagotchi', 'Retourner la disquette', 'Tapoter le cathodique', 'Arroser le ficus', 'Calmer l’imprimante', 'Défragmenter le café', 'Rembobiner la cassette', 'Chatouiller le processeur', 'Aérer les pixels', 'Détartrer la souris', 'Bercer le disque dur', 'Lustrer le joystick', 'Vider la corbeille', 'Bénir le serveur', 'Démêler le téléphone', 'Gonfler les octets', 'Saluer le livreur', 'Mouliner le fax'];
  const REPART = { 1: [['achats', 'ventes', 'montage']], 2: [['achats', 'ventes'], ['montage']], 3: [['achats'], ['montage'], ['ventes']], 4: [['achats'], ['montage'], ['ventes'], ['controle']] };
  // Une seule nouveauté par manche : à quelle manche chaque mécanique apparaît
  const NIV = { courant: 2, gamer: 3, bidule: 4, prix: 5, serveur: 6, code: 7, lot: 8, calme: 9, ia: 10, tuyau: 11, virus: 12, fievre: 13 }, CRISES = ['courant', 'bidule', 'code', 'calme', 'virus'];
  const alea = (R, a, b) => { R.g = (Math.imul(R.g, 1664525) + 1013904223) | 0; return a + ((R.g >>> 0) / 4294967296) * (b - a); }, ent = (R, a, b) => Math.floor(alea(R, a, b + 1));
  const roles = (uids, mois) => { const L = REPART[Math.min(4, uids.length)], o = {}; uids.slice(0, 4).forEach((u, i) => { o[u] = L[(i + mois) % L.length]; }); return o; };

  const echelle = (S) => J.serie(J.capacite(S) / 9); // lots fabriqués d'un geste : la « série », qui grossit avec l'entreprise
  function creer(S, uids, opt = {}) {
    S.coop = true; S.staff.r = 0;
    const cap = J.capacite(S), e = echelle(S); // e : combien de lots représente un geste
    const niv = opt.niv || 99, R = { niv, tuto: niv === 1 ? 1 : 0, rq: {}, g: (opt.graine || S.seed) | 0, e, t: -4, duree: opt.duree || (niv <= 2 ? 100 : 120), uids: uids.slice(0, 4), ro: roles(uids, S.mois), montes: 0, rythme: opt.rythme || 1,
      px: PIECES.map(() => ({ a: 0, b: 0, k: 1 })), dep: [], cl: [], lot: null, momLot: 9, nid: 1, prochain: 0, file: [], crise: null, faites: 0, entente: 50, combo: 0, comboT: 0, fievre: 0, servis: 0, perdus: 0, venus: 0, mv: [], nm: 0, sortie: 0, raison: '', manque: 0, stats: {}, fin: false, evt: [], ne: 0, contrats: S.contrats.length };
    R.px.forEach((p) => { p.a = alea(R, 0, 6.28); p.b = alea(R, 0, 6.28); }); R.uids.forEach((u) => { R.stats[u] = { achats: 0, montes: 0, ventes: 0, repares: 0, crises: 0 }; });
    R.nbc = Math.max(15, Math.min(36, Math.round((J.lotsDemandes(S) * 2) / e))); /* production limitée par le temps seulement */ R.ecart = R.duree / R.nbc; R.momCrise = uids.length < 2 || niv < 2 ? [] : (niv < 7 ? [0.5] : niv < 10 ? [0.3, 0.7] : [0.24, 0.52, 0.8]).map((x) => x * R.duree); R.momDep = niv < NIV.tuyau ? [] : [0.1, 0.32, 0.6, 0.86].map((x) => x * R.duree);
    R.types = CRISES.filter((k) => niv >= NIV[k]); R.neuve = CRISES.find((k) => NIV[k] === niv); if (niv < NIV.lot) R.momLot = 1e9; const m = Math.min(R.nbc, 24); R.but = [0.35, 0.6, 0.85].map((x) => Math.max(1, Math.round(m * x)));
    if (R.tuto) { if (S.mois === 1) { S.stock.ecr = 0; S.val.ecr = 0; } R.t = -3; R.venus = 1; R.cl.push({ id: R.nid++, m: 'bureau', q: 2, pu: Math.round(J.cote(S, 'bureau') / 100) * 100, p: 1, p0: 1 }); }
    if (!J.ouvrirDirect(S)) return null; return R;
  }
  // Chaque mouvement d'argent est nommé : montant, libellé, auteur
  const argent = (R, n, x, u) => { R.mv.push([++R.nm, Math.round(n), x, u]); if (R.mv.length > 3) R.mv.shift(); };
  const dire = (R, k, u, x) => { R.evt.push([++R.ne, k, u || '', x || '']); if (R.evt.length > 5) R.evt.shift(); };
  const humeur = (R, n) => { R.entente = Math.max(0, Math.min(100, R.entente + n)); R.top = Math.max(R.top || 0, R.entente); };
  const prix = (S, R, i) => { const id = PIECES[i], p = R.px[i]; return Math.round((J.tarif(S, id) * p.k * J.remise(S)) / 50) * 50; };
  const attente = (R, m) => R.file.filter((f) => f.m === m).length * R.e; // PC encore au contrôle
  const rayon = (S, R, m) => Math.floor((S.pcs[m] - attente(R, m)) / R.e);
  const poste = (R, u, p) => (R.ro[u] || []).includes(p);

  function client(S, R, force) {
    R.venus++; const L = J.dispo(S), D = J.demande(S); let m = force; if (!m) { let x = alea(R, 0, L.reduce((s, k) => s + D[k.id], 0)); for (const k of L) if ((x -= D[k.id]) <= 0) { m = k.id; break; } m = m || 'famille'; }
    const pat = (Math.max(20, 46 - Math.min(R.niv, 13) * 2) / R.rythme) * (J.NIVEAUX.find((n) => n.id === S.niveau) || {}).pat; R.cl.push({ id: R.nid++, m, q: PRO[m] ? PRO[m][ent(R, 0, PRO[m].length - 1)] : ent(R, 0, 3), pu: Math.round((J.cote(S, m) * alea(R, 0.94, 1.15)) / 100) * 100, p: pat, p0: pat });
  }
  // Dépêches : montrées à quelqu'un que ça ne concerne pas
  function depeche(S, R) {
    const L = J.dispo(S), px = alea(R, 0, 1) < 0.5, d = px ? { k: 'px', p: ent(R, 0, 3), f: alea(R, 0, 1) < 0.5 ? 1.6 : 0.6 } : { k: 'cl', m: L[ent(R, 0, L.length - 1)].id, n: 2 + (S.mois > 6 ? 1 : 0) };
    const c = px ? 'achats' : 'montage', autres = R.uids.filter((u) => !poste(R, u, c)); d.u = autres.length ? autres[ent(R, 0, autres.length - 1)] : R.uids[0]; d.id = R.nid++; d.t = 9; d.fait = false; R.dep.push(d); dire(R, 'dep', d.u);
  }
  function ordre(R, c, u) { // une consigne dont le bouton est chez quelqu'un d'autre
    const L = R.uids.filter((x) => x !== u).flatMap((x) => c.b[x]).filter((i) => !Object.values(c.o).includes(i)); if (L.length) c.o[u] = L[ent(R, 0, L.length - 1)]; else delete c.o[u];
  }
  function crise(S, R) {
    const n = R.faites++, k = n === 0 && R.neuve ? R.types.splice(R.types.indexOf(R.neuve), 1)[0] : R.types.splice(ent(R, 0, R.types.length - 1), 1)[0] || 'courant', c = { k, id: R.nid++, t: k === 'code' ? 20 : k === 'bidule' ? 24 : k === 'calme' ? 6 : 10, t0: 0 };
    if (k === 'courant') c.p = {}; if (k === 'virus') { c.r = {}; R.uids.forEach((u) => { c.r[u] = 5; }); }
    if (k === 'code') { const i = ent(R, 0, R.uids.length - 1); c.l = R.uids[i]; c.c = R.uids[(i + ent(R, 1, Math.max(1, R.uids.length - 1))) % R.uids.length]; c.s = Array.from({ length: 4 }, () => ent(R, 0, 5)); c.n = 0; }
    if (k === 'bidule') { const L = BIDULES.map((_, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = ent(R, 0, i); [L[i], L[j]] = [L[j], L[i]]; } c.b = {}; c.o = {}; R.uids.forEach((u, i) => { c.b[u] = L.slice(i * 4, i * 4 + 4); }); c.reste = R.uids.length * 2 + 1; R.uids.forEach((u) => ordre(R, c, u)); }
    c.t0 = c.t; R.crise = c; dire(R, 'crise', '', k);
  }
  function finCrise(R, ok) { const c = R.crise; R.crise = null; if (ok) { humeur(R, 12); R.duree += 6; R.uids.forEach((u) => R.stats[u].crises++); } else { humeur(R, -12); R.duree -= 4; } dire(R, ok ? 'bravo' : 'rate', '', c.k); }

  // La manche s'arrête d'elle-même quand il n'y a plus rien à vendre ou plus rien à produire
  function finie(S, R) {
    if (R.tuto || R.t < 5) return ''; const min = Math.min(...PIECES.map((_, i) => prix(S, R, i))) * R.e, faisable = J.dispo(S).some((m) => PIECES.every((p) => S.stock[p] >= m.p[p] * R.e));
    const produit = faisable || J.budget(S) >= min, ici = MODS.map((m) => rayon(S, R, m)), reste = R.file.length, vitrine = ici.some((n) => n > 0), dernier = R.venus >= R.nbc, contrat = S.contrats.some((c) => ici[MODS.indexOf(c.m)] > 0);
    if (dernier && !R.cl.length && (!S.contrats.length || (!produit && !reste && !contrat))) return 'clients';
    if (!produit && !reste && !vitrine) return 'argent';
    if (!produit && !reste && dernier && !contrat && !R.cl.some((c) => ici[MODS.indexOf(c.m)] > 0)) return 'vitrine'; return '';
  }
  function battre(S, R, dt) {
    if (R.fin) return; if (R.sortie > 0) { if ((R.sortie -= Math.min(0.4, dt)) <= 0) R.fin = true; return; } dt = Math.min(0.4, dt); R.t += dt; if (R.t < 0) return; // compte à rebours de départ
    if (R.comboT > 0 && (R.comboT -= dt) <= 0) R.combo = 0; if (R.fievre > 0 && (R.fievre -= dt) <= 0) { R.fievre = 0; R.entente = 60; }
    if (R.niv >= NIV.fievre && R.entente >= 100 && !R.fievre) { R.fievre = 14; dire(R, 'fievre'); }
    if (R.tuto) { R.t = 0; return; } // échauffement : le chrono attend la première vente
    if (!R.crise) { const f = R.t >= R.duree ? 'temps' : finie(S, R); if (f) { R.raison = f; R.sortie = 3.2; R.avance = f === 'clients' ? Math.max(0, Math.round(R.duree - R.t)) : 0; dire(R, 'fin', '', f); return; } } else if (R.t >= R.duree + 8) { R.crise = null; }
    R.px.forEach((p, i) => { let k = 1 + 0.26 * Math.sin(R.t * 0.33 + p.a) + 0.12 * Math.sin(R.t * 0.81 + p.b); R.dep.forEach((d) => { if (d.k === 'px' && d.p === i && d.fait) k *= 1 + (d.f - 1) * Math.min(1, (13 - d.r) / 2, d.r / 3); }); p.k = R.niv < NIV.prix ? 1 : Math.max(0.55, Math.min(1.9, k)); });
    R.dep.forEach((d) => { if (!d.fait) { d.t -= dt; if (d.t <= 0) { d.fait = true; d.r = 13; if (d.k === 'cl') for (let i = 0; i < d.n && R.venus < R.nbc; i++) client(S, R, d.m); } } else d.r -= dt; }); R.dep = R.dep.filter((d) => !d.fait || d.r > 0);
    if (R.momDep.length && R.t >= R.momDep[0]) { R.momDep.shift(); depeche(S, R); }
    if (!R.cl.length && R.prochain - R.t > 2.5) R.prochain = R.t + 2.5; // jamais longtemps sans client
    if (R.venus < R.nbc && R.t >= R.prochain) { R.prochain = R.t + R.ecart * alea(R, 0.7, 1.3) / R.rythme; if (R.cl.length < 6) client(S, R); }
    if (R.lot) { if (!R.crise && (R.lot.t -= dt) <= 0) { R.lot = null; R.momLot = R.t + alea(R, 7, 13); } } else if (R.t > R.momLot && R.t < R.duree - 15) { const p = ent(R, 0, 3), k = alea(R, 0, 1) < 0.75 ? alea(R, 0.45, 0.65) : 1.35; R.lot = { p, n: 3, pu: Math.round((J.tarif(S, PIECES[p]) * k) / 50) * 50, t: 6.5, t0: 6.5 }; dire(R, 'lot'); } // lot flash : souvent une affaire, parfois un piège
    const gel = R.crise ? 0.4 : 1; R.cl.forEach((c) => { c.p -= dt * gel; }); const partis = R.cl.filter((c) => c.p <= 0); if (partis.length) { R.cl = R.cl.filter((c) => c.p > 0); R.perdus += partis.length; humeur(R, -6 * partis.length); dire(R, 'parti', '', partis[0].m); }
    if (!R.crise && R.momCrise.length && R.t >= R.momCrise[0] && R.t < R.duree - 14) { R.momCrise.shift(); crise(S, R); }
    if (R.crise) { const c = R.crise; c.t -= dt; if (c.k === 'courant') { const T = R.uids.map((u) => c.p[u] || -9); if (T.every((x) => R.t - x < 1.6)) { finCrise(R, true); return; } } if (c.k === 'virus' && Object.values(c.r).every((x) => x <= 0)) { finCrise(R, true); return; } if (c.t <= 0) finCrise(R, c.k === 'calme'); }
  }
  // Renvoie vrai si l'action a eu un effet. Tout est vérifié ici : les autres téléphones ne font que demander.
  function agir(S, R, u, a) {
    if (!R || R.fin || R.sortie > 0 || R.t < 0 || !R.stats[u] || !a) return false; const st = R.stats[u], n = R.e, c = R.crise;
    if (a.k === 'klaxon') { if (R.t - (st.kl || -9) < 2.5) return false; st.kl = R.t; st.klaxons = (st.klaxons || 0) + 1; dire(R, 'klaxon', u); return true; }
    if (a.k === 'touche') { if (c && c.k === 'calme' && c.t < c.t0 - 1.3) { dire(R, 'bouge', u); finCrise(R, false); return true; } return false; }
    if (c && a.k === 'crise') {
      if (c.k === 'courant') { c.p[u] = R.t; return true; } if (c.k === 'virus' && c.r[u] > 0) { c.r[u]--; return true; }
      if (c.k === 'bidule' && c.b[u] && c.b[u].includes(a.s | 0)) { const q = Object.keys(c.o).find((x) => c.o[x] === (a.s | 0)); if (q) { delete c.o[q]; if (--c.reste <= 0) finCrise(R, true); else ordre(R, c, q); } else { c.t -= 1.5; dire(R, 'oups', u); } return true; }
      if (c.k === 'code' && u === c.c) { if (+a.s === c.s[c.n]) { if (++c.n >= 4) finCrise(R, true); } else { c.n = 0; dire(R, 'faux', u); } return true; } return false;
    }
    if (a.k === 'demande') { const k = a.p !== undefined ? 'p' + (a.p | 0) : 'm' + (a.m | 0); if (!/^(p[0-3]|m[0-4])$/.test(k)) return false; const v = R.rq[k]; if (v && R.t - v[1] < 2) return false; R.rq[k] = [u, R.t]; dire(R, 'demande', u, k); return true; }
    if (c && c.k !== 'code') return false; // panne, virus ou inspecteur : le travail s'arrête
    if (a.k === 'achat' && poste(R, u, 'achats')) { const i = a.p | 0, pa = PIECES[i] && prix(S, R, i); if (!PIECES[i] || !J.acheterDirect(S, PIECES[i], n, pa)) return false; argent(R, -pa * n, 'p' + i, u); st.achats++; st.eco = (st.eco || 0) + (1 - R.px[i].k); delete R.rq['p' + i]; dire(R, 'livre', u, PIECES[i]); return true; }
    if (a.k === 'lot' && poste(R, u, 'achats')) { const l = R.lot; if (!l || !J.acheterDirect(S, PIECES[l.p], l.n * n, l.pu)) return false; st.achats += l.n; argent(R, -l.pu * l.n * n, 'l' + l.p, u); const ok = l.pu < J.tarif(S, PIECES[l.p]); st.eco = (st.eco || 0) + (ok ? 1 : -1); humeur(R, ok ? 3 : -2); dire(R, ok ? 'affaire' : 'piege', u); R.lot = null; R.momLot = R.t + alea(R, 7, 13); return true; }
    if (a.k === 'monte' && poste(R, u, 'montage')) { if (!MODS.includes(a.m) || !J.monterDirect(S, a.m, n)) return false; R.montes++; st.montes++; delete R.rq['m' + MODS.indexOf(a.m)]; if (R.uids.some((x) => poste(R, x, 'controle'))) R.file.push({ id: R.nid++, m: a.m, o: Array.from({ length: ent(R, 1, 2) }, () => ent(R, 0, 3)) }); dire(R, 'monte', u, a.m); return true; }
    if (a.k === 'repare' && poste(R, u, 'controle')) { const f = R.file.find((x) => x.id === a.id); if (!f) return false; if (f.o[0] !== (a.o | 0)) { humeur(R, -1); dire(R, 'outil', u); return false; } f.o.shift(); if (!f.o.length) { R.file.splice(R.file.indexOf(f), 1); st.repares++; S.q = Math.min(1.2, S.q + 0.004); dire(R, 'pret', u, f.m); } return true; }
    if (a.k === 'vend' && poste(R, u, 'ventes')) { const i = R.cl.findIndex((x) => x.id === a.id), x = R.cl[i]; if (!x || rayon(S, R, x.m) < 1) return false; const cb = R.niv >= NIV.fievre ? Math.min(8, R.combo) : 0, pu = Math.round((x.pu * (1 + (R.niv >= NIV.fievre ? (R.entente - 50) / 250 : 0) + cb * 0.02) * (R.fievre ? 1.3 : 1)) / 100) * 100; if (!J.vendreDirect(S, x.m, n, pu)) return false; R.cl.splice(i, 1); R.servis++; st.ventes++; argent(R, pu * n, 'v' + MODS.indexOf(x.m), u); humeur(R, x.p > x.p0 / 2 ? 5 : 3); if (R.tuto) { R.tuto = 0; dire(R, 'go'); } R.combo++; R.comboT = 7; st.combo = Math.max(st.combo || 0, R.combo); dire(R, 'vendu', u, Math.round((pu * n) / 100) * 100 + '/' + R.combo); return true; }
    if (a.k === 'contrat' && poste(R, u, 'ventes')) { const i = a.i | 0, x = S.contrats[i]; if (!x || rayon(S, R, x.m) < 1) return false; const pc = x.pu, mc = MODS.indexOf(x.m), q = J.livrer(S, i, n); if (!q) return false; argent(R, pc * q, 'k' + mc, u); R.servis++; st.ventes++; dire(R, 'contrat', u, x.m); return true; }
    return false;
  }
  function conclure(S, R) { // étoiles, prime d'entente, et le mois se clôture
    const et = R.but.filter((x) => R.servis >= x).length, pe = et * 1500 * R.e, pr = (R.avance || 0) * 50 * R.e, prime = pe + pr, avant = S.livre.divers; R.file = [];
    const T = { achats: ['As des achats', (s) => s.achats * 0.32], montes: ['Tournevis d’or', (s) => s.montes], ventes: ['Vendeur du mois', (s) => s.ventes], repares: ['Zéro défaut', (s) => s.repares], klaxons: ['Roi du klaxon', (s) => (s.klaxons || 0) * 1.4] }, titres = {}; R.uids.forEach((u) => { let b = null, v = 0; for (const k in T) { const x = T[k][1](R.stats[u]); if (x > v) { v = x; b = T[k][0]; } } titres[u] = b || 'Soutien moral'; });
    const res = { et, prime, pe, pr, avant, raison: R.raison, venus: R.nbc,  servis: R.servis, perdus: R.perdus, montes: R.montes, entente: Math.round(R.top || 0), titres, e: R.e, rythme: Math.max(0.75, Math.min(1.5, R.rythme * (et === 3 ? 1.07 : et <= 1 ? 0.9 : 1.02))) }; J.clorDirect(S, prime); return res;
  }
  // Photo compacte envoyée aux autres téléphones plusieurs fois par seconde
  function vue(S, R) {
    const a1 = (x) => Math.round(x * 10) / 10, rq = {}; for (const k in R.rq) if (R.t - R.rq[k][1] < 9 || R.tuto) rq[k] = R.rq[k][0];
    let tu = 0; if (R.tuto) { const m = J.modele('bureau'), man = PIECES.map((p, i) => i).filter((i) => S.stock[PIECES[i]] < m.p[PIECES[i]] * R.e); tu = rayon(S, R, 'bureau') > 0 ? ['ventes'] : R.file.length ? ['controle'] : man.length ? ['achats', man[0]] : ['montage']; } // qui doit agir maintenant
    return { s: 'live', nv: R.niv, vl: S.vendus, tu, rq, bt: R.but, nc: R.nbc, fi: R.sortie > 0 ? R.raison : '', av: R.avance || 0, be: Math.round(S.ca + S.livre.achats - J.charges(S)), mv: R.mv, cr: R.nbc - R.venus + R.cl.length, at: MODS.map((m) => R.cl.filter((c) => c.m === m).length), t: a1(R.t), d: Math.round(R.duree), e: R.e, px: PIECES.map((_, i) => prix(S, R, i)), st: PIECES.map((p) => Math.floor(S.stock[p] / R.e)), sh: MODS.map((m) => rayon(S, R, m)), cl: R.cl.slice(0, 6).map((c) => [c.id, MODS.indexOf(c.m), c.q, c.pu, Math.round((c.p / c.p0) * 100)]), $: J.budget(S), ch: J.charges(S), lo: R.lot ? [R.lot.p, R.lot.n, R.lot.pu, Math.round((R.lot.t / R.lot.t0) * 100)] : 0, tr: R.px.map((p, i) => { const a = Math.cos(R.t * 0.33 + p.a) * 0.086 + Math.cos(R.t * 0.81 + p.b) * 0.097; return a > 0.03 ? 1 : a < -0.03 ? -1 : 0; }), ca: S.ca, en: Math.round(R.entente), fv: R.fievre > 0 ? 1 : 0, cb: R.combo, sv: R.servis, pe: R.perdus,
      f: R.file.slice(0, 4).map((f) => [f.id, MODS.indexOf(f.m), f.o]), k: S.contrats.map((c) => [c.nom.slice(0, 18), MODS.indexOf(c.m), c.n - c.fait]), dp: R.dep.filter((d) => !d.fait).map((d) => [d.id, d.u, d.k, d.k === 'px' ? d.p : MODS.indexOf(d.m), d.k === 'px' ? (d.f > 1 ? 1 : 0) : d.n, a1(d.t)]), ev: R.evt.slice(-4),
      c: R.crise ? { k: R.crise.k, id: R.crise.id, t: a1(R.crise.t), t0: R.crise.t0, l: R.crise.l, c: R.crise.c, s: R.crise.s, n: R.crise.n, b: R.crise.b, o: R.crise.o, z: R.crise.reste, r: R.crise.r, p: R.crise.p ? Object.keys(R.crise.p).filter((u) => R.t - R.crise.p[u] < 1.6) : undefined } : 0 };
  }
  root.Direct = { echelle, creer, battre, agir, conclure, vue, prix, rayon, roles, POSTES, PIECES, MODS, OUTILS, SIGNES, BIDULES, NIV };
})(typeof module !== 'undefined' ? Object.assign(module.exports, require('./engine.js')) : window);
