# TIBWA, landing

Site statique de l'app TIBWA, prévu pour GitHub Pages sur https://tibwa.hellocelia.fr. Aucun build, aucun cookie, aucun script tiers.

- `index.html` : la page
- `assets/style.css` : le design de l'app (couleurs de `tibwa-expo/src/theme.ts`, police Readex Pro)
- `assets/main.js` : le lecteur jouable dans le téléphone, trois rythmes de l'app
- `404.html`, `robots.txt`, `sitemap.xml`, `CNAME`

Prévisualiser : `python3 -m http.server 4173`, puis http://localhost:4173.

Après une modification du CSS ou du JS, changer le `?v=` dans `index.html` et `404.html`.

## Mettre en ligne

1. Créer le dépôt public `CeliaLRND/tibwa-landing` et y pousser le contenu de ce dossier, à la racine, sur `main`.
2. DNS de hellocelia.fr : ajouter un CNAME `tibwa` vers `celialrnd.github.io.`
3. Dans le dépôt : Settings → Pages → « Deploy from a branch », `main`, `/ (root)`, puis cocher « Enforce HTTPS ».
4. Google Search Console : envoyer `https://tibwa.hellocelia.fr/sitemap.xml` et demander l'indexation.
