// Interface de Beige & Cie. L'état du jeu vit dans S (voir engine.js) ; tout est redessiné par rendre().
// Le moteur compte en lots de 10 : ici, on affiche des PC et des pièces (x10) et des prix à l'unité (/10).
{
  const J = window.Jeu, D = window.Dessins, $ = (i) => document.getElementById(i);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nb = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0').replace('-', '−'), eu = (n) => nb(n) + '\u00a0€', sg = (n) => (Math.round(n) > 0 ? '+' : '') + eu(n);
  const typo = (t) => esc(t).replace(/(\d)[\s\u202f](?=\d{3}|€|%|PC)/g, '$1\u00a0');
  const pl = (n, m) => `${nb(n)}\u00a0${m}${n > 1 ? 's' : ''}`, pc = (n) => Math.round(n) + '\u00a0%', PCs = (n) => nb(n * 10) + '\u00a0PC';
  const ANNEE = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const mois = (m) => ANNEE[(m - 1) % 12], de = (m) => (/^[ao]/.test(mois(m)) ? 'd’' : 'de ') + mois(m), CLE = 'beige-et-cie', COUL = ['var(--moi)', 'var(--r0)', 'var(--r1)', 'var(--r2)', 'var(--r3)'];
  const VIP = { nom: 'Mme de Valcourt', type: 'Cliente VIP, à prendre ou à laisser' };
  D.GENS.vip = D.perso({ p: '#f7d7bd', ch: '#f3efe6', t: 'chignon', ht: '#1b2233', v: 'col' });
  const NOMS = { coin: '#f3a6bd', hyper: '#7fb6e8', ecole: '#8fd0b4', vip: '#ffc531' };
  const IC = { bourse: '<path d="M4 19V5M4 19H20M7 15L11 10L14 13L20 6M15 6H20V11"/>', banque: '<path d="M3 9L12 3L21 9M5 10V18M10 10V18M14 10V18M19 10V18M3 21H21"/>', contrats: '<path d="M6 3H15L19 7V21H6ZM9 11H16M9 15H16"/>', conseil: '<path d="M4 5H20V16H12L7 20V16H4Z"/>', menu: '<path d="M4 7H20M4 12H20M4 17H20"/>' };
  const icone = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const ETAPES = ['Équipe', 'Achats', 'Usine', 'Ventes', 'Bilan', 'Presse'];
  const TROPHEES = [
    ['prem', 'Premier carton', 'Vendre un premier PC', (S) => S.stats.pc > 0], ['mille', 'Mille machines', 'Vendre 1 000 PC dans une partie', (S) => S.stats.pc >= 1000],
    ['cadre', 'Tapis vert', 'Réussir 10 négociations', (S) => S.stats.nego >= 10], ['defis', 'Toujours partant', 'Remporter 5 défis', (S) => (S.stats.defis || 0) >= 5],
    ['main', 'Tournevis d’or', 'Monter 10 PC en un passage à l’atelier', (S) => !!S.produit && S.produit.main >= 10], ['parole', 'Homme ou femme de parole', 'Honorer 5 contrats', (S) => (S.stats.contrats || 0) >= 5],
    ['loup', 'Loup de la Bourse', 'Gagner 20 000 € en revendant des actions', (S) => S.stats.bourse >= 20000], ['opa', 'Gros poisson', 'Racheter un concurrent', (S) => J.filiales(S) > 0],
    ['tout', 'Atelier modèle', 'Acheter toutes les améliorations', (S) => J.AMELIS.every((a) => S.ameli[a.id])], ['demi', 'Demi-million', 'Avoir 500 000 € en caisse', (S) => S.cash >= 500000],
    ['roi', 'Empire beige', 'Racheter tous les concurrents', (S) => S.gagne], ['requin', 'Dents longues', 'Bâtir l’empire en mode Requin', (S) => S.gagne && S.niveau === 'requin'],
  ];

  let S = null, G = { prefs: { son: true, calme: false, q: 1, niv: 'patron', nom: '' }, tro: {}, rec: 0, jours: {} };
  let marche = false, minuteur = 0, feuille = null, titre = null, nTitre = 50, cad = 'norm', plan = null, main = null, dernier = '', confirmer = false, sur = null;
  const lire = (x) => { G = { ...G, ...x.G, prefs: { ...G.prefs, ...x.G.prefs } }; S = J.migrer(x.S || null); };
  try { const x = JSON.parse(localStorage.getItem(CLE)); if (x) lire(x); } catch (e) { S = null; /* stockage indisponible ou illisible : on repart à zéro */ }
  let accueil = true;
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify({ G, S })); } catch (e) { /* idem */ } };
  const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  // --- Son, vibration, messages
  let ac = null;
  const NOTES = { achat: [[660, 0], [990, 0.06]], rival: [[210, 0]], oui: [[523, 0], [659, 0.07], [784, 0.14]], non: [[240, 0], [180, 0.08]], clic: [[440, 0]], pose: [[520, 0]], gagne: [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]], perdu: [[300, 0], [230, 0.16], [160, 0.32]], page: [[330, 0], [392, 0.08]] };
  function son(k, vib) {
    if (vib && navigator.vibrate) try { navigator.vibrate(vib); } catch (e) { /* refusé */ }
    if (!G.prefs.son) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      NOTES[k].forEach(([f, d]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(k === 'rival' ? 0.03 : 0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.14); });
    } catch (e) { /* pas de son */ }
  }
  let tt = 0; const toast = (m) => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900); };
  function trophees() { if (S) TROPHEES.forEach(([id, nom, , f]) => { if (!G.tro[id] && f(S)) { G.tro[id] = 1; toast(`Trophée : ${nom}`); son('gagne'); } }); }

  // --- Barre du haut
  function haut() {
    if (accueil || !S) return '';
    const P = S.parts || [0], i = J.PHASES.indexOf(S.phase), N = S.contrats.length + S.propos.length, ordre = [0, ...S.rivaux.map((_, k) => k + 1).sort((a, b) => !!S.rivaux[b - 1].filiale - !!S.rivaux[a - 1].filiale)];
    return `<div class="caisse"><div><small>${esc(S.nom)}, ${mois(S.mois)} ${1996 + Math.ceil(S.mois / 12)}</small><span class="n" id="cash">${eu(S.cash)}</span></div><button class="ico" data-a="menu" aria-label="Menu">${icone('menu')}</button></div>
      <div class="marche" role="img" aria-label="Votre groupe tient ${pc(J.partGroupe(S))} du marché et a racheté ${J.filiales(S)} concurrents">${S.parts ? ordre.map((k) => `<i style="width:${P[k] || 0}%;background:${COUL[k]}" class="${k && S.rivaux[k - 1].filiale ? 'fil' : ''}"></i>`).join('') : ''}</div>
      <div class="leg"><span>Votre groupe : ${pc(J.partGroupe(S))} du marché</span><span>Rachats : ${J.filiales(S)}/4</span></div>
      <nav class="nav">${[['bourse', 'Bourse'], ['banque', 'Banque'], ['contrats', 'Contrats'], ['conseil', 'Conseil']].map(([k, n]) => `<button data-a="${k}">${icone(k)}<span>${n}</span>${k === 'contrats' && N ? `<b>${N}</b>` : ''}</button>`).join('')}</nav>
      <div class="etapes" role="img" aria-label="Étape ${i + 1} sur 6 : ${ETAPES[i]}">${ETAPES.map((n, k) => `<span class="${k < i ? 'ok' : k === i ? 'on' : ''}">${k === i ? n : ''}</span>`).join('')}</div>`;
  }
  const defi = () => { const d = S.defi, ok = d.fait >= d.but, u = d.id === 'affaire' || d.id === 'marge' || d.id === 'volume' ? 10 : 1; return `<div class="carte lig"><div class="g"><small>Défi du mois, prime ${eu(d.prime)}</small><h3>${typo(d.t)}</h3></div><b class="${ok ? 'bien' : ''}" style="font-size:19px">${ok ? 'Réussi' : d.id === 'vide' ? '' : `${d.fait * u}/${d.but * u}`}</b></div>`; };
  const delai = (c) => { const n = c.fin - S.mois; return n <= 0 ? 'avant la fin du mois' : `avant fin ${mois(c.fin)}, soit ${n + 1} mois`; };
  function carteContrat(c, i, etat) { // etat : 'neuf' (à signer), 'cours' (suivi), 'livrer' (aux ventes)
    const M = J.modele(c.m), k = J.livrable(S, c), bas = c.q && S.q < c.q && J.totalPC(S);
    return `<div class="carte contrat"><div class="lig job"><div class="por" style="background:${NOMS[c.qui]}">${D.GENS[c.qui]}</div><div class="g"><small>${etat === 'neuf' ? 'Contrat proposé' : 'Contrat signé'}</small><h3>${c.nom}</h3></div><div class="mini">${D.PCS[c.m]}</div></div>
      ${etat === 'neuf' ? `<p>${typo(c.x)}</p>` : `<div class="barre"><i style="width:${(c.fait / c.n) * 100}%;background:var(--bien)"></i></div>`}
      <p><b>${etat === 'neuf' ? PCs(c.n) : `${nb(c.fait * 10)} sur ${PCs(c.n)}`} ${M.nom}</b> à ${eu(c.pu / 10)} l’unité, ${delai(c)}.</p>
      <div class="puces"><span class="bien">Prime ${eu(c.prime)}</span><span class="mal">Pénalité ${eu(c.pen)}</span>${c.q ? `<span>Qualité ${nb(c.q * 100)} exigée</span>` : ''}${c.image ? '<span>Bonne publicité</span>' : ''}</div>
      ${etat === 'neuf' ? `<div class="duo"><button class="btn b2" data-a="signer" data-v="${i}" data-n="" ${J.ouverte(S) && !S.offres ? '' : 'disabled'}>Refuser</button><button class="btn" data-a="signer" data-v="${i}" data-n="1" ${J.ouverte(S) && !S.offres ? '' : 'disabled'}>Signer</button></div>` : etat === 'livrer' ? `<button class="btn ${k ? '' : 'b2'}" data-a="livrer" data-v="${i}" ${k ? '' : 'disabled'}>${k ? `Livrer ${PCs(k)} pour ${eu(k * c.pu)}` : bas ? `Qualité insuffisante : ${nb(S.q * 100)}` : `Aucun PC ${M.nom} en stock`}</button>` : ''}</div>`;
  }

  // --- Écrans : chacun renvoie [contenu, pied]
  const E = {
    accueil() {
      const p = G.prefs, enCours = S && S.fin !== 'faillite';
      return [`<section class="scene affiche"><h1 class="logo">Beige &amp; Cie</h1><p>1997. Un garage, trois tournevis, et quatre géants du PC à racheter.</p>
        ${D.svg('0 0 210 118', `<ellipse cx="104" cy="110" rx="98" ry="7" fill="#0003"/>${D.ecran(8, 2, 1.36, '<rect x="9" y="8" width="60" height="39" rx="6" fill="#12302f"/><path d="M16 40V31H24V40M28 40V25H36V40M40 40V19H48V40M52 40V12H60V40" fill="none" stroke="#7dffb0" stroke-width="3"/>')}${D.tour(134, 6, 1.36)}<path d="M2 101H122L128 111H-2Z" fill="#e4d7b2"/><path d="M8 104H116M6 108H118" stroke="#a99c74" stroke-width="2" stroke-dasharray="6 2"/>`, 'pc')}</section>
        <div class="pan">${G.rec ? `<div class="puces"><span>Record : ${nb(G.rec)} points</span><span>Trophées : ${TROPHEES.filter((t) => G.tro[t[0]]).length}/${TROPHEES.length}</span></div>` : ''}
        ${enCours ? `<button class="btn" data-a="reprendre">Reprendre ${esc(S.nom)}, ${mois(S.mois)}</button>` : ''}
        <label for="nom">Nom de votre société<input id="nom" type="text" maxlength="18" autocomplete="off" placeholder="Garage Micro" value="${esc(p.nom)}"></label>
        <div class="seg" role="group" aria-label="Difficulté">${J.NIVEAUX.map((n) => `<button data-a="niveau" data-v="${n.id}" aria-pressed="${p.niv === n.id}">${n.nom}</button>`).join('')}</div><small>${J.NIVEAUX.find((n) => n.id === p.niv).txt}. La partie est sauvegardée à chaque étape.</small>
        <button class="btn ${enCours ? 'b2' : ''}" data-a="nouveau">${confirmer ? 'Effacer la partie en cours ?' : 'Nouvelle partie'}</button>
        <div class="duo"><button class="btn b2" data-a="jour">Défi du jour</button><button class="btn b2" data-a="aide">Comment jouer</button></div></div>`, ''];
    },
    embauche() {
      const tous = J.JOBS.flatMap((j) => Array.from({ length: S.staff[j.id] }, (_, i) => D.equipe(j.id, i))), cap = J.capacite(S), d = J.demande(S);
      const vis = tous.length > 9 ? tous.filter((_, i) => i % Math.ceil(tous.length / 9) === 0) : tous;
      const manque = J.PARTS.reduce((t, p) => t + Math.max(0, J.besoin(S, p.id) - S.stock[p.id]) * J.tarif(S, p.id), 0), solde = Math.max(0, S.cash - manque), tot = Math.max(S.cash, manque, 1), mx = Math.max(...J.dispo(S).map((m) => d[m.id]));
      return [`<section class="scene bureau"><div class="fen" style="left:7%"></div><div class="fen" style="left:40%"></div><div class="fen" style="right:7%"></div><div class="foule">${vis.map((s) => `<span>${s}</span>`).join('')}</div></section>
        <div class="pan">${S.propos.map((c, i) => carteContrat(c, i, 'neuf')).join('')}<h2>Qui travaille ce mois-ci ?</h2>
        <div class="pile">${J.JOBS.map((j) => { const n = S.staff[j.id], par = (j.id === 'o' ? J.parOuvrier(S) : j.par) * (j.id === 'c' ? 1 : 10), neuf = S.recrues && S.recrues[j.id] > 0;
          return `<div class="carte lig job"><div class="por">${D.equipe(j.id, 0)}</div><div class="g"><h3>${j.nom}</h3><small>${j.effet[0]} ${par} ${j.id === 'c' ? 'offres' : 'PC'}<br>${eu(j.salaire)} par mois</small></div><div class="pas"><button data-a="moins" data-v="${j.id}" id="m-${j.id}" aria-label="Retirer un ${j.un}${neuf ? '' : `, indemnité ${eu(j.salaire)}`}" ${n <= 1 ? 'disabled' : ''}>−</button><b>${n}</b><button class="plus" data-a="plus" data-v="${j.id}" id="p-${j.id}" aria-label="Embaucher un ${j.un}" ${S.cash < J.EMBAUCHE || n >= J.MAXSTAFF ? 'disabled' : ''}>+</button></div></div>`; }).join('')}</div>
        <small>Embauche : ${eu(J.EMBAUCHE)}. Départ : un mois de salaire, gratuit pour une recrue du mois. Restez appuyé pour aller plus vite.</small>
        <h2>Ce que vont demander les clients</h2><div class="parts">${J.dispo(S).map((m) => `<div class="pm mod"><span class="mini">${D.PCS[m.id]}</span><div style="background:none"><b>${m.nom}</b><em><i style="width:${(d[m.id] / mx) * 100}%"></i></em></div><span class="n">${PCs(d[m.id])}</span></div>`).join('')}</div>${S.mois < 3 ? '<small>Le PC Gamer arrive en mars.</small>' : ''}
        <div class="fdr"><h3>L’usine peut assembler ${PCs(cap)}</h3><div class="barre"><i style="width:${(Math.min(manque, S.cash) / tot) * 100}%;background:${manque > S.cash ? 'var(--mal)' : 'var(--moi)'}"></i><i style="width:${(solde / tot) * 100}%;background:var(--bien)"></i></div>
        <div class="legende"><span style="--c:${manque > S.cash ? 'var(--mal)' : 'var(--moi)'}">Pièces à acheter, environ ${eu(manque)}</span><span style="--c:var(--bien)">Reste ${eu(solde)}</span></div><small>${manque > S.cash ? 'Vous n’avez pas assez pour remplir l’usine. Réduisez l’équipe ou empruntez.' : `Les ${eu(J.charges(S))} de salaires et de loyer tombent après les ventes.`}</small></div>
        ${defi()}
        <h2>Améliorer l’atelier</h2><div class="pile">${J.AMELIS.map((a) => { const ok = S.ameli[a.id], bl = a.apres && !S.ameli[a.apres]; return `<button class="carte ameli ${ok ? 'pris' : ''}" data-a="ameli" data-v="${a.id}" id="a-${a.id}" ${ok || bl || S.cash < a.cout ? 'disabled' : ''} ${ok ? 'style="opacity:1"' : ''}><span><h3>${a.nom}</h3><small>${bl ? `Demande d’abord : ${J.AMELIS.find((x) => x.id === a.apres).nom.toLowerCase()}` : a.txt}</small></span><span class="px">${ok ? 'Installé' : eu(a.cout)}</span></button>`; }).join('')}</div></div>`,
        `<button class="btn" data-a="achats">Aller aux enchères</button>`];
    },
    achats() {
      const a = S.auc, p = J.part(a.id), fini = J.encherefinie(S), pl0 = J.auPlancher(S), debut = a.pas === 0 && !a.moi, but = J.besoin(S, p.id), der = a.qui[a.qui.length - 1], col = a.total > 75 ? 20 : a.total > 45 ? 16 : 12;
      const pas = (J.HAUT - J.PLANCHER) * a.ref, bas = J.PLANCHER * a.ref;
      const quantites = `<div class="seg qte" role="group" aria-label="Pièces par achat">${[[1, '10'], [3, '30'], [10, '100'], [0, 'Besoin']].map(([v, n]) => `<button data-a="qte" data-v="${v}" aria-pressed="${G.prefs.q === v}">${n}</button>`).join('')}</div>`;
      const pied = fini ? `<button class="btn" data-a="suite">${S.encheres < 3 ? `Suivant : ${J.PARTS[S.encheres + 1].nom.toLowerCase()}` : 'Passer à l’usine'}</button>`
        : pl0 ? `${quantites}<div class="duo"><button class="btn" data-a="acheter" id="acheter">Acheter</button><button class="btn b2" data-a="clore">Terminer</button></div>`
          : !marche ? `<button class="btn" data-a="lancer">${debut ? 'Lancer l’enchère' : 'Reprendre l’enchère'}</button><button class="btn lien" data-a="passer">Attendre le prix plancher</button>`
            : `${quantites}<button class="btn" data-a="acheter" id="acheter">Acheter</button><div class="duo"><button class="btn lien" data-a="pause">Pause</button><button class="btn lien" data-a="passer">Attendre le plancher</button></div>`;
      const message = fini ? `<h2>${a.reste ? 'Vous quittez la salle' : 'Tout est vendu'}</h2><p>${a.reste ? `Il restait ${pl(a.reste * 10, 'pièce')}. Le vendeur les remballe.` : `Les ${nb(a.total * 10)} pièces sont parties. ${der === 'moi' ? 'Vous avez pris les dernières.' : `${S.rivaux[der].nom} a raflé les dernières.`}`}</p>${a.moi ? `<div class="kpi"><div class="carte"><small>Vous repartez avec</small><span class="n">${pl(a.moi * 10, 'pièce')}</span></div><div class="carte"><small>Prix moyen</small><span class="n ${a.paye / a.moi < a.ref ? 'bien' : 'mal'}">${eu(a.paye / a.moi / 10)}</span><small>${a.paye / a.moi < a.ref ? `${eu((a.ref - a.paye / a.moi) / 10)} sous le cours` : `${eu((a.paye / a.moi - a.ref) / 10)} au-dessus du cours`}</small></div></div>` : '<p><b>Vous n’avez rien acheté.</b> L’usine pourra se dépanner chez le grossiste, plus cher.</p>'}`
        : pl0 ? `<h2>Prix plancher : servez-vous</h2><p>Le prix ne baissera plus et les concurrents ont fini leurs achats. Les <b>${nb(a.reste * 10)} pièces restantes</b> sont pour vous, sans vous presser.</p>`
          : `<h2 id="besoin"></h2>${S.mois === 1 && S.encheres === 0 ? '<p>Le prix baisse sans arrêt, jusqu’au prix plancher. Mais si vous attendez trop, les concurrents vident les caisses avant vous.</p>' : ''}`;
      return [`<section class="scene salle"><div class="lot">${D.PIECES[p.id]}<div><h2>${p.nom}</h2><div class="prix" id="prix">${eu(J.cout1(S) / 10)}</div><small style="color:#ffffffd9">la pièce, chez ${p.vendeur}</small></div></div>
        <div class="temps"><b id="temps" style="width:${((a.prix - bas) / pas) * 100}%"></b><i style="left:${((1 - J.PLANCHER) / (J.HAUT - J.PLANCHER)) * 100}%"></i></div><div class="bornes rep"><span>Plancher ${eu(bas / 10)}</span><span>Cours normal ${eu(a.ref / 10)}</span></div>
        <div class="caisses" id="caisses" style="--col:${col}" role="img" aria-label="${pl(a.reste * 10, 'pièce')} encore en vente">${Array.from({ length: a.total }, (_, i) => `<i${a.qui[i] === undefined ? '' : ` class="q${a.qui[i]}"`}></i>`).join('')}</div><small style="color:#ffffffd9">1 caisse = 10 pièces. <span id="reste">${nb(a.reste * 10)}</span> encore à vendre.</small></section>
        <div class="pan">${message}
        <div class="rivs" style="--k:${S.rivaux.length + 1}"><div class="riv" style="--c:var(--moi)"><div class="rond"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"><path d="M3 11L12 4L21 11V20H3Z"/></svg></div>Vous<b id="kmoi">${a.moi * 10}</b></div>${S.rivaux.map((r, i) => `<div class="riv" id="v${i}" style="--c:${COUL[i + 1]}">${D.GENS['r' + i]}${r.filiale ? 'Filiale' : r.nom}<b id="k${i}">${a.eux[i] * 10}</b></div>`).join('')}</div>
        <div class="stk">${J.PARTS.map((q) => { const n = S.stock[q.id], b = J.besoin(S, q.id); return `<div class="${q.id === p.id ? 'ici' : ''}">${D.PIECES[q.id]}<span id="s-${q.id}" class="${n >= b ? 'bien' : ''}">${n * 10}</span><small>sur ${b * 10}</small></div>`; }).join('')}</div><small>Votre stock, et ce qu’il faut pour remplir l’usine selon la demande.</small></div>`, pied];
    },
    production() {
      const P = S.produit;
      if (main) return [`<section class="scene atelier" id="atelier"></section><div class="pan" id="bacs"></div>`, ''];
      if (P) return [`<section class="scene">${D.USINE}<div class="tapis on">${J.MODELES.flatMap((m) => Array(Math.min(4, P.plan[m.id])).fill(m.id)).slice(0, 6).map((id, i) => `<div class="colis" style="animation-delay:${i * 0.55}s">${D.PCS[id]}</div>`).join('')}</div></section><div class="pan"><h2>${P.n ? `${PCs(P.n)} sortent de l’usine` : 'Aucun PC assemblé ce mois-ci'}</h2>
        ${P.n ? `<div class="kpi"><div class="carte"><small>Pièces, par PC</small><span class="n">${eu(P.cout / P.n / 10)}</span></div><div class="carte"><small>Qualité, donc prix</small><span class="n ${S.q >= 1 ? 'bien' : 'mal'}">${nb(S.q * 100)} %</span></div></div>
        ${P.main === null ? `<div class="carte pile"><div class="lig"><div class="g"><h3>Mettre la main à la pâte ?</h3><small>25 secondes à l’établi. Chaque PC que vous montez améliore toute la série : +1 % sur les prix, jusqu’à +12 %.</small></div><div class="mini" style="width:84px">${D.etabli(J.modele('famille'))}</div></div><button class="btn b2" data-a="atelier">Aller à l’établi</button></div>` : P.main ? `<p class="bien"><b>${pl(P.main, 'PC')} montés de vos mains : la série se vendra ${Math.min(12, P.main)} % plus cher.</b></p>`.replace('PCs', 'PC') : ''}` : '<p>Pas assez de pièces. Vous pouvez encore vendre votre stock.</p>'}${defi()}</div>`,
        `<button class="btn" data-a="ventes">${J.totalPC(S) ? `Vendre ${PCs(J.totalPC(S))}` : 'Aller aux ventes'}</button>`];
      const c = J.CADENCES.find((x) => x.id === cad), cap = J.capacite(S, c); if (!plan) plan = J.planAuto(S, c);
      const n = J.taille(plan), dep = J.depannage(S, plan), d = J.demande(S), cher = dep.cout > S.cash;
      return [`<section class="scene">${D.USINE}</section><div class="pan"><h2>Que fabriquer ce mois-ci ?</h2>
        <div class="stk">${J.PARTS.map((q) => { const r = S.stock[q.id] - J.pieces(plan, q.id); return `<div>${D.PIECES[q.id]}<span class="${r < 0 ? 'mal' : ''}">${r < 0 ? '−' : ''}${Math.abs(r) * 10}</span><small>${r < 0 ? 'à trouver' : 'en reste'}</small></div>`; }).join('')}</div>
        <div class="pile">${J.dispo(S).map((m) => { const vise = Math.max(0, Math.round(d[m.id] - S.pcs[m.id])); return `<div class="carte lig modele"><div class="mini">${D.PCS[m.id]}</div><div class="g"><h3>${m.nom}</h3><small>${m.txt}<br>Demande : ${PCs(vise)}${S.pcs[m.id] ? `, déjà ${nb(S.pcs[m.id] * 10)} en stock` : ''}</small></div><div class="pas"><button data-a="faire" data-v="${m.id}" data-n="-1" id="f-${m.id}" aria-label="10 PC ${m.nom} de moins" ${plan[m.id] ? '' : 'disabled'}>−</button><b>${plan[m.id] * 10}</b><button class="plus" data-a="faire" data-v="${m.id}" data-n="1" id="g-${m.id}" aria-label="10 PC ${m.nom} de plus" ${n < cap ? '' : 'disabled'}>+</button></div></div>`; }).join('')}</div>
        <div class="fdr"><div class="lig"><h3 class="g">Usine occupée : ${nb(n * 10)} sur ${PCs(cap)}</h3><button class="petit" data-a="auto">Conseil</button></div><div class="barre"><i style="width:${(n / cap) * 100}%;background:var(--moi)"></i></div></div>
        <h3>Cadence</h3><div class="seg" role="group" aria-label="Cadence">${J.CADENCES.map((x) => `<button data-a="cadence" data-v="${x.id}" id="c-${x.id}" aria-pressed="${x.id === cad}">${x.nom}</button>`).join('')}</div><small>${c.txt}</small></div>`,
        `${dep.cout ? `<p class="s" style="text-align:center">${cher ? '<b class="mal">Caisse trop juste</b> pour les' : 'Dont'} pièces manquantes achetées au grossiste : <b>${eu(dep.cout)}</b></p>` : ''}<button class="btn" data-a="produire" ${cher && dep.cout ? 'disabled' : ''}>${n ? `Assembler ${PCs(n)}` : 'Continuer sans produire'}</button>`];
    },
    ventes() {
      const tot = J.totalPC(S);
      if (!S.offres) {
        return [`<section class="scene salon" style="padding-bottom:40px"><div class="vitrine">${J.dispo(S).map((m) => `<div class="${S.pcs[m.id] ? '' : 'vide'}">${D.PCS[m.id]}<b>${nb(S.pcs[m.id] * 10)}</b>${m.nom}</div>`).join('')}</div></section><div class="pan">${S.evts.map((e) => `<p class="${e.ok ? 'bien' : 'mal'}"><b>${e.t} : ${sg(e.n)}</b></p>`).join('')}
          ${S.contrats.length ? `<h2>D’abord, vos contrats</h2>${S.contrats.map((c, i) => carteContrat(c, i, 'livrer')).join('')}` : ''}
          <h2>${tot ? `${PCs(tot)} en vitrine` : 'La vitrine est vide'}</h2><p>Vos commerciaux ont décroché <b>${pl(J.nbOffres(S), 'offre')}</b>.${J.volume(S) > 10 ? ' Vous êtes connu : les commandes sont plus grosses.' : ''}${S.image > 0 ? ` Votre bonne image tient encore ${S.image} mois : prix +8 %.` : ''}${J.saturation(S) > 0.02 ? ` Vous dominez le marché, qui sature : prix −${pc(J.saturation(S) * 100)}.` : ''}</p>
          <h3>Un coup de pub ?</h3><div class="pile pubs">${J.PUBS.map((p) => `<button class="carte" data-a="pub" data-v="${p.id}" id="u-${p.id}" ${S.pub || S.cash < p.cout ? 'disabled' : ''} ${S.pub === p.id ? 'style="opacity:1;box-shadow:0 0 0 3px var(--vif)"' : ''}><h3>${p.nom}</h3><b class="n">${S.pub === p.id ? 'Lancée' : eu(p.cout)}</b><small>${p.txt}</small></button>`).join('')}</div>${defi()}</div>`, `<button class="btn" data-a="recevoir">Recevoir les clients</button>`];
      }
      let o = J.offre(S); while (o && !S.pcs[o.m]) { o.etat = 'vide'; J.repondre(S, false); o = J.offre(S); } // rupture de stock : l'offre est perdue, on le dira au bilan
      const N = S.offres.length, pts = `<div class="pts" role="img" aria-label="Offre ${Math.min(S.iOffre + 1, N)} sur ${N}">${S.offres.map((x, i) => `<i class="${i === S.iOffre && o ? 'on' : x.etat === 'oui' ? 'oui' : x.etat ? 'non' : ''}"></i>`).join('')}</div>`;
      if (o) {
        const b = o.b === 'vip' ? VIP : J.BUYERS.find((x) => x.id === o.b), n = Math.min(o.n, S.pcs[o.m]), R = J.rentabilite(S, o), M = J.modele(o.m), part = (x) => Math.max(0, (x / Math.max(R.prix, R.pieces + R.frais)) * 100);
        const avis = R.taux >= 0.25 ? ['Excellente affaire', 'bien'] : R.taux >= 0.12 ? ['Bonne affaire', 'bien'] : R.taux >= 0 ? ['Petite marge', ''] : R.prix > R.pieces ? ['Ne couvre pas tous vos frais', 'mal'] : ['Vente à perte', 'mal'];
        return [`<section class="scene salon" style="flex:1 0 auto;padding-bottom:14px">${pts}<div class="deck">${S.iOffre < N - 1 ? '<div class="off dos"></div>' : ''}<article class="off" id="offre"><span class="tampon o">Vendu</span><span class="tampon x">Non merci</span>
          <div class="guichet" style="--bg:${NOMS[o.b]}">${D.GENS[o.b]}<div class="veut">${D.PCS[o.m]}<b>${PCs(o.n)}</b>${M.nom}</div></div><div class="txt"><small>${b.nom}, ${b.type.toLowerCase()}</small><div class="grand">${eu(R.prix)} <span>par PC</span></div>
          <div class="cout" role="img" aria-label="Sur ${eu(R.prix)} : pièces ${eu(R.pieces)}, salaires et loyer ${eu(R.frais)}, gain ${eu(R.gain)}"><i style="width:${part(R.pieces)}%;background:var(--r0)"></i><i style="width:${part(R.frais)}%;background:#8b93a8"></i>${R.gain > 0 ? `<i style="width:${part(R.gain)}%;background:#2bb074"></i>` : ''}</div>
          <div class="detail"><span style="--c:var(--r0)">Pièces<b>${eu(R.pieces)}</b></span><span style="--c:#8b93a8">Salaires, loyer<b>${eu(R.frais)}</b></span><span style="--c:${R.gain > 0 ? '#2bb074' : 'var(--mal)'}">${R.gain >= 0 ? 'Gain' : 'Perte'}<b class="${R.gain >= 0 ? 'bien' : 'mal'}">${eu(Math.abs(R.gain))}</b></span></div>
          <p class="${avis[1]}"><b>${avis[0]}</b></p><small>Cours du PC ${M.nom} : ${eu(R.cours)}. Total ${eu(n * o.pu)}${n < o.n ? `, pour vos ${nb(n * 10)} derniers` : ''}.</small></div></article></div>
          <p class="enstock">En stock : ${J.dispo(S).map((m) => `${nb(S.pcs[m.id] * 10)} ${m.nom}`).join(', ')}</p></section>`,
          `<div class="trio"><button class="b3 non" data-a="non" id="b-non">Refuser</button><button class="b3 neg" data-a="nego" id="b-neg" ${o.nego ? 'disabled' : ''}>Négocier<small>${o.nego === 2 ? 'impossible' : o.nego ? 'réussi' : `+8 %, ${pc(J.chanceNego(S) * 100)} de chance`}</small></button><button class="b3 oui" data-a="oui" id="b-oui">Vendre</button></div>`];
      }
      const v = J.prevision(S), l = (t, n) => (n ? `<span>${t}</span><span class="n ${n < 0 ? '' : 'bien'}">${sg(n)}</span>` : ''), rate = {}, moy = S.vendus ? (S.ca - S.coutVendus) / S.vendus / 10 - S.frais / 10 : 0; S.offres.forEach((x) => { if (x.etat === 'vide') rate[x.m] = (rate[x.m] || 0) + x.n; });
      return [`<section class="scene res">${pts}<small style="color:#fff">Vendu ce mois-ci</small><div class="prix">${eu(S.ca)}</div><p><b>${PCs(S.vendus)}</b>${S.vendus ? `, avec ${moy >= 0 ? 'un gain' : 'une perte'} moyen${moy >= 0 ? '' : 'ne'} de <b>${eu(Math.abs(moy))} par PC</b>` : ''}</p></section>
        <div class="pan">${Object.keys(rate).length ? `<div class="carte"><h3>Offres manquées, faute de stock</h3><p>${Object.entries(rate).map(([k, n]) => `${PCs(n)} ${J.modele(k).nom}`).join(', ')}. Pensez-y pour le prochain plan d’usine.</p></div>` : ''}${tot ? `<p>Il vous reste ${PCs(tot)}, à vendre le mois prochain.</p>` : ''}
        <h2>${v.caisse < 0 ? 'Attention, la caisse passe dans le rouge' : 'Avant de clôturer le mois'}</h2><div class="cpt"><span>Caisse actuelle</span><span class="n">${eu(S.cash)}</span>${l('Ventes encaissées', v.encaisse)}${l('Factures du mois dernier', v.creances)}${l('Salaires, loyer, intérêts', -v.charges)}${l('Impôts, environ', -v.impots)}<span class="tot">Caisse prévue</span><span class="n tot ${v.caisse < 0 ? 'mal' : ''}">${eu(v.caisse)}</span></div>
        ${v.attente ? `<p>Vos comptables sont débordés : <b>${eu(v.attente)}</b> ne seront encaissés que le mois prochain.</p>` : ''}${v.caisse < 0 ? `<p class="mal"><b>Sous ${eu(J.DECOUVERT)}, c’est la faillite.</b> Empruntez${J.portefeuille(S) ? ' ou revendez des actions' : ''} avant de clôturer.</p><button class="btn b2" data-a="banque">Ouvrir la banque</button>` : ''}${defi()}</div>`, `<button class="btn" data-a="cloturer">Clôturer le mois ${de(S.mois)}</button>`];
    },
    bilan() {
      if (S.fin) return E.fin();
      const L = S.livre, h = S.hist, av = h.length > 1 ? J.part3({ hist: h.slice(0, -1) }) : null, lignes = [['Ventes encaissées', L.ventes], ['Factures en retard réglées', L.creances], ['Dividendes des filiales', L.filiale], ['Emprunt', L.emprunt], ['Bourse', L.bourse], ['Rachat d’entreprise', L.opa], ['Primes, pénalités, imprévus', L.divers], ['Achats de pièces', L.achats], ['Salaires', L.salaires], ['Embauches et départs', L.personnel], ['Loyer et stockage', L.loyer], ['Atelier', L.ameli], ['Publicité', L.pub], ['Assurance', L.assurance], ['Intérêts', L.interets], ['Impôts', L.impots]];
      return [`<section class="scene res"><small style="color:#fff">${S.resultat >= 0 ? 'Bénéfice' : 'Perte'} ${de(S.mois)}</small><div class="prix">${sg(S.resultat)}</div>${S.defi.ok ? `<p><b>Défi réussi : prime de ${eu(S.defi.prime)}</b></p>` : ''}</section>
        <div class="pan">${S.evts.map((e) => `<p class="${e.ok ? 'bien' : 'mal'}"><b>${e.t} : ${sg(e.n)}</b></p>`).join('')}${S.cash < 0 ? '<p class="mal"><b>Votre compte est à découvert. Redressez la barre dès le mois prochain.</b></p>' : ''}<h2>Parts de marché</h2><small>Sur les ventes des 3 derniers mois</small><div class="parts">${[S.nom, ...S.rivaux.map((r) => r.nom)].map((n, i) => ({ n, i, v: S.parts[i] || 0 })).sort((a, b) => b.v - a.v).map((x) => { const d = av ? Math.round(x.v) - Math.round(av[x.i] || 0) : 0, f = x.i && S.rivaux[x.i - 1].filiale; return `<div class="pm" style="--c:${COUL[x.i]}"><span>${esc(x.n)}${f ? '<small style="display:block">votre filiale</small>' : ''}</span><div><i style="width:${x.v}%"></i></div><span class="n">${pc(x.v)}${d ? `<small class="${d > 0 ? 'bien' : 'mal'}" style="display:block">${d > 0 ? '+' : '−'}${Math.abs(d)}</small>` : ''}</span></div>`; }).join('')}</div>
        <h2>Le compte en banque</h2><div class="carte cpt"><span>Début du mois</span><span class="n">${eu(L.debut)}</span>${lignes.filter((l) => l[1]).map(([t, n]) => `<span>${t}</span><span class="n ${n > 0 ? 'bien' : ''}">${sg(n)}</span>`).join('')}<span class="tot">Fin du mois</span><span class="n tot">${eu(L.fin)}</span>${S.creances ? `<span>Reste à encaisser</span><span class="n">${eu(S.creances)}</span>` : ''}</div></div>`,
        `<button class="btn" data-a="journal">Lire la presse</button>`];
    },
    journal() {
      const N = S.news, ef = [], T = J.cotes(S).map((t) => { const c = S.cours[t.id], d = (c[c.length - 1] / c[c.length - 2] - 1) * 100; return { ...t, d }; }).sort((a, b) => b.d - a.d), der = T[T.length - 1], dl = S.dil, dd = dl && J.DILEMMES[dl.i];
      const f = (x) => `${x > 1 ? '+' : '−'}${Math.round(Math.abs(x - 1) * 100)}\u00a0%`, va = (t) => `<span>${t.nom} <b class="${t.d < 0 ? 'mal' : 'bien'}">${t.d >= 0 ? '+' : '−'}${Math.abs(t.d).toFixed(0)}\u00a0%</b></span>`;
      Object.entries(N.m || {}).forEach(([k, v]) => ef.push(`${J.part(k).nom} ${f(v)}`)); Object.keys(N.w || {}).forEach((k) => ef.push(`PC ${J.modele(k).nom} très demandés`)); if (N.dem) ef.push(`Offres ${f(N.dem)}`); if (N.prix) ef.push(`Prix de vente ${f(N.prix)}`); if (N.cap) ef.push(`Production ${f(N.cap)}`); if (N.cash) ef.push(sg(N.cash)); if (N.sin) ef.push(S.assure ? 'Couvert par votre assurance' : sg(-N.sin)); if (S.rivaux.length > 3 && S.hist[S.hist.length - 1].length < 5) ef.push('Nouveau concurrent : Titan');
      const bouton = (k) => { const o = dd[k], ruine = o.cout && S.cash < o.cout; return `<button class="btn b2" data-a="choisir" data-v="${k}" ${ruine ? 'disabled' : ''}>${typo(o.l)}</button>`; };
      const i = S.mois % S.rivaux.length, r = S.rivaux[i], k = r.pris ? r.pris / r.cap : 1, moi = S.parts[0] > (S.parts[i + 1] || 0), Q = r.filiale ? 'Content de travailler pour vous. Enfin, presque.' : [['Qui a raflé toutes les pièces ? J’ai une usine à l’arrêt !', 'Un petit creux. On vous surveille.', 'Trop facile. Vous dormez, ou quoi ?'], ['Mes ouvriers jouent au Solitaire faute de composants.', 'Le mois prochain, nous monterons nos enchères.', 'Nos chaînes tournent à plein. Et les vôtres ?'], ['Encore un mois comme ça et je vends des grille-pain.', 'Bah. On a connu pire en 1983.', 'Doucement mais sûrement, comme disait mon père.'], ['Ce marché est décevant. Mes avocats vous appelleront.', 'Tout s’achète. Même vous.', 'À Rotterdam, nous faisons en un jour votre année.']][i][k < 0.6 ? 0 : k < 0.9 || moi ? 1 : 2];
      return [`<section class="scene"><article class="une"><div class="nom">Le Composant</div><small><span>${mois(S.mois + 1)} ${1997 + Math.floor(S.mois / 12)}</span><span>7 francs</span></small><h2>${typo(N.t)}</h2><p>${typo(N.x)}</p></article></section>
        <div class="pan"><h2>Ce que ça change</h2><div class="puces">${ef.length ? ef.map((x) => `<span>${x}</span>`).join('') : '<span>Rien de particulier</span>'}</div>
        ${dd ? `<div class="carte pile"><small>Une décision à prendre</small><h2>${typo(dd.t)}</h2><p>${typo(dd.x)}</p>${dl.choix ? `<p class="${dl.ok ? 'bien' : 'mal'}"><b>${typo(dl.m)}</b></p>` : `<div class="pile">${bouton('a')}${bouton('b')}</div>`}</div>` : ''}
        <div class="cons"><div class="job"><div class="por" style="background:${COUL[i + 1]}">${D.GENS['r' + i]}</div></div><ul><li><small>${r.nom}</small><br>« ${Q} »</li></ul></div>
        <h3>À la Bourse</h3><div class="puces">${va(T[0])}${va(der)}</div></div>`,
        `<button class="btn" data-a="mois" ${dd && !dl.choix ? 'disabled' : ''}>${dd && !dl.choix ? 'Décidez d’abord' : `Commencer ${mois(S.mois + 1)}`}</button>`];
    },
    fin() {
      const g = J.partGroupe(S), sc = J.score(S), f = S.fin, rang = 1 + S.parts.slice(1).filter((x) => x > S.parts[0]).length, an = Math.ceil(S.mois / 12), reste = 4 - J.filiales(S);
      const T = { victoire: ['L’empire beige est à vous', `${esc(S.nom)} a racheté tous ses concurrents en ${S.mois} mois. Titan compris.`], annee: [`Bilan de l’année ${1996 + an}`, `${rang === 1 ? 'Vous êtes numéro un' : `Vous êtes ${rang}e`} des ventes, et votre groupe tient ${pc(g)} du marché. Encore ${pl(reste, 'rachat')} avant l’empire.`], faillite: ['La banque a coupé le courant', `${esc(S.nom)} s’arrête après ${S.mois} mois. Gardez toujours de quoi payer les pièces avant d’embaucher ou d’investir.`] }[f];
      return [`<section class="scene affiche"><h1 class="logo" style="font-size:36px">${T[0]}</h1>${f === 'faillite' ? D.PCKO : f === 'victoire' ? `<div class="foule" style="position:static;margin-top:12px">${S.rivaux.map((_, i) => `<span>${D.GENS['r' + i]}</span>`).join('')}</div>` : D.PC}</section><div class="pan"><p style="font-size:18px">${T[1]}</p>
        <div class="kpi"><div class="carte"><small>Score${sc >= G.rec && sc ? ', votre record' : ''}</small><span class="n">${nb(sc)} points</span></div><div class="carte"><small>Valeur du groupe</small><span class="n">${eu(J.valeur(S))}</span></div><div class="carte"><small>PC vendus</small><span class="n">${nb(S.stats.pc)}</span></div><div class="carte"><small>Contrats honorés</small><span class="n">${S.stats.contrats || 0}</span></div></div>
        ${S.hist.length > 1 ? `<h3>Votre part de marché, mois après mois</h3><div class="evo" role="img" aria-label="Aujourd’hui ${pc(S.parts[0])}">${S.hist.map((_, i) => { const v = J.part3({ hist: S.hist.slice(0, i + 1) })[0]; return `<i style="height:${Math.max(3, v * 1.4)}%"><b>${i === 0 || i === S.hist.length - 1 ? Math.round(v) : ''}</b></i>`; }).join('')}</div>` : ''}
        <button class="btn b2" data-a="copier">Copier mon résultat</button></div>`, `${f === 'faillite' ? '' : `<button class="btn" data-a="continuer">${f === 'annee' ? 'Continuer vers l’empire' : 'Continuer la partie'}</button>`}<button class="btn ${f === 'faillite' ? '' : 'b2'}" data-a="accueil">${f === 'faillite' ? 'Nouvelle partie' : 'Écran d’accueil'}</button>`];
    },
  };

  // --- Bourse
  const eu1 = (n) => (n < 100 ? n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + '\u00a0€' : eu(n));
  const logo = (t) => { const i = J.irival(t.id); return `<div class="logo2" style="background:${i >= 0 ? COUL[i + 1] : NOMS[t.id] || 'var(--creux)'}">${D.GENS[t.id] || D.PIECES[t.id]}</div>`; };
  const varie = (id) => { const h = S.cours[id], d = (h[h.length - 1] / h[h.length - 2] - 1) * 100; return `<small class="${d >= 0 ? 'bien' : 'mal'}">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(0)}\u00a0% ce mois</small>`; };
  const meteo = (id) => { const t = J.tendance(S, id); return t > 0.035 ? ['L’actualité le pousse à la hausse', 'bien'] : t < -0.035 ? ['L’actualité le pousse à la baisse', 'mal'] : ['Rien de spécial dans l’actualité', '']; };
  function courbe(id, w, h, detail) {
    const c = S.cours[id], mi = Math.min(...c), mx = Math.max(...c), y = (x) => h - 6 - ((x - mi) / (mx - mi || 1)) * (h - 12), P = c.map((x, i) => `${(4 + (i * (w - 8)) / (c.length - 1)).toFixed(1)},${y(x).toFixed(1)}`), k = c[c.length - 1] >= c[0] ? 'bien' : 'mal';
    return `<svg viewBox="0 0 ${w} ${h}" ${detail ? 'class="grande"' : ''} aria-hidden="true">${detail ? `<path d="M${P[0]}L${P.join('L')}L${w - 4},${h}L4,${h}Z" fill="var(--${k})" opacity=".14"/>` : ''}<polyline points="${P.join(' ')}" fill="none" stroke="var(--${k})" stroke-width="${detail ? 4 : 3}" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${P[P.length - 1].split(',')[0]}" cy="${P[P.length - 1].split(',')[1]}" r="${detail ? 5 : 3.5}" fill="var(--${k})"/></svg>`;
  }
  function detention(i) { const n = S.titres['r' + i] || 0, p = n / 10; return `<div class="barre seuil"><i style="width:${p}%;background:${COUL[i + 1]}"></i><em></em></div>`; }

  // --- Feuilles du bas
  const F = {
    bourse() {
      const ouv = J.ouverte(S);
      if (titre) {
        const t = J.TITRES.find((x) => x.id === titre), i = J.irival(titre), r = S.rivaux[i], q = S.titres[titre] || 0, c = J.cours(S, titre), fil = J.estFiliale(S, titre), mxA = J.maxAchat(S, titre), nA = nTitre === 0 ? mxA : Math.min(nTitre, mxA), nV = nTitre === 0 ? q : Math.min(nTitre, q), me = meteo(titre), gain = q * c - (S.achatTitres[titre] || 0), h = S.cours[titre], opa = i >= 0 && J.prixOPA(S, i);
        return [t.nom, `<button class="retour" data-a="titre" data-v="">‹ Toutes les entreprises</button><div class="lig">${logo(t)}<div class="g"><h3>${t.quoi}</h3><small>${t.pourquoi}</small></div></div>
          <div class="carte"><div class="lig"><div class="g"><small>Une action vaut</small><b class="n" style="display:block;font-size:30px;line-height:1.1">${eu1(c)}</b></div>${varie(titre)}</div>${courbe(titre, 320, 110, true)}<div class="bornes" style="color:var(--doux)"><span>Il y a ${h.length - 1} mois : ${eu1(h[0])}</span><span>Aujourd’hui</span></div></div>
          <p class="${me[1]}"><b>${me[0]}.</b></p>
          ${fil ? `<p><b>${t.nom} est à vous.</b> Vous touchez ${J.DIVIDENDE * 100} % de ses ventes chaque mois. Apport : ${J.APPORTS[i].toLowerCase()}.</p>` : `
          ${i >= 0 ? `<div class="carte pile"><h3>Racheter ${t.nom}</h3>${detention(i)}<p>Vous possédez <b>${pc(q / 10)}</b> de l’entreprise. ${q / J.CAPITAL >= J.SEUIL ? 'Le seuil de 25 % est franchi.' : `Achetez encore <b>${nb(J.CAPITAL * J.SEUIL - q)} actions</b> pour atteindre 25 % et pouvoir lancer le rachat.`}</p><small>Vous y gagnez : ${J.APPORTS[i].toLowerCase()}, plus ${J.DIVIDENDE * 100} % de ses ventes chaque mois. Attention : chaque rachat fait monter la valeur des autres concurrents.</small><button class="btn ${J.peutOPA(S, i) && S.cash >= opa ? '' : 'b2'}" data-a="opa" data-v="${i}" ${ouv && J.peutOPA(S, i) && S.cash >= opa ? '' : 'disabled'}>${sur === 'opa' + i ? `Confirmer : ${eu(opa)}` : `Racheter le reste, ${eu(opa)}`}</button></div>` : ''}
          <div class="kpi"><div class="carte"><small>Vos actions</small><span class="n">${nb(q)}</span><small>${q ? `payées ${eu1(S.achatTitres[titre] / q)} en moyenne` : 'aucune pour l’instant'}</small></div><div class="carte"><small>${gain >= 0 ? 'Gain' : 'Perte'} si vous vendez</small><span class="n ${q ? (gain >= 0 ? 'bien' : 'mal') : ''}">${q ? sg(gain) : eu(0)}</span><small>valeur ${eu(q * c)}</small></div></div>
          <div class="seg" role="group" aria-label="Nombre d’actions">${[[10, '10'], [50, '50'], [100, '100'], [0, 'Max']].map(([v, n]) => `<button data-a="ntitre" data-v="${v}" aria-pressed="${nTitre === v}">${n}</button>`).join('')}</div>
          <div class="duo"><button class="btn b2" data-a="vendre" ${ouv && nV ? '' : 'disabled'}>Vendre ${nV ? `${nb(nV)}<br>${eu(J.devis(S, titre, -nV))}` : ''}</button><button class="btn" data-a="investir" ${ouv && nA ? '' : 'disabled'}>Acheter ${nA ? `${nb(nA)}<br>${eu(J.devis(S, titre, nA))}` : ''}</button></div><small>Frais de 1 %. Acheter beaucoup fait monter le cours, vendre le fait baisser. Maximum ${J.PLAFOND * 100} % d’une entreprise, hors rachat.${ouv ? '' : ' La Bourse rouvre au début du mois.'}</small>`}`];
      }
      const P = J.portefeuille(S), inv = J.cotes(S).reduce((s, t) => s + (S.titres[t.id] ? S.achatTitres[t.id] : 0), 0), L = J.cotes(S), ligne = (t) => { const i = J.irival(t.id), q = S.titres[t.id] || 0, me = meteo(t.id), fil = J.estFiliale(S, t.id); return `<button class="carte action" data-a="titre" data-v="${t.id}"><span class="lig">${logo(t)}<span class="g"><h3>${t.nom}</h3><small>${fil ? 'Votre filiale' : t.quoi}</small></span>${courbe(t.id, 70, 34)}<span class="cote"><b class="n">${eu1(J.cours(S, t.id))}</b>${varie(t.id)}</span></span>${i >= 0 && !fil ? `${detention(i)}<small>${q / J.CAPITAL >= J.SEUIL ? `Vous avez ${pc(q / 10)} : rachat possible pour ${eu(J.prixOPA(S, i))}` : `Vous avez ${pc(q / 10)}, il faut 25 % pour racheter`}</small>` : q ? `<small>Vos ${nb(q)} actions : ${eu(q * J.cours(S, t.id))}, soit <b class="${q * J.cours(S, t.id) >= S.achatTitres[t.id] ? 'bien' : 'mal'}">${sg(q * J.cours(S, t.id) - S.achatTitres[t.id])}</b></small>` : me[1] ? `<small class="${me[1]}">${me[0]}</small>` : ''}</button>`; };
      return ['La Bourse', `<div class="kpi"><div class="carte"><small>Vos actions valent</small><span class="n">${eu(P)}</span></div><div class="carte"><small>${P >= inv ? 'Gain' : 'Perte'} à ce jour</small><span class="n ${P ? (P >= inv ? 'bien' : 'mal') : ''}">${sg(P - inv)}</span></div></div><p>Achetez une part d’une entreprise, revendez-la plus cher. Les cours changent à chaque fin de mois. Touchez une ligne pour agir.</p>
        <h2>Vos concurrents</h2><small>À partir de 25 % des actions, vous pouvez racheter l’entreprise entière.</small>${L.slice(0, S.rivaux.length).map(ligne).join('')}
        <h2>Vos fournisseurs</h2><small>Ils profitent des hausses de prix des pièces.</small>${L.filter((t) => J.part(t.id)).map(ligne).join('')}
        <h2>Vos clients</h2><small>Ils profitent des mois où l’on achète beaucoup de PC.</small>${L.filter((t) => J.irival(t.id) < 0 && !J.part(t.id)).map(ligne).join('')}`];
    },
    banque() {
      const ouv = J.ouverte(S);
      return ['La banque', `<p>En caisse : <b class="n">${eu(S.cash)}</b>${ouv ? '' : '. Les guichets rouvrent au début du mois.'}</p><div class="kpi"><div class="carte"><small>Emprunté</small><span class="n">${eu(S.pret)}</span></div><div class="carte"><small>Intérêts par mois</small><span class="n">${eu(S.pret * J.TAUX)}</span></div></div><div class="duo">${[10000, 30000].map((n) => `<button class="btn" data-a="emprunter" data-v="${n}" ${!ouv || S.pret + n > J.MAX_PRET ? 'disabled' : ''}>+ ${eu(n)}</button>`).join('')}</div><div class="duo"><button class="btn b2" data-a="rembourser" data-v="10000" ${!ouv || !S.pret || S.cash < Math.min(S.pret, 10000) ? 'disabled' : ''}>Rendre ${eu(Math.min(S.pret || 10000, 10000))}</button><button class="btn b2" data-a="rembourser" data-v="999999" ${!ouv || !S.pret || S.cash < S.pret ? 'disabled' : ''}>Tout rendre</button></div><small>Plafond ${eu(J.MAX_PRET)}, à ${J.TAUX * 100} % par mois.</small>
        <div class="carte lig"><div class="g"><h3>Assurance</h3><small>Couvre cambriolages et dégâts des eaux, ${eu(J.ASSURANCE)} par mois</small></div><div class="seg" style="width:128px"><button data-a="assurer" data-v="" aria-pressed="${!S.assure}" ${ouv ? '' : 'disabled'}>Non</button><button data-a="assurer" data-v="1" aria-pressed="${S.assure}" ${ouv ? '' : 'disabled'}>Oui</button></div></div>`];
    },
    contrats() {
      return ['Contrats spéciaux', `<p>De grosses commandes, mieux payées que le cours, à livrer en un ou plusieurs mois. En retard, vous payez la pénalité et votre image en souffre.</p>${S.propos.length ? `<h2>À étudier</h2>${S.propos.map((c, i) => carteContrat(c, i, 'neuf')).join('')}` : ''}<h2>En cours</h2>${S.contrats.length ? S.contrats.map((c, i) => carteContrat(c, i, S.phase === 'ventes' && !S.offres ? 'livrer' : 'cours')).join('') : `<p>Aucun contrat signé. ${S.mois < 2 ? 'Les premières propositions arrivent en février.' : 'De nouvelles propositions arrivent en début de mois.'}</p>`}<small>Vous pouvez mener 3 contrats à la fois. La livraison se fait au début des ventes.</small>`];
    },
    conseil() {
      const cap = J.capacite(S), off = Math.round(J.volume(S) * 3.4), max = Math.max(cap, off, S.staff.a * 8), tot = J.totalPC(S), cout = tot ? J.valPC(S) / tot : 8000, mg = 13500 * (1 - J.saturation(S)) - cout;
      return ['L’avis de Solange', `<div class="cons">${D.GENS.conseil}<ul>${J.conseils(S).map((t) => `<li>${typo(t)}</li>`).join('')}</ul></div>
        <h3>Ce que votre équipe peut traiter ce mois-ci</h3><div class="parts">${[['Assembler', cap, 'var(--r0)'], ['Vendre, environ', off, 'var(--moi)'], ['Encaisser', S.staff.a * 8, 'var(--r2)']].map(([t, n, c]) => `<div class="pm" style="--c:${c}"><span>${t}</span><div><i style="width:${(n / max) * 100}%"></i></div><span class="n">${nb(n * 10)}</span></div>`).join('')}</div><small>En nombre de PC. Le plus petit des trois limite toute l’entreprise.</small>
        <div class="kpi"><div class="carte"><small>Valeur du groupe</small><span class="n">${eu(J.valeur(S))}</span></div><div class="carte"><small>Charges du mois</small><span class="n">${eu(J.charges(S))}</span></div><div class="carte"><small>Seuil de rentabilité</small><span class="n">${mg > 0 ? PCs(Math.ceil(J.charges(S) / mg)) : 'Hors d’atteinte'}</span></div><div class="carte"><small>Qualité du stock</small><span class="n">${tot ? nb(S.q * 100) + ' %' : 'Vide'}</span></div></div>`];
    },
    menu() {
      return ['Menu', `<div class="carte lig"><h3 class="g">Sons</h3><div class="seg" style="width:128px"><button data-a="pref" data-v="son" data-n="" aria-pressed="${!G.prefs.son}">Non</button><button data-a="pref" data-v="son" data-n="1" aria-pressed="${G.prefs.son}">Oui</button></div></div>
        <div class="carte lig"><div class="g"><h3>Enchères tranquilles</h3><small>Le prix baisse deux fois moins vite</small></div><div class="seg" style="width:128px"><button data-a="pref" data-v="calme" data-n="" aria-pressed="${!G.prefs.calme}">Non</button><button data-a="pref" data-v="calme" data-n="1" aria-pressed="${G.prefs.calme}">Oui</button></div></div>
        <button class="btn b2" data-a="aide">Comment jouer</button><button class="btn b2" data-a="accueil">Écran d’accueil</button>
        <h2>Trophées</h2>${TROPHEES.map(([id, n, x]) => `<div class="lig tro ${G.tro[id] ? 'ok' : ''}"><span class="med">${G.tro[id] ? '★' : '?'}</span><div class="g"><h3>${n}</h3><small>${typo(x)}</small></div></div>`).join('')}`];
    },
    aide() {
      return ['Comment jouer', `<p><b>But du jeu :</b> racheter tous vos concurrents, dont l’américain Titan qui arrivera dans l’année. Pour racheter une entreprise, achetez d’abord 25 % de ses actions en Bourse. Sous ${eu(J.DECOUVERT)}, c’est la faillite.</p>
        ${[['Équipe', 'Les ouvriers assemblent, les commerciaux trouvent des clients, les comptables encaissent. Gardez les trois en équilibre.'], ['Achats', 'Le prix baisse à chaque seconde, jusqu’au prix plancher. Achetez au bon moment, avant les concurrents. S’il reste des pièces au plancher, elles sont pour vous.'], ['Usine', 'Choisissez les modèles selon la demande : Bureau sans carte graphique, Famille avec une, Gamer avec deux. Puis montez quelques PC vous-même pour améliorer toute la série.'], ['Ventes', 'Chaque offre montre ce que vous gagnez par PC. Glissez à droite pour vendre, à gauche pour refuser, ou tentez de négocier.'], ['Contrats', 'De grosses commandes sur plusieurs mois, avec une prime et une pénalité.'], ['Bourse et presse', 'Le journal annonce ce qui va changer. Il aide aussi à deviner quelles actions vont monter.']].map(([t, x]) => `<div><h3>${t}</h3><p>${x}</p></div>`).join('')}<small>Hommage à Cartel’s Euros, le jeu de gestion de Créatiel. Entreprises et marques inventées.</small>`];
    },
  };
  function ouvrir(f) { if (marche) arreter(); feuille = f; titre = null; sur = null; dessinerFeuille(); const d = $('feuille'); if (!d.open) d.showModal(); if (!accueil) rendre(); }
  function dessinerFeuille() {
    const d = $('feuille'), c = d.querySelector('.fc'), y = c ? c.scrollTop : 0, [t, h] = F[feuille](), act = document.activeElement, cle = act && d.contains(act) ? [act.dataset.a, act.dataset.v, act.dataset.n] : null, garde = d.dataset.f === feuille + titre;
    d.innerHTML = `<div class="ft"><h2 id="ftitre">${t}</h2><button class="x" data-a="fermer" aria-label="Fermer">✕</button></div><div class="fc">${h}</div>`; d.dataset.f = feuille + titre;
    if (garde) d.querySelector('.fc').scrollTop = y;
    if (cle) { const b = [...d.querySelectorAll('button')].find((x) => x.dataset.a === cle[0] && x.dataset.v === cle[1] && x.dataset.n === cle[2] && !x.disabled); if (b) b.focus({ preventScroll: true }); }
  }
  $('feuille').addEventListener('close', () => { feuille = null; titre = null; sur = null; });
  $('feuille').addEventListener('click', (e) => { if (e.target === $('feuille')) $('feuille').close(); });

  // --- Rendu
  let cashVu = null;
  function rendre() {
    const m = $('main'), ph = accueil ? 'accueil' : S.fin ? 'fin' : S.phase, cle = ph + (S ? S.mois + '/' + S.encheres + !!S.produit + !!S.offres + !!main + (S.auc ? J.auPlancher(S) + '' + J.encherefinie(S) : '') : ''), y = m.scrollTop, meme = cle === dernier, act = document.activeElement, aid = act && act.id;
    const [c, p] = E[ph]();
    document.body.dataset.e = ph; m.className = ph; $('haut').innerHTML = haut(); document.body.dataset.live = main ? 'atelier' : marche || /id="offre"/.test(c) ? 'oui' : ''; m.innerHTML = c; $('pied').innerHTML = p; $('pied').style.display = p ? '' : 'none';
    m.scrollTop = meme ? y : 0; if (!meme) { dernier = cle; if (act && act !== document.body && !feuille) m.focus({ preventScroll: true }); } else if (aid && $(aid)) $(aid).focus({ preventScroll: true });
    compter(); if ($('offre')) glisser($('offre')); if (main) dessinerAtelier(); if (ph === 'achats' && !J.encherefinie(S)) majEnchere(); if (feuille && $('feuille').open) dessinerFeuille();
    trophees(); sauver();
  }
  let anim = 0;
  function compter() { // la caisse défile jusqu'à sa nouvelle valeur
    const el = $('cash'); if (!el) { cashVu = null; return; }
    const d = cashVu, a = S.cash; cashVu = a; cancelAnimationFrame(anim); if (d === null || d === a || calme()) return;
    const t0 = performance.now(), pas = (t) => { const k = Math.min(1, (t - t0) / 450), e = $('cash'); if (!e) return; e.textContent = eu(d + (a - d) * (1 - (1 - k) ** 3)); if (k < 1) anim = requestAnimationFrame(pas); }; anim = requestAnimationFrame(pas);
  }

  // --- Enchère en temps réel
  const quantite = () => { const a = S.auc, manque = Math.max(0, J.besoin(S, a.id) - S.stock[a.id]), v = G.prefs.q === 0 ? manque : G.prefs.q || 1; return Math.max(0, Math.min(v, a.reste, Math.floor(S.cash / J.cout1(S)))); };
  function arreter() { marche = false; clearInterval(minuteur); }
  function majEnchere() { // met à jour sans tout redessiner, pour ne pas perdre le doigt du joueur
    const a = S.auc, bas = J.PLANCHER * a.ref, n = quantite(), c = J.cout1(S);
    $('prix').textContent = eu(c / 10); $('temps').style.width = `${((a.prix - bas) / ((J.HAUT - J.PLANCHER) * a.ref)) * 100}%`; $('cash').textContent = eu(S.cash); cashVu = S.cash; $('reste').textContent = nb(a.reste * 10);
    const bx = $('caisses').children; a.qui.forEach((q, i) => { if (!bx[i].className) bx[i].className = 'q' + q; });
    a.eux.forEach((x, i) => { $('k' + i).textContent = x * 10; }); $('kmoi').textContent = a.moi * 10; const s = $('s-' + a.id), b = Math.max(0, J.besoin(S, a.id) - S.stock[a.id]); s.textContent = S.stock[a.id] * 10; s.className = b ? '' : 'bien';
    if ($('besoin')) $('besoin').textContent = b ? `Il vous en faut encore ${b * 10}` : 'Vous avez ce qu’il faut';
    const bt = $('acheter'); if (bt) { bt.disabled = !n; bt.textContent = n ? `Acheter ${n * 10} pour ${eu(n * c)}` : S.cash < c ? 'Caisse vide' : 'Besoin couvert'; }
  }
  function lancer() {
    marche = true; rendre(); clearInterval(minuteur);
    minuteur = setInterval(() => {
      const s = J.battre(S); [...new Set(s)].forEach((i) => { const v = $('v' + i); v.classList.remove('hop'); void v.offsetWidth; v.classList.add('hop'); }); if (s.length) son('rival');
      if (J.encherefinie(S) || J.auPlancher(S)) { arreter(); son('page'); rendre(); } else { majEnchere(); if (s.length) sauver(); }
    }, G.prefs.calme ? 600 : 300);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && marche) { arreter(); rendre(); } });

  // --- Atelier : monter des PC en choisissant les bonnes pièces, contre la montre
  const DUREE = 25000;
  function nouveauPC() {
    const L = J.MODELES.filter((m) => S.produit.plan[m.id]); main.m = L[Math.floor(Math.random() * L.length)]; main.pris = []; main.or = Math.random() < 0.16;
    if (main.n && main.vus % 3 === 0) { const b = main.bacs; for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } main.melange = true; } else main.melange = false; main.vus++;
  }
  function dessinerAtelier() {
    $('atelier').innerHTML = `<div class="chrono"><b id="chrono"></b></div><div class="commande"><span>PC ${main.m.nom}${main.or ? ', en vaut 2' : ''}</span><span>Montés : <b id="monte">${main.n}</b></span></div><div id="boitier" class="${main.or ? 'or' : ''}">${D.etabli(main.m)}</div>`;
    $('bacs').innerHTML = `<h2>${main.melange ? 'Les bacs ont bougé !' : main.n ? 'Au suivant !' : 'Posez les bonnes pièces'}</h2><div class="bacs">${main.bacs.map((id) => `<button data-a="piece" data-v="${id}" id="bac-${id}">${D.PIECES[id]}<span>${J.part(id).un}</span></button>`).join('')}</div><small>Bureau : sans carte graphique. Famille : une. Gamer : deux. Une erreur coûte 1,5 seconde.</small><button class="btn lien" data-a="arreter">Arrêter là</button>`;
    pieces();
  }
  function pieces() { const vu = {}; document.querySelectorAll('#boitier .slot').forEach((e) => { const k = e.dataset.k, r = (vu[k] = (vu[k] || 0) + 1); e.classList.toggle('mis', main.pris.filter((x) => x === k).length >= r); }); }
  function tic() {
    if (!main) return; const r = main.fin - performance.now(), c = $('chrono'); if (r <= 0) { finAtelier(); return; } if (c) { c.style.width = `${(r / DUREE) * 100}%`; c.classList.toggle('vite', r < 6000); } main.raf = requestAnimationFrame(tic);
  }
  function finAtelier() { if (!main) return; cancelAnimationFrame(main.raf); const n = main.n; main = null; J.coupDeMain(S, n); son(n ? 'gagne' : 'non', 30); toast(n >= 10 ? 'Mains en or ! Quelle cadence' : n ? `${n} PC montés de vos mains` : 'Les tournevis, ce n’est pas votre truc'); rendre(); }

  // --- Cartes à glisser
  function glisser(c) {
    let x0 = null, dx = 0; const o = c.querySelector('.o'), x = c.querySelector('.x');
    const pose = () => { c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; o.style.opacity = Math.max(0, Math.min(1, dx / 90)); x.style.opacity = Math.max(0, Math.min(1, -dx / 90)); };
    c.addEventListener('pointerdown', (e) => { x0 = e.clientX; c.style.transition = 'none'; c.style.animation = 'none'; try { c.setPointerCapture(e.pointerId); } catch (err) { /* sans capture */ } });
    c.addEventListener('pointermove', (e) => { if (x0 !== null) { dx = e.clientX - x0; pose(); } });
    const lacher = () => { if (x0 === null) return; x0 = null; if (Math.abs(dx) > 95) partir(dx > 0); else { c.style.transition = 'transform .2s'; dx = 0; pose(); } };
    c.addEventListener('pointerup', lacher); c.addEventListener('pointercancel', () => { dx = 0; lacher(); });
  }
  let occupe = false;
  function partir(oui) {
    if (occupe || !J.offre(S)) return; occupe = true; const c = $('offre');
    son(oui ? 'oui' : 'non', oui ? [10, 30, 20] : 8);
    if (c) { c.style.animation = 'none'; c.style.transition = 'transform .24s ease-in'; c.querySelector(oui ? '.o' : '.x').style.opacity = 1; void c.offsetWidth; c.style.transform = `translateX(${oui ? 130 : -130}%) rotate(${oui ? 16 : -16}deg)`; }
    setTimeout(() => { J.repondre(S, oui); occupe = false; rendre(); }, calme() ? 0 : 230);
  }
  document.addEventListener('keydown', (e) => { if (!S || accueil || feuille || S.phase !== 'ventes' || !S.offres) return; if (e.key === 'ArrowRight') partir(true); if (e.key === 'ArrowLeft') partir(false); });

  // --- Actions
  const jourLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function demarrer(graine, niv, jour) { G.prefs.nom = ($('nom') ? $('nom').value : G.prefs.nom).trim(); S = J.creer(G.prefs.nom || 'Garage Micro', graine, niv); S.jour = jour || null; accueil = false; confirmer = false; cad = 'norm'; plan = null; main = null; dernier = ''; rendre(); if (G.vu !== 2) { G.vu = 2; ouvrir('aide'); } }
  const A = {
    niveau(v) { G.prefs.nom = $('nom').value; G.prefs.niv = v; rendre(); },
    nouveau() { G.prefs.nom = $('nom').value; if (S && S.fin !== 'faillite' && !confirmer) { confirmer = true; rendre(); return; } demarrer((Math.random() * 2 ** 31) | 0, G.prefs.niv); },
    jour() { G.prefs.nom = $('nom').value; if (S && S.fin !== 'faillite' && !confirmer) { confirmer = true; rendre(); toast('Votre partie en cours sera effacée. Touchez encore pour confirmer.'); return; } const j = jourLocal(); toast('Même marché pour tout le monde aujourd’hui, en mode Patron'); demarrer(+j.replace(/-/g, ''), 'patron', j); },
    reprendre() { accueil = false; confirmer = false; rendre(); if (G.vu !== 2) { G.vu = 2; ouvrir('aide'); } }, accueil() { arreter(); if ($('feuille').open) $('feuille').close(); accueil = true; confirmer = false; main = null; rendre(); },
    bourse() { ouvrir('bourse'); }, contrats() { ouvrir('contrats'); }, conseil() { ouvrir('conseil'); }, banque() { ouvrir('banque'); }, menu() { ouvrir('menu'); }, aide() { if (accueil && $('nom')) G.prefs.nom = $('nom').value; ouvrir('aide'); }, fermer() { $('feuille').close(); },
    pref(v, n) { G.prefs[v] = !!n; sauver(); dessinerFeuille(); },
    plus(v) { if (J.embaucher(S, v)) son('clic', 8); rendre(); }, moins(v) { if (J.licencier(S, v)) son('clic'); rendre(); }, ameli(v) { if (J.ameliorer(S, v)) { son('oui', 15); toast(`${J.AMELIS.find((a) => a.id === v).nom} : installé`); } rendre(); },
    signer(v, n) { if (J.signer(S, +v, !!n)) { son(n ? 'oui' : 'non', 15); toast(n ? 'Contrat signé. Ne le ratez pas.' : 'Contrat refusé'); } rendre(); }, livrer(v) { if (J.livrer(S, +v, 9999)) { son('oui', [10, 30, 20]); } rendre(); },
    achats() { J.versAchats(S); son('page'); rendre(); }, lancer, pause() { arreter(); rendre(); }, passer() { arreter(); while (!J.encherefinie(S) && !J.auPlancher(S)) J.battre(S); rendre(); }, clore() { J.cloreEnchere(S); A.suite(); }, suite() { J.fermerEnchere(S); plan = null; son('page'); rendre(); },
    qte(v) { G.prefs.q = +v; document.querySelectorAll('[data-a=qte]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === G.prefs.q)); majEnchere(); sauver(); },
    acheter() { const a = S.auc, p = a.prix / a.ref, n = J.acheter(S, quantite()); if (!n) return; son('achat', 14); if (p <= 0.8 && !J.auPlancher(S)) toast('Quelle affaire !'); if (J.encherefinie(S)) { arreter(); rendre(); } else { majEnchere(); sauver(); } },
    cadence(v) { cad = v; plan = null; son('clic'); rendre(); }, auto() { plan = null; son('clic'); rendre(); }, faire(v, n) { const c = J.capacite(S, J.CADENCES.find((x) => x.id === cad)), k = plan[v] + +n; if (k >= 0 && J.taille(plan) + +n <= c) { plan[v] = k; son('clic', 6); } rendre(); },
    produire() { const n = J.produire(S, plan, cad); if (n < 0) return; son('page', 15); plan = null; rendre(); },
    atelier() { main = { n: 0, vus: 0, bacs: ['cpu', 'mb', 'gpu', 'ecr'], fin: performance.now() + DUREE }; nouveauPC(); rendre(); main.raf = requestAnimationFrame(tic); $('main').scrollTop = 0; }, arreter() { finAtelier(); },
    piece(id) {
      if (!main || main.pause) return; const b = $('bac-' + id), voulu = main.m.p[id];
      if (main.pris.filter((x) => x === id).length >= voulu) { main.fin -= 1500; son('non', 40); b.classList.remove('faux'); void b.offsetWidth; b.classList.add('faux'); return; }
      main.pris.push(id); son('pose', 8); pieces();
      if (main.pris.length === Object.values(main.m.p).reduce((a, x) => a + x, 0)) { main.n += main.or ? 2 : 1; $('monte').textContent = main.n; son('oui', 14); $('boitier').classList.add('part'); main.pause = true; setTimeout(() => { if (!main) return; main.pause = false; nouveauPC(); dessinerAtelier(); }, calme() ? 60 : 230); }
    },
    ventes() { J.versVentes(S); son('page'); rendre(); }, pub(v) { if (J.lancerPub(S, v)) son('oui'); rendre(); }, recevoir() { J.ouvrirVentes(S); son('page'); rendre(); },
    oui() { partir(true); }, non() { partir(false); },
    nego() { if (occupe) return; const r = J.negocier(S); if (r === null) return; son(r ? 'achat' : 'perdu', r ? 14 : 40); toast(r ? 'Accepté : +8 % par PC' : 'Le client est parti vexé'); rendre(); },
    cloturer() { J.cloturer(S); if (S.fin) { G.rec = Math.max(G.rec, S.fin === 'faillite' ? 0 : J.score(S)); if (S.jour && S.mois === 12) G.jours = { [S.jour]: J.score(S) }; } son(S.fin === 'faillite' ? 'perdu' : S.fin || S.resultat > 0 ? 'gagne' : 'non', S.fin ? [40, 60, 80] : 0); rendre(); },
    journal() { J.versJournal(S); son('page'); rendre(); }, choisir(v) { const r = J.choisir(S, v); if (r) son(r.ok ? 'oui' : 'perdu', 20); rendre(); }, mois() { J.moisSuivant(S); son('page'); rendre(); if (S.mois === 3) toast('Le PC Gamer arrive au catalogue'); }, continuer() { J.continuer(S); rendre(); },
    emprunter(v) { J.emprunter(S, +v); son('achat'); rendre(); }, rembourser(v) { J.rembourser(S, +v); son('clic'); rendre(); }, assurer(v) { J.assurer(S, v); son('clic'); rendre(); },
    titre(v) { titre = v || null; sur = null; son('clic'); dessinerFeuille(); }, ntitre(v) { nTitre = +v; dessinerFeuille(); },
    investir() { const n = J.acheterTitre(S, titre, nTitre || J.maxAchat(S, titre)); if (n) son('achat', 10); sur = null; rendre(); }, vendre() { const n = J.vendreTitre(S, titre, nTitre || 99999); if (n) son('clic', 10); sur = null; rendre(); },
    opa(v) { if (sur !== 'opa' + v) { sur = 'opa' + v; dessinerFeuille(); return; } if (J.lancerOPA(S, +v)) { son('gagne', [30, 40, 60]); toast(`${S.rivaux[v].nom} rejoint votre groupe. La rumeur fait grimper les autres actions.`); } sur = null; rendre(); },
    copier() { const t = `Beige & Cie${S.jour ? `, défi du ${S.jour.split('-').reverse().join('/')}` : ''} : ${nb(J.score(S))} points, ${J.filiales(S)} rachats et ${pc(J.partGroupe(S))} du marché en ${S.mois} mois.`; const non = () => toast(t); try { navigator.clipboard.writeText(t).then(() => toast('Résultat copié'), non); } catch (e) { non(); } },
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a === 'piece' && e.detail) return; /* déjà traité au toucher */ const f = A[b.dataset.a]; if (f) f(b.dataset.v, b.dataset.n); });
  // L'atelier réagit dès le toucher ; les boutons + et − se répètent si on reste appuyé
  let rep = 0; const lacherRep = () => { clearTimeout(rep); clearInterval(rep); rep = 0; };
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const k = b.dataset.a; if (k === 'piece') { A.piece(b.dataset.v); return; }
    if (['plus', 'moins', 'faire'].includes(k)) { lacherRep(); const v = b.dataset.v, n = b.dataset.n; rep = setTimeout(() => { rep = setInterval(() => A[k](v, n), 110); }, 450); }
  });
  for (const x of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(x, lacherRep);

  // --- Démarrage ; claude.hot garde la partie si la page est mise à jour pendant qu'on joue
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ S, G, accueil }));
  const boot = (d) => { if (d && d.S) { lire(d); accueil = S ? d.accueil : true; } rendre(); };
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
  window.__jeu = () => S;
}
