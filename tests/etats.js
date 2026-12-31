// Captures d'états avancés (Titan, contrats, rachat, fins, ancienne sauvegarde) : node tests/etats.js dossier [moteur v1]
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), { Jeu: J } = require('../engine.js'), out = process.argv[2] || '.';
function base(fin, stop) { // joue simplement jusqu'au mois voulu, et s'arrête à l'étape voulue
  const S = J.creer('Beige Power', 77, 'stage');
  for (;;) {
    while (S.propos.length && S.contrats.length < 2) J.signer(S, 0, true); const but = Math.min(12, 2 + S.mois);
    while (S.staff.o < but && S.cash > J.capacite(S) * 9500 + 30000 && J.embaucher(S, 'o')); while (J.lotsDemandes(S) < J.capacite(S) && J.embaucher(S, 'c')); while (J.encaissables(S) < J.capacite(S) && J.embaucher(S, 'a')); { const a = J.apercuPalier(S); if (a && S.cash > a.cout + a.apres * 7000) J.monterPalier(S); } if (S.cash > 150000 * J.echE(S)) J.ameliorer(S, 'visseuse');
    if (S.mois === fin && stop === 'embauche') return S; J.versAchats(S);
    while (S.phase === 'achats') { while (!J.encherefinie(S) && !J.auPlancher(S)) { J.battre(S); if (S.mois === fin && stop === 'achats' && S.auc.pas > 14) return S; if (S.stock[S.auc.id] < J.besoin(S, S.auc.id) && S.auc.prix <= S.auc.ref) J.acheter(S, Math.ceil(J.besoin(S, S.auc.id) / S.auc.u / 3)); } J.fermerEnchere(S); }
    if (S.mois === fin && stop === 'production') return S; J.produire(S, J.planAuto(S), 'norm'); if (S.mois === fin && stop === 'produit') return S; J.finTapis(S, { bons: 11, rates: 1, or: 1 }); J.versVentes(S);
    if (S.mois === fin && stop === 'ventes') return S; for (let i = S.contrats.length; i--;) J.livrer(S, i, 1e9); J.ouvrirVentes(S); if (S.mois === fin && stop === 'offre') return S;
    while (J.offre(S)) J.repondre(S, S.pcs[J.offre(S).m] > 0); J.cloturer(S); if (S.fin === 'faillite') { S.cash = J.capacite(S) * 9000; S.fin = null; } if (S.mois === fin && stop === 'bilan') return S; J.continuer(S); J.versJournal(S); if (S.mois === fin && stop === 'journal') return S; if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); if (S.mois === fin && stop === 'bourse') return S; J.versEquipe(S);
  }
}
const riche = (S) => { S.cash = 900000; S.titres.r2 = 300; S.achatTitres.r2 = 60000; return S; }, fin = (f) => { const S = base(9, 'bilan'); S.fin = f; if (f === 'victoire') { S.rivaux.forEach((r) => { r.filiale = 5; }); S.gagne = true; } return S; };
const L = [['contrat', 4, 'embauche'], ['achats', 9, 'achats'], ['usine', 9, 'production'], ['livrer', 5, 'ventes'], ['offre', 9, 'offre'], ['titan', 7, 'journal'], ['criee', 9, 'bourse', '[data-a=seance]'], ['rachat', 9, 'embauche', '[data-a=bourse]'], ['palier', 5, 'embauche', '[data-a=palier]'], ['liste', 10, 'offre', '[data-a=liste]'], ['baies', 14, 'offre'], ['baies-usine', 14, 'production'], ['giga', 24, 'achats'], ['giga-liste', 24, 'offre', '[data-a=liste]'], ['giga-equipe', 24, 'embauche'], ['tapis', 11, 'produit', '[data-a=tapis]'], ['delegue', 9, 'offre', '[data-a=deleguer]'], ['bilan', 10, 'bilan']];
(async () => {
  const b = await chromium.launch(), un = async (nom, S, clics, w, h, th) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, colorScheme: th })).newPage(); p.setDefaultTimeout(5000); p.on('pageerror', (e) => console.log('ERREUR', nom, e.message));
    await p.addInitScript((d) => { window.claude = { hot: { ready: (f) => f(d), snapshot() {} } }; }, { S, accueil: false, G: { prefs: { son: false, niv: 'patron', nom: 'Beige Power', q: 3 }, tro: {}, rec: 100, jours: {}, vu: 2, crieeVue: 1 } });
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(400); for (const c of clics) await p.click(c); await p.waitForTimeout(2200); await p.screenshot({ path: `${out}/${nom}-${w}.png` }); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) console.log('déborde', nom, w); await p.context().close();
  };
  await Promise.all([...L.map(([n, m, s, ...c], i) => { let S = base(m, s); if (n === 'contrat') for (let k = m + 1; !S.propos.length; k++) S = base(k, s); if (n === 'palier') S.cash = J.apercuPalier(S).cout * 2.6; return un(n, n === 'rachat' ? riche(S) : S, c, i % 3 ? 390 : 360, i % 3 ? 844 : 680, i % 2 ? 'dark' : 'light'); }), un('victoire', fin('victoire'), [], 390, 844, 'light'), un('annee', fin('annee'), [], 390, 844, 'dark'), un('faillite', fin('faillite'), [], 390, 844, 'light')]);
  if (process.argv[3]) { // une partie commencée avec la première version doit continuer
    const { Jeu: V } = require(path.resolve(process.argv[3])), S = V.creer('Ancienne', 3); V.versAchats(S); while (S.phase === 'achats') { V.battre(S); V.acheter(S, 1); V.battre(S); V.fermerEnchere(S); } V.produire(S, 'norm'); const N = J.migrer(JSON.parse(JSON.stringify(S))); assert(N.v === 4 && N.cash === S.cash && N.pcs.famille === S.pc && N.phase === 'embauche'); await un('ancienne', S, [], 390, 844, 'light'); }
  await b.close(); console.log('états ok');
})();
