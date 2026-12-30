// The Sunoco at 1855 Haymaker Rd, Monroeville. Meters, +x = east, +z = south, store front on z = 0.
// Lot: measured off the satellite picture (26 px = 1 m). Looks: Safaan's Street View recording (Oct to Dec 2024), 2026-12-29.
// Inside: Safaan's word (register directly on the left as you walk in, him facing you) + the Google review photos he sent; it all lives in inside().
import { T, lam, Batch, GEO, tex, text, srnd } from './util.js';

export const DOOR = { x: -.2, z: 0 }, POST = { x: -4.75, z: -2.7, z0: -4.9, z1: -1.1 };
export const boxes = [], stations = [], bags = []; // boxes = solid things {x0,x1,z0,z1,tall}; tall ones block his view
const solid = (x, z, w, d, tall = true, tag) => { boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, tall, tag }); };
export const inStore = p => p.x > -8 && p.x < 8 && p.z < -.05 && p.z > -10;
const BLUE = '#1f3f9e', YEL = '#ffd90f', RED = '#d8232a', PAL = ['#b8402f', '#d9b23a', '#3a689f', '#5b8a55', '#c77d3a', '#6d5686', '#d9d2c2', '#a5343a', '#3f8583', '#c97f92'];

/* the diamond with the arrow through it */
export function sunoco(x, cx, cy, w) {
  x.save(); x.translate(cx, cy); x.scale(w / 512, w / 512); x.rotate(.32); x.fillStyle = '#e8442c'; x.strokeStyle = '#1d2f8f'; x.lineWidth = 9;
  x.beginPath(); [[-225, -26], [150, -26], [150, -58], [232, 0], [150, 58], [150, 26], [-225, 26], [-195, 0]].forEach(p => x.lineTo(...p)); x.closePath(); x.stroke(); x.fill(); x.rotate(-.32);
  x.fillStyle = YEL; x.lineWidth = 12; x.beginPath(); [[-236, 22], [-40, -104], [236, -22], [40, 104]].forEach(p => x.lineTo(...p)); x.closePath(); x.stroke(); x.fill();
  x.rotate(-.05); x.transform(1, 0, -.16, 1, 0, 0); text(x, 'SUNOCO', 0, 4, 96, '#1d2f8f', 'Racing Sans One', 372); x.restore();
}
/* the racing stripe on the canopy and the side of the store: red > orange > yellow, blue with a checkered flag */
function swoosh(x, w, h, flip) {
  x.save(); if (flip) { x.translate(w, 0); x.scale(-1, 1); } x.fillStyle = BLUE; x.fillRect(0, 0, w, h);
  [['#c5202b', .52], ['#e8552b', .42], ['#f59a2a', .34], ['#ffd23c', .27]].forEach(([c, k]) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * k * .8, 0); x.quadraticCurveTo(w * k * 1.05, h * .5, w * k * 1.35, h); x.lineTo(0, h); x.fill(); });
  x.fillStyle = '#c5202b'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .17, 0); x.lineTo(w * .23, h); x.lineTo(0, h); x.fill();
  for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = `rgba(90,190,255,${.75 - i * .07})`; x.save(); x.transform(1, 0, .5, 1, w * .4 + i * h * .24, j * h * .25); x.fillRect(0, 0, h * .24, h * .25); x.restore(); }
  x.restore();
}
const sign = (g, t, w, h, x, y, z, ry = 0, glow = 0, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), lam({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: glow, transparent: true, roughness: .7, ...o })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
const board = (lines, c, bg, w = 256, h = 160, edge) => tex(w, h, (q, a, b) => { q.fillStyle = bg; q.fillRect(0, 0, a, b); if (edge) { q.strokeStyle = edge; q.lineWidth = 8; q.strokeRect(6, 6, a - 12, b - 12); } lines.forEach((l, i) => text(q, l, a / 2, (i + .5) * (b - 20) / lines.length + 12, Math.min(96, (b - 20) / lines.length * .92 | 0), c, 'Rubik', a - 30)); });
function car(B, x, z, ry, c, L = 4.5, H = 0) {
  const k = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * k + b * s, z - a * s + b * k], b = (col, a, y, bz, w, h, d) => { const [X, Z] = at(a, bz); B.box(col, X, y, Z, w, h, d, ry); };
  b(c, 0, .35, 0, L, .62 + H, 1.8); b('#1c2430', -.15, .95 + H, 0, L * .56, .5, 1.62); b(c, -.15, 1.42 + H, 0, L * .5, .08, 1.6);
  for (const a of [-L * .31, L * .31]) for (const q of [-.86, .86]) { const [X, Z] = at(a, q); B.put(GEO.cyl, '#16181c', X, .36, Z, .36, .22, .36, ry, Math.PI / 2); }
  for (const e of [1, -1]) for (const q of [.6, -.6]) b(e > 0 ? '#fff3c9' : '#d2241a', e * L / 2, .6, q, .06, .16, .36);
}

export function build(scene) {
  const W = { out: new T.Group(), shell: new T.Group(), roofG: new T.Group(), inside: new T.Group(), glow: [] }; scene.add(W.out, W.shell, W.roofG, W.inside);
  outside(W); shell(W); inside(W); acts(W); return W;
}

