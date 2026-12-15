import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db.js';
import { hashPassword, verifyPassword, randomToken } from './auth.js';
import {
  SHIPPING, ORDER_STATUSES, STATUS_FLOW, shippingCost, computeDiscount, orderNumber, nowIso
} from './commerce.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
// DB_FILE / SECRET_FILE permettent d’isoler la base (tests, multi-instance).
const DB_FILE = process.env.DB_FILE ? path.resolve(process.env.DB_FILE) : path.join(DATA_DIR, 'nextecstore.db');
const SECRET_FILE = process.env.SECRET_FILE ? path.resolve(process.env.SECRET_FILE) : path.join(DATA_DIR, '.session-secret');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true });
if (!fs.existsSync(SECRET_FILE)) fs.writeFileSync(SECRET_FILE, randomToken(32));
const SESSION_SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim();

// Connexion ouverte au démarrage (SQLite ou PostgreSQL) — voir `main()` en bas de fichier.
let db = null;
let dbInfo = { engine: 'sqlite', seeded: false };

// Frais d’assemblage et de tests 24 h d’une configuration sur mesure (FCFA × 100).
const BUILD_FEE = 25000;

/* -------------------------------------------------------------------------- */
/*                                  Utilities                                 */
/* -------------------------------------------------------------------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie;
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function serializeCookie(name, value, { maxAge = 0, httpOnly = true, sameSite = 'Lax', path: cPath = '/' } = {}) {
  let c = `${name}=${encodeURIComponent(value)}; Path=${cPath}; SameSite=${sameSite}`;
  if (maxAge) c += `; Max-Age=${maxAge}`;
  if (httpOnly) c += '; HttpOnly';
  return c;
}

const sign = (value) => crypto.createHmac('sha256', SESSION_SECRET).update(value).digest('base64url');

function createSession(userId) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + 7 * 86400000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function readSession(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function json(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function fail(res, status, message, fields) {
  return json(res, status, { error: { message, ...(fields ? { fields } : {}) } });
}

function readBody(req, limit = 1024 * 512) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Contenu trop volumineux'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('JSON invalide'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

const emailRe = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

function toInt(value, fallback = 0) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

function publicUser(row) {
  if (!row) return null;
  return { id: row.id, email: row.email, firstName: row.first_name, lastName: row.last_name, phone: row.phone, role: row.role, createdAt: row.created_at };
}

function productRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    sku: row.sku,
    brand: { slug: row.brand_slug, name: row.brand_name },
    category: { slug: row.category_slug, name: row.category_name },
    price: row.price_cents,
    oldPrice: row.old_price_cents,
    short: row.short_description,
    description: row.description,
    image: row.image,
    gallery: safeJson(row.gallery, []),
    specs: safeJson(row.specs, {}),
    highlights: safeJson(row.highlights, []),
    stock: row.stock,
    rating: row.rating,
    reviewCount: row.review_count,
    isFeatured: Boolean(row.is_featured),
    isNew: Boolean(row.is_new),
    isActive: Boolean(row.is_active),
    warrantyMonths: row.warranty_months,
    createdAt: row.created_at
  };
}

function safeJson(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

/* -------------------------------------------------------------------------- */
/*                                    Auth                                    */
/* -------------------------------------------------------------------------- */

async function getUser(req) {
  const cookies = parseCookies(req);
  const session = readSession(cookies.nvt_session);
  if (!session) return null;
  const row = await db.get('SELECT * FROM users WHERE id = ?', session.sub);
  return row || null;
}

async function requireAuth(req, res) {
  const user = await getUser(req);
  if (!user) {
    fail(res, 401, 'Vous devez être connecté pour effectuer cette action.');
    return null;
  }
  return user;
}

async function requireAdmin(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'admin') {
    fail(res, 403, 'Accès réservé à l’administration.');
    return null;
  }
  return user;
}

/* -------------------------------------------------------------------------- */
/*                                    Cart                                    */
/* -------------------------------------------------------------------------- */

async function getOrCreateCart(req, res) {
  const cookies = parseCookies(req);
  let token = cookies.nvt_cid;
  let cart = token ? await db.get('SELECT * FROM carts WHERE token = ?', token) : null;
  if (!cart) {
    token = token || randomToken(18);
    const user = await getUser(req);
    const info = await db.run('INSERT INTO carts (token, user_id) VALUES (?, ?)', token, user ? user.id : null);
    cart = await db.get('SELECT * FROM carts WHERE id = ?', Number(info.lastInsertRowid));
  }
  if (res && !res.headersSent) {
    res.setHeader('Set-Cookie', serializeCookie('nvt_cid', token, { maxAge: 30 * 86400 }));
  }
  return cart;
}

