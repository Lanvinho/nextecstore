/* ==========================================================================
   NextecStore — socle applicatif côté client
   ========================================================================== */

export const NT = {};

/* ------------------------------- Utilities -------------------------------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/**
 * Formate un montant en francs CFA (XOF).
 * Les montants sont stockés en « centièmes » (1 000 FCFA = 100000) comme le
 * veut le reste de l’application, mais le franc CFA ne comporte pas de
 * sous-unité : on n’affiche jamais de décimales.
 */
export const euros = (cents) => new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'XOF',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
}).format(Math.round((Number(cents) || 0) / 100));

export const dateFr = (value, { time = false } = {}) => {
  if (!value) return '—';
  const d = new Date(String(value).includes('T') ? value : String(value).replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(d);
};

export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

export function debounce(fn, wait = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

export function qs(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') search.set(k, v);
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

/* --------------------------------- API ----------------------------------- */
async function request(method, url, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok) {
    const error = new Error((data && data.error && data.error.message) || `Erreur ${res.status}`);
    error.status = res.status;
    error.fields = (data && data.error && data.error.fields) || null;
    throw error;
  }
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  patch: (url, body) => request('PATCH', url, body ?? {}),
  del: (url) => request('DELETE', url)
};

/* -------------------------------- Icons ---------------------------------- */
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  cart: '<path d="M2 3h2.6l1.6 11h11.8l2-11H22"/><path d="M9 3v2h9V3a2 2 0 0 0-2-2H11a2 2 0 0 0-2 2Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 0 16 0"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  chevronLeft: '<path d="m15 6-6 6 6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  star: '<path d="M12 2.5l2.95 6.05 6.55.95-4.75 4.6 1.12 6.55L12 17.4l-5.87 3.25 1.12-6.55-4.75-4.6 6.55-.95L12 2.5Z"/>',
  check: '<path d="m4.5 12.5 5 5 10-10"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.8 2.8 5.4-5.6"/>',
  shield: '<path d="M12 2.5 20 6v6c0 5-3.6 8.3-8 9.5C7.6 20.3 4 17 4 12V6l8-3.5Z"/><path d="m8.5 11.5 2.5 2.5 4.5-4.5"/>',
  truck: '<rect x="1.5" y="5" width="13" height="11" rx="1.5"/><path d="M14.5 9h3.5l3 4v3h-6.5"/><circle cx="6" cy="18.5" r="1.8"/><circle cx="17" cy="18.5" r="1.8"/>',
  refresh: '<path d="M3 12a9 9 0 1 0 4-7.4"/><path d="M3 4v4h4"/><path d="m17 4 3 3-3 3"/>',
  headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4.5" height="7" rx="2"/><rect x="17" y="13" width="4.5" height="7" rx="2"/><path d="M19 20v1.5a2 2 0 0 1-2 2h-3"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  gpu: '<rect x="2" y="7" width="20" height="9" rx="2"/><circle cx="8" cy="11.5" r="2.6"/><circle cx="15" cy="11.5" r="2.6"/><path d="M8 16v3h6v-3"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M11 16v3h2v-3M7 20h10"/>',
  laptop: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M2 17h20l-1 3H3l-1-3Z"/>',
  tower: '<rect x="6" y="2" width="12" height="20" rx="2"/><circle cx="12" cy="8" r="2"/><circle cx="12" cy="14" r="2"/><path d="M9 19h6"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h2M10 10h2M14 10h2M18 10h.1M6 14h6M14 14h4"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  tag: '<path d="M3 3h7l11 11-7 7L3 10V3Z"/><circle cx="8" cy="8" r="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  filter: '<path d="M3 6h18M6 12h12M10 18h4"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  home: '<path d="M3 11 12 3l9 8v9H3v-9Z"/><path d="M9 20v-6h6v6"/>',
  package: '<path d="M21 8v12l-3 2H6l-3-2V8l3-2 8-5 4 4 3 3Z"/><path d="M3 8h18M12 3v5M9 13h6"/>',
  creditCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  mapPin: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  store: '<path d="M3 9l2-5h14l2 5v11H3V9Z"/><path d="M3 9h18M8 20v-05h8v5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  receipt: '<path d="M5 3h14v18l-2-1-2 1-2-1-2 1-2-1-2 1-2-1V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 0 12 0"/><path d="M16 11a3 3 0 0 0 0-6"/><path d="M19 20a5 5 0 0 0-3-4.6"/>',
  logout: '<path d="M9 21H4V3h5"/><path d="M12 12h9l-3-3M21 12l-3 3"/>',
  edit: '<path d="M4 20h4L20 8l-4-4L4 16v4Z"/><path d="m14 6 4 4"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8V3M8 8l4-5 4 5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4M12 15v2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M6 3h4l2 5-6 9-3-2 3-12Z"/><path d="m9 13 5 6 5-3-3-5"/>',
  sparkles: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8-1.8 4.7-1.8-4.7-4.7-1.8 4.7-1.8L12 3Z"/><path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 6-2 7-2 9H8c0-2-2-3-2-9"/><path d="M10 20h4"/>',
  heart: '<path d="M12 20.5C8 17.5 4.5 14.2 4.5 10.2A4.1 4.1 0 0 8.6 6c1.4 0 2.6.8 3.4 2 0.8-1.2 2-2 3.4-2a4.1 4.1 0 0 0 4.1 4.2c0 4-3.5 7.3-7.5 10.3Z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="2.6"/>',
  compare: '<path d="M7 5 3 9l3 3"/><path d="M7 5l14v6M17 15l4-4-4-4"/>',
  wand: '<path d="m4 20 12-12M14 4l6 6M17 3l4 4"/>'
};

export function icon(name, cls = '') {
  const body = ICONS[name] || '';
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function stars(rating, count = 5) {
  const rounded = Math.round(Number(rating) || 0);
  return `<span class="stars" aria-label="Note ${Number(rating).toFixed(1)} sur 5">${Array.from({ length: count }, (_, i) =>
    icon('star', i < rounded ? '' : 'off').replace('<svg', `<svg fill="${i < rounded ? 'currentColor' : 'none'}"`)).join('')}</span>`;
}

/* -------------------------------- Toasts --------------------------------- */
export function toast(message, type = 'info', timeout = 4200) {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    stack.setAttribute('role', 'status');
    document.body.appendChild(stack);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === 'success' ? 'checkCircle' : type === 'error' ? 'bell' : 'sparkles')}<div>${esc(message)}</div>`;
  stack.appendChild(el);
  const remove = () => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 220);
  };
  el.addEventListener('click', remove);
  setTimeout(remove, timeout);
}

/* -------------------------------- Header --------------------------------- */
const LOGO = `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><defs><linearGradient id="lg-${Math.random().toString(36).slice(2, 7)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset="1" stop-color="#7c6cff"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="#0b1424" stroke="#22314d"/><path d="M14 35V15l20 18V15" stroke="url(#lg-a)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="#5b93ff"/><circle cx="34" cy="14" r="2.6" fill="#22d3ee"/></svg>`;

const NAV = [
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/catalogue?category=ordinateurs-portables', label: 'Portables' },
  { href: '/catalogue?category=pc-de-bureau', label: 'Bureau' },
  { href: '/catalogue?category=stations-de-travail', label: 'Pro' },
  { href: '/configurateur', label: 'Configurateur' },
  { href: '/suivi', label: 'Suivi de commande' }
];

export function userInitials(user) {
  if (!user) return '';
  return `${(user.firstName || '')[0] || ''}${(user.lastName || '')[0] || ''}`.toUpperCase() || user.email[0].toUpperCase();
}

export function renderHeader(user, cartCount) {
  const active = (href) => {
    const [path] = href.split('?');
    return location.pathname === path && (href.includes('?') ? location.search.includes(href.split('?')[1]) : true) ? ' active' : '';
  };
  const html = `
  <div class="container header-inner">
    <a class="logo" href="/" aria-label="NextecStore, accueil">
      ${LOGO}
      <span>Nextec<b>Store</b></span>
    </a>
    <nav class="main-nav" aria-label="Navigation principale">
      ${NAV.map((n) => `<a href="${n.href}" class="${active(n.href).trim()}">${n.label}</a>`).join('')}
    </nav>
    <form class="header-search" role="search" action="/catalogue" method="get">
      <input type="search" name="q" placeholder="Rechercher un produit…" aria-label="Rechercher" value="${esc(location.pathname === '/catalogue' ? new URLSearchParams(location.search).get('q') || '' : '')}">
      <button type="submit" aria-label="Lancer la recherche">${icon('search')}</button>
    </form>
    <div class="header-actions">
      <button class="btn btn-icon btn-ghost nav-toggle" type="button" aria-label="Ouvrir le menu" data-menu-toggle>${icon('menu')}</button>
      <a class="btn btn-icon btn-ghost" href="${user ? '/compte' : '/connexion'}" aria-label="${user ? 'Mon compte' : 'Se connecter'}" title="${user ? user.firstName : 'Connexion'}">
        ${user ? `<span class="avatar-btn">${esc(userInitials(user))}</span>` : icon('user')}
      </a>
      <a class="btn btn-icon btn-ghost cart-link" href="/panier" aria-label="Panier" title="Panier">
        ${icon('cart')}
        <span class="cart-count" data-cart-count data-count="${cartCount || 0}">${cartCount || 0}</span>
      </a>
      <a class="btn btn-primary btn-sm" href="/configurateur">${icon('wand')} Sur mesure</a>
    </div>
  </div>
  <div class="mobile-menu" id="mobileMenu">
    ${NAV.map((n) => `<a href="${n.href}">${n.label}</a>`).join('')}
    <a href="${user ? '/compte' : '/connexion'}">${user ? 'Mon compte' : 'Se connecter'}</a>
    ${user && user.role === 'admin' ? '<a href="/admin">Administration</a>' : ''}
  </div>`;
  return html;
}

function mountHeader(user, cartCount) {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  header.innerHTML = renderHeader(user, cartCount);
  const toggle = header.querySelector('[data-menu-toggle]');
  const menu = header.querySelector('#mobileMenu');
  toggle?.addEventListener('click', () => menu.classList.toggle('open'));
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Le champ de recherche de l’en-tête met à jour le catalogue sans recharger
  // (le formulaire reste utilisable sans JavaScript via action="/catalogue").
  const search = header.querySelector('.header-search');
  if (search && location.pathname === '/catalogue') {
    search.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = document.getElementById('searchInput');
      const value = search.querySelector('input').value.trim();
      if (!input) { location.href = `/catalogue${value ? `?q=${encodeURIComponent(value)}` : ''}`; return; }
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

export function setCartCount(count) {
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = count;
    el.dataset.count = count;
  });
}

/* -------------------------------- Footer --------------------------------- */
const FOOTER = `
  <div class="container">
    <div class="footer-grid">
      <div>
        <a class="logo" href="/">${LOGO}<span>Nextec<b>Store</b></span></a>
        <p class="muted" style="margin-top:.8rem;max-width:32ch;font-size:.9rem">Spécialiste des ordinateurs Dell, HP et Lenovo : portables, PC de bureau et stations de travail, configurés et garantis par nos techniciens.</p>
        <div class="social" style="margin-top:1rem">
          <a href="/contact" aria-label="Newsletter">${icon('mail')}</a>
          <a href="/contact" aria-label="Discord">${icon('headset')}</a>
          <a href="/contact" aria-label="YouTube">${icon('eye')}</a>
          <a href="/contact" aria-label="Instagram">${icon('heart')}</a>
        </div>
      </div>
      <div>
        <h4>Boutique</h4>
        <ul>
          <li><a href="/catalogue">Tous les produits</a></li>
          <li><a href="/catalogue?category=ordinateurs-portables">Ordinateurs portables</a></li>
          <li><a href="/catalogue?category=portables-pro">Portables professionnels</a></li>
          <li><a href="/catalogue?category=pc-de-bureau">PC de bureau &amp; tout-en-un</a></li>
          <li><a href="/catalogue?category=stations-de-travail">Stations de travail</a></li>
          <li><a href="/configurateur">Configurateur sur mesure</a></li>
        </ul>
      </div>
      <div>
        <h4>Aide</h4>
        <ul>
          <li><a href="/suivi">Suivi de commande</a></li>
          <li><a href="/compte">Mon compte</a></li>
          <li><a href="/cgv">CGV</a></li>
          <li><a href="/mentions-legales">Mentions légales</a></li>
          <li><a href="/contact">Contact &amp; SAV</a></li>
        </ul>
      </div>
      <div>
        <h4>Newsletter</h4>
        <p class="muted" style="font-size:.88rem">Offres exclusives et nouveautés, une fois par mois.</p>
        <form class="newsletter-form" data-newsletter>
          <input class="input" type="email" name="email" placeholder="Votre e-mail" required aria-label="Adresse e-mail">
          <button class="btn btn-primary" type="submit">${icon('arrowRight')}</button>
        </form>
        <div class="stack footer-coords" style="gap:.4rem;margin-top:1rem;font-size:.82rem;color:var(--text-dim)">
          <span>${icon('mapPin')} Plateau, rue du Commerce — Abidjan, Côte d’Ivoire</span>
          <span>${icon('phone')} +225 07 08 09 10 11 — 9h-19h</span>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${new Date().getFullYear()} NextecStore — Démonstration pédagogique. Aucun paiement réel.</span>
      <span>Paiement sécurisé · Livraison suivie · Garantie 2 à 3 ans</span>
    </div>
  </div>`;

function mountFooter() {
  const footer = document.querySelector('[data-footer]');
  if (footer) footer.innerHTML = FOOTER;
  document.querySelectorAll('[data-newsletter]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = form.querySelector('input[type="email"]').value;
      try {
        const res = await api.post('/api/newsletter', { email });
        toast(res.message || 'Inscription confirmée !', 'success');
        form.reset();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

/* ------------------------------ Site chrome ------------------------------ */
export const state = { user: null, cart: null, bootstrap: null };

export async function mountChrome() {
  try {
    const data = await api.get('/api/bootstrap');
    state.bootstrap = data;
    state.user = data.user;
    mountHeader(data.user, data.cartCount);
  } catch {
    mountHeader(null, 0);
  }
  mountFooter();
  mountTheme();
  revealOnScroll();
}

function mountTheme() {
  const saved = localStorage.getItem('nvt-theme');
  if (saved) document.documentElement.dataset.theme = saved;
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('nvt-theme', next);
    });
  });
}

