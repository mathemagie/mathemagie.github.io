# Skyline Golf

Double-clique sur **Jouer.command** dans le Finder sur Mac, ou ouvre **index.html** dans un navigateur compatible WebGL 2. Le jeu fonctionne hors connexion. Garde le dossier fonts, le script game.js et la feuille style.css à côté du fichier HTML.

## Jouer

Vise une vitre du Mirage. Maintiens le clic environ une seconde et relâche quand la jauge arrive dans le vert. Si tu rates le moment, garde le bouton enfoncé pour attendre le cycle suivant. La ligne pointillée suit la trajectoire selon la puissance. Sur écran tactile, le viseur se place au-dessus de ton doigt pour rester visible.

Tu as dix balles. Chaque nouvelle vitre brisée rapporte 100 points, ou 300 pour une étoile dorée. La deuxième réussite consécutive ajoute 25 points, la troisième 50, et ainsi de suite. Un tir manqué ou une vitre déjà cassée interrompt la série. Score maximal de 2 725 points. Le record reste dans le navigateur si le stockage local est disponible.

Les flèches déplacent le viseur, la barre d’espace charge puis déclenche le tir. R recommence la partie et M coupe ou réactive le son.

## Développement

Le jeu utilise Three.js avec une caméra en perspective. Le ciel et les textures sont dessinés par le code de src/art.js. Le bâtiment, les vitrages, le club et la balle sont des objets 3D créés dans src/world.js. Les tirs et le guide de visée utilisent la même formule balistique dans src/physics.js. Le fichier src/game.js contrôle les tours, les éclats, l’interface et les effets audio synthétisés. Le rendu s’arrête lorsque la vue est immobile.

Avec Node.js et Chrome installés, exécute `npm ci` puis `npm test`. La commande reconstruit game.js avec esbuild et lance les tests de collision et une partie automatisée dans Chrome via Playwright. Pour reconstruire uniquement, utilise `npm run build`.

Three.js est distribué sous licence MIT (THREE-LICENSE.txt). Les polices Barlow, Barlow Condensed et Yellowtail sont distribuées avec leurs licences dans fonts.
