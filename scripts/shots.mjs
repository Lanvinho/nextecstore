/**
 * Captures d’écran multi-formats (desktop / mobile) pour vérification visuelle.
 * Usage : node scripts/shots.mjs [largeur] [hauteur] [préfixe]
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , widthArg = '1440', heightArg = '1000', prefix = 'shot'] = process.argv;
const width = Number(widthArg);
const height = Number(heightArg);
const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = path.join(os.tmpdir(), 'nvt-shots');
fs.mkdirSync(OUT, { recursive: true });

const PAGES = process.env.PAGES ? JSON.parse(process.env.PAGES) : [
  ['accueil', '/'],
  ['catalogue', '/catalogue'],
  ['produit', '/produit/hp-spectre-x360-14'],
  ['configurateur', '/configurateur'],
  ['panier', '/panier'],
  ['commande', '/commande'],
  ['connexion', '/connexion'],
  ['contact', '/contact']
];

const port = 9800 + Math.floor(Math.random() * 150);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'nvt-shots-'));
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
const errors = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });

for (const [name, url] of PAGES) {
  await send('Page.navigate', { url: BASE + url });
  await sleep(3000);
  // Défilement complet : déclenche les animations d’apparition avant la capture.
  await send('Runtime.evaluate', {
    expression: `new Promise((resolve) => {
      let y = 0;
      const step = () => {
        y += Math.round(window.innerHeight * 0.7);
        window.scrollTo(0, y);
        if (y < document.body.scrollHeight) setTimeout(step, 150);
        else { window.scrollTo(0, 0); setTimeout(() => {
          // Deux sections de photos/stories vides restent voilées : on les finalise.
          document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
          resolve();
        }, 900); }
      };
      step();
    })`,
    awaitPromise: true
  });
  await sleep(600);
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  const file = path.join(OUT, `${prefix}-${name}.png`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  const info = await send('Runtime.evaluate', {
    expression: '({ h: document.body.scrollHeight, overflow: document.documentElement.scrollWidth - window.innerWidth })',
    returnByValue: true
  });
  console.log(`${name.padEnd(14)} ${info.result.value.h}px de haut · débordement ${info.result.value.overflow}px → ${file}`);
}

if (errors.length) console.log('Erreurs JS :\n' + errors.join('\n'));
ws.close();
child.kill();
await sleep(300);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
process.exit(0);
