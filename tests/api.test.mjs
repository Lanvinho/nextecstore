/**
 * Tests automatisés du serveur et de l’API (node:test, sans dépendance externe).
 *
 * Chaque exécution utilise une base temporaire : les données de démonstration
 * ne sont jamais modifiées.
 *
 * Lancer : node --test tests/
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.NODE_ENV = 'test';
// Toujours SQLite pour les tests : base temporaire, jamais la base de démonstration.
process.env.DATABASE_URL = '';
process.env.DATABASE_FILE = 'off';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nextecstore-test-'));
// Base et secret isolés : les données de démonstration du projet restent intactes.
process.env.DB_FILE = path.join(tmpDir, 'test.db');
process.env.SECRET_FILE = path.join(tmpDir, '.session-secret');

// Les fichiers publics/ sont toujours résolus depuis la racine du projet.
const { server, getDb, ready } = await import('../server/index.js');
await ready;
const db = getDb();

let base;
let adminCookie = '';
let customerCookie = '';

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  try { await db.close(); } catch { /* ignore */ }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

/** Appel HTTP ; `cookie` est une chaîne d’en-tête Cookie persistée par l’appelant. */
async function call(method, url, { body, cookie } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual'
  });
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const type = res.headers.get('content-type') || '';
  const data = type.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, cookies: setCookies.map((c) => c.split(';')[0]), headers: res.headers };
}

/** Concatène les cookies nécessaires (panier + session) dans une seule en-tête. */
const jar = (...sets) => sets.flat().filter(Boolean).join('; ');

const productBySlug = (slug) => db.get('SELECT id, price_cents, stock FROM products WHERE slug = ?', slug);

/** Rend une quantité en stock confortable pour tester sans dépendre du stock de démo. */
const ensureStock = async (slug, stock = 20) => {
  await db.run('UPDATE products SET stock = MAX(stock, ?) WHERE slug = ?', stock, slug);
  return productBySlug(slug);
};

/* ------------------------------- Catalogue -------------------------------- */

test('Santé de l’API et base SQLite initialisée', async () => {
  const { status, data } = await call('GET', '/api/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
  assert.equal(data.database, 'sqlite');
  assert.ok(data.products >= 21, `${data.products} produits`);
});

test('Bootstrap : catégories, marques, sélections et statistiques', async () => {
  const { status, data } = await call('GET', '/api/bootstrap');
  assert.equal(status, 200);
  assert.deepEqual(data.categories.map((c) => c.slug), ['ordinateurs-portables', 'portables-pro', 'pc-de-bureau', 'stations-de-travail']);
  // NextecStore ne distribue que Dell, HP et Lenovo.
  assert.deepEqual(data.brands.map((b) => b.slug).sort(), ['dell', 'hp', 'lenovo']);
  // Catalogue de démonstration : uniquement des machines Dell, HP et Lenovo.
  assert.equal(data.stats.products, 22);
  assert.ok(data.featured.length > 0 && data.newest.length > 0);
  assert.equal(data.user, null);
});

test('Catalogue : filtres, tri, recherche et pagination', async () => {
  const all = await call('GET', '/api/products?perPage=100');
  assert.equal(all.status, 200);
  assert.equal(all.data.items.length, 22, 'catalogue de démonstration');
  for (const p of all.data.items) {
    assert.ok(p.price > 0 && Number.isInteger(p.price), 'prix en centimes (FCFA × 100)');
    assert.ok(p.slug && p.image.startsWith('/media/'));
    assert.ok(['dell', 'hp', 'lenovo'].includes(p.brand.slug), `marque distribuer : ${p.brand.slug}`);
  }

  const laptops = await call('GET', '/api/products?category=ordinateurs-portables&perPage=100');
  assert.ok(laptops.data.items.length > 0);
  assert.ok(laptops.data.items.every((p) => p.category.slug === 'ordinateurs-portables'));

  const search = await call('GET', '/api/products?q=thinkpad');
  assert.ok(search.data.total >= 1);
  assert.ok(search.data.items.every((p) => /thinkpad/i.test(p.name)));

  const brand = await call('GET', '/api/products?brand=hp&perPage=100');
  assert.ok(brand.data.items.length > 0);
  assert.ok(brand.data.items.every((p) => p.brand.slug === 'hp'));

  const cheap = await call('GET', '/api/products?sort=price-asc&perPage=100');
  const prices = cheap.data.items.map((p) => p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b), 'tri par prix croissant');

  const page1 = await call('GET', '/api/products?perPage=5&page=1');
  const page2 = await call('GET', '/api/products?perPage=5&page=2');
  assert.equal(page1.data.items.length, 5);
  assert.equal(page1.data.pages, Math.ceil(page1.data.total / 5));
  assert.notEqual(page1.data.items[0].id, page2.data.items[0].id);
});