function outside(W) {
  /* ---------- ground ---------- */
  const g = new Batch(), road = '#5d6067', walk = '#b9b1a4', lot = '#aaa49b';
  g.poly('#6f9a4c', -.06, [[-160, -110], [-160, 120], [150, 120], [150, -110]]);
  g.poly(road, -.03, [[-37, -110], [-37, 120], [-19, 120], [-23, -110]]);                                  // Broadway Blvd (Rt 130)
  g.poly(road, -.028, [[29, -20], [16.2, 21], [6, 47], [16, 47], [27, 21], [41, -20]]); g.poly(road, -.028, [[29, -20], [41, -20], [58, -70], [44, -70]]); // Haymaker Rd
  g.poly(road, -.026, [[-120, 46], [-120, 58], [110, 58], [110, 46]]);                                    // the light at the point
  g.poly(walk, -.02, [[-22.6, -14], [-21.2, 45], [-19.4, 45], [-20.8, -14]]); g.poly(walk, -.02, [[16.7, 8], [8.6, 34], [4, 45], [5.8, 45], [10.2, 34], [18.4, 8]]);
  g.poly(lot, -.01, [[-20.8, -11.5], [-20.2, 33.5], [6.2, 33.5], [9.3, 30], [18, 5.5], [22.6, -2.5], [16.5, -11.5]]);
  g.poly('#c2b8a8', 0, [[-11.2, 24], [-11.2, 33], [-.6, 33], [-.6, 24]]); g.poly('#c2b8a8', 0, [[-13, 6.4], [-13, 23], [-.4, 23], [-.4, 6.4]]); // tank pad, pad under the canopy
  g.poly('#cfc7b9', .06, [[-8.3, .02], [-8.3, 1.4], [8.3, 1.4], [8.3, .02]]);
  for (let i = 0; i < 40; i++) { const x = srnd() * 34 - 17, z = srnd() * 30 + 2; g.box(i % 4 ? '#938e86' : '#a19b92', x, -.012, z, i % 4 ? .05 + srnd() * .08 : .8 + srnd(), .014, 1 + srnd() * 3, srnd() * 3.1); }
  for (const z of [-60, -48, -36, -24, -12, 0, 12, 24, 36, 66, 78]) for (const d of [0, .35]) g.box('#e0a92c', -29.4 + z * .02 + d, -.02, z, .16, .02, 11.6);
  for (let i = 0; i < 6; i++) for (const d of [0, .35]) g.box('#e0a92c', 35 - i * 4.6 + d, -.02, -15 + i * 12, .16, .02, 12, -.36);
  for (let i = 0; i < 8; i++) { g.box('#f2efe6', -35 + i * 2, -.018, 42.5, .9, .02, 3); g.box('#f2efe6', 7.6 + i * 1.3, -.018, 43 - i * .1, .6, .02, 2.8, -.3); }
  g.mesh(W.out, { cast: false });

  /* ---------- plants ---------- */
  const o = new Batch(), far = new Batch(), autumn = ['#b8772c', '#c9922f', '#8f8a3a', '#6f8238', '#a8562a', '#5b7d35'], red = ['#9c1f38', '#7f1830', '#b32a41'];
  const bush = (x, z, s = 1, p = red) => { o.ball(p[0], x, .55 * s, z, .78 * s, .66 * s, .74 * s); for (let i = 0; i < 6; i++) o.ball(p[i % p.length], x + (srnd() - .5) * s, (.4 + srnd() * .55) * s, z + (srnd() - .5) * s, .42 * s); };
  const tree = (x, z, s = 1, p = autumn) => { far.cyl('#6b5140', x, 0, z, .2 * s, 2.6 * s); const c = srnd() * p.length | 0; for (let i = 0; i < 6; i++) far.ball(p[(c + (i > 3 ? 1 : 0)) % p.length], x + (srnd() - .5) * 2.4 * s, (3.4 + srnd() * 1.6) * s, z + (srnd() - .5) * 2.4 * s, 1.4 * s, 1.2 * s, 1.4 * s); };
  const pine = (x, z, s = 1) => { far.cyl('#5d4636', x, 0, z, .2 * s, 1.4 * s); for (let i = 0; i < 4; i++) far.put(GEO.cone, i % 2 ? '#2f4f37' : '#38593d', x, (1.9 + i * 1.45) * s, z, (1.9 - i * .4) * s, 2.1 * s, (1.9 - i * .4) * s, i); };
  o.poly('#a89f92', .12, [[16.6, 8.3], [10.2, 24.6], [8, 23.4], [8.6, 20], [13.6, 9]]); o.poly('#7ba152', .14, [[16.3, 8.8], [10.1, 24.1], [9.2, 23.6], [14.9, 9]]); o.poly('#7a4038', .15, [[14.8, 9], [9.2, 23.4], [8.4, 22.8], [9, 20.2], [13.8, 9.3]]);
  const dry = ['#b6a23c', '#8e7b35', '#77883a']; for (const [x, z, s, d] of [[14, 9.9, 1], [13.1, 12.3, .8, 1], [12.4, 14.4, 1.05, 1], [11.4, 16.9, .8, 1], [10.5, 19, 1.15], [9.5, 21.8, 1]]) bush(x, z, s, d ? dry : red);
  for (const [x, z, w, d] of [[13.4, 11.4, 2.6, 4.5], [11.4, 16.4, 2.6, 5.4], [9.9, 21.3, 2, 4.4]]) solid(x, z, w, d, false);
  o.poly('#7ba152', .1, [[-19.4, 33.6], [-18.6, 45], [3.8, 45], [8.4, 33.6]]); for (const [x, z, s] of [[-16.6, 34.8, 1.2], [-14.6, 34.4, 1.3], [-12.4, 34.5, 1.2], [-4.4, 34.2, 1.3], [-2.2, 34.2, 1.3], [.2, 34.4, 1.2], [2.2, 34.8, 1]]) bush(x, z, s);
  for (const z of [-9, -5.6, -3.4]) bush(-20.6, z, .8);
  for (const [x, z, s] of [[3, -17, 1.4], [15.6, -14, 1.2], [21, -17, 1.4], [11, -21, 1.5], [33, 22, 1.3], [38, 7, 1.4], [28, 34, 1.3], [-60, -30, 1.6], [-66, 40, 1.7]]) tree(x, z, s);
  for (const [x, z, s] of [[-13, -14, 1.1], [-10, -16.5, 1.2], [-2, -14.6, 1.25], [1.4, -14, 1], [-16.4, -18, 1.3]]) pine(x, z, s);
  // the hill behind, full of fall colors, and the green field on the other side of Broadway
  for (let i = 0; i < 150; i++) { const a = srnd(), x = -40 + a * 130, k = srnd(), z = -45 - k * 34, y = k * 17 * Math.sin(Math.PI * Math.min(1, a * .9 + .15)); far.ball(autumn[srnd() * 6 | 0], x, y + 1.6, z, 3.4 + srnd() * 2, 3 + srnd() * 1.6, 3.4); }
  o.poly('#79a953', -.02, [[-120, -110], [-120, -14], [-40, -14], [-40, -110]]);

  /* ---------- back corners ---------- */
  o.poly('#c9b9a2', .01, [[8.4, -10], [8.4, -.6], [12.4, -.6], [14.6, -5.5], [14.6, -10]]); o.box('#e6c21e', 11, 0, -.5, 5.4, .16, .18, .12);
  for (let i = 0; i < 3; i++) o.box('#7fb2cf', 10.9 + i * 1.75, 0, -7.4, 1.65, 1.9, .1, (i - 1) * .06); o.box('#2f62a8', 15.6, 0, -8.9, 2, 1.5, 1.6); solid(13.2, -8.6, 7, 2.6);
  o.box('#f4f4f1', 8.22, 0, -1.6, .06, 2.05, .95); o.box('#8a6a4a', 8.7, 0, -3.6, .8, 1.15, .9); for (let i = 0; i < 3; i++) o.box('#e2231a', 8.65, i * .34, -4.6, .7, .32, .7); o.box('#1c4fc0', 8.65, 0, -5.6, .6, 1.6, .9); o.box('#22252b', 8.65, 0, -6.7, .5, 1.4, .8); solid(8.7, -5, 1, 4.6); // milk crates and the blue Pepsi rack by the side door
  o.box('#eef0ef', -11.8, 0, -9.6, 4, 2.3, 2.2); o.box('#cfd3d4', -11.8, 2.3, -9.6, 4.2, .2, 2.4); for (const x of [-12.8, -10.8]) o.box('#dfe2e2', x, 0, -8.48, .9, 2, .04); solid(-11.8, -9.6, 4, 2.3); // white shed
  o.box('#e3e9ee', -8.75, 0, -4.4, .9, 1.7, 1.9); o.box('#5a7f9d', -9.22, .3, -4.4, .04, 1.1, 1.6); solid(-8.75, -4.4, .95, 1.9);                                 // ice box on the west wall
  car(o, -13.4, -4.6, 1.45, '#15171b', 4.4, .22); solid(-13.4, -4.6, 2, 4.6, false, 'car');                                                                   // the black Jeep parked there

  /* ---------- front walk ---------- */
  o.box('#e6c21e', -4.3, .06, 1.42, 8, .1, .14); for (const x of [-1.75, 7.7]) o.cyl('#f0c81c', x, 0, 1.2, .11, 1.25); solid(-1.75, 1.2, .22, .22, false); solid(7.7, 1.2, .22, .22, false);
  o.box(BLUE, 7.9, .9, 1.34, .5, 1.5, .05); o.cyl('#2a2d33', 1.5, 0, .75, .3, 1); solid(1.5, .75, .5, .5, false);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - (r > 2 ? r - 2 : 0); i++) o.put(GEO.ball, ['#d8402a', '#c22f22', '#e0643a'][(i + r) % 3], 2.5 + i * .42 + (r % 2) * .16, .26 + r * .3, .62 + (srnd() - .5) * .1, .27, .19, .36, srnd()); solid(3.6, .62, 2.7, .85, false); // the pile of firewood in red mesh
  sign(W.out, tex(128, 384, (q, a, b) => { q.fillStyle = '#d32a1e'; q.fillRect(0, 0, a, b); q.fillStyle = '#ff7a2a'; q.beginPath(); q.roundRect(28, 130, 72, 220, 18); q.fill(); text(q, 'COLD', 64, 46, 46, '#fff', 'Racing Sans One', 110); text(q, 'DRINKS', 64, 94, 40, '#fff', 'Racing Sans One', 112); }), .8, 2.2, 5.3, 1.35, .24, 0, .1);

  /* ---------- pumps and canopy ---------- */
  const pumps = [[-10.2, 10], [-4.2, 10], [-9.6, 18.5], [-3.6, 18.5]]; W.pumps = pumps.map(([x, z]) => ({ x, z }));
  const pumpT = tex(256, 512, (x, w, h) => { swoosh(x, w, 130); text(x, 'SUNOCO', w / 2, 66, 54, YEL); x.fillStyle = '#20242d'; x.fillRect(0, 130, w, h); x.fillStyle = '#0c1026'; x.fillRect(24, 156, 208, 110); text(x, '$6.98', 128, 216, 74, '#ff5140'); for (let i = 0; i < 3; i++) { x.fillStyle = [YEL, '#ffffff', '#e8442c'][i]; x.fillRect(28 + i * 70, 290, 58, 44); text(x, ['87', '89', '93'][i], 57 + i * 70, 314, 34, '#14182a', 'Rubik'); } x.fillStyle = '#e8442c'; x.fillRect(0, 440, w, 72); x.fillStyle = '#2f62c8'; x.fillRect(0, 412, w, 28); });
  pumps.forEach(([x, z]) => {
    o.box('#cfc9be', x, 0, z, 1.6, .18, 3.4); o.box('#20242d', x, .18, z, .9, 2.05, .8); o.box(BLUE, x, 2.2, z, 1, .1, .9); o.box('#aeb3ba', x, .18, z - 1.2, .34, 4.7, .34);
    for (const s of [1, -1]) { sign(W.out, pumpT, .76, 1.98, x + s * .46, 1.2, z, s * Math.PI / 2, .35); o.box('#15171c', x + s * .52, .8, z + .3, .1, .42, .1); o.box('#e8442c', x + s * .52, 1.2, z + .3, .1, .12, .1); for (const e of [-.5, .5]) o.box('#f0c81c', x + e, 0, z + s * 1.75, .09, .85, .09); o.box('#f0c81c', x, .8, z + s * 1.75, 1.1, .09, .09); }
    solid(x, z, 1.4, 3.5, true, 'pump');
  });
  o.cyl('#2a2d33', -6.9, 0, 18.5, .3, .95); for (const x of [-9.2, -7.2, -5.2]) o.cyl('#f5f3ee', x, 0, 24.6, .45, .03).cyl('#8f8578', x, 0, 27.6, .2, .035).cyl('#8f8578', x, 0, 29.8, .2, .035);
  const cp = new Batch(); cp.box('#f1f1ee', -6.9, 4.8, 14.4, 10.2, .2, 15.6); W.canopy = cp.mesh(W.out, { cast: false }); W.canopy.material.transparent = true;
  // long sides: red "Official Fuel" end near the store, checkers, SUNOCO at the street end. South side: SUNOCO in the middle.
  const longT = f => tex(1024, 80, (x, w, h) => { swoosh(x, w, h, f); text(x, 'OFFICIAL FUEL', f ? w - 84 : 84, 28, 26, '#fff'); text(x, 'OF NASCAR', f ? w - 84 : 84, 54, 24, '#fff'); text(x, 'SUNOCO', f ? 140 : w - 140, 42, 62, YEL); });
  W.canopySigns = [sign(W.out, longT(true), 15.7, 1.2, -1.75, 5.1, 14.4, Math.PI / 2, .3), sign(W.out, longT(false), 15.7, 1.2, -12.05, 5.1, 14.4, -Math.PI / 2, .3), sign(W.out, tex(640, 75, (x, w, h) => { swoosh(x, w, h); text(x, 'SUNOCO', w * .72, 40, 60, YEL); }), 10.3, 1.2, -6.9, 5.1, 22.25, 0, .3), sign(W.out, tex(640, 75, (x, w, h) => { swoosh(x, w, h, true); }), 10.3, 1.2, -6.9, 5.1, 6.55, Math.PI, .3)];
  W.lamps = new T.Group(); for (const [x, z] of pumps) { const m = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), new T.MeshBasicMaterial({ color: '#fff7dc' })); m.rotation.x = Math.PI / 2; m.position.set(x + .9, 4.76, z); W.lamps.add(m); } W.out.add(W.lamps);

  /* ---------- cars seen in the satellite picture ---------- */
  car(o, 6.3, 3.6, .04, '#f4f4f2'); solid(6.3, 3.6, 4.6, 1.9, false, 'car');
  { const x = 6.2, z = 18.2, r = -1.1, c = Math.cos(r), s = Math.sin(r), b = (col, a, y, w, h, d) => o.box(col, x + a * c, y, z - a * s, w, h, d, r); b('#f7f7f5', -.7, .7, 4.1, 2.3, 2.1); b('#f0f0ee', 2.1, .5, 1.5, 1.6, 2); b('#1c2430', 2.45, 1.35, .9, .6, 1.86); for (const a of [-1.8, 1.9]) b('#16181c', a, 0, .8, .8, 2.06); solid(x - .2, z + .1, 3.2, 5.2, true, 'truck'); }
  W.car = (col, L) => { const B = new Batch(), G = new T.Group(); car(B, 0, 0, 0, col, L); B.mesh(G); return G; };

  /* ---------- signs on the lot ---------- */
  o.box('#eef0f2', -7.9, 0, 32.4, 1.9, 6.6, .36); solid(-7.9, 32.4, 2.1, .6, true, 'sign'); W.price = tex(256, 832, () => { });
  W.setPrice = p => W.price.redraw((x, w, h) => { x.fillStyle = '#f2f3f5'; x.fillRect(0, 0, w, h); x.fillStyle = BLUE; x.fillRect(14, 14, w - 28, 200); sunoco(x, w / 2, 114, 214); text(x, 'CHOICE', w / 2, 256, 46, '#d2552a', 'Rubik', 200); text(x, 'TOBACCO &', w / 2, 302, 36, '#14182a', 'Rubik', 210); text(x, 'FOOD MART', w / 2, 344, 36, '#14182a', 'Rubik', 210);
    [[p, 'REGULAR'], [(+p + .92).toFixed(2), 'DIESEL']].forEach(([n, l], i) => { x.fillStyle = '#c5202b'; x.fillRect(14, 384 + i * 170, w - 28, 154); x.fillStyle = '#0a0d1c'; x.fillRect(26, 420 + i * 170, w - 52, 106); text(x, l, w / 2, 404 + i * 170, 26, '#fff', 'Rubik'); text(x, n, w / 2, 478 + i * 170, 92, '#ff4433', 'Racing Sans One', 196); }); x.fillStyle = BLUE; x.fillRect(14, 730, w - 28, 86); text(x, 'OPEN TILL 11', w / 2, 776, 32, YEL, 'Rubik', 210); });
  W.setPrice('6.98'); for (const s of [1, -1]) W.glow.push(sign(W.out, W.price, 1.86, 6.05, -7.9, 3.5, 32.4 + s * .19, s > 0 ? 0 : Math.PI, .4));
  // "Play here" lottery board on the island, and the race banner that leans on its yellow pole
  const play = tex(160, 288, (q, a, b) => { q.fillStyle = '#15171c'; q.fillRect(0, 0, a, b); q.fillStyle = '#e9f58c'; q.fillRect(10, 10, a - 20, b - 20); q.fillStyle = '#2aa84f'; q.fillRect(44, 34, 72, 84); text(q, 'PLAY', 80, 176, 50, '#14182a', 'Rubik'); text(q, 'HERE!', 80, 226, 48, '#14182a', 'Rubik', 132); });
  for (const s of [0, Math.PI]) { sign(W.out, play, .85, 1.5, 11.9, .95, 16.6 - .02 * Math.cos(s), .35 + s); }
  const race = tex(160, 340, (q, a, b) => { q.fillStyle = '#16306f'; q.fillRect(0, 0, a, b); q.fillStyle = '#4b86c9'; q.fillRect(0, 0, a, 120); text(q, 'FROM', 80, 160, 38, '#fff'); text(q, 'NASCAR', 80, 200, 38, '#fff', 'Racing Sans One', 144); text(q, 'TO YOUR CAR', 80, 240, 38, '#fff', 'Racing Sans One', 144); sunoco(q, 80, 296, 110); });
  for (const [x, z, ry, rz] of [[17, 7.4, .5, .2], [6.6, 32.2, .3, 0]]) { o.cyl('#f0c81c', x, 0, z, .1, 2.2); for (const s of [0, Math.PI]) { const m = sign(W.out, race, .95, 2, x + .16 * Math.sin(ry + s), 1.15, z + .16 * Math.cos(ry + s), ry + s, .1); m.rotation.z = s ? -rz : rz; } }

  /* ---------- around it ---------- */
  for (const [x, z] of [[-20.4, 25], [-20, 3], [17.8, 27], [20.5, -6]]) { o.cyl('#77695a', x, 0, z, .17, 10); for (const y of [8.4, 9.3]) o.box('#77695a', x, y, z, 2.4, .12, .12); }
  for (const x of [-21.5, -20.6, -19.7]) o.box('#23262c', x, 9.6, 10, .035, .035, 74, .012); o.cyl('#2d3036', 3.6, 0, 32.6, .12, 6.4); o.box('#2d3036', 3.2, 6.3, 32.6, 1, .1, .3);
  o.cyl('#c9ccd2', -1, 0, 46.3, .18, 7); o.box('#c9ccd2', -7, 6.6, 46.3, 12, .16, .16); for (const x of [-11, -8]) { o.box('#b97a22', x, 5.4, 46.4, .4, 1.1, .35); o.ball('#ff3b30', x, 6.2, 46.6, .13); }
  sign(W.out, board(['AUTO', 'PARTS'], '#ffd90f', '#d8232a', 256, 150), 5, 2.9, -39.5, 7, -2, 1.2, .2, { side: T.DoubleSide }); o.box('#2b2d33', -39.6, 0, -2, .9, 5.6, .9);
  o.box('#b3a48f', -54, 0, 20, 16, 4.4, 20); o.box('#8d8172', -54, 4.4, 20, 16.4, .8, 20.4); o.box('#2b2b2e', -45.9, 1.4, 22, .1, 2.6, 12); sign(W.out, tex(256, 256, (q) => { q.fillStyle = '#3a2a22'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#f0a23c'; q.beginPath(); q.arc(128, 128, 96, Math.PI, 0); q.fill(); q.fillRect(32, 158, 192, 56); text(q, 'BURGERS', 128, 140, 46, '#d62300', 'Rubik', 184); }), 3.4, 3.4, -45.8, 6.4, 14, Math.PI / 2, .2);
  for (let i = 0; i < 7; i++) car(o, -41.5, -6 + i * 5.6, .3, ['#b8322a', '#dfe3e8', '#7f91a5', '#1c5fb8', '#dfe3e8', '#39465a', '#b8322a'][i]);
  for (const [x, z, c, r] of [[38, -4, '#e6e6e1', '#5a5f6a'], [36, 9, '#b0533d', '#5b4a44'], [31, 24, '#8f4636', '#3f4a3f'], [44, 24, '#dfe3ea', '#59616e'], [22, -30, '#e8dfc3', '#6b5c55']]) { o.box(c, x, 0, z, 7, 3.2, 8, .3); for (let i = 0; i < 5; i++) o.box(r, x, 3.2 + i * .4, z, 7.8 - i * 1.6, .42, 8.8, .3); o.box('#2b333d', x - 3.4, 1.1, z + 1.4, .3, 1.1, 1.2, .3); }
  o.mesh(W.out); W.far = far.mesh(W.out, { cast: false });
}

function shell(W) {
  const wall = '#eceae4', H = 2.95, s0 = new Batch(), low = new Batch(), up = new Batch();
  s0.box(wall, 0, 0, -10.1, 16.4, H, .2); s0.box(wall, -8.1, 0, -5, .2, H, 10.2); s0.mesh(W.shell);                                   // back and west walls always show
  low.box(wall, 8.1, 0, -5, .2, .8, 10.2); low.box(wall, -4.8, 0, .1, 6.6, .8, .2); low.box(wall, 4.6, 0, .1, 7, .5, .2); low.mesh(W.shell); // cut-away height
  up.box(wall, 8.1, .8, -5, .2, H - .8, 10.2); up.box(wall, -4.8, .8, .1, 6.6, H - .8, .2); up.box(wall, 6.9, .5, .1, 2.4, H - .5, .2); up.box(wall, 0, 2.45, .1, 16.2, H - 2.45, .2); for (const x of [-1.45, 1.05, 3.4, 5.65]) up.box('#c9cdd2', x, .5, .1, .12, 2, .22);
  W.front = new T.Group(); W.shell.add(W.front); up.mesh(W.front);
  const glass = new T.Mesh(new T.PlaneGeometry(4.6, 1.95), lam({ color: '#8fb4cc', transparent: true, opacity: .25, roughness: .1, depthWrite: false })); glass.position.set(3.4, 1.48, .1); W.front.add(glass);
  // left half: two posters on a solid wall (the register is right behind it). Right half: OPEN / LOTTO / ATM neon in the window.
  const F = (t, w, h, x, y, glow = .05) => sign(W.front, t, w, h, x, y, .23, 0, glow);
  F(tex(200, 256, (q, a, b) => { q.fillStyle = '#fff'; q.fillRect(0, 0, a, b); [['#d8322a', 0], ['#f59a2a', 30], ['#1f3f9e', 60], ['#4b86c9', 90]].forEach(([c, d]) => { q.fillStyle = c; q.beginPath(); q.moveTo(0, 40 + d); q.lineTo(a, 0 + d); q.lineTo(a, 24 + d); q.lineTo(0, 64 + d); q.fill(); }); sunoco(q, 100, 196, 170); }), 1.35, 1.6, -6.2, 1.55);
  F(tex(200, 220, (q, a, b) => { q.fillStyle = '#20386f'; q.fillRect(0, 0, a, b); q.fillStyle = '#93a7c4'; q.fillRect(12, 12, a - 24, 110); text(q, 'SHNACKZ', 100, 66, 44, YEL, 'Racing Sans One', 168); text(q, '2 FOR $5', 100, 160, 44, '#fff', 'Rubik', 170); text(q, 'NO REFUNDS', 100, 196, 22, '#fff', 'Rubik', 170); }), 1.25, 1.35, -3.6, 1.65);
  F(tex(420, 256, (q) => { text(q, 'OPEN', 110, 70, 88, '#e9fff6'); text(q, 'LOTTO', 104, 150, 62, '#e9fff6'); text(q, 'ATM', 316, 190, 84, '#e9fff6'); q.strokeStyle = '#7dffd0'; q.lineWidth = 4; q.strokeRect(10, 16, 200, 176); }), 2.5, 1.5, 2.55, 1.55, .9);
  // white band with the banner: left "That's what I like", middle Choice Tobacco & Food Mart, right "Welcome to Sunoco"; racing stripe on the Haymaker side
  const f = new Batch(); f.box('#5b6473', 0, H + 1.45, -5, 16.4, .12, 10.6); f.box('#f4f4f1', 0, H, .55, 17.2, 1.55, .7); f.box('#f4f4f1', 0, H, -10.3, 17.2, 1.55, .4); f.box('#f4f4f1', 8.4, H, -5, .4, 1.55, 11.4); f.box('#f4f4f1', -8.4, H, -5, .4, 1.55, 11.4);
  for (const x of [-1.5, 3.1]) { f.box('#4c5057', x, H + 1.5, -8, 1.5, .8, 1.9); } W.roof = f.mesh(W.roofG);
  const ban = tex(2048, 144, (q, a, b) => { const gr = q.createLinearGradient(0, 0, a, 0); gr.addColorStop(0, '#1f4fae'); gr.addColorStop(.42, BLUE); gr.addColorStop(1, '#2f79d0'); q.fillStyle = gr; q.fillRect(0, 0, a, b); text(q, 'THAT’S WHAT I LIKE', 400, 76, 84, '#fff', 'Rubik', 620); q.fillStyle = '#e9f0ff'; q.beginPath(); q.arc(764, 72, 34, 0, 7); q.fill(); q.fillStyle = '#d8232a'; q.beginPath(); q.arc(764, 72, 34, Math.PI, 0); q.fill();
    q.fillStyle = '#17140f'; q.fillRect(834, 0, 430, b); text(q, 'CHOICE', 1049, 34, 52, '#e98a4b', 'Rubik', 400); text(q, 'TOBACCO & FOOD MART', 1049, 96, 44, '#fff', 'Rubik', 404); text(q, 'WELCOME TO SUNOCO', 1650, 76, 80, '#fff', 'Rubik', 620); });
  W.glow.push(sign(W.roofG, ban, 16.9, 1.18, 0, H + .72, .92, 0, .25), sign(W.roofG, tex(1024, 110, (q, w, h) => { q.fillStyle = BLUE; q.fillRect(0, 0, w, h); [['#c5202b', .86], ['#e8552b', .74], ['#f59a2a', .64], ['#ffc12c', .56]].forEach(([c, k]) => { q.fillStyle = c; q.beginPath(); q.moveTo(0, 0); q.lineTo(w * k * .5, 0); q.quadraticCurveTo(w * k * .86, h * .3, w * k, h); q.lineTo(0, h); q.fill(); }); }), 11, 1.18, 8.62, H + .72, -4.7, Math.PI / 2, .25), sign(W.roofG, tex(1024, 110, (q, w, h) => { q.fillStyle = BLUE; q.fillRect(0, 0, w, h); text(q, 'WELCOME TO SUNOCO', w / 2, 58, 84, '#fff', 'Rubik', 900); }), 11, 1.18, -8.62, H + .72, -4.7, -Math.PI / 2, .25));
  boxes.push({ x0: -8.3, x1: 8.3, z0: -10.4, z1: -9.9, tall: true }, { x0: -8.4, x1: -7.95, z0: -10.2, z1: .2, tall: true }, { x0: 7.95, x1: 8.4, z0: -10.2, z1: .2, tall: true }, { x0: -8.3, x1: -1.25, z0: -.08, z1: .25, tall: true }, { x0: .85, x1: 8.3, z0: -.08, z1: .25, tall: true });
  const leaf = () => { const G = new T.Group(), a = new T.Mesh(new T.BoxGeometry(1, 2.4, .06), lam({ color: '#a9cbe0', transparent: true, opacity: .3, roughness: .1 })); G.add(a); const B = new Batch(); for (const s of [-.5, .5]) B.box('#2b2f3a', s, -1.2, 0, .08, 2.4, .1); B.box('#2b2f3a', 0, -1.2, 0, 1, .1, .1).box('#2b2f3a', 0, 1.1, 0, 1, .1, .1).box('#e8442c', 0, -.1, .05, .9, .1, .03); B.mesh(G); W.shell.add(G); return G; };
  W.doors = [leaf(), leaf()]; W.setDoor = k => { W.doors[0].position.set(-.7 - k * .95, 1.2, .04); W.doors[1].position.set(.3 + k * .95, 1.2, .04); }; W.setDoor(0);
}

function inside(W) {
  // From the Google review photos Safaan sent (Oct 2026): back wall = "Welcome to Choice Foodmart" coolers with the Live Bait pillar, Haymaker wall = "Thank you for patronizing" Pepsi, Coke and Monster coolers,
  // three rows of shnackz running toward them, shirt rack and Sweet Spot rack at the near end, lottery and Snapple at the front window, two TVs hanging from the ceiling toward the register.
  const ft = tex(256, 256, x => { x.fillStyle = '#6f675c'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#bdb09d' : '#b5a895'; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); for (let k = 0; k < 9; k++) { x.fillStyle = `rgba(${k % 2 ? '90,78,64' : '235,226,210'},.10)`; x.fillRect(i * 128 + 6 + srnd() * 80, j * 128 + 6 + srnd() * 80, 34, 26); } } }); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(12, 7.5);
  const floor = new T.Mesh(new T.PlaneGeometry(16, 10), lam({ map: ft, roughness: .5 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, .012, -5); floor.receiveShadow = true; W.inside.add(floor);
  const n = new Batch(), I = W.inside;
  /* register: walk in, it is right there on your left, and he is behind it looking at you */
  n.box('#22252d', -3.3, 0, -3.15, .95, 1.02, 5); n.box('#f2ede2', -3.3, 1.02, -3.15, 1.1, .08, 5.1); for (const y of [.12, .5, .9]) n.box('#6dffa0', -2.8, y, -3.15, .03, .03, 4.9); for (let r = 0; r < 2; r++) for (let i = 0; i < 20; i++) n.box(PAL[((i / 3 | 0) * 3 + r) % 10], -2.83, .17 + r * .38, -5.5 + i * .245, .05, .26, .15); solid(-3.3, -3.15, 1.05, 5.1, false, 'counter');
  n.box('#23262e', -3.45, 1.1, -2.5, .55, .3, .6); n.box('#101319', -3.32, 1.4, -2.5, .08, .42, .55); n.box('#7ee0a0', -3.27, 1.47, -2.5, .02, .26, .42);
  n.box('#b9d7ea', -3.1, 1.1, -4.9, .6, .62, 1.2); for (let i = 0; i < 12; i++) n.box(PAL[i % 9], -2.79, 1.14 + (i % 3) * .19, -5.35 + (i >> 2) * .3, .03, .15, .24);
  for (let i = 0; i < 6; i++) n.box(PAL[i], -3.05, 1.1, -1.72 + i * .16, .3, .26, .13); n.cyl(RED, -3.1, 1.1, -3.5, .1, .5);
  n.box('#d9d5cc', -6.05, 0, -3.6, .16, 2.95, 7.2); n.box('#d9d5cc', -7, 0, -7.1, 2, 2.95, .16); n.box('#8b8579', -7.1, 2.9, -3.6, 2, .06, 7); solid(-7.05, -3.55, 2.1, 7.2); // back room behind him
  for (let r = 0; r < 5; r++) { n.box('#3a3d45', -5.82, .4 + r * .42, -3.2, .34, .05, 5.6); n.box('#6dffa0', -5.66, .38 + r * .42, -3.2, .02, .03, 5.6); for (let i = 0; i < 25; i++) n.box(PAL[((i / 4 | 0) * 7 + r * 3) % 10], -5.76, .45 + r * .42, -5.85 + i * .222, .2, .29, .17); } solid(-5.8, -3.2, .4, 5.7, false);
  /* a cooler with bottles; face = z (back wall) or x (right wall) */
  const fridge = (x, z, w, face, hd, hc, shelves = 5) => { const H = 2.15, px = (a, d) => face === 'z' ? [x + a, z + d] : [x - d, z + a], b = (c, a, y, d, ww, h, dd) => { const [X, Z] = px(a, d); n.box(c, X, y, Z, face === 'z' ? ww : dd, h, face === 'z' ? dd : ww); }; b('#15171c', 0, 0, 0, w, H, .7); b('#eef7ff', 0, .26, .36, w - .16, H - .5, .02); if (hc) b(hc, 0, H - .3, .37, w - .04, .28, .05); const k = Math.max(2, w / .17 | 0);
    for (let r = 0; r < shelves - 1; r++) for (let i = 0; i < k - 1; i++) { const [X, Z] = px(-w / 2 + .17 + i * (w - .34) / Math.max(1, k - 2), .4); n.can(PAL[((x * 7 + z * 3 | 0) + r * 3 + (i >> 2) + 40) % 10], X, .3 + r * .38, Z, .062, .28); } b('#0f1115', 0, 0, .37, w, .22, .05);
    if (hd) { const [X, Z] = px(0, .41); sign(I, tex(256, 64, (q) => { q.fillStyle = hc; q.fillRect(0, 0, 256, 64); text(q, hd, 128, 34, 46, '#fff', 'Rubik', 236); }), w - .06, .27, X, H - .15, Z, face === 'z' ? 0 : -Math.PI / 2, .7); } };
  W.coolerDoors = []; const door = (x, z, w) => { const d = new T.Group(); const B = new Batch(); B.box('#101216', w - .03, -.93, 0, .07, 1.86, .08).box('#101216', .03, -.93, 0, .07, 1.86, .08).box('#c7ccd4', w - .12, -.25, .06, .04, .6, .05); B.mesh(d, { cast: false }); d.position.set(x - w / 2, 1.17, z); I.add(d); W.coolerDoors.push(d); };
  /* back wall, left to right: iced tea, milk and juice, pillar with Live Bait, five walk-in doors with the Energy Zone sign */
  fridge(-3.3, -9.5, 1.5, 'z'); door(-3.3, -9.04, 1.46); fridge(-1.95, -9.5, .85, 'z'); door(-1.95, -9.04, .8); sign(I, board(['ICED TEA'], '#ffd23c', '#c8452f', 256, 64), 1.3, .33, -3.3, 2.32, -9.1, 0, .2);
  n.box('#e6e3dc', -1.05, 0, -9.45, .75, 2.95, .95); n.box('#a9a7a2', -1.05, .9, -9.44, .77, .4, .95); for (let i = 0; i < 5; i++) { fridge(-.05 + i * 1.02, -9.5, 1, 'z'); door(-.05 + i * 1.02, -9.04, .96); }
  sign(I, tex(180, 240, (q, a, b) => { q.fillStyle = '#fff'; q.fillRect(0, 0, a, b); text(q, 'LIVE', 90, 48, 64, '#e0701f', 'Rubik', 160); text(q, 'BAIT', 90, 106, 64, '#e0701f', 'Rubik', 160); q.strokeStyle = '#e0701f'; q.lineWidth = 9; q.beginPath(); q.arc(90, 184, 38, 0, 7); q.stroke(); q.lineWidth = 11; q.lineCap = 'round'; q.beginPath(); q.moveTo(68, 190); q.quadraticCurveTo(80, 160, 92, 186); q.quadraticCurveTo(102, 206, 112, 176); q.stroke(); }), .66, .88, -1.05, 1.75, -8.96, 0, .1); sign(I, board(['ENERGY ZONE'], '#ffd23c', '#22252b', 256, 56), 1.1, .24, 2, 2.34, -9.08, 0, .4);
  const band = (s, w) => tex(1536, 150, (q, a, b) => { q.fillStyle = '#3f489e'; q.fillRect(0, 0, a, b); s.forEach((l, i) => text(q, l, a * w, 44 + i * 64, 62, '#fff', 'Rubik', a * w * 1.8)); text(q, 'delicious. refreshing.', a * .72, 78, 50, '#dfe4ff', 'Rubik', 460); q.fillStyle = '#fff'; q.beginPath(); q.arc(a - 80, 75, 46, 0, 7); q.fill(); q.fillStyle = RED; q.beginPath(); q.arc(a - 80, 75, 42, Math.PI, 0); q.fill(); q.fillStyle = '#1f4fae'; q.beginPath(); q.arc(a - 80, 75, 42, .25, Math.PI - .25); q.fill(); });
  sign(I, band(['WELCOME TO', 'CHOICE FOODMART'], .27), 11.8, 1.05, 2.05, 3.02, -9.0, 0, .3); n.box('#3f489e', 2.05, 2.5, -9.3, 11.8, 1.05, .5); solid(1.95, -9.45, 12.1, .98);
  /* right wall (Haymaker side): Pepsi, more doors, Coke, Monster, cases stacked on top */
  for (const [z, w, h, c] of [[-8.4, .9, '', '#15171c'], [-7.05, 1.7, 'pepsi', '#1f4fae'], [-5.35, 1.6, '', '#15171c'], [-3.9, 1.2, 'Coca-Cola', '#d2141e'], [-2.75, 1, 'MONSTER', '#20242b']]) { fridge(7.55, z, w, 'x', h, h && c); for (let i = 0; i < 3; i++) n.box(PAL[(i * 3 + (z * -2 | 0)) % 10], 7.6, 2.15, z - w / 3 + i * w / 3, .5, .26, w / 3.4); }
  sign(I, band(['THANK YOU FOR', 'PATRONIZING'], .2), 8, 1, 7.92, 3, -5, -Math.PI / 2, .3); solid(7.55, -5.5, .95, 6.8);
  /* three rows of shnackz, with a gap halfway */
  const row = (x, z) => { const L = 2.1; n.box('#1c1d22', x, 0, z, L, .14, .8); n.box('#2a2b31', x, .14, z, L, 1.36, .06); for (let r = 0; r < 4; r++) { const d = .74 - r * .1; n.box('#1c1d22', x, .14 + r * .34, z, L, .03, d); for (const s of [-1, 1]) { n.box('#8e1b2c', x, .1 + r * .34, z + s * d / 2, L, .07, .03); for (let k = 0; k < 9; k++) n.box(PAL[((k / 3 | 0) * 3 + r * 5 + (s > 0 ? 2 : 0) + ((x + z) * 3 | 0) + 60) % 10], x - L / 2 + .13 + k * .23, .18 + r * .34, z + s * (d / 2 - .1), .19, .17 + srnd() * .1, .15, s * srnd() * .15); } } solid(x, z, L, .82, true, 'shelf'); for (const s of [-1, 1]) for (const dx of [-.5, .5]) bags.push({ x: x + dx, z: z + s * .68, y: .8 }); };
  for (const z of [-6.9, -4.8, -2.7]) for (const x of [1.7, 4.7]) row(x, z);
  for (let i = 0; i < 9; i++) n.cyl(['#7a3fc0', '#3a7be0', '#e24a8a'][i % 3], .85 + i * .2, 1.5, -6.9, .05, .34); // toy wands on top of the first row
  const st = tex(512, 128, (q, a, b) => { q.fillStyle = YEL; q.fillRect(0, 0, a, b); text(q, 'SHNACKZ', a / 2, b / 2 + 4, 104, '#1d2f8f', 'Racing Sans One', 480); }); for (const z of [-6.9, -4.8]) sign(I, st, 1.5, .38, 4.7, 1.75, z, 0, .25, { side: T.DoubleSide });
  sign(I, tex(512, 150, (q, a, b) => { const g = q.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#2d7fc4'); g.addColorStop(1, '#e8f4ff'); q.fillStyle = g; q.fillRect(0, 0, a, b); for (const [x, c] of [[70, '#f3c04a'], [170, '#4a2a1c']]) { q.fillStyle = c; q.beginPath(); q.roundRect(x - 44, 48, 88, 56, 22); q.fill(); q.fillStyle = '#fff'; q.fillRect(x - 24, 70, 48, 10); } text(q, 'Hostess', 370, 78, 78, RED, 'Racing Sans One', 250); }), 1.9, .55, 1.7, 1.78, -2.7, 0, .15, { side: T.DoubleSide });
  /* the Sweet Spot rack at the end of the middle row, and the shirt rack */
  n.box('#15161a', .3, .08, -4.8, .06, 1.75, 1.05); for (const s of [-1, 1]) n.box('#15161a', .06, .08, -4.8 + s * .52, .5, 1.75, .05); for (let r = 0; r < 5; r++) { n.box('#5c1422', .06, .2 + r * .32, -4.8, .5, .04, 1.05); for (let i = 0; i < 5; i++) n.box(['#f0d9a8', '#e8a13a', '#ffd90f', '#fff', '#f28c28'][(i + r) % 5], .02, .25 + r * .32, -5.2 + i * .2, .34, .15, .16); } solid(.1, -4.8, .62, 1.1, true, 'shelf');
  sign(I, tex(256, 110, (q, a, b) => { q.fillStyle = '#1c1216'; q.fillRect(0, 0, a, b); q.strokeStyle = '#e24a8a'; q.lineWidth = 7; q.beginPath(); q.ellipse(128, 55, 118, 46, 0, 0, 7); q.stroke(); text(q, 'sweet spot', 128, 58, 50, '#e9f58c', 'Racing Sans One', 200); }), 1.1, .47, .02, 2.05, -4.8, -.9, .2, { side: T.DoubleSide });
  { const x = -1.5, z = -6.5; n.box('#777c85', x, 1.42, z, 1.7, .05, .05); n.box('#777c85', x - .8, 0, z, .05, 1.45, .05); n.box('#777c85', x + .8, 0, z, .05, 1.45, .05); const C = ['#8f959e', '#2f59b8', '#f3f3f0', '#8f959e', '#b3202c', '#1f2f55', '#f3f3f0', '#2f59b8', '#f2a81d']; C.forEach((c, i) => { n.box(c, x - .68 + i * .17, .55, z, .1, .82, .62); }); solid(x, z, 1.75, .7, true, 'rack');
    sign(I, tex(200, 230, q => { q.fillStyle = '#f2a81d'; q.beginPath(); [[50, 6], [150, 6], [196, 46], [172, 86], [152, 74], [152, 226], [48, 226], [48, 74], [28, 86], [4, 46]].forEach(p => q.lineTo(...p)); q.fill(); text(q, 'STEEL CITY', 100, 78, 30, '#1b1b1e', 'Rubik', 92); q.fillStyle = '#1b1b1e'; q.beginPath(); q.ellipse(100, 112, 30, 18, 0, 0, 7); q.fill(); text(q, 'FOOTBALL', 100, 150, 26, '#1b1b1e', 'Rubik', 92); }), .92, 1.05, x, .95, z + .4, 0, .1); sign(I, board(['T-SHIRTS', '$6.99'], RED, '#ffd90f', 160, 150), .55, .5, x, 1.72, z, 0, .1, { side: T.DoubleSide }); }
  /* front window: lottery stand, the big lottery machine, the Snapple cooler. Own mesh so it can fade when you stand behind it */
  const f = new Batch(); f.box('#1d8a45', 5.6, 0, -.6, 1, 1.05, .7); f.box('#f0d23a', 5.6, .5, -.96, .6, .3, .02); f.box('#2b2d33', 4.35, 0, -.62, 1.15, 1.75, .75); f.box('#8d929b', 4.35, 0, -.6, 1.25, 1.4, .6); f.box('#2f9a45', 4.35, 1.75, -.6, 1.25, .5, .6); f.box('#4a7fe0', 4.35, .85, -1.01, .85, .75, .02); f.box('#1c3f9e', 3, 0, -.62, 1, 2, .8); f.box('#e9f6ff', 3, .3, -1.03, .86, 1.45, .02); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) f.can(PAL[(i + r * 2) % 10], 2.68 + i * .13, .34 + r * .36, -1.06, .05, .26); for (let i = 0; i < 4; i++) f.box(['#f0d23a', '#7a3fc0'][i % 2], 2.72 + (i % 2) * .5, 2 + (i >> 1) * .22, -.62, .46, .2, .5); f.box('#1c5fb8', 7.4, 0, -.7, .7, 1.5, .6);
  W.frontStuff = f.mesh(I, { mat: { transparent: true } }); solid(4.3, -.62, 3.7, .8); solid(7.4, -.7, .8, .8);
  /* the two TVs hanging from the ceiling, turned toward the register: one shows the cameras, the other one shows HIM */
  W.tvCanvas = tex(16, 9, (q, a, b) => { q.fillStyle = '#0d1430'; q.fillRect(0, 0, a, b); }); const cams = tex(384, 216, (q, a, b) => { q.fillStyle = '#05070c'; q.fillRect(0, 0, a, b); for (let i = 0; i < 9; i++) { const x = (i % 3) * 128 + 2, y = (i / 3 | 0) * 72 + 2; q.fillStyle = ['#5d6a74', '#77828a', '#4a5a50', '#6a6f86'][i % 4]; q.fillRect(x, y, 124, 68); q.fillStyle = 'rgba(20,24,32,.55)'; for (let k = 0; k < 4; k++) q.fillRect(x + srnd() * 90, y + srnd() * 44, 30, 18); q.fillStyle = 'rgba(230,240,255,.5)'; q.fillRect(x + srnd() * 90, y + 8, 26, 8); } });
  W.tvs = []; const tv = (x, z, t) => { const g = new T.Group(); g.position.set(x, 2.95, z); g.rotation.y = -.78; g.rotation.order = 'YXZ'; g.rotation.x = .16; const B = new Batch(); B.box('#0b0c10', 0, -.58, -.05, 1.94, 1.14, .08); B.box('#2a2c32', 0, .5, -.05, .06, .6, .06); const bm = B.mesh(g, { cast: false, mat: { transparent: true } }); const s = new T.Mesh(new T.PlaneGeometry(1.84, 1.035), new T.MeshBasicMaterial({ map: t, transparent: true })); W.tvs.push({ x, z, m: [bm.material, s.material], o: 1 }); g.add(s); I.add(g); return s; };
  tv(-.6, -7.9, cams); W.tv = tv(1.5, -5.85, W.tvCanvas);
  n.box('#7a5236', -5.3, 0, -9.94, 1.2, 2.2, .1); n.ball('#e8c65a', -4.85, 1.05, -9.84, .07); n.mesh(I);
  sign(I, board(['RESTROOM', 'CUSTOMERS ONLY'], RED, '#ffffff', 256, 128), 1.1, .55, -5.3, 2.5, -9.85, 0, .15); sign(I, board(['WE DO NOT', 'SET THE GAS PRICE'], BLUE, YEL, 256, 110, BLUE), 1.5, .64, -7, 2.55, -7.0, 0, .15);
  // the not very secret room: a blue door that glows, next to the restroom
  const sd = new Batch(); sd.box('#1378b8', -7.1, 0, -9.93, 1.15, 2.2, .1).box('#0b4f7d', -7.1, .15, -9.87, .9, .85, .03).box('#0b4f7d', -7.1, 1.15, -9.87, .9, .85, .03).ball('#e8c65a', -6.68, 1.05, -9.82, .07); sd.mesh(I, { cast: false, mat: { emissive: '#1378b8', emissiveIntensity: .45 } }); W.secret = sign(I, board(['DO NOT', 'ENTER'], '#ffffff', '#1378b8', 256, 140, '#7fd4ff'), 1.15, .62, -7.1, 2.62, -9.86, 0, .8);
  n2crate(I);
}

/* a milk crate in the middle of the floor. Somebody lives on it. */
export const PERCH = { x: -1.15, z: -3.55, y: .36 };
function n2crate(I) { const c = new Batch(); c.box('#c42a22', PERCH.x, .0, PERCH.z, 1, .36, .8); for (let i = 0; i < 4; i++) c.box('#7d1510', PERCH.x - .36 + i * .24, .1, PERCH.z + .405, .15, .16, .02); c.mesh(I); solid(PERCH.x, PERCH.z, 1, .8, false); }

function acts(W) {
  stations.push({ id: 'room', x: -7.05, z: -9, label: 'Enter The Secret Room', time: .45, cd: 0, r: 1.15, wait: 3, from: 1, open: 1 });
  const S = (id, x, z, label, time, dmg, line, o = {}) => stations.push({ id, x, z, label, time, dmg, line, cd: 0, r: 1.35, wait: 22, from: 1, ...o });
  S('door', 2, -8.15, 'Open Every Cooler', 1.5, 11, 'door'); S('bait', -1.05, -8.2, 'Let The Live Bait Out', 1.5, 14, 'bait'); S('pepsi', 6.45, -7, 'Shake Every Pepsi', 1.5, 11, 'pepsi'); S('shirt', -1.5, -5.6, 'Try On Every Shirt', 1.4, 10, 'shirt'); S('squish', 1.7, -1.75, 'Squish Every Cupcake', 1.4, 10, 'squish'); S('lotto', 4.4, -1.6, 'Hog The Lottery Machine', 1.5, 12, 'lotto'); S('toilet', -5.2, -9, 'Destroy The Bathroom', 1.8, 16, 'toilet');
  // done to his face: he allows it, he just hates it
  S('gas', -2.3, -4.6, 'Ask Him About Gas Prices', .5, 4, null, { open: 1, wait: 24, talk: 1 });
  S('sticker', -2, 18.5, 'Put Up A Biden Sticker', 1.2, 0, 'sticker', { open: 1, wait: 9999 });
  // the "I did that" sticker from every gas pump in 2022, pointing at the price
  W.sticker = sign(W.out, tex(256, 256, q => { q.fillStyle = '#fff'; q.beginPath(); q.arc(128, 128, 122, 0, 7); q.fill(); q.fillStyle = '#20386f'; q.fillRect(70, 170, 116, 40); q.fillStyle = '#f0c3a5'; q.beginPath(); q.ellipse(128, 118, 46, 56, 0, 0, 7); q.fill(); q.fillStyle = '#eef0f2'; q.beginPath(); q.ellipse(128, 74, 48, 22, 0, 0, 7); q.fill(); q.fillStyle = '#12151c'; q.beginPath(); q.ellipse(108, 112, 19, 14, 0, 0, 7); q.ellipse(150, 112, 19, 14, 0, 0, 7); q.fill(); q.strokeStyle = '#a34d3f'; q.lineWidth = 6; q.beginPath(); q.arc(128, 134, 20, .3, 2.8); q.stroke(); q.strokeStyle = '#20386f'; q.lineWidth = 26; q.beginPath(); q.moveTo(180, 192); q.lineTo(220, 112); q.stroke(); q.fillStyle = '#f0c3a5'; q.fillRect(212, 64, 14, 44); text(q, 'I DID THAT!', 128, 226, 40, RED, 'Racing Sans One', 170); }), .8, .8, -3.05, 1.25, 18.95, Math.PI / 2, .4); W.sticker.visible = false;
}

/* ---------- walking: push out of solids, line of sight, and a grid to find the way ---------- */
export function push(p, r) {
  for (let k = 0; k < 2; k++) for (const b of boxes) {
    const cx = Math.max(b.x0, Math.min(b.x1, p.x)), cz = Math.max(b.z0, Math.min(b.z1, p.z)), dx = p.x - cx, dz = p.z - cz, d = dx * dx + dz * dz; if (d >= r * r) continue;
    if (d > 1e-8) { const l = Math.sqrt(d), m = (r - l) / l; p.x += dx * m; p.z += dz * m; } else { const a = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], i = a.indexOf(Math.min(...a)); if (i === 0) p.x = b.x0 - r; if (i === 1) p.x = b.x1 + r; if (i === 2) p.z = b.z0 - r; if (i === 3) p.z = b.z1 + r; }
  }
  if (p.z > -.3) { p.x = Math.max(-19.6, Math.min(p.x, 21 - Math.max(0, p.z + 1) * .4)); p.z = Math.min(33, p.z); } else if (p.x < -8.2 || p.x > 8.2) p.z = -.3;
}
export function hit(ax, az, bx, bz, b, pad = 0) { let t0 = 0, t1 = 1; for (const [o, d, l, h] of [[ax, bx - ax, b.x0 - pad, b.x1 + pad], [az, bz - az, b.z0 - pad, b.z1 + pad]]) { if (Math.abs(d) < 1e-9) { if (o < l || o > h) return 2; } else { let a = (l - o) / d, c = (h - o) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return 2; } } return t0; }
export const sight = (a, b) => boxes.every(q => !q.tall || hit(a.x, a.z, b.x, b.z, q) > 1);
const clear = (a, b, pad) => boxes.every(q => hit(a.x, a.z, b.x, b.z, q, pad) > 1);
const CS = .4, X0 = -20, Z0 = -10, NX = 103, NZ = 108; let grid = null;
const cell = p => [Math.max(0, Math.min(NX - 1, Math.round((p.x - X0) / CS))), Math.max(0, Math.min(NZ - 1, Math.round((p.z - Z0) / CS)))];
export function route(a, b) { // the points to walk through from a to b
  if (clear(a, b, .3)) return [b];
  if (!grid) { grid = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * CS, z = Z0 + j * CS; grid[j * NX + i] = boxes.some(q => x > q.x0 - .34 && x < q.x1 + .34 && z > q.z0 - .34 && z < q.z1 + .34) ? 1 : 0; } }
  const near = ([i, j]) => { for (let r = 0; r < 6; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const I = i + x, J = j + y; if (I >= 0 && J >= 0 && I < NX && J < NZ && !grid[J * NX + I]) return J * NX + I; } return j * NX + i; };
  const s = near(cell(a)), e = near(cell(b)), from = new Int32Array(NX * NZ).fill(-1), q = [e]; from[e] = e;
  for (let h = 0; h < q.length && from[s] < 0; h++) { const c = q[h], i = c % NX, j = c / NX | 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + x, J = j + y, k = J * NX + I; if (I < 0 || J < 0 || I >= NX || J >= NZ || grid[k] || from[k] >= 0) continue; if (x && y && (grid[j * NX + I] || grid[J * NX + i])) continue; from[k] = c; q.push(k); } }
  if (from[s] < 0) return [b]; const pts = []; for (let c = s; c !== e; c = from[c]) pts.push({ x: X0 + c % NX * CS, z: Z0 + (c / NX | 0) * CS }); pts.push(b);
  const out = []; let cur = a, i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 24); while (j > i && !clear(cur, pts[j], .28)) j--; out.push(pts[j]); cur = pts[j]; i = j + 1; } return out;
}
