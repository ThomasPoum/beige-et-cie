// Moteur de Beige & Cie : règles pures, sans affichage. L'état S est un objet JSON simple.
// Unité interne : le lot de 10. L'interface affiche des PC et des pièces, donc multiplie par 10.
(function (root) {
  const PARTS = [
    { id: 'cpu', nom: 'Processeurs', un: 'processeur', base: 2500, vendeur: 'Silicor' },
    { id: 'mb', nom: 'Cartes mères', un: 'carte mère', base: 2000, vendeur: 'Platinium' },
    { id: 'gpu', nom: 'Cartes graphiques', un: 'carte graphique', base: 1800, vendeur: 'Voxelle' },
    { id: 'ecr', nom: 'Écrans', un: 'écran', base: 2200, vendeur: 'Cathodix' },
  ];
  const JOBS = [
    { id: 'o', nom: 'Ouvriers', un: 'ouvrier', salaire: 4000, par: 3, effet: ['Assemble', 'lots'] },
    { id: 'c', nom: 'Commerciaux', un: 'commercial', salaire: 5000, par: 2, effet: ['Décroche', 'offres'] },
    { id: 'a', nom: 'Comptables', un: 'comptable', salaire: 4500, par: 8, effet: ['Encaisse', 'lots'] },
  ];
  const CADENCES = [
    { id: 'soin', nom: 'Soignée', cap: 0.75, q: 1.1, def: 0.35, txt: '25 % de PC en moins, vendus 10 % plus cher, peu de défauts' },
    { id: 'norm', nom: 'Normale', cap: 1, q: 1, def: 0.5, txt: 'Le rythme habituel' },
    { id: 'fort', nom: 'Forcée', cap: 1.35, q: 0.87, def: 0.65, txt: '35 % de PC en plus, vendus 13 % moins cher, beaucoup de défauts' },
  ];
  // Les modèles : pièces nécessaires, prix de référence du lot, poids habituel dans la demande, mois d'arrivée
  const MODELES = [
    { id: 'bureau', nom: 'Bureau', txt: '0 carte graphique', p: { cpu: 1, mb: 1, gpu: 0, ecr: 1 }, prix: 11200, w: 0.36, des: 1 },
    { id: 'famille', nom: 'Famille', txt: '1 carte graphique', p: { cpu: 1, mb: 1, gpu: 1, ecr: 1 }, prix: 14000, w: 0.4, des: 1 },
    { id: 'gamer', nom: 'Gamer', txt: '2 cartes graphiques', p: { cpu: 1, mb: 1, gpu: 2, ecr: 1 }, prix: 17300, w: 0.24, des: 3 },
  ];
  const PUBS = [
    { id: 'affiche', nom: 'Affichettes', cout: 4000, offres: 1, image: 0, txt: '1 offre de plus ce mois-ci' },
    { id: 'radio', nom: 'Radio locale', cout: 10000, offres: 3, image: 0, txt: '3 offres de plus ce mois-ci' },
    { id: 'tele', nom: 'Spot télé', cout: 24000, offres: 4, image: 3, txt: '4 offres de plus, et prix +8 % pendant 3 mois' },
  ];
  const BUYERS = [
    { id: 'coin', nom: 'Le Micro-Coin', type: 'Petite boutique', q: [1, 3], p: [1.04, 1.24], m: ['famille', 'gamer', 'gamer'] },
    { id: 'hyper', nom: 'Hyper Prix', type: 'Grande surface', q: [4, 8], p: [0.8, 0.98], m: ['famille', 'famille', 'bureau'] },
    { id: 'ecole', nom: 'Écoles & Mairies', type: 'Appel d’offres', q: [2, 5], p: [0.93, 1.12], m: ['bureau', 'bureau', 'famille'] },
  ];
  // Contrats spéciaux : k = taille par rapport à l'usine, d = durée en mois, p = prix par rapport au cours
  const CLIENTS = [
    { nom: 'Mairie de Valmont', qui: 'ecole', m: 'bureau', k: [0.6, 1], d: [2, 3], p: 1.12, x: 'Tous les guichets de la ville à équiper.' },
    { nom: 'Hôtels Bellerive', qui: 'vip', m: 'famille', k: [0.6, 1.1], d: [2, 3], p: 1.14, x: 'Un PC dans chaque hall, de Nice à Brest.' },
    { nom: 'Studio Pixel Noir', qui: 'coin', m: 'gamer', k: [0.4, 0.8], d: [2, 3], p: 1.16, image: 3, x: 'Ils signent « Donjon 3D ». Leur logo sur vos cartons vaut de l’or.' },
    { nom: 'Marine nationale', qui: 'ecole', m: 'famille', k: [0.5, 0.9], d: [3, 4], p: 1.3, q: 1.05, x: 'Matériel embarqué. La qualité est contrôlée à la livraison.' },
    { nom: 'Nordika, Danemark', qui: 'hyper', m: 'bureau', k: [1.3, 2], d: [3, 4], p: 1.06, x: 'Votre premier contrat à l’export, en grand volume.' },
    { nom: 'Télé-Achat 24', qui: 'vip', m: 'famille', k: [0.6, 0.9], d: [1, 1], p: 1.2, x: 'L’émission passe à la fin du mois. Aucun retard possible.' },
    { nom: 'Cybercafés Le Modem', qui: 'coin', m: 'gamer', k: [0.7, 1.2], d: [3, 4], p: 1.1, x: 'Vingt salles ouvrent cette année.' },
  ];
  const AMELIS = [
    { id: 'visseuse', nom: 'Visseuses électriques', cout: 32000, txt: 'Chaque ouvrier assemble 40 PC au lieu de 30' },
    { id: 'robots', nom: 'Chaîne robotisée', cout: 160000, apres: 'visseuse', txt: 'Chaque ouvrier assemble 60 PC' },
    { id: 'banc', nom: 'Banc de test', cout: 22000, txt: 'PC mieux contrôlés, vendus 6 % plus cher' },
    { id: 'site', nom: 'Site web marchand', cout: 18000, txt: '2 offres de plus chaque mois' },
    { id: 'depot', nom: 'Grand entrepôt', cout: 12000, txt: 'Plus de frais de stockage, dépannage moins cher' },
    { id: 'centrale', nom: 'Centrale d’achat', cout: 60000, txt: '8 % de remise sur toutes vos enchères' },
  ];
  const NIVEAUX = [
    { id: 'stage', nom: 'Stagiaire', cash: 110000, cap: -1, agro: 0.94, opa: 0.85, txt: 'Plus d’argent, concurrents timides' },
    { id: 'patron', nom: 'Patron', cash: 80000, cap: 0, agro: 1, opa: 1, txt: 'Le bon équilibre' },
    { id: 'requin', nom: 'Requin', cash: 65000, cap: 1, agro: 1.07, opa: 1.35, txt: 'Peu d’argent, rachats hors de prix' },
  ];
  // Seuls les concurrents sont cotés : leurs actions servent à les racheter. 1 % d'une entreprise = 10 actions
  const TITRES = [
    { id: 'r0', nom: 'Nova PC', c: 270, quoi: 'Concurrent', pourquoi: 'Monte quand Nova PC tourne à plein régime, baisse quand elle manque de pièces.' },
    { id: 'r1', nom: 'Kilobit', c: 310, quoi: 'Concurrent', pourquoi: 'Monte quand Kilobit tourne à plein régime, baisse quand elle manque de pièces.' },
    { id: 'r2', nom: 'Dupond', c: 230, quoi: 'Concurrent', pourquoi: 'Monte quand Dupond tourne à plein régime, baisse quand elle manque de pièces.' },
    { id: 'r3', nom: 'Titan', c: 620, quoi: 'Concurrent américain', pourquoi: 'Le géant du secteur. Cher, mais c’est le dernier obstacle.' },
  ];
  // sin : sinistre couvert par l'assurance ; m : prix des pièces, dem : nombre d'offres, prix : prix de vente, cap : usine, cash : effet immédiat
  const NEWS = [
    { t: 'Séisme : les usines de puces à l’arrêt', x: 'Les processeurs vont se faire rares. Les prix grimpent dès ce mois-ci.', m: { cpu: 1.4 } },
    { t: 'Surproduction d’écrans en Asie', x: 'Des cargos entiers d’écrans arrivent au port. Les prix s’effondrent.', m: { ecr: 0.65 } },
    { t: 'Le jeu « Donjon 3D » fait un carton', x: 'Tous les joueurs veulent une carte graphique. Les PC Gamer s’arrachent, et les cartes coûtent plus cher.', m: { gpu: 1.35 }, w: { gamer: 2 } },
    { t: 'Rentrée : les écoles s’équipent', x: 'Les commandes publiques affluent, surtout pour des PC Bureau.', dem: 1.3, w: { bureau: 1.9 } },
    { t: 'Grève des transports', x: 'Les ouvriers arrivent en retard. L’usine tournera au ralenti ce mois-ci.', cap: 0.7 },
    { t: 'Un nouveau système sort en magasin', x: 'Il réclame des machines neuves. La demande explose et les prix suivent.', dem: 1.25, prix: 1.08 },
    { t: 'Les ménages serrent la ceinture', x: 'Moins d’acheteurs, et ils négocient dur. Mieux vaut éviter les stocks.', dem: 0.75, prix: 0.93 },
    { t: 'Guerre des prix sur les cartes mères', x: 'Deux fabricants se livrent bataille. C’est le moment de remplir l’entrepôt.', m: { mb: 0.65 } },
    { t: 'Incendie chez un fabricant de cartes', x: 'Cartes mères et cartes graphiques coûteront plus cher.', m: { mb: 1.25, gpu: 1.25 } },
    { t: 'Subvention pour les PME', x: 'La région soutient l’assemblage local : 12 000 € sont versés sur votre compte.', cash: 12000 },
    { t: 'Contrôle fiscal surprise', x: 'Une erreur de déclaration vous coûte 8 000 €. Le comptable s’excuse.', cash: -8000 },
    { t: 'Salon de la micro à Paris', x: 'Votre stand attire du monde. Les acheteurs seront plus nombreux.', dem: 1.3 },
    { t: 'Le cours des puces retombe', x: 'Toutes les pièces sont un peu moins chères ce mois-ci.', m: { cpu: 0.85, mb: 0.85, gpu: 0.85, ecr: 0.85 } },
    { t: 'Cambriolage dans la zone industrielle', x: 'Votre entrepôt a été visité cette nuit. Le préjudice est estimé à 16 000 €.', sin: 16000 },
    { t: 'Dégât des eaux à l’atelier', x: 'Une canalisation a lâché au-dessus des établis. La facture s’élève à 11 000 €.', sin: 11000 },
    { t: 'Internet entre dans les salons', x: 'Toutes les familles veulent se connecter. Le PC Famille devient le cadeau de l’année.', dem: 1.15, w: { famille: 1.7 } },
    { t: 'Un mois sans histoire', x: 'Le marché est calme. Les affaires suivent leur cours.' },
  ];
  const TITAN = { t: 'L’américain Titan débarque en Europe', x: 'Le numéro un mondial ouvre une usine géante à Rotterdam. Il a de l’argent, et il veut votre place.' };
  // Ce que chaque rachat apporte au groupe
  const APPORTS = ['Son réseau commercial : 3 offres de plus par mois', 'Son usine : 20 % de capacité en plus', 'Son grossiste : dépannage au prix du cours', 'Plus personne ne vous résiste'];
  // Défi du mois : une prime si l'objectif est atteint à la clôture
  const DEFIS = [ // u = 10 : compté en lots, affiché en PC
    { id: 'affaire', u: 10, t: () => 'Achetez 60 pièces au moins 15 % sous le cours', but: () => 6, prime: 4000 },
    { id: 'nego', t: () => 'Réussissez 2 négociations', but: () => 2, prime: 5000 },
    { id: 'main', t: () => 'Contrôlez 12 cartons sans défaut à l’usine', but: () => 12, prime: 4000 },
    { id: 'marge', u: 10, t: () => 'Vendez 40 PC avec au moins 20 % de marge', but: () => 4, prime: 5000 },
    { id: 'vide', t: () => 'Finissez le mois sans PC en stock', but: () => 1, prime: 4000 },
    { id: 'volume', u: 10, t: (S) => `Vendez ${S.defi.but * 10} PC ce mois-ci`, but: (S) => Math.max(6, Math.round(capacite(S) * 0.95)), prime: 5000 },
  ];
  // Dilemmes : p = chance de réussite ; e = effet si ça passe, ko = effet sinon
  const DILEMMES = [
    { t: 'Des pièces tombées du camion', x: 'Un inconnu propose 30 pièces de chaque sorte pour 14 000 €. Il n’a pas de facture.', a: { l: 'Acheter, 14 000 €', cout: 14000, p: 0.65, e: { pieces: 3 }, m: 'Tout fonctionne. Vos étagères sont pleines.', ko: { cash: -5000 }, mko: 'La police saisit tout, et l’amende s’ajoute.' }, b: { l: 'Refuser poliment', m: 'Vous dormirez mieux.' } },
    { t: 'Votre meilleure ouvrière veut une prime', x: 'Elle assemble deux fois plus vite que les autres, et elle le sait.', a: { l: 'Prime de 5 000 €', cout: 5000, e: { cap: 1.2 }, m: 'L’atelier est motivé : production +20 % ce mois-ci.' }, b: { l: 'Dire non', p: 0.5, m: 'Elle râle, mais elle reste concentrée.', ko: { cap: 0.85 }, mko: 'L’ambiance plonge : production −15 % ce mois-ci.' } },
    { t: 'La télé veut filmer l’atelier', x: 'Une émission sur les métiers d’avenir. Le tournage prendrait deux jours.', a: { l: 'Ouvrir les portes', p: 0.7, e: { image: 2 }, m: 'Superbe reportage : prix +8 % pendant 2 mois.', ko: { cap: 0.85 }, mko: 'Les projecteurs font sauter les plombs : production −15 %.' }, b: { l: 'Décliner', m: 'L’équipe reste au travail.' } },
    { t: 'Un déjeuner très discret', x: 'Nova PC suggère que tout le monde augmente ses prix en même temps.', a: { l: 'Accepter l’entente', p: 0.5, e: { prix: 1.12 }, m: 'Les prix montent de 12 % ce mois-ci. Chut.', ko: { cash: -15000 }, mko: 'La concurrence veille : 15 000 € d’amende.' }, b: { l: 'Tout raconter à la presse', e: { image: 1 }, m: 'Les clients saluent votre honnêteté : prix +8 % ce mois-ci.' } },
    { t: 'Le neveu du maire cherche un stage', x: 'Il est très motivé, mais il n’a jamais tenu un tournevis.', a: { l: 'Le prendre', p: 0.55, e: { dem: 1.25 }, m: 'Le maire est ravi : plus d’offres ce mois-ci.', ko: { cash: -3500 }, mko: 'Il a branché le 220 sur la carte mère. 3 500 € de casse.' }, b: { l: 'Pas cette année', m: 'Il ira chez un concurrent. Bon courage à eux.' } },
    { t: 'Un éditeur brade ses jeux', x: 'Et si chaque PC était vendu avec « Donjon 3D » dans le carton ?', a: { l: 'Offrir le jeu, 6 000 €', cout: 6000, e: { dem: 1.3 }, m: 'Les clients adorent : plus d’offres ce mois-ci.' }, b: { l: 'Rester sobre', m: 'Un PC, c’est sérieux.' } },
    { t: 'Le collège manque d’ordinateurs', x: 'La principale demande un coup de main pour équiper une classe.', a: { l: 'Financer, 8 000 €', cout: 8000, e: { image: 3 }, m: 'Belle photo dans le journal : prix +8 % pendant 3 mois.' }, b: { l: 'S’excuser', m: 'Elle comprend, un peu déçue.' } },
    { t: 'La cafetière a rendu l’âme', x: 'L’atelier entier vous regarde en silence.', a: { l: 'Machine à expresso, 2 500 €', cout: 2500, e: { cap: 1.15 }, m: 'Cadence infernale : production +15 % ce mois-ci.' }, b: { l: 'Du café soluble', p: 0.4, m: 'Ils s’y font.', ko: { cap: 0.9 }, mko: 'Tout le monde bâille : production −10 % ce mois-ci.' } },
  ];
  const LOYER_LOT = 700, LOYER = 6000, STOCKAGE = 300, IMPOT = 0.2, ASSURANCE = 1200, FRAIS = 0.01, CAPITAL = 1000, PRIME = 1.3, SEUIL = 0.25, PLAFOND = 0.45, PAR_SEANCE = 100, DIVIDENDE = 0.12, TAUX = 0.02, MAX_PRET = 100000, DECOUVERT = -15000;
  const EMBAUCHE = 1500, DEPANNAGE = 1.5, STEPS = 36, HAUT = 1.6, PLANCHER = 0.7, MAXSTAFF = 30, MOIS_TITAN = 8;
  const PHASES = ['embauche', 'achats', 'production', 'ventes', 'bilan', 'journal', 'bourse'];

  const rnd = (S) => { // mulberry32, graine rangée dans l'état
    S.seed = (S.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(S.seed ^ (S.seed >>> 15), 1 | S.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (S, a, b) => a + rnd(S) * (b - a);
  const int = (S, a, b) => Math.floor(between(S, a, b + 1));
  const r100 = (n) => Math.round(n / 100) * 100;
  const part = (id) => PARTS.find((p) => p.id === id);
  const mod = (S, id) => (S.news.m && S.news.m[id]) || 1;
  const tarif = (S, id) => part(id).base * mod(S, id);

  function creer(nom, seed, niveau) {
    const N = NIVEAUX.find((n) => n.id === niveau) || NIVEAUX[1];
    const S = {
      v: 3, seed: seed | 0, nom: nom || 'Garage Micro', mois: 1, limite: 12, phase: 'embauche',
      niveau: N.id, cash: N.cash, pret: 0, creances: 0, staff: { o: 2, c: 1, a: 1 },
      stock: { cpu: 2, mb: 2, gpu: 2, ecr: 2 }, val: { cpu: 5000, mb: 4000, gpu: 3600, ecr: 4400 },
      pcs: { bureau: 0, famille: 0, gamer: 0 }, pv: { bureau: 0, famille: 0, gamer: 0 }, q: 1, frais: 0, image: 0, pub: null, produit: null, encheres: 0, auc: null, offres: null, iOffre: 0,
      ameli: {}, assure: false, titres: {}, achatTitres: {}, cours: {}, contrats: [], propos: [], evts: [], coutVendus: 0, stats: { pc: 0, nego: 0, bourse: 0, contrats: 0 },
      vendus: 0, ca: 0, hist: [], fin: null, news: { t: 'Un nouvel assembleur ouvre ses portes', x: '' }, dernieres: [],
      rivaux: [
        { nom: 'Nova PC', cap: 8, nerf: 1.05 }, { nom: 'Kilobit', cap: 9, nerf: 0.98 }, { nom: 'Dupond', cap: 7, nerf: 1 },
      ].map((r) => rival(r.nom, r.cap + N.cap, r.nerf * N.agro)),
    };
    TITRES.forEach((x) => { S.cours[x.id] = [x.c]; for (let k = 0; k < 7; k++) S.cours[x.id].unshift(Math.max(5, Math.round(S.cours[x.id][0] * between(S, 0.92, 1.07)))); });
    S.livre = livreVide(S); S.dil = null; S.defi = null; S.vusD = []; nouveauDefi(S);
    return S;
  }
  const rival = (nom, cap, agro) => ({ nom, cap, agro, stock: { cpu: 1, mb: 1, gpu: 1, ecr: 1 }, pris: 0, filiale: 0 });
  const totalPC = (S) => MODELES.reduce((s, m) => s + S.pcs[m.id], 0);
  const valPC = (S) => MODELES.reduce((s, m) => s + S.pv[m.id], 0);
  const modele = (id) => MODELES.find((m) => m.id === id);
  const dispo = (S) => MODELES.filter((m) => S.mois >= m.des);
  const filiales = (S) => S.rivaux.filter((r) => r.filiale).length;
  const livreVide = (S) => ({ debut: S.cash, ventes: 0, creances: 0, emprunt: 0, divers: 0, achats: 0, personnel: 0, salaires: 0, loyer: 0, ameli: 0, assurance: 0, pub: 0, bourse: 0, opa: 0, filiale: 0, impots: 0, interets: 0 });
  function nouveauDefi(S) {
    let i; do i = int(S, 0, DEFIS.length - 1); while (S.defi && S.defi.id === DEFIS[i].id);
    const d = DEFIS[i]; S.defi = { id: d.id, fait: 0, prime: d.prime, but: d.but(S), ok: false }; S.defi.t = d.t(S);
  }
  const avance = (S, id, n) => { if (S.defi && S.defi.id === id) S.defi.fait = Math.min(S.defi.but, S.defi.fait + n); };
  // Tout mouvement d'argent passe par ici : le relevé du mois est donc toujours juste.
  function mouvement(S, cle, n) { S.cash += n; S.livre[cle] += n; }

  // --- Personnel
  const masse = (S) => JOBS.reduce((t, j) => t + S.staff[j.id] * j.salaire, 0);
  const loyer = (S) => LOYER + Math.max(0, S.staff.o * parOuvrier(S) - 6) * LOYER_LOT + (S.ameli.depot ? 0 : totalPC(S) * STOCKAGE);
  const charges = (S) => masse(S) + loyer(S) + Math.round(S.pret * TAUX) + (S.assure ? ASSURANCE : 0);
  function embaucher(S, id) {
    if (S.phase !== 'embauche' || S.cash < EMBAUCHE || S.staff[id] >= MAXSTAFF) return false;
    S.staff[id]++; mouvement(S, 'personnel', -EMBAUCHE); S.recrues = S.recrues || {}; S.recrues[id] = (S.recrues[id] || 0) + 1; return true;
  }
  function licencier(S, id) {
    if (S.phase !== 'embauche' || S.staff[id] <= 1) return false;
    const neuf = S.recrues && S.recrues[id] > 0; // annuler une embauche du mois est gratuit
    const cout = neuf ? -EMBAUCHE : JOBS.find((j) => j.id === id).salaire;
    if (S.cash < cout) return false;
    if (neuf) S.recrues[id]--;
    S.staff[id]--; mouvement(S, 'personnel', -cout); return true;
  }

  function ameliorer(S, id) {
    const a = AMELIS.find((x) => x.id === id);
    if (S.phase !== 'embauche' || S.ameli[id] || S.cash < a.cout || (a.apres && !S.ameli[a.apres])) return false;
    S.ameli[id] = S.mois; mouvement(S, 'ameli', -a.cout); return true;
  }

  // --- Banque, assurance, bourse, rachat
  const ouverte = (S) => !S.fin && S.phase !== 'journal' && S.phase !== 'bilan';

  function assurer(S, oui) { if (!ouverte(S)) return false; S.assure = !!oui; return true; }
  const cours = (S, id) => S.cours[id][S.cours[id].length - 1];
  const irival = (id) => (/^r\d$/.test(id) ? +id[1] : -1);
  const estFiliale = (S, id) => irival(id) >= 0 && !!(S.rivaux[irival(id)] || {}).filiale;
  const cotes = (S) => TITRES.filter((x) => irival(x.id) < S.rivaux.length);
  const arr = (c) => Math.max(3, Math.round(c * 10) / 10);
  // Acheter fait monter le cours, vendre le fait baisser : l'ordre est servi au prix moyen
  const devis = (S, id, n) => { const c = cours(S, id), k = 1 + (0.4 * n) / CAPITAL / 2; return n >= 0 ? Math.round(n * c * k * (1 + FRAIS)) : Math.round(-n * c * k * (1 - FRAIS)); };
  const maxAchat = (S, id) => { if (!S.seance) return 0; let n = Math.max(0, Math.min(Math.floor(CAPITAL * PLAFOND) - (S.titres[id] || 0), PAR_SEANCE - (S.seance.pris[id] || 0), Math.floor(S.cash / cours(S, id)))); while (n > 0 && devis(S, id, n) > S.cash) n--; return n; };
  function bouger(S, id, n) { const h = S.cours[id]; h[h.length - 1] = arr(h[h.length - 1] * (1 + (0.4 * n) / CAPITAL)); }
  function acheterTitre(S, id, n) {
    if (!ouverte(S) || estFiliale(S, id)) return 0; n = Math.min(n, maxAchat(S, id)); if (n <= 0) return 0;
    const v = devis(S, id, n); S.titres[id] = (S.titres[id] || 0) + n; S.achatTitres[id] = (S.achatTitres[id] || 0) + v; mouvement(S, 'bourse', -v); bouger(S, id, n); S.seance.pris[id] = (S.seance.pris[id] || 0) + n; return n;
  }
  function vendreTitre(S, id, n) {
    const a = S.titres[id] || 0; n = Math.min(n, a); if (!ouverte(S) || n <= 0) return 0;
    const v = devis(S, id, -n), pru = S.achatTitres[id] / a;
    S.stats.bourse += Math.round(v - pru * n); S.titres[id] = a - n; S.achatTitres[id] = a === n ? 0 : S.achatTitres[id] - Math.round(pru * n); mouvement(S, 'bourse', v); bouger(S, id, -n); return n;
  }
  const portefeuille = (S) => Math.round(cotes(S).reduce((s, x) => s + (S.titres[x.id] || 0) * cours(S, x.id), 0));
  const tendance = (S, id) => { const v = S.rivaux[irival(id)]; return (v.pris ? (v.pris / v.cap - 0.8) * 0.12 : 0) + ((S.news.dem || 1) - 1) * 0.06; };

  // --- La Criée : une séance de bourse en direct par mois. Une dépêche tombe, le prix ne réagit que quelques instants après
  const TICS = 72, DELAI = 7, DUREE_DEP = 9;
  const RUMEURS = {
    h: ['décroche la commande d’un ministère', 'recrute l’ingénieure la plus en vue du secteur', 'fait la une du journal de 20 heures', 'annonce des bénéfices records', 'signe avec une chaîne de supermarchés'],
    b: ['rappelle 5 000 claviers défectueux', 'perd son directeur, parti élever des chèvres', 'voit son usine privée de courant', 'est moqué dans une émission très regardée', 'se trompe d’un zéro dans ses comptes'],
  };
  const cotees = (S) => S.rivaux.map((r, i) => i).filter((i) => !S.rivaux[i].filiale && (i === 2 || S.mois >= 3 || S.rivaux[2].filiale)); // premier mois : Dupond seul
  function ouvrirSeance(S) {
    const L = cotees(S); if (S.phase !== 'bourse' || S.seance || !L.length) return null;
    const dep = [], nb = S.mois <= 2 ? 2 : 4; let dernier = -1;
    for (let k = 0; k < nb; k++) {
      let i = L[int(S, 0, L.length - 1)]; if (i === dernier && L.length > 1) i = L[(L.indexOf(i) + 1) % L.length]; dernier = i;
      const v = S.rivaux[i], plein = v.pris / v.cap, av = dep.some((d) => d.i === i); let h = rnd(S) < 0.5, x;
      if (S.mois <= 2) h = k === 1; // première séance : une baisse, puis une hausse
      if (S.mois > 2 && v.pris && !av && plein < 0.75) { h = false; x = 'manque de pièces : son usine tourne au ralenti'; } else if (S.mois > 2 && v.pris && !av && plein >= 0.97) { h = true; x = 'tourne à plein régime'; }
      const R = RUMEURS[h ? 'h' : 'b']; dep.push({ t: Math.round(6 + (k * (TICS - 26)) / Math.max(1, nb - 1)), i, h, x: x || R[int(S, 0, R.length - 1)], sur: !!x || S.mois < 5 || rnd(S) < 0.5, f: 0 }); const D = dep[k]; D.f = between(S, 0.05, 0.1) * (h ? 1 : -1) * (D.sur || rnd(S) < 0.7 ? 1 : -1);
    }
    const pts = {}; L.forEach((i) => { pts[i] = [cours(S, 'r' + i)]; });
    S.seance = { tic: 0, dep, pts, base: Object.fromEntries(L.map((i) => [i, cours(S, 'r' + i)])), pris: {}, debut: portefeuille(S), flux: S.livre.bourse, fini: false }; return S.seance;
  }
  function tic(S) { // un battement : bruit léger, et dépêches qui font effet
    const E = S.seance; if (!E || E.fini) return false; E.tic++;
    Object.keys(E.pts).forEach((k) => {
      const i = +k, id = 'r' + i, h = S.cours[id]; if (S.rivaux[i].filiale) return; let d = between(S, -0.006, 0.006);
      E.dep.forEach((x) => { if (x.i === i && E.tic > x.t + DELAI && E.tic <= x.t + DELAI + DUREE_DEP) d += x.f / DUREE_DEP; });
      h[h.length - 1] = arr(h[h.length - 1] * (1 + d)); E.pts[k].push(h[h.length - 1]);
    });
    if (E.tic >= TICS) fermerSeance(S); return true;
  }
  function fermerSeance(S) { const E = S.seance; if (!E || E.fini) return; E.fini = true; S.stats.flair = Math.max(S.stats.flair || 0, E.flair || 0); E.gain = Math.round(portefeuille(S) - E.debut + S.livre.bourse - E.flux); }
  function versEquipe(S) { if (S.phase !== 'bourse') return; fermerSeance(S); S.seance = null; S.phase = 'embauche'; }

  // Prix garanti : moyenne des trois derniers mois, il ne bouge donc pas pendant qu'on achète
  const moyenne3 = (S, id) => { const h = S.cours[id].slice(-4, -1); return h.reduce((a, b) => a + b, 0) / h.length; };
  const prixOPA = (S, i) => Math.round((CAPITAL - (S.titres['r' + i] || 0)) * moyenne3(S, 'r' + i) * PRIME * NIVEAUX.find((n) => n.id === S.niveau).opa);
  const peutOPA = (S, i) => !S.rivaux[i].filiale && (S.titres['r' + i] || 0) >= CAPITAL * SEUIL;
  function lancerOPA(S, i) {
    const p = prixOPA(S, i); if (!ouverte(S) || !peutOPA(S, i) || S.cash < p) return false;
    mouvement(S, 'opa', -p); S.rivaux[i].filiale = S.mois; S.titres['r' + i] = 0; S.achatTitres['r' + i] = 0; S.rivaux[i].agro = 0.8;
    S.rivaux.forEach((r, k) => { if (!r.filiale) { r.agro = Math.min(1.25, r.agro + 0.04); r.cap++; const h = S.cours['r' + k]; h[h.length - 1] = arr(h[h.length - 1] * 1.1); } }); return true;
  }
  const valeur = (S) => Math.round(S.cash + S.creances + valPC(S) + PARTS.reduce((s, p) => s + S.val[p.id], 0) + portefeuille(S) + S.rivaux.reduce((s, r, i) => s + (r.filiale ? cours(S, 'r' + i) * CAPITAL : 0), 0) - S.pret);
  function emprunter(S, n) { if (!ouverte(S) || n <= 0 || S.pret + n > MAX_PRET) return false; S.pret += n; mouvement(S, 'emprunt', n); return true; }
  function rembourser(S, n) { n = Math.min(n, S.pret); if (!ouverte(S) || n <= 0 || S.cash < n) return false; S.pret -= n; mouvement(S, 'emprunt', -n); return true; }

  // --- Achats : enchère descendante, le prix baisse et chacun se sert
  const besoin = (S, id) => { // pièces à viser pour remplir l'usine selon la demande attendue et les contrats
    const cap = capacite(S), d = demande(S), s = dispo(S).reduce((x, m) => x + d[m.id], 0) || 1;
    return Math.ceil(dispo(S).reduce((x, m) => x + (cap * d[m.id] * m.p[id]) / s, 0) - 1e-9);
  };
  function ouvrirEnchere(S) {
    const p = PARTS[S.encheres], ref = tarif(S, p.id);
    const auc = { id: p.id, ref, pas: 0, prix: r100(ref * HAUT), total: 0, reste: 0, moi: 0, paye: 0, eux: S.rivaux.map(() => 0), qui: [], ordres: [], clos: false };
    let veulent = 0;
    S.rivaux.forEach((r, i) => {
      const veut = Math.max(0, Math.ceil(r.cap * 1.05) - r.stock[p.id]); veulent += veut;
      for (let k = 0; k < veut; k++) auc.ordres.push({ i, lim: ref * r.agro * between(S, 0.76, 1.2) });
      // si le prix devient intéressant, les concurrents font des réserves
      if (!r.filiale) for (let k = 0, n = int(S, 0, Math.ceil(r.cap * 0.4)); k < n; k++) auc.ordres.push({ i, lim: ref * between(S, 0.7, 0.92) });
    });
    auc.ordres.sort((a, b) => b.lim - a.lim);
    auc.total = auc.reste = Math.max(12, Math.round(veulent * between(S, 0.85, 1.05) + besoin(S, p.id) * between(S, 0.75, 1.25)));
    S.auc = auc; return auc;
  }
  const auPlancher = (S) => !!S.auc && !S.auc.clos && S.auc.reste > 0 && S.auc.pas >= STEPS;
  function battre(S) { // un battement d'horloge ; renvoie les concurrents servis
    const a = S.auc, servis = [];
    if (!a || a.clos || a.reste <= 0 || a.pas >= STEPS) return servis;
    a.pas++; a.prix = r100(a.ref * (HAUT - ((HAUT - PLANCHER) * a.pas) / STEPS));
    while (a.ordres.length && a.reste > 0 && a.ordres[0].lim >= a.prix) {
      const o = a.ordres.shift(); a.reste--; a.eux[o.i]++; a.qui.push(o.i); S.rivaux[o.i].stock[a.id]++; servis.push(o.i);
    }
    return servis;
  }
  // L'enchère finit quand tout est vendu, ou quand le joueur s'arrête une fois le prix plancher atteint
  const encherefinie = (S) => !S.auc || S.auc.clos || S.auc.reste <= 0;
  const cout1 = (S) => Math.round(S.auc.prix * (S.ameli.centrale ? 0.92 : 1));
  function acheter(S, n) {
    const a = S.auc; if (!a || encherefinie(S)) return 0;
    const c = cout1(S); n = Math.min(n, a.reste, Math.floor(S.cash / c)); if (n <= 0) return 0;
    a.reste -= n; a.moi += n; for (let k = 0; k < n; k++) a.qui.push('moi'); if (a.prix <= a.ref * 0.85) avance(S, 'affaire', n);
    a.paye += n * c; S.stock[a.id] += n; S.val[a.id] += n * c; mouvement(S, 'achats', -n * c); return n;
  }
  function cloreEnchere(S) { while (!encherefinie(S) && !auPlancher(S)) battre(S); if (S.auc) S.auc.clos = true; }
  function fermerEnchere(S) {
    cloreEnchere(S); S.auc = null; S.encheres++;
    if (S.encheres >= PARTS.length) S.phase = 'production'; else ouvrirEnchere(S);
  }

  // --- Production
  const parOuvrier = (S) => (S.ameli.robots ? 6 : S.ameli.visseuse ? 4 : 3);
  const capacite = (S, cad) => Math.max(1, Math.floor(S.staff.o * parOuvrier(S) * (cad ? cad.cap : 1) * (S.news.cap || 1) * (S.rivaux[1].filiale ? 1.2 : 1) + 1e-9));
  // Demande attendue par modèle, en lots, contrats compris
  function poids(S) { const o = {}; let s = 0; dispo(S).forEach((m) => { o[m.id] = m.w * ((S.news.w && S.news.w[m.id]) || 1); s += o[m.id]; }); for (const k in o) o[k] /= s; return o; }
  function demande(S) {
    const w = poids(S), tot = volume(S) * 3.4, o = { bureau: 0, famille: 0, gamer: 0 };
    for (const k in w) o[k] = tot * w[k];
    S.contrats.forEach((c) => { o[c.m] += (c.n - c.fait) / Math.max(1, c.fin - S.mois + 1); }); return o;
  }
  const taille = (plan) => MODELES.reduce((s, m) => s + (plan[m.id] || 0), 0);
  const pieces = (plan, id) => MODELES.reduce((s, m) => s + (plan[m.id] || 0) * m.p[id], 0);
  function planAuto(S, cad) { // répartit la production : contrats et demande d'abord, meilleure marge ensuite
    const plan = { bureau: 0, famille: 0, gamer: 0 }, cap = capacite(S, cad), d = demande(S), reste = {}, L = dispo(S);
    L.forEach((m) => { reste[m.id] = d[m.id] - S.pcs[m.id]; });
    for (let k = 0; k < cap; k++) {
      let best = null, bs = 0;
      L.forEach((m) => {
        if (PARTS.some((p) => S.stock[p.id] < pieces(plan, p.id) + m.p[p.id])) return;
        const marge = m.prix - PARTS.reduce((s, p) => s + p.base * m.p[p.id], 0), sc = marge * (reste[m.id] > 0 ? 1 + reste[m.id] / cap : 0.3); if (sc > bs) { bs = sc; best = m; }
      });
      if (!best) break; plan[best.id]++; reste[best.id]--;
    }
    return plan;
  }
  function depannage(S, plan) { // pièces manquantes pour ce plan, au prix fort
    const k = S.rivaux[2].filiale ? 1 : S.ameli.depot ? 1.3 : DEPANNAGE;
    const l = PARTS.map((p) => ({ p, n: Math.max(0, pieces(plan, p.id) - S.stock[p.id]), pu: r100(tarif(S, p.id) * k) })).filter((x) => x.n);
    return { liste: l, cout: l.reduce((s, x) => s + x.n * x.pu, 0) };
  }
  function produire(S, plan, idCad) {
    const cad = CADENCES.find((c) => c.id === idCad), n = taille(plan), d = depannage(S, plan);
    if (S.phase !== 'production' || S.produit || n > capacite(S, cad) || (d.cout && d.cout > S.cash) || MODELES.some((m) => plan[m.id] < 0 || (plan[m.id] && S.mois < m.des))) return -1;
    if (d.cout) { d.liste.forEach(({ p, n: q, pu }) => { S.stock[p.id] += q; S.val[p.id] += q * pu; }); mouvement(S, 'achats', -d.cout); }
    const av = totalPC(S), pu = {}; let cout = 0;
    PARTS.forEach((p) => { pu[p.id] = S.stock[p.id] ? S.val[p.id] / S.stock[p.id] : 0; });
    MODELES.forEach((m) => { const c = (plan[m.id] || 0) * PARTS.reduce((s, p) => s + pu[p.id] * m.p[p.id], 0); S.pv[m.id] += c; S.pcs[m.id] += plan[m.id] || 0; cout += c; });
    PARTS.forEach((p) => { const q = pieces(plan, p.id); S.stock[p.id] -= q; S.val[p.id] = S.stock[p.id] ? S.val[p.id] - pu[p.id] * q : 0; });
    if (n) S.q = (S.q * av + cad.q * n) / (av + n);
    S.produit = { n, plan: { ...plan }, cad: idCad, cout: Math.round(cout), main: null }; return n;
  }
  // --- Le tapis : le joueur contrôle des cartons. Le contenu doit correspondre à l'étiquette, selon la consigne du mois
  const CONSIGNES = [
    { id: 'normal', t: 'Journée normale', x: 'Le contenu doit correspondre à l’étiquette.' },
    { id: 'panne', t: 'Coupure de courant', x: 'La lumière s’éteint vite : regardez bien chaque carton.' },
    { id: 'stagiaire', t: 'Le stagiaire a rangé', x: 'Les bacs changent de place à chaque carton.' },
    { id: 'or', t: 'Pluie de cartons dorés', x: 'Beaucoup de commandes express aujourd’hui.' },
    { id: 'sansEcran', t: 'Série spéciale', x: 'Aujourd’hui, le PC Bureau part sans écran.', m: 'bureau', p: { cpu: 1, mb: 1, gpu: 0, ecr: 0 } },
    { id: 'famille2', t: 'Série spéciale', x: 'Aujourd’hui, le PC Famille reçoit deux cartes graphiques.', m: 'famille', p: { cpu: 1, mb: 1, gpu: 2, ecr: 1 } },
    { id: 'double', t: 'Série spéciale', x: 'Aujourd’hui, le PC Bureau part avec deux écrans.', m: 'bureau', p: { cpu: 1, mb: 1, gpu: 0, ecr: 2 } },
  ];
  function consigne(S) { // une consigne tirée de la situation du mois, jamais deux fois de suite
    if (S.contrats.some((c) => c.q)) return { id: 'marine', t: 'La Marine nous regarde', x: 'Chaque défaut expédié compte double.' };
    if ((S.news.cap || 1) < 0.9) return { id: 'greve', t: 'Équipe réduite', x: 'Vous n’avez que 20 secondes.' };
    const L = CONSIGNES.filter((c) => c.id !== S.derCons && (!c.m || (S.produit && S.produit.plan[c.m]))), c = S.mois === 1 ? CONSIGNES[0] : L[(S.mois * 7 + S.seed) % L.length < 0 ? 0 : (((S.mois * 7 + S.seed) % L.length) + L.length) % L.length]; return c;
  }
  // r = { bons, rates, or } ; au-delà de 8 cartons justes, chaque carton fait gagner des PC
  function finTapis(S, r) {
    const P = S.produit; if (!P || P.main !== null) return null;
    if (!r) { P.main = { passe: 1 }; if (totalPC(S)) S.q += 0.02 * (P.n / totalPC(S)); return P.main; }
    const k = S.contrats.some((c) => c.q) ? 2 : 1, dq = Math.max(-0.05, Math.min(0.1, r.bons * 0.008 - r.rates * 0.015 * k)); if (totalPC(S)) S.q += dq * (P.n / totalPC(S));
    let plus = Math.round(P.n * Math.min(0.25, Math.max(0, r.bons - 8) * 0.025)); if (r.bons >= 12 && P.n) plus = Math.max(1, plus);
    const L = MODELES.filter((m) => P.plan[m.id]).sort((a, b) => P.plan[b.id] - P.plan[a.id]); for (let i = 0; i < plus; i++) S.pcs[L[i % L.length].id]++; // montés avec des pièces récupérées
    S.express = Math.min(4, r.or); S.derCons = consigne(S).id; S.stats.main = (S.stats.main || 0) + r.bons; avance(S, 'main', r.bons);
    P.main = { bons: r.bons, rates: r.rates, or: S.express, plus, dq: Math.round(dq * 100) }; return P.main;
  }
  function versVentes(S) {
    if (S.phase !== 'production' || !S.produit) return;
    S.phase = 'ventes'; S.frais = Math.round(charges(S) / Math.max(1, totalPC(S), capacite(S) * 0.7));
  }

  // --- Publicité et ventes
  function lancerPub(S, id) {
    const p = PUBS.find((x) => x.id === id);
    if (S.phase !== 'ventes' || S.pub || S.offres || S.cash < p.cout) return false;
    S.pub = id; mouvement(S, 'pub', -p.cout); if (p.image) S.image = p.image; return true;
  }
  // Chaque commercial apporte vraiment 2 offres de plus, sans plafond gênant ; on peut confier la fin de la pile à l'équipe
  const volume = (S) => Math.max(1, Math.round((1 + S.staff.c * 2 + (S.ameli.site ? 2 : 0) + (S.rivaux[0].filiale ? 3 : 0)) * (S.news.dem || 1)) + (S.pub ? PUBS.find((p) => p.id === S.pub).offres : 0));
  const nbOffres = (S) => Math.min(80, volume(S));
  // Au-delà de 25 % du marché en propre, vos PC se vendent un peu moins cher : le marché sature
  const saturation = (S) => (S.parts ? Math.min(0.24, Math.max(0, S.parts[0] - 25) * 0.007) : 0);
  const cote = (S, m) => modele(m).prix * (1 - saturation(S)) * (S.news.prix || 1) * S.q * (S.image > 0 ? 1.08 : 1) * (S.ameli.banc ? 1.06 : 1);
  // --- Contrats spéciaux
  function proposer(S) {
    S.propos = []; if (S.mois < 2 || S.contrats.length >= 3 || rnd(S) > 0.7) return;
    const L = CLIENTS.filter((c) => S.mois >= modele(c.m).des && !S.contrats.some((x) => x.nom === c.nom) && c.nom !== S.derC), c = L[int(S, 0, L.length - 1)];
    const n = Math.max(3, Math.round(capacite(S) * between(S, c.k[0], c.k[1]))), pu = r100(modele(c.m).prix * c.p * between(S, 0.98, 1.05)), v = n * pu; S.derC = c.nom;
    S.propos.push({ nom: c.nom, qui: c.qui, x: c.x, m: c.m, n, fait: 0, pu, fin: S.mois + int(S, c.d[0], c.d[1]) - 1, prime: r100(v * 0.05), pen: r100(v * 0.15), q: c.q || 0, image: c.image || 0 });
  }
  function signer(S, i, oui) { const c = S.propos[i]; if (!c || !ouverte(S) || S.offres) return false; S.propos.splice(i, 1); if (oui) S.contrats.push(c); return true; }
  const livrable = (S, c) => (c.q && S.q < c.q ? 0 : Math.min(c.n - c.fait, S.pcs[c.m]));
  function sortir(S, m, n) { const c = (S.pv[m] / S.pcs[m]) * n; S.pcs[m] -= n; S.pv[m] = S.pcs[m] ? S.pv[m] - c : 0; S.coutVendus += c; S.vendus += n; avance(S, 'volume', n); return c; }
  function livrer(S, i, n) {
    const c = S.contrats[i]; if (S.phase !== 'ventes' || S.offres || !c) return 0; n = Math.min(n, livrable(S, c)); if (n <= 0) return 0;
    sortir(S, c.m, n); S.ca += n * c.pu; c.fait += n;
    if (c.fait >= c.n) { mouvement(S, 'divers', c.prime); if (c.image) S.image = Math.max(S.image, c.image); S.stats.contrats++; S.contrats.splice(i, 1); S.evts.push({ ok: true, t: `Contrat ${c.nom} terminé`, n: c.prime }); }
    return n;
  }
  function ouvrirVentes(S) {
    if (S.phase !== 'ventes' || S.offres) return;
    const N = nbOffres(S) + (S.express || 0), k0 = 1, w = poids(S);
    S.offres = []; S.iOffre = 0;
    for (let k = 0; k < N; k++) {
      if (k < (S.express || 0) || (S.mois > 1 && rnd(S) < 0.07)) { const m = S.mois >= 3 ? 'gamer' : 'famille'; S.offres.push({ b: 'vip', m, n: Math.round(int(S, 1, 3) * k0), pu: r100(cote(S, m) * between(S, 1.3, 1.5)), etat: null, nego: 2 }); continue; }
      let x = rnd(S), m = 'famille'; for (const id in w) { if ((x -= w[id]) <= 0) { m = id; break; } }
      const L = BUYERS.filter((b) => b.m.includes(m)), b = L[int(S, 0, L.length - 1)];
      S.offres.push({ b: b.id, m, n: Math.max(1, Math.round(int(S, b.q[0], b.q[1]) * k0)), pu: r100(cote(S, m) * between(S, b.p[0], b.p[1])), etat: null, nego: 0 });
    }
  }
  // Rentabilité d'une offre, pour UN ordinateur : prix, pièces, part des salaires et du loyer, gain
  function rentabilite(S, o) {
    const pieces1 = S.pcs[o.m] ? S.pv[o.m] / S.pcs[o.m] / 10 : 0, frais = S.frais / 10, prix = o.pu / 10, gain = prix - pieces1 - frais;
    return { prix, pieces: pieces1, frais, gain, taux: gain / prix, cours: cote(S, o.m) / 10 };
  }
  const offre = (S) => (S.offres && S.iOffre < S.offres.length ? S.offres[S.iOffre] : null);
  function repondre(S, oui) {
    const o = offre(S); if (!o) return null;
    if (oui) {
      const n = Math.min(o.n, S.pcs[o.m]); if (n <= 0) return null;
      if (rentabilite(S, o).taux >= 0.2) avance(S, 'marge', n);
      sortir(S, o.m, n); o.livre = n; o.etat = 'oui'; S.ca += n * o.pu;
    } else o.etat = o.etat || 'non';
    S.iOffre++; return o;
  }
  // Délégation : l'équipe vend au mieux les offres restantes, dès qu'elles atteignent la marge demandée
  function trier(S, marge) {
    const st = { ...S.pcs }, L = S.offres.slice(S.iOffre).map((o) => ({ o, r: S.pcs[o.m] ? rentabilite(S, o) : null })), v = [];
    L.filter((x) => x.r && x.r.taux >= marge).sort((a, b) => b.r.taux - a.r.taux).forEach((x) => { const n = Math.min(x.o.n, st[x.o.m]); if (n > 0) { st[x.o.m] -= n; v.push({ o: x.o, n, gain: n * 10 * x.r.gain, ca: n * x.o.pu }); } });
    return v;
  }
  function deleguer(S, marge) {
    if (!S.offres || S.iOffre >= S.offres.length) return null;
    const v = trier(S, marge), pris = new Set(v.map((x) => x.o)), fin = S.offres.slice(S.iOffre), vide = new Set(fin.filter((o) => !S.pcs[o.m]));
    v.forEach(({ o, n }) => { if (rentabilite(S, o).taux >= 0.2) avance(S, 'marge', n); sortir(S, o.m, n); o.livre = n; o.etat = 'oui'; S.ca += n * o.pu; });
    fin.forEach((o) => { if (!pris.has(o)) o.etat = vide.has(o) ? 'vide' : 'non'; }); S.iOffre = S.offres.length; return v;
  }
  const chanceNego = (S) => Math.max(0.3, Math.min(0.75, 0.5 + (S.staff.c - 1) * 0.015 + (S.q - 1) * 0.8 + (S.image > 0 ? 0.1 : 0)));
  function negocier(S) { // un seul essai : +8 % ou le client s'en va
    const o = offre(S); if (!o || o.nego) return null;
    if (rnd(S) < chanceNego(S)) { o.nego = 1; o.pu = r100(o.pu * 1.08); S.stats.nego++; avance(S, 'nego', 1); return true; }
    o.nego = -1; o.etat = 'parti'; S.iOffre++; return false;
  }

  // --- Coup de feu (coop) : achats, montage et ventes immédiats, sans passer par les étapes
  function ouvrirDirect(S) { if (S.phase !== 'embauche') return false; S.phase = 'ventes'; S.produit = { n: 0, plan: { bureau: 0, famille: 0, gamer: 0 }, cad: 'norm', cout: 0, main: { passe: 1 } }; S.frais = Math.round(charges(S) / Math.max(1, capacite(S))); S.rivaux.forEach((r) => PARTS.forEach((p) => { r.stock[p.id] = Math.round(r.cap * between(S, 0.72, 1.08)); })); return true; }
  // En direct, l'argent des ventes de la manche est utilisable tout de suite, dans la limite de ce que les comptables encaissent
  const budget = (S) => Math.floor(S.cash + (S.vendus ? S.ca * Math.min(1, (S.staff.a * 8) / S.vendus) : 0));
  function acheterDirect(S, id, n, pu) { const c = Math.round(n * pu); if (!part(id) || budget(S) < c) return false; S.stock[id] += n; S.val[id] += c; mouvement(S, 'achats', -c); return true; }
  function monterDirect(S, id, n) {
    const m = modele(id); if (!m || S.mois < m.des || PARTS.some((p) => S.stock[p.id] < m.p[p.id] * n)) return false; let cout = 0; const av = totalPC(S);
    PARTS.forEach((p) => { const q = m.p[p.id] * n; if (!q) return; const c = (S.val[p.id] / S.stock[p.id]) * q; cout += c; S.stock[p.id] -= q; S.val[p.id] = S.stock[p.id] ? S.val[p.id] - c : 0; });
    S.pcs[id] += n; S.pv[id] += cout; S.q = (S.q * av + n) / (av + n); S.produit.n += n; S.produit.plan[id] += n; S.produit.cout += Math.round(cout); return true;
  }
  function vendreDirect(S, id, n, pu) { if (!modele(id) || S.pcs[id] < n) return false; sortir(S, id, n); S.ca += Math.round(n * pu); return true; }
  function clorDirect(S, prime) { if (prime) mouvement(S, 'divers', Math.round(prime)); S.offres = []; S.iOffre = 0; cloturer(S); }

  // Coop : décisions simplifiées, une seule carte votée par mois
  function planEquipe(S) { // agrandit l'équipe d'un cran en gardant l'équilibre assembler / vendre / encaisser
    const s0 = { ...S.staff }, c0 = capacite(S); S.staff.o += Math.max(1, Math.round(s0.o * 0.3)); const cap = capacite(S); while (volume(S) * 3.4 < cap * 1.15 && S.staff.c < MAXSTAFF) S.staff.c++; while (S.staff.a * 8 < cap * 1.1 && S.staff.a < MAXSTAFF) S.staff.a++;
    const plus = { o: S.staff.o - s0.o, c: S.staff.c - s0.c, a: S.staff.a - s0.a }, n = plus.o + plus.c + plus.a; S.staff = s0; return { plus, cout: n * EMBAUCHE, mois: plus.o * 4000 + plus.c * 5000 + plus.a * 4500, pc: cap - c0 };
  }
  function agrandir(S) { const p = planEquipe(S); if (S.phase !== 'embauche' || S.cash < p.cout) return false; for (const k in p.plus) S.staff[k] += p.plus[k]; mouvement(S, 'personnel', -p.cout); return true; }
  const prixDirect = (S, i) => Math.round(CAPITAL * moyenne3(S, 'r' + i) * PRIME); // en coop, on rachète d'un bloc, sans passer par la Bourse
  function racheterDirect(S, i) { const p = prixDirect(S, i); if (S.phase !== 'embauche' || !S.rivaux[i] || S.rivaux[i].filiale || S.cash < p) return false; S.titres['r' + i] = CAPITAL * SEUIL; S.achatTitres['r' + i] = 0; const c0 = S.cash; S.cash += 1e9; const ok = lancerOPA(S, i), paye = c0 + 1e9 - S.cash; S.cash = c0; S.livre.opa += paye; if (ok) mouvement(S, 'opa', -p); return ok; }

  // --- Fin de mois
  function part3(S) { // parts de marché sur les 3 derniers mois
    const h = S.hist.slice(-3), t = Array(Math.max(...h.map((l) => l.length))).fill(0); h.forEach((l) => l.forEach((x, i) => (t[i] += x)));
    const s = t.reduce((a, b) => a + b, 0) || 1; return t.map((x) => (x / s) * 100);
  }
  function prevision(S) { // caisse attendue à la clôture, avant toute surprise
    const enc = Math.round(S.ca * (S.vendus ? Math.min(1, (S.staff.a * 8) / S.vendus) : 1)), ch = charges(S), L = S.livre;
    const res = S.ca - S.coutVendus - ch + L.personnel + L.pub + L.divers, imp = res > 0 ? Math.round(res * IMPOT) : 0;
    return { encaisse: enc, attente: S.ca - enc, creances: S.creances, charges: ch, impots: imp, caisse: Math.round(S.cash + enc + S.creances - ch - imp) };
  }
  const partGroupe = (S) => (S.parts ? S.parts[0] + S.rivaux.reduce((s, r, i) => s + (r.filiale ? S.parts[i + 1] || 0 : 0), 0) : 0);
  function cloturer(S) {
    if (S.phase !== 'ventes') return;
    const L = S.livre;
    if (S.vendus && !totalPC(S)) avance(S, 'vide', 1);
    if (S.defi.fait >= S.defi.but) { S.defi.ok = true; S.stats.defis = (S.stats.defis || 0) + 1; mouvement(S, 'divers', S.defi.prime); }
    if (S.creances) { mouvement(S, 'creances', S.creances); S.creances = 0; }
    const lots = S.staff.a * 8, taux = S.vendus ? Math.min(1, lots / S.vendus) : 1, encaisse = Math.round(S.ca * taux);
    mouvement(S, 'ventes', encaisse); S.creances = S.ca - encaisse;
    mouvement(S, 'salaires', -masse(S)); mouvement(S, 'loyer', -loyer(S)); if (S.assure) mouvement(S, 'assurance', -ASSURANCE);
    mouvement(S, 'interets', -Math.round(S.pret * TAUX) - (S.cash < 0 ? Math.round(-S.cash * 0.05) : 0));
    S.contrats = S.contrats.filter((c) => { // retards
      if (c.fin > S.mois) return true;
      const p = r100(c.pen * (1 - c.fait / c.n)); mouvement(S, 'divers', -p); S.image = 0; S.evts.push({ ok: false, t: `Contrat ${c.nom} non tenu`, n: -p }); return false;
    });
    S.stats.pc += S.vendus * 10;
    // Les concurrents assemblent ce qu'ils ont pu acheter
    const lig = [S.ca];
    S.rivaux.forEach((r) => {
      const min = Math.min(...PARTS.map((p) => r.stock[p.id])), manque = Math.max(0, r.cap - min);
      const n = Math.min(r.cap, min + Math.floor(manque * 0.35));
      PARTS.forEach((p) => (r.stock[p.id] = Math.max(0, r.stock[p.id] - n)));
      r.pris = n; lig.push(r100(n * 13700 * (S.news.prix || 1) * between(S, 0.92, 1.08)));
      if (n >= r.cap * 0.85) { if (!r.filiale && rnd(S) < 0.45) r.cap = Math.min(16 + Math.floor(S.mois / 2) + (S.niveau === 'requin' ? 3 : 0), r.cap + 1); if (!r.filiale) r.agro = Math.max(0.95, r.agro - 0.03); }
      else { if (!r.filiale) r.agro = Math.min(1.25, r.agro + 0.05); if (n < r.cap * 0.55 && r.cap > 5) r.cap--; }
    });
    S.rivaux.forEach((r, i) => { if (r.filiale) mouvement(S, 'filiale', Math.round(lig[i + 1] * DIVIDENDE)); });
    // Résultat comptable : ventes facturées moins coût des PC vendus et charges
    S.resultat = Math.round(S.ca - S.coutVendus + L.personnel + L.salaires + L.loyer + L.pub + L.assurance + L.interets + L.filiale + L.divers);
    if (S.resultat > 0) mouvement(S, 'impots', -Math.round(S.resultat * IMPOT));
    // Cours de bourse : l'actualité du mois et la santé des concurrents les font bouger
    cotes(S).forEach((x) => {
      const c = cours(S, x.id), i = irival(x.id); let d = between(S, -0.02, 0.024) + tendance(S, x.id);
      d += ((S.rivaux[i].cap * (i === 3 ? 42 : 30) * (1 + S.mois * 0.015) * (1 + filiales(S) * 0.12)) / c - 1) * 0.1; // rappel vers la valeur réelle
      const h = S.cours[x.id]; h.push(arr(c * (1 + d))); if (h.length > 12) h.shift();
    });
    S.hist.push(lig); L.fin = S.cash; S.parts = part3(S); S.phase = 'bilan';
    if (S.cash < DECOUVERT) S.fin = 'faillite';
    else if (S.rivaux.length > 3 && S.rivaux.every((r) => r.filiale) && !S.gagne) { S.fin = 'victoire'; S.gagne = true; }
    else if (S.mois >= S.limite && !S.gagne) S.fin = 'annee';
  }
  function continuer(S) { if (S.fin && S.fin !== 'faillite') { while (S.mois >= S.limite) S.limite += 12; S.fin = null; } }
  function versJournal(S) { // tire l'actualité du mois suivant
    if (S.phase !== 'bilan' || S.fin) return;
    let i; do i = int(S, 0, NEWS.length - 1); while (S.dernieres.includes(i));
    S.dernieres = [i, ...S.dernieres].slice(0, 6); S.news = { ...NEWS[i] }; S.phase = 'journal'; S.dil = null;
    if (S.rivaux.length < 4 && (S.mois + 1 >= MOIS_TITAN || filiales(S) >= 2)) {
      S.news = { ...TITAN }; S.rivaux.push(rival('Titan', 13 + Math.floor(S.mois / 4), S.niveau === 'stage' ? 0.98 : 1.05)); S.cours.r3 = [590, 605, 612, 620]; if (S.parts) S.parts.push(0);
    } else if (rnd(S) < 0.6) { let d; do d = int(S, 0, DILEMMES.length - 1); while (S.vusD.includes(d)); S.vusD = [d, ...S.vusD].slice(0, 5); S.dil = { i: d, choix: null }; }
  }
  function choisir(S, k) { // k = 'a' ou 'b' ; l'effet s'applique au début du mois suivant
    if (S.phase !== 'journal' || !S.dil || S.dil.choix) return null;
    const o = DILEMMES[S.dil.i][k]; if (o.cout && S.cash < o.cout) return null;
    const ok = o.p === undefined || rnd(S) < o.p; S.dil.choix = k; S.dil.ok = ok; S.dil.m = ok ? o.m : o.mko;
    S.dil.e = { ...((ok ? o.e : o.ko) || {}) }; S.dil.e.cash = (S.dil.e.cash || 0) - (o.cout || 0); return S.dil;
  }
  function moisSuivant(S) {
    if (S.phase !== 'journal' || (S.dil && !S.dil.choix)) return;
    S.mois++; if (S.image > 0) S.image--; S.evts = [];
    S.livre = livreVide(S); if (S.news.cash) mouvement(S, 'divers', S.news.cash);
    if (S.news.sin && !S.assure) mouvement(S, 'divers', -S.news.sin);
    if (S.dil) {
      const e = S.dil.e; if (e.cash) mouvement(S, 'divers', e.cash); if (e.image) S.image = Math.max(S.image, e.image);
      for (const k of ['cap', 'dem', 'prix']) if (e[k]) S.news[k] = (S.news[k] || 1) * e[k];
      if (e.pieces) PARTS.forEach((p) => { S.stock[p.id] += e.pieces; S.val[p.id] += Math.round((14000 * e.pieces * p.base) / 25500); });
    }
    Object.assign(S, { phase: cotees(S).length ? 'bourse' : 'embauche', seance: null, encheres: 0, auc: null, produit: null, pub: null, offres: null, iOffre: 0, vendus: 0, ca: 0, coutVendus: 0, recrues: {}, express: 0 }); nouveauDefi(S); proposer(S);
  }
  // Le conseil : lit la situation et propose au plus trois actions concrètes
  function conseils(S) {
    const c = [], cap = capacite(S), sol = charges(S), L = PARTS.map((p) => S.stock[p.id]), max = Math.max(...L), min = Math.min(...L), f = (n) => Math.round(n).toLocaleString('fr-FR');
    const add = (p, t) => c.push({ p, t });
    if (S.cash < sol) add(10, `Votre caisse ne couvre pas les ${f(sol)} € de charges du mois. Vendez du stock ou empruntez.`);
    S.contrats.forEach((k) => { const r = k.n - k.fait - S.pcs[k.m]; if (r > 0 && k.fin === S.mois) add(9, `Dernier mois pour ${k.nom} : il manque ${r * 10} PC ${modele(k.m).nom}.`); });
    if (S.creances > 0) add(8, `Des clients vous doivent ${f(S.creances)} €. Un comptable de plus accélérerait les encaissements.`);
    if (S.staff.a * 8 < cap) add(7, `Vous pouvez assembler ${cap * 10} PC, mais n’en encaisser que ${S.staff.a * 80}. Embauchez un comptable.`);
    if (volume(S) * 3.4 < cap + totalPC(S)) add(7, 'Vos commerciaux ne trouveront pas assez d’acheteurs pour votre production. Recrutez, signez un contrat ou lancez une publicité.');
    if (max - min > cap * 0.7 + 3) add(6, `Vos stocks sont déséquilibrés : il manque surtout des ${part(PARTS[L.indexOf(min)].id).nom.toLowerCase()}.`);
    if (S.pret > 0 && S.cash > S.pret + sol * 2) add(5, `Remboursez votre prêt : il coûte ${f(S.pret * TAUX)} € par mois.`);
    if (S.cash > sol * 2.5 && cap < 24) add(5, 'La trésorerie est confortable. C’est le moment d’agrandir l’équipe ou l’atelier.');
    if (!S.assure && S.cash > 40000) add(3, 'Vous n’êtes pas assuré : un cambriolage coûterait jusqu’à 16 000 €.');
    const libres = S.rivaux.map((r, i) => i).filter((i) => !S.rivaux[i].filiale);
    if (libres.length && S.mois >= 2) {
      const i = libres.slice().sort((a, b) => (S.titres['r' + b] || 0) - (S.titres['r' + a] || 0) || cours(S, 'r' + a) - cours(S, 'r' + b))[0], n = S.titres['r' + i] || 0, nom = S.rivaux[i].nom, x = prixOPA(S, i);
      if (!peutOPA(S, i)) add(S.cash > cours(S, 'r' + i) * CAPITAL * 0.3 + sol ? 6 : 2, `Pour racheter ${nom}, il vous faut d’abord ${SEUIL * 100} % de l’entreprise. Vous en avez ${Math.floor((n / CAPITAL) * 100)} %.`);
      else add(S.cash >= x ? 9 : 4, S.cash >= x ? `Vous pouvez racheter ${nom} dès maintenant, dans l’onglet Bourse.` : `Encore ${f(x - S.cash)} € et ${nom} est à vous.`);
    }
    if (!c.length) add(1, 'Rien à signaler. Continuez ainsi.');
    return c.sort((a, b) => b.p - a.p).slice(0, 3).map((x) => x.t);
  }
  const score = (S) => Math.max(0, Math.round(partGroupe(S) * 5 + valeur(S) / 2000 + filiales(S) * 250 + (S.gagne ? 1000 + Math.max(0, 48 - S.mois) * 25 : 0)));
  // Convertit une partie de la première version : tout est gardé, on repart au début du mois en cours
  function migrer(o) {
    if (!o || o.v === 3) return o; if (o.fin === 'faillite') return null;
    if (o.v === 2) { // les actions des fournisseurs et des clients sont revendues au cours
      for (const id of Object.keys(o.cours)) if (irival(id) < 0) { const n = o.titres[id] || 0; if (n) o[o.phase === 'bilan' || o.phase === 'journal' ? 'creances' : 'cash'] += Math.round(n * o.cours[id][o.cours[id].length - 1]); delete o.cours[id]; delete o.titres[id]; delete o.achatTitres[id]; }
      if (o.phase !== 'bilan' && o.phase !== 'journal') o.livre.debut = o.cash - Object.entries(o.livre).filter(([k]) => k !== 'debut' && k !== 'fin').reduce((s, [, v]) => s + v, 0);
      o.seance = null; o.v = 3; return o;
    }
    if (o.v !== 1) return null;
    const S = creer(o.nom, o.seed, o.niveau); for (const k of ['mois', 'cash', 'pret', 'staff', 'stock', 'val', 'q', 'image', 'ameli', 'assure', 'hist', 'parts', 'dernieres', 'vusD', 'jour']) if (o[k] !== undefined) S[k] = o[k];
    S.limite = Math.ceil(S.mois / 12) * 12; S.creances = o.creances + (o.phase === 'ventes' ? o.ca : 0); S.pcs.famille = o.pc; S.pv.famille = o.pcVal; S.stats = { ...S.stats, ...o.stats };
    o.rivaux.forEach((r, i) => { S.rivaux[i].cap = r.cap; S.rivaux[i].agro = r.agro; S.rivaux[i].stock = r.stock; if (o.filiale === i) S.rivaux[i].filiale = o.mois; });
    for (const id in o.titres) { const n = o.titres[id]; if (n && S.cours[id]) { S.cours[id] = o.cours[id]; S.titres[id] = Math.min(n, 450); S.achatTitres[id] = o.achatTitres[id] || 0; } }
    if (['bilan', 'journal'].includes(o.phase)) { S.mois++; if (S.mois > S.limite) S.limite += 12; }
    S.livre = livreVide(S); nouveauDefi(S); return S;
  }
  function versAchats(S) { if (S.phase === 'embauche') { S.phase = 'achats'; S.encheres = 0; ouvrirEnchere(S); } }

  root.Jeu = { planEquipe, agrandir, prixDirect, racheterDirect, budget, ouvrirDirect, acheterDirect, monterDirect, vendreDirect, clorDirect, cote, PARTS, JOBS, CADENCES, MODELES, PUBS, BUYERS, CLIENTS, AMELIS, NIVEAUX, TITRES, APPORTS, NEWS, DEFIS, DILEMMES, PHASES, STEPS, HAUT, PLANCHER, MAX_PRET, DECOUVERT, TAUX, LOYER, EMBAUCHE, ASSURANCE, CAPITAL, SEUIL, PLAFOND, PRIME, DIVIDENDE, MAXSTAFF,
    creer, migrer, masse, loyer, charges, embaucher, licencier, ameliorer, emprunter, rembourser, ouverte, assurer, cours, cotes, irival, estFiliale, devis, maxAchat, acheterTitre, vendreTitre, portefeuille, tendance, prixOPA, peutOPA, TICS, DELAI, PAR_SEANCE, cotees, ouvrirSeance, tic, fermerSeance, versEquipe, lancerOPA, filiales, valeur,
    versAchats, ouvrirEnchere, battre, besoin, auPlancher, encherefinie, cout1, acheter, cloreEnchere, fermerEnchere, capacite, parOuvrier, dispo, modele, demande, taille, pieces, planAuto, depannage, produire, CONSIGNES, consigne, finTapis, versVentes, totalPC, valPC,
    signer, livrable, livrer, lancerPub, volume, nbOffres, trier, deleguer, saturation, ouvrirVentes, offre, rentabilite, repondre, chanceNego, negocier, prevision, part3, partGroupe, cloturer, continuer, versJournal, choisir, moisSuivant, conseils, score, tarif, part };
})(typeof module !== 'undefined' ? module.exports : window);
