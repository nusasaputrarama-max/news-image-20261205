// The World in One Day — Saturday 5 December 2026.
// A make.fun news-image entry: a program that paints a 1024x1024 newspaper
// front page summing up 5 December 2026 and writes it to /output/entry.png.
// Node 22, standard library only. No network, no clock, no randomness, so
// two runs write the exact same bytes.
//
// The day's stories, checked against wire reporting of 5 December 2026:
//  - Strait of Hormuz: a US F-16 goes down near the strait on Friday;
//    the pilot ejects off Oman and is rescued in under an hour by a drone
//    boat, in good condition. The cause is ACTIVELY DISPUTED, so the page
//    prints no single cause: Iran first claimed a shoot-down, now says
//    friendly fire; WSJ and Pentagon sources suspect an Iranian missile;
//    US Central Command says it is under investigation.
//  - Ukraine: Russia's overnight barrage fires 123 attack drones and 25
//    cruise missiles at Kyiv, Kaniv and Zaporizhzhia; Zelenskyy says every
//    cruise missile and most drones were shot down, but 4 were killed in
//    Kyiv and Kaniv. A separate Friday-evening strike on Kyiv killed 2 and
//    injured at least 11. The two tolls are kept apart on the page.
//  - Washington: John Bolton, 78, Trump's former national security
//    adviser, is sentenced to 6 months for mishandling classified
//    information; a $2.25m fine is agreed and he reports to prison on
//    8 February 2027.
//  - Cyber: hackers tied to China are suspected of using an AI tool
//    called Artex to breach the CIA, FBI and Agriculture Department
//    networks, NYT reports via Reuters.
//  - Pakistan: militants storm Barrick's Reko Diq copper and gold camp in
//    Balochistan, killing 5, wounding 14 and taking about 30 hostages.
//  - China: a semi-trailer catches fire in a highway tunnel in Fujian on
//    Friday evening; 26 are killed.
//  - Russia: an explosion at the Sarov nuclear weapons research centre
//    kills 5.
//  - Fort Hood: Nidal Hasan, who killed 13 at Fort Hood in 2009, is
//    executed by firing squad, the first US military execution by firing
//    squad since 1961.
//  - Also: Trump names Mike Waltz press secretary from 1 January; Nvidia
//    misses an SEC deadline citing material weaknesses, shares down about
//    8 percent; Trump defends the Iran war at the Reagan Library; France
//    halves Russian tourist visas from 2027; an Indian tanker is struck
//    off Fujairah with all 33 crew safe; TSMC breaks ground on a fifth
//    Arizona fab; OECD lifts its 2026 world GDP forecast to 3.2 percent.
//
// Build resumed 6 Dec 2026: entry re-run twice byte-identical, image
// visually inspected, all 13 headlines covered with the F-16 cause kept
// disputed and the two Kyiv tolls kept apart.

import { deflateSync } from 'node:zlib';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// Canvas: one RGBA buffer, 1024 by 1024. One palette object.
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 4);

const INK = {
  paper: 0xf7f2e6,
  ink: 0x1a1a1a,
  red: 0x9e1b1b,
  navy: 0x1c3a5e,
  blue: 0x245f8f,
  teal: 0x0d6b54,
  gold: 0x9c7a10,
  grey: 0x6f6f64,
  pale: 0xe8e0cc,
  white: 0xffffff,
  orange: 0xc2570f,
  green: 0x2e6b34,
};

function dot(x: number, y: number, c: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = (c >> 16) & 255;
  px[i + 1] = (c >> 8) & 255;
  px[i + 2] = c & 255;
  px[i + 3] = 255;
}

function fill(x: number, y: number, w: number, h: number, c: number): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) dot(xx, yy, c);
  }
}

function rule(x0: number, x1: number, y: number, c: number): void {
  for (let x = x0; x <= x1; x++) dot(x, y, c);
}

function post(x: number, y0: number, y1: number, c: number): void {
  for (let y = y0; y <= y1; y++) dot(x, y, c);
}

// Bresenham.
function line(x0: number, y0: number, x1: number, y1: number, c: number): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    dot(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

// A stroke several pixels wide.
function stroke(x0: number, y0: number, x1: number, y1: number, w: number, c: number): void {
  for (let d = 0; d < w; d++) {
    line(x0, y0 + d, x1, y1 + d, c);
    line(x0 + d, y0, x1 + d, y1, c);
  }
}

function spot(cx: number, cy: number, r: number, c: number): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) dot(cx + x, cy + y, c);
  }
}

