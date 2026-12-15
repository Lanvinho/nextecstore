/**
 * Test fonctionnel de bout en bout via Chrome DevTools Protocol.
 * Parcours : connexion client → ajout au panier → code promo → commande →
 * confirmation → suivi → déconnexion → connexion admin → back-office.
 *
 * Usage : node scripts/e2e.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.argv[2] || 'http://127.0.0.1:3000';
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = path.join(os.tmpdir(), 'nvt-e2e');
fs.mkdirSync(OUT, { recursive: true });

const port = 9400 + Math.floor(Math.random() * 300);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'nvt-e2e-profile-'));
const child = spawn(EDGE, [
  '--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
let failures = 0;
const check = (label, ok, detail = '') => {
  results.push(`${ok ? '✓' : '✗'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

async function getTarget() {
  for (let i = 0; i < 90; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* attente */ }
    await sleep(200);
  }
  throw new Error('CDP indisponible');
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

let id = 0;
const pending = new Map();
const consoleErrors = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(`exception: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`);
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
  }
});

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const msgId = ++id;
  pending.set(msgId, (msg) => (msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)));
  ws.send(JSON.stringify({ id: msgId, method, params }));
});

const evaluate = async (expression) => {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
  return res.result.value;
};

async function goto(url, wait = 1800) {
  await send('Page.navigate', { url: BASE + url });
  await sleep(wait);
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
}

/** Attend qu’une expression JS soit vraie (polling), sans dépendre d’un délai fixe. */
async function waitFor(expression, timeout = 8000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      if (await evaluate(expression)) return true;
    } catch { /* page en cours de navigation */ }
    await sleep(150);
  }
  return false;
}

// Remplit un champ et déclenche les évènements attendus par les gestionnaires.
const fill = (selector, value) => evaluate(`(() => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return false;
  el.focus();
  el.value = ${JSON.stringify(value)};
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.blur(); el.focus(); el.blur();
  return true;
})()`);

const click = (selector) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);

const drillSelect = (selector, value) => evaluate(`(() => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return false;
  el.value = ${JSON.stringify(value)};
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
})()`);

