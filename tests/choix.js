// Vérifie que les contrats, les versements des filiales et les licences sont de vrais choix : node tests/choix.js [parties]
const { Jeu: J } = require(process.env.MOTEUR || '../engine.js'), NB = +process.argv[2] || 24;
const med = (L) => { const a = L.slice().sort((x, y) => x - y); return a[a.length >> 1] || 0; }, moy = (L) => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length);
// Un patron raisonnable, sans Bourse : B.signe décide des contrats, B.lic des licences ; renvoie la valeur du groupe au bout de B.fin mois
function partie(seed, B) {
  const S = B.depart ? JSON.parse(JSON.stringify(B.depart)) : J.creer('x', seed, B.niv || 'patron'), vus = { n: 0, signes: 0, rates: 0 };
  for (;;) {
    if (B.div) J.reglerFiliale(S, B.div[0], 'div', B.div[1]);
    if (J.affaire(S)) J.repondreAffaire(S, S.affaire.k === 'raid' ? 'pilule' : 'rien') || J.repondreAffaire(S, 'rien'); S.raid = null; // Titan est hors sujet ici
    const fdr = () => J.capacite(S) * 7500 + J.charges(S) * 0.5, place = () => { if (J.effectif(S) >= J.places(S) && S.cash > J.travaux(S) + fdr() * 0.8) J.agrandirLocaux(S); return true; };
    if (S.mois === 1) J.emprunter(S, 50000); if (S.pret && S.cash > S.pret + fdr() * 1.5) J.rembourser(S, S.pret);
    while (S.staff.o > 1 && J.capacite(S) > J.marchePC(S) * 1.25 * (B.part || 0.4) && J.licencier(S, 'o')); const but = Math.min(9, S.staff.o + 1); while (S.staff.o < but && J.capacite(S) < J.marchePC(S) * (B.part || 0.4) && S.cash > fdr() && place() && J.embaucher(S, 'o'));
    while (S.staff.r < Math.min(B.rd || 4, 1 + S.usine * 2) && S.cash > fdr() * 1.1 && place() && J.embaucher(S, 'r'));
    S.licences.forEach((l, k) => { if (!l.mode) J.licence(S, k, (B.lic || (() => 'royalties'))(S, l)); });
    while (S.rd.file.length < 2) { const P = J.projets(S).filter((p) => !p.fini && !p.bloque && p.cat !== 'agents' && p.id !== S.rd.actif && !S.rd.file.includes(p.id)).sort((a, b) => a.pts - b.pts)[0]; if (!P || !J.enFile(S, P.id)) break; }
    while (!J.marchePlein(S) && J.lotsDemandes(S) < J.capacite(S) * 1.1 && S.cash > 9000 * J.echE(S) && place() && J.embaucher(S, 'c')); while (J.encaissables(S) < J.capacite(S) && place() && J.embaucher(S, 'a'));
    { const a = J.apercuPalier(S); if (a && a.apres < J.marchePC(S) * 1.6 * (B.part || 0.4) && S.staff.o >= 6 && S.cash > a.cout + a.apres * 7500) J.monterPalier(S); }
    for (const a of J.AMELIS) if (a.cat !== 'agents' && J.suiteA(S, a) && S.cash > J.coutAmeli(S, a) + fdr()) J.ameliorer(S, a.id);
    vus.n += S.propos.length; if (B.choix) B.choix(S, vus); else while (S.propos.length) { if (B.signe && B.signe(S, S.propos[0])) { J.signer(S, 0, true); vus.signes++; } else J.signer(S, 0, false); }
    J.versPlan(S); J.versAchats(S);
    while (S.phase === 'achats') { const ech = Math.min(1, (S.cash + J.PARTS.reduce((s, p) => s + S.val[p.id], 0)) / (J.capacite(S) * 8600)), veut = () => Math.ceil((J.besoin(S, S.auc.id) * ech - S.stock[S.auc.id]) / S.auc.u); while (!J.encherefinie(S) && !J.auPlancher(S)) { J.battre(S); const v = veut(); if (v > 0 && S.auc.reste > 0 && (S.auc.prix <= S.auc.ref || S.auc.reste <= v + 5)) J.acheter(S, Math.ceil(v / 3)); } if (J.auPlancher(S)) J.acheter(S, Math.max(0, veut())); J.fermerEnchere(S); }
    const plan = J.planAuto(S), P2 = { ...S.plan }; J.produire(S, J.taille(P2) <= J.capacite(S) && J.depannage(S, P2).cout < S.cash * 0.6 ? P2 : plan, 'norm') < 0 && J.produire(S, plan, 'norm'); J.finTapis(S, B.main ? { bons: 11, rates: 0, or: 1 } : null); J.versVentes(S);
    for (let i = S.contrats.length - 1; i >= 0; i--) J.livrer(S, i, 1e9); J.ouvrirVentes(S); let o; while ((o = J.offre(S))) { const r = J.ouvertes(S).length; J.repondre(S, S.pcs[o.m] > 0 && (o.pu / 10 >= J.rentabilite(S, o).cours * 0.95 || J.totalPC(S) > r * 3 * J.echU(S))); }
    while (J.prevision(S).caisse < 0 && J.emprunter(S, Math.round(10000 * J.echE(S)))); const n0 = S.contrats.length; J.cloturer(S); vus.rates += n0 - S.contrats.length; if (B.suivi) B.suivi(S);
    if (S.fin === 'faillite') return { v: 0, S, vus }; if (S.mois >= B.fin) return { v: J.valeur(S), S, vus }; J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S);
  }
}
const res = {}, G = Array.from({ length: NB }, (_, i) => i * 7919 + 11), pct = (x) => `${x >= 0 ? '+' : ''}${Math.round(x * 100)} %`;
{ // contrats : tout prendre, ne rien prendre, ou choisir en lisant la carte
  const bien = (S, c) => { const j = J.jugerContrat(S, c); return j.risque < 2 && j.tot <= 0.85 && (j.ecart >= 0.06 || (j.creux && j.ecart > -0.12)) ? j.gain + 1e9 : 0; };
  const choisir = (S, vus) => { for (;;) { const L = S.propos.map((c, i) => [bien(S, c), i]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]); if (!L.length || !J.signer(S, L[0][1], true)) break; vus.signes++; } while (S.propos.length) J.signer(S, 0, false); };
  const P = { aucun: {}, tout: { signe: () => true }, ...(J.jugerContrat ? { choisir: { choix: choisir } } : {}) };
  for (const fin of [18, 36]) { let ref; for (const [n, B] of Object.entries(P)) { const R = G.map((g) => partie(g, { fin, main: 1, ...B })), v = R.map((r) => r.v); ref = ref || v; const x = med(v.map((y, i) => y / (ref[i] || 1))) - 1; res[n + fin] = x; console.log(`contrats, ${fin} mois`, n.padEnd(8), 'valeur médiane k€', Math.round(med(v) / 1000), 'contre aucun', pct(x), 'proposés', moy(R.map((r) => r.vus.n)).toFixed(1), 'signés', moy(R.map((r) => r.vus.signes)).toFixed(1), 'ratés', moy(R.map((r) => r.vus.rates)).toFixed(1), 'faillites', R.filter((r) => !r.v).length, 'palier', med(R.map((r) => r.S.usine))); } }
}
{ // filiales : ce qu'elle a versé, impôt déduit, plus ce qu'elle vaut, selon l'horizon ; en multiples du prix de départ
  for (const debut of [11, 22]) { const T = {}; for (const div of [5, 12, 25]) T[div] = { 6: [], 18: [], 36: [] };
    for (const g of G) { const D = partie(g, { fin: debut, signe: null }).S; if (D.fin === 'faillite') continue; J.continuer(D); J.versJournal(D); if (D.dil) J.choisir(D, 'b'); J.moisSuivant(D); const k = D.rivaux.length > 3 && g % 2 ? 3 : 0; D.rivaux[k].filiale = D.mois; D.rivaux[k].fi = null; const p0 = J.prixFiliale(D, k);
      for (const div of [5, 12, 25]) { let verse = 0, m = 0; partie(g, { depart: D, fin: debut + 36, suivi: (S) => { S.fin = S.fin === 'faillite' ? null : S.fin; S.cash = Math.max(S.cash, J.capacite(S) * 9000); verse += S.livre.filiale * 0.8; m++; if (T[div][m]) T[div][m].push((verse + J.prixFiliale(S, k)) / p0, verse / p0); } , div: [k, div] }); } }
    for (const m of [6, 18, 36]) { const L = [5, 12, 25].map((d) => { const a = T[d][m]; return [moy(a.filter((_, i) => i % 2 === 0)), moy(a.filter((_, i) => i % 2))]; }), b = L.reduce((x, y, i) => (y[0] > L[x][0] ? i : x), 0); res[`f${debut}-${m}`] = [5, 12, 25][b]; console.log(`filiale rachetée au mois ${debut + 1}, ${m} mois plus tard :`, [5, 12, 25].map((d, i) => `${d} % → ${L[i][0].toFixed(2)} (versé ${L[i][1].toFixed(2)})`).join(', '), '| meilleur', [5, 12, 25][b], '%'); } }
}
{ // licences : ce que rapporte chaque formule sur 18 mois, selon l'avance de la puce et notre taille, en mois de royalties du premier jour
  for (const [nom, part] of [['petite part', 0.06], ['grosse part ', 0.45]]) for (const av of [-6, 0, 8]) { const T = { royalties: [], forfait: [], exclu: [] };
    for (const g of G) { const D = partie(g, { fin: 20, part, lic: () => 'forfait' }).S; if (D.fin === 'faillite') continue; J.continuer(D); J.versJournal(D); if (D.dil) J.choisir(D, 'b'); J.moisSuivant(D); D.licences = [{ id: 'x', p: 'cpu', nom: 'x', chez: 'Silicor', riv: D.mois + av, mode: '', reste: 0, gagne: 0 }]; const base = J.royaltie(D, D.licences[0]);
      for (const mode in T) { let t = 0; partie(g, { depart: D, fin: D.mois + 18, part, lic: (S, l) => (l.id === 'x' ? mode : 'forfait'), suivi: (S) => { const l = S.licences[0]; if (S.fin === 'faillite') { S.fin = null; S.cash = 1e6; } if (mode === 'exclu') { const b = 0.08 * (J.vigueur ? J.vigueur(S, l) : 1); t += J.MODELES.reduce((s, m) => s + (S.vc[m.id] || 0) * b / (1 + b), 0); } else t = l.gagne; } }); T[mode].push(t / base); } }
    const L = Object.entries(T).map(([m, v]) => [m, moy(v)]), b = L.reduce((x, y) => (y[1] > x[1] ? y : x)); res[`l${part}${av}`] = b[0]; console.log(`licence, ${nom} du marché,`, av < 0 ? `${-av} mois de retard` : av ? `${av} mois d'avance` : 'pile à l’heure   ', ':', L.map(([m, v]) => `${m} ${v.toFixed(1)}`).join(', '), '| meilleur', b[0]); } }
{ // et dans une partie entière : toujours la même formule, ou le bon choix
  const P = { royalties: () => 'royalties', forfait: () => 'forfait', exclu: () => 'exclu', ...(J.vigueur ? { choisir: (S, l) => (J.emprise(S) > 0.25 ? 'exclu' : l.riv - S.mois < 1 ? 'forfait' : 'royalties') } : {}) };
  for (const part of [0.15, 0.4]) { let ref; for (const [n, lic] of Object.entries(P)) { const R = G.map((g) => partie(g, { fin: 36, part, lic, main: 1 })), v = R.map((r) => r.v); ref = ref || v; console.log(`licences, 36 mois, part visée ${part}`, n.padEnd(9), 'valeur médiane k€', Math.round(med(v) / 1000), 'faillites', v.filter((x) => !x).length, 'contre royalties', pct(med(v.map((x, i) => x / (ref[i] || 1))) - 1)); } }
}
if (!process.env.MOTEUR) { // ce que les réglages doivent garantir
  const assert = require('assert'); for (const m of [18, 36]) assert(res['choisir' + m] > 0.03 && res['choisir' + m] > res['tout' + m] + 0.08, 'choisir ses contrats doit payer');
  for (const d of [11, 22]) assert.deepStrictEqual([6, 18, 36].map((m) => res[`f${d}-${m}`]), [25, 12, 5], 'chaque versement a son horizon');
  assert(res['l0.06-6'] === 'forfait' && res['l0.068'] === 'royalties' && res['l0.458'] === 'exclu', 'chaque licence a son moment'); console.log('De vrais choix.');
}