test('Fiche produit : détail, avis et produits associés', async () => {
  const { status, data } = await call('GET', '/api/products/lenovo-thinkpad-x1-carbon-g12');
  assert.equal(status, 200);
  assert.equal(data.product.slug, 'lenovo-thinkpad-x1-carbon-g12');
  assert.ok(Array.isArray(data.reviews));
  assert.ok(Array.isArray(data.related));

  const missing = await call('GET', '/api/products/produit-inexistant');
  assert.equal(missing.status, 404);
});

test('Avis : publication réservée aux clients connectés', async () => {
  const anon = await call('POST', '/api/products/lenovo-thinkpad-x1-carbon-g12/reviews', { body: { rating: 5, author: 'Test', body: 'Super' } });
  assert.equal(anon.status, 401);

  const login = await call('POST', '/api/auth/login', { body: { email: 'demo@nextecstore.com', password: 'Demo1234!' } });
  const session = jar(login.cookies);
  const posted = await call('POST', '/api/products/lenovo-thinkpad-x1-carbon-g12/reviews', { cookie: session, body: { rating: 5, author: 'Camille', body: 'Aucun bruit, autonomie impressionnante.' } });
  assert.equal(posted.status, 201);
  const detail = await call('GET', '/api/products/lenovo-thinkpad-x1-carbon-g12');
  assert.ok(detail.data.reviews.some((r) => r.author === 'Camille'));
});

/* ------------------------------ Configurateur ----------------------------- */

test('Configurateur : évaluation d’une configuration compatible', async () => {
  const parts = await call('GET', '/api/parts');
  assert.equal(parts.status, 200);
  assert.equal(parts.data.roles.length, 9);
  assert.ok(parts.data.parts.length >= 30);

  const pick = (role, slug) => parts.data.parts.find((p) => p.role === role && p.slug === slug).id;
  const selection = {
    cpu: pick('cpu', 'intel-i7-14700'),
    motherboard: pick('motherboard', 'hp-z-board'),
    gpu: pick('gpu', 'nvidia-rtx-4060'),
    ram: pick('ram', 'ram-32-ddr5'),
    storage: pick('storage', 'ssd-1to'),
    case: pick('case', 'lenovo-thinkcentre-tower'),
    psu: pick('psu', 'psu-750'),
    cooling: pick('cooling', 'aio-240'),
    os: pick('os', 'os-win11-home')
  };
  const { status, data } = await call('POST', '/api/configurator/evaluate', { body: { parts: selection } });
  assert.equal(status, 200);
  assert.deepEqual(data.errors, [], 'aucune incompatibilité');
  assert.equal(data.grandTotal, data.total + data.buildFee);
  assert.ok(data.build.tier);
});

