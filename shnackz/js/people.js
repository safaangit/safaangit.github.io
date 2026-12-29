// Cartoon people built from simple shapes. Faizan's look (faded black hair, full beard, thick brows, cream hoodie, black watch) comes from his own two videos.
import { T, mat, tex, text, clamp, lerp, damp, srnd } from './util.js';
const SPH = new T.SphereGeometry(1, 22, 16), CAPS = {}, cap = (r, l) => CAPS[r + '_' + l] ||= new T.CapsuleGeometry(r, l, 4, 10), BX = new T.BoxGeometry(1, 1, 1), CY = new T.CylinderGeometry(1, 1, 1, 16);
const add = (p, g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; p.add(o); return o; };
const blobT = tex(64, 64, x => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

export const CAST = {
  pete: { name: 'Pennies Pete', tag: 'Pays for everything in loose change', skin: '#e8b796', top: '#6b7a45', pants: '#4b5568', hair: '#c9c4ba', kind: 'pete', speed: 2, nerve: 5, annoy: 4, power: 'Penny Spill', does: 'Dumps four dollars in pennies. He has to stop and count them.', cd: 17 },
  sharon: { name: 'Scratch-Off Sharon', tag: '“Just twelve more tickets, hon”', skin: '#f0c4a8', top: '#c03a7a', pants: '#3a3f5c', hair: '#c8452f', kind: 'sharon', speed: 2, nerve: 4, annoy: 5, power: 'Scratch Ticket', does: 'A gamble: jackpot, free ticket, or he laughs so hard he can’t move.', cd: 15 },
  steph: { name: 'Speakerphone Steph', tag: 'FaceTime at full volume, all visit long', skin: '#8d5a3b', top: '#f2b61f', pants: '#26324f', hair: '#1d1512', kind: 'steph', speed: 3, nerve: 3, annoy: 4, power: 'Full Volume', does: 'A blast of speakerphone knocks back everyone near you.', cd: 15 },
  brad: { name: 'Bathroom Brad', tag: 'Isn’t buying anything. Ever.', skin: '#f1c7a5', top: '#2f7de1', pants: '#b59b74', hair: '#8a5a2c', kind: 'brad', speed: 4, nerve: 3, annoy: 3, power: 'Wet Floor', does: 'Leaves a puddle behind. He runs, he slips.', cd: 13 },
  tyler: { name: '10:59 Tyler', tag: 'Shows up one minute before closing', skin: '#d9a27e', top: '#1c1e26', pants: '#7c8494', hair: '#2b1d14', kind: 'tyler', speed: 5, nerve: 2, annoy: 3, power: 'One More Thing', does: 'A burst of speed. Nobody can touch you while it lasts.', cd: 11 },
  faizan: { name: 'Day-Off Faizan', tag: 'Raj has the store today', skin: '#c98f68', top: '#13a3a3', pants: '#d9cdb4', hair: '#14110f', kind: 'faizan', speed: 4, nerve: 5, annoy: 5, power: 'How U Doin', does: 'He out-greets himself. Everyone stops.', cd: 14, lock: 1 },
};
const NPC = [['#c98f68', '#7d4bb5', '#2b2f3a', '#1d1512'], ['#f1c7a5', '#e8442c', '#4b5568', '#7a4a22'], ['#6e4630', '#3aa655', '#22252f', '#15100d'], ['#e8b796', '#f28c28', '#39465a', '#d8c27a'], ['#d9a27e', '#e9e4d8', '#2f4a7a', '#3a2a1c']];

function eyes(head, S, white = '#ffffff') {
  const e = []; for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .165, .05, .4); head.add(g); const w = add(g, SPH, mat(white, { roughness: .3 }), 0, 0, 0, .092, .105, .05), p = add(g, SPH, mat('#15100d', { roughness: .2 }), 0, -.005, .035, .045, .052, .03); w.castShadow = p.castShadow = false; e.push({ g, w, p, m: w.material }); } S.eyes = e;
}
function body(P) { // shared skeleton: group > hips > torso, arms, legs, head
  const S = { g: new T.Group(), t: Math.random() * 9, walk: 0, mouth: 0, mad: 0, talk: 0, pose: null }, sk = mat(P.skin), top = mat(P.top, { roughness: .85 }), pant = mat(P.pants, { roughness: .85 }), shoe = mat(P.shoes || '#f1efe9'), W = P.wide || 1; S.m = { sk, top, pant };
  const b = S.body = new T.Group(); S.g.add(b); const blob = new T.Mesh(new T.PlaneGeometry(1.25 * W, 1.25 * W), new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = .03; S.g.add(blob); S.blob = blob;
  S.legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .15 * W, .5, 0); b.add(l); add(l, cap(.115, .26), pant, 0, -.2, 0, W * .95, 1, W * .95); add(l, SPH, shoe, 0, -.43, .06, .13, .085, .2); return l; });
  S.torso = new T.Group(); S.torso.position.y = .52; b.add(S.torso); add(S.torso, cap(.27, .26), top, 0, .3, 0, 1.08 * W, 1.02, .88 * W); add(S.torso, CY, pant, 0, .03, 0, .27 * W, .12, .23 * W);
  S.arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .33 * W, .53, 0); S.torso.add(a); add(a, cap(.095, .3), P.sleeve === 'short' ? sk : top, 0, -.2, 0, W, 1, W); if (P.sleeve === 'short') add(a, cap(.12, .06), top, 0, -.06, 0, W, 1, W); add(a, SPH, sk, 0, -.44, .01, .105 * W); return a; });
  const h = S.head = new T.Group(); h.position.y = .98; S.torso.add(h); add(h, SPH, sk, 0, 0, 0, .44, .46, .42); for (const s of [-1, 1]) add(h, SPH, sk, s * .435, -.02, 0, .07, .1, .06); add(h, SPH, sk, 0, -.06, .42, .06, .055, .06); eyes(h, S);
  S.mouthM = add(h, SPH, mat('#5d1f1c'), 0, -.2, .385, .1, .02, .05); S.mouthM.castShadow = false; S.brows = [-1, 1].map(s => add(h, BX, mat(P.brow || P.hair), s * .165, .21, .41, .17, .035, .04)); return S;
}
function curls(h, m, n, r = .1, low = .12) { const I = new T.InstancedMesh(SPH, m, n), M = new T.Matrix4(); for (let i = 0; i < n; i++) { let a = srnd() * 6.283, y = low + srnd() * (.95 - low); if (Math.sin(a) > -.05 && y < .62) a = -a; const q = Math.sqrt(1 - y * y), s = r * (.8 + srnd() * .5); M.makeScale(s, s, s).setPosition(Math.cos(a) * q * .44, y * .47 + .03, Math.sin(a) * q * .41 - .02); I.setMatrixAt(i, M); } I.castShadow = true; h.add(I); return I; }

