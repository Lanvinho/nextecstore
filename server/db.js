/* ==========================================================================
   NextecStore — accès à la base de données
   --------------------------------------------------------------------------
   Deux moteurs, une seule API (asynchrone, identique aux deux) :

     const { db } = await openDatabase();
     const row = await db.get('SELECT * FROM products WHERE slug = ?', slug);
     const rows = await db.all('SELECT …', …params);
     const { changes, lastInsertRowid } = await db.run('INSERT …', …params);
     await db.exec('BEGIN');  await db.tx(async () => { … });

   • PostgreSQL : dès que DATABASE_URL est défini, ou si `data/postgres.json`
     existe. Pilote `pg` (npm), SQLitus traduit à la volée (server/pg-sql.js).
   • SQLite : par défaut, avec `node:sqlite`, sans aucune installation.
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { translate, buildSchema } from './pg-sql.js';
import { SCHEMA } from './schema.js';
import { seedDatabase } from './seed.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PG_CONFIG_FILE = path.join(ROOT, 'data', 'postgres.json');

/* -------------------------------------------------------------------------- */
/*                                  SQLite                                   */
/* -------------------------------------------------------------------------- */

const normalize = (params) => (params.length === 1 && Array.isArray(params[0]) ? params[0] : params);

class SqliteDatabase {
  constructor(database) {
    this.database = database;
    this.name = 'sqlite';
    this.state = 'ready';
  }

  async init() {
    // Schéma SQLite : exécuté tel quel par node:sqlite.
    this.database.exec(SCHEMA);
    if (await this.seeded()) return false;
    await seedDatabase(this);
    return true;
  }

  async seeded() {
    const row = await this.get('SELECT COUNT(*) AS n FROM products', [], { missing: true });
    return Boolean(row && Number(row.n) > 0);
  }

  async get(sql, ...params) {
    const opts = params.at(-1);
    const options = opts && typeof opts === 'object' && !Array.isArray(opts) ? params.pop() : {};
    try {
      return this.database.prepare(sql).get(...normalize(params));
    } catch (error) {
      if (options.missing && /no such table/i.test(error.message)) return undefined;
      throw error;
    }
  }

  async all(sql, ...params) {
    return this.database.prepare(sql).all(...normalize(params));
  }

  async run(sql, ...params) {
    const values = normalize(params);
    const info = this.database.prepare(sql).run(...values);
    return { changes: Number(info.changes || 0), lastInsertRowid: Number(info.lastInsertRowid || 0) || null };
  }

  async exec(sql) {
    this.database.exec(sql);
  }

  async tx(fn) {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const result = await fn();
      this.database.exec('COMMIT');
      return result;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }

  close() {
    this.database.close();
  }
}

/* -------------------------------------------------------------------------- */
/*                                PostgreSQL                                  */
/* -------------------------------------------------------------------------- */

class PostgresDatabase {
  constructor(client, connectionString) {
    this.client = client;
    this.connectionString = connectionString;
    this.name = 'postgresql';
    // Une seule requête à la fois sur la connexion : les appels simultanés
    // (Promise.all) passent par une file d’attente.
    this.queue = Promise.resolve();
  }

  /** Exécute une requête en respectant l’ordre des appels. */
  query(text, params = []) {
    const run = this.queue.then(() => this.client.query(text, params));
    this.queue = run.catch(() => {});
    return run;
  }

  async init() {
    // Schéma traduit pour PostgreSQL (identités, types, ignore COLLATE…).
    this.created = !(await this.seeded());
    if (this.created) await this.exec(buildSchema(SCHEMA));
    if (await this.seeded()) return false;
    await seedDatabase(this);
    return true;
  }

  async seeded() {
    const row = await this.get(`SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'products'`);
    if (!Number(row.n)) return false;
    const products = await this.get('SELECT COUNT(*) AS n FROM products');
    return Number(products.n) > 0;
  }

  async get(sql, ...params) {
    const result = await this.query(translate(sql).text, normalize(params));
    return result.rows[0];
  }

  async all(sql, ...params) {
    const result = await this.query(translate(sql).text, normalize(params));
    return result.rows;
  }

  async run(sql, ...params) {
    const result = await this.query(translate(sql).text, normalize(params));
    return {
      changes: Number(result.rowCount || 0),
      lastInsertRowid: result.rows.length ? Number(result.rows.at(-1).id) : null
    };
  }

