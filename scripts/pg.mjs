#!/usr/bin/env node
/* ==========================================================================
   NextecStore — gestion du PostgreSQL local (sans droits administrateur)
   --------------------------------------------------------------------------
   node scripts/pg.mjs start     démarre le serveur
   node scripts/pg.mjs stop      arrête le serveur
   node scripts/pg.mjs status    état + nombre de produits
   node scripts/pg.mjs console   ouvre psql sur la base nextecstore
   node scripts/pg.mjs reset     vide la base (schéma + données) et la recrée
   node scripts/pg.mjs url       affiche la chaîne de connexion
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PG_HOME = path.join(ROOT, 'data', 'pg', 'pgsql');
const BIN = path.join(PG_HOME, 'bin');
const DATA = path.join(ROOT, 'data', 'pgdb');
const LOG = path.join(ROOT, 'data', 'postgres.log');
const CONFIG = path.join(ROOT, 'data', 'postgres.json');

const exe = (name) => path.join(BIN, process.platform === 'win32' ? `${name}.exe` : name);
const exists = (file) => fs.existsSync(file);

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

/* --------------------------- Configuration -------------------------------- */

function readConfig() {
  if (exists(CONFIG)) {
    try { return JSON.parse(fs.readFileSync(CONFIG, 'utf8').replace(/^\uFEFF/, '')); } catch { /* ignore */ }
  }
  return { url: `postgresql://postgres:postgres@127.0.0.1:5433/nextecstore` };
}

/** Écrit data/postgres.json au premier démarrage (le site bascule alors sur PostgreSQL). */
function ensureConfig() {
  if (!exists(CONFIG)) {
    fs.mkdirSync(path.dirname(CONFIG), { recursive: true });
    fs.writeFileSync(CONFIG, `${JSON.stringify(readConfig(), null, 2)}\n`);
  }
  return readConfig();
}

function parseUrl(url) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 5432),
    user: decodeURIComponent(parsed.username || 'postgres'),
    password: decodeURIComponent(parsed.password || ''),
    database: decodeURIComponent(parsed.pathname.slice(1) || 'postgres')
  };
}

const env = (cfg) => ({ ...process.env, PGPASSWORD: parseUrl(cfg.url).password });

/* ------------------------------ Commandes --------------------------------- */

function installed() {
  if (!exists(exe('postgres')) || !exists(DATA)) {
    fail('PostgreSQL n’est pas installé dans ce projet (data/pg/pgsql + data/pgdb attendus).\n  Lancez « node scripts/pg-setup.mjs » pour l’installation automatique.');
  }
}

function status() {
  const cfg = readConfig();  const { host, port, database } = parseUrl(cfg.url);
  const result = spawnSync(exe('pg_isready'), ['-h', host, '-p', String(port), '-d', database], { encoding: 'utf8' });
  const ready = result.status === 0;
  console.log(`\n  PostgreSQL ${ready ? '● en marche' : '○ arrêté'} — ${host}:${port} (base « ${database} »)`);
  if (ready && exists(exe('psql'))) {
    const count = spawnSync(exe('psql'), ['-h', host, '-p', String(port), '-U', parseUrl(cfg.url).user, '-d', database,
      '-t', '-A', '-c', 'SELECT COUNT(*) FROM products'], { encoding: 'utf8', env: env(cfg) });
    const value = (count.stdout || '').trim();
    if (count.status === 0) console.log(`  Produits en base : ${value}`);
    else console.log(`  (base « ${database} » pas encore créée)`);
  }
  console.log('');
  return ready;
}

function start() {
  installed();
  const cfg = ensureConfig();
  const { port } = parseUrl(cfg.url);
  if (status()) return;
  fs.mkdirSync(path.dirname(LOG), { recursive: true });
  const options = ['-D', DATA, '-p', String(port)];
  const out = fs.openSync(LOG, 'a');
  const child = spawn(exe('postgres'), options, {
    cwd: PG_HOME, detached: true, stdio: ['ignore', out, out], windowsHide: true
  });
  child.unref();
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const check = spawnSync(exe('pg_isready'), ['-h', '127.0.0.1', '-p', String(port)], { encoding: 'utf8' });
    if (check.status === 0) {
      console.log(`\n✔ PostgreSQL démarré sur 127.0.0.1:${port} (journal : data/postgres.log)\n`);
      return;
    }
    spawnSync(process.execPath, ['-e', 'setTimeout(()=>{},400)']);
  }
  fail(`Le serveur n’a pas répondu. Journal : ${LOG}`);
}

function stop() {
  installed();
  const cfg = readConfig();
  const { port } = parseUrl(cfg.url);
  const result = spawnSync(exe('pg_ctl'), ['-D', DATA, 'stop', '-m', 'fast'], { encoding: 'utf8', cwd: PG_HOME });
  if (result.status === 0) return console.log(`\n✔ PostgreSQL arrêté (port ${port})\n`);
  fail(`Arrêt impossible : ${(result.stderr || result.stdout || '').trim()}`);
}

function console_() {
  installed();
  const cfg = readConfig();
  const { host, port, user, database } = parseUrl(cfg.url);
  if (!exists(exe('psql'))) fail('psql introuvable.');
  const child = spawnSync(exe('psql'), ['-h', host, '-p', String(port), '-U', user, '-d', database], {
    stdio: 'inherit', env: env(cfg), cwd: ROOT
  });
  if (child.status !== 0) fail('Connexion psql impossible (le serveur est-il démarré ?).');
}

async function reset() {
  installed();
  const cfg = readConfig();
  const { host, port, user, database } = parseUrl(cfg.url);
  const psql = (args, sql) => spawnSync(exe('psql'), ['-h', host, '-p', String(port), '-U', user, '-d', ...args], {
    encoding: 'utf8', env: env(cfg), input: sql
  });
  const dropSchema = psql([database], 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  if (dropSchema.status !== 0) fail(`Réinitialisation impossible : ${(dropSchema.stderr || '').trim()}`);
  // Les données sont recréées par le serveur au prochain démarrage (server/db.js).
  console.log(`\n✔ Base « ${database} » vidée. Les données de démonstration seront recréées au prochain « npm start ».\n`);
}

const command = process.argv[2] || 'status';
const actions = { start, stop, status, console: console_, reset, url: () => console.log(readConfig().url) };
if (!actions[command]) fail(`Commande inconnue « ${command} ». Utilisez : ${Object.keys(actions).join(', ')}`);
else actions[command]();
