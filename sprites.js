// Dessins SVG du jeu : personnages, pièces, PC, usine. Lumière en haut à gauche.
(function () {
  const svg = (vb, s, c) => `<svg viewBox="${vb}" class="${c || ''}" aria-hidden="true">${s}</svg>`;
  function perso(o) {
    const h = {
      casque: `<path d="M20 28C20 10 60 10 60 28Z" fill="#ffc531"/><path d="M42 13C55 14 60 20 60 28H44Z" fill="#e09a10"/><rect x="15" y="26" width="50" height="5" rx="2.5" fill="#ffd563"/><rect x="36" y="11" width="8" height="15" rx="3" fill="#ffe08a"/>`,
      court: `<path d="M22 30C20 10 34 8 44 10C58 10 60 20 58 30C54 22 48 20 40 21C32 20 26 22 22 30Z" fill="${o.ch}"/>`,
      chignon: `<circle cx="40" cy="9" r="8" fill="${o.ch}"/><path d="M21 36C17 12 32 11 40 11C50 11 63 14 59 36C57 24 50 21 44 20C36 24 26 23 21 36Z" fill="${o.ch}"/>`,
      long: `<path d="M18 54C14 14 28 9 41 9C54 9 66 16 62 54L54 52V26C46 22 34 20 26 28V52Z" fill="${o.ch}"/>`,
      chauve: `<path d="M22 36C19 30 21 24 24 22L25 34ZM58 36C61 30 59 24 56 22L55 34Z" fill="${o.ch}"/>`,
      casquette: `<path d="M22 26C22 9 58 9 58 26Z" fill="${o.ac}"/><path d="M40 24H68C70 29 60 30 40 29Z" fill="${o.ac}"/><path d="M42 13C54 13 58 19 58 26H46Z" fill="#0003"/>`,
    }[o.t || 'court'];
    const v = {
      salopette: `<path d="M27 80V58H53V80Z" fill="#f2a71b"/><path d="M27 58L24 53M53 58L56 53" stroke="#f2a71b" stroke-width="5"/><rect x="34" y="64" width="12" height="9" rx="1" fill="#d98c0c"/>`,
      cravate: `<path d="M32 52L40 62L48 52L44 50H36Z" fill="#fff"/><path d="M38 57H42L44 74L40 79L36 74Z" fill="${o.ac}"/>`,
      gilet: `<path d="M33 52L40 66L47 52L43 50H37Z" fill="#fff"/><path d="M40 66V80" stroke="#0004" stroke-width="1.5"/>`,
      col: `<path d="M30 53L40 64L50 53" fill="none" stroke="#ffffffb0" stroke-width="4"/>`,
    }[o.v || 'col'];
    return svg('0 0 80 80', `<path d="M8 80C8 60 22 53 40 53C58 53 72 60 72 80Z" fill="${o.ht}"/><path d="M46 53C62 54 72 62 72 80H58C58 66 54 58 46 53Z" fill="#0002"/>${v}
      <path d="M33 42H47V54C44 59 36 59 33 54Z" fill="${o.p}"/><path d="M33 47C38 52 44 51 47 47V51C43 54 37 54 33 51Z" fill="#0002"/>
      <rect x="23" y="15" width="34" height="35" rx="15" fill="${o.p}"/><path d="M50 17C56 20 57 26 57 34C57 44 51 50 42 50C50 46 52 34 50 17Z" fill="#00000018"/>
      <circle cx="33.5" cy="33" r="2.4" fill="#221d14"/><circle cx="46.5" cy="33" r="2.4" fill="#221d14"/><path d="M34 41C37 ${o.m === 0 ? 40 : 45} 43 ${o.m === 0 ? 40 : 45} 46 41" fill="none" stroke="#221d14" stroke-width="2" stroke-linecap="round"/>${h}
      ${o.l ? '<g fill="#ffffff55" stroke="#221d14" stroke-width="2"><circle cx="33.5" cy="33" r="6"/><circle cx="46.5" cy="33" r="6"/><path d="M39.5 33H40.5"/></g>' : ''}`, 'perso');
  }
  const P = ['#f3c9a5', '#8d5a3a', '#e0a878', '#f7d7bd', '#b97a50', '#5f3a26'], C = ['#3a2a1e', '#1f1a17', '#a8551f', '#d9a93a', '#6b4a35', '#8b8580'];
  const T = ['court', 'long', 'chignon', 'court', 'chauve', 'long'];
  const equipe = (id, i) => id === 'o' ? perso({ p: P[(i * 5 + 1) % 6], t: 'casque', ht: '#3d63b8', v: 'salopette' })
    : id === 'c' ? perso({ p: P[(i * 5) % 6], ch: C[(i * 5) % 6], t: T[i % 6], ht: '#2b3550', v: 'cravate', ac: '#e2401f' })
    : id === 'r' ? perso({ p: P[(i * 5 + 2) % 6], ch: C[(i * 3 + 5) % 6], t: T[(i * 2 + 1) % 6], ht: '#f3efe6', v: 'cravate', ac: '#0e8f98', l: 1 })
    : perso({ p: P[(i * 5 + 3) % 6], ch: C[(i + 4) % 6], t: T[(i + 2) % 6], ht: '#7c5a3c', v: 'gilet', l: 1 });
  const GENS = {
    r0: perso({ p: '#f3c9a5', ch: '#d9a93a', t: 'court', ht: '#2f63d8', v: 'cravate', ac: '#ffc531' }),
    r1: perso({ p: '#8d5a3a', ch: '#1f1a17', t: 'chignon', ht: '#8246b8', v: 'gilet', l: 1 }),
    r2: perso({ p: '#e0a878', ch: '#8b8580', t: 'chauve', ht: '#1c8656', v: 'col', m: 0 }),
    coin: perso({ p: '#f7d7bd', ch: '#a8551f', t: 'long', ht: '#c94f7c', v: 'col' }),
    hyper: perso({ p: '#b97a50', ac: '#e2401f', t: 'casquette', ht: '#ffc531', v: 'col' }),
    ecole: perso({ p: '#8d5a3a', ch: '#8b8580', t: 'court', ht: '#46618c', v: 'cravate', ac: '#1f1a17', l: 1 }),
    data: perso({ p: '#5f3a26', ch: '#1f1a17', t: 'long', ht: '#2f8fe8', v: 'gilet' }),
    labo: perso({ p: '#f3c9a5', ch: '#8b8580', t: 'long', ht: '#f3efe6', v: 'cravate', ac: '#a869de', l: 1 }),
    pro: perso({ p: '#e0a878', ch: '#1f1a17', t: 'court', ht: '#1b2233', v: 'col', l: 1 }),
    conseil: perso({ p: '#e0a878', ch: '#3a2a1e', t: 'chignon', ht: '#e2401f', v: 'gilet', l: 1 }),
  };
  const ecran = (x, y, s, dedans) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M6 0H74C78 0 80 3 80 7V52C80 56 78 58 74 58H6C2 58 0 56 0 52V7C0 3 2 0 6 0Z" fill="#eee3c4"/><path d="M74 0C78 0 80 3 80 7V52C80 56 78 58 74 58H6C3 58 1 57 0 54C40 55 74 52 74 0Z" fill="#c9b98d"/><rect x="7" y="6" width="64" height="43" rx="5" fill="#8d8160"/><rect x="9" y="8" width="60" height="39" rx="6" fill="#12302f"/>${dedans || '<path d="M15 16H42M15 23H54M15 30H36" stroke="#7dffb0" stroke-width="3"/>'}<path d="M12 12C24 8 40 9 52 10C34 16 20 24 13 38Z" fill="#ffffff1c"/><circle cx="66" cy="53" r="1.8" fill="#38d977"/><path d="M28 58H52L56 65H24Z" fill="#c9b98d"/><rect x="18" y="64" width="44" height="5" rx="2.5" fill="#e4d7b2"/></g>`;
  const tour = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect width="34" height="70" rx="3" fill="#eee3c4"/><path d="M34 3V67C34 69 33 70 31 70H27V0H31C33 0 34 1 34 3Z" fill="#c9b98d"/><rect x="4" y="6" width="20" height="7" rx="1" fill="#d8caa0"/><path d="M6 9.5H22" stroke="#6f6549" stroke-width="1.5"/><rect x="4" y="16" width="20" height="7" rx="1" fill="#d8caa0"/><rect x="8" y="19" width="12" height="1.8" fill="#6f6549"/><circle cx="8" cy="32" r="3" fill="#c9b98d" stroke="#8d8160"/><circle cx="20" cy="31" r="1.5" fill="#ff5a36"/><path d="M5 46H23M5 51H23M5 56H23M5 61H23" stroke="#a99c74" stroke-width="2"/></g>`;
  const PIECES = {
    cpu: svg('0 0 64 64', `<g stroke="#d9a93a" stroke-width="3"><path d="M18 6V58M27 6V58M37 6V58M46 6V58M6 18H58M6 27H58M6 37H58M6 46H58"/></g><rect x="12" y="12" width="40" height="40" rx="3" fill="#3b3a40"/><path d="M52 15V49C52 51 51 52 49 52H15C36 50 50 36 49 12C51 12 52 13 52 15Z" fill="#232228"/><rect x="20" y="20" width="24" height="24" rx="2" fill="#cfd3da"/><path d="M20 44L44 20V42C44 43 43 44 42 44Z" fill="#aab0ba"/><circle cx="16.5" cy="16.5" r="1.6" fill="#ffc531"/>`),
    mb: svg('0 0 64 64', `<rect x="7" y="5" width="50" height="54" rx="3" fill="#1c8656"/><path d="M57 9V56C57 58 56 59 54 59H14C40 56 54 40 53 5C56 5 57 7 57 9Z" fill="#136b43"/><g fill="none" stroke="#7fe0a9" stroke-width="1.5"><path d="M12 38H22L28 32M12 43H25L34 34M32 52V44L40 36"/></g><rect x="13" y="11" width="20" height="20" rx="2" fill="#e9dfc2"/><rect x="17" y="15" width="12" height="12" fill="#3b3a40"/><g fill="#1f1a17"><rect x="38" y="10" width="4" height="24" rx="1"/><rect x="45" y="10" width="4" height="24" rx="1"/></g><g fill="#fff"><rect x="13" y="47" width="16" height="3"/><rect x="13" y="53" width="16" height="3"/></g><circle cx="42" cy="48" r="6" fill="#cfd3da"/><path d="M38 52A6 6 0 0 0 46 44Z" fill="#98a0ac"/>`),
    gpu: svg('0 0 64 64', `<rect x="5" y="8" width="5" height="48" rx="1" fill="#b9bfc9"/><path d="M10 16H58V46H10Z" fill="#c23a5c"/><path d="M58 16V46H22C44 44 56 34 55 16Z" fill="#98264a"/><rect x="16" y="46" width="28" height="6" fill="#ffc531"/><path d="M20 46V52M25 46V52M30 46V52M35 46V52M40 46V52" stroke="#a87710" stroke-width="1.5"/><circle cx="37" cy="31" r="12" fill="#26242b"/><g fill="#6d6a76"><path d="M37 31C35 24 38 21 43 22C43 27 41 29 37 31ZM37 31C44 29 47 32 46 37C41 37 39 35 37 31ZM37 31C39 38 36 41 31 40C31 35 33 33 37 31ZM37 31C30 33 27 30 28 25C33 25 35 27 37 31Z"/></g><circle cx="37" cy="31" r="3" fill="#d8d5df"/><rect x="14" y="21" width="7" height="7" fill="#26242b"/><rect x="14" y="32" width="7" height="7" fill="#26242b"/>`),
    ecr: svg('0 0 64 64', ecran(4, 6, 0.7)),
  };
  const PC = svg('0 0 122 72', ecran(0, 1, 1) + tour(86, 1, 1), 'pc');
  // Les trois modèles : même silhouette, habillage différent
  const nuit = (s) => s.replace(/#eee3c4/g, '#444a5e').replace(/#c9b98d/g, '#2b3042').replace(/#d8caa0/g, '#5d6480').replace(/#a99c74/g, '#ff5a36').replace(/#e4d7b2/g, '#383e52').replace(/#8d8160/g, '#1a1e2b').replace(/#6f6549/g, '#1a1e2b');
  const FOND = {
    bureau: '<rect x="9" y="8" width="60" height="39" rx="6" fill="#dfe7f2"/><path d="M15 15H63V20H15Z" fill="#2f63d8"/><path d="M15 25H63M15 31H63M15 37H63M30 22V42M46 22V42" stroke="#9fb0cc" stroke-width="1.6"/><path d="M31 32H45V37H31Z" fill="#ffc531"/>',
    famille: '<rect x="9" y="8" width="60" height="39" rx="6" fill="#59b7e8"/><circle cx="56" cy="17" r="5" fill="#ffe07a"/><path d="M9 38C22 28 34 30 44 35C54 29 62 31 69 34V41C69 45 67 47 63 47H15C11 47 9 45 9 41Z" fill="#4aa860"/><path d="M27 36V27L35 20L43 27V36Z" fill="#fff"/><path d="M24 28L35 18L46 28" fill="none" stroke="#e2401f" stroke-width="3"/>',
    gamer: '<rect x="9" y="8" width="60" height="39" rx="6" fill="#26103a"/><path d="M9 47L30 24H48L69 47Z" fill="#6b2a78"/><path d="M30 24H48V12H30Z" fill="#ff8a3a"/><path d="M35 24V16H43V24Z" fill="#26103a"/><path d="M39 47V33M33 38H45" stroke="#ffe07a" stroke-width="4"/>',
  };
  const ordi = (id) => { const s = ecran(0, 1, 1, FOND[id]) + tour(86, 1, 1); return svg('0 0 122 72', id === 'gamer' ? nuit(ecran(0, 1, 1, '')) .replace(/<rect x="9" y="8" width="60" height="39" rx="6" fill="#12302f"\/>/, FOND.gamer) + nuit(tour(86, 1, 1)) : s, 'pc'); };
  // Serveurs : une baie de tiroirs à voyants ; la version IA ajoute des ventilateurs et un petit cerveau
  const baie = (ia) => {
    const c1 = ia ? '#3c2f63' : '#444a5e', c2 = ia ? '#281e47' : '#2b3042', v = ia ? '#ff7ad9' : '#7dffb0', L = [0, 1, 2, 3].map((i) => { const y = 7 + i * 15.5; return `<rect x="30" y="${y}" width="62" height="12.5" rx="2" fill="#151926"/><path d="M34 ${y + 4}H58M34 ${y + 8.5}H58" stroke="#5d6480" stroke-width="1.6"/>${ia ? `<circle cx="69" cy="${y + 6.2}" r="4.6" fill="#3a3358" stroke="#a99be0" stroke-width="1.4"/><path d="M66 ${y + 6.2}H72M69 ${y + 3.2}V${y + 9.2}" stroke="#a99be0" stroke-width="1.2"/>` : `<rect x="63" y="${y + 3}" width="13" height="6.5" rx="1" fill="#2f63d8"/>`}<circle cx="82" cy="${y + 6.2}" r="2" fill="${v}"/><circle cx="87.5" cy="${y + 6.2}" r="2" fill="${i % 2 ? '#ffc531' : v}"/>`; }).join('');
    return svg('0 0 122 72', `<rect x="24" y="1" width="74" height="69" rx="4" fill="${c1}"/><path d="M98 5V66C98 69 97 70 94 70H92V1H94C97 1 98 2 98 5Z" fill="${c2}"/>${L}<path d="M28 70H36V72H28ZM86 70H94V72H86Z" fill="#151926"/>${ia ? '<path d="M96 9C96 2 104 0 107 4C112 1 119 5 117 11C122 14 120 22 115 22C113 27 105 27 103 23C96 24 93 16 96 9Z" fill="#ff9ed8" stroke="#281e47" stroke-width="2"/><path d="M107 5V22M101 11C104 11 105 13 104 16M113 10C110 11 110 14 113 16" fill="none" stroke="#c24d95" stroke-width="1.8"/>' : ''}`, 'pc');
  };
  const PCS = { bureau: ordi('bureau'), famille: ordi('famille'), gamer: ordi('gamer'), serveur: baie(false), ia: baie(true) };
  PCS.station = svg('0 0 122 72', nuit(tour(2, 1, 1)) + ecran(40, 1, 1, '<rect x="9" y="8" width="60" height="39" rx="6" fill="#123a5e"/><path d="M18 40L32 16L46 40ZM46 40L56 24L62 40Z" fill="none" stroke="#7fd0ff" stroke-width="2"/><path d="M32 16L38 40" stroke="#7fd0ff" stroke-width="1.4"/>'), 'pc');
  PCS.portable = svg('0 0 122 72', '<path d="M28 4H94C97 4 99 6 99 9V46H23V9C23 6 25 4 28 4Z" fill="#444a5e"/><path d="M94 4C97 4 99 6 99 9V46H92V4Z" fill="#2b3042"/><rect x="30" y="10" width="62" height="31" rx="2" fill="#59b7e8"/><path d="M30 34C42 24 54 28 64 32C74 26 84 28 92 32V41H30Z" fill="#2bb074"/><path d="M23 46H99L113 64C114 67 112 69 109 69H13C10 69 8 67 9 64Z" fill="#5d6480"/><path d="M9 64H113C114 67 112 69 109 69H13C10 69 8 67 9 64Z" fill="#2b3042"/><path d="M30 50H92M27 54H95M24 58H98" stroke="#2b3042" stroke-width="2.4" stroke-dasharray="6 1.6"/><circle cx="61" cy="62.5" r="2.4" fill="#dc3d1c"/>', 'pc');
  PCS.ia2 = baie(true).replace(/#3c2f63/g, '#6b1f3a').replace(/#281e47/g, '#450f24').replace(/#ff7ad9/g, '#ffc531').replace('</svg>', '<path d="M12 20L22 40H16L21 62L3 36H10Z" fill="#ffc531" stroke="#450f24" stroke-width="2"/></svg>');
  const PCKO = svg('0 0 122 72', ecran(0, 1, 1, '<rect x="9" y="8" width="60" height="39" rx="6" fill="#b3241a"/><path d="M39 15V31" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="39" cy="39" r="3.4" fill="#fff"/>') + tour(86, 1, 1), 'pc');
  // Établi : boîtier ouvert, avec un emplacement par pièce du modèle
  const pose = (id, x, y, w, k) => PIECES[id].replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w}" data-k="${k}" `).replace('class=""', 'class="slot"');
  function etabli(m) {
    const sombre = m.id === 'gamer', c1 = sombre ? '#444a5e' : '#eee3c4', c2 = sombre ? '#2b3042' : '#c9b98d';
    let s = `<ellipse cx="160" cy="203" rx="150" ry="9" fill="#0003"/><rect x="22" y="6" width="158" height="194" rx="10" fill="${c1}"/><path d="M180 16V190C180 196 176 200 170 200H160V6H170C176 6 180 10 180 16Z" fill="${c2}"/><rect x="32" y="16" width="126" height="174" rx="6" fill="#262c3d"/><path d="M32 60V22C32 18 34 16 38 16H112Z" fill="#ffffff0d"/>`;
    s += pose('mb', 38, 20, 108, 'mb') + pose('cpu', 50, 32, 46, 'cpu');
    if (m.p.gpu) s += pose('gpu', 34, 118, m.p.gpu > 1 ? 66 : 74, 'gpu'); if (m.p.gpu > 1) s += pose('gpu', 92, 118, 66, 'gpu');
    return svg('0 0 330 214', s + pose('ecr', 190, 58, 132, 'ecr'), 'etabli');
  }
  const USINE = svg('0 0 420 190', `<defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffb968"/><stop offset="1" stop-color="#ffe3a8"/></linearGradient><linearGradient id="vit" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3c0"/><stop offset="1" stop-color="#ffcb52"/></linearGradient></defs>
    <rect width="420" height="190" fill="url(#ciel)"/><circle cx="82" cy="62" r="30" fill="#fff1c4"/><path d="M0 128C40 104 74 112 110 120C160 96 214 104 260 118C310 96 370 100 420 122V190H0Z" fill="#e59a5a"/><path d="M0 146C60 128 120 140 170 142C250 126 330 130 420 146V190H0Z" fill="#c9743f"/>
    <g fill="#fff7e0"><circle cx="292" cy="24" r="12"/><circle cx="310" cy="17" r="15"/><circle cx="332" cy="22" r="11"/><circle cx="352" cy="12" r="9"/></g>
    <path d="M276 160V38H298V160Z" fill="#a8391f"/><path d="M290 38H298V160H290Z" fill="#7f2814"/><path d="M274 34H300V44H274Z" fill="#5d1d0f"/><path d="M312 160V56H332V160Z" fill="#a8391f"/><path d="M325 56H332V160H325Z" fill="#7f2814"/><path d="M310 52H334V61H310Z" fill="#5d1d0f"/>
    <path d="M120 172V98L156 76V98L192 76V98L228 76V98L264 76V98H370V172Z" fill="#d4502d"/><path d="M264 98H370V172H264Z" fill="#b23d1f"/><path d="M120 98L156 76V98ZM156 98L192 76V98ZM192 98L228 76V98ZM228 98L264 76V98Z" fill="#7f2814"/><path d="M128 97L153 82V97ZM164 97L189 82V97ZM200 97L225 82V97ZM236 97L261 82V97Z" fill="#ffd98a"/>
    <g fill="url(#vit)"><rect x="134" y="110" width="22" height="18"/><rect x="162" y="110" width="22" height="18"/><rect x="190" y="110" width="22" height="18"/><rect x="218" y="110" width="22" height="18"/><rect x="278" y="110" width="18" height="18"/><rect x="302" y="110" width="18" height="18"/></g>
    <rect x="334" y="122" width="28" height="50" fill="#5d1d0f"/><path d="M336 128H360M336 135H360M336 142H360M336 149H360M336 156H360M336 163H360" stroke="#8a3a24" stroke-width="2"/><rect x="134" y="138" width="106" height="20" rx="2" fill="#eee3c4"/><path d="M0 170H420V190H0Z" fill="#7a4a30"/><path d="M0 170H420V174H0Z" fill="#94603f"/>`, 'usine');
  GENS.r3 = perso({ p: '#f7d7bd', ch: '#6b4a35', t: 'court', ht: '#0e8f98', v: 'cravate', ac: '#1b2233', l: 1, m: 0 });
  window.Dessins = { PCS, etabli, perso, equipe, GENS, PIECES, PC, PCKO, USINE, ecran, tour, svg };
})();