async function cartPayload(cart) {
  const rows = await db.all(`
    SELECT ci.*, p.slug AS product_slug, p.stock AS product_stock, p.price_cents AS current_price
    FROM cart_items ci LEFT JOIN products p ON p.id = ci.product_id
    WHERE ci.cart_id = ? ORDER BY ci.id
  `, cart.id);
  const items = rows.map((row) => {
    const unit = row.product_id && row.current_price != null && row.config_hash === '' ? Math.min(row.current_price, row.unit_price_cents) : row.unit_price_cents;
    return {
      id: row.id,
      productId: row.product_id,
      slug: row.product_slug,
      name: row.name,
      sku: row.sku,
      image: row.image,
      unitPrice: unit,
      quantity: row.quantity,
      lineTotal: unit * row.quantity,
      config: row.config ? safeJson(row.config, null) : null,
      isCustom: Boolean(row.config_hash || row.config),
      stock: row.product_stock
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  let coupon = null;
  let discount = 0;
  if (cart.coupon_code) {
    coupon = await db.get('SELECT * FROM coupons WHERE code = ? AND active = 1', cart.coupon_code);
    if (coupon) discount = computeDiscount(coupon, subtotal);
  }
  const shipping = 0;
  return {
    id: cart.id,
    token: cart.token,
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal,
    discount,
    coupon: coupon ? { code: coupon.code, type: coupon.type, value: coupon.value, description: coupon.description } : null,
    shipping,
    total: Math.max(0, subtotal - discount + shipping),
    freeShippingThreshold: 50000
  };
}

async function addItem(cart, productId, quantity, config = null, configHash = '') {
  const product = await db.get('SELECT * FROM products WHERE id = ? AND is_active = 1', productId);
  if (!product) return { error: 'Produit introuvable.', status: 404 };
  const qty = Math.max(1, Math.min(99, toInt(quantity, 1)));
  const existing = await db.get('SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND config_hash = ?', cart.id, productId, configHash);
  const already = existing ? existing.quantity : 0;
  if (product.stock <= 0) return { error: 'Ce produit est en rupture de stock.' };
  if (already + qty > product.stock) return { error: `Stock insuffisant : ${product.stock} exemplaire(s) disponible(s).` };
  if (existing) {
    await db.run('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', qty, existing.id);
  } else {
    await db.run(`INSERT INTO cart_items (cart_id, product_id, name, sku, image, unit_price_cents, quantity, config, config_hash)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    cart.id, productId, product.name, product.sku, product.image, product.price_cents, qty, config || '', configHash);
  }
  await db.run('UPDATE carts SET updated_at = ? WHERE id = ?', nowIso(), cart.id);
  return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                                Products data                               */
/* -------------------------------------------------------------------------- */

const PRODUCT_SELECT = `
  SELECT p.*, b.slug AS brand_slug, b.name AS brand_name, c.slug AS category_slug, c.name AS category_name
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  JOIN categories c ON c.id = p.category_id
`;

async function listProducts(params) {
  const where = ['p.is_active = 1'];
  const args = [];
  if (params.category) {
    where.push('c.slug = ?');
    args.push(params.category);
  }
  if (params.brand) {
    const brandsList = String(params.brand).split(',').filter(Boolean);
    if (brandsList.length) {
      where.push(`b.slug IN (${brandsList.map(() => '?').join(',')})`);
      args.push(...brandsList);
    }
  }
  if (params.q) {
    const q = `%${String(params.q).trim().toLowerCase()}%`;
    where.push('(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(b.name) LIKE ? OR LOWER(p.sku) LIKE ?)');
    args.push(q, q, q, q);
  }
  if (params.min) {
    where.push('p.price_cents >= ?');
    args.push(toInt(params.min));
  }
  if (params.max) {
    where.push('p.price_cents <= ?');
    args.push(toInt(params.max));
  }
  if (params.featured === '1') where.push('p.is_featured = 1');
  if (params.new === '1') where.push('p.is_new = 1');
  if (params.stock === '1') where.push('p.stock > 0');

  const sorts = {
    featured: 'p.is_featured DESC, p.rating DESC, p.id ASC',
    'price-asc': 'p.price_cents ASC',
    'price-desc': 'p.price_cents DESC',
    rating: 'p.rating DESC, p.review_count DESC',
    newest: 'p.is_new DESC, p.id DESC',
    name: 'p.name ASC'
  };
  const orderBy = sorts[params.sort] || sorts.featured;
  const perPage = Math.min(48, Math.max(1, toInt(params.perPage, 12)));
  const page = Math.max(1, toInt(params.page, 1));
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const total = (await db.get(`SELECT COUNT(*) AS n FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id ${whereSql}`, ...args)).n;
  const rows = await db.all(`${PRODUCT_SELECT} ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`, ...args, perPage, (page - 1) * perPage);

  return {
    items: rows.map(productRow),
    total,
    page,
    perPage,
    pages: Math.max(1, Math.ceil(total / perPage))
  };
}

/* -------------------------------------------------------------------------- */
/*                               Configurator                                 */
/* -------------------------------------------------------------------------- */

const PART_ROLES = [
  { role: 'cpu', label: 'Processeur', required: true },
  { role: 'motherboard', label: 'Carte mère', required: true },
  { role: 'gpu', label: 'Carte graphique', required: true },
  { role: 'ram', label: 'Mémoire RAM', required: true },
  { role: 'storage', label: 'Stockage', required: true },
  { role: 'case', label: 'Boîtier', required: true },
  { role: 'psu', label: 'Alimentation', required: true },
  { role: 'cooling', label: 'Refroidissement', required: true },
  { role: 'os', label: 'Système d’exploitation', required: true }
];

async function getParts() {
  const rows = await db.all('SELECT * FROM parts WHERE is_active = 1 ORDER BY role, sort_order');
  return rows.map((p) => ({
    id: p.id,
    role: p.role,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    price: p.price_cents,
    specs: safeJson(p.specs, {}),
    meta: safeJson(p.meta, {})
  }));
}

function scoreConfig(selected) {
  const gpu = selected.gpu?.meta?.score || 0;
  const cpu = selected.cpu?.meta?.score || 0;
  const ram = selected.ram?.meta?.gb || 0;
  const total = Math.round(gpu * 0.6 + cpu * 0.3 + Math.min(ram, 64) * 0.1);
  if (total >= 90) return { tier: 'Extrême', label: '4K ultra & création lourde', tone: 'extreme' };
  if (total >= 75) return { tier: 'Haut de gamme', label: '1440p ultra / 4K', tone: 'high' };
  if (total >= 55) return { tier: 'Performant', label: '1440p haut / 1080p ultra', tone: 'mid' };
  if (total >= 30) return { tier: 'Équilibré', label: '1080p haut', tone: 'mid' };
  return { tier: 'Essentiel', label: 'Bureautique & multimédia', tone: 'entry' };
}

async function evaluateConfig(partIds) {
  const all = await getParts();
  const byRole = {};
  for (const role of PART_ROLES) byRole[role.role] = all.filter((p) => p.role === role.role);
  const selected = {};
  const errors = [];
  const warnings = [];

  for (const role of PART_ROLES) {
    const id = toInt(partIds[role.role], 0);
    const found = byRole[role.role].find((p) => p.id === id);
    if (!found) {
      errors.push(`Sélectionnez un composant pour « ${role.label} ».`);
      continue;
    }
    selected[role.role] = found;
  }

  if (Object.keys(selected).length === PART_ROLES.length) {
    const cpu = selected.cpu.meta;
    const mb = selected.motherboard.meta;
    const gpu = selected.gpu.meta;
    const ram = selected.ram.meta;
    const psu = selected.psu.meta;
    const cooling = selected.cooling.meta;
    const pcCase = selected.case.meta;

    if (cpu.socket !== mb.socket) {
      errors.push(`Incompatibilité socket : le processeur ${selected.cpu.name} (${cpu.socket}) ne se monte pas sur la carte mère ${selected.motherboard.name} (${mb.socket}).`);
    }
    if (ram.ddr !== mb.ddr) {
      errors.push(`Mémoire incompatible : la carte mère accepte ${mb.ddr}, la mémoire choisie est ${ram.ddr}.`);
    }
    if (gpu.requiresIgpu && !cpu.igpu) {
      errors.push('Le processeur choisi n’a pas de graphique intégré : ajoutez une carte graphique dédiée.');
    }
    if (gpu.length && pcCase.maxGpu && gpu.length > pcCase.maxGpu) {
      errors.push(`La carte graphique (${gpu.length} mm) est trop longue pour le boîtier (max ${pcCase.maxGpu} mm).`);
    }
    if (pcCase.atx === false && mb.atx === true) {
      errors.push('La carte mère ATX ne rentre pas dans un boîtier Micro-ATX.');
    }
    const load = (cpu.tdp || 0) + (gpu.tdp || 0) + 40 + (ram.gb > 32 ? 15 : 5);
    if (psu.watts < load * 1.25) {
      errors.push(`Alimentation insuffisante : ${psu.watts} W pour une charge estimée de ${Math.round(load * 1.25)} W recommandés.`);
    } else if (psu.watts < load * 1.5) {
      warnings.push(`L’alimentation de ${psu.watts} W couvre juste vos besoins. Une 750 W offrirait plus de marge.`);
    }
    if (cooling.tdp < cpu.tdp) {
      warnings.push(`Le refroidissement est donné pour ${cooling.tdp} W et le processeur pour ${cpu.tdp} W. Privilégiez un modèle supérieur.`);
    }
    if (gpu.tdp >= 300 && cooling.tdp < 250) {
      warnings.push('Carte graphique très haut de gamme : vérifiez le flux d’air du boîtier.');
    }
  }

  const total = Object.values(selected).reduce((sum, p) => sum + p.price, 0);
  return {
    selected,
    errors,
    warnings,
    total,
    buildFee: BUILD_FEE,
    grandTotal: total + BUILD_FEE,
    build: scoreConfig(selected)
  };
}

/* -------------------------------------------------------------------------- */
/*                                  Orders                                    */
/* -------------------------------------------------------------------------- */

async function orderDetail(row) {
  const items = (await db.all('SELECT * FROM order_items WHERE order_id = ?', row.id)).map((i) => ({
    id: i.id,
    productId: i.product_id,
    name: i.name,
    sku: i.sku,
    image: i.image,
    unitPrice: i.unit_price_cents,
    quantity: i.quantity,
    config: i.config ? safeJson(i.config, null) : null
  }));
  const events = await db.all('SELECT * FROM order_events WHERE order_id = ? ORDER BY id', row.id);
  return {
    id: row.id,
    number: row.number,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    address: row.address,
    address2: row.address2,
    postalCode: row.postal_code,
    city: row.city,
    country: row.country,
    shippingMethod: row.shipping_method,
    shippingLabel: SHIPPING[row.shipping_method]?.label || row.shipping_method,
    shipping: row.shipping_cents,
    subtotal: row.subtotal_cents,
    discount: row.discount_cents,
    total: row.total_cents,
    couponCode: row.coupon_code,
    paymentMethod: row.payment_method,
    status: row.status,
    statusLabel: ORDER_STATUSES[row.status]?.label || row.status,
    note: row.note,
    trackingNumber: row.tracking_number,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
    events: events.map((e) => ({ status: e.status, label: ORDER_STATUSES[e.status]?.label || e.status, message: e.message, createdAt: e.created_at }))
  };
}

async function placeOrder(user, body) {
  const cart = await db.get('SELECT * FROM carts WHERE token = ?', body.cartToken);
  if (!cart) return { status: 400, error: 'Panier introuvable.' };
  const cartData = await cartPayload(cart);
  if (!cartData.items.length) return { status: 400, error: 'Votre panier est vide.' };

  const fields = {};
  const email = String(body.email || '').trim().toLowerCase();
  if (!emailRe.test(email)) fields.email = 'Adresse e-mail invalide.';
  if (!String(body.firstName || '').trim()) fields.firstName = 'Prénom requis.';
  if (!String(body.lastName || '').trim()) fields.lastName = 'Nom requis.';
  if (!String(body.address || '').trim()) fields.address = 'Adresse requise.';
  if (!/^\d{5}$/.test(String(body.postalCode || '').trim())) fields.postalCode = 'Code postal à 5 chiffres requis.';
  if (!String(body.city || '').trim()) fields.city = 'Ville requise.';
  const shippingMethod = SHIPPING[body.shippingMethod] ? body.shippingMethod : 'standard';
  const payment = ['card', 'mobile', 'paypal', 'transfer'].includes(body.paymentMethod) ? body.paymentMethod : 'card';
  if (Object.keys(fields).length) return { status: 422, error: 'Veuillez vérifier les champs du formulaire.', fields };

  for (const item of cartData.items) {
    if (item.productId && item.stock != null && item.stock < item.quantity) {
      return { status: 409, error: `Stock insuffisant pour « ${item.name} » (${item.stock} restant).` };
    }
  }

  let coupon = null;
  let discount = cartData.discount;
  if (cart.coupon_code) {
    coupon = await db.get('SELECT * FROM coupons WHERE code = ? AND active = 1', cart.coupon_code);
    if (coupon && (coupon.expires_at && coupon.expires_at < nowIso())) coupon = null;
    if (coupon && coupon.usage_limit != null && coupon.used_count >= coupon.usage_limit) coupon = null;
    if (coupon) discount = computeDiscount(coupon, cartData.subtotal);
    else discount = 0;
  }
  const shipping = shippingCost(shippingMethod, cartData.subtotal);
  const total = Math.max(0, cartData.subtotal - discount + shipping);
  let number = orderNumber();
  while (await db.get('SELECT 1 FROM orders WHERE number = ?', number)) number = orderNumber();

  return db.tx(async () => {
    const info = await db.run(`
      INSERT INTO orders (number, user_id, email, first_name, last_name, phone, address, address2, postal_code, city,
        country, shipping_method, shipping_cents, subtotal_cents, discount_cents, total_cents, coupon_code,
        payment_method, status, note, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?)
    `, number, user ? user.id : null, email, String(body.firstName).trim(), String(body.lastName).trim(),
      String(body.phone || '').trim(), String(body.address).trim(), String(body.address2 || '').trim(),
      String(body.postalCode).trim(), String(body.city).trim(), String(body.country || 'Côte d’Ivoire').trim(),
      shippingMethod, shipping, cartData.subtotal, discount, total, coupon ? coupon.code : null,
      payment, String(body.note || '').slice(0, 500), nowIso(), nowIso());

    const orderId = Number(info.lastInsertRowid);
    for (const item of cartData.items) {
      await db.run(`
        INSERT INTO order_items (order_id, product_id, name, sku, image, unit_price_cents, quantity, config)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, orderId, item.productId, item.name, item.sku, item.image, item.unitPrice, item.quantity, item.config ? JSON.stringify(item.config) : '');
      if (item.productId) {
        await db.run('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?', item.quantity, item.productId);
      }
    }
    await db.run("INSERT INTO order_events (order_id, status, message) VALUES (?, 'pending', 'Commande enregistrée')", orderId);
    await db.run("INSERT INTO order_events (order_id, status, message) VALUES (?, 'paid', 'Paiement confirmé (simulation)')", orderId);
    if (coupon) await db.run('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', coupon.id);
    await db.run('DELETE FROM cart_items WHERE cart_id = ?', cart.id);
    await db.run('UPDATE carts SET coupon_code = NULL WHERE id = ?', cart.id);

    const row = await db.get('SELECT * FROM orders WHERE id = ?', orderId);
    return { status: 201, order: await orderDetail(row), cartToken: cart.token };
  });
}

/* -------------------------------------------------------------------------- */
/*                                   Admin                                    */
/* -------------------------------------------------------------------------- */

async function adminStats() {
  const paidStatuses = ['paid', 'preparing', 'shipped', 'delivered'];
  const revenue = (await db.get(`SELECT COALESCE(SUM(total_cents),0) AS n FROM orders WHERE status IN (${paidStatuses.map(() => '?').join(',')})`, ...paidStatuses)).n;
  const ordersCount = (await db.get('SELECT COUNT(*) AS n FROM orders')).n;
  const customers = (await db.get("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'")).n;
  const products = (await db.get('SELECT COUNT(*) AS n FROM products WHERE is_active = 1')).n;
  const lowStock = await db.all('SELECT id, name, slug, stock FROM products WHERE stock <= 5 AND is_active = 1 ORDER BY stock ASC LIMIT 8');
  const byStatus = await db.all('SELECT status, COUNT(*) AS n FROM orders GROUP BY status');
  const topProducts = await db.all(`
    SELECT oi.name, oi.image, SUM(oi.quantity) AS qty, SUM(oi.quantity * oi.unit_price_cents) AS revenue
    FROM order_items oi JOIN orders o ON o.id = oi.order_id
    WHERE o.status IN (${paidStatuses.map(() => '?').join(',')})
    GROUP BY oi.name, oi.image ORDER BY qty DESC LIMIT 5
  `, ...paidStatuses);
  const recentOrders = await db.all('SELECT * FROM orders ORDER BY id DESC LIMIT 6');
  const recent = await Promise.all(recentOrders.map((row) => orderDetail(row)));
  const daily = [];
  for (let i = 13; i >= 0; i--) {
    const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const row = await db.get(`SELECT COALESCE(SUM(total_cents),0) AS revenue, COUNT(*) AS orders FROM orders WHERE date(created_at) = ? AND status IN (${paidStatuses.map(() => '?').join(',')})`, day, ...paidStatuses);
    daily.push({ date: day, revenue: row.revenue, orders: row.orders });
  }
  const average = (await db.get(`SELECT COALESCE(AVG(total_cents),0) AS n FROM orders WHERE status IN (${paidStatuses.map(() => '?').join(',')})`, ...paidStatuses)).n;
  return {
    revenue,
    ordersCount,
    customers,
    products,
    averageBasket: Math.round(average),
    lowStock,
    byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s.n])),
    topProducts,
    recent,
    daily
  };
}