function hoop(cx: number, cy: number, r: number, c: number): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    dot(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

// Short rays out of one point, for blasts and sparks.
function flare(cx: number, cy: number, r: number, c: number): void {
  for (let a = 0; a < 360; a += 30) {
    const rad = (a * Math.PI) / 180;
    line(cx, cy, Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
  spot(cx, cy, 3, c);
}

// ---------------------------------------------------------------------------
// 3x5 bitmap font, drawn from scratch for this page. Each glyph is five
// rows of three bits, stored as five numbers: bit 4 is the left pixel.
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, number[]> = {
  A: [2, 5, 7, 5, 5],
  B: [6, 5, 6, 5, 6],
  C: [3, 4, 4, 4, 3],
  D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3],
  H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7],
  J: [1, 1, 1, 5, 2],
  K: [5, 5, 6, 5, 5],
  L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5],
  N: [6, 5, 5, 5, 5],
  O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4],
  Q: [2, 5, 5, 2, 1],
  R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6],
  T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7],
  V: [5, 5, 5, 5, 2],
  W: [5, 5, 5, 7, 7],
  X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2],
  Z: [7, 1, 2, 4, 7],
  '0': [3, 5, 5, 5, 6],
  '1': [2, 6, 2, 2, 7],
  '2': [6, 1, 2, 4, 7],
  '3': [6, 1, 2, 1, 6],
  '4': [5, 5, 7, 1, 1],
  '5': [7, 4, 6, 1, 6],
  '6': [3, 4, 6, 5, 2],
  '7': [7, 1, 2, 2, 2],
  '8': [2, 5, 2, 5, 2],
  '9': [2, 5, 3, 1, 6],
  ' ': [0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 2],
  ',': [0, 0, 0, 2, 4],
  ':': [0, 2, 0, 2, 0],
  ';': [0, 2, 0, 2, 4],
  '!': [2, 2, 2, 0, 2],
  '?': [6, 1, 2, 0, 2],
  '-': [0, 0, 7, 0, 0],
  '/': [1, 1, 2, 4, 4],
  '(': [1, 2, 2, 2, 1],
  ')': [4, 2, 2, 2, 4],
  '%': [5, 1, 2, 4, 5],
  "'": [2, 2, 0, 0, 0],
  '"': [5, 5, 0, 0, 0],
  '&': [2, 5, 2, 5, 3],
  '+': [0, 2, 7, 2, 0],
  '=': [0, 7, 0, 7, 0],
  $: [2, 7, 5, 3, 2],
};

function measure(s: string, sc: number): number {
  return s.length * 4 * sc - sc;
}

function put(s: string, x: number, y: number, sc: number, c: number): void {
  let cx = x;
  for (const ch of s) {
    const rows = GLYPHS[ch] ?? GLYPHS[' '];
    for (let r = 0; r < 5; r++) {
      const bits = rows[r];
      for (let col = 0; col < 3; col++) {
        if (bits & (4 >> col)) fill(cx + col * sc, y + r * sc, sc, sc, c);
      }
    }
    cx += 4 * sc;
  }
}

function putCentred(s: string, cx: number, y: number, sc: number, c: number): void {
  put(s, cx - Math.floor(measure(s, sc) / 2), y, sc, c);
}

// Greedy word wrap to a pixel width.
function split(s: string, maxW: number, sc: number): string[] {
  const words = s.split(' ');
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : cur + ' ' + w;
    if (measure(next, sc) <= maxW) {
      cur = next;
    } else {
      if (cur !== '') out.push(cur);
      cur = w;
    }
  }
  if (cur !== '') out.push(cur);
  return out;
}

// ---------------------------------------------------------------------------
// PNG writer: RGBA, no filtering, zlib level 9, CRC32.
// ---------------------------------------------------------------------------

const TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let v = i;
  for (let j = 0; j < 8; j++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
  TABLE[i] = v >>> 0;
}

function crc(data: Buffer): number {
  let c = 0xffffffff;
  for (const b of data) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function be32(n: number): Buffer {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0, 0);
  return b;
}

function chunk(kind: string, data: Buffer): Buffer {
  const kb = Buffer.from(kind, 'ascii');
  const body = Buffer.concat([kb, data]);
  return Buffer.concat([be32(data.length), body, be32(crc(body))]);
}

function toPNG(): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0);
  head.writeUInt32BE(H, 4);
  head[8] = 8; // 8-bit depth
  head[9] = 6; // RGBA
  head[10] = 0;
  head[11] = 0;
  head[12] = 0;

  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // no filter
    Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
  }
  const z = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', z),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Pictograms: one small drawing per story, each inside an 88x88 box.
// ---------------------------------------------------------------------------

