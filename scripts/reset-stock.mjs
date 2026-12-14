/**
 * Remet les stocks de démonstration à un niveau plausible.
 * Usage : node scripts/reset-stock.mjs [baseUrl]
 */
const base = process.argv[2] || process.env.BASE_URL || 'http://127.0.0.1:3000';
const STOCK = {
  'macbook-air-13-m3': 8,
  'novatech-titan-4070-super': 12,
  'rog-zephyrus-g14': 4,
  'samsung-odyssey-g7-27': 0
};

const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: 'admin@novatech.fr', password: 'Admin1234!' })
});
if (!login.ok) {
  console.error('Connexion administrateur impossible :', login.status);
  process.exit(1);
}
const cookie = (login.headers.getSetCookie() || []).map((c) => c.split(';')[0]).join('; ');

const all = await (await fetch(`${base}/api/admin/products`, { headers: { cookie } })).json();
for (const product of all.items) {
  if (!(product.slug in STOCK)) continue;
  const res = await fetch(`${base}/api/admin/products/${product.id}`, {
    method: 'PATCH',
    headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ stock: STOCK[product.slug] })
  });
  console.log(`${res.ok ? '✓' : '✗'} ${product.slug} → stock ${STOCK[product.slug]} (${res.status})`);
}