export function revealOnScroll() {
  const items = document.querySelectorAll('.reveal:not(.visible)');
  if (!items.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -40px 0px' });
  // Filet de sécurité : un élément réduit ne doit jamais rester invisible.
  setTimeout(() => items.forEach((el) => {
    const box = el.getBoundingClientRect();
    if (box.height < 2 || box.width < 2) el.classList.add('visible');
  }), 700);
  items.forEach((el) => observer.observe(el));
}

/* --------------------------------- Cart ---------------------------------- */
export async function fetchCart() {
  const cart = await api.get('/api/cart');
  state.cart = cart;
  setCartCount(cart.count);
  return cart;
}

export async function addToCart(productId, quantity = 1, redirect = false) {
  const cart = await api.post('/api/cart/items', { productId, quantity });
  state.cart = cart;
  setCartCount(cart.count);
  toast('Produit ajouté au panier.', 'success');
  if (redirect) location.href = '/panier';
  return cart;
}

/* ------------------------------- Product UI ------------------------------ */
export function productCard(p, { compact = false } = {}) {
  const discount = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const stockLabel = p.stock <= 0
    ? '<span class="badge badge-danger">Rupture</span>'
    : p.stock <= 5 ? `<span class="badge badge-warning">Plus que ${p.stock}</span>` : '';
  return `
  <article class="product-card reveal" data-product-card>
    <a class="product-media" href="/produit/${esc(p.slug)}" aria-label="${esc(p.name)}">
      <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="800" height="600">
      <div class="product-flags">
        ${p.isNew ? '<span class="badge badge-new">Nouveau</span>' : ''}
        ${p.isFeatured && !p.isNew ? '<span class="badge badge-primary">Best-seller</span>' : ''}
        ${discount ? `<span class="badge badge-promo">-${discount}%</span>` : ''}
      </div>
    </a>
    <div class="product-body">
      <span class="product-brand">${esc(p.brand.name)} · ${esc(p.category.name)}</span>
      <h3 class="product-name"><a href="/produit/${esc(p.slug)}">${esc(p.name)}</a></h3>
      ${compact ? '' : `<p class="product-short">${esc(p.short)}</p>`}
      <div class="product-meta">
        <span class="rating">${icon('star')}<b>${Number(p.rating).toFixed(1)}</b><span class="dim">(${p.reviewCount})</span></span>
        ${stockLabel || `<span>${esc(p.sku)}</span>`}
      </div>
      <div class="product-price-row">
        <span class="price">${euros(p.price)}</span>
        ${p.oldPrice ? `<span class="price-old">${euros(p.oldPrice)}</span>` : ''}
      </div>
      <div class="product-actions">
        <a class="btn btn-sm btn-ghost" href="/produit/${esc(p.slug)}">Détails</a>
        <button class="btn btn-sm btn-primary" type="button" data-add-to-cart="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>${icon('cart')} Ajouter</button>
      </div>
    </div>
  </article>`;
}

export function bindProductCards(root = document) {
  root.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', async (event) => {
      event.preventDefault();
      const id = Number(btn.dataset.addToCart);
      btn.classList.add('is-disabled');
      const label = btn.innerHTML;
      btn.innerHTML = '<span class="spinner"></span> Ajout…';
      try {
        await addToCart(id, 1);
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        btn.innerHTML = label;
        btn.classList.remove('is-disabled');
      }
    });
  });
}

export function renderProducts(target, items, options) {
  target.innerHTML = items.map((p) => productCard(p, options)).join('');
  bindProductCards(target);
  revealOnScroll();
}

/* ------------------------------ Form helpers ----------------------------- */
export function showFieldErrors(form, fields) {
  form.querySelectorAll('[data-error]').forEach((el) => { el.textContent = ''; });
  Object.entries(fields || {}).forEach(([name, message]) => {
    const el = form.querySelector(`[data-error="${name}"]`);
    if (el) el.textContent = message;
    const input = form.querySelector(`[name="${name}"]`);
    if (input) input.setAttribute('aria-invalid', 'true');
  });
}

export function clearFieldErrors(form) {
  form.querySelectorAll('[data-error]').forEach((el) => { el.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
}

export function priceTier(total) {
  if (total >= 2000000) return 'Extrême';
  if (total >= 1000000) return 'Haut de gamme';
  if (total >= 550000) return 'Performant';
  return 'Équilibré';
}

export { ICONS, LOGO };
