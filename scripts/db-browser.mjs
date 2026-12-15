#!/usr/bin/env node
/* ==========================================================================
   NextecStore — explorateur de base de données (navigateur web)
   --------------------------------------------------------------------------
   npm run db:browser

   Ouvre http://127.0.0.1:8085 : une interface locale, en lecture seule, pour
   consulter les tables PostgreSQL du site (produits, commandes, clients…)
   sans aucune installation : données rendues par le serveur Node, qui parle
   directement à PostgreSQL.

   Options d’environnement :
     DB_BROWSER_PORT   port d’écoute (défaut 8085)
     DATABASE_URL      connexion PostgreSQL (défaut data/postgres.json)
   ========================================================================== */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.DB_BROWSER_PORT || 8085);
const HOST = '127.0.0.1';
const PAGE_SIZE = 24;

// La couche base de l’application (déjà utilisée par le site) est réutilisée :
// aucune duplication de requête SQL.
const { openDatabase } = await import(new URL('../server/db.js', import.meta.url).href);
const { db } = await openDatabase({ dbFile: path.join(ROOT, 'data', 'nextecstore.db') });

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const money = (cents) => `${(Number(cents || 0) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} FCFA`;

const TABLES = await (async () => (await db.all(
  `SELECT table_name AS name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name`
)).map((row) => row.name))();

const countRows = async (table) => Number((await db.get(`SELECT COUNT(*) AS total FROM ${table}`))?.total ?? 0);

const readTable = async (table, limit = 200) => {
  try {
    return await db.all(`SELECT * FROM ${table} ORDER BY 1 LIMIT ${limit}`);
  } catch {
    return await db.all(`SELECT * FROM ${table} LIMIT ${limit}`);
  }
};

const format = (column, value) => {
  if (value === null || value === undefined) return '<span class="null">—</span>';
  if (/price|amount|total|cost|subtotal|unit_price|shipping|discount|balance/i.test(column)) {
    const n = Number(value);
    return /cents$/i.test(column) || !Number.isNaN(n) ? `${money(value)}` : escapeHtml(value);
  }
  if (/created_at|updated_at|date|placed_at/i.test(column)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? escapeHtml(value) : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  }
  if (/image|svg|json|description|html/i.test(column)) {
    const text = String(value);
    return `<span class="long" title="${escapeHtml(text.slice(0, 200))}">${escapeHtml(text.slice(0, 48))}${text.length > 48 ? '…' : ''}</span>`;
  }
  return escapeHtml(value);
};

/* --------------------------- Fragments HTML ------------------------------- */

