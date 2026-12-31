# Beige & Cie

Jeu de gestion mobile, hommage à *Cartel's Euros* (Créatiel). Ouvrir `index.html`, aucune installation.

- `engine.js` : règles, sans affichage. Les réglages d'équilibrage sont en tête de fichier.
  Le moteur compte en lots de 10 ; l'interface affiche des PC et des pièces.
- `app.js` : écrans et gestes. `sprites.js` : dessins SVG. `style.css` : mise en page et couleurs.
- `node tests/simulation.js` : vérifie les règles et mesure l'équilibrage (120 parties par type de joueur).
- `node tests/partie.js <dossier>` et `node tests/etats.js <dossier>` : parties réelles dans Chromium, avec captures (Playwright requis).