try {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

  /* 1. Accueil */
  await goto('/', 2500);
  const homeCards = await evaluate("document.querySelectorAll('#featuredGrid .product-card').length");
  check('Accueil : produits phares chargés', homeCards > 0, `${homeCards} cartes`);
  check('Accueil : gouffre d’en-tête complet', await evaluate("!!document.querySelector('.site-header .main-nav')"));
  await shot('01-home');

  /* 2. Ajout au panier depuis le catalogue */
  await goto('/catalogue', 1200);
  await waitFor("document.querySelectorAll('#productGrid .product-card').length > 0", 10000);
  const catalogCount = await evaluate("document.querySelectorAll('#productGrid .product-card').length");
  check('Catalogue : grille chargée', catalogCount === 12, `${catalogCount} produits sur la première page`);
  await shot('02-catalogue');

  const addedName = await evaluate("document.querySelector('#productGrid .product-card h3')?.textContent?.trim()");
  await click('#productGrid [data-add-to-cart]');
  await sleep(1500);
  const badge = await evaluate("document.querySelector('[data-cart-count]')?.textContent");
  check('Catalogue : ajout au panier', Number(badge) >= 1, `${badge} article(s) — ${addedName}`);

  /* 3. Recherche + tri */
  await fill('#searchInput', 'xps');
  await waitFor("document.querySelectorAll('#productGrid .product-card').length > 0 && document.querySelectorAll('#productGrid .product-card').length < 12", 6000);
  const searchCount = await evaluate("document.querySelectorAll('#productGrid .product-card').length");
  const searchNames = await evaluate("[...document.querySelectorAll('#productGrid .product-card h3')].map((e) => e.textContent.trim())");
  check('Catalogue : recherche « xps »', searchCount >= 1 && searchNames.every((n) => /xps/i.test(n)), searchNames.join(' | '));

  /* 4. Fiche produit */
  await goto('/produit/dell-xps-13-9340?qty=1', 1200);
  await waitFor("!!document.querySelector('#qtyPlus')", 10000);
  const title = await evaluate("document.querySelector('.purchase-card h1')?.textContent?.trim()");
  check('Fiche produit : titre affiché', title === 'Dell XPS 13 (9340)', title);
  await click('#qtyPlus');
  await click('#qtyPlus');
  const lineTotal = await evaluate("document.getElementById('lineTotal')?.textContent");
  // 3 × 1 049 000 FCFA : le formatage utilise des espaces insécables.
  check('Fiche produit : quantité et total recalculés', (lineTotal || '').replace(/\s/g, '') === '31470FCFA', `3 × 1 049 000 FCFA → ${lineTotal}`);
  await click('#addBtn');
  await sleep(1300);
  await click('[data-tab="reviews"]');
  const reviewsTab = await evaluate("document.querySelector('[data-panel=\"reviews\"]')?.hidden === false");
  check('Fiche produit : onglet avis', reviewsTab);
  await shot('03-produit');

  /* 5. Panier + code promo */
  await goto('/panier', 1200);
  await waitFor("document.querySelectorAll('.cart-item').length > 0", 10000);
  const cartItems = await evaluate("document.querySelectorAll('.cart-item').length");
  check('Panier : articles présents', cartItems >= 2, `${cartItems} lignes`);
  await fill('#couponForm input[name="code"]', 'BIENVENUE10');
  await click('#couponForm button');
  await sleep(1600);
  const discount = await evaluate("document.querySelector('.summary-row.discount')?.textContent || ''");
  check('Panier : code promo BIENVENUE10 appliqué', /-/.test(discount), discount.trim());
  await shot('04-panier');

  /* 6. Commande */
  await goto('/commande', 2000);
  await fill('#firstName', 'Camille');
  await fill('#lastName', 'Testeur');
  await fill('#email', 'camille.testeur@example.com');
  await fill('#phone', '+225 07 12 34 56 78');
  await fill('#address', 'Riviera 3, rue des Jardins');
  await fill('#postalCode', '00225');
  await fill('#city', 'Abidjan');
  await fill('#cardNumber', '4242424242424242');
  await fill('#cardExp', '1229');
  await fill('#cardCvc', '123');
  await evaluate("document.getElementById('terms').click()");
  await shot('05-commande');
  await click('#submitBtn');
  await sleep(3000);
  const confirmUrl = await evaluate('location.pathname');
  check('Commande : redirection vers la confirmation', confirmUrl.startsWith('/confirmation/'), confirmUrl);
  const orderNumber = confirmUrl.split('/').pop();
  const orderTotal = await evaluate("document.querySelector('.summary-row.total')?.textContent || ''");
  check('Confirmation : numéro de commande affiché', /^NXS-\d{4}-\d{4}$/.test(orderNumber), orderNumber);
  await shot('06-confirmation');

  /* 7. Suivi */
  await goto(`/confirmation/${orderNumber}`, 1500);
  const confirmedEmail = 'camille.testeur@example.com';
  await goto(`/suivi?number=${orderNumber}${confirmedEmail ? `&email=${encodeURIComponent(confirmedEmail)}` : ''}`, 3500);
  check('Suivi : commande retrouvée via numéro + e-mail', await evaluate("!!document.querySelector('.timeline')"), `e-mail ${confirmedEmail || '(vide)'}`);
  const timeline = await evaluate("document.querySelectorAll('.timeline-step').length");
  check('Suivi : frise chronologique rendue', timeline === 4, `${timeline} étapes`);

  /* 8. Connexion client */
  await goto('/connexion', 1500);
  await fill('#email', 'demo@nextecstore.com');
  await fill('#password', 'Demo1234!');
  await click('#loginBtn');
  await sleep(2500);
  const accountUrl = await evaluate('location.pathname');
  check('Connexion client : accès au compte', accountUrl === '/compte', accountUrl);
  const orderCards = await evaluate("document.querySelectorAll('.order-card').length");
  check('Compte : historique des commandes', orderCards >= 2, `${orderCards} commandes`);

  /* 9. Administration */
  await goto('/connexion?next=/admin', 1500);
  await fill('#email', 'admin@nextecstore.com');
  await fill('#password', 'Admin1234!');
  await click('#loginBtn');
  await sleep(2800);
  check('Admin : tableau de bord', await evaluate("location.pathname === '/admin' && !!document.querySelector('.kpi-grid')"));
  const kpis = await evaluate("[...document.querySelectorAll('.kpi strong')].map((e) => e.textContent)");
  check('Admin : KPI calculés', kpis.length === 4, kpis.join(' | '));
  await shot('07-admin-dashboard');

  await click('[data-section="orders"]');
  await sleep(1800);
  const orderRows = await evaluate("document.querySelectorAll('.data-table tbody tr').length");
  check('Admin : liste des commandes', orderRows >= 3, `${orderRows} lignes`);
  await shot('08-admin-orders');

  await click('[data-section="products"]');
  await sleep(1800);
  const productRows = await evaluate("document.querySelectorAll('.data-table tbody tr').length");
  check('Admin : gestion du catalogue', productRows === 22, `${productRows} produits`);

  /* 10. Mobile */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await goto('/', 2200);
  check('Mobile : menu burger disponible', await evaluate("!!document.querySelector('[data-menu-toggle]')"));
  await click('[data-menu-toggle]');
  check('Mobile : menu ouvert', await evaluate("document.querySelector('#mobileMenu')?.classList.contains('open')"));
  await click('[data-menu-toggle]');
  const mobileOverflow = await evaluate("document.documentElement.scrollWidth - window.innerWidth");
  check('Mobile : aucun débordement horizontal', mobileOverflow <= 1, `${mobileOverflow} px de dépassement`);
  const cardWidths = await evaluate("[...document.querySelectorAll('#featuredGrid .product-card')].map((c) => Math.round(c.getBoundingClientRect().width))");
  check('Mobile : cartes produits dimensionnées', cardWidths.length > 0 && cardWidths.every((w) => w > 140 && w <= 390), `${cardWidths.join(' / ')} px`);
  await shot('09-mobile-home');

  check('Aucune erreur JavaScript', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' ; '));
} catch (err) {
  check(`Erreur fatale : ${err.message}`, false);
} finally {
  console.log(results.join('\n'));
  console.log(`\n${failures ? `${failures} échec(s)` : 'Tous les tests passent'} — captures dans ${OUT}`);
  ws.close();
  child.kill();
  await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  process.exit(failures ? 1 : 0);
}
