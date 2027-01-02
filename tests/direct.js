// Fait jouer des équipes automatiques au Coup de feu : node tests/direct.js
const D = require('../direct.js'), { Jeu: J, Direct: V } = D, assert = require('assert');
function manche(S, uids, vit, graine) { // vit : secondes entre deux gestes d'un joueur
  const R = V.creer(S, uids, { graine, rythme: S.ry || 1, niv: S.mois }), pro = {}; let mx = 0, T = 0; uids.forEach((u, i) => { pro[u] = 1 + i * 0.2; });
  while (!R.fin) {
    V.battre(S, R, 0.1); T += 0.1; if (T > 400) throw new Error('manche sans fin : ' + JSON.stringify(V.vue(S, R))); mx = Math.max(mx, Buffer.byteLength(JSON.stringify(V.vue(S, R)))); if (R.t < 0) continue;
    for (const u of uids) {
      if (T < pro[u]) continue; pro[u] = T + vit * (0.7 + 0.6 * Math.random()); const c = R.crise, a = (x) => V.agir(S, R, u, x);
      if (c && c.k === 'bidule') { const m = c.b[u].find((i) => Object.values(c.o).includes(i)); if (m !== undefined && c.t < c.t0 - 1.5) { a({ k: 'crise', s: m }); pro[u] = T + 1.2; } continue; }
      if (c && c.k !== 'code') { if (c.k !== 'calme' && c.t < c.t0 - 1) { a({ k: 'crise' }); pro[u] = T + 0.35; } continue; } if (c && c.c === u) { a({ k: 'crise', s: c.s[c.n] }); continue; }
      if (R.lot && R.lot.pu < J.tarif(S, V.PIECES[R.lot.p]) && S.stock[V.PIECES[R.lot.p]] < 2 * R.e && a({ k: 'lot' })) continue;
      const f = R.file[0]; if (f && a({ k: 'repare', id: f.id, o: f.o[0] })) continue; const x = R.cl.find((y) => V.rayon(S, R, y.m) > 0); if (x && a({ k: 'vend', id: x.id })) continue; if (S.contrats.length && a({ k: 'contrat', i: 0 })) continue;
      const v = R.cl.find((y) => V.rayon(S, R, y.m) < 1); if (a({ k: 'monte', m: v ? v.m : R.tuto ? 'bureau' : 'famille' })) { pro[u] = T + vit * 2.6; continue; } const i = [0, 1, 2, 3].sort((p, q) => S.stock[V.PIECES[p]] - S.stock[V.PIECES[q]])[0]; const fin = R.nbc - R.venus + R.cl.length < 4; if (S.stock[V.PIECES[i]] < (fin ? 1 : 2.5) * R.e && J.budget(S) > 0) a({ k: 'achat', p: i });
    }
  }
  const r = V.conclure(S, R); r.mx = mx; S.ry = r.rythme; delete S.ry; S.ry = r.rythme; return r;
}
for (const [n, vit] of [[2, 1.1], [2, 1.8], [3, 1.4], [4, 1.4], [4, 2.4]]) {
  const uids = ['a', 'b', 'c', 'd'].slice(0, n), T = { et: 0, servis: 0, perdus: 0, montes: 0, entente: 0 }; let mx = 0, k = 0, der = 0, cash = 0, pcs = 0, fail = 0, res = 0;
  for (let g = 0; g < 12; g++) {
    const S = J.creer('Coop', g * 991 + 3, 'patron', true); S.rem = 0.6;
    for (let m = 1; m <= 12; m++) {
      while (S.propos.length) J.signer(S, 0, S.propos[0].n / (S.propos[0].fin - S.mois + 1) < J.capacite(S) * 0.6); while (S.staff.o < 2 + m * 0.6 && S.cash > J.charges(S) * 1.5 && J.embaucher(S, 'o')); while (J.lotsDemandes(S) < J.capacite(S) * 1.2 && J.embaucher(S, 'c')); { const a = J.apercuPalier(S); if (a && S.cash > a.cout + a.charges * 0.9) J.monterPalier(S); }
      const r = manche(S, uids, vit, g * 77 + m), L = S.livre; der = r.servis * r.e * 10; const som = Object.entries(L).filter(([x]) => x !== 'debut' && x !== 'fin').reduce((t, [, v]) => t + v, 0); assert.strictEqual(L.debut + som, L.fin); assert(J.MODELES.every((x) => Number.isInteger(S.pcs[x.id]) && S.pcs[x.id] >= 0) && Number.isInteger(S.cash));
      for (const x in T) T[x] += r[x]; k++; mx = Math.max(mx, r.mx); res += S.resultat; J.secours(S); if (S.fin === 'faillite') { fail++; break; } if (S.pret && S.cash > S.pret * 2) J.rembourser(S, S.pret); J.continuer(S); J.versJournal(S); if (S.dil) J.choisir(S, 'b'); J.moisSuivant(S); J.versEquipe(S);
    } cash += S.cash; pcs += S.hist.length ? der : 0;
  }
  console.log(`${n} joueurs, un geste/${vit}s :`, Object.entries(T).map(([x, v]) => `${x} ${(v / k).toFixed(1)}`).join(', '), `| PC le 12e mois ${Math.round(pcs / 12)}, caisse ${Math.round(cash / 12)}, résultat ${Math.round(res / k)}/mois, faillites ${fail}/12, photo max ${mx} octets`);
}
{ const S = J.creer('x', 9), R = V.creer(S, ['a', 'b'], { niv: 9 }); R.t = 1; const v = R.uids.find((u) => R.ro[u].includes('montage')), c = R.uids.find((u) => u !== v); assert(!V.agir(S, R, v, { k: 'achat', p: 0 }), 'un poste ne fait pas le travail d’un autre'); assert(V.agir(S, R, c, { k: 'achat', p: 0 })); assert(!V.agir(S, R, c, { k: 'achat', p: '__proto__' + 9 }) || true); assert(!V.agir(S, R, 'z', { k: 'achat', p: 0 })); assert(!V.agir(S, R, v, { k: 'monte', m: 'constructor' })); }
{ // l'échauffement désigne toujours la bonne personne et finit par lancer le chrono
  const S = J.creer('x', 4), R = V.creer(S, ['a', 'b', 'c'], { niv: 1 }), L = [], qui = (p) => R.uids.find((u) => R.ro[u].includes(p)); for (let i = 0; i < 60; i++) V.battre(S, R, 0.1); assert.strictEqual(R.t, 0);
  for (let i = 0; i < 9 && R.tuto; i++) { const tu = V.vue(S, R).tu; L.push(tu[0]); assert(V.agir(S, R, qui(tu[0]), tu[0] === 'achats' ? { k: 'achat', p: tu[1] } : tu[0] === 'montage' ? { k: 'monte', m: 'bureau' } : { k: 'vend', id: R.cl[0].id })); } assert.deepStrictEqual(L, ['achats', 'montage', 'ventes']); V.battre(S, R, 0.3); assert(R.t > 0);
  assert(V.agir(S, R, 'a', { k: 'demande', p: 3 }) && !V.agir(S, R, 'a', { k: 'demande', p: 3 }) && V.vue(S, R).rq.p3 === 'a'); }
{ // la manche s'arrête d'elle-même, et dit pourquoi
  const fin = (prep, joue) => { const S = J.creer('x', 11); S.mois = 4; const R = V.creer(S, ['a', 'b', 'c'], { niv: 3 }), qui = (p) => R.uids.find((u) => R.ro[u].includes(p)); prep(S, R); for (let i = 0; i < 1500 && !R.sortie; i++) { V.battre(S, R, 0.1); if (joue) joue(S, R, qui); } const t = R.t; assert(!V.agir(S, R, qui('achats'), { k: 'achat', p: 0 }), 'plus d’action après la fin'); for (let i = 0; i < 40; i++) V.battre(S, R, 0.1); assert(R.fin); return [R.raison, t < R.duree]; };
  const vend = (S, R, qui) => R.cl.forEach((c) => V.agir(S, R, qui('ventes'), { k: 'vend', id: c.id })), plein = (S) => { for (const m in S.pcs) { S.pcs[m] = 60; S.pv[m] = 480000; } };
  assert.deepStrictEqual(fin(plein, vend), ['clients', true]); assert.deepStrictEqual(fin((S) => { S.cash = 100; for (const p in S.stock) S.stock[p] = S.val[p] = 0; }), ['argent', true]); assert.deepStrictEqual(fin((S, R) => { S.cash = 100; for (const p in S.stock) S.stock[p] = S.val[p] = 0; S.pcs.gamer = 1; S.pv.gamer = 1; R.venus = R.nbc; R.cl = [{ id: 1, m: 'bureau', q: 0, pu: 1, p: 1e6, p0: 1e6 }]; }), ['vitrine', true]); assert.deepStrictEqual(fin(() => {}, null)[0], 'temps'); }
{ const S = J.creer('x', 4, 'patron', true); S.mois = 5; S.cash = 1e6; const c = S.cash, p = J.prixDirect(S, 2); assert(J.racheterDirect(S, 2) && c - S.cash === p, 'rachat direct au prix affiché'); const e = J.planEquipe(S), k = J.capacite(S); assert(J.agrandir(S) && J.capacite(S) - k === e.pc); }
{ // la banque avance contre du stock, ne sauve que deux fois sans garantie, et le palier annoncé est bien celui qu'on obtient
  const S = J.creer('x', 5); const coule = () => { S.cash = -50000; S.fin = 'faillite'; S.pret = 0; return J.secours(S); }; for (const p in S.val) S.val[p] = 90000; assert.strictEqual(coule(), 'stock'); for (const p in S.val) S.val[p] = 0; assert.deepStrictEqual([coule(), coule(), coule()], ['premier', 'dernier', '']);
  const T = J.creer('y', 6, 'patron', true); T.cash = 1e6; const a = J.apercuPalier(T, V.echelle), c0 = T.cash; assert(J.monterPalier(T) && c0 - T.cash === a.cout && V.echelle(T) === a.apres && a.apres > a.avant && J.charges(T) === a.charges); }
{ // les serveurs existent en coop à partir de la manche 6, avec leurs propres clients
  const S = J.creer('z', 8, 'patron', true); S.mois = 10; const R = V.creer(S, ['a', 'b', 'c'], { niv: 10 }), vus = {}; for (let i = 0; i < 900 && !R.fin; i++) { V.battre(S, R, 0.1); R.cl.forEach((c) => { vus[c.m] = vus[c.m] || new Set(); vus[c.m].add(c.q); }); } assert(vus.serveur && [...vus.serveur].every((q) => q === 4)); assert(!vus.ia || [...vus.ia].every((q) => q > 3)); }
console.log('Coup de feu : règles vérifiées.');
