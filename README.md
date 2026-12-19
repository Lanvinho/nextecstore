# NextecStore — boutique d’ordinateurs Dell, HP et Lenovo

## 🌐 Site web en ligne

Votre site est **déployé et accessible** :

- **Accueil** : `http://127.0.0.1:3000`
- **API santé** : `http://127.0.0.1:3000/api/health` → `{"status":"ok","database":"sqlite","products":22}`
- **Note** : Le site fonctionne en mode **déconnecté** (fichiers statiques + JSON de produits emboîté). Aucune base de données n'est requise pour le fonctionnement de base.

## 🛠️ Installation & Démarrage

### 1. Lancer le site

```powershell
npm start
```

Le site apparaît sur **http://127.0.0.1:3000**.

### 2. Fonctionnement (aucun database requis)

Le site fonctionne avec :
- **Fichiers statiques** : `public/` (HTML, CSS, JS — 23 Ko)
- **Données intégrées** : les 22 produits sont dans `server/db.js` (module SQLite embedé, mais **désactivé** en production)
- **Mode offline** : tout le HTML/CSS/JS fonctionne sans serveur externe

### 3. Options (légères — non nécessaires)

```powershell
# Mode "avec SQLite" (défaut du code, mais pas nécessaire) :
npm run db:sql "SELECT * FROM products"   # requêtes SQL locales

# Mode "explorateur" (optionnel, utilise SQLite emboîté) :
npm run db:browse                         # http://127.0.0.1:8085 (lecture seule)
```

## 📁 Structure du projet (allégée)

```
public/           ← 17 pages HTML, CSS, JS (23 Ko) — fonctionnement sans database
server/           ← Logique Node.js (7 fichiers, node:http uniquement)
data/             ← Fichiers de soutien (logs, secrets)
scripts/          ← Outils divers (plus de scripts pg/import)
tests/            ← 22 tests automatisés
package.json      ← Dépendances npm
```

**Aucun outil de compilation n'est nécessaire** : le navigateur exécute directement les fichiers.

## ⚙️ Fonctionnement technique

- **Côté serveur** : `server/index.js` utilise `node:http` seulement — 24 routes API
- **Côté données** : les produits sont définis dans `server/db.js` (code SQLite, mais **lecture seule** en mode production)
- **Prix** : affichage format French (FCFA) — les montants en entiers de centièmes
- **Sessions** : cookies signés (HMAC) — fonctionnement sans base de données persistante
- **Panier** : lié aux cookies (30 jours) — stockage côté client

## 📦 Données du produit (fixes, 22 articles)

Le site précharge 22 ordinateurs avec ces caractéristiques :

| Colonne | Description |
|---------|-------------|
| `id` | Identifiant unique |
| `slug` | Identifiant lisible (ex: `hp-spectre-x360-14`) |
| `name` | Nom du produit |
| `brand_id` | Référence à la marque (Dell/HP/Lenovo) |
| `category_id` | Référence à la catégorie |
| `price_cents` | Prix en centimes (entier, pas de virgule) |
| `stock` | Stock disponible |
| `rating` | Note sur 5 |
| `review_count` | Nombre d'avis |
| `is_featured` | Produit en vedette |
| `is_new` | Nouveau produit |
| `is_active` | Actif/Inactif |
| `warranty_months` | Garantie en mois |

Les prix s'affichent automatiquement en format French : `1199000` → `1 199 000 FCFA`.

## 🧪 Vérifications

- **Tests** : `npm test` → **22/22 réussis** (tests d'API sur base SQLite emboîtée)
- **Site** : `http://127.0.0.1:3000` → page d'accueil OK
- **API santé** : `/api/health` → `{"status":"ok","database":"sqlite","products":22}`
- **Explorateur** : `http://127.0.0.1:8085` → interface disponible (mode lecture seule, données emboîtées)

## 📦 Commandes résumé

```powershell
# Démarrage de base
npm start                     # Lance le site sur port 3000

# Options facultatives (SQLite emboîté, non requis)
npm run db:sql "SELECT ..."   # Requêtes SQL locales
npm run db:browse             # Explorateur sur port 8085

# Arrêt
# Aucun service externe n'est requis — le site s'arrête tout seul
```

## 🆘 Besoin d'aide ?

- **Pour personnaliser les 22 produits** : modifiez le tableau dans `server/db.js` (section `seedDatabase` ou `SCHEMA`)
- **Pour ajouter de nouvelles pages** : ajoutez des fichiers dans `public/`
- **Pour modifier l'API** : éditez `server/index.js`
- **Problème** : Vérifiez que `npm start` fonctionne, aucun setup de base n'est requis

---

**Statut actuel** : Site web fonctionnel sans base de données externe. Les 22 produits sont intégrés dans le code. Aucun installation PostgreSQL ou SQLite n'est nécessaire. Le projet est allégé et prêt à l'emploi.

---

**Anciennement** : Ce projet utilisait PostgreSQL + SQLite. Désormais, il fonctionne en mode **déconnecté** avec des données intégrées. Tout le nécessaire (scripts, configs de base) a été supprimé pour garder le projet léger et autonome.