/* -------------------------------------------------------------------------- */
/*                                  Routing                                   */
/* -------------------------------------------------------------------------- */

const PAGES = {
  '/': 'index.html',
  '/catalogue': 'catalogue.html',
  '/configurateur': 'configurateur.html',
  '/panier': 'panier.html',
  '/commande': 'commande.html',
  '/suivi': 'suivi.html',
  '/compte': 'compte.html',
  '/connexion': 'connexion.html',
  '/inscription': 'inscription.html',
  '/admin': 'admin.html',
  '/mentions-legales': 'mentions-legales.html',
  '/cgv': 'cgv.html',
  '/contact': 'contact.html',
  '/diagnostic': 'diagnostic.html'
};

async function serveFile(res, filePath, req, { cache = false } = {}) {
  try {
    const stat = await fsp.stat(filePath);
    if (!stat.isFile()) throw new Error('not a file');
    const ext = path.extname(filePath).toLowerCase();
    const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
    const lastModified = new Date(Math.floor(stat.mtimeMs / 1000) * 1000);
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Last-Modified': lastModified.toUTCString(),
      ETag: etag,
      // Pages et scripts sont revalidés à chaque visite : un cache long affichait
      // l’ancienne marque et les anciens prix après une mise à jour.
      'Cache-Control': cache ? 'public, max-age=300, stale-while-revalidate=3600' : 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    };
    const ifNoneMatch = req.headers['if-none-match'];
    const ifModifiedSince = req.headers['if-modified-since'];
    const unchanged = ifNoneMatch
      ? ifNoneMatch.split(',').map((v) => v.trim()).includes(etag)
      : ifModifiedSince
        ? lastModified.getTime() <= Date.parse(ifModifiedSince)
        : false;
    if (unchanged) {
      res.writeHead(304, headers);
      return res.end();
    }
    headers['Content-Length'] = stat.size;
    if (req.method === 'HEAD') {
      res.writeHead(200, headers);
      return res.end();
    }
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 — Page introuvable');
  }
}

