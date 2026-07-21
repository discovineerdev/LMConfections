// ─────────────────────────────────────────────────────────────
// Generates elegant SVG placeholder illustrations for each bakery
// item, in the LM Confections palette. Run: node scripts/make-graphics.mjs
// Output: public/img/items/<key>.svg
// ─────────────────────────────────────────────────────────────
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public', 'img', 'items');
fs.mkdirSync(OUT, { recursive: true });

// Palette (pulled from the logo)
const C = {
  cream: '#FBF4EE',
  blush: '#EBD7CB',
  blushDeep: '#E0C4B5',
  taupe: '#C9A793',
  rose: '#D98C8C',
  roseLt: '#F0C6C0',
  choc: '#7B5444',
  chocDk: '#5C3D31',
  caramel: '#C9905E',
  butter: '#F2D9A6',
  green: '#A7B59A',
  greenDk: '#7E9070',
  berry: '#B05A6E',
  berryLt: '#D98198',
  lemon: '#F0DC9A',
  white: '#FFFFFF',
  line: '#B9A395',
  plate: '#F6E9E0',
};

// Each illustration sits on a soft circular "plate" with a gradient bg.
function frame(inner, key) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img" aria-label="${key}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.cream}"/>
      <stop offset="1" stop-color="${C.blush}"/>
    </linearGradient>
    <radialGradient id="plate" cx="50%" cy="45%" r="60%">
      <stop offset="0" stop-color="${C.white}"/>
      <stop offset="1" stop-color="${C.plate}"/>
    </radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#7B5444" flood-opacity="0.12"/>
    </filter>
  </defs>
  <rect width="400" height="300" fill="url(#bg)"/>
  <ellipse cx="200" cy="158" rx="150" ry="110" fill="url(#plate)" filter="url(#soft)"/>
  <ellipse cx="200" cy="158" rx="150" ry="110" fill="none" stroke="${C.line}" stroke-opacity="0.35" stroke-width="2"/>
  ${inner}