function jet(x: number, y: number): void {
  // A fighter climbing to the right, with a dashed flight path behind it.
  for (let i = 0; i < 5; i++) spot(x + 4 + i * 6, y + 76 - i * 3, 2, INK.grey);
  stroke(x + 22, y + 58, x + 66, y + 30, 6, INK.navy);
  line(x + 66, y + 30, x + 82, y + 20, INK.navy);
  line(x + 66, y + 30, x + 84, y + 34, INK.navy);
  line(x + 34, y + 52, x + 50, y + 66, INK.navy);
  line(x + 44, y + 44, x + 30, y + 30, INK.navy);
  line(x + 52, y + 38, x + 58, y + 22, INK.navy);
  spot(x + 18, y + 62, 3, INK.grey);
  spot(x + 10, y + 68, 2, INK.grey);
  flare(x + 84, y + 18, 10, INK.orange);
}

function barrage(x: number, y: number): void {
  // Three drones in formation over a rising missile, with a burst above.
  for (const [dx, dy] of [[14, 52], [40, 40], [64, 52]] as const) {
    line(x + dx, y + dy, x + dx + 20, y + dy, INK.ink);
    line(x + dx + 10, y + dy - 4, x + dx + 10, y + dy + 4, INK.ink);
    hoop(x + dx, y + dy, 5, INK.navy);
    hoop(x + dx + 20, y + dy, 5, INK.navy);
    spot(x + dx + 10, y + dy, 3, INK.ink);
  }
  stroke(x + 44, y + 78, x + 44, y + 34, 4, INK.red);
  line(x + 44, y + 34, x + 38, y + 44, INK.red);
  line(x + 44, y + 34, x + 50, y + 44, INK.red);
  flare(x + 44, y + 22, 12, INK.red);
  spot(x + 44, y + 22, 4, INK.orange);
}

function bench(x: number, y: number): void {
  // A judge's gavel over its sound block.
  stroke(x + 16, y + 18, x + 50, y + 40, 8, INK.navy);
  line(x + 50, y + 40, x + 74, y + 60, INK.gold);
  line(x + 74, y + 60, x + 80, y + 54, INK.gold);
  fill(x + 8, y + 66, 36, 8, INK.ink);
  spot(x + 68, y + 18, 3, INK.grey);
  spot(x + 76, y + 28, 2, INK.grey);
}

function breach(x: number, y: number): void {
  // A keyboard with a padlock on its screen: a network breached by code.
  fill(x + 10, y + 14, 68, 34, INK.navy);
  fill(x + 16, y + 20, 56, 12, INK.white);
  put('AI', x + 36, y + 21, 2, INK.red);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 7; c++) fill(x + 14 + c * 9, y + 54 + r * 9, 6, 5, INK.ink);
  }
  fill(x + 62, y + 56, 16, 14, INK.gold);
  hoop(x + 70, y + 54, 6, INK.gold);
  spot(x + 70, y + 62, 2, INK.ink);
}

function pickaxe(x: number, y: number): void {
  // Crossed picks over a hard hat: a mine camp attacked.
  stroke(x + 14, y + 20, x + 74, y + 66, 5, INK.ink);
  stroke(x + 74, y + 20, x + 14, y + 66, 5, INK.ink);
  line(x + 14, y + 20, x + 30, y + 14, INK.ink);
  line(x + 74, y + 20, x + 58, y + 14, INK.ink);
  spot(x + 44, y + 44, 16, INK.gold);
  fill(x + 24, y + 44, 40, 4, INK.gold);
  line(x + 44, y + 28, x + 44, y + 20, INK.gold);
}

function tunnel(x: number, y: number): void {
  // A tunnel mouth with flames inside it.
  hoop(x + 44, y + 46, 30, INK.ink);
  fill(x + 14, y + 46, 60, 30, INK.ink);
  line(x + 30, y + 70, x + 26, y + 52, INK.orange);
  line(x + 44, y + 72, x + 44, y + 44, INK.orange);
  line(x + 58, y + 70, x + 62, y + 52, INK.orange);
  spot(x + 44, y + 62, 5, INK.red);
  spot(x + 32, y + 68, 3, INK.red);
  spot(x + 56, y + 68, 3, INK.red);
  flare(x + 44, y + 16, 10, INK.grey);
}

function atom(x: number, y: number): void {
  // A nucleus with two tilted orbits: a research centre blast.
  hoop(x + 44, y + 44, 26, INK.navy);
  for (let a = 0; a < 360; a += 4) {
    const rad = (a * Math.PI) / 180;
    dot(Math.round(x + 44 + 30 * Math.cos(rad)), Math.round(y + 44 + 14 * Math.sin(rad)), INK.blue);
  }
  spot(x + 44, y + 44, 7, INK.red);
  spot(x + 70, y + 30, 4, INK.navy);
  spot(x + 18, y + 58, 4, INK.navy);
  flare(x + 70, y + 30, 9, INK.orange);
}

