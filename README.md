# Beige & Cie

Jeu de gestion mobile, hommage à *Cartel's Euros* (Créatiel). Ouvrir `index.html`, aucune installation.
Seul, ou en coop « Coup de feu » de 2 à 4 joueurs, chacun sur son téléphone.

## Mise en ligne

Site statique, sans compilation : n'importe quel hébergeur https convient. Avec GitHub Pages : *Settings > Pages > Deploy from a branch > main, / (root)*.

Pour la coop, les téléphones se parlent directement (WebRTC, mise en relation par le serveur public de PeerJS). Si la liaison directe échoue, les messages passent, chiffrés avec le code de la partie, par des relais MQTT publics (EMQX, HiveMQ). Ces services sont gratuits et sans garantie. Sur claude.ai, le jeu utilise la connexion `room` des artifacts à la place.

## Fichiers

- `engine.js` : règles, sans affichage. Les réglages d'équilibrage sont en tête de fichier. Compte en lots de 10 ; l'interface affiche des PC et des pièces.
- `app.js` : écrans du solo. `stats.js` : courbes et finances. `bourse.js` : actions et obligations. `agents.js` : agents et consignes, laboratoire d'IA, filiales. `tapis.js` : contrôle des cartons à l'usine.
- `direct.js` : règles de la manche coop en temps réel, calculées par le téléphone du patron seulement.
- `net.js` : réseau. Le patron diffuse l'état ; les autres envoient des actions numérotées, répétées jusqu'à l'accusé de réception. Tout ce qui arrive est nettoyé.
- `salle.js` : liaison entre téléphones hors de claude.ai. `site.js`, `sw.js`, `manifest.webmanifest` : installation et jeu hors connexion.
- `lib/` : PeerJS, MQTT.js et qrcode-generator, sous licence MIT, copiés tels quels.
- `coop.js` : salon, postes, réunion à un seul vote. L'échauffement guide la première vente, puis chaque manche apporte une seule nouveauté (voir `NIV` dans `direct.js`). `sprites.js` : dessins SVG. `style.css` : mise en page et couleurs.

## Échelle et équilibrage

- `PALIERS` (engine.js) : du garage à la gigafactory, `k` multiplie ce que fait chaque employé, la taille des commandes et celle des enchères. Les montants en euros suivent `echE`.
- Labo (solo) : `AMELIS` (machines à niveaux), `RD_MODELES`, `PUCES`. Une puce trouvée donne une licence (`licence`) : royalties, forfait ou exclusivité. En coop, rien à chercher : les machines s'achètent directement, jusqu'au niveau 2.
- Locaux (solo) : `PLATEAU` postes par tranche, à louer ou à rendre. La phase `plan` fixe la production avant les enchères, qui peuvent être sautées.
- Bourse (solo) : `causes` liste ce qui fait bouger un cours (activité, actualité, annonces, cycle) ; `majCours` l'applique en fin de mois. `RANGS` ouvre la Bourse par étapes. `majClimat` gère l'euphorie, l'alerte, le krach et la reprise, avec un krach sur trois sans alerte. `valeurNeuve` : un cours suit la place d'une société parmi ses voisines, pas la croissance générale ; `S.bo` garde ses périodes (`majCycles`). Obligations : `marcheObl`, `emettre`, `echeances` ; après deux reports, `saisir` prend des tranches sur les ventes. `noter` archive les statistiques dans `S.sta`.
- Contrats (solo) : `GENRES` donne à chaque genre son prix, son délai et sa pénalité. `jugerContrat` calcule part de l'usine, écart avec le marché et risque, pour la carte comme pour les robots. En duel (`duel`), signer l'un écarte l'autre. Une seule cadence d'usine.
- Licences (solo) : `royaltie` suit le marché puis fond quand la puce est dépassée (`vigueur`), `forfait` paie dix mois comptant, l'exclusivité ajoute jusqu'à 8 % à nos prix.
- Filiales (solo) : `ELAN_DIV` fixe la croissance mensuelle selon la part versée. 25 % gagne à court terme, 12 % sur un à deux ans, 5 % sur trois ans.
- Agents (solo) : `derouler` joue les étapes confiées aux agents et s'arrête à la première qui revient au joueur ; `enchainer` joue plusieurs mois. IA : `TAILLES`, `RIVAUX_IA`, `partsIA`. Filiales : `reglerFiliale`, `elanFiliale`.
- Marché du PC (solo) : `marchePC` donne sa taille, `saturation` punit ceux qui l'inondent. Générations : `niveauMarche` avance tous les 10 mois, `prixTech` compare avec nos puces, cartes et écrans trouvés au labo.
- Rachats : `grandeur` (taille), `mefiance` (× 1,8 par filiale), `opaLibre` (3 mois entre deux rachats), `titanFerme` (Titan avant le mois 25).
- Rivaux : `CARACTERE`, une `affaire` au plus par mois (`tirerAffaire`, `repondreAffaire`). `S.raid` est l'attaque de Titan : à 50 %, la partie est perdue.
- `NIVEAUX` : quatre niveaux de concurrents, valables en solo et en coop.
- Enchères (solo) : `ouvrirEnchere`, `battre`, en caisses de `auc.u` lots. `STYLES` : chaque concurrent a un style dominant et s'en écarte une fois sur quatre. Il lève la main trois battements avant d'acheter, parfois pour bluffer. Chaque achat fait remonter le prix ; sous `ZONE`, le vendeur peut partir (`auc.depart`). `PENURIES` : les actualités qui raréfient une pièce (`lot`). `LOTS` : les lots surprise. `tests/encheres.js` compare les façons d'acheter.
- `planUsine` complète le plan au grossiste, `revendrePieces` évite de rester bloqué.
- Coop : un geste fabrique une « série » (`echelle` dans direct.js). Seul le temps limite la production.

## Tests

- `node tests/simulation.js [parties]` : règles et équilibrage du solo, avec des joueurs automatiques.
- `node tests/bourse.js` : bien lire le marché doit rapporter plus que le hasard.
- `node tests/choix.js [parties]` : contrats, versements des filiales et licences doivent rester de vrais choix.
- `node tests/ia.js` : rentabilité du laboratoire d'IA.
- `node tests/singe.js [secondes]` : clics au hasard dans des parties avancées, à la recherche d'erreurs.
- `node tests/direct.js` : règles et équilibrage de la coop.
- `node tests/coop.js <dossier> <joueurs> <durée> <manche>` : des débutants simulés ne touchent que ce que l'écran met en évidence.
- `node tests/reseau.js` : réseau entre 3 pages, avec pertes et latence (`tests/fausse-room.js` imite la vraie connexion).
- `node tests/salle.js direct` : vraie liaison WebRTC entre 3 pages. `node tests/salle.js relais <node_modules avec aedes et ws>` : relais chiffré.
- `node tests/partie.js <dossier>`, `node tests/etats.js <dossier>`, `node tests/coop.js <dossier> <joueurs> <durée>` : vraies parties dans Chromium, avec captures (Playwright requis).
