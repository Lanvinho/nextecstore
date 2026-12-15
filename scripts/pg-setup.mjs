#!/usr/bin/env node
/* ==========================================================================
   NextecStore — installation d’un PostgreSQL local (sans droits administrateur)
   --------------------------------------------------------------------------
   node scripts/pg-setup.mjs

   • Télécharge les binaires officiels PostgreSQL pour Windows (~320 Mo)
   • Les décompresse dans data/pg (aucune installation système, pas d’admin)
   • Crée un cluster privé dans data/pgdb (port 5433, mot de passe « postgres »)
   • Écrit data/postgres.json : le site utilise alors PostgreSQL par défaut

   Le script est sans effet si tout est déjà en place.
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = process.env.PG_VERSION || '17.5-1';
const URL_ZIP = `https://get.enterprisedb.com/postgresql/postgresql-${VERSION}-windows-x64-binaries.zip`;
const PG_DIR = path.join(ROOT, 'data', 'pg');
const BIN = path.join(PG_DIR, 'pgsql', 'bin');
const DATA = path.join(ROOT, 'data', 'pgdb');
const CONFIG = path.join(ROOT, 'data', 'postgres.json');
const PORT = Number(process.env.PG_PORT || 5433);
const PASSWORD = process.env.PG_PASSWORD || 'postgres';

const log = (msg) => console.log(`• ${msg}`);
const fail = (msg) => { console.error(`\n✖ ${msg}\n`); process.exit(1); };
const exe = (name) => path.join(BIN, process.platform === 'win32' ? `${name}.exe` : name);

function writeConfig() {
  const url = `postgresql://postgres:${PASSWORD}@127.0.0.1:${PORT}/nextecstore`;
  fs.writeFileSync(CONFIG, `${JSON.stringify({ url }, null, 2)}\n`);
  log(`configuration écrite : data/postgres.json`);
}

if (fs.existsSync(exe('postgres')) && fs.existsSync(path.join(DATA, 'PG_VERSION'))) {
  log('PostgreSQL est déjà installé (data/pg + data/pgdb)');
  writeConfig();
  console.log('\n✔ Rien à faire. Démarrage : node scripts/pg.mjs start\n');
  process.exit(0);
}

if (process.platform !== 'win32') {
  fail('Ce script installe les binaires Windows. Sous macOS/Linux, utilisez « brew install postgresql@17 » ou « apt install postgresql » puis DATABASE_URL.');
}

/* ------------------------------- 1. Binaires ------------------------------- */

if (!fs.existsSync(exe('postgres'))) {
  const zip = path.join(ROOT, 'data', `postgresql-${VERSION}.zip`);  log(`téléchargement de PostgreSQL ${VERSION} (~320 Mo)…`);
  const response = await fetch(URL_ZIP);
  if (!response.ok) fail(`Téléchargement impossible (HTTP ${response.status}) : ${URL_ZIP}`);
  const total = Number(response.headers.get('content-length') || 0);
  let received = 0;
  const file = fs.createWriteStream(zip);
  for await (const chunk of response.body) {
    received += chunk.length;
    file.write(chunk);
    if (total) process.stdout.write(`\r  ${Math.round((received / total) * 100)} %   `);
  }
  await new Promise((resolve, reject) => file.end((err) => (err ? reject(err) : resolve())));
  process.stdout.write('\r            \r');
  log('décompression…');
  fs.mkdirSync(PG_DIR, { recursive: true });
  // bsdtar de Windows : celui fourni par Git (souvent en tête du PATH)
  // interprète les chemins absolus comme des hôtes distants.
  const TAR = process.env.TAR_PATH || path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  const tar = spawnSync(TAR, ['-xf', path.basename(zip)], { cwd: PG_DIR, stdio: 'inherit' });
  if (tar.status !== 0) fail('Décompression impossible (tar de Windows indisponible ?).');
  fs.rmSync(zip, { force: true });
  log(`binaires installés dans ${path.relative(ROOT, BIN)}`);
}

/* -------------------------------- 2. Cluster ------------------------------- */

if (!fs.existsSync(path.join(DATA, 'PG_VERSION'))) {
  const passwordFile = path.join(ROOT, 'data', '.pg-password');
  fs.writeFileSync(passwordFile, PASSWORD);
  log('initialisation du cluster (data/pgdb)…');
  const init = spawnSync(exe('initdb'), [
    '-D', DATA, '-U', 'postgres', `--pwfile=${passwordFile}`, '-E', 'UTF8', '--locale=C', '--auth=scram-sha-256'
  ], { stdio: 'inherit' });
  fs.rmSync(passwordFile, { force: true });
  if (init.status !== 0) fail('initdb a échoué.');
  fs.appendFileSync(path.join(DATA, 'postgresql.conf'), `\n# NextecStore\nport = ${PORT}\nlisten_addresses = 'localhost'\nlc_messages = 'C'\n`);
  log('cluster prêt');
}

writeConfig();
console.log(`\n✔ PostgreSQL installé. Démarrage : node scripts/pg.mjs start\n   Puis : npm start (le site utilise PostgreSQL)\n`);
