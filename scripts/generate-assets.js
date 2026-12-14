import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from '../server/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const MEDIA = path.join(PUBLIC, 'media');

const { db } = openDatabase(path.join(ROOT, 'data', 'novatech.db'));

const ACCENTS = ['#4f8cff', '#7c6cff', '#38bdf8', '#a78bfa', '#22d3ee', '#f472b6'];
const ACCENTS_SOFT = ['#93c5fd', '#c4b5fd', '#7dd3fc', '#ddd6fe', '#a5f3fc', '#fbcfe8'];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function esc(s) {
  return String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
}

const FIT = {
  laptop: '<g transform="translate(400 285) scale(1.42) translate(-400 -268)">',
  tower: '<g transform="translate(400 282) scale(1.36) translate(-400 -278)">',
  monitor: '<g transform="translate(400 282) scale(1.3) translate(-400 -287)">',
  gpu: '<g transform="translate(400 290) scale(1.58) translate(-400 -304)">',
  cpu: '<g transform="translate(400 300) scale(1.62) translate(-400 -300)">',
  ram: '<g transform="translate(400 290) scale(1.32) translate(-400 -313)">',
  ssd: '<g transform="translate(400 292) scale(1.5) translate(-400 -300)">',
  psu: '<g transform="translate(400 290) scale(1.42) translate(-400 -300)">',
  mouse: '<g transform="translate(400 290) scale(1.5) translate(-400 -302)">',
  keyboard: '<g transform="translate(400 300) scale(1.48) translate(-400 -300)">',
  headset: '<g transform="translate(400 290) scale(1.55) translate(-400 -300)">'
};

function wrap(kind, art) {
  const seed = globalThis.__seed ?? 0;
  const shadows = { laptop: 500, tower: 500, monitor: 498, psu: 476, keyboard: 470, mouse: 470, headset: 452, gpu: 420, ssd: 420, ram: 420, cpu: 440 };
  const cy = shadows[kind] ?? 480;
  const shadow = `<ellipse cx="400" cy="${cy}" rx="${kind === 'gpu' || kind === 'ssd' ? 230 : 190}" ry="22" fill="#000" opacity=".5" filter="url(#sh${seed})"/>`;
  return `${shadow}${FIT[kind] || ''}${art}</g>`;
}

function frame(seed, accent, content, { ratio = '800 600', bgShift = 0 } = {}) {
  const id = `g${seed}`;
  const angle = 35 + (seed % 60);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ratio.replace(' ', ' ')}" role="img" aria-hidden="true">
  <defs>
    <linearGradient id="bg${id}" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${angle} .5 .5)">
      <stop offset="0" stop-color="#070c16"/>
      <stop offset=".55" stop-color="#0b1424"/>
      <stop offset="1" stop-color="#101d33"/>
    </linearGradient>
    <radialGradient id="halo${id}" cx=".72" cy=".18" r=".85">
      <stop offset="0" stop-color="${accent}" stop-opacity=".32"/>
      <stop offset=".45" stop-color="${accent}" stop-opacity=".08"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="metal${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3c4c66"/>
      <stop offset=".35" stop-color="#1a2538"/>
      <stop offset=".7" stop-color="#2a3850"/>
      <stop offset="1" stop-color="#111a2b"/>
    </linearGradient>
    <linearGradient id="screen${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${accent}" stop-opacity=".95"/>
      <stop offset=".5" stop-color="#0f1e3a"/>
      <stop offset="1" stop-color="#070d18"/>
    </linearGradient>
    <linearGradient id="gloss${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".22"/>
      <stop offset=".5" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="spec${id}" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${accent}" stop-opacity=".9"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <filter id="blur${id}" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
    <filter id="soft${id}" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8"/>
    </filter>
    <pattern id="grid${id}" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="#ffffff" stroke-opacity=".035"/>
    </pattern>
  </defs>
  <rect width="800" height="600" fill="url(#bg${id})"/>
  <rect width="800" height="600" fill="url(#grid${id})"/>
  <rect width="800" height="600" fill="url(#halo${id})"/>
  ${content}
