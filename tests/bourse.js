// Compare des façons d'investir pendant 60 mois, krachs compris : node tests/bourse.js
const { Jeu: J } = require('../engine.js'), assert = require('assert');
function partie(seed, strat, f) {
  const S = J.creer('x', seed, 'patron'); let P = 0, mois = 0, krachs = 0, avant = 0, net = 0; const val = [];
  for (; mois < 60; mois++) { // une petite société tourne en fond ; seul le portefeuille est mesuré
    S.bl = 5; S.cash = 1e9; S.staff = { o: 2 + Math.min(40, mois), c: 3 + (mois >> 1), a: 2 + (mois >> 1), r: 0, f }; S.locaux = 30; S.fin = null; S.raid = null;
    strat(S, mois); const v0 = J.portefeuille(S), d0 = S.livre.dividendes; J.versAchats(S); while (S.phase === 'achats') { while (!J.encherefinie(S)) { const n = Math.ceil((J.besoin(S, S.auc.id) - S.stock[S.auc.id]) / S.auc.u); if (n > 0 && J.lireSalle(S, 0.7, n)) J.acheter(S, n); J.battre(S); } J.fermerEnchere(S); }
    J.produire(S, J.planAuto(S), 'norm'); J.finTapis(S, null); J.versVentes(S); J.ouvrirVentes(S); J.deleguer(S, -1); J.cloturer(S);
    if (J.climat(S).dernier === S.mois) krachs++; const g = J.portefeuille(S) - v0 + S.livre.dividendes; net += v0 ? (J.portefeuille(S) - avant + S.livre.bourse + S.livre.dividendes) / Math.max(v0, avant) : 0; avant = J.portefeuille(S); val.push(v0 ? g / v0 : 0); P += g; J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S);
  }
  return { net: net / Math.max(1, val.length), r: val.reduce((a, b) => a + b, 0) / Math.max(1, val.length), pire: Math.min(...val, 0), krachs, rouges: val.filter((v) => v < 0).length / val.length, S };
}
const tout = (S) => J.cotes(S).filter((x) => !J.estFiliale(S, x.id)), vider = (S) => tout(S).forEach((x) => J.vendreTitre(S, x.id, 1e9));
const STR = {
  'au hasard': [(S) => { vider(S); const L = tout(S); for (let k = 0; k < 3; k++) J.acheterTitre(S, L[Math.floor(Math.random() * L.length)].id, 60); }, 0],
  'tout garder': [(S) => tout(S).forEach((x) => J.acheterTitre(S, x.id, 15)), 0],
  'suivre la presse': [(S) => { vider(S); const A = S.annonces.filter((a) => a.d > 0), N = S.news, L = [...A.map((a) => a.id), ...J.PARTS.filter((p) => N.m && N.m[p.id] > 1).map((p) => 'f_' + p.id)]; if (N.w && N.w.serveur > 1) L.push('c_data'); L.forEach((id) => J.acheterTitre(S, id, 60)); }, 0],
  'presse, sans se presser': [(S) => { const P = new Set(S.annonces.filter((a) => a.d < 0).map((a) => a.id)); P.forEach((id) => J.vendreTitre(S, id, 1e9)); S.annonces.filter((a) => a.d > 0).forEach((a) => J.acheterTitre(S, a.id, 60)); J.PARTS.forEach((p) => { const k = (S.news.m && S.news.m[p.id]) || 1; if (k > 1) J.acheterTitre(S, 'f_' + p.id, 60); if (k < 1) J.vendreTitre(S, 'f_' + p.id, 1e9); }); }, 0], // ne vend que sur une mauvaise nouvelle : moins de frais
  '1 analyste': [(S) => { vider(S); tout(S).sort((a, b) => J.prevoirCours(S, b.id).d - J.prevoirCours(S, a.id).d).slice(0, 3).forEach((x) => J.acheterTitre(S, x.id, 60)); }, 1],
  '4 analystes': [(S) => { vider(S); tout(S).sort((a, b) => J.prevoirCours(S, b.id).d - J.prevoirCours(S, a.id).d).slice(0, 3).forEach((x) => J.acheterTitre(S, x.id, 60)); }, 4],
  'prudent, 4 analystes': [(S) => { if (J.risque(S) === 2 || J.climat(S).p === 'krach') { vider(S); return; } vider(S); tout(S).sort((a, b) => J.prevoirCours(S, b.id).d - J.prevoirCours(S, a.id).d).slice(0, 3).forEach((x) => J.acheterTitre(S, x.id, 60)); }, 4],
};
const res = {}; for (const [n, [f, an]] of Object.entries(STR)) { const R = Array.from({ length: 14 }, (_, i) => partie(i * 977 + 5, f, an)); res[n] = R.reduce((s, x) => s + x.r, 0) / R.length; console.log(n.padEnd(18), 'rendement mensuel moyen', (res[n] * 100).toFixed(2) + ' %', '| frais déduits', ((R.reduce((s, x) => s + x.net, 0) / R.length) * 100).toFixed(2) + ' %', '| pire mois', (Math.min(...R.map((x) => x.pire)) * 100).toFixed(0) + ' %', '| mois de baisse', Math.round((R.reduce((s, x) => s + x.rouges, 0) / R.length) * 100) + ' %', '| krachs', (R.reduce((s, x) => s + x.krachs, 0) / R.length).toFixed(1)); }
assert(res['suivre la presse'] > res['au hasard'] * 1.1 && res['1 analyste'] > res['au hasard'] * 1.2 && res['4 analystes'] > res['1 analyste'] && res['prudent, 4 analystes'] > res['4 analystes'], 'bien lire le marché doit payer');
{ const S = partie(5, () => {}, 1).S; console.log('cours :', J.cotes(S).map((x) => `${x.nom} ${S.cours[x.id][0]}→${J.cours(S, x.id)} (valeur ${Math.round(J.fonda(S, x.id))})`).join(', ')); console.log('exemple :', JSON.stringify(S.causes.f_gpu), JSON.stringify(S.faitsB.f_gpu)); console.log('octets de la partie', JSON.stringify(S).length, 'dont statistiques', JSON.stringify(S.sta).length); }
