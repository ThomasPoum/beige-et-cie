// Compare des façons d'acheter, à argent illimité : coût par pièce (grossiste compris) en multiple du cours. node tests/encheres.js [niveau] [json]
const { Jeu: J } = require('../engine.js'), assert = require('assert'), json = process.argv[3], G = 24;
const fixe = (x) => (S, a) => a.k <= x, STR = {
  'tôt (1,20)': fixe(1.2), 'au cours': fixe(1), 'sous le cours (0,90)': fixe(0.9), 'plus bas (0,85)': fixe(0.85), 'bord de zone (0,80)': fixe(0.8), 'pari (0,75)': fixe(0.75), 'attendre le bas': fixe(0.71),
  'par tiers dès 1,05': (S, a, n, P) => a.k <= 1.05 && a.pas % 3 === 0 && Math.ceil(P / 3), 'toute main levée': (S, a) => a.riv.some((v) => v.main) || a.k <= 0.89, 'lire la salle': (S, a, n) => a.k <= 0.865 || (a.k < 1.14 && a.reste - J.risqueSalle(S) < n + 1),
};
const res = {}, sta = {}; for (const [nom, f] of Object.entries(STR)) {
  let c = 0, s = 0, n = 0, b = 0, parti = 0, pen = 0, np = 0; const px = [];
  for (let g = 0; g < G; g++) { const S = J.creer('x', g * 313 + 7, process.argv[2] || 'patron'); for (let m = 1; m <= 30; m++) {
    S.cash = 1e12; S.fin = null; S.raid = null; S.affaire = null; S.staff = { o: 3 + (m >> 1), c: 4 + m, a: 4 + m, r: 0, f: 0, x: 0 }; J.versPlan(S); J.versAchats(S);
    while (S.phase === 'achats') { const a = S.auc, P = Math.ceil((J.besoin(S, a.id) - S.stock[a.id]) / a.u); let need = P; if (P < 1) { J.fermerEnchere(S); continue; } while (!J.encherefinie(S)) { if (need > 0) { const q = f(S, a, need, P); if (q) { const v0 = a.vides, x = J.acheter(S, q === true ? need : Math.min(q, need)); need = Math.max(0, need - x + a.vides - v0); } } J.battre(S); }
      if (a.spec !== 'palette') { const x = (a.paye / ((a.u * a.ref) / a.dec) + need * 1.5) / P; c += x; px.push(x); s += 1 - need / P; b += a.pas; n++; if (a.fin) parti++; if (S.news.lot && S.news.lot[a.id] < 1) { pen += x; np++; } } J.fermerEnchere(S); }
    J.produire(S, J.planAuto(S), 'norm'); J.finTapis(S, null); J.versVentes(S); J.ouvrirVentes(S); J.deleguer(S, -1); J.cloturer(S); S.fin = null; J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); } }
  res[nom] = c / n; px.sort((x, y) => x - y); sta[nom] = { cout: c / n, servi: s / n, bas: px[Math.floor(px.length * 0.1)], haut: px[Math.floor(px.length * 0.9)] }; console.log(nom.padEnd(20), 'coût', (c / n).toFixed(3), '| servi', Math.round((s / n) * 100) + ' %', '| bon jour', sta[nom].bas.toFixed(2), 'mauvais', sta[nom].haut.toFixed(2), '| pénurie', (pen / np).toFixed(2), `(${Math.round((np / n) * 100)} %)`, '| vendeur parti', Math.round((parti / n) * 100) + ' %', '| battements', Math.round(b / n));
}
if (json) require('fs').writeFileSync(json, JSON.stringify(sta));