async function handleApi(req, res, url) {
  const { pathname } = url;
  const method = req.method;
  const q = Object.fromEntries(url.searchParams.entries());

  /* --------------------------------- Public -------------------------------- */
  if (pathname === '/api/health' && method === 'GET') {
    const products = await db.get('SELECT COUNT(*) AS n FROM products');
    return json(res, 200, { status: 'ok', database: db.name, products: products.n });
  }

  if (pathname === '/api/bootstrap' && method === 'GET') {
    const user = await getUser(req);
    const categories = await db.all(`
      SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
      FROM categories c ORDER BY c.sort_order
    `);
    const brands = await db.all(`
      SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.is_active = 1) AS product_count
      FROM brands b ORDER BY b.name
    `);
    const featured = (await db.all(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_featured = 1 ORDER BY p.rating DESC LIMIT 8`)).map(productRow);
    const newest = (await db.all(`${PRODUCT_SELECT} WHERE p.is_active = 1 ORDER BY p.is_new DESC, p.id DESC LIMIT 4`)).map(productRow);
    const cart = await getOrCreateCart(req, res);
    const counts = {
      products: (await db.get('SELECT COUNT(*) AS n FROM products WHERE is_active = 1')).n,
      orders: (await db.get('SELECT COUNT(*) AS n FROM orders')).n,
      reviews: (await db.get('SELECT COUNT(*) AS n FROM reviews')).n,
      rating: Math.round((await db.get('SELECT COALESCE(AVG(rating),0) AS n FROM reviews')).n * 10) / 10
    };
    return json(res, 200, {
      categories: categories.map((c) => ({ slug: c.slug, name: c.name, description: c.description, image: c.image, productCount: c.product_count })),
      brands: brands.map((b) => ({ slug: b.slug, name: b.name, tagline: b.tagline, productCount: b.product_count })),
      featured,
      newest,
      user: publicUser(user),
      cartCount: (await cartPayload(cart)).count,
      shipping: Object.values(SHIPPING),
      stats: counts
    });
  }

  if (pathname === '/api/products' && method === 'GET') {
    return json(res, 200, await listProducts(q));
  }

  const productMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
  if (productMatch && method === 'GET') {
    const row = await db.get(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.is_active = 1`, productMatch[1]);
    if (!row) return fail(res, 404, 'Produit introuvable.');
    const product = productRow(row);
    const reviews = (await db.all('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC', row.id)).map((r) => ({
      id: r.id, author: r.author, rating: r.rating, title: r.title, body: r.body, verified: Boolean(r.verified), createdAt: r.created_at
    }));
    const related = (await db.all(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.category_id = ? AND p.id != ? ORDER BY p.rating DESC LIMIT 4`, row.category_id, row.id)).map(productRow);
    const breakdown = await db.all('SELECT rating, COUNT(*) AS n FROM reviews WHERE product_id = ? GROUP BY rating', row.id);
    return json(res, 200, { product, reviews, related, breakdown });
  }

  const reviewMatch = pathname.match(/^\/api\/products\/([^/]+)\/reviews$/);
  if (reviewMatch && method === 'POST') {
    const user = await requireAuth(req, res);
    if (!user) return;
    const product = await db.get('SELECT * FROM products WHERE slug = ?', reviewMatch[1]);
    if (!product) return fail(res, 404, 'Produit introuvable.');
    const body = await readBody(req);
    const rating = Math.min(5, Math.max(1, toInt(body.rating, 0)));
    if (!rating) return fail(res, 422, 'Note invalide.', { rating: 'Choisissez une note entre 1 et 5.' });
    if (!String(body.author || '').trim()) return fail(res, 422, 'Nom requis.', { author: 'Indiquez un nom.' });
    await db.run('INSERT INTO reviews (product_id, user_id, author, rating, title, body, verified) VALUES (?, ?, ?, ?, ?, ?, 0)',
      product.id, user.id, String(body.author).slice(0, 60), rating, String(body.title || '').slice(0, 120), String(body.body || '').slice(0, 2000));
    const agg = await db.get('SELECT AVG(rating) AS avg, COUNT(*) AS n FROM reviews WHERE product_id = ?', product.id);
    await db.run('UPDATE products SET rating = ?, review_count = ? WHERE id = ?', Math.round(agg.avg * 10) / 10, agg.n, product.id);
    return json(res, 201, { ok: true, rating: Math.round(agg.avg * 10) / 10, reviewCount: agg.n });
  }

  if (pathname === '/api/categories' && method === 'GET') {
    return json(res, 200, await db.all('SELECT * FROM categories ORDER BY sort_order'));
  }

  if (pathname === '/api/parts' && method === 'GET') {
    const parts = await getParts();
    return json(res, 200, { roles: PART_ROLES, parts, buildFee: BUILD_FEE, byRole: Object.fromEntries(PART_ROLES.map((r) => [r.role, parts.filter((p) => p.role === r.role)])) });
  }

  if (pathname === '/api/configurator/evaluate' && method === 'POST') {
    const body = await readBody(req);
    if (!body.parts || typeof body.parts !== 'object') return fail(res, 400, 'Sélection invalide.');
    return json(res, 200, await evaluateConfig(body.parts));
  }

  /* ---------------------------------- Cart --------------------------------- */
  if (pathname === '/api/cart' && method === 'GET') {
    const cart = await getOrCreateCart(req, res);
    return json(res, 200, await cartPayload(cart));
  }

  if (pathname === '/api/cart/items' && method === 'POST') {
    const user = await getUser(req);
    const cart = await getOrCreateCart(req, res);
    if (user && !cart.user_id) await db.run('UPDATE carts SET user_id = ? WHERE id = ?', user.id, cart.id);
    const body = await readBody(req);
    const result = await addItem(cart, toInt(body.productId, 0), body.quantity, null, '');
    if (result.error) return fail(res, result.status || 409, result.error);
    return json(res, 201, await cartPayload(cart));
  }

  if (pathname === '/api/cart/config' && method === 'POST') {
    await getOrCreateCart(req, res);
    const body = await readBody(req);
    const evaluation = await evaluateConfig(body.parts || {});
    if (evaluation.errors.length) return fail(res, 422, evaluation.errors[0], { parts: evaluation.errors.join(' ') });
    const cart = await getOrCreateCart(req, res);
    const selected = evaluation.selected;
    const ids = Object.keys(selected).sort().map((k) => `${k}:${selected[k].id}`);
    const configHash = crypto.createHash('sha1').update(ids.join('|')).digest('hex').slice(0, 16);
    const config = {
      kind: 'custom-build',
      parts: Object.values(selected).map((p) => ({ role: p.role, name: p.name, brand: p.brand, price: p.price })),
      buildFee: evaluation.buildFee,
      tier: evaluation.build.tier,
      summary: `${selected.cpu.name} · ${selected.gpu.slug === 'igpu' ? 'Graphique intégré' : selected.gpu.name} · ${selected.ram.name} · ${selected.storage.name}`
    };
    const product = await db.get("SELECT * FROM products WHERE slug = 'hp-spectre-x360-14'");
    const quantity = Math.max(1, Math.min(5, toInt(body.quantity, 1)));
    const existing = await db.get('SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND config_hash = ?', cart.id, product.id, configHash);
    if (existing) {
      await db.run('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', quantity, existing.id);
    } else {
      await db.run(`INSERT INTO cart_items (cart_id, product_id, name, sku, image, unit_price_cents, quantity, config, config_hash)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      cart.id, product.id, `NextecStore Sur Mesure — ${evaluation.build.tier}`, `NXS-CUSTOM-${configHash.slice(0, 6).toUpperCase()}`,
      '/media/config/custom-pc.svg', evaluation.grandTotal, quantity, JSON.stringify(config), configHash);
    }
    return json(res, 201, await cartPayload(cart));
  }

  const cartItemMatch = pathname.match(/^\/api\/cart\/items\/(\d+)$/);
  if (cartItemMatch && (method === 'PATCH' || method === 'DELETE')) {
    const cart = await getOrCreateCart(req, res);
    const item = await db.get('SELECT * FROM cart_items WHERE id = ? AND cart_id = ?', Number(cartItemMatch[1]), cart.id);
    if (!item) return fail(res, 404, 'Article introuvable dans le panier.');
    if (method === 'DELETE') {
      await db.run('DELETE FROM cart_items WHERE id = ?', item.id);
    } else {
      const body = await readBody(req);
      const quantity = toInt(body.quantity, 0);
      if (quantity <= 0) {
        await db.run('DELETE FROM cart_items WHERE id = ?', item.id);
      } else {
        if (item.product_id) {
          const product = await db.get('SELECT stock FROM products WHERE id = ?', item.product_id);
          if (product && quantity > product.stock) return fail(res, 409, `Stock insuffisant : ${product.stock} exemplaire(s).`);
        }
        await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', Math.min(quantity, 99), item.id);
      }
    }
    await db.run('UPDATE carts SET updated_at = ? WHERE id = ?', nowIso(), cart.id);
    return json(res, 200, await cartPayload(cart));
  }

  if (pathname === '/api/cart/coupon' && method === 'POST') {
    const cart = await getOrCreateCart(req, res);
    const body = await readBody(req);
    const code = String(body.code || '').trim().toUpperCase();
    if (!code) return fail(res, 422, 'Saisissez un code promo.');
    const coupon = await db.get('SELECT * FROM coupons WHERE code = ? AND active = 1', code);
    if (!coupon) return fail(res, 404, 'Ce code promo n’existe pas ou n’est plus actif.');
    if (coupon.expires_at && coupon.expires_at < nowIso()) return fail(res, 410, 'Ce code promo a expiré.');
    if (coupon.usage_limit != null && coupon.used_count >= coupon.usage_limit) return fail(res, 410, 'Ce code promo a atteint sa limite d’utilisation.');
    const subtotal = (await cartPayload(cart)).subtotal;
    if (subtotal < coupon.min_subtotal_cents) {
      return fail(res, 422, `Ce code nécessite un panier d’au moins ${Math.round(coupon.min_subtotal_cents / 100).toLocaleString('fr-FR')} FCFA.`);
    }
    await db.run('UPDATE carts SET coupon_code = ? WHERE id = ?', code, cart.id);
    return json(res, 200, await cartPayload(await db.get('SELECT * FROM carts WHERE id = ?', cart.id)));
  }

  if (pathname === '/api/cart/coupon' && method === 'DELETE') {
    const cart = await getOrCreateCart(req, res);
    await db.run('UPDATE carts SET coupon_code = NULL WHERE id = ?', cart.id);
    return json(res, 200, await cartPayload(cart));
  }

  /* ---------------------------------- Auth --------------------------------- */
  if (pathname === '/api/auth/me' && method === 'GET') {
    return json(res, 200, { user: publicUser(await getUser(req)) });
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await readBody(req);
    const fields = {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!emailRe.test(email)) fields.email = 'Adresse e-mail invalide.';
    if (password.length < 8) fields.password = '8 caractères minimum.';
    if (!String(body.firstName || '').trim()) fields.firstName = 'Prénom requis.';
    if (!String(body.lastName || '').trim()) fields.lastName = 'Nom requis.';
    if (Object.keys(fields).length) return fail(res, 422, 'Veuillez vérifier le formulaire.', fields);
    if (await db.get('SELECT 1 FROM users WHERE email = ?', email)) return fail(res, 409, 'Un compte existe déjà avec cette adresse.', { email: 'Adresse déjà utilisée.' });
    const info = await db.run('INSERT INTO users (email, password_hash, first_name, last_name, phone) VALUES (?, ?, ?, ?, ?)',
      email, hashPassword(password), String(body.firstName).trim(), String(body.lastName).trim(), String(body.phone || '').trim());
    const user = await db.get('SELECT * FROM users WHERE id = ?', Number(info.lastInsertRowid));
    return json(res, 201, { user: publicUser(user) }, { 'Set-Cookie': serializeCookie('nvt_session', createSession(user.id), { maxAge: 7 * 86400 }) });
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const user = await db.get('SELECT * FROM users WHERE email = ?', email);
    if (!user || !verifyPassword(String(body.password || ''), user.password_hash)) {
      return fail(res, 401, 'E-mail ou mot de passe incorrect.');
    }
    const cookies = parseCookies(req);
    if (cookies.nvt_cid) await db.run('UPDATE carts SET user_id = ? WHERE token = ?', user.id, cookies.nvt_cid);
    return json(res, 200, { user: publicUser(user) }, { 'Set-Cookie': serializeCookie('nvt_session', createSession(user.id), { maxAge: 7 * 86400 }) });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    return json(res, 200, { ok: true }, { 'Set-Cookie': serializeCookie('nvt_session', '', { maxAge: -1 }) });
  }

  /* --------------------------------- Orders -------------------------------- */
  if (pathname === '/api/orders' && method === 'POST') {
    const body = await readBody(req);
    const user = await getUser(req);
    if (!body.cartToken) {
      const cookies = parseCookies(req);
      body.cartToken = cookies.nvt_cid;
    }
    const result = await placeOrder(user, body);
    if (result.error) return fail(res, result.status, result.error, result.fields);
    return json(res, 201, { order: result.order });
  }

  if (pathname === '/api/orders/mine' && method === 'GET') {
    const user = await requireAuth(req, res);
    if (!user) return;
    const rows = user.role === 'admin'
      ? await db.all('SELECT * FROM orders ORDER BY id DESC')
      : await db.all('SELECT * FROM orders WHERE user_id = ? OR email = ? ORDER BY id DESC', user.id, user.email);
    return json(res, 200, await Promise.all(rows.map((row) => orderDetail(row))));
  }

  const orderTrackMatch = pathname.match(/^\/api\/orders\/([A-Za-z0-9-]+)$/);
  if (orderTrackMatch && method === 'GET') {
    const order = await db.get('SELECT * FROM orders WHERE number = ?', orderTrackMatch[1]);
    if (!order) return fail(res, 404, 'Aucune commande ne correspond à ce numéro.');
    const user = await getUser(req);
    const providedEmail = String(q.email || '').trim().toLowerCase();
    const isOwner = user && (user.id === order.user_id || user.email.toLowerCase() === order.email.toLowerCase() || user.role === 'admin');
    if (!isOwner && (!providedEmail || providedEmail !== order.email.toLowerCase())) {
      return fail(res, 403, 'Indiquez l’adresse e-mail utilisée lors de la commande.');
    }
    return json(res, 200, { order: await orderDetail(order), steps: STATUS_FLOW, statuses: ORDER_STATUSES });
  }

  /* ---------------------------------- Admin -------------------------------- */
  if (pathname === '/api/admin/stats' && method === 'GET') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    return json(res, 200, await adminStats());
  }

  if (pathname === '/api/admin/orders' && method === 'GET') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const where = [];
    const args = [];
    if (q.status && ORDER_STATUSES[q.status]) {
      where.push('status = ?');
      args.push(q.status);
    }
    if (q.q) {
      where.push('(number LIKE ? OR email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)');
      const like = `%${q.q}%`;
      args.push(like, like, like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await db.all(`SELECT * FROM orders ${whereSql} ORDER BY id DESC`, ...args);
    return json(res, 200, { items: await Promise.all(rows.map((row) => orderDetail(row))), total: rows.length });
  }

  const adminOrderMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)$/);
  if (adminOrderMatch && method === 'PATCH') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const order = await db.get('SELECT * FROM orders WHERE id = ?', Number(adminOrderMatch[1]));
    if (!order) return fail(res, 404, 'Commande introuvable.');
    const body = await readBody(req);
    if (body.status && !ORDER_STATUSES[body.status]) return fail(res, 422, 'Statut invalide.');
    const status = body.status || order.status;
    const tracking = body.trackingNumber != null ? String(body.trackingNumber).slice(0, 60) : order.tracking_number;
    await db.run('UPDATE orders SET status = ?, tracking_number = ?, updated_at = ? WHERE id = ?', status, tracking, nowIso(), order.id);
    if (body.status && body.status !== order.status) {
      const labels = { preparing: 'Commande en préparation', shipped: 'Colis expédié', delivered: 'Colis livré', cancelled: 'Commande annulée', refunded: 'Commande remboursée', paid: 'Paiement confirmé' };
      await db.run('INSERT INTO order_events (order_id, status, message) VALUES (?, ?, ?)', order.id, status, labels[status] || ORDER_STATUSES[status].label);
    }
    return json(res, 200, await orderDetail(await db.get('SELECT * FROM orders WHERE id = ?', order.id)));
  }

  if (pathname === '/api/admin/products' && method === 'GET') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await db.all(`${PRODUCT_SELECT} ORDER BY p.id DESC`);
    const categories = await db.all('SELECT * FROM categories ORDER BY sort_order');
    const brands = await db.all('SELECT * FROM brands ORDER BY name');
    return json(res, 200, { items: rows.map(productRow), categories, brands });
  }

  if (pathname === '/api/admin/products' && method === 'POST') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const body = await readBody(req);
    const fields = {};
    const name = String(body.name || '').trim();
    const slug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      || String(body.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const price = toInt(body.price, -1);
    if (!name) fields.name = 'Nom requis.';
    if (!slug) fields.slug = 'Identifiant requis.';
    if (price < 0) fields.price = 'Prix invalide.';
    if (!body.categoryId) fields.categoryId = 'Catégorie requise.';
    if (!body.brandId) fields.brandId = 'Marque requise.';
    if (Object.keys(fields).length) return fail(res, 422, 'Veuillez vérifier le formulaire.', fields);
    if (await db.get('SELECT 1 FROM products WHERE slug = ?', slug)) return fail(res, 409, 'Cet identifiant produit existe déjà.', { slug: 'Identifiant déjà utilisé.' });
    const sku = String(body.sku || '').trim() || `NXS-${slug.slice(0, 12).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const image = String(body.image || '').trim() || `/media/products/${slug}-1.svg`;
    const stock = Math.max(0, toInt(body.stock, 0));
    const info = await db.run(`
      INSERT INTO products (slug, name, brand_id, category_id, sku, price_cents, old_price_cents, short_description, description,
        image, gallery, specs, highlights, stock, rating, review_count, is_featured, is_new, is_active, warranty_months)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, 1, ?)
    `, slug, name, toInt(body.brandId), toInt(body.categoryId), sku, price,
    body.oldPrice ? toInt(body.oldPrice) : null, String(body.short || ''), String(body.description || ''),
    image, JSON.stringify([image]), JSON.stringify(body.specs || {}), JSON.stringify(body.highlights || []),
    stock, body.isFeatured ? 1 : 0, body.isNew ? 1 : 0, toInt(body.warrantyMonths, 24));
    return json(res, 201, productRow(await db.get(`${PRODUCT_SELECT} WHERE p.id = ?`, Number(info.lastInsertRowid))));
  }

  const adminProductMatch = pathname.match(/^\/api\/admin\/products\/(\d+)$/);
  if (adminProductMatch && method === 'PATCH') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const product = await db.get('SELECT * FROM products WHERE id = ?', Number(adminProductMatch[1]));
    if (!product) return fail(res, 404, 'Produit introuvable.');
    const body = await readBody(req);
    const next = {
      name: body.name != null ? String(body.name).trim() : product.name,
      price_cents: body.price != null ? toInt(body.price, product.price_cents) : product.price_cents,
      old_price_cents: body.oldPrice != null ? (body.oldPrice === '' ? null : toInt(body.oldPrice)) : product.old_price_cents,
      stock: body.stock != null ? Math.max(0, toInt(body.stock, product.stock)) : product.stock,
      short_description: body.short != null ? String(body.short) : product.short_description,
      description: body.description != null ? String(body.description) : product.description,
      is_active: body.isActive != null ? (body.isActive ? 1 : 0) : product.is_active,
      is_featured: body.isFeatured != null ? (body.isFeatured ? 1 : 0) : product.is_featured,
      is_new: body.isNew != null ? (body.isNew ? 1 : 0) : product.is_new
    };
    await db.run(`UPDATE products SET name = ?, price_cents = ?, old_price_cents = ?, stock = ?, short_description = ?, description = ?, is_active = ?, is_featured = ?, is_new = ? WHERE id = ?`,
      next.name, next.price_cents, next.old_price_cents, next.stock, next.short_description, next.description, next.is_active, next.is_featured, next.is_new, product.id);
    return json(res, 200, productRow(await db.get(`${PRODUCT_SELECT} WHERE p.id = ?`, product.id)));
  }

  if (pathname === '/api/admin/customers' && method === 'GET') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await db.all(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.created_at,
        COUNT(o.id) AS orders_count, COALESCE(SUM(o.total_cents),0) AS spent
      FROM users u LEFT JOIN orders o ON o.user_id = u.id
      GROUP BY u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.created_at ORDER BY u.id DESC
    `);
    return json(res, 200, { items: rows });
  }

  if (pathname === '/api/admin/coupons' && method === 'GET') {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    return json(res, 200, { items: await db.all('SELECT * FROM coupons ORDER BY id') });
  }

  if (pathname === '/api/newsletter' && method === 'POST') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    if (!emailRe.test(email)) return fail(res, 422, 'Adresse e-mail invalide.');
    try {
      await db.run('INSERT INTO newsletter (email) VALUES (?)', email);
    } catch {
      return json(res, 200, { ok: true, message: 'Vous êtes déjà inscrit à la newsletter.' });
    }
    return json(res, 201, { ok: true, message: 'Merci ! Votre inscription est confirmée.' });
  }

  return fail(res, 404, 'Route API inconnue.');
}

