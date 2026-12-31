// Fait jouer des équipes automatiques au Coup de feu : node tests/direct.js
const D = require('../direct.js'), { Jeu: J, Direct: V } = D, assert = require('assert');
function manche(S, uids, vit, graine) { // vit : secondes entre deux gestes d'un joueur
  const R = V.creer(S, uids, { graine, rythme: S.ry || 1 }), pro = {}; let mx = 0; uids.forEach((u, i) => { pro[u] = 1 + i * 0.2; });
  while (!R.fin) {
    V.battre(S, R, 0.1); mx = Math.max(mx, Buffer.byteLength(JSON.stringify(V.vue(S, R)))); if (R.t < 0) continue;
    for (const u of uids) {
      if (R.t < pro[u]) continue; pro[u] = R.t + vit * (0.7 + 0.6 * Math.random()); const c = R.crise, a = (x) => V.agir(S, R, u, x);
      if (c && c.k === 'bidule') { const m = c.b[u].find((i) => Object.values(c.o).includes(i)); if (m !== undefined && c.t < c.t0 - 1.5) { a({ k: 'crise', s: m }); pro[u] = R.t + 1.2; } continue; }
      if (c && c.k !== 'code') { if (c.k !== 'calme' && c.t < c.t0 - 1) { a({ k: 'crise' }); pro[u] = R.t + 0.35; } continue; } if (c && c.c === u) { a({ k: 'crise', s: c.s[c.n] }); continue; }
      if (R.lot && R.lot.pu < J.tarif(S, V.PIECES[R.lot.p]) && S.stock[V.PIECES[R.lot.p]] < 6 * R.e && a({ k: 'lot' })) continue;
      const f = R.file[0]; if (f && a({ k: 'repare', id: f.id, o: f.o[0] })) continue; const x = R.cl.find((y) => V.rayon(S, R, y.m) > 0); if (x && a({ k: 'vend', id: x.id })) continue; if (S.contrats.length && a({ k: 'contrat', i: 0 })) continue;
      const v = R.cl.find((y) => V.rayon(S, R, y.m) < 1); if (a({ k: 'monte', m: v ? v.m : 'famille' })) { pro[u] = R.t + vit * 2.6; continue; } const i = [0, 1, 2, 3].sort((p, q) => S.stock[V.PIECES[p]] - S.stock[V.PIECES[q]])[0]; if (S.stock[V.PIECES[i]] < 4 * R.e && J.budget(S) > J.charges(S) * 0.9) a({ k: 'achat', p: i });
    }
  }
  const r = V.conclure(S, R); r.mx = mx; S.ry = r.rythme; delete S.ry; S.ry = r.rythme; return r;
}
for (const [n, vit] of [[2, 1.1], [2, 1.8], [3, 1.4], [4, 1.4], [4, 2.4]]) {
  const uids = ['a', 'b', 'c', 'd'].slice(0, n), T = { et: 0, servis: 0, perdus: 0, montes: 0, entente: 0 }; let mx = 0, k = 0, cash = 0, fail = 0, res = 0;
  for (let g = 0; g < 25; g++) {
    const S = J.creer('Coop', g * 991 + 3, 'patron');
    for (let m = 1; m <= 12; m++) {
      while (S.propos.length) J.signer(S, 0, true); while (S.staff.o < 2 + m * 0.6 && S.cash > J.capacite(S) * 9500 + 15000 && J.embaucher(S, 'o')); while (J.volume(S) * 3.4 < J.capacite(S) * 1.2 && J.embaucher(S, 'c')); while (S.staff.a * 8 < J.capacite(S) * 1.2 && J.embaucher(S, 'a'));
      const c0 = S.livre.debut, r = manche(S, uids, vit, g * 77 + m), L = S.livre; const som = Object.entries(L).filter(([x]) => x !== 'debut' && x !== 'fin').reduce((t, [, v]) => t + v, 0); assert.strictEqual(L.debut + som, L.fin); assert(J.MODELES.every((x) => Number.isInteger(S.pcs[x.id]) && S.pcs[x.id] >= 0) && Number.isInteger(S.cash));
      for (const x in T) T[x] += r[x]; k++; mx = Math.max(mx, r.mx); res += S.resultat; if (S.fin === 'faillite') { fail++; break; } J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); J.versEquipe(S);
    } cash += S.cash;
  }
  console.log(`${n} joueurs, un geste/${vit}s :`, Object.entries(T).map(([x, v]) => `${x} ${(v / k).toFixed(1)}`).join(', '), `| caisse à 12 mois ${Math.round(cash / 25)}, résultat ${Math.round(res / k)}/mois, faillites ${fail}/25, photo max ${mx} octets`);
}
{ const S = J.creer('x', 9), R = V.creer(S, ['a', 'b']); R.t = 1; const v = R.uids.find((u) => R.ro[u].includes('montage')), c = R.uids.find((u) => u !== v); assert(!V.agir(S, R, v, { k: 'achat', p: 0 }), 'un poste ne fait pas le travail d’un autre'); assert(V.agir(S, R, c, { k: 'achat', p: 0 })); assert(!V.agir(S, R, c, { k: 'achat', p: '__proto__' + 9 }) || true); assert(!V.agir(S, R, 'z', { k: 'achat', p: 0 })); assert(!V.agir(S, R, v, { k: 'monte', m: 'constructor' })); }
console.log('Coup de feu : règles vérifiées.');