export function makeFaizan(o = {}) {
  const S = body({ skin: '#c98f68', top: o.top || '#ece8dd', pants: o.pants || '#23262e', hair: '#14110f', wide: 1.24, sleeve: o.sleeve }), h = S.head, hair = mat('#14110f', { roughness: .95 }), fade = mat('#3a2a22', { roughness: 1 }), hood = S.m.top; S.hairM = hair;
  add(h, new T.SphereGeometry(1, 24, 12, 0, 6.2832, 0, 1.75), fade, 0, .03, -.03, .447, .455, .425); // faded sides
  const topH = add(h, new T.SphereGeometry(1, 24, 12, 0, 6.2832, 0, 1.2), hair, 0, .09, .0, .43, .47, .44); topH.rotation.x = .06; curls(h, hair, 46, .1, .55).position.y = .05;
  for (let i = 0; i < 7; i++) add(h, SPH, hair, -.27 + i * .09, .35 + Math.sin(i / 6 * 3.14) * .04, .29, .085, .1, .1);               // the front, pushed up
  // full beard: jaw shell, chin, mustache
  const beard = new T.Group(); h.add(beard); S.beard = beard; add(beard, new T.SphereGeometry(1, 26, 16, 0, 6.2832, 1.74, 1.41), hair, 0, .02, .012, .463, .5, .446); add(beard, SPH, hair, 0, -.39, .2, .25, .17, .2);
  for (const s of [-1, 1]) { add(beard, SPH, hair, s * .4, -.06, .1, .055, .17, .1); add(beard, SPH, hair, s * .085, -.135, .405, .1, .035, .045, 0, 0, s * -.25); }
  h.remove(S.mouthM); S.mouthM = add(h, SPH, mat('#6d1f1f'), 0, -.225, .42, .1, .02, .05); S.teeth = add(h, BX, mat('#ffffff', { roughness: .3 }), 0, -.2, .462, .13, .02, .02); S.lip = add(h, cap(.02, .1), mat('#b0665a'), 0, -.255, .452, 1, 1, 1, 0, 0, Math.PI / 2);
  S.brows.forEach(b => { b.scale.set(.2, .065, .06); b.position.y = .2; });
  if (!o.vacation) { // hoodie: hood behind the neck, strings, pocket, small chest print, watch
    add(S.torso, new T.TorusGeometry(.27, .1, 10, 22), hood, 0, .72, -.05, 1.12, 1, 1.05, Math.PI / 2 - .25); add(S.torso, SPH, hood, 0, .6, -.3, .3, .2, .14); add(S.torso, BX, mat('#dcd6c8', { roughness: .9 }), 0, .16, .285, .42, .2, .05);
    const pr = tex(256, 96, (x, w, hh) => { text(x, 'SHNACKZ', w / 2, hh / 2, 64, '#1b1b1e', 'Rubik', 240); }), pm = new T.Mesh(new T.PlaneGeometry(.2, .075), new T.MeshBasicMaterial({ map: pr, transparent: true })); pm.position.set(.16, .48, .283); pm.rotation.set(-.12, .32, 0); S.torso.add(pm); for (const s of [-1, 1]) add(S.torso, cap(.012, .12), mat('#f7f5ef'), s * .07, .56, .29); add(S.torso, SPH, S.m.sk, 0, .7, .1, .2, .12, .16);
  } else { for (let i = 0; i < 12; i++) add(S.torso, SPH, mat(['#ffd90f', '#ff6fa5', '#ffffff'][i % 3]), Math.sin(i * 2.4) * .3, .1 + (i % 5) * .11, Math.cos(i * 2.4) * .26, .05, .05, .03); for (const s of [-1, 1]) add(h, BX, mat('#101218', { roughness: .2 }), s * .165, .05, .45, .2, .13, .03); add(h, BX, mat('#101218'), 0, .08, .46, .5, .03, .03); }
  add(S.arms[1], CY, mat('#111318'), 0, -.36, 0, .125, .05, .125); add(S.arms[1], BX, mat('#0b0d12', { emissive: '#2fd06a', emissiveIntensity: .25 }), .12, -.36, 0, .03, .08, .09);
  S.kind = 'faizan'; S.red = new T.PointLight('#ff2a12', 0, 9, 1.6); S.red.position.set(0, 1.6, .9); if (!o.vacation && o.light !== false) S.g.add(S.red); return S;
}
/* the boss carries a squeegee the size of a door */
export function squeegee(S) { const g = new T.Group(); add(g, CY, mat('#c9ccd2', { metalness: .6, roughness: .3 }), 0, .3, 0, .035, 1.7, .035); add(g, BX, mat('#1f3f9e'), 0, 1.15, 0, .95, .12, .1); add(g, BX, mat('#15171c'), 0, 1.24, .02, 1, .1, .04); add(g, BX, mat('#ffd90f'), 0, 1.08, -.05, .9, .1, .1); g.position.set(0, -.44, .05); g.rotation.x = 1.35; S.arms[0].add(g); S.stick = g; g.visible = false; return g; }

