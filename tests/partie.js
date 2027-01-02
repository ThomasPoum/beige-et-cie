// Joue une vraie partie dans Chromium et prend des captures : node tests/partie.js dossier largeur hauteur mois thème
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2] || '.', W = +process.argv[3] || 390, H = +process.argv[4] || 844, MOIS = +process.argv[5] || 2, theme = process.argv[6] || 'light';
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: W, height: H }, colorScheme: theme }), p = await c.newPage(), err = []; p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => err.push(e.message));
  try {
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(400);
    let k = 0; const shot = async (n) => { await p.waitForTimeout(330); await p.screenshot({ path: `${out}/${String(++k).padStart(2, '0')}-${n}.png` });
      const o = await p.evaluate(() => { const r = []; document.querySelectorAll('#app *,dialog[open] *').forEach((e) => { if (e.closest('svg,.colis,.foule,.tapis,.deck,.ico,.nav') || e.matches('.scene,.deck')) return; if (e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).display !== 'inline' && e.clientWidth) r.push((e.className || e.tagName) + ':' + e.textContent.slice(0, 30)); }); return r.slice(0, 4); }); if (o.length) console.log('débordement', n, o); };
    const a = (x, v) => p.locator(`[data-a="${x}"]${v !== undefined ? `[data-v="${v}"]` : ''}:visible`).first(), S = () => p.evaluate(() => window.__jeu());
    await shot('accueil'); await a('nouveau').click(); await a('fermer').click();
    for (let m = 1; m <= MOIS; m++) {
      if (m === 2) { if (await a('signer', 0).count()) { await shot('contrat'); await p.locator('[data-a=signer][data-n="1"]').first().click(); } await a('plus', 'o').click(); await a('plus', 'c').click(); }
      await shot(`m${m}-equipe`); if (m === 1) { await p.evaluate(() => { document.getElementById('main').scrollTop = 420; }); await shot('equipe-bas'); }
      if (m === 1) { await a('bourse').click(); await shot('parts'); await a('fermer').click(); await a('conseil').click(); await a('fermer').click(); await a('labo').click(); await shot('labo'); await a('fermer').click(); }
      await a('plan').click(); await shot(`m${m}-plan`); await a('achats').click(); await a('qte', 0).count();
      for (let e = 0; e < 4; e++) { if (m === 1 && e === 0) await shot('enchere-avant'); if (e === 3) await a('passer').click(); else { if (!(await p.locator('[data-a=lancer]').count())) break; await a('lancer').click(); await p.waitForTimeout(3300); if (e === 0) await a('qte', 0).click(); if (await p.locator('#acheter:enabled').count()) await a('acheter').click(); if (m === 1 && e === 1) await shot('enchere-pendant'); if (await a('passer').count()) await a('passer').click(); }
        await p.waitForTimeout(80); if (await a('clore').count()) { await shot(`plancher-${m}${e}`); if (await p.locator('#acheter:enabled').count()) await a('acheter').click(); if (await a('clore').count()) await a('clore').click(); else await a('suite').click(); } else { if (m === 1) await shot(`vendu-${e}`); await a('suite').click(); } }
      await shot(`m${m}-usine`); await a('faire', 'bureau').count(); await a('produire').click(); await shot(`m${m}-produit`);
      if (await a('tapis').count()) { await a('tapis').click(); await shot('tapis');
        for (let i = 0; i < 9; i++) { // corrige chaque carton en lisant la fiche, comme un joueur
          const f = await p.evaluate(() => { const g = (e) => e.innerHTML, r = [...document.querySelectorAll('.fiche.on svg')].map(g), c = [...document.querySelectorAll('.contenu button')].map((b) => ({ s: b.innerHTML, v: b.dataset.v })), ex = c.find((x) => { const n = c.filter((y) => y.s === x.s).length, m = r.filter((y) => y === x.s.replace(/^<svg[^>]*>|<\/svg>$/g, '')).length; return n > m; }), ma = [...document.querySelectorAll('[data-a=bac]')].find((b) => { const s = b.querySelector('svg').innerHTML; return r.filter((y) => y === s).length > c.filter((y) => y.s.replace(/^<svg[^>]*>|<\/svg>$/g, '') === s).length; }); return { ex: ex && ex.v, ma: ma && ma.dataset.v, or: !!document.querySelector('.carton.or') }; });
          if (f.ex !== undefined) { await a('oter', f.ex).click(); i--; if (i < -12) break; continue; } if (f.ma) { await a('bac', f.ma).click(); i--; continue; } await a('expedier', f.or ? '1' : '').click(); await p.waitForTimeout(330); if (i === 3) await shot('tapis2'); }
        const c = await p.locator('.commande').innerText(); console.log('tapis :', c.replace(/\s+/g, ' ')); await p.waitForFunction(() => !document.getElementById('atelier'), null, { timeout: 32000 }); await shot('tapis-fin'); }
      await a('ventes').click(); await shot(`m${m}-vitrine`); if (await p.locator('[data-a=livrer]:enabled').count()) await a('livrer').click(); await a('recevoir').click(); await shot(`m${m}-offre`);
      let g = 0; while (await p.locator('#offre').count() && g++ < 20) { await a('oui').click(); await p.waitForTimeout(300); }
      await shot(`m${m}-cloture`); await a('cloturer').click(); await p.waitForTimeout(450); await shot(`m${m}-bilan`); await a('journal').click(); await p.waitForTimeout(250); await shot(`m${m}-presse`);
      if (await a('choisir', 'b').count()) await a('choisir', 'b').click(); await a('mois').click(); if (await a('seance').count()) { await shot('criee-avant'); if (m === 1) { await a('seance').click(); let k = 0; for (let z = 0; z < 400; z++) { if (await a('compris').count()) { await shot('lecon' + k++); await a('compris').click({ timeout: 800 }).catch(() => {}); } if (!(await p.locator('#live').count())) break; if (k === 3 && await p.locator('#cr-a:enabled').count()) { await a('part', 1).click({ timeout: 500 }).catch(() => {}); } await p.waitForTimeout(90); if (z === 60) await shot('criee'); } await shot('criee-fin'); } await a('equipe').click(); }
    }
    await p.reload(); await p.waitForTimeout(300); await a('reprendre').click(); const s = await S(); console.log('après rechargement : mois', s.mois, s.phase, 'caisse', s.cash);
  } catch (e) { console.log('ÉCHEC', e.message.slice(0, 300)); await p.screenshot({ path: `${out}/99-echec.png` }); }
  console.log(err.length ? 'ERREURS ' + err.join('\n') : 'aucune erreur'); await b.close();
})();