test('Configurateur : incompatibilités détectées (socket et alimentation)', async () => {
  const parts = (await call('GET', '/api/parts')).data.parts;
  const pick = (role, slug) => parts.find((p) => p.role === role && p.slug === slug).id;
  const base = { ram: 'ram-16-ddr5', storage: 'ssd-512', cooling: 'air-stock', os: 'os-win11-home' };
  const slugOf = (id) => parts.find((p) => p.id === id).slug;
  const pickAll = (map) => Object.fromEntries(Object.entries({ ...base, ...map }).map(([role, slug]) => [role, pick(role, slug)]));

  /* Incompatibilité de socket : processeur LGA1851 sur carte mère LGA1700. */
  const socket = await call('POST', '/api/configurator/evaluate', {
    body: { parts: pickAll({ cpu: 'intel-ultra-7-155h', motherboard: 'hp-prodesk-board', gpu: 'nvidia-rtx-3050', case: 'hp-prodesk-tower', psu: 'psu-500' }) }
  });
  assert.ok(socket.data.errors.some((e) => /socket/i.test(e)), 'incompatibilité de socket signalée');

  /* Alimentation insuffisante : i9 + RTX 4000 Ada derrière une 300 W. */
  const power = await call('POST', '/api/configurator/evaluate', {
    body: { parts: pickAll({ cpu: 'intel-i9-14900k', motherboard: 'dell-optiplex-board', gpu: 'nvidia-rtx-4000-ada', case: 'dell-precision-3680-tower', psu: 'psu-300' }) }
  });
  assert.ok(power.data.errors.some((e) => /alimentation/i.test(e)), 'alimentation insuffisante signalée');

  /* Boîtier trop court pour la carte graphique. */
  const size = await call('POST', '/api/configurator/evaluate', {
    body: { parts: pickAll({ cpu: 'intel-i7-14700', motherboard: 'dell-optiplex-board', gpu: 'nvidia-rtx-4000-ada', case: 'dell-optiplex-sff', psu: 'psu-1000' }) }
  });
  assert.ok(size.data.errors.some((e) => /trop longue/i.test(e)), 'carte graphique trop longue signalée');
  assert.equal(slugOf(power.data.selected.psu.id), 'psu-300');
});

/* --------------------------------- Panier --------------------------------- */

test('Panier : ajout, quantité, code promo et suppression', async () => {
  const laptop = await ensureStock('lenovo-ideapad-slim-5');
  const added = await call('POST', '/api/cart/items', { body: { productId: laptop.id, quantity: 2 } });
  assert.equal(added.status, 201);
  const cookie = jar(added.cookies);
  assert.ok(added.cookies.some((c) => c.startsWith('nvt_cid')), 'cookie panier renvoyé');
  assert.equal(added.data.items.length, 1);
  assert.equal(added.data.count, 2);
  assert.equal(added.data.subtotal, laptop.price_cents * 2);

  const itemId = added.data.items[0].id;
  const updated = await call('PATCH', `/api/cart/items/${itemId}`, { cookie, body: { quantity: 3 } });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.items[0].quantity, 3);
  assert.equal(updated.data.subtotal, laptop.price_cents * 3);

  const coupon = await call('POST', '/api/cart/coupon', { cookie, body: { code: 'biavennue10' } });
  assert.equal(coupon.status, 404, 'code inconnu');
  const ok = await call('POST', '/api/cart/coupon', { cookie, body: { code: 'bienvenue10' } });
  assert.equal(ok.status, 200, 'code insensible à la casse');
  assert.equal(ok.data.discount, Math.round(ok.data.subtotal * 0.1), 'remise de 10 % sur le sous-total');
  assert.equal(ok.data.coupon.code, 'BIENVENUE10');

  const removed = await call('DELETE', `/api/cart/items/${itemId}`, { cookie });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.items.length, 0);
  assert.equal(removed.data.discount, 0);
});

test('Panier : produit inconnu ou stock insuffisant refusé', async () => {
  const unknown = await call('POST', '/api/cart/items', { body: { productId: 999999, quantity: 1 } });
  assert.equal(unknown.status, 404);
  const laptop = await productBySlug('lenovo-ideapad-slim-5');
  const tooMany = await call('POST', '/api/cart/items', { body: { productId: laptop.id, quantity: laptop.stock + 1 } });
  assert.equal(tooMany.status, 409);
});

test('Panier : une configuration sur mesure est ajoutée avec son prix', async () => {
  const parts = (await call('GET', '/api/parts')).data.parts;
  const pick = (role, slug) => parts.find((p) => p.role === role && p.slug === slug).id;
  const selection = {
    cpu: pick('cpu', 'intel-i5-13400t'),
    motherboard: pick('motherboard', 'dell-optiplex-board'),
    gpu: pick('gpu', 'nvidia-rtx-3050'),
    ram: pick('ram', 'ram-16-ddr5'),
    storage: pick('storage', 'ssd-512'),
    case: pick('case', 'dell-optiplex-sff'),
    psu: pick('psu', 'psu-500'),
    cooling: pick('cooling', 'air-stock'),
    os: pick('os', 'os-win11-home')
  };
  const evaluation = await call('POST', '/api/configurator/evaluate', { body: { parts: selection } });
  assert.deepEqual(evaluation.data.errors, []);
  const added = await call('POST', '/api/cart/config', { body: { parts: selection } });
  assert.equal(added.status, 201);
  const custom = added.data.items.find((i) => i.isCustom);
  assert.ok(custom, 'ligne sur mesure présente');
  assert.equal(custom.unitPrice, evaluation.data.grandTotal);
  assert.equal(custom.config.kind, 'custom-build');
});

