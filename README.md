# TIBWA, landing

Site statique de l'app TIBWA, prévu pour GitHub Pages sur https://tibwa.app. Aucun build, aucun cookie, aucun script tiers.

- `index.html` : la page
- `assets/style.css` : le design de l'app (couleurs de `tibwa-expo/src/theme.ts`, police Readex Pro)
- `assets/main.js` : le lecteur jouable dans le téléphone, trois rythmes de l'app
- `confidentialite.html` : politique de confidentialité, liée depuis la fiche App Store
- `404.html`, `robots.txt`, `sitemap.xml`, `CNAME`

Prévisualiser : `python3 -m http.server 4173`, puis http://localhost:4173.

Après une modification du CSS ou du JS, changer le `?v=` dans `index.html` et `404.html`.

## Mettre en ligne

1. Créer le dépôt public `CeliaLRND/tibwa-landing` et y pousser le contenu de ce dossier, à la racine, sur `main`.
2. DNS de tibwa.app : quatre enregistrements A sur `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) et un CNAME `www` vers `celialrnd.github.io.` Garder les enregistrements MX : ils servent à bonjou@tibwa.app.
3. Dans le dépôt : Settings → Pages → « Deploy from a branch », `main`, `/ (root)`, puis cocher « Enforce HTTPS ».
4. Google Search Console : envoyer `https://tibwa.app/sitemap.xml` et demander l'indexation.
