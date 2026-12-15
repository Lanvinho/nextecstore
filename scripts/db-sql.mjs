#!/usr/bin/env node
/* ==========================================================================
   NextecStore — requêtes SQL sur la base du site
   --------------------------------------------------------------------------
   npm run db:sql "SELECT * FROM products LIMIT 5"
   npm run db:sql "UPDATE products SET stock = 10 WHERE id = 1"

   Envoie une requête puis affiche le résultat en tableau. Sans argument,
   affiche la liste des tables et leur nombre de lignes.

   Par sécurité, les requêtes destructrices globales sont refusées :
   DROP DATABASE, DROP SCHEMA, TRUNCATE (utilisez « node scripts/pg.mjs reset »).
   ========================================================================== */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const query = process.argv.slice(2).join(' ').trim();

const { openDatabase } = await import(new URL('../server/db.js', import.meta.url).href);

const isRead = /^\s*(select|show|with|explain)\b/i.test(query);
const { db, engine, target } = await openDatabase({
  dbFile: path.join(ROOT, 'data', 'nextecstore.db'),
  // Une requête d’écriture ne doit jamais ouvrir SQLite en douce.
  readOnly: isRead ? undefined : false
});

const DANGEROUS = /^\s*(drop\s+(database|schema)|truncate)\b/i;
if (DANGEROUS.test(query)) {
  console.error('\n✖ Requête refusée : elle supprimerait toutes les données.');
  console.error('  Pour repartir de zéro : node scripts/pg.mjs reset\n');
  process.exit(1);
}

const label = engine === 'postgres' ? `PostgreSQL ${target}` : `SQLite ${target}`;

/** Affichage en tableau aligné (aucune dépendance). */
function printTable(rows) {
  if (!rows.length) {
    console.log('(aucune ligne)');
    return;
  }
  const columns = Object.keys(rows[0]);
  const cell = (value) => {
    if (value === null || value === undefined) return '—';
    const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return text.length > 42 ? `${text.slice(0, 41)}…` : text;
  };
  const widths = columns.map((c) => Math.max(c.length, ...rows.map((r) => cell(r[c]).length)));
  const line = (parts) => parts.map((p, i) => p.padEnd(widths[i])).join(' │ ');
  console.log(line(columns));
  console.log(widths.map((w) => '─'.repeat(w)).join('─┼─'));
  for (const row of rows) console.log(line(columns.map((c) => cell(row[c]))));
  console.log(`\n${rows.length} ligne${rows.length > 1 ? 's' : ''}`);
}

try {
  if (!query) {
    const tables = await db.all(
      `SELECT table_name AS name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`
    ).catch(() => db.all("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"));
    const rows = [];
    for (const { name } of tables) {
      const total = Number((await db.get(`SELECT COUNT(*) AS total FROM ${name}`))?.total ?? 0);
      rows.push({ table: name, lignes: total });
    }
    console.log(`\nBase : ${label}\n`);
    printTable(rows);
    console.log('\nExemple : npm run db:sql "SELECT name, price_cents FROM products LIMIT 5"\n');
    process.exit(0);
  }

  console.log(`\nBase : ${label}\n`);

  if (isRead) {
    printTable(await db.all(query));
  } else {
    const result = await db.run(query);
    console.log(`✔ Requête exécutée — ${result.changes} ligne${result.changes > 1 ? 's' : ''} modifiée${result.changes > 1 ? 's' : ''}.`);
  }
} catch (error) {
  console.error(`\n✖ ${error.message}\n`);
  process.exitCode = 1;
} finally {
  await db.close?.();
}