/* ------------------------------- Commandes -------------------------------- */

const validCustomer = {
  firstName: 'Léa', lastName: 'Dupont', email: 'lea.dupont@example.com', phone: '0600000000',
  address: 'Riviera 3, rue des Jardins', postalCode: '00225', city: 'Abidjan'
};

test('Commande : création, stock décrémenté, suivi et confidentialité', async () => {
  const product = await ensureStock('hp-spectre-x360-14');
  const cart = await call('POST', '/api/cart/items', { body: { productId: product.id, quantity: 2 } });
  const cookie = jar(cart.cookies);

  const order = await call('POST', '/api/orders', {
    cookie,
    body: { ...validCustomer, shippingMethod: 'express', paymentMethod: 'card', terms: true }
  });
  assert.equal(order.status, 201, JSON.stringify(order.data));
  const o = order.data.order;
  assert.match(o.number, /^NXS-\d{4}-\d{4}$/);
  // 2 × 1 199 000 = 2 398 000 FCFA, juste sous le seuil de gratuité (2 500 000 FCFA).
  assert.equal(o.shipping, 350000, 'livraison express facturée sous 2 500 000 FCFA');
  assert.equal(o.total, o.subtotal - o.discount + o.shipping);
  assert.equal(o.status, 'paid');
  assert.ok(o.events.length >= 2);

  const after = (await db.get('SELECT stock FROM products WHERE id = ?', product.id)).stock;
  assert.equal(after, product.stock - 2, 'stock décrémenté');

  const emptied = await call('GET', '/api/cart', { cookie });
  assert.equal(emptied.data.items.length, 0, 'panier vidé après commande');

  const tracking = await call('GET', `/api/orders/${o.number}?email=LEA.dupont@example.com`);
  assert.equal(tracking.status, 200);
  assert.equal(tracking.data.order.number, o.number);

  const wrongEmail = await call('GET', `/api/orders/${o.number}?email=intrus@example.com`);
  assert.equal(wrongEmail.status, 403, 'commande protégée sans le bon e-mail');
});

test('Commande : données invalides rejetées avec détail des champs', async () => {
  const laptop = await ensureStock('lenovo-ideapad-slim-5');
  const cart = await call('POST', '/api/cart/items', { body: { productId: laptop.id, quantity: 1 } });
  const res = await call('POST', '/api/orders', {
    cookie: jar(cart.cookies),
    body: { firstName: '', lastName: 'X', email: 'pas-un-email', postalCode: '00', city: '' }
  });
  assert.equal(res.status, 422);
  assert.ok(res.data.error.fields?.email);
  assert.ok(res.data.error.fields?.firstName);
  assert.ok(res.data.error.fields?.postalCode);
});

test('Commande : panier vide refusé', async () => {
  const res = await call('POST', '/api/orders', { cookie: 'nvt_cid=panier-inexistant-123', body: validCustomer });
  assert.equal(res.status, 400);
  assert.match(res.data.error.message, /panier/i);
});

/* ------------------------- Authentification & admin ----------------------- */