function rifle(x: number, y: number): void {
  // A rifle at rest, muzzle up: an execution by firing squad.
  stroke(x + 20, y + 68, x + 66, y + 22, 5, INK.ink);
  line(x + 66, y + 22, x + 76, y + 12, INK.ink);
  line(x + 40, y + 48, x + 52, y + 58, INK.ink);
  line(x + 48, y + 40, x + 60, y + 50, INK.ink);
  fill(x + 14, y + 68, 26, 6, INK.navy);
  spot(x + 78, y + 10, 2, INK.grey);
  spot(x + 84, y + 18, 2, INK.grey);
}

function chute(x: number, y: number, w: number, h: number): void {
  // Lead art: a parachute canopy over the sea, the jet a small shape
  // above it. The whole scene stays inside its box so the caption below
  // it sits on clear paper.
  const cx = x + Math.floor(w / 2);
  const top = y + 8;
  // Canopy: a half disc with ribs.
  for (let a = 180; a <= 360; a += 4) {
    const rad = (a * Math.PI) / 180;
    dot(Math.round(cx + 52 * Math.cos(rad)), Math.round(top + 44 + 44 * Math.sin(rad)), INK.red);
  }
  for (let a = 200; a <= 340; a += 28) {
    const rad = (a * Math.PI) / 180;
    line(cx, top + 44, Math.round(cx + 52 * Math.cos(rad)), Math.round(top + 44 + 44 * Math.sin(rad)), INK.red);
  }
  fill(cx - 52, top + 44, 104, 3, INK.red);
  // Shroud lines to the harness.
  line(cx - 40, top + 47, cx - 6, top + 96, INK.ink);
  line(cx + 40, top + 47, cx + 6, top + 96, INK.ink);
  line(cx, top + 47, cx, top + 96, INK.ink);
  spot(cx, top + 104, 6, INK.navy);
  // The jet, small, above and to the right.
  stroke(cx + 8, top + 4, cx + 40, top - 8, 3, INK.navy);
  // Sea below.
  for (let i = 0; i < 3; i++) {
    const wy = y + 128 + i * 7;
    for (let xx = x; xx < x + w; xx += 18) {
      line(xx, wy, xx + 9, wy + 3, INK.blue);
      line(xx + 9, wy + 3, xx + 18, wy, INK.blue);
    }
  }
  rule(x + 8, x + w - 8, y + 152, INK.ink);
}

// ---------------------------------------------------------------------------
// Front page: masthead, date band, lead story, six panels, Fort Hood strip.
// ---------------------------------------------------------------------------

interface Panel {
  tag: string;
  head: string;
  sub: string;
  sub2: string;
  art: (x: number, y: number) => void;
  accent: number;
}

const PANELS: Panel[] = [
  {
    tag: 'UKRAINE',
    head: "RUSSIA'S OVERNIGHT BARRAGE HITS KYIV",
    sub: '123 DRONES, 25 MISSILES; 4 KILLED',
    sub2: 'FRI EVENING: 2 DEAD, 11 HURT',
    art: barrage,
    accent: INK.navy,
  },
  {
    tag: 'WASHINGTON',
    head: 'BOLTON SENTENCED TO 6 MONTHS',
    sub: '$2.25M FINE; PRISON FROM 8 FEB',
    sub2: 'CLASSIFIED DIARIES SHARED WITH FAMILY',
    art: bench,
    accent: INK.red,
  },
  {
    tag: 'CYBER',
    head: 'CHINA HACKERS USED AI TO BREACH US',
    sub: 'CIA, FBI, FARM DEPT HIT, NYT SAYS',
    sub2: 'TOOL CALLED ARTEX; EU OPENS PROBES',
    art: breach,
    accent: INK.blue,
  },
  {
    tag: 'PAKISTAN',
    head: 'MINE ATTACK KILLS 5, 30 HOSTAGES',
    sub: 'REKO DIQ CAMP STORMED IN BALOCHISTAN',
    sub2: 'BOMB TRUCK RAMS THE COMPLEX',
    art: pickaxe,
    accent: INK.gold,
  },
  {
    tag: 'CHINA',
    head: 'TUNNEL FIRE IN FUJIAN KILLS 26',
    sub: 'SEMI-TRAILER BLAZE, FRIDAY EVENING',
    sub2: 'HIGHWAY TUNNEL TRAPS DRIVERS',
    art: tunnel,
    accent: INK.orange,
  },
  {
    tag: 'RUSSIA',
    head: 'BLAST AT SAROV NUCLEAR CENTRE',
    sub: '5 KILLED AT WEAPONS RESEARCH SITE',
    sub2: 'CENTRE BUILDS THE BOMBS',
    art: atom,
    accent: INK.teal,
  },
];