const style = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; background: #f4f6fb; color: #16233b; }
  header { background: #0b1424; color: #e8eefc; padding: 1rem 1.5rem; display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
  header h1 { font-size: 1.1rem; margin: 0; font-weight: 600; letter-spacing: .01em; }
  header span { color: #8fa4c8; font-size: .875rem; }
  nav { display: flex; gap: .35rem; flex-wrap: wrap; padding: 1rem 1.5rem 0; }
  nav a { text-decoration: none; color: #16233b; background: #fff; border: 1px solid #d6dfef; border-radius: 999px;
          padding: .35rem .85rem; font-size: .86rem; }
  nav a.active { background: #2563eb; border-color: #2563eb; color: #fff; }
  main { padding: 1rem 1.5rem 3rem; }
  h2 { font-size: 1.05rem; margin: 0 0 .75rem; }
  .meta { color: #5b6b88; font-size: .875rem; margin-bottom: 1rem; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: .9rem; }
  .card { background: #fff; border: 1px solid #dde5f3; border-radius: 12px; padding: .9rem 1rem; }
  .card strong { display: block; font-size: .95rem; }
  .card small { color: #5b6b88; }
  .card .price { color: #1d4ed8; font-weight: 600; margin-top: .35rem; }
  .table-wrap { overflow: auto; background: #fff; border: 1px solid #dde5f3; border-radius: 12px; }
  table { border-collapse: collapse; width: 100%; font-size: .86rem; }
  th, td { padding: .5rem .75rem; border-bottom: 1px solid #eef2f9; text-align: left; white-space: nowrap; }
  th { background: #f8fafd; color: #45546f; font-weight: 600; position: sticky; top: 0; }
  tbody tr:hover { background: #f5f8ff; }
  .null { color: #a3adc0; }
  .long { color: #45546f; }
  .empty { background: #fff; border: 1px dashed #c9d4e8; border-radius: 12px; padding: 1.25rem; color: #5b6b88; }
  code { background: #eef2fb; padding: .1rem .35rem; border-radius: 6px; }
`;

const layout = (title, body, active = '') => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} — NextecStore</title>
<style>${style}</style>
</head>
<body>
<header>
  <h1>NextecStore · base de données</h1>
  <span>PostgreSQL · lecture seule</span>
</header>
<nav>
  <a href="/" class="${active === '' ? 'active' : ''}">Vue d’ensemble</a>
  <a href="/table/products" class="${active === 'products' ? 'active' : ''}">Produits</a>
  <a href="/table/orders" class="${active === 'orders' ? 'active' : ''}">Commandes</a>
  <a href="/table/users" class="${active === 'users' ? 'active' : ''}">Clients</a>
  <a href="/table/coupons" class="${active === 'coupons' ? 'active' : ''}">Codes promo</a>
  <a href="/sql">Toutes les tables</a>
</nav>
<main>${body}</main>
</body>
</html>`;

/* ------------------------------- Pages ------------------------------------ */

async function overview() {
  // Les libellés de marque et de catégorie viennent de leurs tables dédiées.
  const products = await db.all(`
    SELECT p.name, p.price_cents, p.stock, b.name AS brand, c.name AS category
      FROM products p
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY p.price_cents DESC
     LIMIT ${PAGE_SIZE}`);
  const cards = products.map((p) => `<article class="card">
      <strong>${escapeHtml(p.name)}</strong>
      <small>${escapeHtml(p.brand || '—')}${p.category ? ` · ${escapeHtml(p.category)}` : ''} · stock ${escapeHtml(p.stock)}</small>
      <div class="price">${money(p.price_cents)}</div>
    </article>`).join('');

  const counters = [];
  for (const table of TABLES) counters.push({ table, total: await countRows(table) });

  const summary = counters.map(({ table, total }) =>
    `<article class="card"><strong>${escapeHtml(table)}</strong><small>${total} enregistrement${total > 1 ? 's' : ''}</small></article>`).join('');

  return layout('Vue d’ensemble', `
    <h2>Contenu de la base</h2>
    <p class="meta">${TABLES.length} tables · ${counters.reduce((n, c) => n + c.total, 0)} enregistrements au total</p>
    <div class="grid">${summary}</div>
    <h2 style="margin-top:2rem">Produits (les plus chers)</h2>
    <p class="meta">Prix affichés en FCFA · <a href="/table/products">voir la table complète</a></p>
    <div class="grid">${cards || '<p class="empty">Aucun produit.</p>'}</div>
  `);
}

async function tablePage(table) {
  if (!TABLES.includes(table)) return null;
  const rows = await readTable(table);
  const total = await countRows(table);
  const columns = rows.length ? Object.keys(rows[0]) : [];
  const head = columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('');
  const body = rows.map((row) => `<tr>${columns.map((c) => `<td>${format(c, row[c])}</td>`).join('')}</tr>`).join('');

  return layout(`Table ${table}`, `
    <h2>Table <code>${escapeHtml(table)}</code></h2>
    <p class="meta">${total} ligne${total > 1 ? 's' : ''}${rows.length < total ? ` · ${rows.length} affichée${rows.length > 1 ? 's' : ''}` : ''}</p>
    ${rows.length
      ? `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`
      : '<p class="empty">Cette table est vide.</p>'}
  `, table);
}

async function sqlPage() {
  const sections = [];
  for (const table of TABLES) {
    const total = await countRows(table);
    sections.push(`<tr><td><a href="/table/${escapeHtml(table)}"><code>${escapeHtml(table)}</code></a></td><td>${total}</td></tr>`);
  }
  return layout('Toutes les tables', `
    <h2>Toutes les tables</h2>
    <p class="meta">Cliquez sur un nom pour parcourir les données.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Table</th><th>Lignes</th></tr></thead>
      <tbody>${sections.join('')}</tbody>
    </table></div>
  `, 'all');
}

/* ------------------------------ Serveur ----------------------------------- */

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  try {
    let html = null;
    if (url.pathname === '/' || url.pathname === '/index.html') html = await overview();
    else if (url.pathname === '/sql') html = await sqlPage();
    else if (url.pathname.startsWith('/table/')) html = await tablePage(url.pathname.split('/')[2]);

    if (!html) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(layout('Introuvable', '<p class="empty">Page inconnue. <a href="/">Retour</a></p>'));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(layout('Erreur', `<p class="empty">Erreur : ${escapeHtml(error.message)}</p>`));
  }
});

server.listen(PORT, HOST, () => {
  const address = `http://${HOST}:${PORT}/`;
  console.log('');
  console.log('  ███  Explorateur de base NextecStore');
  console.log(`  Adresse   ${address}`);
  console.log(`  Moteur    ${db.constructor.name.replace('Database', '')} · ${TABLES.length} tables`);
  console.log('');
  console.log('  Lecture seule. Ctrl+C pour arrêter.');
  console.log('');
  if (process.env.DB_BROWSER_OPEN !== '0') {
    if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', address], { stdio: 'ignore', detached: true }).unref();
    else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [address], { stdio: 'ignore', detached: true }).unref();
  }
});

const stop = async () => { await db.close?.(); server.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