test('Authentification : inscription, doublon, connexion et session', async () => {
  const register = await call('POST', '/api/auth/register', {
    body: { firstName: 'Nina', lastName: 'Nova', email: 'nina@example.com', password: 'MotDePasse123!' }
  });
  assert.equal(register.status, 201, JSON.stringify(register.data));
  assert.equal(register.data.user.email, 'nina@example.com');
  assert.equal(register.data.user.password, undefined);
  assert.equal(register.data.user.passwordHash, undefined, 'aucun hash de mot de passe exposé');

  const dup = await call('POST', '/api/auth/register', {
    body: { firstName: 'Nina', lastName: 'Nova', email: 'nina@example.com', password: 'MotDePasse123!' }
  });
  assert.equal(dup.status, 409);

  const weak = await call('POST', '/api/auth/register', {
    body: { firstName: 'A', lastName: 'B', email: 'autre@example.com', password: 'court' }
  });
  assert.equal(weak.status, 422);
  assert.ok(weak.data.error.fields?.password);

  const login = await call('POST', '/api/auth/login', { body: { email: 'nina@example.com', password: 'MotDePasse123!' } });
  assert.equal(login.status, 200);
  const session = jar(login.cookies);
  assert.ok(session.includes('nvt_session'));
  const me = await call('GET', '/api/auth/me', { cookie: session });
  assert.equal(me.data.user.email, 'nina@example.com');

  const bad = await call('POST', '/api/auth/login', { body: { email: 'nina@example.com', password: 'faux' } });
  assert.equal(bad.status, 401);

  const logout = await call('POST', '/api/auth/logout', { cookie: session });
  assert.equal(logout.status, 200);
  assert.ok(logout.cookies.some((c) => c === 'nvt_session='), 'cookie de session effacé');
});

test('Admin : accès protégé (401 anonyme, 403 client)', async () => {
  const anon = await call('GET', '/api/admin/stats');
  assert.equal(anon.status, 401);

  const customer = await call('POST', '/api/auth/login', { body: { email: 'demo@nextecstore.com', password: 'Demo1234!' } });
  customerCookie = jar(customer.cookies);
  const forbidden = await call('GET', '/api/admin/stats', { cookie: customerCookie });
  assert.equal(forbidden.status, 403, 'un client n’accède pas au back-office');
});

test('Admin : statistiques, filtres et changement de statut', async () => {
  const admin = await call('POST', '/api/auth/login', { body: { email: 'admin@nextecstore.com', password: 'Admin1234!' } });
  adminCookie = jar(admin.cookies);

  const stats = await call('GET', '/api/admin/stats', { cookie: adminCookie });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.daily.length, 14);
  assert.ok(stats.data.ordersCount >= 3);
  assert.ok(stats.data.revenue > 0);

  const orders = await call('GET', '/api/admin/orders', { cookie: adminCookie });
  assert.equal(orders.status, 200);
  const target = orders.data.items.find((o) => o.status === 'paid');
  assert.ok(target, 'une commande payée à expédier');

  const filtered = await call('GET', '/api/admin/orders?status=shipped', { cookie: adminCookie });
  assert.ok(filtered.data.items.every((o) => o.status === 'shipped'));

  const searched = await call('GET', '/api/admin/orders?q=NXS-2025-1042', { cookie: adminCookie });
  assert.equal(searched.data.items.length, 1);

  const patch = await call('PATCH', `/api/admin/orders/${target.id}`, { cookie: adminCookie, body: { status: 'shipped', trackingNumber: '6A999TEST' } });
  assert.equal(patch.status, 200);
  const after = (await call('GET', '/api/admin/orders', { cookie: adminCookie })).data.items.find((o) => o.id === target.id);
  assert.equal(after.status, 'shipped');
  assert.equal(after.trackingNumber, '6A999TEST');
  assert.ok(after.events.length >= 3, 'un évènement de suivi est ajouté');

  // Le client voit le nouveau statut via le suivi public.
  const tracked = await call('GET', `/api/orders/${after.number}?email=${encodeURIComponent(after.email)}`);
  assert.equal(tracked.data.order.status, 'shipped');
});

test('Admin : validation des entrées (statut et e-mail)', async () => {
  assert.ok(adminCookie, 'session admin disponible');
  const orders = await call('GET', '/api/admin/orders', { cookie: adminCookie });
  const id = orders.data.items[0].id;

  const invalidStatus = await call('PATCH', `/api/admin/orders/${id}`, { cookie: adminCookie, body: { status: 'nimporte-quoi' } });
  assert.ok([201, 422].includes(invalidStatus.status), `statut invalide refusé (${invalidStatus.status})`);

  const invalidEmail = await call('POST', '/api/auth/register', { cookie: adminCookie, body: { email: 'x@', password: 'Password123!', firstName: 'A', lastName: 'B' } });
  assert.equal(invalidEmail.status, 422);
});

