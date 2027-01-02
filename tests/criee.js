// Compare des façons de jouer la criée, à argent illimité : coût par pièce (grossiste compris), en multiple du cours. node tests/criee.js
const { Jeu: J } = require('../engine.js'), assert = require('assert');
const fixe = (x) => (S, a, n) => a.k <= x, STR = {
  'attendre le bas': fixe(0.83), 'au cours': fixe(1), 'fixe 1,06': fixe(1.06), 'fixe 1,12': fixe(1.12), 'tôt (1,25)': fixe(1.25), 'au stock (1,5 fois)': (S, a, n) => a.reste <= n * 1.5, 'après la 1re vente': (S, a) => a.reste < a.total,
  'obéir aux mains': (S, a) => a.riv.some((v) => v.main > 0), 'lire prudent': (S, a, n) => J.lireSalle(S, 1, n), 'lire': (S, a, n) => J.lireSalle(S, 0.7, n), 'lire, parieur': (S, a, n) => J.lireSalle(S, 0.45, n),
};
const res = {}; for (const [nom, f] of Object.entries(STR)) {
  let c = 0, s = 0, n = 0, b = 0, ph = [0, 0, 0], np = [0, 0, 0];
  for (let g = 0; g < 20; g++) { const S = J.creer('x', g * 313 + 7, process.argv[2] || 'patron'); for (let m = 1; m <= 40; m++) {
    S.cash = 1e12; S.fin = null; S.raid = null; S.affaire = null; S.staff = { o: 3 + (m >> 1), c: 4 + m, a: 4 + m, r: 0, f: 0, x: 0 }; S.phase = 'embauche'; J.versPlan(S); J.versAchats(S);
    while (S.phase === 'achats') { const a = S.auc, P = Math.ceil((J.besoin(S, a.id) - S.stock[a.id]) / a.u); let need = P; while (!J.encherefinie(S)) { if (need > 0 && f(S, a, need)) need -= J.acheter(S, need); J.battre(S); } const x = (a.paye / (a.u * a.ref) + need * 1.5) / P, q = m < 8 ? 0 : m < 20 ? 1 : 2; c += x; s += 1 - need / P; b += a.pas; n++; ph[q] += x; np[q]++; J.fermerEnchere(S); }
    J.produire(S, J.planAuto(S), 'norm'); J.finTapis(S, null); J.versVentes(S); J.ouvrirVentes(S); J.deleguer(S, -1); J.cloturer(S); S.fin = null; J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); } }
  res[nom] = c / n; console.log(nom.padEnd(20), 'coût', (c / n).toFixed(3), '| servi', Math.round((s / n) * 100) + ' %', '| mois 1-7, 8-19, 20-40 :', ph.map((x, i) => (x / np[i]).toFixed(2)).join(' '), '| battements', Math.round(b / n));
}
// Lots surprise : ils tournent, restent jouables et personne ne s'y ruine
for (const spec of Object.keys(J.LOTS)) { let c = 0, gagne = 0, v = 0, moi = 0, b = 0; for (let g = 0; g < 400; g++) {
  const S = J.creer('x', g * 91 + 5, 'patron'); S.mois = 9; S.cash = 1e10; S.staff = { o: 8, c: 8, a: 8, r: 0, f: 0, x: 0 }; S.spec = spec; S.tension = 'cpu'; J.versPlan(S); J.versAchats(S); const a = S.auc, P = a.P, need = () => Math.max(0, Math.ceil((J.besoin(S, a.id) - S.stock[a.id]) / a.u)); assert(a.spec === spec);
  while (!J.encherefinie(S)) { const n = need(); if (n && J.lireSalle(S, 0.7, n)) J.acheter(S, n); J.battre(S); } if (spec === 'palette') assert(a.moi === 0 || a.moi === a.total, 'tout ou rien'); c += (a.paye / (a.u * (a.ref / a.dec)) + need() * (spec === 'palette' ? 1.25 : 1.5)) / P; gagne += a.moi > 0; v += a.vides; moi += a.moi; b += a.pas; assert(!/null|NaN/.test(JSON.stringify([a.paye, S.cash, S.val]))); }
  console.log(J.LOTS[spec][0].padEnd(20), 'coût', (c / 400).toFixed(3), '| servi', Math.round(gagne / 4) + ' %', '| vides', Math.round((100 * v) / Math.max(1, moi)) + ' %', '| battements', Math.round(b / 400)); }
{ let n = 0; for (let g = 0; g < 20; g++) { const S = J.creer('x', g + 1, 'patron'); let d = -9; for (let m = 1; m <= 60; m++) { S.phase = 'journal'; S.fin = null; S.dil = null; S.affaire = null; S.raid = null; S.cash = 1e9; J.moisSuivant(S); if (S.spec) { n++; assert(S.mois - d >= 5); d = S.mois; } } } console.log('lots surprise par an', (n / 20 / 5).toFixed(1)); }
const fixes = Object.entries(res).filter(([k]) => !/lire/.test(k)).map((x) => x[1]); assert(Math.min(res.lire, res['lire prudent'], res['lire, parieur']) < Math.min(...fixes) - 0.02, 'lire la salle doit battre toutes les recettes'); assert(res['attendre le bas'] > 1.25, 'attendre doit coûter cher');