</svg>`;
}

/* ------------------------------ Illustrations ----------------------------- */

function laptop(seed, accent) {
  const w = 470;
  const x = 165;
  return `
  <g>
    <rect x="${x - 6}" y="92" width="${w + 12}" height="304" rx="20" fill="#0a1220" stroke="#2b3b55" stroke-width="2"/>
    <rect x="${x}" y="104" width="${w}" height="278" rx="14" fill="#050a12"/>
    <rect x="${x + 14}" y="118" width="${w - 28}" height="250" rx="8" fill="url(#screen${seed})"/>
    <g clip-path="none">
      <circle cx="${x + w - 90}" cy="170" r="120" fill="${accent}" opacity=".25" filter="url(#blur${seed})"/>
      <circle cx="${x + 110}" cy="330" r="90" fill="#22d3ee" opacity=".18" filter="url(#blur${seed})"/>
      <path d="M${x + 30} 330 Q ${x + 170} 180 ${x + w - 40} 350" stroke="#ffffff" stroke-opacity=".25" fill="none" stroke-width="2"/>
      <path d="M${x + 30} 300 Q ${x + 190} 160 ${x + w - 40} 315" stroke="#ffffff" stroke-opacity=".12" fill="none" stroke-width="1.5"/>
      <text x="${x + 46}" y="${x + 190}" fill="#ffffff" fill-opacity=".82" font-family="Segoe UI, sans-serif" font-size="13" letter-spacing="6" font-weight="600">NOVATECH</text>
      <text x="${x + 46}" y="${x + 225}" fill="#ffffff" fill-opacity=".5" font-family="Segoe UI, sans-serif" font-size="11" letter-spacing="2">PERFORMANCE SERIES</text>
    </g>
    <rect x="${x + 14}" y="118" width="${w - 28}" height="250" rx="8" fill="url(#gloss${seed})" opacity=".5"/>
    <path d="M${x - 34} 396 L${x + 40} 396 L${x + 34} 388 L${x + w - 34} 388 L${x + w - 40} 396 L${x + w + 34} 396 L${x + w + 26} 424 Q ${x + w + 20} 432 ${x + w - 10} 432 L${x + 10} 432 Q ${x - 20} 432 ${x - 26} 424 Z" fill="url(#metal${seed})" stroke="#3b4d69" stroke-width="1.2"/>
    <path d="M${x + 42} 400 L${x + w - 42} 400 L${x + w - 48} 414 L${x + 48} 414 Z" fill="#0a111c" opacity=".8"/>
    ${Array.from({ length: 30 }).map((_, i) => {
      const col = i % 10;
      const row = Math.floor(i / 10);
      return `<rect x="${x + 56 + col * 36}" y="${401 + row * 7}" width="28" height="4" rx="1.5" fill="#ffffff" opacity="${0.1 + (row % 2) * 0.04}"/>`;
    }).join('')}
    <rect x="${x + w / 2 - 44}" y="421" width="88" height="4" rx="2" fill="#ffffff" opacity=".16"/>
    <circle cx="${x + w - 20}" cy="106" r="2" fill="${accent}"/>
  </g>`;
}

function tower(seed, accent, { label = 'NOVATECH', rgb = true } = {}) {
  return `
  <g>
    <path d="M286 96 L514 96 L514 460 L286 460 Z" fill="url(#metal${seed})" stroke="#40536f" stroke-width="1.6"/>
    <path d="M286 96 L286 460 L262 436 L262 120 Z" fill="#0d1626" stroke="#2c3d57" stroke-width="1.2"/>
    <path d="M514 96 L538 120 L538 436 L514 460 Z" fill="#131f33" stroke="#2c3d57" stroke-width="1.2"/>
    <rect x="300" y="112" width="200" height="332" rx="6" fill="#060b13" stroke="#2a3a52"/>
    <rect x="306" y="118" width="188" height="320" rx="4" fill="url(#screen${seed})" opacity=".28"/>
    <g opacity=".9">
      ${[0, 1, 2].map((i) => `
        <circle cx="346" cy="${176 + i * 82}" r="27" fill="#0a1320" stroke="${accent}" stroke-opacity=".55"/>
        <circle cx="346" cy="${176 + i * 82}" r="19" fill="${accent}" opacity="${rgb ? 0.35 : 0.18}"/>
        <circle cx="346" cy="${176 + i * 82}" r="19" fill="url(#spec${seed})" opacity=".55"/>
        <path d="M346 ${176 + i * 82} l0 -18 M346 ${176 + i * 82} l16 9 M346 ${176 + i * 82} l-16 9" stroke="#dbeafe" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>
      `).join('')}
    </g>
    <rect x="398" y="132" width="84" height="120" rx="6" fill="${accent}" opacity=".14" stroke="${accent}" stroke-opacity=".35"/>
    <path d="M412 146 h56 M412 160 h56 M412 174 h40" stroke="#bfdbfe" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
    <circle cx="470" cy="222" r="10" fill="${accent}" opacity=".55"/>
    <text x="398" y="292" fill="#dbeafe" fill-opacity=".5" font-family="Segoe UI, sans-serif" font-size="11" letter-spacing="3">${esc(label)}</text>
    <rect x="398" y="306" width="84" height="8" rx="4" fill="#ffffff" opacity=".08"/>
    <rect x="398" y="306" width="58" height="8" rx="4" fill="${accent}" opacity=".65"/>
    <path d="M300 428 h200" stroke="#ffffff" stroke-opacity=".08"/>
    <g stroke="#7f93b0" stroke-opacity=".35" stroke-width="1.4">
      <path d="M318 112 v-8 M360 112 v-8 M402 112 v-8 M444 112 v-8"/>
    </g>
    ${rgb ? `<rect x="262" y="150" width="6" height="260" fill="${accent}" opacity=".35" filter="url(#soft${seed})"/>` : ''}
  </g>`;
}

function monitor(seed, accent, { w = 480 } = {}) {
  const x = 400 - w / 2;
  return `
  <g>
    <rect x="${x}" y="90" width="${w}" height="290" rx="12" fill="#0b1322" stroke="#33445f" stroke-width="2"/>
    <rect x="${x + 12}" y="102" width="${w - 24}" height="254" rx="4" fill="url(#screen${seed})"/>
    <circle cx="${x + w - 110}" cy="150" r="120" fill="${accent}" opacity=".22" filter="url(#blur${seed})"/>
    <path d="M${x + 20} 300 Q ${x + 150} 120 ${x + w - 20} 260" stroke="#ffffff" stroke-opacity=".3" fill="none" stroke-width="2.4"/>
    <path d="M${x + 20} 330 Q ${x + 180} 190 ${x + w - 20} 300" stroke="#ffffff" stroke-opacity=".12" fill="none" stroke-width="1.6"/>
    <text x="${x + 40}" y="${x + 60}" fill="#fff" fill-opacity=".55" font-family="Segoe UI, sans-serif" font-size="12" letter-spacing="4">NOVATECH DISPLAY</text>
    <rect x="${x + 12}" y="102" width="${w - 24}" height="254" rx="4" fill="url(#gloss${seed})" opacity=".4"/>
    <path d="M${x + w / 2 - 26} 380 L${x + w / 2 + 26} 380 L${x + w / 2 + 34} 466 L${x + w / 2 - 34} 466 Z" fill="url(#metal${seed})" stroke="#374963" stroke-width="1.2"/>
    <path d="M${x + w / 2 - 90} 470 Q ${x + w / 2} 456 ${x + w / 2 + 90} 470 L${x + w / 2 + 74} 484 L${x + w / 2 - 74} 484 Z" fill="#1a2638" stroke="#364863"/>
    <circle cx="${x + w / 2}" cy="376" r="3" fill="${accent}"/>
  </g>`;
}

function gpu(seed, accent) {
  return `
  <g transform="translate(0 6)">
    <rect x="128" y="238" width="544" height="132" rx="14" fill="url(#metal${seed})" stroke="#40536f" stroke-width="1.6"/>
    <rect x="128" y="238" width="544" height="20" rx="10" fill="#0c1524" opacity=".8"/>
    ${[0, 1, 2].map((i) => `
      <circle cx="${218 + i * 172}" cy="306" r="52" fill="#0a1320" stroke="${accent}" stroke-opacity=".35" stroke-width="2"/>
      <circle cx="${218 + i * 172}" cy="306" r="42" fill="none" stroke="#4b5f7c" stroke-width="1.2"/>
      ${Array.from({ length: 9 }).map((_, k) => `<path d="M${218 + i * 172} 306 L${218 + i * 172 + Math.cos((k / 9) * Math.PI * 2) * 40} ${306 + Math.sin((k / 9) * Math.PI * 2) * 40}" stroke="#93a9c6" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`).join('')}
      <circle cx="${218 + i * 172}" cy="306" r="12" fill="${accent}" opacity=".8"/>
    `).join('')}
    <path d="M140 250 L660 250" stroke="${accent}" stroke-opacity=".6" stroke-width="2"/>
    <rect x="480" y="266" width="150" height="16" rx="8" fill="#ffffff" opacity=".07"/>
    <rect x="480" y="266" width="96" height="16" rx="8" fill="${accent}" opacity=".55"/>
    <path d="M128 350 L672 350 L672 370 L128 370 Z" fill="#0a1220"/>
    <path d="M300 370 v20 h96 v-20" fill="#1b2a40" stroke="#3a4d68"/>
    <g fill="#c8a24a" opacity=".9">
      ${Array.from({ length: 10 }).map((_, i) => `<rect x="${316 + i * 7}" y="374" width="4" height="12" rx="1"/>`).join('')}
    </g>
    <text x="560" y="300" fill="#dbeafe" fill-opacity=".35" font-family="Segoe UI, sans-serif" font-size="10" letter-spacing="2">GEFORCE</text>
  </g>`;
}

function cpu(seed, accent) {
  return `
  <g transform="translate(400 300)">
    <rect x="-116" y="-116" width="232" height="232" rx="18" fill="#0b1523" stroke="#3a4e6b" stroke-width="2"/>
    <rect x="-96" y="-96" width="192" height="192" rx="12" fill="url(#metal${seed})"/>
    <rect x="-78" y="-78" width="156" height="156" rx="8" fill="${accent}" opacity=".18"/>
    <rect x="-78" y="-78" width="156" height="156" rx="8" fill="none" stroke="${accent}" stroke-opacity=".45"/>
    <text x="0" y="-6" text-anchor="middle" fill="#e2eaff" font-family="Segoe UI, sans-serif" font-size="26" font-weight="700" letter-spacing="2">NOVA</text>
    <text x="0" y="20" text-anchor="middle" fill="#a9c1e6" font-family="Segoe UI, sans-serif" font-size="11" letter-spacing="4">PROCESSOR</text>
    <circle cx="0" cy="52" r="14" fill="none" stroke="${accent}" stroke-opacity=".55" stroke-width="1.5"/>
    <path d="M-6 52 l4 4 l8 -9" stroke="${accent}" fill="none" stroke-width="2"/>
    ${Array.from({ length: 26 }).map((_, i) => {
      const t = -104 + i * 8.3;
      return `<rect x="${t}" y="-126" width="4" height="10" fill="#8a9db8" opacity=".7"/><rect x="${t}" y="116" width="4" height="10" fill="#8a9db8" opacity=".7"/><rect x="-126" y="${t}" width="10" height="4" fill="#8a9db8" opacity=".7"/><rect x="116" y="${t}" width="10" height="4" fill="#8a9db8" opacity=".7"/>`;
    }).join('')}
  </g>`;
}

function ram(seed, accent) {
  const stick = (dx, dy) => `
    <g transform="translate(${dx} ${dy}) rotate(-8)">
      <rect x="0" y="0" width="330" height="96" rx="8" fill="url(#metal${seed})" stroke="#465a77"/>
      <path d="M0 14 L330 14" stroke="${accent}" stroke-opacity=".6" stroke-width="2"/>
      <rect x="24" y="26" width="282" height="20" rx="4" fill="#ffffff" opacity=".06"/>
      ${Array.from({ length: 22 }).map((_, i) => `<rect x="${28 + i * 12}" y="52" width="7" height="18" rx="2" fill="${accent}" opacity="${0.2 + (i % 4) * 0.12}"/>`).join('')}
      <text x="24" y="88" fill="#dbeafe" fill-opacity=".45" font-family="Segoe UI, sans-serif" font-size="10" letter-spacing="3">NOVATECH DDR5</text>
      <path d="M0 96 h330 l-8 10 H8 Z" fill="#0a1320"/>
    </g>`;
  return `<g>${stick(210, 200)}${stick(240, 330)}</g>`;
}

function ssd(seed, accent) {
  return `
  <g transform="translate(400 300) rotate(-12)">
    <rect x="-230" y="-70" width="460" height="140" rx="8" fill="#0e1a2b" stroke="#3a4d68"/>
    <rect x="-220" y="-58" width="330" height="116" rx="4" fill="#132238"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${-200 + i * 78}" y="-36" width="62" height="72" rx="4" fill="#0a1320" stroke="#31445f"/><rect x="${-190 + i * 78}" y="-26" width="42" height="52" rx="2" fill="${accent}" opacity=".18"/>`).join('')}
    <rect x="120" y="-58" width="40" height="116" rx="4" fill="#182a44"/>
    <text x="-208" y="58" fill="#dbeafe" fill-opacity=".35" font-family="Segoe UI, sans-serif" font-size="9" letter-spacing="2">NVMe PCIe 4.0</text>
    <path d="M-220 -70 v140 M-190 -70 v140 M250 -70 v140" stroke="#7d8fa9" stroke-opacity=".3"/>
    <path d="M240 -30 h26 v12 h-26" fill="#c8a24a" opacity=".9"/>
    <g fill="#c8a24a" opacity=".9">${Array.from({ length: 8 }).map((_, i) => `<rect x="${236 + i * 4}" y="16" width="3" height="8"/>`).join('')}</g>
  </g>`;
}

function psu(seed, accent) {
  return `
  <g>
    <rect x="236" y="150" width="328" height="300" rx="12" fill="url(#metal${seed})" stroke="#40536f" stroke-width="1.6"/>
    <path d="M236 176 h328" stroke="#0a1220" stroke-width="20" opacity=".6"/>
    <circle cx="400" cy="316" r="98" fill="#0a1320" stroke="${accent}" stroke-opacity=".35" stroke-width="2"/>
    <circle cx="400" cy="316" r="84" fill="none" stroke="#4c607d" stroke-width="1.4" stroke-dasharray="2 6"/>
    ${Array.from({ length: 8 }).map((_, i) => `<path d="M400 316 Q ${400 + Math.cos((i / 8) * Math.PI * 2) * 60} ${316 + Math.sin((i / 8) * Math.PI * 2) * 60} ${400 + Math.cos((i / 8) * Math.PI * 2 + 0.5) * 80} ${316 + Math.sin((i / 8) * Math.PI * 2 + 0.5) * 80}" stroke="#c4d4e8" stroke-opacity=".28" fill="none" stroke-width="6"/>`).join('')}
    <circle cx="400" cy="316" r="20" fill="${accent}" opacity=".4"/>
    <text x="400" y="206" text-anchor="middle" fill="#dbeafe" fill-opacity=".6" font-family="Segoe UI, sans-serif" font-size="13" letter-spacing="5" font-weight="600">NOVATECH</text>
    <text x="400" y="228" text-anchor="middle" fill="${accent}" fill-opacity=".7" font-family="Segoe UI, sans-serif" font-size="11" letter-spacing="3">80+ GOLD</text>
    <rect x="270" y="420" width="260" height="12" rx="6" fill="#ffffff" opacity=".06"/>
  </g>`;
}

function mouse(seed, accent) {
  return `
  <g transform="translate(400 300)">
    <path d="M-92 -120 Q 0 -168 92 -120 Q 138 -40 116 70 Q 92 172 0 172 Q -92 172 -116 70 Q -138 -40 -92 -120 Z" fill="url(#metal${seed})" stroke="#40536f" stroke-width="2"/>
    <path d="M0 -150 L0 44" stroke="#0a1320" stroke-width="2.4"/>
    <path d="M0 -150 Q 60 -146 92 -120 Q 120 -70 116 20 L0 20 Z" fill="#ffffff" opacity=".035"/>
    <rect x="-10" y="-64" width="20" height="54" rx="10" fill="#0a1320" stroke="${accent}" stroke-opacity=".45"/>
    <rect x="-6" y="-58" width="12" height="18" rx="6" fill="${accent}" opacity=".7"/>
    <path d="M0 44 Q 40 48 58 88" stroke="${accent}" stroke-opacity=".25" fill="none" stroke-width="2"/>
    <text x="0" y="118" text-anchor="middle" fill="#dbeafe" fill-opacity=".35" font-family="Segoe UI, sans-serif" font-size="11" letter-spacing="6">NOVA</text>
  </g>`;
}

function keyboard(seed, accent) {
  const rows = [14, 13, 12, 10];
  let y = -110;
  let keys = '';
  rows.forEach((count, r) => {
    const keyW = 300 / count - 6;
    const start = -150 + (300 - count * (keyW + 6)) / 2;
    for (let i = 0; i < count; i++) {
      keys += `<rect x="${start + i * (keyW + 6)}" y="${y}" width="${keyW}" height="44" rx="5" fill="#1c2a3f" stroke="#40536f" stroke-opacity=".6"/>
      <rect x="${start + i * (keyW + 6)}" y="${y}" width="${keyW}" height="8" rx="4" fill="#ffffff" opacity=".05"/>`;
    }
    y += 52;
  });
  return `
  <g transform="translate(400 300) rotate(-8)">
    <rect x="-186" y="-136" width="372" height="252" rx="16" fill="url(#metal${seed})" stroke="#40536f" stroke-width="2"/>
    ${keys}
    <rect x="-120" y="96" width="240" height="8" rx="4" fill="${accent}" opacity=".35"/>
  </g>`;
}

function headset(seed, accent) {
  return `
  <g transform="translate(400 300)">
    <path d="M-150 60 Q -170 -160 0 -168 Q 170 -160 150 60" fill="none" stroke="url(#metal${seed})" stroke-width="30" stroke-linecap="round"/>
    <path d="M-150 60 Q -170 -160 0 -168 Q 170 -160 150 60" fill="none" stroke="${accent}" stroke-opacity=".25" stroke-width="6"/>
    <g>
      <rect x="-186" y="20" width="76" height="140" rx="34" fill="url(#metal${seed})" stroke="#40536f" stroke-width="2"/>
      <rect x="-170" y="38" width="44" height="104" rx="22" fill="#0a1320"/>
      <circle cx="-148" cy="90" r="20" fill="${accent}" opacity=".5"/>
      <rect x="110" y="20" width="76" height="140" rx="34" fill="url(#metal${seed})" stroke="#40536f" stroke-width="2"/>
      <rect x="126" y="38" width="44" height="104" rx="22" fill="#0a1320"/>
      <circle cx="148" cy="90" r="20" fill="${accent}" opacity=".5"/>
    </g>
    <path d="M-148 160 q 30 44 52 8" stroke="#93a9c6" stroke-opacity=".5" fill="none" stroke-width="3"/>
    <circle cx="0" cy="-164" r="8" fill="${accent}" opacity=".6"/>
  </g>`;
}

function portableSsd(seed, accent) {
  return `
  <g transform="translate(400 300) rotate(-6)">
    <rect x="-160" y="-110" width="320" height="220" rx="26" fill="url(#metal${seed})" stroke="#40536f" stroke-width="2"/>
    <rect x="-138" y="-88" width="276" height="176" rx="16" fill="#0e1a2b"/>
    <path d="M-138 -40 L138 -40 M-138 40 L138 40" stroke="#ffffff" stroke-opacity=".05" stroke-width="2"/>
    <text x="0" y="-2" text-anchor="middle" fill="#dbeafe" fill-opacity=".7" font-family="Segoe UI, sans-serif" font-size="18" letter-spacing="7" font-weight="600">NOVA</text>
    <text x="0" y="24" text-anchor="middle" fill="${accent}" fill-opacity=".7" font-family="Segoe UI, sans-serif" font-size="10" letter-spacing="4">PORTABLE SSD</text>
    <rect x="-16" y="86" width="32" height="10" rx="5" fill="#0a1320" stroke="${accent}" stroke-opacity=".4"/>
    <circle cx="120" cy="-64" r="4" fill="${accent}"/>
  </g>`;
}

function customRig(seed, accent) {
  return `<g transform="scale(1.02) translate(-8 -10)">${tower(seed, accent, { label: 'SUR MESURE', rgb: true })}</g>`;
}

const RENDERERS = {
  'ordinateurs-portables': laptop,
  'pc-de-bureau': (s, a) => tower(s, a),
  'pc-gaming': (s, a) => tower(s, a, { label: 'GAMING' }),
  'ecrans': (s, a) => monitor(s, a),
  'composants': null,
  'accessoires': null
};

function componentRenderer(slug, seed, accent) {
  if (slug.includes('rtx') || slug.includes('radeon') || slug.includes('rx-') || slug.includes('tuf')) return ['gpu', gpu(seed, accent)];
  if (slug.includes('ssd') || slug.includes('990')) return ['ssd', ssd(seed, accent)];
  if (slug.includes('rm850') || slug.includes('psu')) return ['psu', psu(seed, accent)];
  if (slug.includes('vengeance')) return ['ram', ram(seed, accent)];
  if (slug.includes('ryzen') || slug.includes('core-i')) return ['cpu', cpu(seed, accent)];
  return ['ssd', ssd(seed, accent)];
}

function accessoryRenderer(slug, seed, accent) {
  if (slug.includes('master') || slug.includes('superlight')) return ['mouse', mouse(seed, accent)];
  if (slug.includes('key') || slug.includes('k70')) return ['keyboard', keyboard(seed, accent)];
  if (slug.includes('virtuoso')) return ['headset', headset(seed, accent)];
  return ['mouse', portableSsd(seed, accent)];
}

/* --------------------------------- Writing -------------------------------- */

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

const products = db.prepare(`
  SELECT p.slug, p.name, p.gallery, c.slug AS category
  FROM products p JOIN categories c ON c.id = p.category_id ORDER BY p.id
