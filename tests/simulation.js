// Vérifie les règles et mesure l'équilibrage avec des joueurs automatiques : node tests/simulation.js [parties]
const { Jeu: J } = require('../engine.js'); const assert = require('assert'); const NB = +process.argv[2] || 120;
function verifier(S) {
  const L = S.livre, som = Object.entries(L).filter(([k]) => k !== 'debut' && k !== 'fin').reduce((t, [, v]) => t + v, 0);
  assert.strictEqual(L.debut + som, L.fin, 'relevé juste');
  for (const p of J.PARTS) assert(S.stock[p.id] >= 0 && Number.isInteger(S.stock[p.id]) && S.val[p.id] > -1);
  for (const m of J.MODELES) assert(S.pcs[m.id] >= 0 && Number.isInteger(S.pcs[m.id]) && S.pv[m.id] > -1);
  assert(Number.isInteger(S.cash) && Math.abs(S.parts.reduce((a, b) => a + b) - 100) < 1e-6); assert.deepStrictEqual(JSON.parse(JSON.stringify(S)), S, 'état sauvegardable');
}
function jouer(seed, B) {
  const S = J.creer('Test', seed, B.niv), jal = { opa1: 0, contrats: 0 };
  for (;;) {
    { const A = J.affaire(S); if (A) { jal.aff = (jal.aff || 0) + 1; const P = { guerre: 'aligner', debauche: 'garder', pacte: 'oui', lot: 'oui', raid: S.raid && S.raid.pct > 12 ? 'rachat' : 'pilule' }[S.affaire.k]; J.repondreAffaire(S, P) || J.repondreAffaire(S, 'rien'); } }
    { // Bourse : vise la prochaine cible ; le « trader » suit l'avis des analystes sur tous les titres
      const cible = 'r' + [2, 0, 1, 3].find((k) => S.rivaux[k] && !S.rivaux[k].filiale), libre = () => S.cash - (J.capacite(S) * 8600 + J.charges(S) * 0.5) * B.fr - B.res * J.echE(S);
      if (jal.pf !== undefined) { jal.gains = (jal.gains || 0) + J.portefeuille(S) - jal.pf; jal.seances = (jal.seances || 0) + 1; }
      if (B.trader) J.cotes(S).forEach((x) => { const v = J.prevoirCours(S, x.id), n = S.titres[x.id] || 0; if (!v || J.estFiliale(S, x.id)) return; if (v.d < -0.03 && n && x.id !== cible) J.vendreTitre(S, x.id, n); });
      if (B.opa && libre() > 0 && cible !== 'rundefined') J.acheterTitre(S, cible, Math.floor(libre() / J.cours(S, cible)));
      if (B.trader) J.cotes(S).slice().sort((a, b) => J.attendu(S, b.id) - J.attendu(S, a.id)).slice(0, 3).forEach((x) => { const v = J.prevoirCours(S, x.id); if (v && v.d > 0.03 && libre() > 0) J.acheterTitre(S, x.id, Math.floor((libre() * 0.3) / J.cours(S, x.id))); });
      if (B.obl && S.staff.f) { if (S.emises.length < 2 && J.maNote(S).n < 4) J.emettre(S, J.maxEmis(S) * 0.4, 12); else if (libre() > 2e5) J.acheterObl(S, seed % S.marcheObl.length, Math.min(J.maxObl(S, S.marcheObl[seed % S.marcheObl.length]), libre() * 0.3)); }
    }
    const sol = () => J.charges(S), fdr = () => (J.capacite(S) + J.parOuvrier(S)) * 8600 * B.fr + B.res * J.echE(S);
    if (B.contrats) while (S.propos.length) J.signer(S, 0, S.propos[0].n / (S.propos[0].fin - S.mois + 1) < J.capacite(S) * 0.8);
    if (B.pret && S.mois === 1) J.emprunter(S, B.pret); if (S.pret && S.cash > S.pret + fdr() * 1.5) J.rembourser(S, S.pret);
    const but = Math.min(B.max, S.staff.o + Math.max(1, Math.ceil(B.croit)));
    const place = () => { if (J.effectif(S) >= J.places(S) && S.cash > J.travaux(S) + fdr() * 0.8) J.agrandirLocaux(S); return true; };
    for (const [j, trop] of [['o', () => J.capacite(S) > J.marchePC(S) * 0.5], ['c', () => J.volume(S) * 3.5 * J.echU(S) * J.croissance(S) > J.marchePC(S) * 1.3], ['a', () => J.encaissables(S) > J.marchePC(S) * 0.8]]) while (S.staff[j] > 1 && trop() && J.licencier(S, j));
    while (S.staff.o < but && J.capacite(S) < J.marchePC(S) * 0.4 && S.cash > fdr() && place() && J.embaucher(S, 'o'));
    if (B.rd) { while (S.staff.r < Math.min(B.rd, 1 + Math.floor(S.staff.o / 3) + S.usine * 2) && S.cash > fdr() * 1.1 && place() && J.embaucher(S, 'r')); S.licences.forEach((l, k) => { if (!l.mode) J.licence(S, k, ['royalties', 'forfait', 'exclu'][(seed + k) % 3]); }); while (S.rd.file.length < 2) { const P = J.projets(S).filter((p) => !p.fini && !p.bloque && p.id !== S.rd.actif && !S.rd.file.includes(p.id)).sort((a, b) => a.pts - b.pts)[0]; if (!P || !J.enFile(S, P.id)) break; } }
    while (!J.marchePlein(S) && J.lotsDemandes(S) < J.capacite(S) * 1.15 && S.cash > (9000 + B.res) * J.echE(S) && place() && J.embaucher(S, 'c'));
    while (B.trader && S.staff.f < Math.min(3, S.usine + (S.mois > 4)) && S.cash > fdr() && place() && J.embaucher(S, 'f'));
    while (J.encaissables(S) < J.capacite(S) && place() && J.embaucher(S, 'a'));
    { const a = J.apercuPalier(S); if (B.palier && a && a.apres < J.marchePC(S) * 0.65 && S.staff.o >= B.max * 0.6 && S.cash > a.cout + a.apres * 8600 * 0.45 + a.charges * 0.4) { J.monterPalier(S); jal.pal = S.usine; jal['p' + S.usine] = S.mois; } }
    if (B.ameli) for (const a of J.AMELIS) if (J.suiteA(S, a) && S.cash > J.coutAmeli(S, a) + fdr()) J.ameliorer(S, a.id);
    if (B.opa) { const i = [2, 0, 1, 3].find((k) => S.rivaux[k] && !S.rivaux[k].filiale && S.cash - J.prixOPA(S, k) > fdr() * 0.6 && J.peutOPA(S, k)); if (i !== undefined) J.lancerOPA(S, i); }
    if (B.ia && J.nivA(S, 'labIA')) { while (S.staff.x < Math.min(B.ia, 1 + S.usine) && S.cash > J.charges(S) * 2 && place() && J.embaucher(S, 'x')); for (const m of ['ia2', 'ia']) if (S.pcs[m]) J.installer(S, m, S.pcs[m]); if (!S.ia.train) for (let k = 4; k >= 0; k--) if (J.dureeIA(S, k) <= 6) { J.entrainer(S, k); break; } S.ia.mods.forEach((m, i) => { if (m.mode === 'abo' && i % 3 === 1) J.modeIA(S, i, 'interne'); if (m.mode === 'abo' && i % 3 === 2) J.modeIA(S, i, 'pro'); }); }
    S.rivaux.forEach((v, i) => { if (v.filiale && B.fil) { if (v.fi && v.fi.div !== B.fil) J.reglerFiliale(S, i, 'div', B.fil); if (!v.fi.pret && S.cash > J.montantPret(S, i) * 3) J.preterFiliale(S, i); if (!v.fi.spe) J.reglerFiliale(S, i, 'spe', 'gamer'); } });
    if (B.agents && J.nivA(S, 'agUsine') && J.nivA(S, 'agAchat') && J.nivA(S, 'agVente')) {
      for (const k in S.agents) { S.agents[k].on = true; J.suivreConseil(S, k); } assert(J.tousAgents(S)); J.derouler(S); jal.auto = (jal.auto || 0) + 1; jal.pf = 0; if (S.phase === 'ventes') { while (J.prevision(S).caisse < 0 && J.emprunter(S, Math.round(10000 * J.echE(S)))); J.cloturer(S); } assert(S.phase === 'bilan' && S.cr.length >= 1, 'les agents vont au bout du mois'); verifier(S); jal.tr = S.stats.trouve || 0; jal.roy = (jal.roy || 0) + S.livre.royalties / 1000; jal.ia = (jal.ia || 0) + (S.livre.ia + S.livre.elec) / 1000; if (!jal.opa1 && J.filiales(S)) jal.opa1 = S.mois;
      if (S.fin && S.fin !== 'annee' || S.mois >= 60) return { fin: S.fin === 'annee' || !S.fin ? 'long' : S.fin, mois: S.mois, part: J.partGroupe(S), ...jal, n: J.filiales(S), c: S.stats.contrats, pcm: S.vendus * 10, cash: S.cash / 1e6 }; J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); continue;
    }
    if (B.rd) { J.versPlan(S); assert(J.taille(S.plan) <= J.capacite(S)); } J.versAchats(S); const ech = Math.min(1, (S.cash + J.PARTS.reduce((s, p) => s + S.val[p.id], 0)) / (J.capacite(S) * 8600)), vise = () => Math.ceil(J.besoin(S, S.auc.id) * ech);
    while (S.phase === 'achats') {
      while (!J.encherefinie(S) && !J.auPlancher(S)) { J.battre(S); const veut = Math.ceil((vise() - S.stock[S.auc.id]) / S.auc.u); if (veut > 0 && S.auc.reste > 0 && (S.auc.prix <= S.auc.ref * B.lim || S.auc.reste <= veut + B.garde)) J.acheter(S, Math.ceil(veut / 3)); }
      if (J.auPlancher(S)) { J.acheter(S, Math.max(0, Math.ceil((vise() * 1.15 - S.stock[S.auc.id]) / S.auc.u))); } J.fermerEnchere(S);
    }
    const cad = J.CADENCES[1], plan = J.planAuto(S, cad); if (B.dep) { const q = Math.max(1, Math.floor(J.capacite(S, cad) / 40)); for (let k = J.taille(plan); k + q <= J.capacite(S, cad); k += q) { const p2 = { ...plan, famille: plan.famille + q }; if (!S.plan && J.depannage(S, p2).cout < S.cash - sol() * 0.3) plan.famille += q; else break; } }
    assert(J.produire(S, plan, 'norm') >= 0); J.finTapis(S, B.main ? { bons: B.main * 2, rates: 1, or: 1 } : null); J.versVentes(S);
    for (let i = S.contrats.length - 1; i >= 0; i--) J.livrer(S, i, 999);
    if (B.pub) { const m = (J.totalPC(S) - J.lotsDemandes(S) * 0.9) / J.echU(S); if (m > 6 && S.cash > 30000 * J.echE(S)) J.lancerPub(S, 'radio'); else if (m > 0 && S.cash > 10000 * J.echE(S)) J.lancerPub(S, 'affiche'); }
    J.ouvrirVentes(S); let o; if (B.delegue) { J.deleguer(S, B.delegue); }
    while ((o = J.offre(S))) { const reste = J.ouvertes(S).length, r = J.rentabilite(S, o); if (B.nego && !o.nego && reste > 2 && S.pcs[o.m] && J.negocier(S) === false) continue; J.repondre(S, S.pcs[o.m] > 0 && (o.pu / 10 >= r.cours * B.seuil || J.totalPC(S) > reste * 3 * J.echU(S))); }
    for (const x of J.cotes(S)) if (J.prevision(S).caisse < 5000 * J.echE(S) && S.titres[x.id]) J.vendreTitre(S, x.id, Math.ceil((8000 * J.echE(S) - J.prevision(S).caisse) / J.cours(S, x.id) * 1.2));
    while (J.prevision(S).caisse < 0 && J.emprunter(S, Math.round(10000 * J.echE(S))));
    J.cloturer(S); jal.ia = (jal.ia || 0) + (S.livre.ia + S.livre.elec) / 1000; jal.pf = J.portefeuille(S); jal.inc = (jal.inc || 0) + (S.incident === S.mois); jal.cp = (jal.cp || 0) + S.livre.coupons / 1000; jal.roy = (jal.roy || 0) + S.livre.royalties / 1000; jal.tr = S.stats.trouve || 0; verifier(S); if (!jal.opa1 && J.filiales(S)) jal.opa1 = S.mois;
    if (S.fin && S.fin !== 'annee') return { titan: S.motif === 'titan', fin: S.fin, mois: S.mois, part: J.partGroupe(S), ...jal, n: J.filiales(S), c: S.stats.contrats, pcm: S.vendus * 10 };
    if (S.mois >= (B.long || 48)) return { cash: S.cash / 1e6, fin: 'long', mois: S.mois, part: J.partGroupe(S), ...jal, n: J.filiales(S), c: S.stats.contrats, pcm: S.vendus * 10 };
    J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, seed % 2 ? 'a' : 'b') || J.choisir(S, 'b'); J.moisSuivant(S);
  }
}
const X = { trader: 1, palier: 1, max: 9, croit: 1, res: 0, fr: 1, lim: 1.05, garde: 5, seuil: .95, dep: 1, pub: 1, nego: 1, ameli: 1, opa: 1, contrats: 1, pret: 50000, main: 6, rd: 3 };
const BOTS = {
  passif: { max: 2, croit: 0, res: 0, fr: 1, lim: 1, garde: 1, seuil: .95 }, bon: { ...X, max: 7, croit: .5, res: 10000, nego: 0, main: 0, pret: 0, lim: 1 }, expert: X,
  stagiaire: { ...X, niv: 'stage' }, requin: { ...X, niv: 'requin' }, legende: { ...X, niv: 'legende' }, sansPalier: { ...X, palier: 0 }, chercheur: { ...X, rd: 8 }, sansLabo: { ...X, rd: 0 }, financier: { ...X, obl: 1 }, robots: { ...X, agents: 1, rd: 6, long: 60, opa: 0 }, mains: { ...X, rd: 6, long: 60, opa: 0 }, savant: { ...X, rd: 8, ia: 12, long: 60, opa: 0 }, holding: { ...X, fil: 25 }, grand: { ...X, max: 60, croit: 4 }, delegue: { ...X, delegue: 0.02 }, sansOPA: { ...X, opa: 0 }, fonceur: { ...X, max: 14, croit: 4, fr: 0, lim: 1.4, garde: 20 }, dormeur: { max: 2, croit: 0, res: 9e9, fr: 1, lim: 0, garde: -99, seuil: 9 },
  tradeurSeul: { max: 2, croit: 0, res: 0, fr: 1, lim: 1, garde: 1, seuil: .95, trader: 1 },
};
for (const [n, B] of Object.entries(BOTS)) {
  const R = Array.from({ length: NB }, (_, i) => jouer(i * 7919 + 1, B)), f = (k) => Math.round((R.filter((r) => r.fin === k).length / NB) * 100) + '%', m = (k, L = R) => { const a = L.map((r) => r[k]).sort((x, y) => x - y); return Math.round(a[a.length >> 1] || 0); };
  console.log(n.padEnd(10), 'empire', f('victoire').padEnd(4), 'faillite', f('faillite').padEnd(4), '| empire au mois', m('mois', R.filter((r) => r.fin === 'victoire')), '1er rachat', m('opa1', R.filter((r) => r.opa1)), 'rachats', m('n'), 'contrats', m('c'), 'trouvailles', m('tr'), 'royalties k€', m('roy'), 'part', m('part') + '%', 'PC/mois à la fin', m('pcm'), 'paliers aux mois', [1, 2, 3, 4, 5].map((k) => m('p' + k, R.filter((r) => r['p' + k])) || '-').join('/'), 'coupons k€', m('cp'), 'affaires', m('aff'), 'perdus par Titan', R.filter((r) => r.titan).length, 'mois automatisés', m('auto'), 'IA k€', m('ia'), 'caisse M€', m('cash'));
}
{ const S = J.creer('x', 5); assert(J.licencier(S, 'a')); S.staff.a = 1; const c = S.cash; J.embaucher(S, 'o'); J.licencier(S, 'o'); assert.strictEqual(S.cash, c); assert(!J.emprunter(S, 100001)); J.emprunter(S, 20000); assert(J.rembourser(S, 99999) && S.pret === 0 && S.cash === c);
  assert(!J.lancerOPA(S, 0)); S.cash = 1e6; S.mois = 4; const px = J.prixOPA(S, 0); assert.strictEqual(J.acheterTitre(S, 'r0', 9999), J.limiteMois(S)); assert(J.prixOPA(S, 0) < px, 'détenir des parts réduit la facture'); const v = S.cash; J.vendreTitre(S, 'r0', 100); assert(S.cash < 1e6 && S.cash > v, 'aller-retour jamais gagnant'); assert.strictEqual(J.acheterTitre(S, 'r0', 10), 0, 'plafond du mois');
  S.titres.r0 = 250; S.achatTitres.r0 = 1; assert(J.peutOPA(S, 0) && J.lancerOPA(S, 0) && J.estFiliale(S, 'r0'));
  assert(!J.emettre(S, 20000, 12), 'pas d’obligation sans analyste'); S.staff.f = 2; const c1 = S.cash; assert(J.emettre(S, 20000, 6) && S.cash === c1 + 19800 && J.acheterObl(S, 0, 50000)); assert(J.regler(S, 'f_cpu', 'perte', 10)); S.titres.f_cpu = 300; assert(J.avantage(S, 'f_cpu') === 1); S.titres.f_cpu = 0;
  { const Z = J.creer('z', 8, 'patron'); Z.staff.f = 1; Z.mois = 9; Z.emises = [{ n: 1e7, taux: 0.01, reste: 1, init: 1e7 }]; const n0 = J.maNote({ ...Z, emises: [] }).n; Z.phase = 'ventes'; Z.produit = {}; J.cloturer(Z); assert(!Z.fin && Z.emises[0].reste === 6 && Z.incident === 9 && Z.emises[0].taux > 0.01, 'un remboursement manqué n’est pas une faillite'); Z.emises = []; assert(J.maNote(Z).n >= n0 + 2); assert(Z.sta.caisse.length === 1 && Z.sta.mois.length === 1); }
  J.versAchats(S); J.cloreEnchere(S); J.fermerEnchere(S); S.auc.pas = J.STEPS; if (S.auc.reste) { const r = S.auc.reste; assert(J.auPlancher(S) && J.acheter(S, r) === r && J.encherefinie(S)); } }
{ // rangs de la Bourse : on commence au premier, chaque condition ouvre le suivant, un seul par mois, et une vieille partie garde ses acquis
  const S = J.creer('r', 2, 'patron'); assert(J.rang(S) === 1 && J.cotesVues(S).length === 3 && S.annonces.every((a) => a.sur && J.irival(a.id) >= 0)); S.titres.r0 = 120; S.achatTitres.r0 = 1; const suit = []; for (let m = 0; m < 12; m++) { S.cash = 1e7; S.fin = null; S.phase = 'ventes'; S.produit = { n: 0, plan: {} }; if (S.mois === 7) S.staff.f = 1; if (S.mois === 9) S.oblig.push({ em: 'etat', nom: 'x', note: 0, taux: 0.003, n: 1000, reste: 12 }); J.cloturer(S); J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); suit.push(J.rang(S)); } assert.deepStrictEqual(suit.slice(0, 2), [2, 2]); assert(suit.every((n, i) => !i || n - suit[i - 1] <= 1) && suit[11] === 5, suit.join()); }
{ // climat : un krach arrive toujours après une alerte, jamais la première année ou presque, et les cours chutent vraiment
  let n = 0, fausses = 0; for (let g = 0; g < 12; g++) { const S = J.creer('k', g * 71 + 1, 'patron'); let av = 'calme'; for (let m = 0; m < 48; m++) { S.cash = 1e7; S.fin = null; S.phase = 'ventes'; S.produit = { n: 0, plan: {} }; S.bl = 5; const c0 = J.cotes(S).map((x) => J.cours(S, x.id)).reduce((a, b) => a + b); av = J.climat(S).p; J.cloturer(S); const c = J.climat(S); if (c.p === 'krach' && c.dernier === S.mois) { n++; assert(av === 'alerte' && S.mois >= 12, 'krach sans signe'); assert(J.cotes(S).map((x) => J.cours(S, x.id)).reduce((a, b) => a + b) < c0 * 0.85); } else if (av === 'alerte' && c.p === 'calme') fausses++; J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); } } assert(n >= 10 && fausses >= 1, `${n} krachs, ${fausses} fausses alertes`); }
{ // filiales, agents et enchaînement
  const S = J.creer('g', 3, 'patron'); S.cash = 1e8; S.mois = 5; S.titres.r1 = 300; S.achatTitres.r1 = 1; assert(J.lancerOPA(S, 1)); const c = S.rivaux[1].cap, k0 = J.capacite(S); assert(J.preterFiliale(S, 1) && !J.preterFiliale(S, 1) && S.rivaux[1].cap > c); assert(J.reglerFiliale(S, 1, 'div', 25) && !J.reglerFiliale(S, 1, 'div', 99) && J.reglerFiliale(S, 1, 'spe', 'famille')); assert(!J.ouvrirCapital(S, 1)); S.rivaux[1].filiale = -3; const v = S.cash; assert(J.ouvrirCapital(S, 1) && S.cash > v && S.rivaux[1].fi.ouvert === 15); assert(J.vendreFiliale(S, 1) && !S.rivaux[1].filiale && J.capacite(S) <= k0);
  assert(!J.consigneAgent(S, 'achat', 'on'), 'pas d’agent sans l’avoir acheté'); ['agUsine', 'agAchat', 'agVente'].forEach((x) => { S.ameli[x] = 3; S.rd.su[x] = 3; }); for (const x in S.agents) assert(J.consigneAgent(S, x, 'on')); S.staff = { o: 9, c: 8, a: 6, r: 0, f: 0, x: 0 }; S.locaux = 9; const r = J.enchainer(S, 3); assert(r.k >= 1 && S.phase === 'embauche' && S.mois === 5 + r.k); const fin = { ...JSON.parse(JSON.stringify(S)) }; verifier({ ...fin, livre: { ...fin.livre, fin: fin.livre.debut + Object.entries(fin.livre).filter(([k]) => k !== 'debut' && k !== 'fin').reduce((t, [, q]) => t + q, 0) } }); }
console.log('Règles vérifiées.');