/* -------------------------------------------------------------------------- */
/*                                   Server                                   */
/* -------------------------------------------------------------------------- */

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;

  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');

  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { Allow: 'GET, POST, PATCH, DELETE, OPTIONS' });
      return res.end();
    }

    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      if (process.env.NODE_ENV !== 'test') {
        console.log(`${req.method} ${pathname}${url.search} → ${res.statusCode} (${Date.now() - started} ms)`);
      }
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return fail(res, 405, 'Méthode non autorisée.');
    }

    if (pathname.startsWith('/assets/') || pathname.startsWith('/media/')) {
      const safe = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
      const target = path.join(PUBLIC_DIR, safe);
      if (!target.startsWith(PUBLIC_DIR)) return fail(res, 403, 'Accès refusé.');
      if (fs.existsSync(target)) return serveFile(res, target, req, { cache: true });
      if (pathname.startsWith('/media/products/')) {
        const fallback = await createProductSvg(path.basename(pathname, '.svg'));
        res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600' });
        return res.end(fallback);
      }
      if (pathname.startsWith('/media/config/')) {
        return serveFile(res, path.join(PUBLIC_DIR, 'assets', 'placeholder.svg'), req, { cache: true });
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Ressource introuvable');
    }

    const productPage = pathname.match(/^\/produit\/([^/]+)$/);
    if (productPage) {
      const exists = await db.get('SELECT 1 FROM products WHERE slug = ? AND is_active = 1', productPage[1]);
      if (!exists) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(fs.readFileSync(path.join(PUBLIC_DIR, '404.html')));
      }
      return serveFile(res, path.join(PUBLIC_DIR, 'produit.html'), req);
    }

    const confirmationPage = pathname.match(/^\/confirmation\/([^/]+)$/);
    if (confirmationPage) {
      return serveFile(res, path.join(PUBLIC_DIR, 'confirmation.html'), req);
    }

    const file = PAGES[pathname];
    if (file) return serveFile(res, path.join(PUBLIC_DIR, file), req);

    if (pathname === '/favicon.ico') return serveFile(res, path.join(PUBLIC_DIR, 'assets', 'favicon.svg'), req, { cache: true });
    if (pathname === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end('User-agent: *\nDisallow: /admin\nDisallow: /api\n');
    }
    if (pathname === '/sitemap.xml') {
      const products = await db.all('SELECT slug FROM products WHERE is_active = 1');
      const urls = ['/', '/catalogue', '/configurateur', '/suivi'].map((p) => `<url><loc>http://localhost:${PORT}${p}</loc></url>`)
        .concat(products.map((p) => `<url><loc>http://localhost:${PORT}/produit/${p.slug}</loc></url>`));
      res.writeHead(200, { 'Content-Type': 'application/xml' });
      return res.end(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
    }

    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(PUBLIC_DIR, '404.html')));
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    if (!res.headersSent) {
      if (pathname.startsWith('/api/')) return fail(res, status, status >= 500 ? 'Erreur interne du serveur.' : err.message);
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(status >= 500 ? 'Erreur interne du serveur.' : err.message);
    } else {
      res.end();
    }
  }
});