`).all();

let total = 0;
products.forEach((product, index) => {
  const gallery = JSON.parse(product.gallery);
  gallery.forEach((imagePath, i) => {
    const seed = (hash(product.slug) + i * 97) % 1000;
    const accent = ACCENTS[(index + i) % ACCENTS.length];
    let kind;
    let art;
    if (product.category === 'composants') [kind, art] = componentRenderer(product.slug, seed, accent);
    else if (product.category === 'accessoires') [kind, art] = accessoryRenderer(product.slug, seed, accent);
    else if (product.category === 'ecrans') { kind = 'monitor'; art = monitor(seed, accent); }
    else if (product.category === 'ordinateurs-portables') { kind = 'laptop'; art = laptop(seed, accent); }
    else { kind = 'tower'; art = tower(seed, accent, { label: i % 2 ? 'GAMING' : 'NOVATECH', rgb: true }); }
    globalThis.__seed = seed;
    art = wrap(kind, art);

    let svg;
    if (i === 1) {
      svg = frame(seed, accent, `<g transform="translate(400 300) scale(1.14) translate(-400 -300)">${art}</g>`);
    } else if (i === 2) {
      svg = frame(seed, ACCENTS[(index + 2) % ACCENTS.length], `<g transform="translate(400 300) rotate(-3) translate(-400 -300)">${art}</g>`, { bgShift: 60 });
    } else {
      svg = frame(seed, accent, art);
    }
    const target = path.join(PUBLIC, imagePath.replace(/^\//, ''));
    write(target, svg);
    total++;
  });
});

/* Categories */
const categoryMeta = {
  'ordinateurs-portables': { title: 'PORTABLES', kind: 'laptop', art: (s, a) => laptop(s, a) },
  'pc-de-bureau': { title: 'BUREAU', kind: 'tower', art: (s, a) => tower(s, a, { rgb: false }) },
  'pc-gaming': { title: 'GAMING', kind: 'tower', art: (s, a) => tower(s, a, { label: 'GAMING' }) },
  'ecrans': { title: 'ECRANS', kind: 'monitor', art: (s, a) => monitor(s, a, { w: 500 }) },
  'composants': { title: 'COMPOSANTS', kind: 'gpu', art: (s, a) => gpu(s, a) },
  'accessoires': { title: 'ACCESSOIRES', kind: 'keyboard', art: (s, a) => keyboard(s, a) }
};
Object.entries(categoryMeta).forEach(([slug, meta], i) => {
  const seed = hash(slug) % 1000;
  const accent = ACCENTS[i];
  globalThis.__seed = seed;
  const svg = frame(seed, accent, wrap(meta.kind, meta.art(seed, accent)));
  write(path.join(MEDIA, 'categories', `${slug}.svg`), svg);
  total++;
});

/* Configurateur */
write(path.join(MEDIA, 'config', 'custom-pc.svg'), frame(hash('custom') % 1000, '#7c6cff', customRig(hash('custom') % 1000, '#7c6cff')));
total++;

/* Hero */
const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 760" role="img" aria-label="Ordinateur portable NovaTech vu de trois quarts">
  <defs>
    <linearGradient id="hbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4f8cff" stop-opacity=".22"/>
      <stop offset=".5" stop-color="#7c6cff" stop-opacity=".08"/>
      <stop offset="1" stop-color="#22d3ee" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="hglow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#4f8cff" stop-opacity=".55"/>
      <stop offset="1" stop-color="#4f8cff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hscreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4f8cff"/>
      <stop offset=".45" stop-color="#131f3a"/>
      <stop offset="1" stop-color="#070c16"/>
    </linearGradient>
    <linearGradient id="hmetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5b6f8c"/>
      <stop offset=".3" stop-color="#1b2739"/>
      <stop offset=".65" stop-color="#33445d"/>
      <stop offset="1" stop-color="#0d1626"/>
    </linearGradient>
    <linearGradient id="hgloss" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".28"/>
      <stop offset=".6" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="hblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
    <filter id="hsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <circle cx="470" cy="330" r="290" fill="url(#hglow)" opacity=".7" filter="url(#hblur)"/>
  <circle cx="470" cy="340" r="238" fill="none" stroke="#4f8cff" stroke-opacity=".18" stroke-dasharray="4 10"/>
  <circle cx="470" cy="340" r="296" fill="none" stroke="#7c6cff" stroke-opacity=".12"/>
  <g transform="translate(450 370) rotate(-8) translate(-450 -370)">
    <rect x="150" y="120" width="600" height="380" rx="24" fill="#0a1220" stroke="#33445f" stroke-width="3"/>
    <rect x="170" y="138" width="560" height="344" rx="14" fill="#050a12"/>
    <rect x="186" y="154" width="528" height="312" rx="8" fill="url(#hscreen)"/>
    <circle cx="600" cy="220" r="130" fill="#4f8cff" opacity=".35" filter="url(#hblur)"/>
    <circle cx="270" cy="400" r="100" fill="#22d3ee" opacity=".22" filter="url(#hblur)"/>
    <g fill="none" stroke="#fff" stroke-opacity=".22">
      <path d="M210 400 Q 380 190 690 380" stroke-width="2.4"/>
      <path d="M210 360 Q 400 170 690 340" stroke-width="1.4" stroke-opacity=".12"/>
      <path d="M210 430 Q 380 260 690 410" stroke-width="1.4" stroke-opacity=".1"/>
    </g>
    <text x="222" y="228" fill="#fff" fill-opacity=".85" font-family="Segoe UI, sans-serif" font-size="15" letter-spacing="8" font-weight="600">NOVATECH</text>
    <text x="222" y="262" fill="#fff" fill-opacity=".45" font-family="Segoe UI, sans-serif" font-size="12" letter-spacing="3">X SERIES Â· 2025</text>
    <rect x="222" y="290" width="90" height="8" rx="4" fill="#fff" opacity=".18"/>
    <rect x="222" y="290" width="56" height="8" rx="4" fill="#4f8cff"/>
    <rect x="186" y="154" width="528" height="312" rx="8" fill="url(#hgloss)" opacity=".45"/>
    <path d="M110 512 L240 512 L232 502 L668 502 L660 512 L790 512 L778 548 Q 770 560 744 560 L156 560 Q 130 560 122 548 Z" fill="url(#hmetal)" stroke="#465a77" stroke-width="1.5"/>
    <path d="M248 512 h404 l-8 14 h-388 z" fill="#080e18" opacity=".85"/>
    ${Array.from({ length: 26 }).map((_, i) => `<rect x="${280 + (i % 13) * 36}" y="${518 + Math.floor(i / 13) * 9}" width="28" height="5" rx="2" fill="#fff" opacity=".1"/>`).join('')}
    <rect x="404" y="544" width="92" height="5" rx="2.5" fill="#fff" opacity=".18"/>
    <circle cx="736" cy="136" r="3" fill="#4f8cff"/>
  </g>
  <g>
    <rect x="640" y="150" width="190" height="76" rx="16" fill="#0b1424" fill-opacity=".9" stroke="#4f8cff" stroke-opacity=".35"/>
    <circle cx="674" cy="188" r="16" fill="#4f8cff" fill-opacity=".15"/>
    <path d="M674 178 v20 M668 188 h12" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>
    <text x="702" y="184" fill="#e2eaff" font-family="Segoe UI, sans-serif" font-size="13" font-weight="600">RTX 4070</text>
    <text x="702" y="204" fill="#93a9c6" font-family="Segoe UI, sans-serif" font-size="11">DLSS 3.5</text>
  </g>
  <g>
    <rect x="96" y="250" width="176" height="70" rx="16" fill="#0b1424" fill-opacity=".9" stroke="#7c6cff" stroke-opacity=".35"/>
    <text x="120" y="280" fill="#c4b5fd" font-family="Segoe UI, sans-serif" font-size="11" letter-spacing="1">AUTONOMIE</text>
    <text x="120" y="304" fill="#e2eaff" font-family="Segoe UI, sans-serif" font-size="18" font-weight="700">18 heures</text>
  </g>
  <ellipse cx="450" cy="610" rx="300" ry="34" fill="#000" opacity=".5" filter="url(#hsoft)"/>
</svg>`;
write(path.join(PUBLIC, 'assets', 'img', 'hero-laptop.svg'), hero);

/* IcÃ´nes et favicon */
write(path.join(PUBLIC, 'assets', 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset="1" stop-color="#7c6cff"/></linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="#070c16"/>
  <path d="M18 46V18l28 28V18" fill="none" stroke="url(#f)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="46" cy="18" r="4" fill="#22d3ee"/>
</svg>`);

write(path.join(PUBLIC, 'assets', 'placeholder.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#0b1424"/><text x="400" y="310" text-anchor="middle" fill="#4f8cff" font-family="sans-serif" font-size="24">NovaTech</text></svg>`);

console.log(`Assets gÃ©nÃ©rÃ©s : ${total} visuels + hero + favicon.`);
db.close();


