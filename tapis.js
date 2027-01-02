// Le tapis : contrôler des cartons. Le contenu doit correspondre à l'étiquette, avec une consigne différente chaque mois.
{
  const X = window.App, { E, A, J, D, $, nb, pl, PCs } = X; let T = null;
  const TYPES = ['cpu', 'mb', 'gpu', 'ecr'], de = (n) => Math.floor(Math.random() * n), recette = (m) => (T && T.c.m === m.id ? T.c.p : m.p);
  function carton() {
    const L = J.MODELES.filter((m) => X.S.produit.plan[m.id]), m = L[de(L.length)], p = { ...recette(m) }, def = J.CADENCES[0].def; T.n++;
    const mettre = (s) => { const L2 = TYPES.filter((k) => p[k] < 3 && (s === undefined || k !== s)); p[L2[de(L2.length)]]++; }, oter = () => { const L2 = TYPES.filter((k) => p[k] > 0), k = L2[de(L2.length)]; p[k]--; return k; };
    if (T.n > 1 && Math.random() < def) { const x = Math.random(); if (x < 0.5) oter(); else if (x < 0.85) mettre(); else mettre(oter()); }
    const cont = TYPES.flatMap((k) => Array(p[k]).fill(k)).sort(() => Math.random() - 0.5).map((k) => ({ k, r: de(30) - 15 }));
    T.k = { m, cont, or: Math.random() < (T.c.id === 'or' ? 0.45 : 0.14), t: performance.now() }; if (T.c.id === 'stagiaire') T.bacs.sort(() => Math.random() - 0.5);
  }
  const juste = () => TYPES.every((k) => T.k.cont.filter((x) => x.k === k).length === recette(T.k.m)[k]);
  const fiche = (m) => `<div class="fiche ${T.k.m.id === m.id ? 'on' : ''} ${T.c.m === m.id ? 'neuf' : ''}"><b>${m.nom}</b><span>${TYPES.flatMap((k) => Array(recette(m)[k]).fill(D.PIECES[k])).join('')}</span></div>`;
  function dessiner(entree) {
    const m = $('atelier'); if (!m || !T) return; const k = T.k;
    m.innerHTML = `<div class="chrono"><b id="chrono"></b></div><div class="commande"><span>${T.c.t}</span><span><b class="vert">${T.bons}</b> bons, <b class="rouge">${T.rates}</b> ratés</span></div>
      <div class="fiches">${J.dispo(X.S).filter((x) => X.S.produit.plan[x.id]).map(fiche).join('')}</div>
      <div class="carton ${k.or ? 'or' : ''} ${entree ? 'entre' : ''}" id="carton"><div class="etiq">${X.nomM(k.m.id)}${k.or ? '<b>Express</b>' : ''}</div><div class="contenu">${k.cont.map((c, i) => `<button data-a="oter" data-v="${i}" style="rotate:${c.r}deg" aria-label="Retirer : ${J.part(c.k).un}">${D.PIECES[c.k]}</button>`).join('')}</div></div><div id="verdict" class="${T.v || ''}">${T.v === 'ok' ? 'Parfait' : T.v ? T.vt : ''}</div>`;
    $('bacs').innerHTML = `<small>Touchez un bac pour ajouter une pièce, ou une pièce du carton pour l’enlever.</small><div class="bacs quatre">${T.bacs.map((b) => `<button data-a="bac" data-v="${b}">${D.PIECES[b]}<span>${J.part(b).un}</span></button>`).join('')}</div><div class="duo"><button class="btn b2 ${k.or ? 'brille' : ''}" data-a="expedier" data-v="1">Express</button><button class="btn" data-a="expedier" data-v="">Expédier</button></div>`;
  }
  function tic() { if (!T) return; const r = T.fin - performance.now(), c = $('chrono'); if (r <= 0) { finir(); return; } if (c) { c.style.width = `${(r / T.duree) * 100}%`; c.classList.toggle('vite', r < 6000); } const b = $('carton'); if (b && T.c.id === 'panne') b.classList.toggle('noir', performance.now() - T.k.t > 1300); T.raf = requestAnimationFrame(tic); }
  function finir() { const r = { bons: T.bons, rates: T.rates, or: T.or }; cancelAnimationFrame(T.raf); T = null; J.finTapis(X.S, r); X.son(r.bons > r.rates ? 'gagne' : 'non', 30); X.rendre(); }
  A.tapis = () => { const c = J.consigne(X.S), duree = c.id === 'greve' ? 20000 : 30000; T = { c, duree, bons: 0, rates: 0, or: 0, n: 0, bacs: [...TYPES], fin: performance.now() + duree }; carton(); X.rendre(); $('main').scrollTop = 0; T.raf = requestAnimationFrame(tic); };
  A.bac = (v) => { if (!T || T.pause || T.k.cont.length >= 10) return; T.k.cont.push({ k: v, r: de(30) - 15 }); X.son('pose', 8); dessiner(); };
  A.oter = (v) => { if (!T || T.pause) return; T.k.cont.splice(+v, 1); X.son('clic', 8); dessiner(); };
  A.expedier = (v) => {
    if (!T || T.pause) return; const ok = juste(), ex = !!v, or = T.k.or; T.pause = true;
    if (ok && (!ex || or)) { T.bons++; T.v = 'ok'; if (ex && or) { T.or++; T.vt = ''; } X.son('oui', 12); } else { T.rates++; T.v = 'ko'; T.vt = ok ? 'Ce n’était pas un express' : 'Contenu faux'; X.son('perdu', 40); }
    const c = $('carton'), z = $('verdict'); z.className = T.v; z.textContent = T.v === 'ok' ? (ex ? 'Express !' : 'Parfait') : T.vt; if (c) c.classList.add(ex ? 'part2' : 'part'); setTimeout(() => { if (!T) return; T.pause = false; T.v = ''; carton(); dessiner(true); }, ok ? 260 : 620);
  };
  X.apres.push((ph) => { if (T && ph === 'production') dessiner(true); });
  X.tapis = { actif: () => !!T, stop() { if (T) { cancelAnimationFrame(T.raf); T = null; } }, vue: () => ['<section class="scene atelier" id="atelier"></section><div class="pan" id="bacs"></div>', ''],
    carte(P) { const c = J.consigne(X.S), m = P.main; return m === null ? `<div class="carte pile consigne"><small>La consigne du mois</small><h2>${c.t}</h2><p>${c.x}</p><div class="puces"><span>PC offerts</span><span>Meilleurs prix</span><span>Clients express</span></div><small>${c.id === 'greve' ? 20 : 30} secondes pour vérifier un maximum de cartons. Au-delà de 6 justes, chacun rapporte des PC en plus.</small></div>` : m.passe ? '<p>Le contremaître a fait le travail : le travail est correct.</p>' : `<div class="kpi trois"><div class="carte"><small>PC en plus</small><span class="n bien">+${nb(m.plus * 10)}</span></div><div class="carte"><small>Prix de vente</small><span class="n ${m.dq >= 0 ? 'bien' : 'mal'}">${m.dq >= 0 ? '+' : '−'}${Math.abs(m.dq)} %</span></div><div class="carte"><small>Clients express</small><span class="n bien">+${m.or}</span></div></div><p>${pl(m.bons, 'carton')} justes${m.rates ? `, ${m.rates} avec un défaut` : ', aucun défaut'}. Le prix est comparé au travail du contremaître.</p>`; } };
}
