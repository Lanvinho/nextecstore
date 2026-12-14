# NovaTech Store — boutique en ligne d’ordinateurs

Site e-commerce complet (vitrine, catalogue, panier, commande, suivi, compte client
et back-office administrateur) adossé à une **base de données SQLite**.

Projet **sans aucune dépendance externe** : uniquement la bibliothèque standard de
Node.js (`node:http`, `node:sqlite`, `node:crypto`). Aucun `npm install` n’est
nécessaire — lancez simplement le serveur.

---

## Démarrage

```bash
node server/index.js
```

Puis ouvrez <http://127.0.0.1:3000>.

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `PORT` | `3000` | Port d’écoute |
| `HOST` | `127.0.0.1` | Interface d’écoute |
| `DB_FILE` | `data/novatech.db` | Emplacement de la base SQLite |
| `SECRET_FILE` | `data/.session-secret` | Clé HMAC des cookies de session |

Prérequis : **Node.js ≥ 22.5** (module `node:sqlite` intégré). Testé avec Node 26.

### Autres commandes

```bash
node --watch server/index.js        # rechargement automatique en développement
node --test tests/                   # tests API (base temporaire isolée)
node scripts/generate-assets.js      # régénère les visuels SVG produits
node scripts/e2e.mjs                 # parcours d’achat complet dans un vrai navigateur
node scripts/layout-check.mjs        # mesure les largeurs de grille (desktop / mobile)
node scripts/shots.mjs 390 844 mobile # captures d’écran (largeur, hauteur, préfixe)
```

Les scénarios de bout en bout ajoutent de vraies commandes et consomment du stock.
Après plusieurs exécutions, `node scripts/reset-stock.mjs` remet les stocks de
démonstration à un niveau plausible (avec la base et le serveur démarrés).

### Réinitialiser les données

Supprimez la base puis relancez le serveur : le schéma et les données de
démonstration sont recréés automatiquement.

```powershell
Remove-Item data/novatech.db*
node server/index.js
```

---

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Administrateur | `admin@novatech.fr` | `Admin1234!` |
| Client | `demo@novatech.fr` | `Demo1234!` |

Commandes de suivi de démonstration : `NVT-2025-1042` (livrée) et
`NVT-2025-1178` (expédiée), consultables avec `demo@novatech.fr`.

Codes promo actifs : `BIENVENUE10` (-10 %), `TECH50` (-50 € dès 1 000 €),
`NOVA15` (-15 % dès 2 000 €).

---

## Fonctionnalités

**Boutique**

- Accueil : héros animé, carrousel piloté par l’API, catégories, sélections
  « coups de cœur » et nouveautés, bandeau promo, avis clients, marques.
- Catalogue : filtres catégorie / marque / budget / disponibilité / nouveautés,
  recherche instantanée, 6 tris, pagination, état vide, URL partageable.
- Fiche produit : galerie, onglets (points forts, caractéristiques, avis,
  livraison), note et répartition des avis, ajout au panier, produits associés.
- Code couleur unique : thème sombre par défaut, thème clair disponible.

**Achat**

- Panier persistant par cookie (30 jours) : quantités, suppression, code promo,
  jauge de livraison offerte, suggestions si panier vide.
- Commande : coordonnées validées, 3 modes de livraison, 3 moyens de paiement,
  récapitulatif, page de confirmation avec numéro de commande.
- Suivi : frise chronologique du statut, transporteur, historique des évènements,
  accès protégé (numéro + e-mail, ou client connecté).

**Client**

- Inscription (mot de passe haché avec scrypt + sel), connexion, déconnexion.
- Espace client : profil, historique et détail des commandes, accès admin.

**Configurateur PC sur mesure**

- 9 familles de composants (CPU, carte mère, GPU, RAM, stockage, boîtier,
  alimentation, refroidissement, OS), presets Gaming / Création / Bureautique.
- Évaluation serveur en direct : socket, DDR, longueur du GPU, format du boîtier,
  puissance de l’alimentation, refroidissement → erreurs et avertissements.
- Score de performance, palier, prix total avec frais de montage, ajout au panier.

**Back-office (`/admin`, réservé au rôle admin)**

- KPI (chiffre d’affaires, commandes, panier moyen, clients, stock faible),
  graphique des ventes sur 14 jours, meilleures ventes.