  /** Script complet (schéma, réglages) : pg n’accepte qu’une instruction par requête. */
  async exec(sql) {
    for (const statement of splitStatements(translate(sql).text)) await this.query(statement);
  }

  async tx(fn) {
    await this.query('BEGIN');
    try {
      const result = await fn();
      await this.query('COMMIT');
      return result;
    } catch (error) {
      await this.query('ROLLBACK');
      throw error;
    }
  }

  close() {
    return this.queue.then(() => this.client.end()).catch(() => {});
  }
}

/** Découpe un script SQL en instructions, sans couper sur les `;` des chaînes. */
function splitStatements(script) {
  const out = [];
  let current = '';
  for (let i = 0; i < script.length; i++) {
    const ch = script[i];
    if (ch === '\'') {
      let j = i + 1;
      while (j < script.length) {
        if (script[j] === '\'' && script[j + 1] !== '\'') break;
        if (script[j] === '\'') j += 1;
        j += 1;
      }
      current += script.slice(i, j + 1);
      i = j;
      continue;
    }
    if (ch === ';') {
      out.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  out.push(current);
  return out.map((s) => s.trim()).filter((s) => s && !/^--/.test(s));
}

/* -------------------------------------------------------------------------- */
/*                                 Ouverture                                  */
/* -------------------------------------------------------------------------- */

/** Lit la configuration PostgreSQL (variable d’environnement prioritaire). */
export function resolvePostgresTarget() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.DATABASE_FILE === 'off') return null;
  if (fs.existsSync(PG_CONFIG_FILE)) {
    try {
      const config = JSON.parse(fs.readFileSync(PG_CONFIG_FILE, 'utf8').replace(/^\uFEFF/, ''));
      if (config.url) return config.url;
    } catch { /* fichier illisible : on reste sur SQLite */ }
  }
  return null;
}

async function openPostgres(target) {
  const module = await import('pg');
  const pg = module.default || module;
  const connect = async (connectionString) => {
    const client = new pg.Client({ connectionString, application_name: 'NextecStore' });
    await client.connect();
    // Équivalent SQLite : `col = NULL` reste une comparaison (au lieu de renvoyer NULL).
    await client.query('SET transform_null_equals = on');
    return client;
  };
  let client;
  try {
    client = await connect(target);
  } catch (error) {
    // Base absente : on la crée à partir de la même adresse (base « postgres »).
    if (error.code !== '3D000') throw error;
    const url = new URL(target);
    const missing = decodeURIComponent(url.pathname.slice(1));
    url.pathname = '/postgres';
    const admin = await connect(url.toString());
    await admin.query(`CREATE DATABASE "${missing.replace(/"/g, '""')}"`);
    // Réglage persistant pour toutes les connexions à cette base.
    await admin.query(`ALTER DATABASE "${missing.replace(/"/g, '""')}" SET transform_null_equals = on`);
    await admin.end();
    client = await connect(target);
  }
  return new PostgresDatabase(client, target);
}

/**
 * Ouvre la base et la crée au besoin.
 * @param {{ dbFile?: string, target?: string }} options
 */
export async function openDatabase({ dbFile, target } = {}) {
  const pgTarget = target === null ? null : target || resolvePostgresTarget();
  let fallbackReason = null;
  if (pgTarget) {
    try {
      const db = await openPostgres(pgTarget);
      const created = await db.init();
      return { db, seeded: created, engine: 'postgres', target: pgTarget };
    } catch (error) {
      if (!dbFile && !process.env.FALLBACK_SQLITE) {
        throw new Error(`PostgreSQL est configuré mais injoignable : ${error.message}\nLancez « node scripts/pg.mjs start » ou retirez DATABASE_URL pour revenir à SQLite.`);
      }
      fallbackReason = `PostgreSQL injoignable (${error.message}) — bascule sur SQLite.`;
      console.warn(`⚠ ${fallbackReason}`);
    }
  }

  const { DatabaseSync } = await import('node:sqlite');
  const file = dbFile || path.join(ROOT, 'data', 'nextecstore.db');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const native = new DatabaseSync(file);
  native.exec('PRAGMA journal_mode = WAL;');
  native.exec('PRAGMA foreign_keys = ON;');
  native.exec('PRAGMA busy_timeout = 5000;');
  const db = new SqliteDatabase(native);
  db.file = file;
  const created = await db.init();
  return { db, seeded: created, engine: 'sqlite', target: file, fallbackReason };
}