export function makeCustomer(id) {
  const P = CAST[id]; if (id === 'faizan') return makeFaizan({ top: '#13a3a3', pants: '#d9cdb4', sleeve: 'short', vacation: 1 });
  const S = body({ ...P, wide: id === 'pete' ? 1.18 : 1, sleeve: id === 'brad' || id === 'pete' ? 'short' : 0, shoes: id === 'brad' ? '#e8a13a' : id === 'pete' ? '#5a4632' : '#f1efe9' }), h = S.head, H = mat(P.hair, { roughness: .95 }), dome = (y = .05, k = 1.45, m = H) => add(h, new T.SphereGeometry(1, 22, 12, 0, 6.2832, 0, k), m, 0, y, -.03, .47, .48, .45);
  if (id === 'pete') { const c = mat('#d0632a'); add(h, new T.SphereGeometry(1, 22, 12, 0, 6.2832, 0, 1.4), c, 0, .1, -.02, .46, .42, .45); add(h, CY, c, 0, .2, .42, .3, .03, .24); add(h, SPH, H, 0, -.19, .4, .19, .05, .07); add(h, SPH, H, 0, -.1, -.24, .43, .22, .24); for (const s of [-1, 1]) add(h, new T.TorusGeometry(.115, .014, 6, 18), mat('#30333c'), s * .165, .05, .455);
    const jar = add(S.arms[1], CY, mat('#cfe3ee', { transparent: true, opacity: .55 }), 0, -.56, .1, .15, .3, .15); jar.castShadow = false; add(S.arms[1], CY, mat('#b4622d', { metalness: .6, roughness: .4 }), 0, -.6, .1, .13, .2, .13); }
  if (id === 'sharon') { dome(.07, 1.6); curls(h, H, 60, .13, -.1); add(h, SPH, H, 0, -.1, -.24, .5, .42, .28); for (const s of [-1, 1]) { add(h, SPH, H, s * .43, -.18, -.04, .13, .26, .17); add(h, new T.TorusGeometry(.13, .018, 6, 18), mat('#ffd90f'), s * .165, .05, .45); add(h, SPH, mat('#ffd90f', { metalness: .6 }), s * .47, -.17, .04, .05); } S.mouthM.material.color.set('#d42b4f'); for (let i = 0; i < 3; i++) add(S.arms[1], BX, mat(['#ffd90f', '#3aa655', '#e8442c'][i], { emissive: '#222' }), -.04 + i * .05, -.58, .1, .02, .3, .2, .3, 0, -.2 + i * .2); }
  if (id === 'steph') { dome(.1, 1.2); add(h, SPH, H, 0, .5, -.12, .24, .24, .24); add(h, SPH, H, 0, -.05, -.18, .46, .4, .32); for (const s of [-1, 1]) add(h, new T.TorusGeometry(.09, .018, 6, 16), mat('#ffd90f', { metalness: .6 }), s * .45, -.2, .03); S.phone = add(S.arms[1], BX, mat('#11131a', { emissive: '#6fc3ff', emissiveIntensity: .35 }), 0, -.55, .12, .17, .32, .03, -.5); }
  if (id === 'brad') { dome(.08, 1.25); for (let i = 0; i < 6; i++) add(h, SPH, H, -.25 + i * .1, .36, .24, .1, .08, .12); add(h, new T.TorusGeometry(.452, .035, 8, 30), mat('#ffffff'), 0, .2, -.01, 1, .98, 1.6, Math.PI / 2 - .08); add(S.arms[1], CY, mat('#f7f7f2'), 0, -.58, .06, .15, .26, .15, Math.PI / 2 - .3); add(S.arms[1], CY, mat('#b49a78'), 0, -.58, .06, .05, .27, .05, Math.PI / 2 - .3); }
  if (id === 'tyler') { dome(.08, 1.3); for (let i = 0; i < 8; i++) add(h, SPH, H, -.3 + i * .086, .27 - Math.abs(i - 3.5) * .012, .32, .075, .1, .08, .2); add(S.torso, new T.TorusGeometry(.26, .1, 10, 20), S.m.top, 0, .72, -.05, 1, 1, 1, Math.PI / 2 - .25); for (const s of [-1, 1]) add(h, CY, mat('#e8442c'), s * .47, 0, 0, .11, .08, .11, 0, 0, Math.PI / 2); add(h, new T.TorusGeometry(.47, .03, 6, 20, Math.PI), mat('#e8442c'), 0, .02, 0); }
  S.kind = id; return S;
}
export function makeNpc(i) { const [skin, top, pants, hair] = NPC[i % NPC.length], S = body({ skin, top, pants, hair }); add(S.head, new T.SphereGeometry(1, 20, 10, 0, 6.2832, 0, 1.45), i % 3 === 1 ? mat('#23407a') : mat(hair, { roughness: .95 }), 0, .06, -.03, .47, .48, .45); if (i % 3 === 1) add(S.head, CY, mat('#23407a'), 0, .16, .4, .28, .03, .24); if (i % 2) add(S.head, SPH, mat(hair), 0, -.1, -.22, .46, .4, .28); S.kind = 'npc'; return S; }

