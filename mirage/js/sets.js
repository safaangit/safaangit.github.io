// The places: desert, graveyard, playoff gate, stadium. Each returns { g, tick(t, dt), ...parts }.
import { T, sky, lights, mat, add, G, tex, fit, DISPLAY, rnd } from './world.js';
const place = (seed = 0) => { let s = 13 + seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const grain = tex(256, 256, (x, w, h) => { const d = x.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 205 + rnd() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }); grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(40, 40);
export const hill = (x, z) => { const d = Math.max(0, Math.hypot(x * .8, z) - 7); const k = Math.min(1, d / 14); return k * (Math.sin(x * .16 + 1.3) * 1.5 + Math.sin(z * .21 + x * .07) * 1.8 + Math.sin(x * .05 - z * .09) * 2.4 + 1.2); };
function ground(col, amp = 1, size = 150, seg = 90) {
  const p = new T.PlaneGeometry(size, size, seg, seg); p.rotateX(-Math.PI / 2); const a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, hill(a.getX(i), a.getZ(i)) * amp); p.computeVertexNormals();
  const m = new T.Mesh(p, new T.MeshStandardMaterial({ color: col, map: grain, roughness: 1 })); m.receiveShadow = true; return m;
}
/** A screen on posts. set(draw) redraws it. */
export function board(w, h, { px = 200, glow = 1.7, frame = '#2b2a33', posts = 2.2 } = {}) {
  const g = new T.Group(), t = tex(Math.round(w * px), Math.round(h * px)), f = mat(frame, { roughness: .6, metalness: .4 });
  add(g, new T.BoxGeometry(w + .24, h + .24, .22), f, 0, 0, -.13); const s = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, toneMapped: false })); s.material.color.setScalar(glow); g.add(s);
  if (posts) for (const x of [-w * .36, w * .36]) add(g, new T.BoxGeometry(.2, posts + h * .5, .2), f, x, -h / 2 - posts / 2, -.2);
  g.set = d => t.redraw(d); return g;
}
/** Lines of big centered text on a dark board: [text, size share, color, display?] */
export const words = (rows, bg = '#12131c') => (x, w, h) => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const tot = rows.reduce((a, r) => a + r[1], 0), pad = (1 - Math.min(.94, tot)) / 2; let y = h * pad;
  for (const [s, k, c, disp = true] of rows) { fit(x, s, disp ? DISPLAY : 'Roboto', w * .92, Math.round(h * k * (disp ? .8 : .78))); if (!disp) x.font = '700 ' + x.font; x.fillStyle = c; x.fillText(s, w / 2, y + h * k / 2); y += h * k; }
};
const cactus = (g, x, z, s, m) => { const c = new T.Group(); c.position.set(x, hill(x, z) - .1, z); c.scale.setScalar(s); add(c, G.cap(.22, 1.5), m, 0, 1, 0); for (const k of [-1, 1]) { const a = add(c, G.cap(.13, .35), m, k * .38, .95 + k * .15, 0); a.rotation.z = 1.57; add(c, G.cap(.13, .5), m, k * .6, 1.25 + k * .15, 0); } g.add(c); };
export function palm(m1, m2) { const g = new T.Group(); let x = 0, y = 0; for (let i = 0; i < 7; i++) { const s = add(g, new T.CylinderGeometry(.11 - i * .006, .14 - i * .006, .5, 8), m1, x, y + .22, 0); s.rotation.z = -.06 * i; x += .035 * i; y += .43; } for (let i = 0; i < 8; i++) { const l = new T.Group(); l.position.set(x, y, 0); l.rotation.y = i * .785; const f = add(l, new T.SphereGeometry(1, 10, 6), m2, .62, -.12, 0); f.scale.set(.68, .035, .17); f.rotation.z = -.45; g.add(l); } return g; }
export function trophy() { const g = new T.Group(), m = mat('#ffcb45', { metalness: .85, roughness: .2, emissive: '#7a4a00', emissiveIntensity: .45 }); add(g, new T.CylinderGeometry(.3, .36, .2, 20), mat('#3a2a1c'), 0, .1, 0); add(g, new T.CylinderGeometry(.05, .16, .5, 14), m, 0, .42, 0); const b = add(g, G.sph, m, 0, .98, 0); b.scale.set(.27, .42, .27); b.rotation.z = -.35; add(g, new T.BoxGeometry(.03, .3, .03), mat('#fff'), .02, 1, .26).rotation.z = -.35; return g; }

