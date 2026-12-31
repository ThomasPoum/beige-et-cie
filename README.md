# Beige & Cie

Jeu de gestion mobile, hommage à *Cartel's Euros* (Créatiel). Ouvrir `index.html`, aucune installation.
Le jeu solo fonctionne partout. La coop « Coup de feu » (2 à 4 téléphones) a besoin de la connexion en direct `room` des artifacts claude.ai.

## Fichiers

- `engine.js` : règles, sans affichage. Les réglages d'équilibrage sont en tête de fichier. Compte en lots de 10 ; l'interface affiche des PC et des pièces.
- `app.js` : écrans du solo. `criee.js` : séance de bourse en direct. `tapis.js` : contrôle des cartons à l'usine.
- `direct.js` : règles de la manche coop en temps réel, calculées par le téléphone du patron seulement.
- `net.js` : réseau. Le patron diffuse l'état ; les autres envoient des actions numérotées, répétées jusqu'à l'accusé de réception. Tout ce qui arrive est nettoyé.
- `coop.js` : salon, réunion partagée, postes, crises. `sprites.js` : dessins SVG. `style.css` : mise en page et couleurs.

## Tests

- `node tests/simulation.js [parties]` : règles et équilibrage du solo, avec des joueurs automatiques.
- `node tests/direct.js` : règles et équilibrage de la coop.
- `node tests/reseau.js` : réseau entre 3 pages, avec pertes et latence (`tests/fausse-room.js` imite la vraie connexion).
- `node tests/partie.js <dossier>`, `node tests/etats.js <dossier>`, `node tests/coop.js <dossier> <joueurs> <durée>` : vraies parties dans Chromium, avec captures (Playwright requis).
