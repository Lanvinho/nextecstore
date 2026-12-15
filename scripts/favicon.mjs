/**
 * Génère les favicons PNG de NextecStore (Edge n’affiche pas les favicons SVG).
 * Usage : node scripts/favicon.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'assets');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset="1" stop-color="#7c6cff"/></linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="#0b1424"/>
  <rect x="2" y="2" width="60" height="60" rx="14" fill="none" stroke="#22314d" stroke-width="2"/>
  <path d="M19 45V19l26 26V19" fill="none" stroke="url(#g)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="45" cy="19" r="4" fill="#22d3ee"/>
</svg>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const port = 9790;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-'));
const child = spawn(EDGE, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

let page;
for (let i = 0; i < 100 && !page; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    page = list.find((t) => t.type === 'page');
  } catch {
    /* Edge démarre encore */
  }
  if (!page) await sleep(200);
}
if (!page) throw new Error('Impossible de joindre Edge en mode headless.');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) => new Promise((r) => {
  const i = ++id;
  pending.set(i, r);
  ws.send(JSON.stringify({ id: i, method, params }));
});

await send('Page.enable');
await send('Page.navigate', { url: 'data:text/html,<body style="margin:0;background:transparent"></body>' });
await sleep(500);

for (const size of [64, 192, 512]) {
  await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
  const res = await send('Runtime.evaluate', {
    expression: `new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = c.height = ${size};
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, ${size}, ${size});
        ctx.drawImage(img, 0, 0, ${size}, ${size});
        resolve(c.toDataURL('image/png').split(',')[1]);
      };
      img.onerror = () => resolve('ERREUR');
      img.src = 'data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}';
    })`,
    awaitPromise: true,
    returnByValue: true
  });
  const data = res.result?.result?.value;
  if (!data || data === 'ERREUR') throw new Error(`Rendu impossible pour ${size}px`);
  const name = size === 64 ? 'favicon-64.png' : `icon-${size}.png`;
  fs.writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64'));
  console.log(`✓ ${name} (${size}×${size})`);
}

ws.close();
child.kill();
process.exit(0);