export function desert() {
  const g = new T.Group(); g.add(sky('#3a2a78', '#ff6a45', '#ffc45e', [-.13, .3, -1])); lights(g, { sun: '#ffc27a', si: 3.1, pos: [-9, 9, 5], up: '#9fb4ff', down: '#e08a3c', hi: 1.25 }); g.add(ground('#e9a457'));
  const R = place(), m = mat('#3f7a4a', { roughness: .9 }); for (let i = 0; i < 12; i++) { const a = R() * 6.28, d = 13 + R() * 26; cactus(g, Math.cos(a) * d, Math.sin(a) * d - 6, .7 + R(), m); }
  const rock = mat('#b5643a', { roughness: 1 }); for (let i = 0; i < 7; i++) { const x = -46 + i * 15 + R() * 5, h = 6 + R() * 9; const o = add(g, new T.CylinderGeometry(3 + R() * 2, 5 + R() * 3, h, 7), rock, x, h / 2 - .5, -52 - R() * 12); o.castShadow = false; }
  return { g, tick() {} };
}
/** The oasis that isn't there. wipe 0..1 eats it away, grain by grain. */
export function mirage() {
  const u = { w: { value: 0 }, t: { value: 0 } }, g = new T.Group();
  const soft = m => { m.onBeforeCompile = s => { s.uniforms.uW = u.w; s.uniforms.uT = u.t; s.vertexShader = 'varying vec3 vQ; uniform float uT,uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 qq=modelMatrix*vec4(transformed,1.); vQ=qq.xyz; transformed.x+=sin(qq.y*5.+uT*3.4)*(.035+uW*.22);');
      s.fragmentShader = 'varying vec3 vQ; uniform float uW,uT; float hh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.54);}\nfloat nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat qn=nn(vQ*2.2)*.6+nn(vQ*9.)*.4; float qk=uW*1.08; if(qn<qk)discard; gl_FragColor.rgb+=vec3(1.6,.9,.3)*smoothstep(qk+.09,qk,qn)*step(.01,uW);'); }; return m; };
  const water = soft(new T.MeshStandardMaterial({ color: '#19c7c2', roughness: .06, metalness: .35, emissive: '#0b8f97', emissiveIntensity: .7 })), wt = add(g, new T.CylinderGeometry(2.5, 2.5, .06, 40), water, 0, .04, 0); wt.receiveShadow = true;
  add(g, new T.TorusGeometry(2.55, .16, 8, 44), soft(mat('#5fbf55')), 0, .02, 0).rotation.x = Math.PI / 2;
  const m1 = soft(mat('#a06a3a')), m2 = soft(mat('#38b04b', { side: T.DoubleSide })); for (const [x, z, s, r] of [[-2.7, -.9, 1.15, 0], [2.8, -1.1, 1.3, 2.4], [1.9, -2.3, .9, 1]]) { const p = palm(m1, m2); p.position.set(x, 0, z); p.scale.setScalar(s); p.rotation.y = r; g.add(p); }
  const tr = trophy(); tr.traverse(o => o.material && soft(o.material)); tr.position.y = .5; tr.scale.setScalar(1.5); g.add(tr); add(g, new T.CylinderGeometry(.6, .75, .55, 24), soft(mat('#fff3d2')), 0, .27, 0);
  const t = tex(1024, 300, words([['8-6', .86, '#fff6dc']], '#c2542d')), ban = add(g, new T.PlaneGeometry(4, 1.17, 20, 1), soft(new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .9, emissive: '#fff', emissiveMap: t, emissiveIntensity: .35 })), 0, 3.35, -1.2);
  return { g, u, tr, ban };
}
/** What was there all along. */
export function truth() {
  const g = new T.Group(), wood = mat('#8a5a34', { roughness: 1 }), b = mat('#efe6d2', { roughness: .9 });
  const s = add(g, new T.BoxGeometry(3.6, 1.5, .14), wood, 0, 1.75, -.6); s.rotation.z = -.07; const f = add(g, new T.PlaneGeometry(3.45, 1.36), new T.MeshStandardMaterial({ map: tex(900, 354, (x, w, h) => { x.fillStyle = '#a9713f'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(60,30,10,.35)'; x.lineWidth = 5; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 88); x.lineTo(w, i * 88 + 6); x.stroke(); } x.textAlign = 'center'; x.fillStyle = '#2a1206'; x.font = `190px ${DISPLAY}`; x.fillText('74-80', w / 2, 215); fit(x, 'If Everybody Played Everybody', 'Roboto', w * .9, 60); x.font = '700 ' + x.font; x.fillText('If Everybody Played Everybody', w / 2, 305); }), roughness: 1 }), 0, 1.75, -.52); f.rotation.z = -.07;
  add(g, new T.BoxGeometry(.18, 1.9, .18), wood, -1.1, .7, -.72); add(g, new T.BoxGeometry(.18, 1.9, .18), wood, 1.1, .7, -.72);
  const ribs = new T.Group(); ribs.position.set(-2.3, .05, .6); ribs.rotation.y = .5; for (let i = 0; i < 5; i++) { const r = add(ribs, new T.TorusGeometry(.42 - Math.abs(i - 2) * .06, .05, 6, 16, 2.6), b, 0, 0, i * .26); r.rotation.z = .27; } g.add(ribs);
  const fb = add(g, G.sph, mat('#8b4a26', { roughness: .9 }), 1.9, .12, .7); fb.scale.set(.32, .13, .2); fb.rotation.y = .6; return { g };
}

const moon = () => { const m = new T.Mesh(new T.SphereGeometry(5.5, 32, 20), new T.MeshBasicMaterial({ color: '#fff4d6', fog: false })); m.material.color.multiplyScalar(1.5); m.position.set(-11, 30, -70); return m; };
export function graveyard(items) {
  const g = new T.Group(); g.add(sky('#0b0d2e', '#3a2b78', '#a05a9a', [.3, -.5, -1], '#000', 1)); lights(g, { sun: '#aebcff', si: 3.2, pos: [6, 11, 5], up: '#9aa0e8', down: '#6a5480', hi: 1.5 }); g.add(ground('#8a80ad')); const lamp = new T.PointLight('#ffa24d', 26, 11, 1.7); lamp.position.set(-2.1, 1.5, 1.4); g.add(lamp); const lm = mat('#2a2140', { metalness: .5 }), gl = new T.Mesh(new T.SphereGeometry(.17, 12, 10), new T.MeshBasicMaterial({ color: '#ffc27a' })); gl.material.color.setScalar(2.4).multiply(new T.Color('#ffb060')); gl.position.set(-2.1, 1.25, 1); g.add(gl); add(g, new T.CylinderGeometry(.04, .06, 1.1, 8), lm, -2.1, .55, 1); add(g, new T.ConeGeometry(.26, .2, 4), lm, -2.1, 1.52, 1); g.add(moon());
  g.fog = new T.Fog('#6a4a8c', 18, 80); const stone = mat('#d5d3e2', { roughness: .95 }), dirt = mat('#4a3f5c', { roughness: 1 }), graves = [];
  const shape = new T.Shape(); shape.moveTo(-.72, 0); shape.lineTo(-.72, 1.15); shape.absarc(0, 1.15, .72, Math.PI, 0, true); shape.lineTo(.72, 0); const geo = new T.ExtrudeGeometry(shape, { depth: .24, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 14 });
  items.forEach(({ id, name }, i) => { const o = new T.Group(), big = i === 0; const row = Math.ceil(i / 3), col = (i - 1) % 3 - 1; if (big) o.position.set(0, 0, 0); else o.position.set(col * 2.35 + (row % 2 ? .35 : -.35), 0, -1 - row * 2.5); o.scale.setScalar(big ? 1.25 : 1); o.rotation.set((rnd() - .5) * .07, -o.position.x * .06, (rnd() - .5) * .12);
    add(o, geo, stone, 0, 0, -.12).receiveShadow = true; const t = tex(256, 256, (x) => { x.textAlign = 'center'; x.fillStyle = '#23233a'; x.font = `44px ${DISPLAY}`; x.fillText('RIP', 128, 76); fit(x, name, DISPLAY, 220, 60); x.fillText(name, 128, 158); }); const p = new T.Mesh(new T.PlaneGeometry(1.36, 1.36), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); p.position.set(0, .98, .175); o.add(p);
    const d = add(o, G.sph, dirt, 0, -.05, .95); d.scale.set(.62, .16, .85); o.userData.id = id; g.add(o); graves.push(o); });
  const fence = mat('#1d1b33', { metalness: .4 }); for (let i = -12; i <= 12; i++) { add(g, new T.BoxGeometry(.07, 1.7, .07), fence, i * .9, .8, -10.6); add(g, new T.ConeGeometry(.09, .25, 5), fence, i * .9, 1.75, -10.6); } add(g, new T.BoxGeometry(22, .07, .07), fence, 0, 1.4, -10.6); add(g, new T.BoxGeometry(22, .07, .07), fence, 0, .5, -10.6);
  const tm = mat('#231d3b', { roughness: 1 }); for (const [x, z] of [[-5.6, -7], [6, -8.4]]) { const t = new T.Group(); t.position.set(x, 0, z); add(t, new T.CylinderGeometry(.16, .32, 3.4, 7), tm, 0, 1.7, 0); for (let i = 0; i < 6; i++) { const b = add(t, new T.CylinderGeometry(.03, .1, 1.7, 5), tm, 0, 2.3 + i * .22, 0); b.rotation.set(0, i * 1.1, .9); b.translateY(.8); } g.add(t); }
  return { g, graves, tick() {} };
}

export function gate() {
  const g = new T.Group(); g.add(sky('#0f5c8c', '#58c3d8', '#ffe6b0', [.7, .5, -1])); lights(g, { sun: '#fff0cf', si: 3, pos: [-6, 12, 9], up: '#bfe9ff', down: '#c58a55', hi: 1.3 });
  const cliff = mat('#c9743f', { roughness: 1 }), top = mat('#6fb84a', { roughness: 1 }); const block = (x, w) => { add(g, new T.BoxGeometry(w, 9, 5), cliff, x, -4.72, 0).receiveShadow = true; const t = add(g, new T.BoxGeometry(w + .16, .3, 5.16), top, x, -.15, 0); t.receiveShadow = true; for (let i = 0; i < 5; i++) add(g, new T.BoxGeometry(.5 + rnd(), .5 + rnd(), .5), cliff, x + (rnd() - .5) * w * .8, -1 - i * 1.3, 2.5); };
  block(-3.9, 5); block(3.9, 5); // the gap runs from -1.4 to 1.4
  const R = place(3); for (let i = 0; i < 9; i++) { const c = new T.Group(); for (let j = 0; j < 4; j++) add(c, G.sph, new T.MeshBasicMaterial({ color: '#fff' }), j * .9 - 1.3, Math.sin(j * 2) * .2, 0).scale.set(.9, .55, .6); c.position.set((R() - .5) * 50, -7 + R() * 17, -18 - R() * 20); g.add(c); }
  const p = mat('#ffffff', { roughness: .5 }); for (const x of [1.75, 4.05]) add(g, new T.BoxGeometry(.26, 3, .26), p, x, 1.5, -1.2); const sign = board(3.1, .85, { posts: 0, px: 240 }); sign.position.set(2.9, 3.2, -1.05); sign.set(words([['PLAYOFFS', .92, '#ffd34d']], '#101a3a')); g.add(sign);
  const rope = new T.Group(); g.add(rope); return { g, tick() {} };
}

export function stadium({ night = true } = {}) {
  const g = new T.Group(); g.add(night ? sky('#04071a', '#101c4a', '#2b3f86', [0, -1, 0], '#000', 1) : sky('#2b6cc4', '#8fd0ff', '#fff1cf', [.4, .6, -1]));
  lights(g, night ? { sun: '#ffffff', si: 3.2, pos: [-5, 13, 9], up: '#a9bcff', down: '#2f6b3b', hi: 1.15 } : { sun: '#fff1d2', si: 3.1, pos: [-7, 13, 9], up: '#cfe5ff', down: '#4a8f4a', hi: 1.35 });
  const turf = tex(1024, 1024, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#2f8f43' : '#287f3b'; x.fillRect(i * 64, 0, 64, h); } x.fillStyle = '#eef6ee'; for (let i = 0; i <= 16; i += 2) x.fillRect(i * 64 - 3, 0, 6, h); for (let i = 0; i < 80; i++) { x.fillRect(i * 13, 420, 3, 16); x.fillRect(i * 13, 590, 3, 16); } }); turf.anisotropy = 8;
  const f = new T.Mesh(new T.PlaneGeometry(44, 44), new T.MeshStandardMaterial({ map: turf, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f);
  const con = mat(night ? '#26305c' : '#8c94a8', { roughness: 1 }); for (let i = 0; i < 6; i++) { const r = add(g, new T.CylinderGeometry(17.5 + i * 1.5, 17.5 + i * 1.5, 1.1, 48, 1, true, Math.PI * .5, Math.PI), con, 0, .55 + i * .95, 0); r.material.side = T.DoubleSide; r.castShadow = false; const k = new T.Mesh(new T.RingGeometry(17.5 + i * 1.5, 19 + i * 1.5, 48, 1, 0, Math.PI), con); k.rotation.x = -Math.PI / 2; k.position.y = 1.1 + i * .95; g.add(k); }
  const N = 900, crowd = new T.InstancedMesh(new T.CapsuleGeometry(.27, .4, 3, 8), new T.MeshStandardMaterial({ roughness: .9 }), N), cc = ['#f4b53a', '#1267d6', '#e9f3ff', '#c2542d', '#d42b4f', '#1f9e8d', '#7a4bd6', '#ff7a2f'], seats = [], c = new T.Color(); for (let i = 0; i < N; i++) { const row = i % 6, a = Math.PI + (.03 + .94 * rnd()) * Math.PI, r = 18.2 + row * 1.5; seats.push([Math.cos(a) * r, 1.55 + row * .95, Math.sin(a) * r, rnd() * 6.28, 3 + rnd() * 4]); crowd.setColorAt(i, c.set(cc[Math.floor(rnd() * 8)])); } g.add(crowd); const mx = new T.Matrix4(); crowd.frustumCulled = false;
  const beams = []; if (night) for (const x of [-15, -6, 6, 15]) { add(g, new T.CylinderGeometry(.18, .22, 19, 8), con, x, 9.5, -24); const b = new T.Mesh(new T.PlaneGeometry(4, 1.3), new T.MeshBasicMaterial({ color: '#ffffff' })); b.position.set(x, 19, -23.7); b.material.color.setScalar(2.2); g.add(b); const k = new T.Mesh(new T.ConeGeometry(4.2, 24, 20, 1, true), new T.MeshBasicMaterial({ color: '#9fc0ff', transparent: true, opacity: .05, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); k.position.set(x * .6, 5, -12); k.rotation.set(.75, 0, -x * .035); g.add(k); beams.push(k); }
  const s = { g, hype: .25, beams, tick(t) { for (let i = 0; i < N; i++) { const q = seats[i], j = Math.max(0, Math.sin(t * q[4] * (1 + s.hype) + q[3])) * s.hype; mx.makeTranslation(q[0], q[1] + j, q[2]); crowd.setMatrixAt(i, mx); } crowd.instanceMatrix.needsUpdate = true; beams.forEach((b, i) => b.rotation.z = -[-15, -6, 6, 15][i] * .035 + Math.sin(t * .6 + i) * .1); } }; s.tick(0); return s;
}
export const football = () => { const g = new T.Group(), b = add(g, G.sph, mat('#8b4a26', { roughness: .7 }), 0, 0, 0); b.scale.set(.16, .16, .27); add(g, new T.BoxGeometry(.03, .03, .2), mat('#fff'), 0, .155, 0); return g; };

/** Sand, confetti, dust: one pool of little boxes. */
export function bits(scene, N = 260) {
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ toneMapped: false }), N), q = [], o = new T.Object3D(), c = new T.Color(); m.frustumCulled = false; let i = 0; for (let k = 0; k < N; k++) { q.push({ l: 0 }); m.setColorAt(k, c.set('#fff')); } scene.add(m);
  return { burst(p, { n = 20, col = ['#f0b566'], sp = 2, up = 2, life = .8, g = 6, s = .07, flat = 1 } = {}) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = Math.random() * sp; Object.assign(q[i], { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (.4 + Math.random()), l: life * (.6 + Math.random() * .6), L: life, g, s: s * (.6 + Math.random()), r: Math.random() * 6, flat }); m.setColorAt(i, c.set(col[k % col.length])); i = (i + 1) % N; } m.instanceColor.needsUpdate = true; },
    tick(dt) { for (let k = 0; k < N; k++) { const b = q[k]; if (b.l > 0) { b.l -= dt; b.vy -= b.g * dt; if (b.flat < 1) { b.vx *= .985; b.vz *= .985; b.vy = Math.max(b.vy, -1.6); } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += dt * 6; o.position.set(b.x, b.y, b.z); o.rotation.set(b.r, b.r * .7, 0); const e = b.s * Math.min(1, b.l * 4); o.scale.set(e, e * b.flat, e); } else o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(k, o.matrix); } m.instanceMatrix.needsUpdate = true; } };
}
