// Clique au hasard partout dans des parties avancées, et signale toute erreur : node tests/singe.js [secondes] [dossier]
const { chromium } = require('playwright'), path = require('path'), { Jeu: J } = require('../engine.js'), sec = +process.argv[2] || 40, out = process.argv[3];
function depart(k) { const S = J.creer('Singe & Cie', 40 + k, 'patron'); S.cash = [3e5, 5e6, 4e8, 6e9][k]; S.mois = [2, 9, 24, 40][k]; S.usine = [0, 1, 3, 5][k]; S.limite = 48; S.staff = { o: 6, c: 4, a: 3, r: 3, f: k ? 3 : 0, x: k > 1 ? 4 : 0 }; S.locaux = 8;
  if (k) J.projets(S).forEach((p) => { if (p.req || k > 1 || p.pts < 200) S.rd.su[p.id] = k; if (!/^[mc]_/.test(p.id) && k > 1) S.ameli[p.id] = Math.min(k, J.AMELIS.find((a) => a.id === p.id).niv.length); }); if (k > 1) { S.rivaux[1].filiale = 10; S.rivaux[1].fi = { div: 12, spe: '', pret: 0, reste: 0, puces: false, pieces: false, ouvert: 0 }; S.ia.serv.ia = 400; S.licences.push({ id: 'cpu1', p: 'cpu', nom: 'Processeur Mammouth I', chez: 'Silicor', riv: 30, mode: '', reste: 0, gagne: 0 }); S.titres.f_cpu = 260; S.achatTitres.f_cpu = 1e5; } return S; }
(async () => {
  const b = await chromium.launch(), err = new Set(), vus = new Set(), mois = [];
  await Promise.all([0, 1, 2, 3].map(async (k) => {
    const p = await (await b.newContext({ viewport: { width: 360 + k * 20, height: 680 + k * 50 }, colorScheme: k % 2 ? 'dark' : 'light' })).newPage(); p.on('pageerror', (e) => err.add(`${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
    await p.addInitScript((d) => { window.claude = { hot: { ready: (f) => f(d), snapshot() {} } }; }, { S: depart(k), accueil: false, G: { prefs: { son: false, niv: 'patron', nom: 'x', q: 0 }, tro: {}, rec: 0, jours: {}, vu: 2 } }); await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(300);
    const fin = Date.now() + sec * 1000; let n = 0;
    while (Date.now() < fin) { // l'écran du mois avance, et les feuilles s'ouvrent une fois sur trois
      const r = await p.evaluate(() => { const non = ['accueil', 'nouveau', 'jour', 'exporter', 'importer', 'multi', 'copier', 'tapis', 'pause', 'quitterCoop'], d = document.querySelector('dialog[open]'), L = [...(d || document).querySelectorAll('[data-a]')].filter((e) => !e.disabled && !non.includes(e.dataset.a) && e.offsetParent !== null); if (!L.length) return null;
        let e = L[Math.floor(Math.random() * L.length)]; if (!d && Math.random() < 0.45) e = document.querySelector('#pied .btn:not([disabled])') || e; if (d && Math.random() < 0.06) e = d.querySelector('[data-a=fermer]'); if (!e || non.includes(e.dataset.a)) return null; const k = e.dataset.a; e.click(); const t = document.body.innerText, m = /NaN|undefined|Infinity|\[object/.exec(t); const s = window.__jeu(); return { k, m: m && t.slice(Math.max(0, m.index - 40), m.index + 30), c: Number.isFinite(s.cash), mois: s.mois, large: document.documentElement.scrollWidth > innerWidth + 1 }; }).catch((e) => ({ x: e.message }));
      if (r) { n++; vus.add(r.k); if (r.m) err.add(`texte douteux après « ${r.k} » : ${r.m.replace(/\s+/g, ' ')}`); if (r.c === false) err.add('caisse invalide après ' + r.k); if (r.large) err.add('la page déborde après ' + r.k); if (r.x) err.add(r.x); } await p.waitForTimeout(18);
    }
    mois.push(await p.evaluate(() => window.__jeu().mois)); if (out) await p.screenshot({ path: `${out}/singe-${k}.png` }); mois[mois.length - 1] += ` (${n} clics)`;
  }));
  console.log('mois atteints :', mois.join(', ')); console.log(vus.size, 'actions différentes :', [...vus].sort().join(' ')); console.log(err.size ? 'ERREURS\n' + [...err].slice(0, 15).join('\n') : 'aucune erreur'); await b.close(); process.exit(err.size ? 1 : 0);
})();
