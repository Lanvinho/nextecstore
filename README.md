# NextecStore — boutique d’ordinateurs Dell, HP et Lenovo

Site e-commerce complet (vitrine, catalogue, panier, commande, suivi, compte client
et back-office administrateur) adossé à une **base de données PostgreSQL**
(SQLite reste disponible en secours, sans installation).

NextecStore ne vend qu’**une seule famille de produits** : des ordinateurs
**Dell, HP et Lenovo** (portables, portables professionnels, PC de bureau et
stations de travail). Tous les prix sont affichés **en francs CFA (FCFA / XOF)**.

Le serveur HTTP n’utilise que la bibliothèque standard de Node.js
(`node:http`, `node:crypto`) ; la seule dépendance npm est le pilote
**`pg`** qui relie le site à PostgreSQL. SQLite, lui, est intégré à Node
(`node:sqlite`) et ne demande aucune installation.

---

## Démarrage

### 1. Installer les dépendances

```bash
npm install
```

### 2. Démarrer PostgreSQL (une seule fois par session de travail)

```bash
npm run db:start      # démarre le serveur PostgreSQL local (port 5433)
npm run db:status     # vérifie qu’il tourne et affiche le nombre de produits
```

La première fois (ou après un `git clone`), `npm run db:setup` télécharge et
installe un PostgreSQL **privé au projet** dans `data/pg` (aucun droit
administrateur, aucune installation système).

### 3. Lancer le site

```bash
npm start
```

Puis ouvrez <http://127.0.0.1:3000>.

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `PORT` | `3000` | Port d’écoute |
| `HOST` | `127.0.0.1` | Interface d’écoute |
| `DATABASE_URL` | lue dans `data/postgres.json` | Adresse PostgreSQL (`postgresql://user:motdepasse@hote:5432/base`) |
| `DATABASE_FILE` | — | `off` force SQLite même si PostgreSQL est configuré |
| `DB_FILE` | `data/nextecstore.db` | Emplacement de la base SQLite (mode secours) |
| `SECRET_FILE` | `data/.session-secret` | Clé HMAC des cookies de session |

Prérequis : **Node.js ≥ 22.5** (module `node:sqlite` intégré). Testé avec Node 26
et PostgreSQL 17.

### PostgreSQL : commandes utiles

```bash
npm run db:start      # démarre le serveur local
npm run db:stop       # l’arrête proprement
npm run db:status     # état + nombre de produits
npm run db:console    # ouvre psql sur la base nextecstore (SQL interactif)
npm run db:import     # copie les données SQLite vers PostgreSQL
npm run db:setup      # (ré)installe PostgreSQL sans droits administrateur
npm run db:browse     # consulte la base dans le navigateur (lecture seule)
npm run db:studio     # DBeaver : voir ET modifier les données (tableur)
npm run db:sql "…"    # une requête SQL en ligne de commande
```

### Accéder à la base (explorateur intégré)

```bash
npm run db:browse
```

Cette commande ouvre <http://127.0.0.1:8085> : une interface locale, en **lecture
seule**, qui affiche le contenu réel de PostgreSQL (produits, commandes,
clients, codes promo, stock, avis…). Rien à installer : les pages sont rendues
par Node et l’accès se fait uniquement depuis cet ordinateur.

| Page | Contenu |
| --- | --- |
| `/` | Vue d’ensemble : nombre de lignes par table et produits les plus chers |
| `/table/products` | Toutes les colonnes de la table `products` |
| `/table/orders` | Commandes enregistrées |
| `/table/users` | Comptes clients |
| `/table/coupons` | Codes promotionnels |
| `/sql` | Liste complète des 13 tables, avec leur nombre de lignes |

Variables : `DB_BROWSER_PORT` (défaut `8085`), `DB_BROWSER_OPEN=0` pour ne pas
ouvrir le navigateur.

### Modifier les données : DBeaver (tableur)

```bash
npm run db:studio
```

Cette commande télécharge une fois **DBeaver** — logiciel libre, version
portable (~122 Mo) décompressée dans `data/dbeaver/`, donc sans droits
administrateur — puis le lance avec la connexion à `nextecstore` déjà
enregistrée. La langue est réglée sur le français.

Dans DBeaver : double-cliquez sur la table à gauche, puis onglet **Données**
pour éditer les cellules (ajout, modification, suppression, `Ctrl+S` pour
enregistrer). L’éditeur SQL permet d’exécuter n’importe quelle requête, avec
export en CSV.

`node scripts/db-studio.mjs --install` refait le téléchargement si nécessaire.