/* the two who actually run the store */
export function makeStaff(id) {
  const vik = id === 'vik', S = body({ skin: vik ? '#a8744f' : '#b57f58', top: '#1f3f9e', pants: '#2b2f3a', hair: '#17120f', sleeve: 'short', wide: vik ? 1.12 : 1 }), h = S.head, H = mat('#17120f', { roughness: .95 });
  add(h, new T.SphereGeometry(1, 22, 12, 0, 6.2832, 0, 1.25), H, 0, .09, -.03, .47, .46, .45); if (vik) { curls(h, H, 34, .1, .4); for (const s of [-1, 1]) add(h, new T.TorusGeometry(.115, .015, 6, 18), mat('#22252d'), s * .165, .05, .455); } else { for (let i = 0; i < 6; i++) add(h, SPH, H, -.24 + i * .095, .34, .27, .09, .07, .1, 0, 0, -.3); add(h, SPH, H, 0, -.135, .41, .13, .028, .04); }
  const t = tex(160, 64, (x, w, q) => { x.fillStyle = '#ffd90f'; x.fillRect(0, 0, w, q); text(x, vik ? 'VIKRAM' : 'RAJ', w / 2, q / 2 + 2, 42, '#14205c', 'Rubik', 148); }), m = new T.Mesh(new T.PlaneGeometry(.26, .11), new T.MeshBasicMaterial({ map: t })); m.position.set(.13, .42, .262); m.rotation.y = .25; S.torso.add(m); S.kind = id; return S;
}

