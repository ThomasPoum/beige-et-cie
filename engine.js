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
    { id: 'r', nom: 'Chercheurs', un: 'chercheur', salaire: 5000, par: 10, effet: ['Trouve', 'points'] }, // solo seulement, comme les suivants
    { id: 'f', nom: 'Analystes', un: 'analyste', salaire: 7500, par: 1, effet: ['', ''] },
    { id: 'x', nom: 'Chercheurs en IA', un: 'chercheur en IA', salaire: 25000, par: 1, effet: ['', ''] }, // demande un laboratoire d'IA
  ];
  const CADENCES = [{ id: 'norm', cap: 1, q: 1, def: 0.5 }]; // une seule cadence ; def = part de cartons à corriger au tapis
  // Les modèles : pièces nécessaires, prix de référence du lot, poids habituel dans la demande, mois d'arrivée
  const MODELES = [
    { id: 'bureau', nom: 'Bureau', txt: '0 carte graphique', p: { cpu: 1, mb: 1, gpu: 0, ecr: 1 }, prix: 11700, w: 0.36, des: 1 },
    { id: 'famille', nom: 'Famille', txt: '1 carte graphique', p: { cpu: 1, mb: 1, gpu: 1, ecr: 1 }, prix: 14500, w: 0.4, des: 1 },
    { id: 'gamer', nom: 'Gamer', txt: '2 cartes graphiques', p: { cpu: 1, mb: 1, gpu: 2, ecr: 1 }, prix: 17300, w: 0.24, des: 3 },
    { id: 'serveur', nom: 'Serveur', txt: '2 processeurs, sans écran', p: { cpu: 2, mb: 1, gpu: 0, ecr: 0 }, prix: 12600, w: 0.26, des: 6 },
    { id: 'ia', nom: 'Serveur IA', txt: '2 processeurs, 3 cartes graphiques', p: { cpu: 2, mb: 1, gpu: 3, ecr: 0 }, prix: 21800, w: 0.2, des: 10 },
    // solo : 1 = n'existe pas en coop. En solo, tout modèle au-delà des deux premiers se débloque au labo ; riv = mois où les concurrents le sortent aussi
    { id: 'portable', nom: 'Portable', txt: 'Petit, cher, adoré des cadres', p: { cpu: 1, mb: 1, gpu: 0, ecr: 1 }, prix: 14600, w: 0.3, des: 99, solo: 1 },
    { id: 'station', nom: 'Station pro', txt: '2 processeurs, 2 cartes graphiques', p: { cpu: 2, mb: 1, gpu: 2, ecr: 1 }, prix: 21500, w: 0.18, des: 99, solo: 1 },
    { id: 'ia2', nom: 'Serveur IA Turbo', txt: '2 processeurs, 5 cartes graphiques', p: { cpu: 2, mb: 1, gpu: 5, ecr: 0 }, prix: 29500, w: 0.2, des: 99, solo: 1 },
  ];
  const PUBS = [
    { id: 'affiche', nom: 'Affichettes', cout: 4000, offres: 1, image: 0, txt: '1 offre de plus ce mois-ci' },
    { id: 'radio', nom: 'Radio locale', cout: 10000, offres: 3, image: 0, txt: '3 offres de plus ce mois-ci' },
    { id: 'tele', nom: 'Spot télé', cout: 24000, offres: 4, image: 3, txt: '4 offres de plus, et prix +8 % pendant 3 mois' },
  ];
  const BUYERS = [
    { id: 'coin', nom: 'Le Micro-Coin', type: 'Petite boutique', q: [1, 3], p: [1.04, 1.24], m: ['famille', 'gamer', 'gamer', 'portable'] },
    { id: 'hyper', nom: 'Hyper Prix', type: 'Grande surface', q: [4, 8], p: [0.8, 0.98], m: ['famille', 'famille', 'bureau'] },
    { id: 'ecole', nom: 'Écoles & Mairies', type: 'Appel d’offres', q: [2, 5], p: [0.93, 1.12], m: ['bureau', 'bureau', 'famille'] },
    { id: 'data', nom: 'Hébergix', type: 'Centre de données', q: [2, 7], p: [0.93, 1.14], m: ['serveur', 'serveur', 'ia', 'ia2'] },
    { id: 'labo', nom: 'Minitelligence', type: 'Laboratoire d’IA', q: [2, 5], p: [1, 1.24], m: ['ia', 'ia2'] },
    { id: 'pro', nom: 'Cabinet Équerre', type: 'Architectes et bureaux d’études', q: [1, 5], p: [0.98, 1.2], m: ['portable', 'station', 'station'] },
  ];
  // Contrats spéciaux : k = taille par rapport à l'usine, d = durée en mois, p = prix par rapport au cours
  const CLIENTS = [
    { nom: 'Mairie de Valmont', g: ['mesure', 'volume'], qui: 'ecole', m: 'bureau', k: [0.6, 1], d: [2, 3], p: 1.12, x: 'Tous les guichets de la ville à équiper.' },
    { nom: 'Hôtels Bellerive', g: ['mesure', 'volume'], qui: 'vip', m: 'famille', k: [0.6, 1.1], d: [2, 3], p: 1.14, x: 'Un PC dans chaque hall, de Nice à Brest.' },
    { nom: 'Studio Pixel Noir', g: ['tech', 'mesure'], qui: 'coin', m: 'gamer', k: [0.4, 0.8], d: [2, 3], p: 1.16, image: 3, x: 'Ils signent « Donjon 3D ». Leur logo sur vos cartons vaut de l’or.' },
    { nom: 'Marine nationale', g: ['qualite'], qui: 'ecole', m: 'famille', k: [0.5, 0.9], d: [3, 4], p: 1.3, q: 1.05, x: 'Matériel embarqué. La qualité est contrôlée à la livraison.' },
    { nom: 'Nordika, Danemark', g: ['volume'], qui: 'hyper', m: 'bureau', k: [1.3, 2], d: [3, 4], p: 1.06, x: 'Votre premier contrat à l’export, en grand volume.' },
    { nom: 'Télé-Achat 24', g: ['urgent'], qui: 'vip', m: 'famille', k: [0.6, 0.9], d: [1, 1], p: 1.2, x: 'L’émission passe à la fin du mois. Aucun retard possible.' },
    { nom: 'Cybercafés Le Modem', g: ['volume', 'mesure'], qui: 'coin', m: 'gamer', k: [0.7, 1.2], d: [3, 4], p: 1.1, x: 'Vingt salles ouvrent cette année.' },
    { nom: 'Centre de données Hébergix', g: ['volume', 'mesure'], qui: 'data', m: 'serveur', k: [0.7, 1.3], d: [2, 3], p: 1.16, x: 'Un hangar entier à remplir de serveurs. Rien que des serveurs.' },
    { nom: 'Banque du Rhône', g: ['qualite'], qui: 'ecole', m: 'serveur', k: [0.5, 0.9], d: [2, 3], p: 1.3, q: 1.05, x: 'Leurs comptes tournent encore sur papier. La qualité est contrôlée.' },
    { nom: 'Institut des nuages', g: ['volume', 'tech'], qui: 'labo', m: 'serveur', k: [0.8, 1.2], d: [3, 4], p: 1.14, x: 'Pour prévoir la pluie, il faut énormément de calculs.' },
    { nom: 'Minitelligence', g: ['tech', 'urgent'], qui: 'labo', m: 'ia', k: [0.4, 0.8], d: [2, 3], p: 1.22, image: 3, x: 'Leur IA répond à tout, souvent de travers. Elle a faim de puces.' },
    { nom: 'Jeux d’échecs Grand Roque', g: ['urgent'], qui: 'data', m: 'ia', k: [0.3, 0.6], d: [1, 2], p: 1.3, x: 'Ils veulent battre le champion du monde avant l’été.' },
    { nom: 'Compagnie Air Béret', g: ['mesure', 'qualite'], qui: 'pro', m: 'portable', k: [0.4, 0.9], d: [2, 3], p: 1.18, x: 'Un portable pour chaque pilote, et un pour le chat du patron.' },
    { nom: 'Studios Grand Écran', g: ['tech', 'urgent'], qui: 'pro', m: 'station', k: [0.3, 0.7], d: [2, 3], p: 1.2, image: 3, x: 'Ils préparent un film avec des dinosaures en images de synthèse.' },
    { nom: 'Projet Cerveau national', g: ['tech', 'volume'], qui: 'labo', m: 'ia2', k: [0.3, 0.6], d: [2, 4], p: 1.25, x: 'Top secret. Ils ont juste besoin de beaucoup, beaucoup de calcul.' },
  ];
  // Contrats du solo : chaque genre a son intérêt et son piège. k = part d'un mois d'usine, d = durée en mois, p = prix par rapport au marché, pen = pénalité si rien n'est livré
  const GENRES = {
    mesure: { nom: 'Commande classique', k: [0.5, 1.1], d: [2, 3], p: [0.99, 1.1], pen: 0.28 },
    volume: { nom: 'Gros volume', k: [1.4, 2.6], d: [3, 4], p: [0.82, 0.95], pen: 0.28 },
    urgent: { nom: 'Livraison urgente', k: [0.35, 0.95], d: [1, 1], p: [1.14, 1.32], pen: 0.45 },
    qualite: { nom: 'Qualité contrôlée', k: [0.4, 0.9], d: [2, 3], p: [1.08, 1.2], pen: 0.38, q: 1.05 },
    tech: { nom: 'Dernière génération', k: [0.4, 0.9], d: [2, 4], p: [1.1, 1.26], pen: 0.38 },
  };
  // Améliorations : chaque niveau se recherche au labo (pts), puis s'achète (cout). En coop, pas de labo : tout est achetable, jusqu'au niveau 2
  const AMELIS = [
    { id: 'chaine', nom: 'Chaîne d’assemblage', niv: [{ nom: 'Visseuses électriques', cout: 32000, pts: 20, txt: 'Chaque ouvrier assemble un tiers de PC en plus' }, { nom: 'Chaîne robotisée', cout: 160000, pts: 80, txt: 'Chaque ouvrier assemble deux fois plus qu’à la main' }, { nom: 'Robots de précision', cout: 380000, pts: 240, txt: 'Un tiers de PC en plus par ouvrier' }, { nom: 'Usine sans lumière', cout: 800000, pts: 600, txt: 'Un quart de PC en plus par ouvrier' }] },
    { id: 'banc', nom: 'Banc de test', niv: [{ cout: 22000, pts: 25, txt: 'PC mieux contrôlés, donc vendus plus cher' }, { cout: 70000, pts: 110, txt: 'Encore un peu de prix en plus' }, { cout: 180000, pts: 300, txt: 'Encore un peu de prix en plus' }] },
    { id: 'site', nom: 'Site web marchand', niv: [{ cout: 18000, pts: 20, txt: '2 offres de plus chaque mois, et 6 % en prime' }, { cout: 60000, pts: 90, txt: '2 offres de plus, et 6 % en prime' }, { cout: 150000, pts: 260, txt: '2 offres de plus, et 6 % en prime' }] },
    { id: 'depot', nom: 'Grand entrepôt', niv: [{ cout: 12000, pts: 15, txt: 'Plus de frais de stockage, grossiste moins cher' }, { cout: 40000, pts: 70, txt: 'Grossiste à 15 % au-dessus du cours' }, { cout: 100000, pts: 200, txt: 'Grossiste à 5 % au-dessus du cours' }] },
    { id: 'assistant', nom: 'Assistant IA maison', des: 10, niv: [{ cout: 90000, pts: 150, txt: 'Il trie les clients : 20 % d’offres en plus' }, { cout: 220000, pts: 350, txt: '35 % d’offres en plus au total' }, { cout: 500000, pts: 800, txt: '50 % d’offres en plus au total' }] },
    { id: 'centrale', nom: 'Centrale d’achat', niv: [{ cout: 60000, pts: 50, txt: '8 % de remise sur toutes vos enchères' }, { cout: 150000, pts: 160, txt: '12 % de remise au total' }, { cout: 350000, pts: 420, txt: '15 % de remise au total' }] },
    { id: 'labo', nom: 'Centre de recherche', solo: 1, niv: [{ cout: 30000, pts: 30, txt: 'Vos chercheurs trouvent 30 % plus vite' }, { cout: 110000, pts: 130, txt: '60 % plus vite au total' }, { cout: 300000, pts: 380, txt: '90 % plus vite au total' }] },
    { id: 'agUsine', nom: 'Agent d’usine', cat: 'agents', solo: 1, niv: [{ cout: 120000, pts: 100, txt: 'Prépare le plan et fait tourner l’usine. Encore approximatif' }, { cout: 300000, pts: 280, txt: 'Vise plus juste et contrôle les cartons' }, { cout: 700000, pts: 650, txt: 'Plan parfait, et un contrôle qui rapporte des PC en plus' }] },
    { id: 'agAchat', nom: 'Agent acheteur', cat: 'agents', solo: 1, niv: [{ cout: 150000, pts: 130, txt: 'Achète vos pièces selon vos consignes. Encore maladroit' }, { cout: 350000, pts: 320, txt: 'Sent venir les concurrents et paie moins cher' }, { cout: 800000, pts: 750, txt: 'Attend le tout dernier moment, et rate rarement' }] },
    { id: 'agVente', nom: 'Agent vendeur', cat: 'agents', solo: 1, niv: [{ cout: 150000, pts: 130, txt: 'Livre les contrats et vend. Il laisse filer quelques clients' }, { cout: 350000, pts: 320, txt: 'Choisit toujours les meilleures offres' }, { cout: 800000, pts: 750, txt: 'Négocie chaque vente : 4 % de mieux' }] },
    { id: 'labIA', nom: 'Laboratoire d’IA', cat: 'agents', solo: 1, req: ['m_ia', 1], niv: [{ cout: 500000, pts: 350, txt: 'Embauchez des chercheurs en IA et entraînez vos propres modèles' }, { cout: 1200000, pts: 800, txt: 'Calcul 25 % plus efficace, modèles plus malins' }, { cout: 2500000, pts: 1600, txt: 'Calcul 50 % plus efficace, modèles encore plus malins' }] },
  ];
  // Modèles d'IA : besoin = calcul à fournir (1 = dix serveurs IA pendant un mois), x = chercheurs pour aller à pleine vitesse
  const TAILLES = [{ nom: 'Petit', besoin: 30, x: 1 }, { nom: 'Moyen', besoin: 200, x: 2 }, { nom: 'Grand', besoin: 1200, x: 5 }, { nom: 'Géant', besoin: 8000, x: 10 }, { nom: 'Titanesque', besoin: 50000, x: 20 }];
  const RIVAUX_IA = [{ nom: 'Minitelligence', b: 34, v: 1.9 }, { nom: 'Titan Mind', b: 27, v: 2.2 }, { nom: 'Cerveau national', b: 24, v: 1.6 }], PRENOMS = ['Gérard', 'Monique', 'Jean-Mi', 'Ginette', 'Raoul', 'Josiane', 'Marcel', 'Yvette'];
  // Au labo : modèles d'ordinateurs et composants maison. riv = mois où les concurrents y arrivent seuls
  const RD_MODELES = [{ id: 'gamer', pts: 20, riv: 6 }, { id: 'serveur', pts: 60, riv: 11 }, { id: 'portable', pts: 110, riv: 15, req: ['c_ecr', 1] }, { id: 'ia', pts: 170, riv: 19, req: ['m_serveur', 1] }, { id: 'station', pts: 220, riv: 22, req: ['c_gpu', 1] }, { id: 'ia2', pts: 650, riv: 30, req: ['c_gpu', 3] }];
  const PUCES = { cpu: { nom: 'Processeur Mammouth', chez: 'Silicor' }, gpu: { nom: 'Carte graphique Comète', chez: 'Voxelle' }, ecr: { nom: 'Écran Panorama', chez: 'Cathodix' } }, PTS_PUCE = [45, 110, 220, 400, 650, 1000, 1500, 2200], ROMAIN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], DUREE_LIC = 18;
  // Concurrents : g = croissance mensuelle, rb = taille visée par rapport à la vôtre, m = croissance propre au marché, ruse = chance de viser la pièce qui vous manque, guerre = chance de casser les prix, pat = patience des clients en coop
  const NIVEAUX = [
    { id: 'stage', nom: 'Tranquille', pat: 1.15, m: 0.055, cash: 135000, cap: -1, agro: 0.93, opa: 0.8, g: 0.04, vit: 0.12, rb: 0.3, ruse: 0, guerre: 0, txt: 'Ils grandissent lentement et vous laissent les bonnes affaires' },
    { id: 'patron', nom: 'Équilibré', pat: 1, m: 0.08, cash: 100000, cap: 0, agro: 1, opa: 0.9, g: 0.06, vit: 0.2, rb: 0.42, ruse: 0.25, guerre: 0.12, txt: 'Ils suivent votre croissance et surveillent les enchères' },
    { id: 'requin', nom: 'Coriace', pat: 0.88, m: 0.11, cash: 90000, cap: 1, agro: 1.05, opa: 1.25, g: 0.08, vit: 0.3, rb: 0.6, ruse: 0.6, guerre: 0.22, txt: 'Ils visent les pièces qui vous manquent et cassent les prix' },
    { id: 'legende', nom: 'Légende', pat: 0.78, m: 0.14, cash: 80000, cap: 2, agro: 1.09, opa: 1.6, g: 0.09, vit: 0.4, rb: 0.8, ruse: 0.9, guerre: 0.3, txt: 'Chacun veut devenir aussi gros que vous. Bonne chance' },
  ];
  // Paliers : k multiplie ce que fait chaque employé, la taille des commandes et celle des enchères
  const PALIERS = [
    { nom: 'Garage', k: 1, cout: 0 }, { nom: 'Atelier', k: 3, cout: 50000 }, { nom: 'Fabrique', k: 10, cout: 250000 }, { nom: 'Usine', k: 30, cout: 1000000 }, { nom: 'Complexe', k: 100, cout: 4000000 }, { nom: 'Gigafactory', k: 300, cout: 15000000 },
  ];
  // La Bourse : concurrents, fournisseurs (f_) et gros clients (c_). En coop, seuls les concurrents existent. 1 % d'une entreprise = 10 actions
  const TITRES = [
    { id: 'r0', nom: 'Nova PC', c: 270, sect: 'Concurrent', x: 'Monte quand son usine tourne à plein, baisse quand elle manque de pièces.' },
    { id: 'r1', nom: 'Kilobit', c: 310, sect: 'Concurrent', x: 'Monte quand son usine tourne à plein, baisse quand elle manque de pièces.' },
    { id: 'r2', nom: 'Dupond', c: 230, sect: 'Concurrent', x: 'Monte quand son usine tourne à plein, baisse quand elle manque de pièces.' },
    { id: 'r3', nom: 'Titan', c: 620, sect: 'Concurrent américain', x: 'Le géant du secteur. Cher, mais c’est le dernier obstacle.' },
    { id: 'f_cpu', nom: 'Silicor', c: 420, sect: 'Fournisseur', p: 'cpu', x: 'Vend les processeurs. Plus il s’en achète, y compris par vous, plus son action monte.' },
    { id: 'f_mb', nom: 'Platinium', c: 340, sect: 'Fournisseur', p: 'mb', x: 'Vend les cartes mères. Son activité suit tout le marché.' },
    { id: 'f_gpu', nom: 'Voxelle', c: 300, sect: 'Fournisseur', p: 'gpu', x: 'Vend les cartes graphiques. Le boom de l’IA lui profite directement.' },
    { id: 'f_ecr', nom: 'Cathodix', c: 320, sect: 'Fournisseur', p: 'ecr', x: 'Vend les écrans. Les serveurs n’en ont pas besoin, attention.' },
    { id: 'c_hyper', nom: 'Hyper Prix', c: 260, sect: 'Client', b: 'hyper', w: ['bureau', 'famille'], x: 'Vit de la consommation des ménages.' },
    { id: 'c_data', nom: 'Hébergix', c: 300, sect: 'Client', b: 'data', w: ['serveur'], x: 'Ses centres de données grossissent avec la demande de serveurs.' },
    { id: 'g_soft', nom: 'Fenestra', c: 32000, sect: 'Géant des logiciels', x: 'Ses logiciels tournent sur tous les PC du pays. Solide, mais très sensible aux krachs.' },
    { id: 'g_tel', nom: 'Allô France', c: 24000, sect: 'Géant du téléphone', x: 'Internet passe par ses lignes. Monte doucement, verse de bons dividendes.' },
    { id: 'g_film', nom: 'Studios Lumino', c: 18000, sect: 'Géant du divertissement', x: 'Un succès au cinéma et tout s’envole. Un échec, et tout s’écroule.' },
    { id: 'c_labo', nom: 'Minitelligence', c: 220, sect: 'Client', b: 'labo', w: ['ia', 'ia2'], x: 'Un pari sur l’IA : ça monte très vite, ça tombe aussi vite.' },
  ];
  // Obligations : notes, taux mensuel, risque de défaut mensuel
  const NOTES = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'C'], TXO = [0.0035, 0.0045, 0.006, 0.008, 0.012, 0.018, 0.03], DEFAUT = [0, 0.0003, 0.001, 0.003, 0.008, 0.018, 0.045];
  // sin : sinistre couvert par l'assurance ; m : prix des pièces, dem : nombre d'offres, prix : prix de vente, cap : usine, cash : effet immédiat
  const NEWS = [
    { t: 'Séisme : les usines de puces à l’arrêt', x: 'Les processeurs vont se faire rares. Les prix grimpent dès ce mois-ci.', m: { cpu: 1.4 }, lot: { cpu: 0.6 } },
    { t: 'Surproduction d’écrans en Asie', x: 'Des cargos entiers d’écrans arrivent au port. Les prix s’effondrent.', m: { ecr: 0.65 }, lot: { ecr: 1.4 } },
    { t: 'Le jeu « Donjon 3D » fait un carton', x: 'Tous les joueurs veulent une carte graphique. Les PC Gamer s’arrachent, et les cartes coûtent plus cher.', m: { gpu: 1.35 }, w: { gamer: 2 } },
    { t: 'Rentrée : les écoles s’équipent', x: 'Les commandes publiques affluent, surtout pour des PC Bureau.', dem: 1.3, w: { bureau: 1.9 } },
    { t: 'Grève des transports', x: 'Les ouvriers arrivent en retard. L’usine tournera au ralenti ce mois-ci.', cap: 0.7 },
    { t: 'Un nouveau système sort en magasin', x: 'Il réclame des machines neuves. La demande explose et les prix suivent.', dem: 1.25, prix: 1.08 },
    { t: 'Les ménages serrent la ceinture', x: 'Moins d’acheteurs, et ils négocient dur. Mieux vaut éviter les stocks.', dem: 0.75, prix: 0.93 },
    { t: 'Guerre des prix sur les cartes mères', x: 'Deux fabricants se livrent bataille. C’est le moment de remplir l’entrepôt.', m: { mb: 0.65 }, lot: { mb: 1.3 } },
    { t: 'Incendie chez un fabricant de cartes', x: 'Cartes mères et cartes graphiques coûteront plus cher.', m: { mb: 1.25, gpu: 1.25 } },
    { t: 'Subvention pour les PME', x: 'La région soutient l’assemblage local : 12 000 € sont versés sur votre compte.', cash: 12000 },
    { t: 'Contrôle fiscal surprise', x: 'Une erreur de déclaration vous coûte 8 000 €. Le comptable s’excuse.', cash: -8000 },
    { t: 'Salon de la micro à Paris', x: 'Votre stand attire du monde. Les acheteurs seront plus nombreux.', dem: 1.3 },
    { t: 'Le cours des puces retombe', x: 'Toutes les pièces sont un peu moins chères ce mois-ci.', m: { cpu: 0.85, mb: 0.85, gpu: 0.85, ecr: 0.85 } },
    { t: 'Cambriolage dans la zone industrielle', x: 'Votre entrepôt a été visité cette nuit. Le préjudice est estimé à 16 000 €.', sin: 16000 },
    { t: 'Dégât des eaux à l’atelier', x: 'Une canalisation a lâché au-dessus des établis. La facture s’élève à 11 000 €.', sin: 11000 },
    { t: 'Internet entre dans les salons', x: 'Toutes les familles veulent se connecter. Le PC Famille devient le cadeau de l’année.', dem: 1.15, w: { famille: 1.7 } },
    { t: 'Minitelligence répond à tout', x: 'L’IA française bavarde avec tout le pays. Les laboratoires s’arrachent les serveurs IA, et les cartes graphiques flambent.', des: 10, m: { gpu: 1.35 }, w: { ia: 2.6 }, dem: 1.15 },
    { t: 'Pénurie mondiale de puces', x: 'Les data centers dévorent tout. Processeurs et cartes graphiques deviennent hors de prix.', des: 8, m: { cpu: 1.4, gpu: 1.45 }, prix: 1.08 },
    { t: 'Tout le monde met ses fichiers « en ligne »', x: 'Les centres de données poussent comme des champignons. Il leur faut des serveurs, vite.', des: 6, w: { serveur: 2.3 }, dem: 1.2 },
    { t: 'La bulle de l’IA se dégonfle', x: 'L’IA a conseillé de mettre de la colle sur la pizza. Les investisseurs s’en vont, les cartes graphiques aussi.', des: 11, m: { gpu: 0.65 }, w: { ia: 0.35 } },
    { t: 'Canicule dans les centres de données', x: 'Les serveurs surchauffent, les commandes sont gelées un mois.', des: 7, w: { serveur: 0.45, ia: 0.6 } },
    { t: 'L’État lance son plan Calcul', x: 'Des supercalculateurs pour toutes les universités. Serveurs et serveurs IA sont très demandés.', des: 10, w: { serveur: 1.8, ia: 1.9 }, dem: 1.2 },
    { t: 'Un mois sans histoire', x: 'Le marché est calme. Les affaires suivent leur cours.' },
  ];
  // Pénuries du solo : lot = part des pièces qui arrivent vraiment en salle des ventes. Tirées à part, de temps en temps
  const PENURIES = [
    { t: 'Le détroit d’Ormuz est bloqué', x: 'Les cargos font demi-tour, la cale pleine de processeurs. Les marins jouent aux cartes en attendant.', m: { cpu: 1.2 }, lot: { cpu: 0.45 } },
    { t: 'Plus une puce ne sort de Taïwan', x: 'Panne géante sur toute l’île. Les usines sont dans le noir, les ingénieurs à la plage.', m: { cpu: 1.15, gpu: 1.15 }, lot: { cpu: 0.55, gpu: 0.6 } },
    { t: 'Un porte-conteneurs coincé en travers du canal', x: 'Quatre cents mètres de bateau, zéro marche arrière. Vos écrans regardent passer les chameaux.', m: { ecr: 1.2 }, lot: { ecr: 0.45 } },
    { t: 'Les dockers de Rotterdam croisent les bras', x: 'Les cartes mères dorment dans un hangar, entre deux palettes de tulipes.', m: { mb: 1.2 }, lot: { mb: 0.45 } },
    { t: 'Des pirates détournent un cargo de cartes graphiques', x: 'Ils réclament une rançon, et une manette de plus pour jouer à quatre.', m: { gpu: 1.2 }, lot: { gpu: 0.4 } },
    { t: 'Un écureuil éteint la plus grande usine de puces', x: 'Il a rongé le mauvais câble. Il va bien. La production, non.', m: { cpu: 1.15 }, lot: { cpu: 0.55 } },
    { t: 'Un volcan islandais cloue les avions au sol', x: 'Plus rien n’arrive par les airs. Toutes les pièces manquent un peu, et les pilotes se mettent au tricot.', m: { cpu: 1.08, mb: 1.08, gpu: 1.08, ecr: 1.08 }, lot: { cpu: 0.75, mb: 0.75, gpu: 0.75, ecr: 0.75 } },
    { t: 'Un ministère réquisitionne tous les écrans', x: 'Il en faut six cents pour une salle de contrôle. Personne ne sait ce qu’elle contrôle.', m: { ecr: 1.15 }, lot: { ecr: 0.5 } },
    { t: 'La colle des cartes mères ne colle plus', x: 'Un lot entier part à la poubelle. Le fabricant accuse la météo, la météo ne répond pas.', m: { mb: 1.15 }, lot: { mb: 0.55 } },
    { t: 'Titan achète toute la production de puces', x: 'Officiellement pour ses besoins. Officieusement pour vous embêter.', m: { cpu: 1.2 }, lot: { cpu: 0.45 }, titan: true },
    { t: 'Un douanier distrait libère quarante conteneurs', x: 'Le port déborde de cartes graphiques. Il y en aura pour tout le monde, et même plus.', m: { gpu: 0.85 }, lot: { gpu: 1.5 } },
  ];
  // Lots surprise, une ou deux fois par an : même horloge, une règle changée
  const LOTS = { presse: ['Vente pressée', 'Le vendeur a un avion à prendre : le prix descend deux fois plus vite.'], palette: ['Palette unique', 'Un seul lot, un seul gagnant. Le premier qui craque emporte tout.'], mystere: ['Caisses mystère', 'Environ 25 % moins cher, mais une caisse sur cinq est vide.'] };
  const TITAN = { t: 'L’américain Titan débarque en Europe', x: 'Le numéro un mondial ouvre une usine géante à Rotterdam. Il a de l’argent, et il veut votre place.' };
  // Ce que chaque rachat apporte au groupe
  const APPORTS = ['Son réseau commercial : 3 offres de plus par mois', 'Son usine : 20 % de capacité en plus', 'Son grossiste : dépannage au prix du cours', 'Plus personne ne vous résiste'];
  // Défi du mois : une prime si l'objectif est atteint à la clôture
  const DEFIS = [ // comptés en lots, affichés en PC ; tout grandit avec l'entreprise
    { id: 'affaire', t: (S) => `Achetez ${fr(S.defi.but * 10)} pièces au moins 10 % sous le cours`, but: (S) => joli(6 * echU(S)), prime: 4000 },
    { id: 'nego', t: () => 'Réussissez 2 négociations', but: () => 2, prime: 5000 },
    { id: 'main', t: () => 'Contrôlez 12 cartons sans défaut à l’usine', but: () => 12, prime: 4000 },
    { id: 'marge', t: (S) => `Vendez ${fr(S.defi.but * 10)} PC avec au moins 20 % de marge`, but: (S) => joli(4 * echU(S)), prime: 5000 },
    { id: 'vide', t: () => 'Finissez le mois sans PC en stock', but: () => 1, prime: 4000 },
    { id: 'volume', t: (S) => `Vendez ${fr(S.defi.but * 10)} PC ce mois-ci`, but: (S) => Math.max(6, joli(capacite(S) * 0.95)), prime: 5000 },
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
    { des: 8, t: 'Une IA propose de diriger l’usine', x: 'Elle promet 20 % de production en plus. Elle parle aussi beaucoup de trombones.', a: { l: 'Lui confier les clés', p: 0.6, e: { cap: 1.2 }, m: 'Impressionnant : production +20 % ce mois-ci.', ko: { cash: -12000 }, mko: 'Elle a commandé pour 12 000 € de trombones.' }, b: { l: 'Garder Gérard', m: 'Gérard est soulagé. L’IA boude.' } },
    { t: 'La cafetière a rendu l’âme', x: 'L’atelier entier vous regarde en silence.', a: { l: 'Machine à expresso, 2 500 €', cout: 2500, e: { cap: 1.15 }, m: 'Cadence infernale : production +15 % ce mois-ci.' }, b: { l: 'Du café soluble', p: 0.4, m: 'Ils s’y font.', ko: { cap: 0.9 }, mko: 'Tout le monde bâille : production −10 % ce mois-ci.' } },
  ];
  const LOYER_LOT = 700, LOYER = 6000, STOCKAGE = 300, IMPOT = 0.2, FRAIS = 0.005, CAPITAL = 1000, PRIME = 1.3, SEUIL = 0.25, PLAFOND = 0.45, PLAFOND_AUTRE = 0.6, PAR_MOIS = 100, DIV_ACTION = 0.005, DIVIDENDE = 0.12, TAUX = 0.02;
  const DEPANNAGE = 1.5, STEPS = 36, HAUT = 1.6, PLANCHER = 0.7, MAXSTAFF = 30, PLATEAU = 5, LOYER_PLATEAU = 8000, TRAVAUX = 6000, MOIS_TITAN = 8;
  const PHASES = ['embauche', 'achats', 'production', 'ventes', 'bilan', 'journal', 'bourse', 'plan'];

  // --- Échelle de l'entreprise
  const echU = (S) => PALIERS[S.usine || 0].k, echE = (S) => echU(S) ** 0.92; // unités produites ; argent (les grosses usines coûtent un peu moins par PC)
  const fr = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0'), deux = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(n) || 1)) - 1); return Math.round(n / p) * p; };
  const joli = (n) => (n < 20 ? Math.max(1, Math.round(n)) : deux(n)); // deux chiffres significatifs : 1 200 plutôt que 1 187
  const SERIES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80], serie = (n) => { let p = 1; while (n > 80) { n /= 10; p *= 10; } return SERIES.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)) * p; };
  const embauche = (S) => Math.round(1500 * echE(S)), salaire = (S, j) => Math.round((j.salaire * (['r', 'f', 'x'].includes(j.id) ? echE(S) ** 0.6 : echE(S))) / 100) * 100, coutPub = (S, p) => deux(p.cout * echE(S)), nivA = (S, id) => S.ameli[id] || 0, suiteA = (S, a) => (S.coop && (a.solo || nivA(S, a.id) >= 2) ? null : a.niv[nivA(S, a.id)] || null), coutAmeli = (S, a) => { const n = suiteA(S, a); return n ? deux(n.cout * Math.max(1, echE(S) * 0.6)) : 0; }, nomA = (a, n) => a.niv[n].nom || (n ? `${a.nom} ${ROMAIN[n]}` : a.nom), remise = (S) => [1, 0.92, 0.88, 0.85][nivA(S, 'centrale')], maxPret = (S) => deux(100000 * echE(S)), decouvert = (S) => -deux(15000 * echE(S)), prixAssurance = (S) => deux(1200 * echE(S));
  const texte = (S, x) => String(x).replace(/(\d[\d\s\u00a0\u202f]*)\s?€/g, (m, a) => fr(deux(+a.replace(/\s/g, '') * echE(S))) + ' €').replace(/(\d+) pièces/g, (m, a) => fr(a * echU(S)) + ' pièces');
  const croissance = (S) => Math.min(1.8, 1 + 0.02 * (S.mois - 1)); // le marché de l'informatique grandit tout seul
  // Taille du marché, en lots par mois (solo) : il explose, puis grandit doucement au-delà de 90 000 PC. Passé 15 % du marché, il faut casser ses prix pour vendre
  const marchePC = (S) => { const m = S.mois, x = 45 * 1.24 ** (m - 1), p = 9000 * (1 + 0.01 * Math.max(0, m - 30)); return Math.round(1 / (1 / x ** 2 + 1 / p ** 2) ** 0.5); };
  const emprise = (S) => { const v = (S.sta && S.sta.pcs || []).slice(-3); return v.length ? v.reduce((a, b) => a + b, 0) / v.length / 10 / marchePC(S) : 0; }; // notre part des ventes du pays
  const marchePlein = (S) => !S.coop && volume(S) * 3.5 * echU(S) * croissance(S) > marchePC(S) * 0.9 * (S.news.dem || 1); // vendre plus est impossible, même avec plus de commerciaux
  // Générations : puces, cartes graphiques et écrans progressent d'un cran tous les 10 mois, à partir de la deuxième année. Nos PC valent plus cher en avance, moins cher en retard
  const TECHS = ['cpu', 'gpu', 'ecr'], niveauMarche = (S) => Math.max(0, (S.mois - 13) / 10), niveauNous = (S, p) => (S.rd && S.rd.su['c_' + p]) || 0;
  const avanceTech = (S, m) => { const P = TECHS.filter((p) => modele(m).p[p] > 0); return P.reduce((s, p) => s + Math.max(-2.5, Math.min(1.5, niveauNous(S, p) - niveauMarche(S))), 0) / P.length; };
  const prixTech = (S, m) => (S.coop ? 1 : Math.max(0.68, Math.min(1.18, 1 + avanceTech(S, m) * (avanceTech(S, m) > 0 ? 0.12 : 0.15))));
  const faible = (S, m) => TECHS.filter((p) => modele(m).p[p] > 0).sort((a, b) => niveauNous(S, a) - niveauNous(S, b))[0]; // le composant à améliorer en premier
  const niv = (S) => NIVEAUX.find((n) => n.id === S.niveau) || NIVEAUX[1], vide = () => Object.fromEntries(MODELES.map((m) => [m.id, 0]));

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
  const tarif = (S, id) => part(id).base * mod(S, id) * (S.coop ? 1 : 0.76 + 0.55 * Math.max(0, Math.min(0.6, emprise(S) - 0.15))); // acheter pour tout le pays fait monter les prix

  const agentsNeufs = () => ({ achat: { on: false, max: 100, budget: 80, gros: true }, usine: { on: false, mode: 'demande', quotas: vide() }, vente: { on: false, marge: 5, contrats: true, pub: false } }), iaNeuve = () => ({ serv: { ia: 0, ia2: 0 }, garde: { ia: 0, ia2: 0 }, val: 0, train: null, mods: [], neuf: null });
  function creer(nom, seed, niveau, coop) {
    const N = NIVEAUX.find((n) => n.id === niveau) || NIVEAUX[1];
    const S = {
      v: 7, usine: 0, coop: !!coop, locaux: 2, plan: null, rd: { actif: 'm_gamer', pts: {}, su: {}, file: [], faits: [] }, licences: [], agents: agentsNeufs(), cr: [], ia: iaNeuve(), achM: {}, ordres: {}, flux: {}, lotsAch: {}, causes: {}, faitsB: {}, oblig: [], emises: [], marcheObl: [], incident: 0, sta: {}, chron: [], vm: vide(), vc: vide(), parClient: {}, crB: [], annonces: [], seed: seed | 0, nom: nom || 'Garage Micro', mois: 1, limite: 12, phase: 'embauche',
      niveau: N.id, cash: N.cash, pret: 0, creances: 0, staff: { o: 2, c: 1, a: 1, r: coop ? 0 : 1, f: 0, x: 0 },
      stock: { cpu: 2, mb: 2, gpu: 2, ecr: 2 }, val: { cpu: 5000, mb: 4000, gpu: 3600, ecr: 4400 },
      pcs: vide(), pv: vide(), q: 1, frais: 0, image: 0, pub: null, produit: null, encheres: 0, auc: null, offres: null, iOffre: 0,
      ameli: {}, assure: false, titres: {}, achatTitres: {}, cours: {}, contrats: [], propos: [], evts: [], coutVendus: 0, stats: { pc: 0, nego: 0, bourse: 0, contrats: 0 },
      vendus: 0, ca: 0, hist: [], fin: null, news: { t: 'Un nouvel assembleur ouvre ses portes', x: '' }, dernieres: [],
      rivaux: [
        { nom: 'Nova PC', cap: 8, nerf: 1.05 }, { nom: 'Kilobit', cap: 9, nerf: 0.98 }, { nom: 'Dupond', cap: 7, nerf: 1 },
      ].map((r) => rival(r.nom, r.cap + N.cap, r.nerf * N.agro)),
    };
    PARTS.forEach((p) => { S.flux[p.id] = 30 * p.base; }); TITRES.forEach((x) => { if (coop && irival(x.id) < 0) return; S.cours[x.id] = [x.c]; for (let k = 0; k < 7; k++) S.cours[x.id].unshift(Math.max(5, Math.round(S.cours[x.id][0] * between(S, 0.92, 1.07)))); });
    if (!coop) { S.bo = { k: {}, cy: {} }; TITRES.forEach((x) => { const a = ampleur(x.id); S.bo.cy[x.id] = { v: quatre(1 + a * between(S, -0.6, 0.6)), but: quatre(1 + a * between(S, -1, 1)), reste: int(S, 2, 8) }; }); offresObl(S); tirerAnnonces(S); }
    S.livre = livreVide(S); S.dil = null; S.defi = null; S.vusD = []; nouveauDefi(S);
    return S;
  }
  const rival = (nom, cap, agro) => ({ nom, cap, agro, stock: { cpu: 1, mb: 1, gpu: 1, ecr: 1 }, pris: 0, filiale: 0 });
  const totalPC = (S) => MODELES.reduce((s, m) => s + S.pcs[m.id], 0);
  const valPC = (S) => MODELES.reduce((s, m) => s + S.pv[m.id], 0);
  const modele = (id) => MODELES.find((m) => m.id === id);
  const dispo = (S) => MODELES.filter((m) => (S.coop ? !m.solo && S.mois >= m.des : m.des === 1 || !!S.rd.su['m_' + m.id])), connu = (S, id) => dispo(S).some((m) => m.id === id);
  const filiales = (S) => S.rivaux.filter((r) => r.filiale).length;
  const livreVide = (S) => ({ debut: S.cash, ventes: 0, creances: 0, emprunt: 0, divers: 0, achats: 0, personnel: 0, salaires: 0, loyer: 0, ameli: 0, assurance: 0, pub: 0, bourse: 0, royalties: 0, dividendes: 0, coupons: 0, oblig: 0, ia: 0, elec: 0, opa: 0, filiale: 0, impots: 0, interets: 0 });
  function nouveauDefi(S) {
    let i; do i = int(S, 0, DEFIS.length - 1); while (S.defi && S.defi.id === DEFIS[i].id);
    const d = DEFIS[i]; S.defi = { id: d.id, fait: 0, prime: deux(d.prime * echE(S)), but: d.but(S), ok: false }; S.defi.t = d.t(S);
  }
  const avance = (S, id, n) => { if (S.defi && S.defi.id === id) S.defi.fait = Math.min(S.defi.but, S.defi.fait + n); };
  // Tout mouvement d'argent passe par ici : le relevé du mois est donc toujours juste.
  function mouvement(S, cle, n) { S.cash += n; S.livre[cle] = (S.livre[cle] || 0) + n; }

  // --- Personnel
  const masse = (S) => Math.round(JOBS.reduce((t, j) => t + (S.staff[j.id] || 0) * salaire(S, j), 0) * (S.primes > S.mois ? 1.1 : 1));
  const stockage = (S) => (S.ameli.depot ? 0 : totalPC(S) * STOCKAGE), loyerLocaux = (S, n = S.locaux) => Math.round((n < 2 ? 3500 : LOYER + (n - 2) * LOYER_PLATEAU) * echE(S));
  const loyer = (S) => (S.coop ? Math.round(LOYER * echE(S) + Math.max(0, S.staff.o * parOuvrier(S) - 6 * echU(S)) * LOYER_LOT * (echE(S) / echU(S))) : loyerLocaux(S)) + stockage(S);
  // Locaux (solo) : chaque plateau offre 5 postes. On loue ou on rend des plateaux quand on veut, en début de mois
  const effectif = (S) => JOBS.reduce((t, j) => t + (S.staff[j.id] || 0), 0), places = (S) => S.locaux * PLATEAU, travaux = (S) => deux(TRAVAUX * echE(S));
  function agrandirLocaux(S) { if (S.phase !== 'embauche' || S.coop || S.cash < travaux(S)) return false; mouvement(S, 'ameli', -travaux(S)); S.locaux++; return true; }
  function reduireLocaux(S) { if (S.phase !== 'embauche' || S.coop || S.locaux <= 1 || effectif(S) > places(S) - PLATEAU) return false; S.locaux--; return true; }
  const charges = (S) => masse(S) + loyer(S) + Math.round(S.pret * TAUX) + (S.assure ? prixAssurance(S) : 0);
  function embaucher(S, id) {
    if (S.phase !== 'embauche' || (id === 'x' && !nivA(S, 'labIA')) || S.cash < embauche(S) || (S.coop ? S.staff[id] >= MAXSTAFF : effectif(S) >= places(S))) return false;
    S.staff[id]++; mouvement(S, 'personnel', -embauche(S)); S.recrues = S.recrues || {}; S.recrues[id] = (S.recrues[id] || 0) + 1; return true;
  }
  function licencier(S, id) {
    if (S.phase !== 'embauche' || S.staff[id] <= (S.coop ? 1 : 0)) return false;
    const neuf = S.recrues && S.recrues[id] > 0; // annuler une embauche du mois est gratuit
    const cout = neuf ? -embauche(S) : salaire(S, JOBS.find((j) => j.id === id));
    if (S.cash < cout) return false;
    if (neuf) S.recrues[id]--;
    S.staff[id]--; mouvement(S, 'personnel', -cout); return true;
  }
  const coutDepart = (S) => JOBS.reduce((t, j) => { const n = S.staff[j.id] || 0, neuf = Math.min(n, (S.recrues && S.recrues[j.id]) || 0); return t + (n - neuf) * salaire(S, j) - neuf * embauche(S); }, 0);
  function virerTous(S) { if (S.phase !== 'embauche' || S.coop || !effectif(S) || S.cash < coutDepart(S)) return false; JOBS.forEach((j) => { while (S.staff[j.id] > 0 && licencier(S, j.id)); }); return !effectif(S); }

  function ameliorer(S, id) {
    const a = AMELIS.find((x) => x.id === id);
    if (S.phase !== 'embauche' || !a || !suiteA(S, a) || !cherchee(S, a) || S.cash < coutAmeli(S, a) || (S.coop && S.mois < (a.des || 0))) return false;
    mouvement(S, 'ameli', -coutAmeli(S, a)); S.ameli[id] = nivA(S, id) + 1; return true;
  }
  const cherchee = (S, a) => S.coop || (S.rd.su[a.id] || 0) > nivA(S, a.id);

  // --- Recherche : un projet à la fois, une file d'attente derrière. Les chercheurs produisent des points chaque mois
  const pointsRD = (S) => Math.round((S.staff.r || 0) * 10 * (1 + 0.3 * nivA(S, 'labo')) * (1 + interne(S) / 250));
  function projets(S) { // le prochain niveau de chaque piste
    const su = S.rd.su, o = (x) => { const n = su[x.id] || 0; return { ...x, n, fait: Math.min(x.pts, S.rd.pts[x.id] || 0), fini: n >= x.max, bloque: x.req && (su[x.req[0]] || 0) < x.req[1] ? x.req : null }; };
    const M = RD_MODELES.map((m) => o({ id: 'm_' + m.id, cat: 'modeles', m: m.id, nom: modele(m.id).nom, txt: modele(m.id).txt, pts: m.pts, max: 1, req: m.req, riv: m.riv }));
    const P = Object.keys(PUCES).map((k) => { const n = Math.min(PTS_PUCE.length - 1, su['c_' + k] || 0), rat = niveauMarche(S) >= n + 1; return o({ id: 'c_' + k, cat: 'puces', p: k, nom: `${PUCES[k].nom} ${ROMAIN[n]}`, txt: rat ? 'Rattrapage : le marché l’a déjà, donc moitié moins de recherche' : `Nouvelle génération : vos ${k === 'gpu' ? 'PC à carte graphique' : k === 'ecr' ? 'PC à écran' : 'ordinateurs'} prennent de l’avance, et vous obtenez une licence`, pts: Math.round(PTS_PUCE[n] * (rat ? 0.5 : 1)), max: PTS_PUCE.length, riv: 13 + 10 * (n + 1) }); });
    const A = AMELIS.map((a) => { const n = Math.min(a.niv.length - 1, su[a.id] || 0); return o({ id: a.id, cat: a.cat || 'machines', req: a.req, nom: nomA(a, n), txt: a.niv[n].txt, pts: a.niv[n].pts, max: a.niv.length }); });
    return [...M, ...P, ...A];
  }
  const projet = (S, id) => projets(S).find((p) => p.id === id);
  function chercher(S, id) { // met un projet en tête ; l'ancien passe derrière, sans rien perdre
    const p = projet(S, id); if (!p || p.fini || p.bloque || S.rd.actif === id) return false; const av = S.rd.actif; S.rd.file = S.rd.file.filter((x) => x !== id); if (av) S.rd.file.unshift(av); S.rd.actif = id; return true;
  }
  function enFile(S, id) { const p = projet(S, id), F = S.rd.file; if (F.includes(id)) { S.rd.file = F.filter((x) => x !== id); return true; } if (!p || p.fini || p.bloque || S.rd.actif === id || F.length >= 5) return false; if (!S.rd.actif) S.rd.actif = id; else F.push(id); return true; }
  function avancerRD(S) { // fin de mois
    let reste = pointsRD(S), garde = 0; S.rd.faits = []; S.rd.perdus = 0;
    while (reste > 0 && S.rd.actif && garde++ < 20) {
      const p = projet(S, S.rd.actif); if (!p || p.fini || p.bloque) { S.rd.actif = S.rd.file.shift() || null; continue; }
      const q = Math.min(reste, p.pts - p.fait); S.rd.pts[p.id] = p.fait + q; reste -= q;
      if (S.rd.pts[p.id] >= p.pts) { S.rd.su[p.id] = p.n + 1; S.rd.pts[p.id] = 0; S.rd.faits.push({ id: p.id, nom: p.nom, cat: p.cat, avance: p.riv ? p.riv - S.mois : 0 }); chroniquer(S, `Labo : ${p.nom}`); S.stats.trouve = (S.stats.trouve || 0) + 1; if (p.p) S.licences.push({ id: `${p.p}${p.n + 1}`, p: p.p, nom: p.nom, chez: PUCES[p.p].chez, riv: p.riv, mode: '', reste: 0, gagne: 0 }); S.rd.actif = S.rd.file.shift() || null; }
    }
    S.rd.perdus = reste;
  }
  // --- Licences : une puce trouvée se loue à son fabricant. Plus on est en avance sur les concurrents, plus elle vaut cher
  const ventesFab = (S, p) => { const lots = S.rivaux.reduce((t, r) => t + r.cap, 0) + Math.min(((S.sta && S.sta.capacite || []).slice(-1)[0] || 60) / 10, marchePC(S) * 0.5); /* capacité du mois passé : embaucher une heure ne gonfle pas une licence */ return Math.round(lots * tarif(S, p) * 5); }; // ventes mondiales du fabricant ce mois-ci
  const tauxLic = (S, l) => Math.round(Math.max(1, Math.min(7, 4 + (l.riv - S.mois) * 0.25)) * 10) / 10;
  // Ce qu'une puce rapporte suit le marché du pays (au plus le triple du départ), puis s'effondre quand la concurrence la dépasse. Les licences signées avant cette règle gardent leurs conditions
  const vieille = (l) => !!l.mode && !l.base, vigueur = (S, l) => (vieille(l) ? 1 : Math.max(0.05, Math.min(1, 1 - (S.mois - l.riv) / 10)));
  const royaltie = (S, l) => Math.round(((vieille(l) ? ventesFab(S, l.p) : Math.min(marchePC(S), 3 * (l.base || marchePC(S))) * 2 * tarif(S, l.p)) * (l.pct || tauxLic(S, l)) * vigueur(S, l)) / 100);
  const forfait = (S, l) => deux((royaltie(S, l) * 10 * Math.max(0.5, vigueur(S, l))) / vigueur(S, l)), BONUS_EXCLU = 0.08; // un fabricant paie comptant, même une puce un peu passée
  function licencier2(S, k, mode) {
    const l = S.licences[k]; if (!l || l.mode || !ouverte(S) || !['royalties', 'forfait', 'exclu'].includes(mode)) return false;
    const n = forfait(S, l); l.pct = tauxLic(S, l); l.base = marchePC(S); if (mode === 'forfait') { mouvement(S, 'royalties', n); l.gagne = n; l.reste = 0; } else l.reste = DUREE_LIC; l.mode = mode; return true;
  }
  const bonusPuces = (S, m) => { if (S.coop) return 1; const g = modele(m).p.gpu > 0, ex = (p) => S.licences.reduce((x, l) => (l.p === p && l.mode === 'exclu' && l.reste > 0 ? Math.max(x, BONUS_EXCLU * vigueur(S, l)) : x), 0); return 1 + ex('cpu') + (g ? ex('gpu') : 0) + (modele(m).p.ecr ? ex('ecr') : 0); };
  const gainExclu = (S, l) => Math.round(dispo(S).reduce((s, m) => s + (m.p[l.p] ? ((S.vmA && S.vmA[m.id]) || 0) * cote(S, m.id) : 0), 0) * BONUS_EXCLU * vigueur(S, l)); // par mois, d'après les ventes du mois dernier
  const primeur = (S, m) => { const x = !S.coop && RD_MODELES.find((y) => y.id === m); return x && S.mois < x.riv ? 1.1 : 1; }; // premier sur le marché : +10 %

  // Changer de palier : moins de monde, mais chacun produit, vend et encaisse beaucoup plus
  function apercuPalier(S, mesure = capacite) {
    const P = PALIERS[(S.usine || 0) + 1]; if (!P) return null; const u0 = S.usine, s0 = S.staff, f = (n) => Math.max(1, Math.ceil(n * (S.rem ? 0.85 : 0.55))), g = (n) => (n ? f(n) : 0), staff = S.coop ? { o: Math.max(2, f(s0.o)), c: f(s0.c), a: f(s0.a), r: 0 } : { o: g(s0.o), c: g(s0.c), a: g(s0.a), r: s0.r, f: s0.f || 0, x: s0.x || 0 }, av = mesure(S), ch0 = charges(S);
    S.usine = u0 + 1; S.staff = staff; const ap = mesure(S), ch = charges(S); S.usine = u0; S.staff = s0; return { nom: P.nom, cout: deux(P.cout * (S.rem || 1)), k: P.k / PALIERS[u0].k, staff, avant: av, apres: ap, charges0: ch0, charges: ch };
  }
  function monterPalier(S) { const a = apercuPalier(S); if (!a || S.phase !== 'embauche' || S.cash < a.cout) return false; mouvement(S, 'ameli', -a.cout); S.usine++; S.staff = a.staff; S.recrues = {}; chroniquer(S, `Palier ${a.nom}`); return true; }

  // --- Banque, assurance, bourse, rachat
  const ouverte = (S) => !S.fin && S.phase !== 'journal' && S.phase !== 'bilan';

  function assurer(S, oui) { if (!ouverte(S)) return false; S.assure = !!oui; return true; }
  const cours = (S, id) => S.cours[id][S.cours[id].length - 1];
  const irival = (id) => (/^r\d$/.test(id) ? +id[1] : -1);
  const estFiliale = (S, id) => irival(id) >= 0 && !!(S.rivaux[irival(id)] || {}).filiale;
  const titre = (id) => TITRES.find((x) => x.id === id), cotes = (S) => TITRES.filter((x) => (irival(x.id) < 0 ? !S.coop && !!S.cours[x.id] : irival(x.id) < S.rivaux.length));
  const arr = (c) => Math.max(3, Math.round(c * 10) / 10);
  // Acheter fait monter le cours, vendre le fait baisser : l'ordre est servi au prix moyen
  const devis = (S, id, n) => { const c = cours(S, id), k = 1 + (0.4 * n) / CAPITAL / 2; return n >= 0 ? Math.round(n * c * k * (1 + FRAIS)) : Math.round(-n * c * k * (1 - FRAIS)); };
  const limiteMois = (S) => PAR_MOIS + 50 * Math.min(4, S.staff.f || 0), plafond = (id) => Math.floor(CAPITAL * (irival(id) >= 0 ? PLAFOND : PLAFOND_AUTRE)); // plus d'analystes, plus d'ordres possibles par mois
  const maxAchat = (S, id) => { if (S.coop || !ouverte(S) || estFiliale(S, id)) return 0; let n = Math.max(0, Math.min(plafond(id) - (S.titres[id] || 0), limiteMois(S) - (S.achM[id] || 0), Math.floor(S.cash / cours(S, id)))); while (n > 0 && devis(S, id, n) > S.cash) n--; return n; };
  function bouger(S, id, n) { const h = S.cours[id]; h[h.length - 1] = arr(h[h.length - 1] * (1 + (0.4 * n) / CAPITAL)); }
  function acheterTitre(S, id, n) {
    if (!ouverte(S) || estFiliale(S, id)) return 0; n = Math.min(n, maxAchat(S, id)); if (n <= 0) return 0;
    const v = devis(S, id, n); S.titres[id] = (S.titres[id] || 0) + n; S.achatTitres[id] = (S.achatTitres[id] || 0) + v; mouvement(S, 'bourse', -v); bouger(S, id, n); S.achM[id] = (S.achM[id] || 0) + n; return n;
  }
  function vendreTitre(S, id, n) {
    const a = S.titres[id] || 0; n = Math.min(n, a); if (!ouverte(S) || n <= 0) return 0;
    const v = devis(S, id, -n), pru = S.achatTitres[id] / a;
    S.stats.bourse += Math.round(v - pru * n); S.titres[id] = a - n; S.achatTitres[id] = a === n ? 0 : S.achatTitres[id] - Math.round(pru * n); mouvement(S, 'bourse', v); bouger(S, id, -n); return n;
  }
  const portefeuille = (S) => Math.round(cotes(S).reduce((s, x) => s + (S.titres[x.id] || 0) * cours(S, x.id), 0));
  // Détenir des parts d'un fournisseur ou d'un client donne un avantage dès 25 %, doublé à 50 %
  const avantage = (S, id) => { const n = (S.titres || {})[id] || 0; return S.coop ? 0 : n >= 500 ? 2 : n >= 250 ? 1 : 0; };
  const remiseP = (S, p) => remise(S) * (S.pacte && S.pacte.fin > S.mois ? 0.94 : 1) * (1 - 0.03 * S.rivaux.filter((v) => v.filiale && v.fi && v.fi.pieces).length) * (1 - 0.06 * avantage(S, 'f_' + p));

  // --- Pourquoi un cours bouge : valeur réelle de l'activité, actualité, et une petite part de hasard
  const taille0 = PARTS.reduce((s, p) => s + 30 * p.base, 0), echMarche = (S) => PARTS.reduce((s, p) => s + S.flux[p.id], 0) / taille0;
  // Chaque entreprise a ses bonnes et ses mauvaises périodes, de durée et d'ampleur tirées au sort : elle glisse vers un « but », puis en change
  const quatre = (x) => Math.round(x * 1e4) / 1e4, ampleur = (id) => (irival(id) >= 0 ? 0.22 : id === 'g_film' ? 0.45 : id === 'g_tel' ? 0.16 : 0.34);
  const cycle = (S, id) => (S.coop ? 1 : (bo(S).cy[id] || { v: 1 }).v);
  function majCycles(S) { const C = bo(S).cy; for (const id in C) { const c = C[id]; if (c.reste <= 0) { c.but = quatre(1 + ampleur(id) * between(S, -1, 1)); c.reste = int(S, 2, 9); } c.v = quatre(c.v + (c.but - c.v) / c.reste); c.reste--; } }
  // S.bo : k = facteur propre à un titre, cy = ses périodes. Une partie commencée avant garde la valeur de ses actions, qui repart de là
  function bo(S) {
    if (S.bo) return S.bo; const k = {}, cy = {};
    TITRES.forEach((x, n) => { const i = irival(x.id), ok = i < 0 || S.rivaux[i]; if (ok) k[x.id] = quatre(valeurAvant(S, x.id) / valeurNeuve(S, x.id)); cy[x.id] = { v: quatre(1 + (i >= 0 ? 0.18 : x.id === 'g_film' ? 0.4 : x.id === 'g_tel' ? 0.14 : 0.3) * Math.sin(((S.mois + n * 3.7) * 6.283) / (9 + ((n * 5) % 8)))), but: 1, reste: 3 + (n % 5) }; });
    return (S.bo = { k, cy });
  }
  // Annonces du mois : publiées dans la presse, elles agissent sur le cours à la fin du mois. Une rumeur se trompe 4 fois sur 10
  const ANNONCES = {
    h: ['décroche la commande d’un ministère', 'recrute l’ingénieure la plus en vue du secteur', 'fait la une du journal de 20 heures', 'annonce des bénéfices records', 'signe avec une chaîne de supermarchés', 'ouvre un site flambant neuf'],
    b: ['rappelle 5 000 claviers défectueux', 'perd son directeur, parti élever des chèvres', 'voit son site principal privé de courant', 'est moqué dans une émission très regardée', 'se trompe d’un zéro dans ses comptes', 'découvre des souris, les vraies, dans ses serveurs'],
  };
  function tirerAnnonces(S) { const R0 = rang(S), L = cotesVues(S).filter((x) => !estFiliale(S, x.id)), A = []; for (let k = 0, n = S.mois < 3 ? 1 : int(S, 2, 3); k < n && L.length; k++) { const x = L.splice(int(S, 0, L.length - 1), 1)[0], h = rnd(S) < 0.5, R = ANNONCES[h ? 'h' : 'b'], sur = R0 < 3 || rnd(S) < 0.5; A.push({ id: x.id, t: R[int(S, 0, R.length - 1)], d: Math.round(between(S, 0.05, 0.12) * (h ? 1 : -1) * 1000) / 1000, sur, vrai: sur || rnd(S) < 0.6 }); const h0 = S.cours[x.id], a = A[A.length - 1]; if (S.mois > 1 && h0.length > 1) h0[h0.length - 1] = arr(h0[h0.length - 1] * (1 + a.d * (sur ? 0.35 : 0.2) * Math.max(0, reaction(S, x.id, a.d)))); } S.annonces = A; } // le cours réagit déjà un peu le jour de l'annonce
  // Rangs d'investisseur : la Bourse s'ouvre par étapes, une nouveauté à la fois. ok = condition, ou à défaut le mois de secours
  const RANGS = [
    { nom: 'Curieux', quoi: 'Trois concurrents en Bourse', x: 'Achetez quand une bonne nouvelle tombe, vendez avant une mauvaise. L’effet complet arrive à la fin du mois.' },
    { nom: 'Petit porteur', but: 'Possédez 5 % d’une entreprise', ok: (S) => Object.values(S.titres).some((n) => n >= 50) || filiales(S) > 0, mois: 5, quoi: 'Les fournisseurs, et le pourquoi des cours', x: 'Une bonne nouvelle sur une action déjà trop chère ne fait presque rien. Regardez les raisons avant d’acheter.' },
    { nom: 'Actionnaire', but: 'Possédez 10 % d’une entreprise', ok: (S) => S.mois >= 4 && (Object.values(S.titres).some((n) => n >= 100) || filiales(S) > 0), mois: 9, quoi: 'Les clients, les rumeurs et les analystes', x: 'Fini les flèches : à vous de juger si une nouvelle est bonne. Une rumeur est fausse 4 fois sur 10.' },
    { nom: 'Investisseur', but: 'Embauchez un analyste', ok: (S) => S.mois >= 7 && S.staff.f > 0, mois: 14, quoi: 'Le climat du marché, les krachs et les prêts', x: 'Le marché s’emballe, puis s’effondre. La presse donne des signes, mais certains sont trompeurs, et tous les krachs ne s’annoncent pas.' },
    { nom: 'Magnat', but: 'Rachetez une entreprise, ou prêtez de l’argent par une obligation', ok: (S) => S.mois >= 10 && (filiales(S) > 0 || S.oblig.length > 0), mois: 20, quoi: 'Trois géants, vos propres obligations et les ordres automatiques', x: 'Empruntez au public pour viser plus gros, et laissez des ordres surveiller vos actions.' },
  ];
  function rang(S) { if (S.coop) return 5; if (!S.bl) { S.bl = 1; if (S.mois > 2) while (S.bl < 5 && (RANGS[S.bl].ok(S) || S.mois >= RANGS[S.bl].mois)) S.bl++; if (S.emises.length) S.bl = 5; else if (S.oblig.length) S.bl = Math.max(S.bl, 4); } return S.bl; }
  function monterRang(S) { const n = rang(S); S.bNeuf = 0; if (n < 5 && (RANGS[n].ok(S) || S.mois >= RANGS[n].mois)) { S.bl = n + 1; S.bNeuf = S.bl; chroniquer(S, `Bourse : rang ${RANGS[n].nom}`); return true; } return false; }
  const visible = (S, x) => irival(x.id) >= 0 || rang(S) >= (x.id[0] === 'g' ? 5 : x.p ? 2 : 3) || (S.titres[x.id] || 0) > 0, cotesVues = (S) => cotes(S).filter((x) => visible(S, x));
  const durete = (S) => ({ stage: 0.7, patron: 1, requin: 1.2, legende: 1.45 }[S.niveau] || 1);
  const bruit = (S, id, k) => { const h = Math.sin(S.mois * 12.9898 + k * 4.1 + id.charCodeAt(0) * 78.233 + id.charCodeAt(id.length - 1) * 37.719 + id.charCodeAt(Math.min(2, id.length - 1)) * 9.17) * 43758.5453; return h - Math.floor(h) - 0.5; }; // stable pendant tout le mois
  function estimer(S, id) { // les analystes donnent une fourchette, pas un prix
    const n = S.staff.f || 0; if (!n) return null; const v = fonda(S, id), l = (0.34 * durete(S)) / (1 + n) + 0.05, c = v * (1 + bruit(S, id, 3) * 1.5 * l); return { bas: c * (1 - l), haut: c * (1 + l) };
  }
  // Une nouvelle compte moins quand le prix l'a déjà avalée : bonne nouvelle sur une action chère, mauvaise sur une action bradée
  const reaction = (S, id, d) => { const k = cours(S, id) / fonda(S, id) - 1; return Math.max(-0.35, Math.min(1, 1 - 3 * Math.max(0, d > 0 ? k - 0.04 : -k - 0.04))); };

  // Climat de la Bourse : calme, euphorie, alerte (les signes sont dans la presse), krach, reprise. Durées tirées au sort, et certaines alertes retombent toutes seules
  const SIGNES = {
    calme: ['Les investisseurs digèrent leur déjeuner. Rien à signaler.', 'Séances tranquilles, petits volumes.', 'La Bourse suit l’activité, sans excès.'],
    euphorie: ['Le coiffeur de Gérard donne des conseils en Bourse.', 'On fait la queue pour acheter des actions, n’importe lesquelles.', '« Cette fois, c’est différent », assure un expert à la télé.', 'Une société sans produit ni client entre en Bourse et double.'],
    alerte: ['La Banque centrale relève ses taux sans prévenir.', 'Un grand fonds vend tout, en silence.', 'Des patrons revendent discrètement leurs propres actions.', 'Les commandes ralentissent, mais les cours l’ignorent encore.'],
    krach: ['Panique : tout le monde vend, personne n’achète.', 'Les courtiers ne répondent plus au téléphone.'],
    reprise: ['Les plus courageux rachètent à bas prix.', 'Le pire semble passé. Les bonnes affaires ne dureront pas.'],
  };
  const climat = (S) => S.clim || (S.clim = { p: 'calme', reste: 9, signe: 0, dernier: 0 }), sensible = (id) => (id === 'c_labo' ? 1.45 : id === 'g_soft' ? 1.25 : id === 'g_tel' ? 0.6 :  id === 'c_data' ? 1.2 : id === 'c_hyper' ? 0.75 : id.startsWith('f_') ? 1.05 : id === 'r0' ? 1.25 : id === 'r2' ? 0.5 : 0.95); // Nova est fragile, Dupond encaisse
  const TROMPEUR = ['Une rumeur de krach circule à la cantine.', 'Un célèbre investisseur aurait vendu sa maison. Ou pas.', 'Les volumes baissent. Les experts ne sont pas d’accord.'];
  const signe = (S) => { const c = climat(S), L = SIGNES[c.p]; return (c.p === 'calme' || c.p === 'euphorie') && bruit(S, 'marche', c.signe) > 0.5 - 0.16 * durete(S) ? TROMPEUR[c.signe % 3] : L[c.signe % L.length]; }; // certains signes ne veulent rien dire
  function majClimat(S) { // fin de mois : renvoie [cause, effet] commun à tous les titres. Un krach sur trois environ éclate sans alerte
    const c = climat(S), va = (p, a, b) => { c.p = p; c.reste = int(S, a, b); }, pret = S.mois >= 12 && (!c.dernier || S.mois - c.dernier >= 10); let e = null; c.signe++;
    const krach = (sec) => { e = ['Krach : panique générale', -between(S, 0.27, 0.38)]; va('krach', 1, 1); c.dernier = S.mois; c.sec = sec; chroniquer(S, sec ? 'Krach surprise à la Bourse' : 'Krach à la Bourse'); };
    if (c.p === 'calme') { if (--c.reste <= 0 && S.mois >= 9 && rang(S) >= 4) { const r = rnd(S); if (r < 0.22 && pret) krach(1); else if (r < 0.35) va('alerte', 1, 3); else va('euphorie', 2, 7); } }
    else if (c.p === 'euphorie') { e = ['Euphorie générale', 0.04]; if (--c.reste <= 0) { const r = rnd(S); if (r < 0.15 && pret) krach(1); else if (r < 0.3) { e = ['L’euphorie retombe', -0.03]; va('calme', 3, 9); } else va('alerte', 1, 4); } }
    else if (c.p === 'alerte') { if (rnd(S) < 0.5 && pret) krach(0); else if (--c.reste <= 0) { e = ['Fausse alerte', 0.02]; va('calme', 3, 11); } else e = ['Le marché hésite', -0.015]; }
    else if (c.p === 'krach') { e = ['La panique continue', -between(S, 0.03, 0.1)]; va('reprise', 2, 6); }
    else { e = ['La confiance revient', 0.055]; if (--c.reste <= 0) va('calme', 3, 13); }
    return e;
  }
  const RISQUE = { calme: 0, euphorie: 1, alerte: 2, krach: 1, reprise: 0 }, risque = (S) => { const n = S.staff.f || 0; if (!n) return null; const r = RISQUE[climat(S).p], e = bruit(S, 'risque', 7); return Math.abs(e) > 0.5 - (0.2 * durete(S)) / n ? Math.max(0, Math.min(2, r + (r === 2 || e < 0 ? -1 : 1))) : r; }; // lu par les analystes : 0 faible, 1 moyen, 2 élevé
  const fonda = (S, id) => valeurActivite(S, id) * cycle(S, id);
  // La valeur reconnue à un concurrent suit sa vraie taille, mais lentement : les investisseurs attendent des preuves
  const valeurRivale = (S, i) => valeurNeuve(S, 'r' + i) * (bo(S).k['r' + i] || 1);
  // Les investisseurs ont déjà payé la croissance du secteur : un cours ne monte pas parce que tout le monde grossit (nous compris), mais parce qu'une société fait mieux que ses voisines
  const DERIVE = 0.01;
  function valeurNeuve(S, id) {
    const x = titre(id), i = irival(id), m = Math.min(72, S.mois - 1), v = x.c * (1 + DERIVE) ** m;
    if (i >= 0) { const r = S.rivaux[i], L = S.rivaux.filter((y) => !y.filiale || y === r), moy = L.reduce((s, y) => s + y.cap, 0) / L.length; return v * Math.max(0.6, Math.min(1.5, (r.cap / moy) ** 0.5)) * (1 - 0.4 * Math.max(0, ((S.parts && S.parts[0]) || 0) / 100 - 0.35)) * (1 + filiales(S) * 0.08); } // plus nous leur prenons de clients, moins ils valent
    if (x.p) return v * (S.flux[x.p] / (30 * part(x.p).base) / echMarche(S)) ** 0.6 * (1 + Math.min(0.2, 0.1 * S.licences.filter((l) => l.p === x.p && l.mode && l.mode !== 'exclu' && l.reste > 0).length));
    return v * (id === 'c_labo' ? 1 + Math.min(0.5, Math.max(0, S.mois - 8) * 0.015) : id === 'c_data' ? 1 + Math.min(0.25, Math.max(0, S.mois - 4) * 0.008) : 1);
  }
  function valeurAvant(S, id) { // l'ancien calcul, pour reprendre les parties commencées sans saut de cours
    const x = titre(id), i = irival(id); if (i >= 0) return (S.va && S.va[id]) || 8 * (S.rivaux[i].cap / 8) ** 0.68 * (i === 3 ? 42 : 30) * (1 + S.mois * 0.015) * (1 + filiales(S) * 0.12);
    if (id[0] === 'g') return x.c * ({ g_soft: 1.045, g_tel: 1.03, g_film: 1.038 }[id]) ** Math.min(60, S.mois);
    if (x.p) return (S.flux[x.p] / (30 * part(x.p).base)) ** 0.42 * x.c * (1 + 0.1 * S.licences.filter((l) => l.p === x.p && l.mode && l.mode !== 'exclu' && l.reste > 0).length);
    return x.c * echMarche(S) ** 0.36 * (id === 'c_labo' ? 1 + Math.min(1.5, Math.max(0, S.mois - 8) * 0.05) : id === 'c_data' ? 1 + Math.min(0.8, Math.max(0, S.mois - 4) * 0.03) : 1);
  }
  function majValeurs(S) { S.va = S.va || {}; S.rivaux.forEach((v, i) => { const id = 'r' + i, a = S.va[id] || cours(S, id), e = valeurRivale(S, i) / a - 1; S.va[id] = Math.round(a * (1 + Math.max(-0.06, Math.min(0.055, e * 0.4))) * 10) / 10; }); }
  function valeurActivite(S, id) { // ce que vaut une action, vu l'activité
    const i = irival(id);
    if (i >= 0 && !S.coop) return (S.va && S.va[id]) || valeurRivale(S, i);
    if (i >= 0) return S.rivaux[i].cap * (i === 3 ? 42 : 30) * (1 + S.mois * 0.015) * (1 + filiales(S) * 0.12);
    return valeurNeuve(S, id) * (bo(S).k[id] || 1);
  }
  function causes(S, id) { // [libellé, effet], sans le hasard : c'est ce qu'un bon analyste voit venir
    const x = titre(id), i = irival(id), N = S.news, L = [], add = (t, d) => { if (Math.abs(d) >= 0.004) L.push([t, d]); }, e = fonda(S, id) / cours(S, id) - 1;
    add(e > 0 ? 'Son activité vaut plus que son prix' : 'Son prix dépasse son activité', Math.max(-0.12, Math.min(0.09, e * 0.14)));
    if (i >= 0) { const v = S.rivaux[i], k = v.pris ? (v.pris / v.cap - 0.8) * 0.15 : 0; add(k > 0 ? 'Son usine tourne à plein' : 'Son usine manque de pièces', k); add((N.dem || 1) > 1 ? 'Le marché est porteur' : 'Les acheteurs se font rares', ((N.dem || 1) - 1) * 0.1); }
    else if (x.p) { const m = (N.m && N.m[x.p]) || 1; add(m > 1 ? 'Ses prix de vente grimpent' : 'Il doit casser ses prix', (m - 1) * 0.34); const a = S.lotsAch[x.p] || 0, g = besoinMoyen(S, x.p); if (g && a > g * 1.3) add('Vous lui achetez beaucoup', Math.min(0.05, (a / g - 1) * 0.04)); }
    else { const w = (x.w || []).reduce((s, m) => s * ((N.w && N.w[m]) || 1), 1); add(w > 1 ? 'Son secteur est en plein boom' : 'Son secteur ralentit', Math.max(-0.14, Math.min(0.17, (w - 1) * 0.13))); if (id === 'c_hyper') add((N.dem || 1) > 1 ? 'Les ménages dépensent' : 'Les ménages se serrent la ceinture', ((N.dem || 1) - 1) * 0.2); const v = (S.parClient[x.b] || 0) / Math.max(1, S.ca || 1); if (v > 0.12) add('Il s’équipe chez vous', Math.min(0.05, v * 0.12)); }
    (S.annonces || []).forEach((a) => { if (a.id === id) { const k = reaction(S, id, a.d); L.push([k < 0.35 ? (a.d > 0 ? 'Bonne nouvelle, mais déjà dans le prix' : 'Mauvaise nouvelle, mais déjà dans le prix') : `${x.nom} ${a.t}${a.sur ? '' : ' (rumeur)'}`, a.d * k * (a.sur ? 0.65 : 0.18), a, k]); } });
    return L;
  }
  const besoinMoyen = (S, p) => (capacite(S) * part(p).base ? capacite(S) : 0);
  const attendu = (S, id) => causes(S, id).reduce((s, c) => s + c[1], 0);
  function prevoirCours(S, id) { // avis des analystes : d'autant plus juste qu'ils sont nombreux
    const n = S.staff.f || 0; if (!n) return null; const b = bruit(S, id, 1) * ((0.62 * durete(S)) / (1 + n)), d = attendu(S, id) + b;
    return { d, fiable: Math.round(Math.min(85, 62 - 8 * durete(S) + 6 * n)), avis: d > 0.05 ? 'Forte hausse probable' : d > 0.012 ? 'Hausse probable' : d < -0.05 ? 'Forte baisse probable' : d < -0.012 ? 'Baisse probable' : 'Peu de changement' };
  }
  function installerGeants(S) { if (S.coop) return; TITRES.forEach((x) => { if (x.id[0] === 'g' && !S.cours[x.id]) { const c = arr(fonda(S, x.id)); S.cours[x.id] = [0.95, 0.97, 0.99, 1].map((k) => arr(c * k)); } }); }
  function majCours(S) { // fin de mois
    installerGeants(S);
    const marche = S.coop ? null : majClimat(S), hum = S.coop ? 0 : between(S, -0.035, 0.035); // l'humeur du mois, commune à toute la Bourse
    if (!S.coop) majValeurs(S);
    PARTS.forEach((p) => { const lots = S.rivaux.reduce((s, r) => s + r.pris, 0) + (S.lotsAch[p.id] || 0); S.flux[p.id] = Math.round(0.72 * S.flux[p.id] + 0.28 * Math.max(5 * p.base, lots * tarif(S, p.id))); });
    cotes(S).forEach((x) => {
      const c = cours(S, x.id), h = S.cours[x.id], L = S.coop ? [] : causes(S, x.id).map((k) => (k[2] ? [k[2].vrai ? k[0] : 'La rumeur était fausse', k[2].vrai ? k[2].d * k[3] * 0.7 : -k[2].d * 0.45] : k)).concat(marche ? [[marche[0], marche[1] * (marche[1] < 0 ? sensible(x.id) : 1)]] : []).concat(Math.abs(hum) >= 0.004 ? [[hum > 0 ? 'Toute la Bourse monte' : 'Toute la Bourse recule', hum * sensible(x.id)]] : []), has = between(S, -0.055, 0.05); let d;
      if (S.coop) { const v = S.rivaux[irival(x.id)]; d = has + (v.pris ? (v.pris / v.cap - 0.8) * 0.12 : 0) + ((S.news.dem || 1) - 1) * 0.06 + (fonda(S, x.id) / c - 1) * 0.16; } else d = has + L.reduce((s, k) => s + k[1], 0);
      d = Math.max(-0.5, Math.min(0.3, d)); h.push(arr(c * (1 + d))); if (h.length > (S.coop ? 12 : 48)) h.shift();
      if (!S.coop) { S.causes[x.id] = [...L, ['Humeur du marché', has]].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4); if (Math.abs(d) >= 0.07) { const F = (S.faitsB[x.id] = S.faitsB[x.id] || []); F.push([S.mois, S.causes[x.id][0][0], d]); if (F.length > 14) F.shift(); } }
    });
    if (!S.coop) majCycles(S);
  }
  // Ordres automatiques (2 analystes) : vendre sous -perte %, vendre au-dessus de +gain %, investir chaque mois
  function regler(S, id, cle, v) { if ((S.staff.f || 0) < 2 || !['perte', 'gain', 'mois'].includes(cle)) return false; const o = (S.ordres[id] = S.ordres[id] || { perte: 0, gain: 0, mois: 0 }); o[cle] = Math.max(0, +v || 0); return true; }
  function passerOrdres(S) {
    S.crB = []; if (S.coop || (S.staff.f || 0) < 2) return;
    for (const id in S.ordres) { const o = S.ordres[id], n = S.titres[id] || 0, nom = titre(id).nom; if (estFiliale(S, id) || !S.cours[id]) continue;
      if (n) { const g = (cours(S, id) * n) / S.achatTitres[id] - 1; if ((o.perte && g <= -o.perte / 100) || (o.gain && g >= o.gain / 100)) { const q = vendreTitre(S, id, n); S.crB.push(`${nom} : ${q / 10} % vendus, ${g > 0 ? 'objectif atteint' : 'pour limiter la perte'}`); o.mois = 0; continue; } }
      if (o.mois) { const q = acheterTitre(S, id, Math.floor(Math.min(o.mois, Math.max(0, S.cash * 0.5)) / cours(S, id))); if (q) S.crB.push(`${nom} : ${q / 10} % achetés`); } }
  }

  // --- Obligations. On en achète aux autres, et on émet les siennes
  const sante = (S, em) => { const i = irival(em); if (em === 'etat') return 0; if (i >= 0) { const v = S.rivaux[i], k = v.pris ? v.pris / v.cap : 0.8; return k >= 0.9 ? 2 : k >= 0.75 ? 3 : k >= 0.55 ? 4 : 5; } const h = S.cours[em], g = h[h.length - 1] / h[Math.max(0, h.length - 5)] - 1; return Math.max(1, Math.min(5, (em === 'c_labo' ? 4 : 2) - (g > 0.1 ? 1 : g < -0.1 ? -1 : 0))); };
  function offresObl(S) { const L = cotes(S).filter((x) => !estFiliale(S, x.id)), M = [{ em: 'etat', nom: 'Banque centrale', note: 0, taux: TXO[0], duree: 12 }]; for (let k = 0; k < 3 && L.length; k++) { const x = L.splice(int(S, 0, L.length - 1), 1)[0], n = sante(S, x.id), d = [6, 12, 24][int(S, 0, 2)]; M.push({ em: x.id, nom: x.nom, note: n, taux: Math.round((TXO[n] + d * 0.00006 + between(S, 0, 0.0015)) * 1e4) / 1e4, duree: d }); } S.marcheObl = M; }
  const maxObl = (S, o) => Math.floor(Math.min(S.cash, o.em === 'etat' ? 1e15 : cours(S, o.em) * CAPITAL * 0.15));
  function acheterObl(S, k, n) { const o = S.marcheObl[k]; n = Math.round(n); if (!o || S.coop || !(S.staff.f > 0) || !ouverte(S) || n < 100 || n > maxObl(S, o)) return false; mouvement(S, 'oblig', -n); const d = S.oblig.find((x) => x.em === o.em && x.reste === o.duree && x.taux === o.taux); if (d) d.n += n; else S.oblig.push({ em: o.em, nom: o.nom, note: o.note, taux: o.taux, n, reste: o.duree }); return true; }
  function vendreObl(S, k) { const o = S.oblig[k]; if (!o || !ouverte(S)) return false; mouvement(S, 'oblig', Math.round(o.n * 0.97)); S.oblig.splice(k, 1); return true; }
  const totalObl = (S) => S.oblig.reduce((s, o) => s + o.n, 0), totalEmis = (S) => S.emises.reduce((s, o) => s + o.n, 0), dette = (S) => S.pret + totalEmis(S);
  function maNote(S) { // notre note : endettement, derniers résultats, incidents, filiales
    const a = valeur(S) + dette(S), q = dette(S) / Math.max(1, a), R = (S.sta.resultat || []).slice(-3), L = [['Endettement', q < 0.1 ? 1 : q < 0.25 ? 2 : q < 0.4 ? 3 : q < 0.55 ? 4 : q < 0.7 ? 5 : 6]];
    if (S.mois < 8) L.push(['Société trop jeune', 1]); if (R.filter((x) => x < 0).length >= 2) L.push(['Pertes répétées', 1]); if (S.incident && S.mois - S.incident < 12) L.push(['Remboursement manqué', 2]); if (filiales(S)) L.push(['Groupe solide', -1]);
    return { n: Math.max(0, Math.min(6, L.reduce((s, x) => s + x[1], 0))), L };
  }
  const tauxEmis = (S, d) => Math.round((TXO[maNote(S).n] + 0.001 + d * 0.00006) * 1e4) / 1e4, maxEmis = (S) => (maNote(S).n >= 6 || S.emises.some((o) => o.saisie) ? 0 : Math.max(0, deux((valeur(S) + dette(S)) * 0.6 - dette(S))));
  function emettre(S, n, d) { n = Math.round(n); if (S.coop || !(S.staff.f > 0) || !ouverte(S) || ![6, 12, 24].includes(d) || n < 1000 || n > maxEmis(S)) return false; S.emises.push({ n, taux: tauxEmis(S, d), reste: d, init: n }); mouvement(S, 'oblig', Math.round(n * 0.99)); return true; }
  function rembourserObl(S, k) { const o = S.emises[k]; if (!o || !ouverte(S) || S.cash < o.n) return false; mouvement(S, 'oblig', -o.n); S.emises.splice(k, 1); return true; }
  // Après deux reports, la dette se paie par tranches, prises sur les ventes du mois. Jamais plus que la caisse, et les intérêts prennent au plus la moitié : la dette finit toujours
  const REPORTS = 2, SAISIE = 0.1, tranche = (S, o) => Math.min(o.n + Math.round(o.n * o.taux), Math.round(S.ca * SAISIE));
  function saisir(S, o, c) {
    const p = Math.max(0, Math.min(tranche(S, o), Math.floor(S.cash))), i = Math.min(c, p >> 1), k = Math.min(o.n, p - i); if (i) mouvement(S, 'coupons', -i); if (k) mouvement(S, 'oblig', -k); o.n -= k; S.incident = S.mois;
    if (p) S.evts.push({ ok: !o.n, t: o.n ? 'Tranche de votre dette prise sur les ventes' : 'Votre dette est enfin remboursée', n: -p }); return o.n > 0;
  }
  function echeances(S) { // fin de mois. Un remboursement manqué ne met jamais en faillite : il abîme la note et fait grimper le taux
    S.oblig = S.oblig.filter((o) => {
      if (rnd(S) < DEFAUT[o.note] * (climat(S).p === 'krach' ? 4 : 1)) { const n = Math.round(o.n * 0.4); mouvement(S, 'oblig', n); S.evts.push({ ok: false, t: `${o.nom} ne rembourse plus : vous récupérez 40 % de votre obligation`, n: n - o.n }); return false; }
      mouvement(S, 'coupons', Math.round(o.n * o.taux)); if (--o.reste > 0) return true; mouvement(S, 'oblig', o.n); S.evts.push({ ok: true, t: `Obligation ${o.nom} remboursée`, n: o.n }); return false;
    });
    S.emises = S.emises.filter((o) => {
      const c = Math.round(o.n * o.taux); if (o.saisie) return saisir(S, o, c); if (S.cash >= c) mouvement(S, 'coupons', -c); else { o.n += c; S.incident = S.mois; S.evts.push({ ok: false, t: 'Intérêts de votre obligation impayés : ils s’ajoutent à la dette, et votre note baisse', n: -c }); }
      if (--o.reste > 0) return true; if (S.cash >= o.n) { mouvement(S, 'oblig', -o.n); S.evts.push({ ok: true, t: 'Votre obligation est remboursée', n: -o.n }); return false; }
      S.incident = S.mois; o.taux = Math.round((o.taux + 0.01) * 1e4) / 1e4; o.rep = (o.rep || 0) + 1; if (o.rep > REPORTS) { o.reste = 0; o.saisie = 1; S.evts.push({ ok: false, t: `Troisième échéance manquée : ${SAISIE * 100} % de vos ventes iront chaque mois au remboursement`, n: 0 }); return true; }
      o.reste = 6; S.evts.push({ ok: false, t: 'Remboursement manqué : 6 mois de délai, taux relevé, et votre note plonge', n: 0 }); return true;
    });
  }

  // --- Statistiques : une ligne par mois et par donnée, et une chronique des événements
  function noter(S) {
    const a = {}, L = S.livre, tot = Math.max(1, S.vendus); Object.assign(a, { mois: S.mois, caisse: S.cash, valeur: valeur(S), ca: Math.round(S.ca), resultat: S.resultat, marge: S.ca ? Math.round((S.resultat / S.ca) * 1000) / 10 : 0, pcs: S.vendus * 10, produits: S.produit ? S.produit.n * 10 : 0, stock: totalPC(S) * 10, capacite: capacite(S) * 10, demande: Math.round(lotsDemandes(S) * 10), part: Math.round(S.parts[0] * 10) / 10, groupe: Math.round(partGroupe(S) * 10) / 10, effectif: effectif(S), salaires: -L.salaires, loyer: -L.loyer, achats: -L.achats, qualite: Math.round(S.q * 1000) / 10, prixMoyen: S.vendus ? Math.round(S.ca / tot / 10) : 0, coutMoyen: S.vendus ? Math.round(S.coutVendus / tot / 10) : 0, actions: portefeuille(S), dividendes: L.dividendes || 0, filiales: L.filiale || 0, licences: L.royalties || 0, coupons: L.coupons || 0, dette: dette(S), recherche: pointsRD(S), emprise: Math.round(emprise(S) * 1000) / 10, tech: Math.round((dispo(S).reduce((s, m) => s + prixTech(S, m.id), 0) / dispo(S).length) * 100), titan: S.raid ? S.raid.pct : 0, iaRev: L.ia || 0, calcul: calcul(S) });
    PARTS.forEach((p) => { a['p_' + p.id] = Math.round(tarif(S, p.id) / 10); }); MODELES.forEach((m) => { a['v_' + m.id] = S.vm[m.id] * 10; }); cotes(S).forEach((x) => { a['k_' + x.id] = cours(S, x.id); });
    const n = (S.sta.mois || []).length; for (const k in a) { S.sta[k] = S.sta[k] || Array(n).fill(null); S.sta[k].push(a[k] || 0); } for (const k in S.sta) { while (S.sta[k].length < n + 1) S.sta[k].push(null); if (S.sta[k].length > 72) S.sta[k].shift(); }
    if (S.news.t && S.news.t !== 'Un mois sans histoire') S.chron.push([S.mois, S.news.t, 1]);
  }
  const chroniquer = (S, t) => { if (S.coop) return; S.chron.push([S.mois, t]); if (S.chron.length > 120) S.chron.shift(); };
  function versEquipe(S) { if (S.phase === 'bourse') { S.seance = null; S.phase = 'embauche'; } } // parties commencées avant la nouvelle Bourse

  // Prix garanti : moyenne des trois derniers mois, il ne bouge donc pas pendant qu'on achète
  const moyenne3 = (S, id) => { const h = S.cours[id].slice(-4, -1); return h.reduce((a, b) => a + b, 0) / h.length; };
  const grandeur = (S, i) => Math.max(1, (i === 3 ? 6.7 * (S.rivaux[i].cap / 8) ** 0.3 : 1.3 * (S.rivaux[i].cap / 8) ** 0.5) / (bo(S).k['r' + i] || 1)); // ses usines valent bien plus que son cours
  const MEFIANCE = 1.8, mefiance = (S) => MEFIANCE ** filiales(S), MOIS_OPA_TITAN = 25, EXAMEN = 3; // chaque rachat inquiète les autorités et les actionnaires : le suivant coûte plus cher
  const defense = (S, i) => grandeur(S, i) * mefiance(S) * (S.pacte && S.pacte.fin > S.mois && i === 2 ? 1.5 : 1) * (i === 2 ? 1.15 : 1); // une grosse société se défend : ses actionnaires demandent une prime plus forte
  const prixOPA = (S, i) => Math.round((CAPITAL - (S.titres['r' + i] || 0)) * moyenne3(S, 'r' + i) * PRIME * niv(S).opa * (S.coop ? 1 : defense(S, i)));
  const opaLibre = (S) => (S.coop ? 0 : Math.max(0, ...S.rivaux.map((r) => (r.filiale ? r.filiale + EXAMEN : 0)))); // les autorités examinent le dernier rachat : mois à partir duquel le suivant est possible
  const titanFerme = (S, i) => i === 3 && !S.coop && S.mois < MOIS_OPA_TITAN; // on peut prendre ses actions, pas encore la société
  const peutOPA = (S, i) => !S.rivaux[i].filiale && !titanFerme(S, i) && S.mois >= opaLibre(S) && (S.titres['r' + i] || 0) >= CAPITAL * SEUIL;
  function lancerOPA(S, i) {
    const p = prixOPA(S, i); if (!ouverte(S) || !peutOPA(S, i) || S.cash < p) return false;
    mouvement(S, 'opa', -p); S.rivaux[i].filiale = S.mois; S.titres['r' + i] = 0; S.achatTitres['r' + i] = 0; S.rivaux[i].agro = 0.8; S.rivaux[i].fi = fiNeuve(); delete S.ordres[`r${i}`]; chroniquer(S, `Rachat de ${S.rivaux[i].nom}`);
    S.rivaux.forEach((r, k) => { if (!r.filiale) { r.agro = Math.min(1.25, r.agro + 0.04); r.cap++; const h = S.cours['r' + k]; h[h.length - 1] = arr(h[h.length - 1] * 1.1); } }); return true;
  }
  // --- Les rivaux ont du caractère. Une « affaire » au plus par mois, présentée en début de mois ; sans réponse, c'est l'option « rien »
  const CARACTERE = [
    { t: 'Casseur de prix', x: 'Brade sans prévenir pour vous voler des clients. Son action est nerveuse.' },
    { t: 'Débaucheur', x: 'Propose des ponts d’or à vos meilleurs éléments.' },
    { t: 'Prudent et solide', x: 'Aime les accords. Son action résiste aux krachs, mais il se vend cher.' },
    { t: 'Prédateur', x: 'Ne veut pas vous battre : il veut vous racheter.' },
  ];
  const libre2 = (S, i) => S.rivaux[i] && !S.rivaux[i].filiale, jobS = (S, id) => salaire(S, JOBS.find((j) => j.id === id)), libreMax = (S) => Math.max(0, S.cash);
  const part1 = (S) => deux(Math.max(20000 * echE(S), valeur(S)) * 0.0125); // prix de 1 % de notre propre société
  function tirerAffaire(S) {
    S.affaire = null; S.guerre = null; if (S.pacte && S.pacte.fin <= S.mois) S.pacte = null; const R = S.raid, d = durete(S);
    if (R && !libre2(S, 3)) { S.raid = null; S.calmeRaid = S.mois + 12; } // Titan est à nous : l'attaque s'arrête
    else if (R) { // il ramasse nos actions chaque mois, plus vite pendant un krach ou si l'on perd de l'argent
      R.pct = Math.min(50, Math.round((R.pct + between(S, 2.5, 5) * d * (climat(S).p === 'krach' ? 1.7 : 1) * (S.resultat < 0 ? 1.4 : 1)) * 10) / 10); S.affaire = { k: 'raid', r: 3 }; return;
    }
    if (S.mois < 4) return;
    const L = []; if (libre2(S, 3) && S.mois >= 12 && S.mois > (S.calmeRaid || 0) && S.rivaux.length > 3 && valeur(S) > 0) L.push(['attaque', 0.16 * d]);
    if (libre2(S, 0) && S.parts && S.parts[0] > 12 && S.derA !== 'guerre') L.push(['guerre', 0.24 * d]); const cib = ['r', 'f', 'x', 'c'].filter((j) => (S.staff[j] || 0) >= 2); if (libre2(S, 1) && cib.length && S.mois >= 5 && S.derA !== 'debauche') L.push(['debauche', 0.22 * d]);
    if (libre2(S, 2) && !S.pacte && S.mois >= 5 && S.derA !== 'pacte') L.push(['pacte', 0.12]); if (libre2(S, 2) && capacite(S) && S.derA !== 'lot') L.push(['lot', 0.12]);
    let x = rnd(S); for (const [k, p] of L) { if ((x -= p) > 0) continue;
      S.derA = k;
      if (k === 'attaque') { S.raid = { pct: Math.round(between(S, 4, 8) * 10) / 10, debut: S.mois }; S.affaire = { k: 'raid', r: 3, neuf: true }; chroniquer(S, 'Titan achète vos actions'); }
      if (k === 'guerre') { const V = dispo(S).slice().sort((a, b) => (S.vmA && S.vmA[b.id] || 0) - (S.vmA && S.vmA[a.id] || 0)), m = V[int(S, 0, Math.min(1, V.length - 1))].id; S.affaire = { k, r: 0, m }; S.guerre = { m, prix: 1, dem: 0.5 }; }
      if (k === 'debauche') S.affaire = { k, r: 1, j: cib[int(S, 0, cib.length - 1)] };
      if (k === 'pacte') S.affaire = { k, r: 2 };
      if (k === 'lot') { const p = PARTS[int(S, 0, 3)].id, n = Math.max(2, Math.round(besoin(S, p) * between(S, 0.4, 0.8))); S.affaire = { k, r: 2, p, n, pu: r100(tarif(S, p) * between(S, 0.78, 0.92)) }; }
      return;
    }
  }
  function affaire(S) { // le texte et les choix, calculés à l'affichage
    const a = S.affaire; if (!a || S.coop) return null; const nom = S.rivaux[a.r].nom, O = [], o = (k, l, x, cout = 0) => O.push({ k, l, x, cout, ok: S.phase === 'embauche' && S.cash >= cout });
    if (a.k === 'guerre') { const m = { bureau: 'PC Bureau', famille: 'PC Famille', gamer: 'PC Gamer', serveur: 'serveurs', ia: 'serveurs IA', ia2: 'serveurs IA Turbo', portable: 'portables', station: 'stations pro' }[a.m], c = deux(9000 * echE(S)); o('aligner', 'S’aligner', `Vous baissez ce modèle de 14 %, mais les clients restent`); o('pub', 'Se moquer de lui dans la presse', 'Une chance sur deux de garder les clients au prix fort', c); o('rien', 'Tenir nos prix', 'Deux fois moins de demande sur ce modèle : produisez autre chose'); return { t: `${nom} brade ses ${m}`, x: `« Tout doit disparaître ! » Ses prix sont intenables, mais vos clients regardent ailleurs ce mois-ci.`, O }; }
    if (a.k === 'debauche') { const j = JOBS.find((y) => y.id === a.j), s = jobS(S, a.j); o('garder', 'Le retenir avec une prime', 'Il reste, et il est content', s * 3); o('riposte', 'Débaucher chez eux', 'Une chance sur deux d’en gagner un, sinon vous perdez le vôtre', s * 2); o('rien', 'Le laisser partir', `Un ${j.un} de moins`); return { t: `${nom} drague votre ${j.un}`, x: 'Voiture de fonction, cantine gratuite, et un bureau avec une plante. Il hésite.', O }; }
    if (a.k === 'pacte') { o('oui', 'Signer le pacte', 'Pièces 6 % moins chères pendant 6 mois. En échange, le racheter coûtera 50 % plus cher'); o('rien', 'Rester libres', 'Pas d’accord, pas d’engagement'); return { t: `${nom} propose d’acheter les pièces ensemble`, x: '« À deux, on paie moins. Mais entre alliés, on ne se rachète pas. » Il a apporté des biscuits.', O }; }
    if (a.k === 'lot') { const c = a.n * a.pu; o('oui', `Acheter ${fr(a.n * 10)} pièces`, `${Math.round((1 - a.pu / tarif(S, a.p)) * 100)} % sous le cours du jour`, c); o('rien', 'Non merci', 'Vous verrez aux enchères'); return { t: `${nom} vide son entrepôt`, x: `Il a trop de ${part(a.p).nom.toLowerCase()} et cherche un acheteur discret, tout de suite.`, O }; }
    const R = S.raid, u = part1(S), q = Math.min(10, R.pct); o('rachat', `Racheter ${String(q).replace('.', ',')} % à prix d’or`, 'Sûr, mais cher', Math.round(u * q)); o('presse', 'Crier au scandale dans la presse', 'Une chance sur deux : il recule de 7 %. Sinon, votre image en souffre', deux(15000 * echE(S))); o('pilule', 'Distribuer des actions aux salariés', 'Il recule de 5 %, mais vos salaires coûtent 10 % de plus pendant 6 mois'); o('rien', 'Laisser faire', R.pct >= 25 ? 'Dangereux : à 50 %, tout est à lui' : 'Il continuera d’acheter');
    return { t: a.neuf ? `${nom} achète vos actions en secret` : `${nom} possède ${String(R.pct).replace('.', ',')} % de votre société`, x: a.neuf ? 'Un avocat américain sonne à la porte. « Votre petite affaire nous plaît beaucoup. » À 50 %, il prend votre place.' : R.pct >= 25 ? 'Il réclame un siège au conseil, et touche sa part de vos bénéfices. Le temps presse.' : 'Il touche déjà sa part de vos bénéfices, et il en veut plus.', O, pct: R.pct };
  }
  function repondreAffaire(S, k) { // renvoie { ok, m }
    const A = affaire(S), a = S.affaire, o = A && A.O.find((y) => y.k === k); if (!o || !o.ok) return null; if (o.cout && k !== 'oui') mouvement(S, 'divers', -o.cout); const g = S.guerre; let ok = true, m = ''; S.affaire = null;
    if (a.k === 'guerre') { if (k === 'aligner') { g.prix = 0.86; g.dem = 1.15; m = 'Vous vous alignez : les clients restent.'; } else if (k === 'pub') { ok = rnd(S) < 0.5; if (ok) { S.guerre = null; S.image = Math.max(S.image, 1); m = 'Tout le monde rit, et les clients reviennent chez vous.'; } else m = 'La blague tombe à plat. Les clients vont chez lui.'; } else m = 'Vous tenez bon. Ce modèle se vendra mal ce mois-ci.'; }
    if (a.k === 'debauche') { if (k === 'garder') m = 'Il reste. Et il a demandé une plante, lui aussi.'; else if (k === 'riposte') { ok = rnd(S) < 0.5; if (ok && effectif(S) < places(S)) { S.staff[a.j]++; m = 'Joli coup : c’est leur recrue qui arrive chez vous.'; } else if (ok) m = 'Il reste, mais vos locaux sont pleins pour la recrue.'; else { S.staff[a.j]--; m = 'Raté : il part, avec ses contacts.'; } } else { S.staff[a.j]--; m = 'Il vide son tiroir et emporte l’agrafeuse.'; } }
    if (a.k === 'pacte') { if (k === 'oui') { S.pacte = { fin: S.mois + 6 }; S.rivaux[2].cap = Math.round(S.rivaux[2].cap * 1.08); m = 'Marché conclu, autour d’un café.'; } else m = 'Il remballe ses biscuits.'; }
    if (a.k === 'lot') { if (k === 'oui') { mouvement(S, 'achats', -a.n * a.pu); S.stock[a.p] += a.n; S.val[a.p] += a.n * a.pu; m = 'Livré dans la nuit, sans un bruit.'; } else m = 'Tant pis pour lui.'; }
    if (a.k === 'raid') { const R = S.raid; let b = 0; if (k === 'rachat') { b = Math.min(10, R.pct); m = 'Vos actions reviennent à la maison.'; } else if (k === 'presse') { ok = rnd(S) < 0.5; if (ok) { b = 7; m = 'Le ministre s’en mêle. Titan recule.'; } else { S.image = 0; m = 'L’affaire vous éclabousse. Titan sourit.'; } } else if (k === 'pilule') { b = 5; S.primes = S.mois + 6; m = 'Les salariés défendent leur boîte. Les fiches de paie gonflent.'; } else m = 'Vous ne répondez pas. Lui non plus.'; R.pct = Math.round(Math.max(0, R.pct - b) * 10) / 10; if (R.pct <= 0) { S.raid = null; S.calmeRaid = S.mois + 10; S.stats.raids = (S.stats.raids || 0) + 1; m = 'Titan jette l’éponge. Votre société est à vous, rien qu’à vous.'; chroniquer(S, 'Titan renonce à vous racheter'); } }
    return { ok, m };
  }

  // --- Filiales : dividende demandé, spécialité, prêt, pièces et puces partagées, ouverture du capital
  const fiNeuve = () => ({ div: 12, spe: '', pret: 0, reste: 0, puces: false, pieces: false, ouvert: 0 }), fi = (v) => v.fi || { div: 12, spe: '', pret: 0, puces: false, pieces: false, ouvert: 0 };
  const maFiliale = (S, i) => (S.coop || !ouverte(S) || !S.rivaux[i] || !S.rivaux[i].filiale ? null : (S.rivaux[i].fi = S.rivaux[i].fi || fiNeuve()));
  function reglerFiliale(S, i, cle, v) { const f = maFiliale(S, i); if (!f) return false; if (cle === 'div' && [5, 12, 25].includes(+v)) f.div = +v; else if (cle === 'spe' && (v === '' || connu(S, v))) f.spe = f.spe === v ? '' : v; else if (cle === 'puces' || cle === 'pieces') f[cle] = !f[cle]; else return false; return true; }
  const montantPret = (S, i) => deux(S.rivaux[i].cap * 13700 * 0.6);
  function preterFiliale(S, i) { const f = maFiliale(S, i), n = f && montantPret(S, i); if (!f || f.pret || S.cash < n) return false; mouvement(S, 'oblig', -n); f.pret = n; f.reste = 12; S.rivaux[i].cap = Math.round(S.rivaux[i].cap * 1.2); return true; }
  const valeurFil = (S, i) => cours(S, 'r' + i) * CAPITAL * (S.coop ? 1 : Math.max(1, grandeur(S, i) * 0.4)), prixFiliale = (S, i) => Math.round(valeurFil(S, i) * (1 - fi(S.rivaux[i]).ouvert / 100)); // ses usines comptent, mais on revend toujours moins cher qu'on n'achète
  function ouvrirCapital(S, i) { const f = maFiliale(S, i); if (!f || f.ouvert >= 45 || S.mois - S.rivaux[i].filiale < 6) return false; mouvement(S, 'opa', Math.round(valeurFil(S, i) * 0.15 * 0.85)); f.ouvert += 15; return true; }
  function vendreFiliale(S, i) { const f = maFiliale(S, i); if (!f) return false; mouvement(S, 'opa', prixFiliale(S, i) + f.pret); S.rivaux[i].filiale = 0; S.rivaux[i].fi = null; S.rivaux[i].agro = 1; chroniquer(S, `Vente de ${S.rivaux[i].nom}`); return true; }
  // Ce qu'elle garde la fait grandir, ce qu'elle verse la vide (solo). Le marché l'entraîne aussi, tant qu'il explose
  const ELAN_DIV = { 5: 0.06, 12: 0.015, 25: -0.09 }, combleFiliale = (S, v) => v.cap >= marchePC(S) * 0.6;
  const croitFiliale = (S, v, div = fi(v).div) => Math.min(0.06, (marchePC({ mois: S.mois + 1 }) / marchePC(S) - 1) * 0.3) + (div !== 25 && combleFiliale(S, v) ? 0 : ELAN_DIV[div]);
  function projFiliale(S, i, div, n) { // ce que donnerait ce réglage dans n mois : évolution des ventes, et total versé
    const v = { cap: S.rivaux[i].cap }, m0 = ((S.hist[S.hist.length - 1] || [])[i + 1] || 0) * (1 - fi(S.rivaux[i]).ouvert / 100); let verse = 0;
    for (let k = 0; k < n; k++) { v.cap *= 1 + croitFiliale({ mois: S.mois + k }, v, div); verse += (m0 * v.cap * div) / S.rivaux[i].cap / 100; } return { ventes: v.cap / S.rivaux[i].cap - 1, verse: Math.round(verse) };
  }
  const elanFiliale = (S, v) => { const f = fi(v), su = S.coop ? {} : S.rd.su; return 1 + (f.spe ? 0.08 + 0.25 * (((S.news.w && S.news.w[f.spe]) || 1) - 1) : 0) + (f.puces ? 0.05 * Math.max(su.c_cpu || 0, su.c_gpu || 0) : 0) - (f.pieces ? 0.05 : 0); };

  // --- Intelligence artificielle : des serveurs à nous, des chercheurs, et des modèles qui vieillissent vite
  const garde = (S, m) => (!S.coop && S.ia && nivA(S, 'labIA') && connu(S, m) ? S.ia.garde[m] || 0 : 0); // serveurs gardés chaque mois pour notre labo
  function garderIA(S, m, n) { if (!S.ia || !(m in S.ia.garde)) return false; S.ia.garde[m] = Math.max(0, Math.round(n)); return true; }
  const calcul = (S) => (S.coop || !S.ia ? 0 : Math.round((S.ia.serv.ia + 2 * S.ia.serv.ia2) * (1 + 0.15 * (S.rd.su.c_gpu || 0)) * (1 + 0.25 * Math.max(0, nivA(S, 'labIA') - 1)) * 10) / 10), electricite = (S) => Math.round((S.ia.serv.ia + S.ia.serv.ia2 * 1.6) * 500);
  const interne = (S) => (S.coop || !S.ia ? 0 : S.ia.mods.reduce((m, x) => (x.mode === 'interne' ? Math.max(m, x.score) : m), 0));
  const vitesse = (S, k) => calcul(S) * Math.min(1, (S.staff.x || 0) / TAILLES[k].x), dureeIA = (S, k, fait = 0) => { const v = vitesse(S, k); return v > 0 ? Math.max(1, Math.ceil((TAILLES[k].besoin - fait) / v)) : Infinity; };
  const scorePrevu = (S, k) => Math.round(12 * Math.log10(TAILLES[k].besoin) + 6 * Math.log2(1 + (S.staff.x || 0)) + 4 * nivA(S, 'labIA') + 2 * (S.rd.su.c_gpu || 0));
  const scoreRival = (S, x) => { const k = Math.round(x.b + x.v * Math.max(0, S.mois - 10) ** 0.92), vu = S.ia ? S.ia.mods.reduce((m, y) => (S.mois - y.mois >= 4 ? Math.max(m, y.score) : m), 0) : 0; return k + Math.round(Math.max(0, vu - k) * 0.45); }; // au bout de 4 mois, ils copient nos meilleures idées
  function installer(S, m, n) { n = Math.min(Math.floor(n), S.pcs[m] || 0); if (!S.ia || !['ia', 'ia2'].includes(m) || !nivA(S, 'labIA') || !ouverte(S) || S.offres || n < 1) return 0; const c = (S.pv[m] / S.pcs[m]) * n; S.pcs[m] -= n; S.pv[m] = S.pcs[m] ? S.pv[m] - c : 0; S.ia.serv[m] += n; S.ia.val += c; return n; }
  function entrainer(S, k, nom) { if (!S.ia || !TAILLES[k] || S.ia.train || !ouverte(S) || !nivA(S, 'labIA') || !(vitesse(S, k) > 0)) return false; const P = PRENOMS[S.ia.mods.length % PRENOMS.length]; S.ia.train = { k, nom: String(nom || P).slice(0, 16), fait: 0 }; return true; }
  const marcheIA = (S) => Math.round(6000000 * 1.075 ** Math.max(0, Math.min(40, S.mois - 16)));
  function partsIA(S) { // parts d'usage : un écart de 9 points multiplie les abonnés par 2,7
    const mi = S.ia.mods.map((m, i) => ({ i, nom: m.nom, score: m.score, moi: 1, w: m.mode === 'interne' ? 0 : Math.exp(m.score / 9) })), b = mi.reduce((a, x) => (x.w > (a ? a.w : 0) ? x : a), null); mi.forEach((x) => { if (x !== b) x.w *= 0.4; });
    const L = [...mi, ...RIVAUX_IA.map((x) => ({ nom: x.nom, score: scoreRival(S, x), w: Math.exp(scoreRival(S, x) / 9) }))], t = L.reduce((s, x) => s + x.w, 0); return L.map((x) => ({ ...x, part: x.w / t })).sort((a, c) => c.score - a.score);
  }
  const revenuIA = (S, i) => { const x = partsIA(S).find((y) => y.i === i); return Math.round(marcheIA(S) * (x ? x.part : 0)); };
  function modeIA(S, i, mode) { const m = S.ia && S.ia.mods[i]; if (!m || !ouverte(S) || !['abo', 'pro', 'interne'].includes(mode) || m.mode === mode || m.contrat > 0) return false; if (mode === 'pro') { m.mode = 'abo'; m.fixe = Math.round(revenuIA(S, i) * 0.8); m.contrat = 12; } m.mode = mode; return true; }
  function retirerIA(S, i) { if (!S.ia || !S.ia.mods[i] || S.ia.mods[i].contrat > 0 || !ouverte(S)) return false; S.ia.mods.splice(i, 1); return true; }
  function avancerIA(S) { // fin de mois
    const I = S.ia; if (!I) return; I.neuf = null; I.val *= 0.97; const el = electricite(S); if (el) mouvement(S, 'elec', -el);
    const rev = I.mods.map((m, i) => (m.mode === 'pro' ? m.fixe : m.mode === 'abo' ? revenuIA(S, i) : 0)); I.mods.forEach((m, i) => { if (rev[i]) { m.gagne += rev[i]; mouvement(S, 'ia', rev[i]); } if (m.contrat > 0 && --m.contrat === 0) m.mode = 'abo'; });
    const T = I.train; if (T) { T.fait = Math.round((T.fait + vitesse(S, T.k)) * 10) / 10; if (T.fait >= TAILLES[T.k].besoin) { const m = { nom: T.nom, k: T.k, score: Math.max(1, scorePrevu(S, T.k) + int(S, -3, 5)), mois: S.mois, mode: 'abo', gagne: 0, contrat: 0 }; I.mods.push(m); if (I.mods.length > 6) { const j = I.mods.findIndex((x) => !(x.contrat > 0)); I.mods.splice(j < 0 ? 0 : j, 1); } I.train = null; const L = partsIA(S); I.neuf = { nom: m.nom, score: m.score, rang: 1 + L.findIndex((x) => x.moi && x.nom === m.nom && x.score === m.score) }; S.stats.ias = (S.stats.ias || 0) + 1; if (I.neuf.rang === 1) S.stats.numero1 = 1; chroniquer(S, `IA : ${m.nom}, ${m.score} points`); } }
  }

  const valeur = (S) => Math.round(S.cash + S.creances + valPC(S) + PARTS.reduce((s, p) => s + S.val[p.id], 0) + portefeuille(S) + S.rivaux.reduce((s, r, i) => s + (r.filiale ? valeurFil(S, i) * (1 - ((r.fi && r.fi.ouvert) || 0) / 100) + ((r.fi && r.fi.pret) || 0) : 0), 0) + (S.ia ? Math.round(S.ia.val) : 0) + totalObl(S) - dette(S));
  function emprunter(S, n) { if (!ouverte(S) || n <= 0 || S.pret + n > maxPret(S)) return false; S.pret += n; mouvement(S, 'emprunt', n); return true; }
  function rembourser(S, n) { n = Math.min(n, S.pret); if (!ouverte(S) || n <= 0 || S.cash < n) return false; S.pret -= n; mouvement(S, 'emprunt', -n); return true; }

  // --- Achats : enchère descendante, le prix baisse et chacun se sert
  // Le plan du mois (solo) se décide avant les enchères : les quantités à acheter en découlent
  function planSouhaite(S, cad) { // suit la demande, sans dépasser l'usine ni produire pour rien
    const cap = capacite(S, cad), d = demande(S), L = dispo(S), plan = vide(); ['ia', 'ia2'].forEach((m) => { if (m in d) d[m] += garde(S, m); }); const v = L.map((m) => Math.max(0, d[m.id] - S.pcs[m.id])), tot = v.reduce((a, b) => a + b, 0) || 1, du = vide(); S.contrats.forEach((c) => { if (genOk(S, c)) du[c.m] += parMois(S, c); });
    const sur = L.map((m, i) => Math.min(v[i], Math.max(0, du[m.id] - S.pcs[m.id]))), ts = sur.reduce((a, b) => a + b, 0), k0 = Math.min(1, cap / (ts || 1)), k = tot > ts ? Math.max(0, Math.min(1, (cap - ts) / (tot - ts))) : 0; // les contrats passent d'abord, le marché prend le reste
    L.forEach((m, i) => { plan[m.id] = Math.floor(sur[i] * k0 + (v[i] - sur[i]) * k); }); for (let r = Math.min(cap, Math.round(tot)) - taille(plan), i = 0; r > 0 && i < 60; i++) { const m = L[i % L.length]; if (v[i % L.length] > 0) { plan[m.id]++; r--; } } return plan;
  }
  const besoin = (S, id) => { // pièces à viser pour remplir l'usine selon le plan, ou à défaut selon la demande attendue
    if (S.plan) return pieces(S.plan, id);
    const cap = capacite(S), d = demande(S), s = dispo(S).reduce((x, m) => x + d[m.id], 0) || 1;
    return Math.ceil(dispo(S).reduce((x, m) => x + (cap * d[m.id] * m.p[id]) / s, 0) - 1e-9);
  };
  const manques = (S) => PARTS.map((p) => Math.max(0, besoin(S, p.id) - S.stock[p.id])); // lots à acheter, pièce par pièce
  function versPlan(S) { if (S.phase !== 'embauche' || S.coop) return false; S.phase = 'plan'; S.plan = planPayable(S); return true; }
  const devisPieces = (S) => PARTS.reduce((s, p) => s + Math.max(0, besoin(S, p.id) - S.stock[p.id]) * tarif(S, p.id) * remiseP(S, p.id), 0);
  function planPayable(S) { // le plan proposé tient dans la caisse : mieux vaut moins d'ordinateurs que trois pièces sur quatre
    const P = planSouhaite(S), av = S.plan; for (let k = 20; k >= 0; k--) { S.plan = {}; for (const m in P) S.plan[m] = Math.floor((P[m] * k) / 20); if (devisPieces(S) <= Math.max(0, S.cash) * 0.85) break; } const R = S.plan; S.plan = av; return R;
  }
  const surplus = (S) => { const P = S.plan; if (!P) return { n: 0, gain: 0 }; return PARTS.reduce((s, p) => { const n = Math.max(0, S.stock[p.id] - pieces(P, p.id)); return { n: s.n + n, gain: s.gain + Math.round(n * tarif(S, p.id) * 0.6) }; }, { n: 0, gain: 0 }); };
  function revendrePieces(S) { // dernier recours : les pièces en trop repartent à 60 % du cours
    const x = surplus(S); if (S.phase !== 'production' || S.produit || !x.n) return 0; PARTS.forEach((p) => { const n = Math.max(0, S.stock[p.id] - pieces(S.plan, p.id)); if (n) { S.val[p.id] = Math.max(0, S.val[p.id] * (1 - n / S.stock[p.id])); S.stock[p.id] -= n; } }); mouvement(S, 'achats', x.gain); return x.gain;
  }
  function retourEquipe(S) { if (S.phase !== 'plan') return false; S.phase = 'embauche'; S.plan = null; return true; }
  function sauterEncheres(S) { // les concurrents achètent sans nous ; ce qui manque viendra du grossiste
    if (S.phase !== 'plan') return false; versAchats(S); while (S.phase === 'achats') fermerEnchere(S);
    if (!taille(S.plan)) { S.produit = { n: 0, plan: vide(), cad: 'norm', cout: 0, main: { passe: 1 } }; versVentes(S); } return true;
  }
  function tirerSurprises(S) { // le lot surprise du mois prochain, s'il y en a un
    S.spec = null; if (S.mois >= 3 && S.mois - (S.specM || 0) >= 5 && rnd(S) < 0.35) { const L = Object.keys(LOTS).filter((k) => k !== S.specD); S.spec = S.specD = L[int(S, 0, L.length - 1)]; S.specM = S.mois; S.specP = PARTS[int(S, 0, PARTS.length - 1)].id; }
  }
  // Enchères. Le prix descend, chaque achat le fait un peu remonter, et sous ZONE le vendeur peut partir à tout moment avec ce qui reste.
  // Chaque concurrent a un style dominant, et une fois sur quatre il fait autre chose.
  const PAS = (HAUT - PLANCHER) / STEPS, ZONE = 0.88, r3 = (x) => Math.round(x * 1000) / 1000;
  const STYLES = [['miettes', 'rafle', 'tard'], ['ombre', 'miettes', 'tard'], ['deux', 'rafle', 'tard'], ['moitie', 'deux', 'tard']];
  function planRival(S, v, i, b, ecart) { // achats prévus : q caisses quand le prix passe sous s
    const A = v.agro + ecart, e = (c, d) => r3(A * (c + between(S, -d, d))), st = STYLES[i] || STYLES[2], style = v.filiale ? 'deux' : rnd(S) < 0.74 ? st[0] : st[int(S, 1, 2)], h = (S.habit || []).slice(-4);
    if (style === 'rafle') return [style, [{ s: e(1.14, 0.08), q: b }]];
    if (style === 'tard') return [style, [{ s: e(0.9, 0.05), q: b }]];
    if (style === 'miettes') { const q = Math.max(1, Math.round(b / 7)), s0 = e(1.1, 0.08), L = []; for (let n = b, k = 0; n > 0; n -= q, k++) L.push({ s: r3(s0 - k * 0.045), q: Math.min(q, n) }); return [style, L]; }
    if (style === 'moitie') return [style, [{ s: e(1.02, 0.09), q: -1 }, { s: e(0.9, 0.04), q: b }]];
    if (style === 'ombre') { const m = h.reduce((a, x) => a + x, 0) / (h.length || 1); return h.length >= 3 && Math.max(...h) - Math.min(...h) < 0.16 ? ['suit', [{ s: r3(Math.min(1.4, m + between(S, 0.02, 0.07))), q: b }]] : [style, [{ s: e(0.99, 0.08), q: b }]]; }
    const s = e(1.03, 0.08); return [style, [{ s, q: Math.ceil(b / 2) }, { s: r3(s - between(S, 0.06, 0.16)), q: b - Math.ceil(b / 2) }]];
  }
  function ouvrirEnchere(S) { // u = lots par caisse : les caisses grossissent avec le marché, leur nombre reste lisible
    const p = PARTS[S.encheres], spec = S.spec && S.specP === p.id ? S.spec : null, pal = spec === 'palette', dec = spec === 'mystere' ? 0.75 : 1, ref = r100(tarif(S, p.id) * dec), N = niv(S), bes = Math.max(0, besoin(S, p.id)), manque = Math.max(0, bes - S.stock[p.id]);
    const veut = S.rivaux.map((r) => Math.max(0, Math.ceil(r.cap * 1.05) - r.stock[p.id])), somme = veut.reduce((a, b) => a + b, 0), u = Math.max(1, serie(pal ? Math.max(manque, somme / 4) / 12 : (somme + bes) / 55));
    const auc = { id: p.id, ref, u, spec, dec, pas: 0, k: HAUT, prix: r100(ref * HAUT), total: 0, reste: 0, moi: 0, vides: 0, paye: 0, eux: S.rivaux.map(() => 0), qui: [], riv: [], res: [], rebond: 0, prem: null, depart: r3(ZONE - (ZONE - PLANCHER) * Math.sqrt(rnd(S))), panique: between(S, 0.28, 0.45), clos: false, fin: '' };
    S.rivaux.forEach((r, i) => {
      const malin = !r.filiale && manque > bes * 0.5 && rnd(S) < N.ruse ? 0.06 : 0, b = Math.round(veut[i] / u); // il a vu que cette pièce vous manque
      if (b > 0) { const [style, plan] = planRival(S, r, i, b, malin); auc.riv.push({ i, style, plan, main: 0, prise: 0, leurre: 0, bluff: !r.filiale && S.mois >= 4 && rnd(S) < [0.35, 0.45, 0, 0.12][i] ? r3(plan[0].s + between(S, 0.1, 0.22)) : 0 }); }
      // si le prix devient intéressant, les concurrents font des réserves
      if (!r.filiale && !pal) for (let k = 0, n = int(S, 0, Math.ceil((r.cap * 0.4) / u)); k < n; k++) auc.res.push({ i, s: between(S, 0.7, 0.92) });
    });
    auc.res.sort((a, b) => b.s - a.s); const arrive = (S.news.lot && S.news.lot[p.id]) || 1;
    auc.total = auc.reste = pal ? Math.max(4, Math.ceil((Math.max(manque, somme / 4) / u) * between(S, 1, 1.25))) : Math.max(8, Math.round(((somme * between(S, 0.9, 1.1) + bes * between(S, 1, 1.5)) * arrive) / u));
    S.auc = auc; return auc;
  }
  const auPlancher = () => false; // le vendeur ne brade plus ce qui reste : il repart avec
  function battre(S) { // un battement d'horloge ; renvoie les concurrents servis
    const a = S.auc, servis = []; if (!a || a.clos || a.reste <= 0) return servis;
    const pas = PAS * (a.spec === 'presse' ? 2 : 1), pal = a.spec === 'palette'; let vend = a.rebond; a.rebond = 0; a.pas++; a.k = r3(Math.max(PLANCHER, a.k - pas));
    const prend = (i, q) => { q = Math.min(q, a.reste); if (q <= 0) return; a.reste -= q; a.eux[i] += q; vend += q; for (let n = 0; n < q; n++) a.qui.push(i); S.rivaux[i].stock[a.id] += q * a.u; servis.push(i); };
    for (const v of a.riv) { // trois battements avant d'acheter, il lève la main ; un bluffeur la lève aussi pour rien
      if (a.reste <= 0) break; const L = v.plan[0]; if (!L) { v.main = 0; continue; }
      if (v.i === 0 && v.style === 'miettes' && v.prise && a.reste <= a.panique * a.total) { prend(0, v.plan.reduce((s, x) => s + x.q, 0)); v.plan = []; v.main = 0; continue; } // Nova panique quand le lot se vide
      if (a.k <= L.s) { v.plan.shift(); v.prise++; v.main = 0; prend(v.i, pal ? a.reste : L.q < 0 ? Math.min(Math.ceil(a.reste / 2), Math.ceil(v.plan[0].q * 1.6)) : L.q); if (L.q < 0 && v.plan[0]) v.plan[0].q = Math.max(0, v.plan[0].q - a.eux[v.i]); if (v.plan[0] && !v.plan[0].q) v.plan = []; }
      else if (a.k - 3 * pas <= L.s && !(v.style === 'miettes' && v.prise)) v.main = 1;
      else if (v.bluff && a.k <= v.bluff) { v.main = 1; if (++v.leurre > 3) { v.bluff = 0; v.main = 0; } } else v.main = 0;
    }
    while (a.res.length && a.reste > 0 && a.res[0].s >= a.k) prend(a.res.shift().i, 1);
    if (vend && a.reste > 0) a.k = r3(Math.min(HAUT, a.k + Math.min(0.07, (0.4 * vend) / a.total))); a.prix = r100(a.ref * a.k);
    if (a.reste > 0 && a.k <= a.depart) { a.clos = true; a.fin = 'parti'; } return servis;
  }
  // L'enchère finit quand tout est vendu, quand le vendeur s'en va, ou quand le joueur quitte la salle
  const encherefinie = (S) => !S.auc || S.auc.clos || S.auc.reste <= 0;
  const cout1 = (S) => Math.round(S.auc.prix * remiseP(S, S.auc.id));
  function acheter(S, n) { // n en caisses ; nos achats font aussi remonter le prix
    const a = S.auc; if (!a || encherefinie(S)) return 0;
    const c = cout1(S), q = a.u; if (a.spec === 'palette' && n > 0) n = S.cash >= a.reste * c * q ? a.reste : 0; n = Math.min(n, a.reste, Math.floor(S.cash / (c * q))); if (n <= 0) return 0;
    a.reste -= n; a.moi += n; a.rebond += n; for (let k = 0; k < n; k++) a.qui.push('moi'); if (a.k * a.dec <= 0.9) avance(S, 'affaire', n * q); if (a.prem === null) a.prem = a.k;
    let vide0 = 0; if (a.spec === 'mystere') for (let k = 0; k < n; k++) if (rnd(S) < 0.2) vide0++; a.vides += vide0; const bon = (n - vide0) * q;
    a.paye += n * q * c; S.lotsAch[a.id] = (S.lotsAch[a.id] || 0) + bon; S.stock[a.id] += bon; if (bon) S.val[a.id] += n * q * c; mouvement(S, 'achats', -n * q * c); return n;
  }
  function risqueSalle(S) { // caisses menacées au prochain battement, d'après les mains levées et les habitudes de chacun
    const a = S.auc; return a.riv.reduce((s, v) => { if (!v.main) return s; return s + (a.spec === 'palette' ? a.reste : v.i === 3 ? Math.ceil(a.reste / 2) : Math.ceil((a.total / (a.riv.length + 1)) * (v.i === 2 ? 0.5 : v.i === 0 ? 0.3 : 0.8))); }, 0);
  }
  function cloreEnchere(S) { if (S.auc) S.auc.clos = true; }
  function fermerEnchere(S) { // les concurrents finissent leurs achats entre eux, puis on passe à la pièce suivante
    const a = S.auc; if (a) { if (a.prem !== null) S.habit = [...(S.habit || []), a.prem].slice(-4); if (!a.riv.some((v) => v.prise) || a.clos) { a.riv.forEach((v) => { const r = S.rivaux[v.i]; r.stock[a.id] = Math.max(r.stock[a.id], Math.ceil(r.cap * 0.95)); }); } }
    S.auc = null; S.encheres++;
    if (S.encheres >= PARTS.length) S.phase = 'production'; else ouvrirEnchere(S);
  }
  // Une seule chose à apprendre à la fois
  const lecon = (S) => ({ 1: 'Le prix baisse sans arrêt. Achetez avant les concurrents, mais pas trop tôt. Dans la zone rouge, le vendeur peut partir avec ce qui reste.', 2: 'Une main levée, et ce concurrent achète dans la seconde.', 3: 'Chaque achat fait un peu remonter le prix, les vôtres aussi.', 4: 'Nova et Kilobit lèvent parfois la main pour rien, juste pour vous faire craquer.', 5: 'Kilobit observe à quel prix vous achetez. Changez d’habitudes, ou il passera devant vous.', 9: 'Titan aime prendre la moitié du lot d’un coup. Quand il lève la main, il ne plaisante pas.' })[S.mois] || '';

  // --- Production
  const parOuvrier = (S) => [3, 4, 6, 8, 10][nivA(S, 'chaine')] * echU(S);
  const capacite = (S, cad) => Math.max(S.coop ? 1 : 0, Math.floor((1 + Math.min(0.3, interne(S) / 500)) * S.staff.o * parOuvrier(S) * (cad ? cad.cap : 1) * (S.news.cap || 1) * (S.rivaux[1].filiale ? 1.2 : 1) + 1e-9));
  // Demande attendue par modèle, en lots, contrats compris
  function poids(S) { const o = {}; let s = 0; dispo(S).forEach((m) => { o[m.id] = m.w * ((S.news.w && S.news.w[m.id]) || 1) * (S.guerre && S.guerre.m === m.id ? S.guerre.dem : 1) * TITRES.reduce((k, x) => (x.w && x.w.includes(m.id) ? k * (1 + 0.2 * avantage(S, x.id)) : k), 1); s += o[m.id]; }); for (const k in o) o[k] /= s; return o; }
  function demande(S) {
    const w = poids(S), tot = lotsDemandes(S), o = vide();
    for (const k in w) o[k] = tot * w[k];
    S.contrats.forEach((c) => { o[c.m] += (c.n - c.fait) / Math.max(1, c.fin - S.mois + 1); }); return o;
  }
  const taille = (plan) => MODELES.reduce((s, m) => s + (plan[m.id] || 0), 0);
  const pieces = (plan, id) => MODELES.reduce((s, m) => s + (plan[m.id] || 0) * m.p[id], 0);
  function planAuto(S, cad) { // répartit la production : contrats et demande d'abord, meilleure marge ensuite
    const plan = vide(), cap = capacite(S, cad), d = demande(S), reste = {}, L = dispo(S), st = {}, besoins = {}; let pas = Math.max(1, Math.floor(cap / 60));
    L.forEach((m) => { reste[m.id] = S.plan ? S.plan[m.id] : d[m.id] - S.pcs[m.id]; besoins[m.id] = m.prix - PARTS.reduce((s, p) => s + p.base * m.p[p.id], 0); }); PARTS.forEach((p) => { st[p.id] = S.stock[p.id]; });
    for (let k = 0; k < cap;) {
      const q = Math.min(pas, cap - k); let best = null, bs = 0;
      L.forEach((m) => { if (PARTS.some((p) => st[p.id] < m.p[p.id] * q)) return; const sc = besoins[m.id] * (reste[m.id] > 0 ? 1 + reste[m.id] / cap : 0.3); if (sc > bs) { bs = sc; best = m; } });
      if (!best) { if (q === 1) break; pas = Math.max(1, Math.floor(q / 4)); continue; }
      plan[best.id] += q; reste[best.id] -= q; PARTS.forEach((p) => { st[p.id] -= best.p[p.id] * q; }); k += q;
    }
    return plan;
  }
  function planUsine(S) { // ce que l'usine propose : le plan du mois, complété au grossiste tant que c'est rentable et payable
    const A = planAuto(S); if (S.coop || !S.plan) return A; const libre = S.cash - charges(S) * 0.5, n0 = taille(A), vaut = (P) => MODELES.reduce((s, m) => s + (P[m.id] ? P[m.id] * m.prix * prixTech(S, m.id) : 0), 0), cap = capacite(S);
    for (let k = 10; k > 0; k--) { const P = vide(); for (const m in P) P[m] = Math.floor((S.plan[m] * k) / 10); const n = taille(P); if (n <= n0 || n > cap) continue; const c = depannage(S, P).cout; if (c <= libre && c < (vaut(P) - vaut(A)) * 0.85) return P; }
    return A;
  }
  function depannage(S, plan) { // pièces manquantes pour ce plan, au prix fort
    const k = S.rivaux[2].filiale ? 1 : [DEPANNAGE, 1.3, 1.15, 1.05][nivA(S, 'depot')];
    const l = PARTS.map((p) => ({ p, n: Math.max(0, pieces(plan, p.id) - S.stock[p.id]), pu: r100(tarif(S, p.id) * k * (1 - 0.06 * avantage(S, 'f_' + p.id))) })).filter((x) => x.n);
    return { liste: l, cout: l.reduce((s, x) => s + x.n * x.pu, 0) };
  }
  function produire(S, plan, idCad) {
    const cad = CADENCES.find((c) => c.id === idCad) || CADENCES[0], n = taille(plan), d = depannage(S, plan);
    if (S.phase !== 'production' || S.produit || n > capacite(S, cad) || (d.cout && d.cout > S.cash) || MODELES.some((m) => plan[m.id] < 0 || (plan[m.id] && !connu(S, m.id)))) return -1;
    if (d.cout) { d.liste.forEach(({ p, n: q, pu }) => { S.stock[p.id] += q; S.val[p.id] += q * pu; S.lotsAch[p.id] = (S.lotsAch[p.id] || 0) + q; }); mouvement(S, 'achats', -d.cout); }
    const av = totalPC(S), pu = {}; let cout = 0;
    PARTS.forEach((p) => { pu[p.id] = S.stock[p.id] ? S.val[p.id] / S.stock[p.id] : 0; });
    MODELES.forEach((m) => { const c = (plan[m.id] || 0) * PARTS.reduce((s, p) => s + pu[p.id] * m.p[p.id], 0); S.pv[m.id] += c; S.pcs[m.id] += plan[m.id] || 0; cout += c; });
    PARTS.forEach((p) => { const q = pieces(plan, p.id); S.stock[p.id] -= q; S.val[p.id] = S.stock[p.id] ? S.val[p.id] - pu[p.id] * q : 0; });
    if (n) S.q = (S.q * av + cad.q * n) / (av + n);
    S.produit = { n, plan: { ...plan }, cad: cad.id, cout: Math.round(cout), main: null }; return n;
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
    if (!r) { P.main = { passe: 1 }; if (totalPC(S)) S.q += (S.coop ? 0.02 : 0.045) * (P.n / totalPC(S)); return P.main; }
    const k = S.contrats.some((c) => c.q) ? 2 : 1, dq = Math.max(-0.05, Math.min(S.coop ? 0.1 : 0.085, r.bons * 0.008 - r.rates * 0.015 * k)); /* en solo, au mieux 4 % de plus que le contremaître */ if (totalPC(S)) S.q += dq * (P.n / totalPC(S));
    let plus = Math.round(P.n * Math.min(S.coop ? 0.25 : 0.08, Math.max(0, r.bons - 6) * 0.0125)); if (r.bons >= 12 && P.n) plus = Math.max(1, plus);
    const L = MODELES.filter((m) => P.plan[m.id]).sort((a, b) => P.plan[b.id] - P.plan[a.id]); for (let i = 0; i < plus; i++) S.pcs[L[i % L.length].id]++; // montés avec des pièces récupérées
    S.express = Math.min(4, r.or); S.derCons = consigne(S).id; S.stats.main = (S.stats.main || 0) + r.bons; avance(S, 'main', r.bons);
    P.main = { bons: r.bons, rates: r.rates, or: S.express, plus, dq: Math.round((dq - (S.coop ? 0 : 0.045)) * 100) || 0 }; return P.main;
  }
  function versVentes(S) {
    if (S.phase !== 'production' || !S.produit) return;
    S.phase = 'ventes'; if (!S.coop) ['ia', 'ia2'].forEach((m) => { const n = garde(S, m); if (n) { const q = installer(S, m, n); if (q && S.cr) S.cr.push(['ia', `${fr(q * 10)} serveurs installés au labo`]); } }); S.frais = Math.round(charges(S) / Math.max(1, totalPC(S), capacite(S) * 0.7));
  }

  // --- Publicité et ventes
  function lancerPub(S, id) {
    const p = PUBS.find((x) => x.id === id);
    if (S.phase !== 'ventes' || S.pub || S.offres || S.cash < coutPub(S, p)) return false;
    S.pub = id; mouvement(S, 'pub', -coutPub(S, p)); if (p.image) S.image = p.image; return true;
  }
  // Chaque commercial apporte vraiment 2 offres de plus, sans plafond gênant ; on peut confier la fin de la pile à l'équipe
  const volume = (S) => Math.max(1, Math.round((1 + S.staff.c * 2 + 2 * nivA(S, 'site') + (S.rivaux[0].filiale ? 3 : 0) + avantage(S, 'c_hyper') + avantage(S, 'c_data') + avantage(S, 'c_labo')) * (S.news.dem || 1) * (1 + 0.06 * nivA(S, 'site')) * [1, 1.2, 1.35, 1.5][nivA(S, 'assistant')] * (S.coop ? 1 : 1 + 0.05 * (dispo(S).length - 2))) + (S.pub ? PUBS.find((p) => p.id === S.pub).offres : 0));
  const lotsDemandes = (S) => { const d = volume(S) * 3.5 * echU(S) * croissance(S); return S.coop ? d : Math.min(d, marchePC(S) * 0.9 * (S.news.dem || 1)); };
  const nbOffres = (S) => Math.min(40, volume(S)); // au-delà de 40 offres, ce sont les commandes qui grossissent
  // Au-delà de 25 % du marché en propre, vos PC se vendent un peu moins cher : le marché sature
  const saturation = (S) => (!S.coop ? Math.min(0.45, Math.max(0, emprise(S) - 0.14) * 0.95) : S.parts ? Math.min(0.24, Math.max(0, S.parts[0] - 25) * 0.007) : 0);
  const cote = (S, m) => modele(m).prix * prixTech(S, m) * (S.guerre && S.guerre.m === m ? S.guerre.prix : 1) * (1 - saturation(S)) * (S.news.prix || 1) * S.q * (S.image > 0 ? 1.08 : 1) * (1 + (S.coop ? 0.06 : 0.035) * nivA(S, 'banc')) * bonusPuces(S, m) * primeur(S, m) * (S.rivaux.some((v) => v.filiale && v.fi && v.fi.spe === m) ? 1.04 : 1);
  // --- Contrats spéciaux
  // Ce que vaut un modèle sur le marché, sans l'humeur du mois : c'est la référence des contrats
  const repere = (S, m) => cote(S, m) / (S.news.prix || 1) / (S.image > 0 ? 1.08 : 1) / (S.guerre && S.guerre.m === m ? S.guerre.prix : 1);
  function proposerSolo(S) { // une proposition, parfois deux dont une seule peut être signée
    S.propos = []; if (S.mois < 2 || !capacite(S) || S.contrats.length >= 3 || rnd(S) > 0.65) return;
    const L = CLIENTS.filter((c) => connu(S, c.m) && !S.contrats.some((x) => x.nom === c.nom) && c.nom !== S.derC), cap = capacite(S) / (S.news.cap || 1), duel = S.mois >= 4 && rnd(S) < 0.35;
    for (let z = 0; z < (duel ? 2 : 1) && L.length; z++) {
      const c = L.splice(int(S, 0, L.length - 1), 1)[0], P = S.mois < 10 ? c.g.filter((x) => x !== 'tech') : c.g, genre = P.length ? P[int(S, 0, P.length - 1)] : 'mesure', G = GENRES[genre], T = TECHS.filter((p) => modele(c.m).p[p] > 0);
      const n = Math.max(3, joli(cap * between(S, G.k[0], G.k[1]))), pu = r100(repere(S, c.m) * between(S, G.p[0], G.p[1])), v = n * pu, o = { nom: c.nom, qui: c.qui, x: c.x, m: c.m, genre, n, fait: 0, pu, fin: S.mois + int(S, G.d[0], G.d[1]) - 1, prime: r100(v * 0.03), pen: r100(v * G.pen), q: G.q || 0, image: c.image || 0 };
      if (genre === 'tech') o.gen = { p: T[int(S, 0, T.length - 1)], n: Math.min(PTS_PUCE.length, Math.max(1, Math.round(niveauMarche(S) + 0.2))) };
      if (duel) o.duel = true; S.propos.push(o); S.derC = c.nom;
    }
    if (S.propos.length === 1) delete S.propos[0].duel;
  }
  const genOk = (S, c) => !c.gen || niveauNous(S, c.gen.p) >= c.gen.n, nomGen = (c) => `${PUCES[c.gen.p].nom} ${ROMAIN[c.gen.n - 1]}`, parMois = (S, c) => Math.ceil((c.n - c.fait) / Math.max(1, c.fin - S.mois + 1));
  function jugerContrat(S, c) { // tout ce qu'il faut pour décider : part de l'usine, écart avec le marché, risque de 0 à 2 et ses raisons
    const cap = Math.max(1, capacite(S)), ref = repere(S, c.m), v = c.n * c.pu + c.prime, occ = parMois(S, c) / cap, tot = S.contrats.reduce((s, x) => s + (x === c ? 0 : parMois(S, x) / cap), occ), R = [], add = (n, t) => R.push([n, t]);
    if (!genOk(S, c)) { const p = projet(S, 'c_' + c.gen.p), pts = pointsRD(S), vite = niveauNous(S, c.gen.p) === c.gen.n - 1 && S.rd.actif === p.id && pts && (p.pts - p.fait) / pts <= c.fin - S.mois; add(vite ? 1 : 2, `Il vous faut : ${nomGen(c)}${vite ? ', recherche en cours' : ', à trouver au labo'}`); }
    if (tot > 1) add(2, occ > 1 ? 'Votre usine est trop petite' : 'Trop, avec vos autres contrats'); else if (tot > 0.75) add(1, 'Presque toute l’usine y passe');
    if (c.q && S.q < c.q) add(1, `Qualité ${Math.round(c.q * 100)} exigée, vous êtes à ${Math.round(S.q * 100)}`); if (c.fin <= S.mois && tot > 0.4 && tot <= 0.75) add(1, 'Un seul mois pour tout livrer');
    if (PARTS.reduce((s, p) => s + Math.max(0, modele(c.m).p[p.id] * parMois(S, c) - S.stock[p.id]) * tarif(S, p.id), 0) > S.cash * 0.7) add(1, 'Votre caisse est juste pour les pièces');
    return { occ, tot, ecart: v / (c.n * ref) - 1, gain: Math.round(v - c.n * ref), creux: lotsDemandes(S) < cap * 0.9, risque: R.reduce((m, x) => Math.max(m, x[0]), 0), raisons: R.sort((a, b) => b[0] - a[0]).map((x) => x[1]) };
  }
  function proposer(S) {
    if (!S.coop) return proposerSolo(S); S.propos = []; if (S.mois < 2 || !capacite(S) || S.contrats.length >= 3 || rnd(S) > 0.7) return;
    const L = CLIENTS.filter((c) => connu(S, c.m) && !S.contrats.some((x) => x.nom === c.nom) && c.nom !== S.derC), c = L[int(S, 0, L.length - 1)];
    const n = Math.max(3, joli(capacite(S) * between(S, c.k[0], c.k[1]))), pu = r100(modele(c.m).prix * c.p * between(S, 0.98, 1.05)), v = n * pu; S.derC = c.nom;
    S.propos.push({ nom: c.nom, qui: c.qui, x: c.x, m: c.m, n, fait: 0, pu, fin: S.mois + int(S, c.d[0], c.d[1]) - 1, prime: r100(v * 0.05), pen: r100(v * 0.15), q: c.q || 0, image: c.image || 0 });
  }
  function signer(S, i, oui) { const c = S.propos[i]; if (!c || !ouverte(S) || S.offres || (oui && !S.coop && S.contrats.length >= 3)) return false; S.propos.splice(i, 1); if (oui) { S.contrats.push(c); if (c.duel) S.propos = S.propos.filter((x) => !x.duel); } return true; } // en duel, signer l'un écarte l'autre
  const livrable = (S, c) => ((c.q && S.q < c.q) || !genOk(S, c) ? 0 : Math.min(c.n - c.fait, S.pcs[c.m]));
  const toucher = (S, m, n, pu, b) => { const v = n * pu; S.ca += v; if (S.coop) return; S.vm[m] += n; S.vc[m] += v; if (b) S.parClient[b] = (S.parClient[b] || 0) + v; };
  function sortir(S, m, n) { const c = (S.pv[m] / S.pcs[m]) * n; S.pcs[m] -= n; S.pv[m] = S.pcs[m] ? S.pv[m] - c : 0; S.coutVendus += c; S.vendus += n; avance(S, 'volume', n); return c; }
  function livrer(S, i, n) {
    const c = S.contrats[i]; if (S.phase !== 'ventes' || S.offres || !c) return 0; n = Math.min(n, livrable(S, c)); if (n <= 0) return 0;
    sortir(S, c.m, n); toucher(S, c.m, n, c.pu, c.qui); c.fait += n;
    if (c.fait >= c.n) { mouvement(S, 'divers', c.prime); if (c.image) S.image = Math.max(S.image, c.image); S.stats.contrats++; S.contrats.splice(i, 1); S.evts.push({ ok: true, t: `Contrat ${c.nom} terminé`, n: c.prime }); }
    return n;
  }
  function ouvrirVentes(S) {
    if (S.phase !== 'ventes' || S.offres) return;
    const N = nbOffres(S) + (S.express || 0), k0 = S.coop ? (echU(S) * croissance(S) * volume(S)) / nbOffres(S) : lotsDemandes(S) / 3.5 / nbOffres(S), w = poids(S), tot = totalPC(S);
    if (tot) for (const id in w) w[id] = 0.45 * w[id] + (0.55 * S.pcs[id]) / tot; // plus d'un client sur deux vient pour ce qu'il voit en vitrine
    S.offres = []; S.iOffre = 0;
    for (let k = 0; k < N; k++) {
      if (k < (S.express || 0) || (S.mois > 1 && rnd(S) < 0.07)) { const m = connu(S, 'gamer') ? 'gamer' : 'famille'; S.offres.push({ b: 'vip', m, n: joli(int(S, 1, 3) * k0), pu: r100(cote(S, m) * between(S, 1.3, 1.5)), etat: null, nego: 2 }); continue; }
      let x = rnd(S), m = 'famille'; for (const id in w) { if ((x -= w[id]) <= 0) { m = id; break; } }
      const L = BUYERS.filter((b) => b.m.includes(m)), b = L[int(S, 0, L.length - 1)];
      S.offres.push({ b: b.id, m, n: joli(between(S, b.q[0], b.q[1] + 0.9) * k0), pu: r100(cote(S, m) * between(S, b.p[0], b.p[1])), etat: null, nego: 0 });
    }
  }
  // Rentabilité d'une offre, pour UN ordinateur : prix, pièces, part des salaires et du loyer, gain
  function rentabilite(S, o) {
    const pieces1 = S.pcs[o.m] ? S.pv[o.m] / S.pcs[o.m] / 10 : 0, frais = S.frais / 10, prix = o.pu / 10, gain = prix - pieces1 - frais;
    return { prix, pieces: pieces1, frais, gain, taux: gain / prix, cours: cote(S, o.m) / 10 };
  }
  const offre = (S) => { if (!S.offres) return null; while (S.iOffre < S.offres.length && S.offres[S.iOffre].etat) S.iOffre++; return S.offres[S.iOffre] || null; };
  const ouvertes = (S) => (S.offres || []).filter((o) => !o.etat);
  function repondre(S, oui, k) { // k : une offre choisie dans la liste, sinon la première
    const o = k === undefined ? offre(S) : S.offres && S.offres[k]; if (!o || o.etat) return null;
    if (oui) {
      const n = Math.min(o.n, S.pcs[o.m]); if (n <= 0) return null;
      if (rentabilite(S, o).taux >= 0.2) avance(S, 'marge', n);
      sortir(S, o.m, n); o.livre = n; o.etat = 'oui'; toucher(S, o.m, n, o.pu, o.b);
    } else o.etat = 'non';
    offre(S); return o;
  }
  // Délégation : l'équipe vend au mieux les offres restantes, dès qu'elles atteignent la marge demandée
  function trier(S, marge) {
    const st = { ...S.pcs }, L = ouvertes(S).map((o) => ({ o, r: S.pcs[o.m] ? rentabilite(S, o) : null })), v = [];
    L.filter((x) => x.r && x.r.taux >= marge).sort((a, b) => b.r.taux - a.r.taux).forEach((x) => { const n = Math.min(x.o.n, st[x.o.m]); if (n > 0) { st[x.o.m] -= n; v.push({ o: x.o, n, gain: n * 10 * x.r.gain, ca: n * x.o.pu }); } });
    return v;
  }
  function deleguer(S, marge) {
    if (!S.offres || !ouvertes(S).length) return null;
    const v = trier(S, marge), pris = new Set(v.map((x) => x.o)), fin = ouvertes(S), sans = new Set(fin.filter((o) => !S.pcs[o.m]));
    v.forEach(({ o, n }) => { if (rentabilite(S, o).taux >= 0.2) avance(S, 'marge', n); sortir(S, o.m, n); o.livre = n; o.etat = 'oui'; toucher(S, o.m, n, o.pu, o.b); });
    fin.forEach((o) => { if (!pris.has(o)) o.etat = sans.has(o) ? 'vide' : 'non'; }); S.iOffre = S.offres.length; return v;
  }
  const chanceNego = (S) => Math.max(0.3, Math.min(0.75, 0.5 + (S.staff.c - 1) * 0.015 + (S.q - 1) * 0.8 + (S.image > 0 ? 0.1 : 0)));
  function negocier(S) { // un seul essai : +8 % ou le client s'en va
    const o = offre(S); if (!o || o.nego) return null;
    if (rnd(S) < chanceNego(S)) { o.nego = 1; o.pu = r100(o.pu * 1.08); S.stats.nego++; avance(S, 'nego', 1); return true; }
    o.nego = -1; o.etat = 'parti'; offre(S); return false;
  }

  // --- Coup de feu (coop) : achats, montage et ventes immédiats, sans passer par les étapes
  function ouvrirDirect(S) { if (S.phase !== 'embauche') return false; S.phase = 'ventes'; S.produit = { n: 0, plan: vide(), cad: 'norm', cout: 0, main: { passe: 1 } }; S.frais = Math.round(charges(S) / Math.max(1, capacite(S))); S.rivaux.forEach((r) => PARTS.forEach((p) => { r.stock[p.id] = Math.round(r.cap * between(S, 0.72, 1.08)); })); return true; }
  // En direct, l'argent des ventes de la manche est utilisable tout de suite
  const budget = (S) => Math.floor(S.cash + S.ca);
  function acheterDirect(S, id, n, pu) { const c = Math.round(n * pu); if (!part(id) || budget(S) < c) return false; S.stock[id] += n; S.val[id] += c; mouvement(S, 'achats', -c); return true; }
  function monterDirect(S, id, n) {
    const m = modele(id); if (!m || !connu(S, id) || PARTS.some((p) => S.stock[p.id] < m.p[p.id] * n)) return false; let cout = 0; const av = totalPC(S);
    PARTS.forEach((p) => { const q = m.p[p.id] * n; if (!q) return; const c = (S.val[p.id] / S.stock[p.id]) * q; cout += c; S.stock[p.id] -= q; S.val[p.id] = S.stock[p.id] ? S.val[p.id] - c : 0; });
    S.pcs[id] += n; S.pv[id] += cout; S.q = (S.q * av + n) / (av + n); S.produit.n += n; S.produit.plan[id] += n; S.produit.cout += Math.round(cout); return true;
  }
  function vendreDirect(S, id, n, pu) { if (!modele(id) || S.pcs[id] < n) return false; sortir(S, id, n); S.ca += Math.round(n * pu); return true; }
  function clorDirect(S, prime) { if (prime) mouvement(S, 'divers', Math.round(prime)); S.offres = []; S.iOffre = 0; cloturer(S, true); }

  // Coop : décisions simplifiées, une seule carte votée par mois
  function planEquipe(S, mesure) { // ajoute des ouvriers jusqu'à ce que « mesure » progresse, et les commerciaux qu'il faut derrière
    const s0 = { ...S.staff }, c0 = capacite(S), m0 = mesure ? mesure(S) : 0; S.staff = { ...s0, o: Math.min(MAXSTAFF, s0.o + Math.max(1, Math.round(s0.o * 0.3))) }; while (mesure && mesure(S) <= m0 && S.staff.o < MAXSTAFF) S.staff.o++;
    const cap = capacite(S), m1 = mesure ? mesure(S) : 0; while (lotsDemandes(S) < cap * 1.15 && S.staff.c < MAXSTAFF) S.staff.c++;
    const plus = { o: S.staff.o - s0.o, c: S.staff.c - s0.c, a: 0 }, ch = masse(S); S.staff = s0; return { plus, cout: (plus.o + plus.c) * embauche(S), mois: ch - masse(S), pc: cap - c0, avant: m0, apres: m1 };
  }
  function agrandir(S, mesure) { const p = planEquipe(S, mesure); if (S.phase !== 'embauche' || S.cash < p.cout) return false; for (const k in p.plus) S.staff[k] += p.plus[k]; mouvement(S, 'personnel', -p.cout); return true; }
  // Coop, caisse dans le rouge : la banque avance l'argent tant que le stock le garantit ; sans garantie, elle ne sauve l'équipe que deux fois
  function secours(S) {
    if (S.fin !== 'faillite') return ''; const n = deux(20000 * echE(S)) - S.cash, stock = valPC(S) + PARTS.reduce((s, p) => s + S.val[p.id], 0), gage = stock * 0.8 >= S.pret + n;
    if (!gage) { if ((S.sauve || 0) >= 2) return ''; S.sauve = (S.sauve || 0) + 1; } S.cash += n; S.pret += n; S.livre.emprunt += n; S.livre.fin = S.cash; S.fin = null; return gage ? 'stock' : S.sauve === 1 ? 'premier' : 'dernier';
  }
  const prixDirect = (S, i) => Math.round(CAPITAL * moyenne3(S, 'r' + i) * PRIME * niv(S).opa); // en coop, on rachète d'un bloc, sans passer par la Bourse
  function racheterDirect(S, i) { const p = prixDirect(S, i); if (S.phase !== 'embauche' || !S.rivaux[i] || S.rivaux[i].filiale || S.cash < p) return false; S.titres['r' + i] = CAPITAL * SEUIL; S.achatTitres['r' + i] = 0; const c0 = S.cash; S.cash += 1e12; const ok = lancerOPA(S, i), paye = c0 + 1e12 - S.cash; S.cash = c0; S.livre.opa += paye; if (ok) mouvement(S, 'opa', -p); return ok; }

  // --- Fin de mois
  function part3(S) { // parts de marché sur les 3 derniers mois
    const h = S.hist.slice(-3), t = Array(Math.max(...h.map((l) => l.length))).fill(0); h.forEach((l) => l.forEach((x, i) => (t[i] += x)));
    const s = t.reduce((a, b) => a + b, 0) || 1; return t.map((x) => (x / s) * 100);
  }
  const encaissables = (S) => S.staff.a * 8 * echU(S);
  function prevision(S) { // caisse attendue à la clôture, avant toute surprise
    const enc = Math.round(S.ca * (S.vendus ? Math.min(1, encaissables(S) / S.vendus) : 1)), ch = charges(S), L = S.livre;
    const res = S.ca - S.coutVendus - ch + L.personnel + L.pub + L.divers, imp = res > 0 ? Math.round(res * IMPOT) : 0;
    const L2 = S.coop ? 0 : S.emises.reduce((s, o) => s + (o.saisie ? tranche(S, o) : Math.round(o.n * o.taux) + (o.reste <= 1 ? o.n : 0)), 0), plus = S.coop ? 0 : Math.round((L.royalties || 0) * IMPOT) + (S.raid && res > 0 ? Math.round((res * 0.8 * S.raid.pct) / 100) : 0) + electricite(S); // dettes à rembourser, impôt sur les licences, part de Titan, électricité
    return { dettes: L2 + plus, encaisse: enc, attente: S.ca - enc, creances: S.creances, charges: ch, impots: imp, caisse: Math.round(S.cash + enc + S.creances - ch - imp - L2 - plus) };
  }
  const partGroupe = (S) => (S.parts ? S.parts[0] + S.rivaux.reduce((s, r, i) => s + (r.filiale ? S.parts[i + 1] || 0 : 0), 0) : 0);
  function cloturer(S, tout) { // tout : en coop, les ventes sont encaissées en entier, pour que la caisse reste facile à suivre
    if (S.phase !== 'ventes') return;
    const L = S.livre;
    if (S.vendus && !totalPC(S)) avance(S, 'vide', 1);
    if (S.defi.fait >= S.defi.but) { S.defi.ok = true; S.stats.defis = (S.stats.defis || 0) + 1; mouvement(S, 'divers', S.defi.prime); }
    if (S.creances) { mouvement(S, 'creances', S.creances); S.creances = 0; }
    const lots = encaissables(S), taux = S.vendus && !tout ? Math.min(1, lots / S.vendus) : 1, encaisse = Math.round(S.ca * taux);
    mouvement(S, 'ventes', encaisse); S.creances = S.ca - encaisse;
    mouvement(S, 'salaires', -masse(S)); mouvement(S, 'loyer', -loyer(S)); if (S.assure) mouvement(S, 'assurance', -prixAssurance(S));
    mouvement(S, 'interets', -Math.round(S.pret * TAUX) - (S.cash < 0 ? Math.round(-S.cash * 0.05) : 0));
    S.contrats = S.contrats.filter((c) => { // retards
      if (c.fin > S.mois) return true;
      const p = r100(c.pen * (1 - c.fait / c.n)); mouvement(S, 'divers', -p); S.image = 0; S.evts.push({ ok: false, t: `Contrat ${c.nom} non tenu`, n: -p }); return false;
    });
    S.stats.pc += S.vendus * 10;
    // Les concurrents assemblent ce qu'ils ont pu acheter
    const lig = [S.ca];
    S.rivaux.forEach((r, i) => {
      const min = Math.min(...PARTS.map((p) => r.stock[p.id])), manque = Math.max(0, r.cap - min);
      const maison = r.filiale && !S.coop, n = Math.max(maison ? Math.round(r.cap * 0.85) : 0, Math.min(r.cap, min + Math.floor(manque * 0.35))); // une filiale du solo complète chez le grossiste
      PARTS.forEach((p) => (r.stock[p.id] = Math.max(0, r.stock[p.id] - n)));
      r.pris = n; lig.push(r100(n * 13700 * (S.news.prix || 1) * between(S, 0.92, 1.08) * (r.filiale ? elanFiliale(S, r) : 1)));
      if (maison) { const f = (r.fi = r.fi || fiNeuve()), x = (f.plus || 0) + r.cap * croitFiliale(S, r), d = Math.trunc(x); r.cap = Math.max(5, r.cap + d); f.plus = Math.round((x - d) * 1000) / 1000 || 0; return; }
      // Croissance : chacun vise une taille proportionnelle à la vôtre, plus ou moins vite selon le niveau
      const N = niv(S), cible = r.filiale ? capacite(S) * 0.35 : Math.max(Math.min(capacite(S), marchePC(S) * 0.5) * N.rb, 8 * (1 + N.m) ** Math.min(S.mois, 48)) * (S.coop ? 1 : [1.2, 1, 0.85, 1.35][i]), plafond = Math.max(16 + S.mois / 2, cible * 1.5, r.filiale ? r.cap * 1.1 : 0); let g = 0;
      if (n >= r.cap * 0.85) { if (rnd(S) < 0.55) g += N.g; if (!r.filiale) r.agro = Math.max(0.95, r.agro - 0.03); } else if (!r.filiale) r.agro = Math.min(1.25, r.agro + 0.05);
      if (r.cap < cible) g += Math.min(0.6, (cible / r.cap - 1) * N.vit); if (n < r.cap * 0.55 && r.cap > 5) g -= 0.06;
      if (g) r.cap = Math.max(5, Math.min(Math.max(r.cap, plafond), g > 0 ? r.cap + Math.max(1, Math.round(r.cap * g)) : Math.round(r.cap * (1 + g)))); if (!S.coop) r.cap = Math.round(r.cap);
    });
    S.rivaux.forEach((r, i) => { if (r.filiale) { const f = fi(r); mouvement(S, 'filiale', Math.round((lig[i + 1] * f.div * (1 - f.ouvert / 100)) / 100 + f.pret * 0.01)); if (f.pret && --f.reste <= 0) { mouvement(S, 'oblig', f.pret); S.evts.push({ ok: true, t: `${r.nom} a remboursé votre prêt`, n: f.pret }); f.pret = 0; } } });
    if (!S.coop) cotes(S).forEach((x) => { const n = S.titres[x.id] || 0, i = irival(x.id); if (n >= 100 && !estFiliale(S, x.id)) mouvement(S, 'dividendes', Math.round(n * cours(S, x.id) * DIV_ACTION * (i >= 0 ? Math.min(1, S.rivaux[i].pris / S.rivaux[i].cap) : 1))); });
    if (!S.coop) { avancerIA(S); avancerRD(S); S.licences.forEach((l) => { if (l.mode !== 'royalties' && l.mode !== 'exclu' || l.reste <= 0) return; if (l.mode === 'royalties') { const n = royaltie(S, l); l.gagne += n; mouvement(S, 'royalties', n); } l.reste--; }); }
    // Résultat comptable : ventes facturées moins coût des PC vendus et charges
    S.resultat = Math.round(S.ca - S.coutVendus + L.personnel + L.salaires + L.loyer + L.pub + L.assurance + L.interets + L.filiale + (L.royalties || 0) + (L.dividendes || 0) + (L.ia || 0) + (L.elec || 0) + L.divers);
    if (S.resultat > 0) mouvement(S, 'impots', -Math.round(S.resultat * IMPOT));
    // Cours de bourse : l'actualité du mois et la santé des concurrents les font bouger
    if (S.raid && S.resultat > 0) mouvement(S, 'divers', -Math.round((S.resultat * 0.8 * S.raid.pct) / 100)); // Titan touche sa part
    majCours(S); if (!S.coop) { echeances(S); S.vmA = { ...S.vm }; }
    S.hist.push(lig); L.fin = S.cash; S.parts = part3(S); S.phase = 'bilan'; if (!S.coop) noter(S);
    if (S.raid && S.raid.pct >= 50) { S.fin = 'faillite'; S.motif = 'titan'; }
    else if (S.cash < decouvert(S)) S.fin = 'faillite';
    else if (S.rivaux.length > 3 && S.rivaux.every((r) => r.filiale) && !S.gagne) { S.fin = 'victoire'; S.gagne = true; }
    else if (S.mois >= S.limite && !S.gagne) S.fin = 'annee';
  }
  function continuer(S) { if (S.fin && S.fin !== 'faillite') { while (S.mois >= S.limite) S.limite += 12; S.fin = null; } }
  function versJournal(S) { // tire l'actualité du mois suivant
    if (S.phase !== 'bilan' || S.fin) return; if (!S.coop) tirerSurprises(S);
    let i; do i = int(S, 0, NEWS.length - 1); while (S.dernieres.includes(i) || S.mois + 1 < (NEWS[i].des || 0));
    S.dernieres = [i, ...S.dernieres].slice(0, 7); S.news = { ...NEWS[i], x: texte(S, NEWS[i].x) }; if (!S.coop && S.mois >= 2 && S.mois - (S.penM || -9) >= 3 && rnd(S) < 0.25) { const L = PENURIES.filter((p) => p.t !== S.penD && (!p.titan || (S.rivaux[3] && !S.rivaux[3].filiale))), p = L[int(S, 0, L.length - 1)]; S.news = { ...p }; S.penD = p.t; S.penM = S.mois; } for (const k of ['cash', 'sin']) if (S.news[k]) S.news[k] = Math.sign(S.news[k]) * deux(Math.abs(S.news[k]) * echE(S));
    if (!S.coop && S.mois + 1 >= 23 && (S.mois + 1 - 13) % 10 === 0) { const g = (S.mois + 1 - 13) / 10, x = ['Les PC de l’an dernier font déjà grise mine. Les clients veulent plus vite, plus grand, plus beau.', 'Des écrans plus grands, des puces deux fois plus rapides. Gérard parle de magie noire.', 'Les joueurs campent devant les magasins. Les anciens modèles finissent en table basse.'][(g - 1) % 3]; S.news = { t: `Génération ${ROMAIN[Math.min(7, g - 1)]} : les ordinateurs font un bond`, x, dem: 1.15 }; }
    else if (!S.coop && climat(S).dernier === S.mois) S.news = { t: climat(S).sec ? 'Krach surprise à la Bourse' : 'Krach à la Bourse', x: (climat(S).sec ? 'Personne ne l’avait vu venir, pas même les experts. ' : '') + 'Les cours s’effondrent et les clients attendent de voir. Pour qui a gardé de l’argent, c’est le moment des bonnes affaires.', dem: 0.85 };
    else if (S.parts && S.parts[0] > 28 && rnd(S) < niv(S).guerre) { const L = S.rivaux.filter((r) => !r.filiale), r = L[int(S, 0, L.length - 1)]; if (r) S.news = { t: `${r.nom} casse ses prix`, x: 'Vous devenez trop gros à son goût. Pour garder vos clients, il faut baisser vos prix ce mois-ci.', prix: 0.92 }; } S.phase = 'journal'; S.dil = null;
    if (S.rivaux.length < 4 && (S.mois + 1 >= MOIS_TITAN || filiales(S) >= 2)) {
      S.news = { ...TITAN }; const cT = Math.max(13, Math.round(Math.max(...S.rivaux.map((r) => r.cap)) * 1.25)), v0 = arr(cT * 42 * (1 + S.mois * 0.015)); chroniquer(S, 'Titan entre en Bourse'); S.rivaux.push(rival('Titan', cT, S.niveau === 'stage' ? 0.98 : 1.05)); const v = S.coop ? v0 : arr(valeurRivale(S, 3)); S.cours.r3 = [0.95, 0.97, 0.99, 1].map((k) => arr(v * k)); if (S.parts) S.parts.push(0);
    } else if (rnd(S) < 0.6) { let d; do d = int(S, 0, DILEMMES.length - 1); while (S.vusD.includes(d) || S.mois + 1 < (DILEMMES[d].des || 0)); S.vusD = [d, ...S.vusD].slice(0, 5); S.dil = { i: d, choix: null }; }
  }
  function choisir(S, k) { // k = 'a' ou 'b' ; l'effet s'applique au début du mois suivant
    if (S.phase !== 'journal' || !S.dil || S.dil.choix) return null;
    const o = DILEMMES[S.dil.i][k], cout = deux((o.cout || 0) * echE(S)); if (cout && S.cash < cout) return null;
    const ok = o.p === undefined || rnd(S) < o.p; S.dil.choix = k; S.dil.ok = ok; S.dil.m = texte(S, ok ? o.m : o.mko);
    S.dil.e = { ...((ok ? o.e : o.ko) || {}) }; S.dil.e.cash = Math.sign(S.dil.e.cash || 0) * deux(Math.abs(S.dil.e.cash || 0) * echE(S)) - cout; if (S.dil.e.pieces) S.dil.e.pieces *= echU(S); return S.dil;
  }
  function moisSuivant(S) {
    if (S.phase !== 'journal' || (S.dil && !S.dil.choix)) return;
    S.mois++; if (S.image > 0) S.image--; S.evts = [];
    S.livre = livreVide(S); if (S.news.cash) mouvement(S, 'divers', S.news.cash);
    if (S.news.sin && !S.assure) mouvement(S, 'divers', -S.news.sin);
    if (S.dil) {
      const e = S.dil.e; if (e.cash) mouvement(S, 'divers', e.cash); if (e.image) S.image = Math.max(S.image, e.image);
      for (const k of ['cap', 'dem', 'prix']) if (e[k]) S.news[k] = (S.news[k] || 1) * e[k];
      if (e.pieces) PARTS.forEach((p) => { S.stock[p.id] += e.pieces; S.val[p.id] += Math.round((14000 * echE(S) * p.base) / 8500); });
    }
    Object.assign(S, { phase: 'embauche', achM: {}, lotsAch: {}, vm: vide(), vc: vide(), parClient: {}, encheres: 0, auc: null, produit: null, pub: null, offres: null, iOffre: 0, vendus: 0, ca: 0, coutVendus: 0, recrues: {}, express: 0, plan: null, cr: [] }); nouveauDefi(S); proposer(S); if (!S.coop) { monterRang(S); offresObl(S); tirerAnnonces(S); passerOrdres(S); tirerAffaire(S); }
  }
  // Le conseil : lit la situation et propose au plus trois actions concrètes
  function conseils(S) {
    const c = [], cap = capacite(S), sol = charges(S), L = PARTS.map((p) => S.stock[p.id]), max = Math.max(...L), min = Math.min(...L), f = (n) => Math.round(n).toLocaleString('fr-FR');
    const add = (p, t) => c.push({ p, t });
    if (S.cash < sol) add(10, `Votre caisse ne couvre pas les ${f(sol)} € de charges du mois. Vendez du stock ou empruntez.`);
    S.contrats.forEach((k) => { const r = k.n - k.fait - S.pcs[k.m]; if (r > 0 && k.fin === S.mois) add(9, `Dernier mois pour ${k.nom} : il manque ${f(r * 10)} PC ${modele(k.m).nom}.`); });
    if (S.creances > 0) add(8, `Des clients vous doivent ${f(S.creances)} €. Un comptable de plus accélérerait les encaissements.`);
    if (encaissables(S) < cap) add(7, `Vous pouvez assembler ${f(cap * 10)} PC, mais n’en encaisser que ${f(encaissables(S) * 10)}. Embauchez un comptable.`);
    if (marchePlein(S) && lotsDemandes(S) < cap) add(9, `Le marché entier n’achète que ${f(marchePC(S) * 10)} PC par mois. Inutile de grossir encore : réduisez l’équipe, et placez votre argent ailleurs.`);
    else if (emprise(S) > 0.4) add(8, `Vous vendez ${Math.round(emprise(S) * 100)} % des PC du pays. Plus vous inondez le marché, plus il faut brader : produire moins rapporterait peut-être plus.`);
    else if (lotsDemandes(S) < cap + totalPC(S)) add(7, 'Vos commerciaux ne trouveront pas assez d’acheteurs pour votre production. Recrutez, signez un contrat ou lancez une publicité.');
    if (max - min > cap * 0.7 + 3) add(6, `Vos stocks sont déséquilibrés : il manque surtout des ${part(PARTS[L.indexOf(min)].id).nom.toLowerCase()}.`);
    if (S.pret > 0 && S.cash > S.pret + sol * 2) add(5, `Remboursez votre prêt : il coûte ${f(S.pret * TAUX)} € par mois.`);
    const pal = apercuPalier(S); if (pal && S.cash >= pal.cout) add(8, `Vous pouvez passer au palier ${pal.nom} : jusqu’à ${pal.k.toFixed(0)} fois plus de PC par employé.`); else if (S.cash > sol * 2.5 && S.staff.o < 20 && cap) add(5, 'La trésorerie est confortable. C’est le moment d’agrandir l’équipe ou l’atelier.');
    if (!S.assure && S.cash > 40000 * echE(S)) add(3, `Vous n’êtes pas assuré : un cambriolage coûterait jusqu’à ${f(deux(16000 * echE(S)))} €.`);
    const libres = S.rivaux.map((r, i) => i).filter((i) => !S.rivaux[i].filiale);
    if (libres.length && S.mois >= 2) {
      const L1 = libres.filter((k) => !titanFerme(S, k)), i = (L1.length ? L1 : libres).slice().sort((a, b) => (S.titres['r' + b] || 0) - (S.titres['r' + a] || 0) || cours(S, 'r' + a) - cours(S, 'r' + b))[0], n = S.titres['r' + i] || 0, nom = S.rivaux[i].nom, x = prixOPA(S, i);
      if (titanFerme(S, i)) add(6, `Titan refuse toute offre avant le mois ${MOIS_OPA_TITAN}, au début de la 3e année. D’ici là, vous pouvez prendre jusqu’à ${PLAFOND * 100} % de ses actions, et mettre de l’argent de côté.`);
      else if (S.mois < opaLibre(S) && (S.titres['r' + i] || 0) >= CAPITAL * SEUIL) add(4, `Les autorités examinent votre dernier rachat. Le prochain sera possible au mois ${opaLibre(S)}.`);
      else if (!peutOPA(S, i)) add(S.cash > cours(S, 'r' + i) * CAPITAL * 0.3 + sol ? 6 : 2, `Pour racheter ${nom}, il vous faut d’abord ${SEUIL * 100} % de l’entreprise. Vous en avez ${Math.floor((n / CAPITAL) * 100)} %.`);
      else add(S.cash >= x ? 9 : 4, S.cash >= x ? `Vous pouvez racheter ${nom} dès maintenant, dans l’onglet Bourse.` : `Encore ${f(x - S.cash)} € et ${nom} est à vous.`);
    }
    if (!S.coop && S.staff.r && !S.rd.actif) add(8, 'Vos chercheurs n’ont aucun projet : leur mois est perdu. Choisissez une recherche au labo.');
    if (!S.coop) { const v = dispo(S).slice().sort((a, b) => prixTech(S, a.id) - prixTech(S, b.id))[0]; if (prixTech(S, v.id) < 0.93) add(8, `Vos ${modele(v.id).nom} sont dépassés et se bradent. Au labo, cherchez ${faible(S, v.id) === 'cpu' ? 'un meilleur processeur' : faible(S, v.id) === 'gpu' ? 'une meilleure carte graphique' : 'un meilleur écran'}.`); }
    if (S.raid) add(9, `Titan détient ${S.raid.pct} % de votre société. À 50 %, c’est fini.`);
    if (!S.coop && S.bNeuf) add(7, `Nouveau rang à la Bourse : ${RANGS[S.bNeuf - 1].nom}. ${RANGS[S.bNeuf - 1].quoi}.`);
    if (S.licences.some((l) => !l.mode)) add(8, 'Une licence attend votre décision au labo : royalties, vente ou exclusivité.');
    if (!S.coop && effectif(S) >= places(S)) add(4, 'Vos locaux sont pleins. Louez un plateau pour embaucher.');
    if (!c.length) add(1, 'Rien à signaler. Continuez ainsi.');
    return c.sort((a, b) => b.p - a.p).slice(0, 3).map((x) => x.t);
  }
  const score = (S) => Math.max(0, Math.round(partGroupe(S) * 5 + 12 * Math.sqrt(Math.max(0, valeur(S)) / 1000) + filiales(S) * 250 + (S.gagne ? 1000 + Math.max(0, 48 - S.mois) * 25 : 0)));
  // Convertit une partie de la première version : tout est gardé, on repart au début du mois en cours
  function migrer(o) {
    if (o && o.v === 7 && o.auc && !o.auc.riv) { o.auc = null; o.phase = 'embauche'; o.plan = null; o.encheres = 0; } // partie arrêtée en pleine ancienne enchère
    if (!o || o.v === 7) return o; if (o.fin === 'faillite') return null;
    if (o.v === 6) { o.agents = agentsNeufs(); o.cr = []; o.ia = iaNeuve(); o.staff.x = 0; o.rivaux.forEach((v) => { if (v.filiale) v.fi = fiNeuve(); }); o.v = 7; return o; } // agents, filiales et IA
    if (o.v === 5) { // nouvelle Bourse : fournisseurs, clients, obligations et statistiques
      if (o.phase === 'bourse') o.phase = 'embauche'; o.seance = null; o.staff.f = 0; Object.assign(o, { achM: {}, ordres: {}, flux: {}, lotsAch: {}, causes: {}, faitsB: {}, oblig: [], emises: [], marcheObl: [], incident: 0, sta: {}, chron: [], vm: vide(), vc: vide(), parClient: {}, crB: [], annonces: [] });
      const lots = o.rivaux.reduce((s, x) => s + x.cap, 0) + capacite(o); PARTS.forEach((p) => { o.flux[p.id] = Math.max(30, lots) * p.base; }); o.v = 6;
      if (!o.coop) { TITRES.forEach((x) => { if (irival(x.id) < 0) { const c = arr(fonda(o, x.id)); o.cours[x.id] = [0.94, 0.97, 0.98, 1].map((k) => arr(c * k)); } }); offresObl(o); } return migrer(o);
    }
    if (o.v === 4) { // arrivée du labo et des locaux : machines et modèles déjà acquis restent acquis
      const A = o.ameli, su = {}; o.coop = !!o.rem; o.ameli = { chaine: A.robots ? 2 : A.visseuse ? 1 : 0 }; for (const k of ['banc', 'site', 'depot', 'assistant', 'centrale']) if (A[k]) o.ameli[k] = 1; for (const k in o.ameli) if (o.ameli[k]) su[k] = o.ameli[k];
      for (const m of RD_MODELES) if (o.mois >= modele(m.id).des) su['m_' + m.id] = 1; o.staff.r = 0; o.locaux = Math.max(2, Math.ceil((o.staff.o + o.staff.c + o.staff.a + 1) / PLATEAU)); o.plan = null; o.licences = []; o.rd = { actif: null, pts: {}, su, file: [], faits: [] };
      for (const x of [o.pcs, o.pv, o.produit && o.produit.plan]) if (x) for (const m of MODELES) x[m.id] = x[m.id] || 0; if (o.phase !== 'achats') o.auc = null; o.v = 5; return migrer(o);
    }
    if (o.v === 3) { // arrivée des paliers et des serveurs : rien n'est perdu, on démarre au garage
      o.usine = 0; for (const x of [o.pcs, o.pv, o.produit && o.produit.plan]) if (x) for (const m of MODELES) x[m.id] = x[m.id] || 0; if (o.auc) o.auc.u = 1; o.v = 4; return migrer(o);
    }
    if (o.v === 2) { // les actions des fournisseurs et des clients sont revendues au cours
      for (const id of Object.keys(o.cours)) if (irival(id) < 0) { const n = o.titres[id] || 0; if (n) o[o.phase === 'bilan' || o.phase === 'journal' ? 'creances' : 'cash'] += Math.round(n * o.cours[id][o.cours[id].length - 1]); delete o.cours[id]; delete o.titres[id]; delete o.achatTitres[id]; }
      if (o.phase !== 'bilan' && o.phase !== 'journal') o.livre.debut = o.cash - Object.entries(o.livre).filter(([k]) => k !== 'debut' && k !== 'fin').reduce((s, [, v]) => s + v, 0);
      o.seance = null; o.v = 3; return migrer(o);
    }
    if (o.v !== 1) return null;
    const S = creer(o.nom, o.seed, o.niveau), v1 = o.ameli || {}; for (const k of ['mois', 'cash', 'pret', 'staff', 'stock', 'val', 'q', 'image', 'ameli', 'assure', 'hist', 'parts', 'dernieres', 'vusD', 'jour']) if (o[k] !== undefined) S[k] = o[k];
    S.ameli = { chaine: v1.robots ? 2 : v1.visseuse ? 1 : 0 }; for (const k of ['banc', 'site', 'depot', 'centrale']) if (v1[k]) S.ameli[k] = 1; S.rd.su = { ...S.ameli }; for (const m of RD_MODELES) if (S.mois >= modele(m.id).des) S.rd.su['m_' + m.id] = 1; S.rd.actif = null; S.staff = { r: 0, ...S.staff }; S.locaux = Math.ceil((effectif(S) + 3) / PLATEAU);
    S.limite = Math.ceil(S.mois / 12) * 12; S.creances = o.creances + (o.phase === 'ventes' ? o.ca : 0); S.pcs.famille = o.pc; S.pv.famille = o.pcVal; S.stats = { ...S.stats, ...o.stats };
    o.rivaux.forEach((r, i) => { S.rivaux[i].cap = r.cap; S.rivaux[i].agro = r.agro; S.rivaux[i].stock = r.stock; if (o.filiale === i) S.rivaux[i].filiale = o.mois; });
    for (const id in o.titres) { const n = o.titres[id]; if (n && S.cours[id] && irival(id) >= 0) { S.cours[id] = o.cours[id]; S.titres[id] = Math.min(n, 450); S.achatTitres[id] = o.achatTitres[id] || 0; } }
    if (['bilan', 'journal'].includes(o.phase)) { S.mois++; if (S.mois > S.limite) S.limite += 12; }
    S.livre = livreVide(S); nouveauDefi(S); return S;
  }
  // --- Agents : ils jouent les étapes qu'on leur confie, selon nos consignes. Plus leur niveau est haut, moins ils se trompent
  const NOM_AG = { usine: 'agUsine', achat: 'agAchat', vente: 'agVente' }, agent = (S, id) => (S.coop || !S.agents || !S.agents[id].on ? 0 : nivA(S, NOM_AG[id])), tousAgents = (S) => ['usine', 'achat', 'vente'].every((k) => agent(S, k));
  function consigne2(S, id, cle, v) { const g = S.agents && S.agents[id]; if (!g || !nivA(S, NOM_AG[id])) return false; if (cle === 'quota') { const [m, q] = v; g.quotas[m] = Math.max(0, Math.round(q)); return true; } if (!(cle in g)) return false; g[cle] = typeof g[cle] === 'boolean' ? (v === undefined ? !g[cle] : !!v) : typeof g[cle] === 'number' ? +v : v; return true; }
  function conseilAgents(S) { // consignes proposées selon la situation
    const d = demande(S), dem = dispo(S).reduce((s, m) => s + d[m.id], 0), cap = capacite(S), cher = PARTS.some((p) => mod(S, p.id) > 1.2); return { achat: { max: cher ? 115 : S.cash < charges(S) * 2 ? 92 : 100, budget: S.cash < charges(S) * 3 ? 60 : 80 }, usine: { mode: dem > cap * 1.3 ? 'marge' : 'demande' }, vente: { marge: dem > cap * 1.3 ? 12 : dem < cap ? 0 : 5 } };
  }
  const suivreConseil = (S, id) => { const c = conseilAgents(S)[id]; if (!S.agents || !c) return false; Object.assign(S.agents[id], c); return true; };
  function planAgent(S) {
    const g = S.agents.usine, n = agent(S, 'usine'), cap = capacite(S); let P = planSouhaite(S);
    if (g.mode === 'marge') { const d = demande(S), L = dispo(S).map((m) => ({ m: m.id, g: cote(S, m.id) - PARTS.reduce((s, p) => s + tarif(S, p.id) * m.p[p.id], 0), d: Math.max(0, Math.round(d[m.id] - S.pcs[m.id])) })).sort((a, b) => b.g - a.g); P = vide(); let r = cap; L.forEach((x) => { const q = Math.min(r, Math.round(x.d * 1.15)); P[x.m] = q; r -= q; }); }
    if (g.mode === 'quotas') { const t = taille(g.quotas) || 1, k = Math.min(1, cap / t); P = vide(); dispo(S).forEach((m) => { P[m.id] = Math.floor((g.quotas[m.id] || 0) * k); }); }
    const e = g.mode === 'quotas' ? 0 : [0, 0.18, 0.06, 0][n]; if (e) for (const m in P) P[m] = Math.round(P[m] * between(S, 1 - e, 1 + e)); // erreurs de jeunesse
    const cout = PARTS.reduce((s, p) => s + Math.max(0, pieces(P, p.id) - S.stock[p.id]) * tarif(S, p.id), 0), k = Math.min(1, cap / Math.max(1, taille(P)), cout ? Math.max(0, S.cash * 0.92) / cout : 1); if (k < 1) for (const m in P) P[m] = Math.floor(P[m] * k); return P;
  }
  function achatAgent(S) {
    const g = S.agents.achat, n = agent(S, 'achat'), bes = manques(S), tot = PARTS.reduce((s, p, i) => s + bes[i] * tarif(S, p.id), 0) || 1, bud = Math.max(0, S.cash) * (g.budget / 100); let pris = 0, paye = 0, ref = 0; versAchats(S);
    while (S.phase === 'achats') {
      const a = S.auc, i = S.encheres, plaf = (a.ref * g.max) / 100, part = bud * Math.max(0.1, (bes[i] * tarif(S, a.id)) / tot); let need = Math.ceil(bes[i] / a.u);
      const ach = (q) => { if (a.spec === 'palette' && a.reste * a.u * cout1(S) > part) return 0; const v0 = a.vides, x = acheter(S, Math.min(q, need, Math.floor((part - a.paye) / (cout1(S) * a.u)))); need -= x - (a.vides - v0); return x; };
      while (!encherefinie(S)) {
        battre(S); if (need <= 0 || cout1(S) > plaf || encherefinie(S)) continue;
        if (n === 3) { if (a.k <= ZONE + 0.02 || a.reste - risqueSalle(S) < need + 1) ach(need); }
        else if (n === 2) { if (a.reste < need * 1.8 + 5 || a.k < 0.9) ach(Math.ceil(need / 2)); }
        else if (rnd(S) < 0.5) ach(Math.ceil(need / 3));
      }
      pris += (a.moi - a.vides) * a.u; paye += a.paye; ref += ((a.moi - a.vides) * a.u * a.ref) / a.dec; fermerEnchere(S);
    }
    S.cr.push(['achat', pris ? `${fr(pris * 10)} pièces achetées, ${Math.round((paye / ref) * 100)} % du cours` : 'Aucune pièce achetée']);
  }
  function usineAgent(S) {
    const n = agent(S, 'usine'), g = S.agents.usine; let P = S.plan && S.agents.achat.gros ? { ...S.plan } : planAuto(S); const cap = capacite(S);
    for (let z = 0; z < 12 && (taille(P) > cap || depannage(S, P).cout > Math.max(0, S.cash * 0.7)); z++) for (const m in P) P[m] = Math.floor(P[m] * 0.8); if (depannage(S, P).cout > Math.max(0, S.cash) || taille(P) > cap) P = planAuto(S); const d = depannage(S, P).cout;
    if (produire(S, P, 'norm') < 0) produire(S, planAuto(S), 'norm'); if (S.produit && S.produit.n) finTapis(S, n === 1 ? null : n === 2 ? { bons: 10, rates: 0, or: 0 } : { bons: 13, rates: 0, or: 1 }); S.cr.push(['usine', `${fr(S.produit.n * 10)} ordinateurs assemblés${d ? `, dont ${fr(deux(d))} € de pièces chez le grossiste` : ''}`]); versVentes(S);
  }
  function venteAgent(S) {
    const g = S.agents.vente, n = agent(S, 'vente'), v0 = S.vendus; let c = 0; if (g.contrats) for (let i = S.contrats.length - 1; i >= 0; i--) c += livrer(S, i, 1e9);
    if (g.pub && totalPC(S) > lotsDemandes(S) * 1.1) lancerPub(S, 'radio') || lancerPub(S, 'affiche'); ouvrirVentes(S); if (n === 3) S.offres.forEach((o) => { o.pu = r100(o.pu * 1.04); }); if (n === 1) S.offres.forEach((o) => { if (rnd(S) < 0.18) o.etat = 'non'; });
    if (ouvertes(S).length) deleguer(S, g.marge / 100); S.cr.push(['vente', `${fr((S.vendus - v0) * 10)} ordinateurs vendus pour ${fr(deux(S.ca) || 0)} €${c ? `, dont ${fr(c * 10)} en contrat` : ''}`]);
  }
  // Déroule les étapes confiées aux agents, et s'arrête à la première qui nous revient
  function derouler(S) {
    for (let z = 0; z < 8; z++) {
      if (S.phase === 'embauche' && agent(S, 'usine')) { S.cr = []; versPlan(S); S.plan = planAgent(S); }
      else if (S.phase === 'plan') { if (!manques(S).some((x) => x)) sauterEncheres(S); else if (agent(S, 'achat')) achatAgent(S); else { versAchats(S); return; } }
      else if (S.phase === 'production' && !S.produit && agent(S, 'usine')) usineAgent(S);
      else if (S.phase === 'ventes' && !S.offres && agent(S, 'vente')) { venteAgent(S); if (prevision(S).caisse < 0) { S.cr.push(['alerte', 'La caisse passerait dans le rouge : à vous de décider avant de clôturer']); return; } cloturer(S); return; }
      else return;
    }
  }
  function enchainer(S, n) { // tous les agents actifs : plusieurs mois d'affilée, avec arrêt dès qu'une décision nous attend
    let k = 0, pourquoi = ''; while (k < n && !S.fin && tousAgents(S) && S.phase === 'embauche') { derouler(S); if (S.phase !== 'bilan') { pourquoi = 'La caisse est trop juste'; break; } k++; if (S.fin) break; const neuf = S.rd.faits.length || (S.ia && S.ia.neuf); versJournal(S); if (S.dil) choisir(S, 'b'); moisSuivant(S); if (S.affaire && S.affaire.k === 'raid') { pourquoi = 'Titan s’attaque à votre capital'; break; } if (S.affaire) repondreAffaire(S, 'rien'); if (S.licences.some((l) => !l.mode)) { pourquoi = 'Une licence vous attend au labo'; break; } if (neuf) { pourquoi = 'Le labo a trouvé quelque chose'; break; } if (S.staff.r && !S.rd.actif) { pourquoi = 'Vos chercheurs n’ont plus de projet'; break; } if (S.rivaux.length > 3 && S.news.t === TITAN.t) { pourquoi = 'Titan arrive'; break; } } return { k, pourquoi };
  }
  function versAchats(S) { if (S.phase === 'embauche' || S.phase === 'plan') { S.phase = 'achats'; S.encheres = 0; ouvrirEnchere(S); } }

  root.Jeu = { GENRES, jugerContrat, genOk, nomGen, repere, vigueur, croitFiliale, combleFiliale, projFiliale, gainExclu, TECHS, niveauMarche, niveauNous, avanceTech, prixTech, faible, marchePlein, marchePC, emprise, CARACTERE, affaire, repondreAffaire, part1, TAILLES, RIVAUX_IA, PRENOMS, calcul, electricite, interne, vitesse, dureeIA, scorePrevu, scoreRival, installer, garderIA, garde, entrainer, marcheIA, partsIA, revenuIA, modeIA, retirerIA, fi, reglerFiliale, montantPret, preterFiliale, prixFiliale, ouvrirCapital, vendreFiliale, NOM_AG, agent, tousAgents, consigneAgent: consigne2, conseilAgents, suivreConseil, planAgent, derouler, enchainer, RD_MODELES, PUCES, ROMAIN, DUREE_LIC, PLATEAU, nivA, suiteA, nomA, remise, cherchee, connu, effectif, places, travaux, loyerLocaux, agrandirLocaux, reduireLocaux, coutDepart, virerTous, pointsRD, projets, projet, chercher, enFile, ventesFab, tauxLic, royaltie, forfait, licence: licencier2, primeur, planSouhaite, manques, versPlan, retourEquipe, sauterEncheres, planEquipe, agrandir, prixDirect, racheterDirect, budget, ouvrirDirect, acheterDirect, monterDirect, vendreDirect, clorDirect, cote, PARTS, JOBS, CADENCES, MODELES, PUBS, BUYERS, CLIENTS, AMELIS, NIVEAUX, TITRES, APPORTS, NEWS, DEFIS, DILEMMES, PHASES, STEPS, HAUT, PLANCHER, TAUX, PALIERS, echU, echE, texte, serie, deux, embauche, salaire, coutPub, coutAmeli, maxPret, decouvert, prixAssurance, encaissables, lotsDemandes, ouvertes, apercuPalier, monterPalier, secours, croissance, CAPITAL, SEUIL, PLAFOND, PRIME, DIVIDENDE, MAXSTAFF,
    creer, migrer, masse, loyer, charges, embaucher, licencier, ameliorer, emprunter, rembourser, ouverte, assurer, cours, cotes, irival, estFiliale, devis, maxAchat, acheterTitre, vendreTitre, portefeuille, prixOPA, peutOPA, titanFerme, opaLibre, mefiance, MEFIANCE, MOIS_OPA_TITAN, valeurFil, tranche, SAISIE, versEquipe, titre, limiteMois, plafond, avantage, fonda, causes, attendu, prevoirCours, regler, NOTES, TXO, offresObl, maxObl, acheterObl, vendreObl, totalObl, totalEmis, dette, maNote, tauxEmis, maxEmis, emettre, rembourserObl, RANGS, rang, cotesVues, estimer, reaction, climat, signe, risque, DIV_ACTION, valeurActivite, lancerOPA, filiales, valeur,
    PENURIES, LOTS, ZONE, PAS, STYLES, lecon, risqueSalle, versAchats, ouvrirEnchere, battre, besoin, auPlancher, encherefinie, cout1, acheter, cloreEnchere, fermerEnchere, capacite, parOuvrier, dispo, modele, demande, taille, pieces, planAuto, planUsine, planPayable, surplus, revendrePieces, depannage, produire, CONSIGNES, consigne, finTapis, versVentes, totalPC, valPC,
    signer, livrable, livrer, lancerPub, volume, nbOffres, trier, deleguer, saturation, ouvrirVentes, offre, rentabilite, repondre, chanceNego, negocier, prevision, part3, partGroupe, cloturer, continuer, versJournal, choisir, moisSuivant, conseils, score, tarif, part };
})(typeof module !== 'undefined' ? module.exports : window);