### Modifier les données : une requête en ligne de commande

```bash
npm run db:sql                                    # liste des tables et leur volume
npm run db:sql "SELECT name, stock FROM products" # lecture → tableau
npm run db:sql "UPDATE products SET stock = 12 WHERE id = 3"
```

Les commandes détruisant toute la base (`DROP DATABASE`, `DROP SCHEMA`,
`TRUNCATE`) sont refusées : utilisez `node scripts/pg.mjs reset`.

### Autre client graphique (pgAdmin, DataGrip…)

| Champ | Valeur |
| --- | --- |
| Hôte | `127.0.0.1` |
| Port | `5433` |
| Base | `nextecstore` |
| Utilisateur | `postgres` |
| Mot de passe | `postgres` |

Ces valeurs sont celles de `data/postgres.json`. Pour une base hébergée
(serveur distant, service cloud), il suffit de renseigner `DATABASE_URL`.

### Revenir à SQLite (sans PostgreSQL)

```bash
# PowerShell
$env:DATABASE_FILE="off"; npm start
# ou supprimez data/postgres.json
```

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

Avec PostgreSQL, la commande suivante vide le schéma (les données de démo sont
recréées au prochain `npm start`) :

```bash
node scripts/pg.mjs reset
```

En SQLite, supprimez le fichier puis relancez le serveur : le schéma et les
données de démonstration sont recréés automatiquement.

```powershell
Remove-Item data/nextecstore.db*
node server/index.js
```

---

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Administrateur | `admin@nextecstore.com` | `Admin1234!` |
| Client | `demo@nextecstore.com` | `Demo1234!` |

Commandes de suivi de démonstration : `NXS-2025-1042` (livrée) et
`NXS-2025-1178` (expédiée), consultables avec `demo@nextecstore.com`.

Codes promo actifs : `BIENVENUE10` (-10 %), `NEXTEC25` (-25 000 FCFA dès
500 000 FCFA d’achat), `PRO15` (-15 % dès 2 000 000 FCFA d’achat).

### Politique de prix

| Élément | Montant |
| --- | --- |
| Gamme | 365 000 FCFA (OptiPlex Micro) à 25 990 000 FCFA (Precision 3680 tour) |
| Livraison standard | Offerte, 3 à 5 jours ouvrés |
| Livraison express | 3 500 FCFA, offerte dès 2 500 000 FCFA d’achat |
| Retrait | Gratuit — Abidjan, Plateau, sous 2 h |
| Assemblage sur mesure | 25 000 FCFA (tests 24 h inclus) |

Les montants sont stockés **en centièmes de franc** (entiers : `1 199 000 FCFA`
→ `119900000`), comme le prévoit le schéma existant ; l’affichage arrondit au franc
car le XOF n’a pas de sous-unité.

---

## Fonctionnalités

**Boutique**

- Accueil : héros animé, carrousel piloté par l’API, catégories Dell / HP / Lenovo,
  sélections « coups de cœur » et nouveautés, bandeau promo, avis clients, marques.
- Catalogue : filtres catégorie / marque / budget / disponibilité / nouveautés,
  recherche instantanée, 6 tris, pagination, état vide, URL partageable.
- Fiche produit : galerie, onglets (points forts, caractéristiques, avis,
  livraison), note et répartition des avis, ajout au panier, produits associés.
- Code couleur unique : thème sombre par défaut, thème clair disponible.

**Achat**

- Panier persistant par cookie (30 jours) : quantités, suppression, code promo,
  jauge de livraison express offerte, suggestions si panier vide.
- Commande : coordonnées validées, 3 modes de livraison, carte bancaire, mobile
  money (Orange Money, MTN MoMo, Wave) ou virement, récapitulatif, page de
  confirmation avec numéro de commande.
- Suivi : frise chronologique du statut, transporteur, historique des évènements,
  accès protégé (numéro + e-mail, ou client connecté).

**Client**

- Inscription (mot de passe haché avec scrypt + sel), connexion, déconnexion.
- Espace client : profil, historique et détail des commandes, accès admin.

**Configurateur PC sur mesure**

- 9 familles de composants (CPU, carte mère, GPU, RAM, stockage, boîtier,
  alimentation, refroidissement, OS), presets Travail / Création / Bureautique.
- Évaluation serveur en direct : socket, DDR, longueur du GPU, format du boîtier,
  puissance de l’alimentation, refroidissement → erreurs et avertissements.
- Score de performance, palier, prix total en FCFA avec frais de montage, ajout au panier.
- Les cartes mères, boîtiers et alimentations portent les noms des gammes
  Dell OptiPlex / Precision, HP ProDesk / Z et Lenovo ThinkCentre.