- Commandes : recherche, filtre par statut, changement de statut + n° de suivi,
  détail complet avec historique.
- Catalogue : édition du prix/stock/visibilité, création de produit.
- Clients, codes promo.

---

## Architecture

```
server/
  index.js      serveur HTTP : routage pages, API REST, sessions, statiques
  db.js         ouverture SQLite (WAL, clés étrangères)
  schema.js     schéma SQL complet
  seed.js       données de démonstration (idempotent)
  auth.js       hachage scrypt et jetons
  commerce.js   livraison, remises, statuts, numérotation
public/
  *.html        une page par route, JS en modules ES (sans build)
  assets/css/   design system + feuilles par page
  assets/js/    app.js (chrome, API, composants) et scripts de page
  assets/img|media/  visuels SVG générés
scripts/        génération d’assets, tests navigateur (CDP)
tests/          tests API avec node:test
data/           base SQLite et secret de session (générés)
```

### Base de données

`brands`, `categories`, `products`, `users`, `carts`, `cart_items`, `orders`,
`order_items`, `order_events`, `reviews`, `coupons`, `newsletter`, `parts`.

Points notables :

- Prix stockés **en centimes** (entiers), jamais en flottants.
- `cart_items` possède un index unique `(cart_id, product_id, config_hash)` pour
  fusionner les lignes identiques tout en distinguant les configurations sur mesure.
- Chaque commande décrémente le stock dans une transaction `BEGIN IMMEDIATE` et
  alimente `order_events` (source de la frise de suivi).
- 37 produits actifs, 12 marques, 6 catégories, 37 composants pour le configurateur.

---

## API REST (extraits)

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | État du service et nombre de produits |
| GET | `/api/bootstrap` | Catégories, marques, sélections, utilisateur, panier |
| GET | `/api/products` | Recherche (`q`, `category`, `brand`, `min`, `max`, `sort`, `page`, `perPage`) |
| GET | `/api/products/:slug` | Fiche produit + avis + produits associés |
| POST | `/api/products/:slug/reviews` | Publier un avis (client connecté) |
| GET | `/api/parts` · POST `/api/configurator/evaluate` | Configurateur |
| GET/POST/PATCH/DELETE | `/api/cart...` | Panier, lignes, code promo, configuration |
| POST | `/api/auth/register\|login\|logout` · GET `/api/auth/me` | Authentification |
| POST | `/api/orders` · GET `/api/orders/mine` · GET `/api/orders/:number?email=` | Commandes et suivi |
| GET/PATCH | `/api/admin/stats\|orders\|products\|customers\|coupons` | Back-office (rôle admin) |

Erreurs uniformes : `{ "error": { "message": "…", "fields": { … } } }` avec un code
`401` (non connecté), `403` (interdit), `404`, `409` (conflit) ou `422` (validation).

### Sécurité

- Mots de passe : scrypt avec sel aléatoire, comparaison à temps constant.
- Sessions : cookie `nvt_session` signé HMAC-SHA256, `HttpOnly`, `SameSite=Lax`, 7 jours.
- Panier : jeton `nvt_cid` imprévisible, 30 jours.
- Aucun mot de passe ni hash n’est exposé par l’API ; les routes admin vérifient le rôle.

---

## Tests

`tests/api.test.mjs` couvre la santé de l’API, le catalogue (filtres, tri,
pagination), les avis, le configurateur (compatibilités valides et invalides), le
panier (stock, promo, configuration sur mesure), la commande (stock décrémenté,
confidentialité du suivi), l’authentification, les droits admin et toutes les pages.
La base est créée dans un dossier temporaire : les données du projet ne sont pas
modifiées.

`scripts/e2e.mjs` rejoue tout le parcours dans Microsoft Edge / Chrome en mode
headless via le protocole DevTools (connexion, ajout au panier, code promo,
commande, suivi, back-office, affichage mobile) et enregistre des captures. Les
contrôles de mise en page (nombre de colonnes de la grille, débordement
horizontal, ordre du bloc de héros sur mobile) sont inclus dans ce scénario ;
`scripts/layout-check.mjs` donne les mesures détaillées et `scripts/shots.mjs`
les captures.

---

## Notes

Projet de démonstration : aucun paiement réel, aucun e-mail n’est envoyé.
Les visuels produits sont des SVG générés (`scripts/generate-assets.js`).
