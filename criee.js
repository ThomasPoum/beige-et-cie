// La Criée : séance de bourse en direct. Une dépêche tombe, un compte à rebours tourne, puis le prix réagit.
{
  const X = window.App, { E, A, J, D, $, eu, sg, nb, pl, pc, esc, COUL } = X;
  let vu = 2, horloge = 0, pause = false, lecon = 0, marques = [], alerte = null;
  const S = () => X.S, id = (i) => 'r' + i, nom = (i) => S().rivaux[i].nom, pct = (i) => (S().titres[id(i)] || 0) / 10, prix = (i) => J.cours(S(), id(i)) * 10;
  const visible = (d, k) => !X.coop || X.coop.voitDepeche(k) || S().seance.tic > d.t + J.DELAI; // en coop, la dépêche n'apparaît d'abord que chez un joueur
  const active = () => { const e = S().seance; if (!e || e.fini) return null; for (let k = e.dep.length; k--;) { const d = e.dep[k]; if (e.tic >= d.t && e.tic <= d.t + J.DELAI + 9 && visible(d, k)) return { d, k }; } return null; };
  const jauge = (i) => { const p = pct(i); return `<div class="barre seuil grand"><i style="width:${(p / 45) * 100}%;background:${COUL[i + 1]}"></i><em style="left:${(25 / 45) * 100}%"></em></div>`; };
  const but = (i) => { const p = pct(i); return p >= 25 ? `Vous possédez <b>${pc(p)}</b> de ${nom(i)} : <b class="bien">rachat possible</b>` : `Vous possédez <b>${pc(p)}</b> de ${nom(i)}. Encore <b>${pc(25 - p)}</b> pour pouvoir le racheter`; };

  function courbe(i) {
    const e = S().seance, P = e.pts[i], W = 360, H = 170, q = S().titres[id(i)] || 0, paye = q ? S().achatTitres[id(i)] / q : 0, tous = paye ? [...P, paye] : P, mi = Math.min(...tous) * 0.985, mx = Math.max(...tous) * 1.015, x = (t) => 6 + (t / J.TICS) * (W - 12), y = (v) => H - 8 - ((v - mi) / (mx - mi)) * (H - 22), pts = P.map((v, t) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`), haut = P[P.length - 1] >= P[0], c = haut ? '#4be3a0' : '#ff8f73';
    const eps = e.dep.map((d, k) => (d.i === i && e.tic >= d.t && visible(d, k) ? `<path d="M${x(d.t)} 6V${H}" stroke="#ffffff50" stroke-width="2" stroke-dasharray="3 4"/><circle cx="${x(d.t)}" cy="9" r="7" fill="#ffc531"/><path d="M${x(d.t) - 4} ${d.h ? 11 : 7}h8l-4 ${d.h ? -6 : 6}z" fill="#1b2233"/>` : '')).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="graphe" aria-hidden="true"><path d="M${pts[0]}L${pts.join('L')}L${x(P.length - 1)},${H}L${x(0)},${H}Z" fill="${c}" opacity=".16"/>${eps}${paye ? `<path d="M6 ${y(paye)}H${W - 6}" stroke="#fff" stroke-width="2" stroke-dasharray="7 5"/><text x="10" y="${y(paye) - 6}" fill="#fff" font-size="13" font-weight="700">votre prix moyen</text>` : ''}<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${marques.filter((m) => m.i === i).map((m) => `<circle cx="${x(m.t)}" cy="${y(m.c)}" r="6" fill="${m.a ? '#f26a21' : '#fff'}" stroke="#08262a" stroke-width="2"/>`).join('')}<circle cx="${x(P.length - 1)}" cy="${y(P[P.length - 1])}" r="7" fill="#fff"/></svg>`;
  }
  function depeche() {
    const a = active(), e = S().seance; if (!a) return `<div class="dep vide">${e.tic < e.dep[0].t ? 'En attente de la première dépêche…' : 'Le marché est calme. Restez attentif.'}</div>`;
    const { d, k } = a, r = d.t + J.DELAI - e.tic, secret = X.coop && X.coop.voitDepeche(k) && r > 0;
    return `<div class="dep ${d.h ? 'h' : 'b'}" ${d.i !== vu ? `data-a="voir" data-v="${d.i}"` : ''}><div class="logo2" style="background:${COUL[d.i + 1]}">${D.GENS[id(d.i)]}</div><div class="g"><small>${d.sur ? 'Officiel, sûr' : 'Rumeur, 7 chances sur 10'}${secret ? ' · vous êtes le seul à la voir, criez !' : ''}</small><b>${nom(d.i)} ${d.x}</b><div class="rebours"><i style="width:${Math.max(0, Math.min(1, r / J.DELAI)) * 100}%"></i></div></div><div class="fl">${d.h ? '▲' : '▼'}<small>${r > 0 ? 'bientôt' : 'en cours'}</small></div></div>`;
  }
  const LECONS = [['Voici le prix de 1 % de Dupond', 'Il bouge un peu tout le temps. Ce qui compte, ce sont les dépêches.'], ['Mauvaise nouvelle : le prix va baisser', 'N’achetez pas maintenant. Laissez-le tomber, puis achetez moins cher.'], ['Le prix est bas : achetez !', 'Restez appuyé sur Acheter. Votre but : 25 % de l’entreprise, en plusieurs mois.'], ['Bonne nouvelle : le prix va monter', 'Vos parts prendront de la valeur. Gardez-les pour racheter Dupond.']];

  E.bourse = () => {
    const s = S(), e = s.seance, L = J.cotees(s);
    if (!e) {
      vu = L.includes(vu) ? vu : L[0];
      return [`<section class="scene criee"><h2 style="font-size:30px">La Criée</h2><p>30 secondes de bourse en direct, une fois par mois.</p><div class="pastilles">${L.map((i) => `<div class="past"><div class="logo2" style="background:${COUL[i + 1]}">${D.GENS[id(i)]}</div><b>${nom(i)}</b><small>${eu(prix(i))} le 1 %</small></div>`).join('')}</div></section>
        <div class="pan"><h2>${s.mois === 2 ? 'Votre première séance' : 'Le but : 25 % d’un concurrent'}</h2><div class="regles"><div><b>1</b><p>Une <b>dépêche</b> annonce si une entreprise va monter ▲ ou baisser ▼.</p></div><div><b>2</b><p>Vous avez <b>3 secondes</b> avant que le prix bouge.</p></div><div><b>3</b><p><b>Achetez avant une hausse</b>, vendez avant une baisse.</p></div></div>
        ${L.map((i) => `<div class="carte pile"><p>${but(i)}</p>${jauge(i)}${J.peutOPA(s, i) ? `<button class="btn b2" data-a="bourse">Voir le rachat, ${eu(J.prixOPA(s, i))}</button>` : ''}</div>`).join('')}<small>En caisse : ${eu(s.cash)}. Gardez de quoi acheter vos pièces, environ ${eu(J.PARTS.reduce((t, p) => t + Math.max(0, J.besoin(s, p.id) - s.stock[p.id]) * J.tarif(s, p.id), 0))}.</small></div>`,
        `<button class="btn" data-a="seance">Ouvrir la séance</button>${X.coop ? '' : '<button class="btn lien" data-a="equipe">Passer ce mois-ci</button>'}`];
    }
    if (e.fini) {
      return [`<section class="scene res"><small style="color:#fff">Clôture de la Criée</small><div class="prix">${sg(e.gain)}</div><p>gagnés ou perdus sur vos parts pendant la séance</p>${e.flair ? `<p><b>Flair : ${pl(e.flair, 'bonne réaction')} sur ${e.dep.length}</b></p>`.replace('réactions', 'réactions').replace('bonne ré', e.flair > 1 ? 'bonnes ré' : 'bonne ré') : ''}</section>
        <div class="pan"><h2>Ce qui s’est passé</h2><div class="pile">${e.dep.map((d) => { const P = e.pts[d.i], a = P[Math.min(P.length - 1, d.t + J.DELAI)], b = P[Math.min(P.length - 1, d.t + J.DELAI + 9)], v = Math.round((b / a - 1) * 100), vrai = v >= 0 === d.h; return `<div class="carte lig"><div class="logo2" style="background:${COUL[d.i + 1]}">${D.GENS[id(d.i)]}</div><div class="g"><b>${nom(d.i)} ${d.x}</b><small style="display:block">${vrai ? '' : 'Fausse rumeur ! '}${d.ok === true ? '<span class="bien">Bien vu.</span>' : d.ok === false ? '<span class="mal">Mauvaise réaction.</span>' : 'Vous n’étiez pas concerné.'}</small></div><b class="n ${v >= 0 ? 'bien' : 'mal'}">${v >= 0 ? '+' : '−'}${Math.abs(v)} %</b></div>`; }).join('')}</div>
        <h2>Où vous en êtes</h2>${L.map((i) => `<div class="carte pile"><p>${but(i)}</p>${jauge(i)}${J.peutOPA(s, i) ? `<button class="btn b2" data-a="bourse">Voir le rachat, ${eu(J.prixOPA(s, i))}</button>` : ''}</div>`).join('')}</div>`, '<button class="btn" data-a="equipe">Retour au travail</button>'];
    }
    return [`<section class="scene criee" id="live" style="flex:1 0 auto"><div class="temps" style="margin:0 0 10px"><b id="cr-t"></b></div><div id="cr-dep"></div><div class="pastilles" id="cr-p"></div><div id="cr-g"></div><div id="cr-i"></div></section>`,
      `<div class="carte pile" id="cr-but" style="padding:10px 14px"></div><div class="duo"><button class="btn b2 ordre" data-a="part" data-v="-1" id="cr-v"></button><button class="btn ordre" data-a="part" data-v="1" id="cr-a"></button></div>`];
  };
  function maj() {
    const s = S(), e = s && s.seance; if (!e || e.fini || !$('cr-g')) return; const L = Object.keys(e.pts).map(Number); if (!L.includes(vu)) vu = L[0];
    $('cr-t').style.width = `${(1 - e.tic / J.TICS) * 100}%`; $('cr-dep').innerHTML = lecon >= 0 && pause ? `<div class="dep lecon"><div class="g"><b>${LECONS[lecon][0]}</b><p>${LECONS[lecon][1]}</p></div><button class="petit" data-a="compris">Compris</button></div>` : depeche();
    $('cr-p').innerHTML = L.map((i) => { const v = (e.pts[i][e.pts[i].length - 1] / e.pts[i][0] - 1) * 100, a = active(), ici = a && a.d.i === i; return `<button class="past ${i === vu ? 'on' : ''} ${ici ? (a.d.h ? 'h' : 'b') : ''}" data-a="voir" data-v="${i}"><div class="logo2" style="background:${COUL[i + 1]}">${D.GENS[id(i)]}</div><b>${nom(i)}</b><small>${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(1).replace('.', ',')} %</small><small>${pc(pct(i))}</small></button>`; }).join('');
    const q = s.titres[id(vu)] || 0, gain = q ? Math.round(q * J.cours(s, id(vu)) - s.achatTitres[id(vu)]) : 0, reste = J.PAR_SEANCE / 10 - (e.pris[id(vu)] || 0) / 10, mx = J.maxAchat(s, id(vu));
    $('cr-g').innerHTML = `<div class="cr-prix"><div><small>1 % de ${nom(vu)}</small><b class="n">${eu(prix(vu))}</b></div>${q ? `<div style="text-align:end"><small>Vos ${pc(q / 10)}</small><b class="n ${gain >= 0 ? 'vert' : 'rouge'}">${sg(gain)}</b></div>` : ''}</div>${courbe(vu)}`;
    $('cr-i').innerHTML = `<div class="flairs">${e.dep.map((d) => `<i class="${d.ok === true ? 'ok' : d.ok === false ? 'ko' : ''}"></i>`).join('')}<span>${e.flair ? `Flair ×${e.flair}` : 'Flair'}</span></div>`;
    $('cr-but').innerHTML = `<p>${but(vu)}</p>${jauge(vu)}`; $('cash').textContent = eu(s.cash); X.compter();
    const a = $('cr-a'), v = $('cr-v'); a.disabled = mx < 10; v.disabled = q < 10; a.innerHTML = mx < 10 ? (reste < 1 ? '10 % achetés,<br>maximum du mois' : s.cash < prix(vu) ? 'Caisse trop juste' : 'Maximum atteint') : `Acheter 1 %<br>${eu(J.devis(s, id(vu), 10))}`; v.innerHTML = q < 10 ? 'Rien à vendre' : `Vendre 1 %<br>${eu(J.devis(s, id(vu), -10))}`;
  }
  function juger() { // a-t-on réagi avant que le prix bouge ? acheter ou garder avant une hausse, vendre ou s'abstenir avant une baisse
    const s = S(), e = s.seance; e.dep.forEach((d) => {
      if (e.tic === d.t) d.q0 = s.titres[id(d.i)] || 0; if (e.tic !== d.t + J.DELAI + 1 || d.ok !== undefined) return; const q = s.titres[id(d.i)] || 0, vraie = d.f > 0;
      if (q > d.q0) d.ok = vraie; else if (q < d.q0) d.ok = !vraie; else if (q > 0 && vraie) d.ok = true; else return;
      if (d.ok) { e.flair = (e.flair || 0) + 1; X.son('achat', 16); } else X.son('non', 30);
    });
  }
  function avancer() { const s = S(), e = s && s.seance; if (!e || e.fini) { stop(); return; } if (pause) return; J.tic(s); juger(); surTic(); }
  function surTic() { // commun au solo, au patron et aux invités
    const s = S(), e = s.seance; if (!e) return; const a = active(), cle = a && a.k + '/' + (e.tic > a.d.t + J.DELAI); if (a && alerte !== cle && e.tic <= a.d.t + J.DELAI) { X.son(a.d.h ? 'oui' : 'perdu', a.d.h ? 25 : [20, 40, 20]); if (!X.coop) vu = a.d.i; } alerte = cle;
    if (!X.coop && s.mois === 2 && !X.G.crieeVue) { const D1 = e.dep[0], D2 = e.dep[1], k = e.tic === 3 ? 0 : e.tic === D1.t + 1 ? 1 : e.tic === D1.t + J.DELAI + 10 ? 2 : D2 && e.tic === D2.t + 1 ? 3 : -1; if (k >= 0) { lecon = k; pause = true; if (k === 3) X.G.crieeVue = 1; } }
    if (e.fini) { stop(); X.son(e.gain >= 0 ? 'gagne' : 'non'); X.rendre(); } else maj();
  }
  function lancer() { stop(); marques = []; alerte = null; pause = false; lecon = 0; horloge = setInterval(() => { if (!document.hidden) avancer(); }, X.G.prefs.calme ? 640 : 420); }
  function stop() { clearInterval(horloge); horloge = 0; pause = false; }
  A.seance = () => { if (!J.ouvrirSeance(S())) return; vu = S().seance.dep[0].i; X.son('page'); lancer(); X.rendre(); }; A.equipe = () => { stop(); J.versEquipe(S()); X.son('page'); X.rendre(); }; A.voir = (v) => { vu = +v; maj(); }; A.compris = () => { pause = false; X.son('clic'); maj(); };
  A.part = (v) => { const s = S(), e = s.seance; if (!e || e.fini) return; if (pause && lecon !== 2) return; const n = 10 * +v; if (X.coop && !X.coop.hote) { X.coop.agir({ k: 'part', i: vu, n }); X.son('clic', 6); return; } if (ordre(vu, n)) { marques.push({ i: vu, t: e.tic, c: J.cours(s, id(vu)), a: n > 0 }); X.son(n > 0 ? 'achat' : 'clic', 8); maj(); } };
  function ordre(i, n) { const s = S(); return n > 0 ? (J.maxAchat(s, id(i)) >= 10 ? J.acheterTitre(s, id(i), 10) : 0) : J.vendreTitre(s, id(i), 10); }
  // Une séance rechargée est une séance close : pas de seconde chance
  X.apres.push((ph) => { if (ph === 'bourse' && S().seance && !S().seance.fini) { if (!horloge && !X.coop) { J.fermerSeance(S()); X.rendre(); return; } maj(); } });

  X.criee = { stop, lancer, maj, surTic, ordre, avancer, actif: () => !!horloge,
    feuille() { // hors séance : où j'en suis, vendre, racheter
      const s = S(), ouv = J.ouverte(s), libres = s.rivaux.map((_, i) => i);
      return ['Vos parts', `<p>À <b>25 %</b>, vous pouvez racheter l’entreprise entière. Les achats se font pendant <b>la Criée</b>, une fois par mois.</p>${libres.map((i) => { const r = s.rivaux[i], q = s.titres[id(i)] || 0, g = q ? Math.round(q * J.cours(s, id(i)) - s.achatTitres[id(i)]) : 0, px = J.prixOPA(s, i), ok = J.peutOPA(s, i);
        return `<div class="carte pile"><div class="lig"><div class="logo2" style="background:${COUL[i + 1]}">${D.GENS[id(i)]}</div><div class="g"><h3>${r.nom}</h3><small>${r.filiale ? `À vous depuis ${X.mois(r.filiale)}` : `${s.parts ? pc(s.parts[i + 1] || 0) + ' des ventes du secteur' : 'Concurrent'}`}</small></div>${q ? `<div class="cote"><b class="n">${eu(q * J.cours(s, id(i)))}</b><small class="${g >= 0 ? 'bien' : 'mal'}">${sg(g)}</small></div>` : ''}</div>
          ${r.filiale ? `<p class="bien"><b>${J.APPORTS[i]}.</b> Et 12 % de ses ventes chaque mois.</p>` : `${jauge(i)}<p>${but(i)}.</p><small>Le rachat vous apporterait : ${J.APPORTS[i].toLowerCase()}, plus 12 % de ses ventes chaque mois.</small>${ok ? `<button class="btn" data-a="opa" data-v="${i}" ${ouv && s.cash >= px ? '' : 'disabled'}>${X.sur === 'opa' + i ? `Confirmer : ${eu(px)}` : `Racheter ${r.nom}, ${eu(px)}`}</button><small>Prix garanti ce mois-ci${s.cash < px ? `. Il vous manque ${eu(px - s.cash)}` : ''}.</small>` : ''}${q ? `<button class="btn lien" data-a="solder" data-v="${i}" ${ouv ? '' : 'disabled'}>Revendre mes parts, ${eu(J.devis(s, id(i), -q))}</button>` : ''}`}</div>`; }).join('')}`];
    } };
  A.solder = (v) => { J.vendreTitre(S(), id(+v), 9999); X.son('clic', 10); X.rendre(); };
}