const MX = 40;
const CW = W - 2 * MX;

function panel(p: Panel, x: number, y: number, w: number, h: number): void {
  rule(x, x + w - 1, y, INK.ink);
  const tx = x + 108;
  const tw = w - 120;
  put(p.tag, tx, y + 12, 2, p.accent);
  const heads = split(p.head, tw, 3);
  let hy = y + 34;
  for (const ln of heads.slice(0, 2)) {
    put(ln, tx, hy, 3, INK.ink);
    hy += 21;
  }
  put(p.sub, tx, hy + 4, 2, INK.grey);
  put(p.sub2, tx, hy + 20, 2, INK.grey);
  p.art(x + 10, y + Math.floor(h / 2) - 44);
}

function paint(): void {
  fill(0, 0, W, H, INK.paper);

  // Masthead.
  fill(0, 0, W, 8, INK.red);
  putCentred('THE WORLD IN ONE DAY', W / 2, 26, 8, INK.ink);
  // Date band.
  fill(MX, 92, CW, 34, INK.ink);
  putCentred('SATURDAY, 5 DECEMBER 2026', W / 2, 100, 3, INK.white);
  rule(MX, MX + CW - 1, 136, INK.ink);

  // Lead story: the F-16 down near the Strait of Hormuz.
  const ly = 154;
  put('STRAIT OF HORMUZ', MX + 16, ly + 12, 2, INK.red);
  put('F-16 DOWN NEAR', MX + 16, ly + 38, 6, INK.ink);
  put('HORMUZ', MX + 16, ly + 76, 6, INK.ink);
  put('PILOT EJECTS OFF OMAN, RESCUED IN UNDER AN HOUR', MX + 16, ly + 122, 2, INK.ink);
  put('CAUSE DISPUTED - IRAN: SHOOT-DOWN, THEN FRIENDLY FIRE', MX + 16, ly + 142, 2, INK.grey);
  put('WSJ: MISSILE SUSPECTED - US: UNDER INVESTIGATION', MX + 16, ly + 162, 2, INK.grey);
  // Parachute art on the right of the lead.
  const ax = W - MX - 284;
  const ay = ly + 8;
  fill(ax - 12, ay - 8, 308, 176, INK.pale);
  chute(ax, ay, 284, 160);
  putCentred('PILOT SAFE, IN GOOD CONDITION', ax + 142, ay + 152, 2, INK.grey);
  rule(MX, MX + CW - 1, ly + 198, INK.ink);

  // Grid: 2 columns x 3 rows.
  const gw = Math.floor((CW - 24) / 2);
  const gh = 138;
  const gy0 = ly + 216;
  for (let i = 0; i < 6; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    panel(PANELS[i], MX + col * (gw + 24), gy0 + row * (gh + 12), gw, gh);
  }

  // Bottom strip: Fort Hood.
  const sy = gy0 + 3 * (gh + 12) + 4;
  rule(MX, MX + CW - 1, sy, INK.ink);
  rifle(MX + 10, sy + 6);
  put('FORT HOOD', MX + 108, sy + 12, 2, INK.navy);
  put('SHOOTER EXECUTED BY FIRING SQUAD', MX + 108, sy + 34, 3, INK.ink);
  put('FIRST US MILITARY FIRING-SQUAD EXECUTION SINCE 1961', MX + 108, sy + 60, 2, INK.grey);

  // Also line and footer.
  putCentred(
    'ALSO: WALTZ NAMED PRESS SECRETARY - NVIDIA MISSES SEC DEADLINE, SHARES -8% - TRUMP DEFENDS IRAN WAR - FRANCE HALVES RUSSIAN VISAS - TANKER HIT OFF FUJAIRAH, ALL 33 CREW SAFE - TSMC 5TH ARIZONA FAB - OECD LIFTS 2026 GDP FORECAST TO 3.2%',
    W / 2,
    932,
    1,
    INK.grey,
  );
  putCentred('COMPILED FROM WIRE REPORTS - ALL TIMES UTC', W / 2, H - 24, 1, INK.grey);
}

// ---------------------------------------------------------------------------
// Run.
// ---------------------------------------------------------------------------

paint();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, toPNG());
chmodSync(outPath, 0o644);
