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
    const sol = () => J.charges(S), fdr = () => (J.capacite(S) + J.parOuvrier(S)) * 8600 * B.fr + B.res;
    if (B.contrats) while (S.propos.length) J.signer(S, 0, S.propos[0].n / (S.propos[0].fin - S.mois + 1) < J.capacite(S) * 0.8);
    if (B.pret && S.mois === 1) J.emprunter(S, B.pret); if (S.pret && S.cash > S.pret + fdr() * 1.5) J.rembourser(S, S.pret);
    const but = Math.min(B.max, 2 + Math.floor(S.mois * B.croit));
    while (S.staff.o < but && S.cash > fdr() && J.embaucher(S, 'o'));
    while (J.volume(S) * 3.4 < J.capacite(S) * 1.15 && S.cash > 9000 + B.res && J.embaucher(S, 'c'));
    while (S.staff.a * 8 < J.capacite(S) && J.embaucher(S, 'a'));
    if (B.ameli) for (const a of J.AMELIS) if (S.cash > a.cout + fdr()) J.ameliorer(S, a.id);
    if (B.opa) { // monte à 25 % puis rachète
      const i = [2, 0, 1, 3].find((k) => S.rivaux[k] && !S.rivaux[k].filiale);
      if (i !== undefined) { const id = 'r' + i, dis = S.cash - fdr(); if (S.cash - J.prixOPA(S, i) > fdr() * 0.6 && J.lancerOPA(S, i)); else if (dis > 20000) J.acheterTitre(S, id, Math.floor(dis / J.cours(S, id) / 1.1)); }
    }
    J.versAchats(S); const ech = Math.min(1, (S.cash + J.PARTS.reduce((s, p) => s + S.val[p.id], 0)) / (J.capacite(S) * 8600)), vise = () => Math.ceil(J.besoin(S, S.auc.id) * ech);
    while (S.phase === 'achats') {
      while (!J.encherefinie(S) && !J.auPlancher(S)) { J.battre(S); const veut = vise() - S.stock[S.auc.id]; if (veut > 0 && S.auc.reste > 0 && (S.auc.prix <= S.auc.ref * B.lim || S.auc.reste <= veut + B.garde)) J.acheter(S, Math.ceil(veut / 3)); }
      if (J.auPlancher(S)) { J.acheter(S, Math.max(0, Math.round(vise() * 1.2) - S.stock[S.auc.id])); } J.fermerEnchere(S);
    }
    const cad = J.CADENCES[1], plan = J.planAuto(S, cad); if (B.dep) for (let k = J.taille(plan); k < J.capacite(S, cad); k++) { const p2 = { ...plan, famille: plan.famille + 1 }; if (J.depannage(S, p2).cout < S.cash - sol() * 0.3) plan.famille++; else break; }
    assert(J.produire(S, plan, 'norm') >= 0); if (B.main) J.coupDeMain(S, B.main); J.versVentes(S);
    for (let i = S.contrats.length - 1; i >= 0; i--) J.livrer(S, i, 999);
    if (B.pub) { const m = J.totalPC(S) - J.volume(S) * 3; if (m > 6 && S.cash > 30000) J.lancerPub(S, 'radio'); else if (m > 0 && S.cash > 10000) J.lancerPub(S, 'affiche'); }
    J.ouvrirVentes(S); let o;
    while ((o = J.offre(S))) { const reste = S.offres.length - S.iOffre, r = J.rentabilite(S, o); if (B.nego && !o.nego && reste > 2 && S.pcs[o.m] && J.negocier(S) === false) continue; J.repondre(S, S.pcs[o.m] > 0 && (o.pu / 10 >= r.cours * B.seuil || J.totalPC(S) > reste * 3)); }
    for (const x of J.TITRES) if (J.prevision(S).caisse < 5000 && S.titres[x.id]) J.vendreTitre(S, x.id, Math.ceil((8000 - J.prevision(S).caisse) / J.cours(S, x.id) * 1.2));
    while (J.prevision(S).caisse < 0 && J.emprunter(S, 10000));
    J.cloturer(S); verifier(S); if (!jal.opa1 && J.filiales(S)) jal.opa1 = S.mois;
    if (S.fin && S.fin !== 'annee') return { fin: S.fin, mois: S.mois, part: J.partGroupe(S), ...jal, n: J.filiales(S), c: S.stats.contrats };
    if (S.mois >= 48) return { fin: 'long', mois: 48, part: J.partGroupe(S), ...jal, n: J.filiales(S), c: S.stats.contrats };
    J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, seed % 2 ? 'a' : 'b') || J.choisir(S, 'b'); J.moisSuivant(S);
  }
}
const X = { max: 9, croit: 1, res: 0, fr: 1, lim: 1.05, garde: 5, seuil: .95, dep: 1, pub: 1, nego: 1, ameli: 1, opa: 1, contrats: 1, pret: 50000, main: 6 };
const BOTS = {
  passif: { max: 2, croit: 0, res: 0, fr: 1, lim: 1, garde: 1, seuil: .95 }, bon: { ...X, max: 7, croit: .5, res: 10000, nego: 0, main: 0, pret: 0, lim: 1 }, expert: X,
  stagiaire: { ...X, niv: 'stage' }, requin: { ...X, niv: 'requin' }, sansOPA: { ...X, opa: 0 }, fonceur: { ...X, max: 14, croit: 4, fr: 0, lim: 1.4, garde: 20 }, dormeur: { max: 2, croit: 0, res: 9e9, fr: 1, lim: 0, garde: -99, seuil: 9 },
};
for (const [n, B] of Object.entries(BOTS)) {
  const R = Array.from({ length: NB }, (_, i) => jouer(i * 7919 + 1, B)), f = (k) => Math.round((R.filter((r) => r.fin === k).length / NB) * 100) + '%', m = (k, L = R) => { const a = L.map((r) => r[k]).sort((x, y) => x - y); return Math.round(a[a.length >> 1] || 0); };
  console.log(n.padEnd(10), 'empire', f('victoire').padEnd(4), 'faillite', f('faillite').padEnd(4), '| empire au mois', m('mois', R.filter((r) => r.fin === 'victoire')), '1er rachat', m('opa1', R.filter((r) => r.opa1)), 'rachats', m('n'), 'contrats', m('c'), 'part', m('part') + '%');
}
{ const S = J.creer('x', 5); assert(!J.licencier(S, 'a')); const c = S.cash; J.embaucher(S, 'o'); J.licencier(S, 'o'); assert.strictEqual(S.cash, c); assert(!J.emprunter(S, 100001)); J.emprunter(S, 20000); assert(J.rembourser(S, 99999) && S.pret === 0 && S.cash === c);
  assert(!J.lancerOPA(S, 0)); S.cash = 1e6; assert.strictEqual(J.acheterTitre(S, 'r0', 9999), 450); const v = S.cash; J.vendreTitre(S, 'r0', 450); assert(S.cash < 1e6 && S.cash > v, 'aller-retour en bourse jamais gagnant'); J.acheterTitre(S, 'r0', 250); assert(J.peutOPA(S, 0) && J.lancerOPA(S, 0) && J.estFiliale(S, 'r0'));
  J.versAchats(S); J.cloreEnchere(S); J.fermerEnchere(S); S.auc.pas = J.STEPS; if (S.auc.reste) { const r = S.auc.reste; assert(J.auPlancher(S) && J.acheter(S, r) === r && J.encherefinie(S)); } }
console.log('Règles vérifiées.');
