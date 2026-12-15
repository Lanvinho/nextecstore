#!/usr/bin/env node
/* ==========================================================================
   NextecStore — DBeaver (gestionnaire de base de données de bureau)
   --------------------------------------------------------------------------
   node scripts/db-studio.mjs            lance DBeaver
   node scripts/db-studio.mjs --install  télécharge DBeaver portable (~122 Mo)

   DBeaver est un logiciel libre de gestion de base de données : il permet de
   voir ET de modifier les données (tableau éditable, requêtes SQL libres,
   import/export CSV). La version « portable » est décompressée dans
   data/dbeaver/ : aucune installation, aucun droit administrateur.
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'data', 'dbeaver');
const EXE = path.join(DIR, 'dbeaver', 'dbeaver.exe');
const ZIP = path.join(ROOT, 'data', 'dbeaver.zip');
const SOURCE = 'https://dbeaver.io/files/dbeaver-ce-latest-windows-x86_64.zip';
const TAR = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');

const log = (msg) => console.log(`• ${msg}`);
const fail = (msg) => { console.error(`\n✖ ${msg}\n`); process.exit(1); };

/* ------------------------- Paramètres de connexion ------------------------ */

function readConfig() {
  const file = path.join(ROOT, 'data', 'postgres.json');
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

const config = readConfig();
const target = config?.url ? new URL(process.env.DATABASE_URL || config.url) : null;
const host = target?.hostname || '127.0.0.1';
const port = target?.port || '5433';
const user = decodeURIComponent(target?.username || 'postgres');
const password = decodeURIComponent(target?.password || 'postgres');
const database = decodeURIComponent(target?.pathname.slice(1) || 'nextecstore');

/* ------------------------------ Installation ----------------------------- */

if (process.argv.includes('--install') || !fs.existsSync(EXE)) {
  if (fs.existsSync(EXE)) {
    log('DBeaver est déjà installé (data/dbeaver).');
  } else {
    log('téléchargement de DBeaver portable (~122 Mo)…');
    const curl = spawnSync('curl.exe', ['-L', '--fail', '--silent', '--show-error', '-o', ZIP, SOURCE], { stdio: 'inherit' });
    if (curl.status !== 0 || !fs.existsSync(ZIP)) fail(`Téléchargement impossible :\n  ${SOURCE}`);
    log('décompression…');
    fs.mkdirSync(DIR, { recursive: true });
    const tar = spawnSync(TAR, ['-xf', ZIP, '-C', DIR], { stdio: 'inherit' });
    fs.rmSync(ZIP, { force: true });
    if (tar.status !== 0 || !fs.existsSync(EXE)) fail('Décompression impossible (tar de Windows indisponible ?).');
    log('DBeaver installé dans data/dbeaver (ignoré par git).');
  }
}

if (process.argv.includes('--install')) process.exit(0);

/* --------------------------------- Lancement ----------------------------- */

// PostgreSQL doit répondre, sinon DBeaver affichera une erreur de connexion.
const pgIsReady = path.join(ROOT, 'data', 'pg', 'pgsql', 'bin', 'pg_isready.exe');
if (fs.existsSync(pgIsReady) && !process.env.DATABASE_URL) {
  const ready = spawnSync(pgIsReady, ['-h', host, '-p', String(port)], { encoding: 'utf8', timeout: 15000 });
  if (ready.status !== 0 && ready.status !== null) {
    fail(`PostgreSQL ne répond pas sur ${host}:${port}. Lancez d’abord « npm run db:start ».`);
  }
}

// Fichier de connexion lisible par DBeaver : il évite de ressaisir les
// identifiants à chaque ouverture.
const CONNEXION = path.join(DIR, 'nextecstore-connexion.txt');
fs.writeFileSync(CONNEXION, [
  'NextecStore — connexion PostgreSQL',
  '',
  `Hôte        ${host}`,
  `Port        ${port}`,
  `Base        ${database}`,
  `Utilisateur ${user}`,
  `Mot de passe ${password}`,
  '',
  'Dans DBeaver : « Nouvelle connexion » → PostgreSQL, puis ces valeurs.',
  'Vous pouvez cocher « Enregistrer le mot de passe » pour ne plus le saisir.',
  ''
].join('\n'));

console.log('');
console.log('  ███  DBeaver — gestion de la base NextecStore');
console.log(`  Serveur      PostgreSQL ${host}:${port}`);
console.log(`  Base         ${database}`);
console.log(`  Utilisateur  ${user}`);
console.log(`  Mot de passe ${password}`);
console.log('');
console.log('  1. DBeaver s’ouvre.');
console.log('  2. Base de données → Nouvelle connexion → PostgreSQL.');
console.log(`  3. Renseignez les valeurs ci-dessus (aussi dans data/dbeaver/nextecstore-connexion.txt).`);
console.log('  4. Clic droit sur une table → « Afficher les données » pour modifier.');
console.log('');

const child = spawn(EXE, [], { cwd: path.dirname(EXE), detached: true, stdio: 'ignore' });
child.unref();

// Ouvre le fichier d’identifiants si le bloc-notes est disponible.
setTimeout(() => {
  spawn('notepad.exe', [CONNEXION], { detached: true, stdio: 'ignore' }).unref();
}, 600);
