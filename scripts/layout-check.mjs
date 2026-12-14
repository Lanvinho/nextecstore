/** Vérifications de mise en page (sans capture) : largeurs mesurées dans le DOM.
 * Usage : node scripts/layout-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = process.argv[2] || process.env.BASE_URL || 'http://127.0.0.1:3000';
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const port = 9700 + Math.floor(Math.random() * 90);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'nvt-layout-'));
const child = spawn(EDGE, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let page;
for (let i = 0; i < 90; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    page = list.find((t) => t.type === 'page');
    if (page) break;
  } catch { /* attente */ }
  await sleep(200);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

const probe = async (url, expression, width = 1440, height = 1000) => {
  // Rechargement forcé : évite de mesurer une page mise en cache.
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
  await send('Page.navigate', { url: base + url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now() });
  await sleep(2600);
  const res = await send('Runtime.evaluate', { expression, returnByValue: true });
  return res.result?.value;
};

await send('Runtime.enable');
await send('Page.enable');

const catalogue = await probe('/catalogue', `(() => {
  const first = document.querySelector('#productGrid .product-card');
  const style = getComputedStyle(document.querySelector('#productGrid')).gridTemplateColumns;
  return { colonnes: style.split(' ').length, largeurCarte: Math.round(first.getBoundingClientRect().width), cards: document.querySelectorAll('#productGrid .product-card').length };
})()`);
console.log('Catalogue 1440px :', JSON.stringify(catalogue));

const home = await probe('/', `(() => {
  const hero = document.querySelector('.hero-copy');
  const visual = document.querySelector('.hero-visual');
  const firstCard = document.querySelector('#featuredGrid .product-card');
  return { heroCopie: Math.round(hero.getBoundingClientRect().width), visuel: Math.round(visual.getBoundingClientRect().width), carte: Math.round(firstCard.getBoundingClientRect().width) };
})()`);
console.log('Accueil 1440px   :', JSON.stringify(home));

const mobileCatalogue = await probe('/catalogue', `(() => {
  const style = getComputedStyle(document.querySelector('#productGrid')).gridTemplateColumns;
  return { colonnes: style.split(' ').length, overflow: document.documentElement.scrollWidth - window.innerWidth, burger: !!document.querySelector('[data-menu-toggle]') };
})()`, 390, 844);
console.log('Catalogue 390px  :', JSON.stringify(mobileCatalogue));

const mobileHome = await probe('/', `(() => {
  const order = [...document.querySelector('.hero').children[0].children].map((el) => el.className.split(' ')[0]);
  return { ordre: order, overflow: document.documentElement.scrollWidth - window.innerWidth };
})()`, 390, 844);
console.log('Accueil 390px    :', JSON.stringify(mobileHome));

ws.close();
child.kill();
await sleep(200);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
process.exit(0);
