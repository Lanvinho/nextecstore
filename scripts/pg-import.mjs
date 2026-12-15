#!/usr/bin/env node
/* ==========================================================================
   NextecStore — transfert des données SQLite vers PostgreSQL
   --------------------------------------------------------------------------
   node scripts/pg-import.mjs           copie la base SQLite locale
   node scripts/pg-import.mjs --fresh   vide PostgreSQL puis recopie

   Les identifiants sont conservés : paniers, commandes et avis restent liés
   aux mêmes produits. Le schéma doit déjà exister (créé par le transfert).
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA } from '../server/schema.js';
import { buildSchema } from '../server/pg-sql.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'data', 'nextecstore.db');
const CONFIG = path.join(ROOT, 'data', 'postgres.json');
const TABLES = [
  'categories', 'brands', 'products', 'reviews', 'parts', 'coupons', 'users',
  'carts', 'cart_items', 'orders', 'order_items', 'order_events', 'newsletter'
];

const config = JSON.parse(fs.readFileSync(CONFIG, 'utf8').replace(/^\uFEFF/, ''));
const target = process.env.DATABASE_URL || config.url;
if (!target) {
  console.error('\n✖ Aucune adresse PostgreSQL (data/postgres.json ou DATABASE_URL).\n');
  process.exit(1);
}
if (!fs.existsSync(SOURCE)) {
  console.error(`\n✖ Base SQLite introuvable : ${SOURCE}\n`);
  process.exit(1);
}

const pg = (await import('pg')).default;
const client = new pg.Client({ connectionString: target });
await client.connect();
const source = new DatabaseSync(SOURCE);

const fresh = process.argv.includes('--fresh');
if (fresh) {
  await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  console.log('• schéma PostgreSQL recréé');
}

// Création des tables si nécessaire (traduit depuis server/schema.js).
await client.query(buildSchema(SCHEMA).replace(/;$/, ''));

let total = 0;
for (const table of TABLES) {
  const rows = source.prepare(`SELECT * FROM ${table}`).all();
  if (!rows.length) { console.log(`  ${table.padEnd(14)} 0`); continue; }
  // Insertion par lots, une requête par lot.
  const columns = Object.keys(rows[0]);
  const chunk = 100;
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    const values = [];
    const tuples = slice.map((row) => `(${columns.map((c) => { values.push(row[c] ?? null); return `$${values.length}`; }).join(', ')})`);
    await client.query(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${tuples.join(', ')}`, values);
  }
  total += rows.length;
  console.log(`  ${table.padEnd(14)} ${rows.length}`);
}

// Les identifiants sont copiés tels quels : on recale les séquences d’identité
// pour que les prochains INSERT ne réutilisent pas un identifiant existant.
const identity = await client.query(`
  SELECT table_name, column_name FROM information_schema.columns
  WHERE table_schema = 'public' AND is_identity = 'YES'
`);
for (const { table_name, column_name } of identity.rows) {
  await client.query(`
    SELECT setval(pg_get_serial_sequence('${table_name}', '${column_name}'),
      COALESCE((SELECT MAX(${column_name}) FROM ${table_name}), 0) + 1, false)
  `);
}

const count = await client.query('SELECT COUNT(*)::int AS n FROM products');
console.log(`\n✔ ${total} enregistrements copiés — PostgreSQL contient ${count.rows[0].n} produits.`);
console.log(`  ${identity.rows.length} séquences d’identité recalées.\n`);
source.close();
await client.end();