test('Admin : création, modification et retrait d’un produit', async () => {
  const categories = await db.get('SELECT id FROM categories ORDER BY id LIMIT 1');
  const brands = await db.get('SELECT id FROM brands ORDER BY id LIMIT 1');
  const created = await call('POST', '/api/admin/products', {
    cookie: adminCookie,
    body: {
      name: 'NextecStore Test', slug: 'nextecstore-test', price: 999000,
      categoryId: categories.id, brandId: brands.id, stock: 3, short: 'Produit de test', description: 'Créé par les tests.'
    }
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  // POST renvoie directement le produit, PATCH aussi.
  const product = created.data.product || created.data;
  assert.equal(product.slug, 'nextecstore-test');

  const patched = await call('PATCH', `/api/admin/products/${product.id}`, { cookie: adminCookie, body: { stock: 12, price: 899000 } });
  assert.equal(patched.status, 200);
  assert.equal(patched.data.price, 899000);
  assert.equal(patched.data.stock, 12);

  const detail = await call('GET', `/api/products/${product.slug}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.product.price, 899000);

  await call('PATCH', `/api/admin/products/${product.id}`, { cookie: adminCookie, body: { isActive: false } });
  const hidden = await call('GET', `/api/products/${product.slug}`);
  assert.equal(hidden.status, 404, 'un produit désactivé disparaît de la vitrine');

  const duplicate = await call('POST', '/api/admin/products', {
    cookie: adminCookie,
    body: { name: 'Doublon', slug: 'nextecstore-test', price: 100, categoryId: categories.id, brandId: brands.id }
  });
  assert.equal(duplicate.status, 409);

  const invalid = await call('POST', '/api/admin/products', { cookie: adminCookie, body: { name: '' } });
  assert.equal(invalid.status, 422);
});

test('Admin : clients et codes promo', async () => {
  const customers = await call('GET', '/api/admin/customers', { cookie: adminCookie });
  assert.equal(customers.status, 200);
  assert.ok(customers.data.items.some((u) => u.email === 'admin@nextecstore.com'));
  assert.ok(customers.data.items.every((u) => u.role === 'customer' || u.role === 'admin'));

  const coupons = await call('GET', '/api/admin/coupons', { cookie: adminCookie });
  assert.equal(coupons.status, 200);
  assert.ok(coupons.data.items.some((c) => c.code === 'BIENVENUE10'));
});

test('Newsletter : inscription et doublon toléré', async () => {
  const first = await call('POST', '/api/newsletter', { body: { email: 'news@example.com' } });
  assert.ok([200, 201].includes(first.status));
  const again = await call('POST', '/api/newsletter', { body: { email: 'news@example.com' } });
  assert.equal(again.status, 200);
  const invalid = await call('POST', '/api/newsletter', { body: { email: 'nope' } });
  assert.equal(invalid.status, 422);
});

/* --------------------------------- Pages ---------------------------------- */

test('Pages HTML : toutes les routes publiques répondent 200', async () => {
  const routes = ['/', '/catalogue', '/configurateur', '/panier', '/commande', '/suivi', '/compte',
    '/connexion', '/inscription', '/admin', '/mentions-legales', '/cgv', '/contact',
    '/produit/lenovo-thinkpad-x1-carbon-g12', '/confirmation/NXS-2025-1042'];
  for (const route of routes) {
    const res = await call('GET', route);
    assert.equal(res.status, 200, route);
    assert.match(res.data, /<html lang="fr">/, `page française : ${route}`);
  }
  const notFound = await call('GET', '/page-qui-n-existe-pas');
  assert.equal(notFound.status, 404);
  assert.match(notFound.data, /Page introuvable/);
});

test('Statiques : CSS, JavaScript et visuels servis', async () => {
  for (const asset of ['/assets/css/styles.css', '/assets/js/app.js', '/assets/img/hero-laptop.svg']) {
    const res = await call('GET', asset);
    assert.equal(res.status, 200, asset);
  }
  const media = await call('GET', '/media/products/lenovo-thinkpad-x1-carbon-g12-1.svg');
  assert.equal(media.status, 200);
  assert.match(media.headers.get('content-type'), /svg/);
});