**Back-office (`/admin`, réservé au rôle admin)**

- KPI (chiffre d’affaires, commandes, panier moyen, clients, stock faible),
  graphique des ventes sur 14 jours, meilleures ventes.
- Commandes : recherche, filtre par statut, changement de statut + n° de suivi,
  détail complet avec historique.
- Catalogue : édition du prix (en FCFA)/stock/visibilité, création de produit.
- Clients, codes promo.

---

## Architecture

```
server/
  index.js      serveur HTTP : routage pages, API REST, sessions, statiques
  db.js         ouverture PostgreSQL (ou SQLite) — API asynchrone commune
  pg-sql.js     traduction du SQL et du schéma SQLite vers PostgreSQL
  schema.js     schéma SQL complet (référence SQLite)
  seed.js       données de démonstration (idempotent, async)
  auth.js       hachage scrypt et jetons
  commerce.js   livraison, remises, statuts, numérotation (NXS-AAAA-NNNN)
public/
  *.html        une page par route, JS en modules ES (sans build)
  assets/css/   design system + feuilles par page
  assets/js/    app.js (chrome, API, composants) et scripts de page
  assets/img|media/  visuels SVG générés
scripts/        pg.mjs (start/stop/console/reset), pg-setup, pg-import, tests CDP
tests/          tests API avec node:test
data/           base SQLite de secours, PostgreSQL local et secret de session
```

### Base de données

Le code applicatif écrit **un seul SQL** (celui de SQLite) ; `server/pg-sql.js`
le traduit à la volée pour PostgreSQL (marqueurs `?` → `$1`, `AUTOINCREMENT` →
identités, `INSERT OR IGNORE`, `MAX(a, b)` → `GREATEST(a, b)`, `strftime` →
`to_char`…). Le schéma est créé automatiquement au premier démarrage.

Tables : `brands`, `categories`, `products`, `users`, `carts`, `cart_items`,
`orders`, `order_items`, `order_events`, `reviews`, `coupons`, `newsletter`,
`parts`.

Points notables :

- Prix stockés sous forme d’entiers (centièmes de FCFA), jamais en flottants.
- `cart_items` possède un index unique `(cart_id, product_id, config_hash)` pour
  fusionner les lignes identiques tout en distinguant les configurations sur mesure.
- Chaque commande décrémente le stock dans une **transaction** (`BEGIN IMMEDIATE`
  en SQLite, `BEGIN`/`COMMIT` en PostgreSQL) et alimente `order_events` (source
  de la frise de suivi).
- Une seule connexion PostgreSQL : les requêtes passent par une file d’attente,
  ce qui évite les appels concurrents sur le même client.
- `node scripts/pg-import.mjs` recopie une base SQLite existante (identifiants
  conservés, séquences d’identité recalées).
- 22 produits actifs — **uniquement** des Dell, HP et Lenovo —, 3 marques,
  4 catégories et 38 composants pour le configurateur.

| Catégorie | Exemples |
| --- | --- |
| `ordinateurs-portables` | HP Spectre x360 14, Dell XPS 13, Lenovo IdeaPad Slim 5, Legion Slim 5 |
| `portables-pro` | Lenovo ThinkPad X1 Carbon, Dell Latitude 7440, HP EliteBook 840 G11 |
| `pc-de-bureau` | HP ProDesk 400 G9, Dell OptiPlex 7010, Lenovo ThinkCentre M70q |
| `stations-de-travail` | Dell Precision 3591 / 3680, HP ZBook Firefly 16 G11, ThinkPad P16s |

---

## API REST (extraits)

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | État du service et nombre de produits |
| GET | `/api/bootstrap` | Catégories, marques, sélections, utilisateur, panier |
| GET | `/api/products` | Recherche (`q`, `category`, `brand`, `min`, `max`, `sort`, `page`, `perPage`) — `min`/`max` en centièmes de FCFA |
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

`tests/api.test.mjs` (22 tests) couvre la santé de l’API, le catalogue (filtres,
tri, recherche, pagination, marques limitées à Dell / HP / Lenovo), les avis, le
configurateur (compatibilités valides et invalides), le panier (stock, promo,
configuration sur mesure), la commande (seuil de livraison express, stock
décrémenté, confidentialité du suivi), l’authentification, les droits admin et
toutes les pages. La base est créée dans un dossier temporaire : les données du
projet ne sont pas modifiées.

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
Dell, HP et Lenovo sont des marques déposées de leurs propriétaires respectifs.