/* Génère un visuel de secours pour les produits ajoutés depuis l’administration. */
async function createProductSvg(fileBase) {
  const slug = fileBase.replace(/-\d+$/, '');
  const row = await db.get('SELECT p.name, c.name AS cat FROM products p JOIN categories c ON c.id = p.category_id WHERE p.slug = ?', slug);
  const name = row ? row.name : 'NextecStore';
  const cat = row ? row.cat : 'Ordinateur';
  const initial = name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'NX';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d1424"/><stop offset="1" stop-color="#1c2b4a"/></linearGradient></defs>
    <rect width="800" height="600" fill="url(#g)"/>
    <circle cx="650" cy="120" r="180" fill="#2563eb" opacity=".18"/>
    <text x="60" y="300" fill="#60a5fa" font-family="sans-serif" font-size="120" font-weight="700">${initial}</text>
    <text x="60" y="370" fill="#f8fafc" font-family="sans-serif" font-size="30" font-weight="600">${escapeXml(name.slice(0, 38))}</text>
    <text x="60" y="410" fill="#94a3b8" font-family="sans-serif" font-size="20">${escapeXml(cat)}</text>
  </svg>`;
}

function escapeXml(str) {
  return String(str).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}

const shutdown = () => {
  console.log('\nArrêt du serveur…');
  server.close(async () => {
    try { await db?.close(); } catch { /* ignore */ }
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 3000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

/* Ouvre la base (SQLite ou PostgreSQL selon DATABASE_URL) puis démarre l’écoute. */
async function main() {
  const opened = await openDatabase({ dbFile: DB_FILE });
  db = opened.db;
  dbInfo = { engine: opened.engine, seeded: opened.seeded, target: opened.target };

  if (process.env.NODE_ENV !== 'test') {
    server.listen(PORT, HOST, async () => {
      const prices = await db.get('SELECT COUNT(*) AS n, MIN(price_cents) AS min, MAX(price_cents) AS max FROM products WHERE is_active = 1');
      const label = opened.engine === 'postgres' ? 'PostgreSQL' : 'SQLite    ';
      const where = opened.engine === 'postgres'
        ? String(opened.target).replace(/:\/\/([^:]+):[^@]*@/, '://$1:***@')
        : (path.relative(ROOT, DB_FILE) || DB_FILE);
      console.log('');
      console.log('  ███  NextecStore');
      console.log(`  Boutique   http://${HOST}:${PORT}`);
      console.log(`  Admin      http://${HOST}:${PORT}/admin  (admin@nextecstore.com / Admin1234!)`);
      console.log(`  ${label} ${where} — ${prices.n} produits${opened.seeded ? ' (base initialisée)' : ''}`);
      console.log(`  Prix       ${(prices.min / 100).toLocaleString('fr-FR')} à ${(prices.max / 100).toLocaleString('fr-FR')} FCFA`);
      if (opened.engine === 'postgres' && opened.fallbackReason) console.log(`  ⚠  ${opened.fallbackReason}`);
      console.log('');
    });
  }
  return opened;
}

const ready = main();

export { server, ready, dbInfo };
export function getDb() { return db; }