/** move the body: S.walk 0..1, S.mouth 0..1, S.mad 0..1, S.pose: idle | hold | throw | chase | shout | dazed | film | cheer | slip | count */
const PUP = new T.Vector3(.045, .052, .03);
export function animate(S, dt, speed = 0) {
  S.t += dt * (1 + speed * .55); S.walk = damp(S.walk, clamp(speed / 3), 12, dt); const f = S.t * 6.2, w = S.walk, b = Math.sin(S.t * 2.2), P = S.pose; const L = Math.sin(f) * w;
  S.legs[0].rotation.x = L * .95; S.legs[1].rotation.x = -L * .95; S.body.position.y = Math.abs(Math.cos(f)) * .07 * w + b * .008; let a0 = -L * .8, a1 = L * .8, z0 = -.14, z1 = .14, lean = w * .12, tilt = 0, hy = 0, hx = 0;
  if (P === 'hold') { a0 = -1.2 + Math.sin(S.t * 18) * .25; a1 = -1.2 - Math.sin(S.t * 18) * .25; lean = .18; } if (P === 'throw') { a1 = -2.7; lean = -.1; } if (P === 'chase') { a0 = -1.45 + L * .3; a1 = -1.45 - L * .3; lean = .28; } if (P === 'shout') { z0 = -.95; z1 = .95; a0 = a1 = -.35; lean = -.12; hx = -.18; }
  if (P === 'wave') { a1 = -2.9; z1 = .35 + Math.sin(S.t * 14) * .3; } if (P === 'dazed') { a0 = a1 = -.1; lean = .12; tilt = Math.sin(S.t * 5) * .1; hy = Math.sin(S.t * 5) * .4; hx = .2; } if (P === 'film') { a1 = -1.75; z1 = -.2; a0 = -1.2; z0 = .15; hy = Math.sin(S.t * 1.7) * .22; } if (P === 'cheer') { a0 = a1 = -2.8 + Math.sin(S.t * 12) * .2; z0 = -.3; z1 = .3; S.body.position.y += Math.abs(Math.sin(S.t * 6)) * .16; }
  if (P === 'slip') { S.body.rotation.x = damp(S.body.rotation.x, -1.45, 14, dt); S.body.position.y = .2; a0 = -2.4 + Math.sin(S.t * 14) * .4; a1 = -2.4 - Math.sin(S.t * 14) * .4; } else S.body.rotation.x = damp(S.body.rotation.x, 0, 10, dt); if (P === 'count') { lean = .75; a0 = -.7 + Math.sin(S.t * 9) * .4; a1 = -.7 - Math.sin(S.t * 9) * .4; hx = .3; } if (P === 'post') { a0 = a1 = -.75; z0 = .16; z1 = -.16; lean = .14; } if (P === 'swing') { a0 = -2.2 + Math.sin(S.t * 16) * 1.1; a1 = -1.2; lean = .3; }
  const A = S.arms; A[0].rotation.x = damp(A[0].rotation.x, a0, 16, dt); A[1].rotation.x = damp(A[1].rotation.x, a1, 16, dt); A[0].rotation.z = damp(A[0].rotation.z, z0, 14, dt); A[1].rotation.z = damp(A[1].rotation.z, z1, 14, dt);
  S.torso.rotation.x = damp(S.torso.rotation.x, lean, 10, dt); S.torso.rotation.z = damp(S.torso.rotation.z, tilt, 10, dt); S.torso.scale.y = 1 + b * .012; S.head.rotation.y = damp(S.head.rotation.y, hy + (S.look || 0), 10, dt); S.head.rotation.x = damp(S.head.rotation.x, hx - lean * .5, 10, dt);
  if (S.talk > 0) { S.talk -= dt; S.mouth = .35 + Math.abs(Math.sin(S.t * 21)) * .65; } else S.mouth = damp(S.mouth, 0, 14, dt); const o = S.mouth; S.mouthM.scale.y = .018 + o * .1; if (S.teeth) { S.teeth.visible = o > .15; S.teeth.position.y = -.215 + o * .055; S.lip.position.y = -.25 - o * .07; S.beard.position.y = -o * .035; }
  const m = S.mad; S.brows.forEach((q, i) => { q.rotation.z = (i ? -1 : 1) * lerp(-.06, -.52, m); q.position.y = lerp(.215, .145, m); }); const bl = (S.t % 3.4) < .1 ? .1 : 1; S.eyes.forEach(e => { e.g.scale.y = bl * lerp(1, .8, m); });
  if (S.kind === 'faizan') { const k = S.evil || 0; S.eyes.forEach(e => { e.m.emissive.set('#ff0a00'); e.m.emissiveIntensity = k * 1.25; e.m.color.setRGB(1 - k * .5, 1 - k, 1 - k); e.p.scale.setScalar(1).multiply(PUP).multiplyScalar(1 - k * .45); }); S.red.intensity = k * (S.glow ?? 6); }
}