</svg>`;
}

// little steam curls used on warm items
const steam = (x) => `<path d="M${x} 70 q -8 -14 0 -28 q 8 -14 0 -28" fill="none" stroke="${C.taupe}" stroke-opacity="0.5" stroke-width="3" stroke-linecap="round"/>`;

const items = {
  // ── CAKES ──
  'cake-vanilla': `
    <g transform="translate(200,170)">
      <ellipse cx="0" cy="42" rx="92" ry="20" fill="${C.blushDeep}" opacity="0.5"/>
      <rect x="-86" y="-6" width="172" height="48" rx="8" fill="${C.cream}"/>
      <rect x="-86" y="-44" width="172" height="42" rx="8" fill="${C.white}"/>
      <rect x="-86" y="-78" width="172" height="38" rx="8" fill="${C.cream}"/>
      <path d="M-86 -6 q86 22 172 0" fill="none" stroke="${C.blushDeep}" stroke-width="3" opacity="0.6"/>
      <path d="M-86 -44 q86 20 172 0" fill="none" stroke="${C.blushDeep}" stroke-width="3" opacity="0.6"/>
      ${[...Array(7)].map((_,i)=>`<circle cx="${-72+i*24}" cy="-78" r="7" fill="${C.roseLt}"/>`).join('')}
      <circle cx="0" cy="-104" r="10" fill="${C.rose}"/>
    </g>`,
  'cake-chocolate': `
    <g transform="translate(200,170)">
      <ellipse cx="0" cy="42" rx="92" ry="20" fill="${C.chocDk}" opacity="0.4"/>
      <rect x="-86" y="-6" width="172" height="48" rx="8" fill="${C.choc}"/>
      <rect x="-86" y="-44" width="172" height="42" rx="8" fill="${C.chocDk}"/>
      <rect x="-86" y="-78" width="172" height="38" rx="8" fill="${C.choc}"/>
      <path d="M-86 -78 q43 -18 86 0 q43 18 86 0 v14 q-43 18 -86 0 q-43 -18 -86 0 z" fill="${C.chocDk}"/>
      ${[...Array(6)].map((_,i)=>`<path d="M${-66+i*26} -86 v18" stroke="${C.caramel}" stroke-width="4" stroke-linecap="round"/>`).join('')}
      <circle cx="0" cy="-100" r="9" fill="${C.rose}"/>
    </g>`,
  'cake-lemon': `
    <g transform="translate(200,170)">
      <ellipse cx="0" cy="42" rx="92" ry="20" fill="${C.taupe}" opacity="0.4"/>
      <rect x="-86" y="-6" width="172" height="48" rx="8" fill="${C.white}"/>
      <rect x="-86" y="-44" width="172" height="42" rx="8" fill="${C.lemon}"/>
      <rect x="-86" y="-78" width="172" height="38" rx="8" fill="${C.white}"/>
      ${[...Array(5)].map((_,i)=>`<circle cx="${-60+i*30}" cy="-78" r="9" fill="${C.lemon}" stroke="${C.caramel}" stroke-width="1.5"/>`).join('')}
      <g transform="translate(0,-104)"><circle r="11" fill="${C.lemon}" stroke="${C.caramel}" stroke-width="2"/><path d="M-11 0 A11 11 0 0 1 11 0" fill="none" stroke="${C.white}" stroke-width="2"/></g>
    </g>`,
  'cake-strawberry': `
    <g transform="translate(200,170)">
      <ellipse cx="0" cy="42" rx="92" ry="20" fill="${C.berry}" opacity="0.3"/>
      <rect x="-86" y="-6" width="172" height="48" rx="8" fill="${C.white}"/>
      <rect x="-86" y="-44" width="172" height="42" rx="8" fill="${C.roseLt}"/>
      <rect x="-86" y="-78" width="172" height="38" rx="8" fill="${C.white}"/>
      ${[...Array(4)].map((_,i)=>`<g transform="translate(${-54+i*36},-82)"><path d="M0 -8 C8 -8 10 6 0 12 C-10 6 -8 -8 0 -8Z" fill="${C.berry}"/><path d="M-5 -8 h10 l-5 -6Z" fill="${C.greenDk}"/></g>`).join('')}
    </g>`,

  // ── BREADS ──
  'bread-sourdough': `
    ${steam(176)} ${steam(224)}
    <g transform="translate(200,168)">
      <ellipse cx="0" cy="36" rx="100" ry="22" fill="${C.taupe}" opacity="0.35"/>
      <path d="M-100 18 q-6 -70 100 -70 q106 0 100 70 q-100 30 -200 0Z" fill="${C.caramel}"/>
      <path d="M-100 18 q-6 -64 100 -64 q106 0 100 64" fill="${C.butter}" opacity="0.5"/>
      <path d="M-40 -40 q40 -16 80 0" stroke="${C.chocDk}" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.6"/>
      <path d="M-30 -28 q30 -10 60 0" stroke="${C.chocDk}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.4"/>
    </g>`,
  'bread-honeyoat': `
    <g transform="translate(200,170)">
      <ellipse cx="0" cy="34" rx="96" ry="20" fill="${C.taupe}" opacity="0.35"/>
      <path d="M-92 24 v-44 q0 -30 30 -30 h124 q30 0 30 30 v44Z" fill="${C.butter}"/>
      <path d="M-92 -20 q0 -30 30 -30 h124 q30 0 30 30 q-92 24 -184 0Z" fill="${C.lemon}"/>
      ${[...Array(20)].map(()=>{const x=-80+Math.random()*160,y=-40+Math.random()*30;return `<path d="M${x} ${y} l4 6" stroke="${C.caramel}" stroke-width="2" stroke-linecap="round" opacity="0.6"/>`;}).join('')}
    </g>`,
  'bread-focaccia': `
    <g transform="translate(200,172)">
      <ellipse cx="0" cy="30" rx="110" ry="22" fill="${C.taupe}" opacity="0.3"/>
      <rect x="-104" y="-26" width="208" height="54" rx="14" fill="${C.butter}"/>
      <rect x="-104" y="-26" width="208" height="22" rx="14" fill="${C.lemon}" opacity="0.7"/>
      ${[...Array(10)].map((_,i)=>`<circle cx="${-86+i*19}" cy="${-2+(i%2?6:-4)}" r="3.4" fill="${C.caramel}" opacity="0.7"/>`).join('')}
      ${[...Array(6)].map((_,i)=>`<g transform="translate(${-70+i*28},-12)"><path d="M0 0 q3 -8 6 0" stroke="${C.greenDk}" stroke-width="2" fill="none"/><path d="M2 -1 l2 -5 M5 -1 l2 -5" stroke="${C.green}" stroke-width="1.6"/></g>`).join('')}
    </g>`,
  'bread-brioche': `
    ${steam(200)}
    <g transform="translate(200,170)">
      <ellipse cx="0" cy="38" rx="94" ry="20" fill="${C.taupe}" opacity="0.35"/>
      <path d="M-84 22 q-6 -60 84 -60 q90 0 84 60 q-84 26 -168 0Z" fill="${C.butter}"/>
      <path d="M-84 22 q-6 -54 84 -54 q90 0 84 54" fill="${C.caramel}" opacity="0.35"/>
      <path d="M-60 -6 q60 30 120 0" stroke="${C.choc}" stroke-width="4" fill="none" opacity="0.5"/>
      <path d="M-50 -22 q50 24 100 0" stroke="${C.choc}" stroke-width="3" fill="none" opacity="0.4"/>
      <path d="M-70 8 q70 24 140 0" stroke="${C.white}" stroke-width="5" fill="none" opacity="0.7"/>
    </g>`,

  // ── TREATS ──
  'treat-macaron': `
    <g transform="translate(200,168)">
      ${[[-92,C.roseLt,C.rose],[-30,C.lemon,C.caramel],[30,C.green,C.greenDk],[92,C.blushDeep,C.taupe]].map(([x,top,foot])=>`
        <g transform="translate(${x},10)">
          <ellipse cx="0" cy="34" rx="34" ry="9" fill="${C.taupe}" opacity="0.3"/>
          <path d="M-30 0 q0 -22 30 -22 q30 0 30 22Z" fill="${top}"/>
          <rect x="-30" y="0" width="60" height="12" rx="3" fill="${C.white}"/>
          <path d="M-30 12 q0 22 30 22 q30 0 30 -22Z" fill="${foot}" opacity="0.85"/>
        </g>`).join('')}
    </g>`,
  'treat-cupcake': `
    <g transform="translate(200,172)">
      <ellipse cx="0" cy="44" rx="70" ry="16" fill="${C.taupe}" opacity="0.3"/>
      <path d="M-46 8 l10 50 h72 l10 -50Z" fill="${C.blushDeep}"/>
      ${[...Array(7)].map((_,i)=>`<path d="M${-40+i*13} 8 v50" stroke="${C.taupe}" stroke-width="2" opacity="0.4"/>`).join('')}
      <path d="M-48 8 q4 -40 48 -40 q44 0 48 40 q-48 16 -96 0Z" fill="${C.roseLt}"/>
      <path d="M-30 -14 q30 12 60 0" stroke="${C.white}" stroke-width="5" fill="none" opacity="0.8"/>
      <circle cx="0" cy="-44" r="7" fill="${C.berry}"/>
      ${[...Array(8)].map(()=>{const x=-34+Math.random()*68,y=-30+Math.random()*30;return `<circle cx="${x}" cy="${y}" r="2" fill="${['#fff',C.lemon,C.rose,C.green][Math.floor(Math.random()*4)]}"/>`;}).join('')}
    </g>`,
  'treat-doughnut': `
    <g transform="translate(200,166)">
      <ellipse cx="0" cy="40" rx="78" ry="18" fill="${C.taupe}" opacity="0.3"/>
      <circle r="66" fill="${C.caramel}"/>
      <path d="M0 -66 a66 66 0 0 1 0 132 a66 66 0 0 1 0 -132Z" fill="${C.roseLt}" transform="scale(0.98)"/>
      <circle r="66" fill="${C.roseLt}"/>
      <circle r="62" fill="none" stroke="${C.white}" stroke-width="4" stroke-dasharray="2 10" opacity="0.6"/>
      <circle r="24" fill="${C.plate}"/>
      <circle r="24" fill="none" stroke="${C.caramel}" stroke-width="3" opacity="0.5"/>
      ${[...Array(16)].map(()=>{const a=Math.random()*6.28,r=30+Math.random()*28,x=Math.cos(a)*r,y=Math.sin(a)*r;return `<rect x="${x}" y="${y}" width="9" height="3.5" rx="1.5" transform="rotate(${Math.random()*180} ${x} ${y})" fill="${['#fff',C.lemon,C.green,C.berry,C.choc][Math.floor(Math.random()*5)]}"/>`;}).join('')}
    </g>`,
  'treat-tart': `
    <g transform="translate(200,172)">
      <ellipse cx="0" cy="30" rx="84" ry="18" fill="${C.taupe}" opacity="0.3"/>
      <path d="M-78 -6 a78 24 0 0 0 156 0 v8 a78 26 0 0 1 -156 0Z" fill="${C.caramel}"/>
      <ellipse cx="0" cy="-6" rx="78" ry="24" fill="${C.butter}"/>
      <ellipse cx="0" cy="-8" rx="68" ry="19" fill="${C.cream}"/>
      ${[[-40,C.berry],[-14,C.berryLt],[14,C.rose],[40,C.berry],[-26,C.berryLt],[26,C.berry],[0,C.berryLt]].map(([x,col],i)=>`<circle cx="${x}" cy="${-8-(i%2?6:0)}" r="9" fill="${col}"/>`).join('')}
    </g>`,

  // ── COOKIES & BARS ──
  'cookie-choc': `
    <g transform="translate(200,170)">
      ${[[-58,12],[42,18],[-8,-12]].map(([x,y])=>`
        <g transform="translate(${x},${y})">
          <ellipse cx="0" cy="30" rx="46" ry="10" fill="${C.taupe}" opacity="0.3"/>
          <circle r="42" fill="${C.caramel}"/>
          <circle r="42" fill="${C.butter}" opacity="0.25"/>
          ${[...Array(7)].map(()=>{const a=Math.random()*6.28,r=Math.random()*30,cx=Math.cos(a)*r,cy=Math.sin(a)*r;return `<circle cx="${cx}" cy="${cy}" r="${4+Math.random()*3}" fill="${C.chocDk}"/>`;}).join('')}
        </g>`).join('')}
    </g>`,
  'cookie-shortbread': `
    <g transform="translate(200,170)">
      ${[[-56,8,0],[40,16,15],[-4,-16,-10]].map(([x,y,rot])=>`
        <g transform="translate(${x},${y}) rotate(${rot})">
          <ellipse cx="0" cy="36" rx="40" ry="9" fill="${C.taupe}" opacity="0.25"/>
          <rect x="-38" y="-38" width="76" height="76" rx="10" fill="${C.butter}"/>
          <rect x="-38" y="-38" width="76" height="76" rx="10" fill="none" stroke="${C.caramel}" stroke-width="2" opacity="0.5"/>
          ${[...Array(4)].map((_,i)=>`<circle cx="${-18+i*12}" cy="${-18+i*12}" r="1.8" fill="${C.caramel}"/>`).join('')}
          <ellipse cx="6" cy="-6" rx="5" ry="9" fill="${C.taupe}" opacity="0.45" transform="rotate(35 6 -6)"/>
        </g>`).join('')}
    </g>`,
  'cookie-brownie': `
    <g transform="translate(200,172)">
      <ellipse cx="0" cy="36" rx="92" ry="18" fill="${C.chocDk}" opacity="0.35"/>
      ${[[-58,0],[12,0],[-58,-44],[12,-44]].map(([x,y])=>`
        <g transform="translate(${x},${y})">
          <rect x="0" y="0" width="64" height="42" rx="6" fill="${C.chocDk}"/>
          <rect x="0" y="0" width="64" height="14" rx="6" fill="${C.choc}"/>
          <rect x="0" y="2" width="64" height="6" fill="${C.caramel}" opacity="0.4"/>
        </g>`).join('')}
    </g>`,

  // ── SEASONAL SPECIALS ──
  'special-galette': `
    <g transform="translate(200,172)">
      <ellipse cx="0" cy="34" rx="98" ry="20" fill="${C.taupe}" opacity="0.3"/>
      <path d="M0 -56 L84 -4 L52 56 L-52 56 L-84 -4 Z" fill="${C.caramel}" transform="scale(1.04)"/>
      <circle r="58" fill="${C.butter}"/>
      ${[...Array(8)].map((_,i)=>{const a=(i/8)*6.28,x=Math.cos(a)*30,y=Math.sin(a)*30;return `<path d="M${x} ${y} m-13 0 a13 9 0 0 1 26 0Z" fill="${C.caramel}" transform="rotate(${a*57} ${x} ${y})"/>`;}).join('')}
      <circle r="14" fill="${C.lemon}"/>
    </g>`,
  'special-heart': `
    <g transform="translate(200,168)">
      <ellipse cx="0" cy="58" rx="84" ry="18" fill="${C.berry}" opacity="0.25"/>
      <path d="M0 56 C-70 8 -60 -56 -2 -34 C0 -32 0 -32 2 -34 C60 -56 70 8 0 56Z" fill="${C.berry}"/>
      <path d="M0 50 C-58 8 -50 -44 -2 -26 C0 -24 0 -24 2 -26 C50 -44 58 8 0 50Z" fill="${C.berryLt}" opacity="0.6"/>
      ${[[-26,-6],[0,2],[26,-6],[-12,16],[12,16]].map(([x,y])=>`<g transform="translate(${x},${y})">${[...Array(5)].map((_,i)=>`<ellipse rx="5" ry="9" fill="${C.white}" opacity="0.85" transform="rotate(${i*72}) translate(0 -6)"/>`).join('')}<circle r="3" fill="${C.lemon}"/></g>`).join('')}
    </g>`,
  'special-pumpkin': `
    ${steam(200)}
    <g transform="translate(200,172)">
      <ellipse cx="0" cy="34" rx="92" ry="18" fill="${C.caramel}" opacity="0.3"/>
      ${[[-54,6],[40,6],[-54,-40],[40,-40]].map(([x,y])=>`
        <g transform="translate(${x},${y})">
          <rect x="0" y="0" width="58" height="46" rx="22" fill="${C.caramel}"/>
          <path d="M0 23 a29 23 0 0 1 58 0Z" fill="#D9A063"/>
          <path d="M8 14 C20 4 38 4 50 14 C38 20 20 20 8 14Z" fill="${C.butter}"/>
          <path d="M14 30 q14 -8 30 0" stroke="${C.chocDk}" stroke-width="2.5" fill="none" opacity="0.4"/>
        </g>`).join('')}
    </g>`,
};

let n = 0;
for (const [key, inner] of Object.entries(items)) {
  fs.writeFileSync(path.join(OUT, `${key}.svg`), frame(inner, key));
  n++;
}
console.log(`Wrote ${n} item illustrations to public/img/items/`);
