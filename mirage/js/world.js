// The 3D side: renderer, sky, characters that act, and small helpers. No facts here (those are in facts.js).
import * as T from './three.module.min.js';
export { T };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* ---------- renderer + one screen pass (heat shimmer, sand transition, vignette) ---------- */
export function makeStage(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 400);
  const post = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { t: { value: rt.texture }, time: { value: 0 }, heat: { value: 0 }, wipe: { value: 0 }, flash: { value: 0 }, asp: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float time,heat,wipe,flash,asp;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.125+n(p*9.)*.0625; }
      void main(){
        vec2 u=v; float band=smoothstep(.2,.5,v.y)*(1.-smoothstep(.72,1.,v.y));
        u.x+=(n(vec2(v.x*6.,v.y*42.-time*2.6))-.5)*.022*heat*band; u.y+=(n(vec2(v.x*20.,v.y*24.-time*3.))-.5)*.008*heat*band;
        vec3 c=texture2D(t,u).rgb;
        float d=length((v-.5)*vec2(.85,1.)); c*=1.-.42*smoothstep(.38,.95,d);
        float s=fbm(vec2(v.x*3.*asp-time*1.4,v.y*3.+time*.25)); float edge=wipe*1.9-.45+(v.x-.5)*.25;
        float k=smoothstep(edge+.12,edge-.12,1.-s*1.05); vec3 sand=mix(vec3(.86,.50,.22),vec3(1.,.74,.40),fbm(v*vec2(asp*14.,5.)+vec2(-time*5.,0.)));
        c=mix(c,sand,clamp(k,0.,1.)*step(.001,wipe)); c+=flash;
        c+=(h(v*vec2(913.,717.)+time)-.5)*.008;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), post); quad.frustumCulled = false;
  const qs = new T.Scene(); qs.add(quad); const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const st = { r, scene, cam, post: post.uniforms, shake: 0, top: 66, bot: 90, want: 90, size: { w: 1, h: 1 }, dpr: Math.min(devicePixelRatio || 1, 2) };
  st.resize = () => {
    const w = innerWidth, h = innerHeight; st.size = { w, h };
    r.setPixelRatio(st.dpr); r.setSize(w, h, false); rt.setSize(Math.round(w * st.dpr), Math.round(h * st.dpr));
    cam.aspect = w / h; post.uniforms.asp.value = w / h; st.view();
  };
  // The picture is centered in the free space between the top bar and the buttons, so the buttons never cover anybody.
  st.view = () => { const { w, h } = st.size, free = Math.max(120, h - st.top - st.bot); cam.setViewOffset(w, h, 0, h / 2 - (st.top + free / 2), w, h); return free / h; };
  // A shot says what must fit (w wide, h tall, around `at`), and from which side. Works the same on a tall phone and a wide laptop.
  const cur = { at: new T.Vector3(0, 1, 0), pos: new T.Vector3(0, 2, 10) }; let from = null, tt = 1, td = 1;
  let share = 1; const solve = f => {
    const tan = Math.tan(cam.fov * Math.PI / 360), d = Math.max(f.h / share / 2 / tan, f.w / 2 / tan / cam.aspect);
    const at = new T.Vector3(...f.at), dir = new T.Vector3(...(f.dir || [0, .15, 1])).normalize(); return { at, pos: at.clone().addScaledVector(dir, d) };
  };
  st.aim = (f, dur = 1.4) => { from = dur ? st.frame : null; st.frame = f; tt = dur ? 0 : 1; td = dur || 1; if (!dur) st.bot = st.want; };
  st.render = (dt, time) => {
    st.bot += (st.want - st.bot) * (1 - Math.exp(-7 * dt)); share = st.view(); const s1 = solve(st.frame); tt = Math.min(td, tt + dt);
    if (from && tt < td) { const s0 = solve(from), k = ease(tt / td); cur.at.lerpVectors(s0.at, s1.at, k); cur.pos.lerpVectors(s0.pos, s1.pos, k); } else { from = null; cur.at.copy(s1.at); cur.pos.copy(s1.pos); }
    st.shake = Math.max(0, st.shake - dt * 1.8); const s = st.shake * st.shake * .35;
    cam.position.copy(cur.pos); cam.position.x += Math.sin(time * .5) * .06 + Math.sin(time * 71) * s; cam.position.y += Math.sin(time * .37) * .04 + Math.cos(time * 83) * s;
    if (cam.position.y < .35) cam.position.y = .35;
    cam.lookAt(cur.at); post.uniforms.time.value = time % 600; post.uniforms.flash.value *= Math.pow(.01, dt);
    r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); r.render(qs, qc);
  };
  st.project = (v) => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * st.size.w, y: (1 - p.y) / 2 * st.size.h, off: p.z > 1 }; };
  return st;
}

/* ---------- drawing on canvases that become textures ---------- */
export const DISPLAY = '"Dela Gothic One"', BODY = 'Roboto';
export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw && draw(x, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.redraw = d => { x.clearRect(0, 0, w, h); d(x, w, h); t.needsUpdate = true; }; t.cx = x; return t;
}
export function fit(x, s, font, max, size) { do { x.font = `${size}px ${font}`; if (x.measureText(s).width <= max) break; size -= 2; } while (size > 10); return size; }

/* ---------- sky + light ---------- */
export function sky(top, mid, low, sun, sunCol = '#fff2c4', stars = 0) {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new T.Color(top) }, b: { value: new T.Color(mid) }, c: { value: new T.Color(low) }, s: { value: new T.Vector3(...sun).normalize() }, sc: { value: new T.Color(sunCol) }, st: { value: stars } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c,s,sc; uniform float st;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      void main(){ vec3 n=normalize(d); float y=n.y; vec3 k=mix(c,b,smoothstep(-.02,.2,y)); k=mix(k,a,smoothstep(.15,.65,y));
        float q=max(dot(n,s),0.); k+=sc*(pow(q,900.)*3.+smoothstep(.9962,.9968,q)*1.6+pow(q,18.)*.35);
        vec3 g=floor(n*260.); float e=h(g); k+=st*step(.9975,e)*smoothstep(.05,.3,y)*(.4+.6*h(g+3.))*smoothstep(.42,.1,length(fract(n*260.)-.5)); gl_FragColor=vec4(k,1.); }` });
  const o = new T.Mesh(new T.SphereGeometry(180, 32, 20), m); o.frustumCulled = false; return o;
}
export function lights(g, { sun = '#ffd9a0', si = 2.6, pos = [-8, 12, 8], up = '#8fa7ff', down = '#d98a45', hi = 1.1, span = 9 } = {}) {
  const h = new T.HemisphereLight(up, down, hi), d = new T.DirectionalLight(sun, si); d.position.set(...pos); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
  Object.assign(d.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 60 }); d.shadow.bias = -.0008; d.shadow.normalBias = .03; g.add(h, d, d.target); return { h, d };
}

/* ---------- the character ---------- */
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .55, metalness: .05, ...o });
const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
const G = { sph: new T.SphereGeometry(1, 28, 20), cap: (r, l) => new T.CapsuleGeometry(r, l, 5, 12) };
export const LOOK = { // helmet, jersey, number, LED color, hat
  1: { a: '#7a4bd6', b: '#3b2380', n: '1', led: '#d9b8ff', hat: 'wizard' }, 2: { a: '#e8c16a', b: '#c9302c', n: '24', led: '#ffe9a8', hat: 'straw' },
  3: { a: '#f4b53a', b: '#c2542d', n: '86', led: '#ffd76a', hat: 'crown' }, 4: { a: '#e9f3ff', b: '#1267d6', n: '95', led: '#7fe3ff', hat: 'fin' },
  5: { a: '#1f9e8d', b: '#f2efe6', n: '77', led: '#8bffe0', hat: 'none' }, 6: { a: '#6fae2e', b: '#3f6d1c', n: '59', led: '#e3ff8a', hat: 'pickle' },
  7: { a: '#ff7a2f', b: '#1d2b53', n: '80', led: '#ffb37a', hat: 'band' }, 8: { a: '#d42b4f', b: '#f7f3ea', n: '10', led: '#ff9db3', hat: 'clover' },
  9: { a: '#5d7186', b: '#2f3b48', n: '3', led: '#a9d2ff', hat: 'cloud' }, 10: { a: '#ffd21f', b: '#22252b', n: '68', led: '#fff08a', hat: 'bolt' },
  11: { a: '#17191f', b: '#d7a62a', n: '11', led: '#ffcf5a', hat: 'none' }, 12: { a: '#ff8fb8', b: '#5b2a86', n: '36', led: '#ffd0e2', hat: 'patch' },
};
function hat(head, k, L) {
  const gold = mat('#ffc83d', { metalness: .75, roughness: .25, emissive: '#6b3d00', emissiveIntensity: .35 }), g = new T.Group(); g.position.y = .5; head.add(g);
  if (k === 'crown') { add(g, new T.CylinderGeometry(.36, .33, .2, 20, 1, true), gold).material.side = T.DoubleSide; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; const s = add(g, new T.ConeGeometry(.09, .24, 6), gold, Math.sin(a) * .35, .18, Math.cos(a) * .35); add(g, G.sph, mat(i % 2 ? '#e2364b' : '#37b8e8', { roughness: .2 }), Math.sin(a) * .36, .32, Math.cos(a) * .36).scale.setScalar(.045); s.rotation.x = 0; } }
  if (k === 'wizard') { const m = mat('#41249b', { roughness: .8 }); add(g, new T.CylinderGeometry(.72, .78, .05, 24), m, 0, -.05, 0); const c = add(g, new T.ConeGeometry(.42, 1, 20), m, 0, .45, 0); c.rotation.z = .12; add(g, G.sph, gold, -.13, .98, 0).scale.setScalar(.09); add(g, new T.TorusGeometry(.42, .04, 8, 24), gold, 0, .02, 0).rotation.x = Math.PI / 2; }
  if (k === 'straw') { const m = mat('#e9c878', { roughness: .95 }); add(g, new T.CylinderGeometry(.85, .9, .05, 26), m, 0, -.08, 0); add(g, new T.SphereGeometry(.42, 20, 10, 0, 6.3, 0, 1.57), m, 0, -.05, 0); add(g, new T.TorusGeometry(.42, .05, 8, 24), mat('#c9302c'), 0, 0, 0).rotation.x = Math.PI / 2; }
  if (k === 'fin') for (let i = 0; i < 5; i++) add(g, G.sph, mat(L.b), 0, .02 - Math.abs(i - 1.5) * .05, .26 - i * .15).scale.set(.05, .16, .12);
  if (k === 'pickle') for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, b = rnd() * 1.1; add(g, G.sph, mat('#4f8420'), Math.sin(a) * Math.sin(b) * .55, Math.cos(b) * .55 - .5, Math.cos(a) * Math.sin(b) * .55 - .08).scale.setScalar(.06); }
  if (k === 'band') { add(g, new T.TorusGeometry(.545, .06, 8, 30), mat('#ffffff'), 0, -.24, 0).rotation.x = Math.PI / 2 - .12; for (const s of [-1, 1]) add(g, G.cap(.05, .34), mat('#ffffff'), s * .09, -.42, -.6).rotation.x = -.5; }
  if (k === 'clover') { for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; add(g, G.sph, mat('#36b15a'), Math.sin(a) * .13, .2 + Math.cos(a) * .13, 0).scale.set(.12, .12, .05); } add(g, G.cap(.025, .2), mat('#2a8a45'), 0, .02, 0); }
  if (k === 'cloud') { const m = mat('#9aa8b5', { roughness: 1 }); for (const [x, y, s] of [[-.3, .55, .2], [0, .64, .28], [.3, .55, .2]]) add(g, G.sph, m, x, y, 0).scale.setScalar(s); }
  if (k === 'bolt') { const s = new T.Shape([[0, .55], [-.2, .2], [-.02, .2], [-.12, -.1], [.2, .3], [.03, .3], [.16, .55]].map(p => new T.Vector2(...p))); add(g, new T.ExtrudeGeometry(s, { depth: .08, bevelEnabled: false }), gold, 0, .05, -.04); }
  if (k === 'patch') for (const r of [.7, -.7]) { const o = add(g, new T.BoxGeometry(.4, .12, .03), mat('#f3dcc0'), -.2, -.02, .24); o.rotation.set(-.75, 0, r); }
  return g;
}
const PO = ['hy', 'tx', 'tz', 'ty', 'hx', 'hyw', 'hz', 'lsx', 'lsz', 'le', 'rsx', 'rsz', 're', 'llx', 'lk', 'rlx', 'rk', 'rx', 'rz', 'jy'];
const zero = () => Object.fromEntries(PO.map(k => [k, 0]));
export class Guy {
  constructor(id, { ghost = false } = {}) {
    const L = this.L = LOOK[id]; this.id = id; const g = this.root = new T.Group(), sk = mat('#2a2d35', { roughness: .8 });
    const M = { helm: mat(L.a, { roughness: .22, metalness: .15 }), jer: mat(L.b, { roughness: .8 }), pant: mat(L.a, { roughness: .75 }), sk };
    this.body = new T.Group(); g.add(this.body); const hips = this.hips = new T.Group(); hips.position.y = .82; this.body.add(hips);
    add(hips, G.sph, M.pant, 0, 0, 0).scale.set(.3, .22, .24);
    const torso = this.torso = new T.Group(); hips.add(torso);
    add(torso, G.cap(.3, .26), M.jer, 0, .34, 0).scale.set(1.08, 1, .82); for (const s of [-1, 1]) add(torso, G.sph, M.jer, s * .34, .6, 0).scale.set(.24, .18, .24);
    const num = tex(128, 128, (x) => { x.fillStyle = L.a; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, L.n, DISPLAY, 100, 96); x.strokeStyle = '#fff'; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeText(L.n, 64, 66); x.fillText(L.n, 64, 66); });
    const nm = new T.Mesh(new T.CylinderGeometry(.335, .335, .42, 16, 1, true, -.62, 1.24), new T.MeshStandardMaterial({ map: num, transparent: true, roughness: .8 })); nm.position.y = .38; nm.scale.z = .86; torso.add(nm); const nb = nm.clone(); nb.rotation.y = Math.PI; torso.add(nb);
    const head = this.head = new T.Group(); head.position.y = .98; torso.add(head); const hb = this.hb = new T.Group(); hb.position.y = .28; head.add(hb);
    // Helmet shell with an opening, dark visor with an LED face, face bars
    add(hb, new T.SphereGeometry(.58, 36, 26), M.helm).scale.set(.98, .98, 1.05);
    add(hb, new T.TorusGeometry(.585, .035, 8, 40, Math.PI), mat(L.b), 0, 0, 0).rotation.y = Math.PI / 2;
    this.face = tex(256, 160); this.fm = new T.MeshBasicMaterial({ map: this.face, toneMapped: false });
    const fp = new T.Mesh(new T.SphereGeometry(.6, 28, 16, Math.PI / 2 - .92, 1.84, 1.18, .92), this.fm); fp.scale.set(1, 1, 1.06); hb.add(fp);
    const bar = mat('#e8ebf0', { metalness: .5, roughness: .3 }); for (const y of [-.26, -.38]) { const b = add(hb, new T.TorusGeometry(.6, .026, 8, 26, 1.9), bar, 0, y, .1); b.rotation.set(Math.PI / 2, 0, Math.PI / 2 - .95); b.scale.setScalar(y < -.3 ? .92 : 1); }
    this.hat = hat(hb, L.hat, L);
    const limb = (p, x, y, up, lo, r, m1, m2, foot) => { const a = new T.Group(); a.position.set(x, y, 0); p.add(a); add(a, G.cap(r, up - r), m1, 0, -up / 2, 0); const b = new T.Group(); b.position.y = -up; a.add(b); add(b, G.cap(r * .9, lo - r), m2, 0, -lo / 2, 0); const e = foot ? add(b, G.sph, mat('#f4f4f4'), 0, -lo, .07) : add(b, G.sph, mat(L.a), 0, -lo, 0); e.scale.set(...(foot ? [.12, .09, .2] : [.13, .13, .13])); const hand = new T.Group(); hand.position.y = -lo; b.add(hand); return { a, b, hand }; };
    this.la = limb(torso, .42, .6, .3, .28, .095, M.jer, M.sk); this.ra = limb(torso, -.42, .6, .3, .28, .095, M.jer, M.sk);
    this.ll = limb(this.body, .16, .8, .36, .34, .125, M.pant, mat('#ffffff', { roughness: .8 }), 1); this.rl = limb(this.body, -.16, .8, .36, .34, .125, M.pant, mat('#ffffff', { roughness: .8 }), 1);
    if (ghost) g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity *= .8; if (o.material.emissive) { o.material.emissive.set('#c9b8ff'); o.material.emissiveIntensity = .22; } o.castShadow = false; } });
    this.p = zero(); this.act = 'idle'; this.t = rnd() * 9; this.t0 = 0; this.mood = 'normal'; this.talk = 0; this.k = ''; this.speed = 0; this.dir = 0; this.kick = 0; this.ghost = ghost; this.drawFace('normal', 0, false);
  }
  at(x, z, face = 0, y = 0) { this.root.position.set(x, y, z); this.root.rotation.y = this.dir = face; return this; }
  do(a, mood) { if (this.act !== a) { this.act = a; this.t0 = 0; } if (mood) this.mood = mood; return this; }
  headAt() { const v = new T.Vector3(); this.hb.getWorldPosition(v); v.y += .95; return v; }
  goto(x, z, sp = 1.7) { const P = this.root.position; this.dest = new T.Vector3(x, P.y, z); this.speed = sp; this.act = sp > 2.6 ? 'run' : 'walk'; this.t0 = 0; return new Promise(r => { this.done = r; }); }
  drawFace(m, open, blink) {
    const o = Math.round(clamp(open) * 5), key = m + o + blink; if (key === this.k) return; this.k = key;
    this.face.redraw((x, w, h) => {
      x.fillStyle = '#0a0d16'; x.fillRect(0, 0, w, h); x.strokeStyle = x.fillStyle = this.L.led; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round';
      const E = (cx, s) => { x.beginPath(); const y = 62;
        if (blink) { x.moveTo(cx - 20, y); x.lineTo(cx + 20, y); x.stroke(); return; }
        if (m === 'happy') { x.arc(cx, y + 12, 22, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
        else if (m === 'dead') { x.moveTo(cx - 17, y - 17); x.lineTo(cx + 17, y + 17); x.moveTo(cx + 17, y - 17); x.lineTo(cx - 17, y + 17); x.stroke(); }
        else if (m === 'shock') { x.arc(cx, y, 23, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, y, 6, 0, 7); x.fill(); }
        else if (m === 'sad') { x.ellipse(cx, y + 6, 13, 17, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - s * 22, y - 20); x.lineTo(cx + s * 16, y - 34); x.stroke(); }
        else if (m === 'angry') { x.ellipse(cx, y + 6, 14, 17, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - s * 24, y - 32); x.lineTo(cx + s * 18, y - 14); x.stroke(); }
        else if (m === 'smug') { x.ellipse(cx, y + 6, 17, 13, 0, 0, Math.PI); x.fill(); x.beginPath(); x.moveTo(cx - 22, y + 4); x.lineTo(cx + 22, y + 4); x.stroke(); }
        else { x.ellipse(cx, y, 14, 22, 0, 0, 7); x.fill(); } };
      E(80, 1); E(176, -1); x.beginPath(); const my = 122;
      if (o > 0) { x.ellipse(128, my, 26 - o, 4 + o * 4, 0, 0, 7); x.fill(); }
      else if (m === 'happy') { x.arc(128, my - 18, 26, .35, Math.PI - .35); x.stroke(); } else if (m === 'sad' || m === 'dead') { x.arc(128, my + 24, 24, Math.PI + .45, -.45); x.stroke(); }
      else if (m === 'shock') { x.ellipse(128, my, 12, 14, 0, 0, 7); x.fill(); } else if (m === 'smug') { x.moveTo(108, my); x.quadraticCurveTo(134, my + 12, 154, my - 10); x.stroke(); } else { x.moveTo(108, my); x.lineTo(148, my); x.stroke(); }
    });
  }
  update(dt) {
    this.t += dt; this.t0 += dt; const t = this.t, u = this.t0, q = zero(), s = Math.sin, c = Math.cos; let rate = 11;
    q.lsz = .16; q.rsz = -.16; q.le = q.re = -.25; q.tx = s(t * 2.1) * .02; q.hy = s(t * 2.1) * .012; q.hyw = s(t * .7) * .15; q.lsx = s(t * 2.1) * .05; q.rsx = -q.lsx;
    const step = (f, amp, arm) => { const a = t * f; q.llx = s(a) * amp; q.rlx = -s(a) * amp; q.lk = Math.max(0, -c(a)) * amp * 1.5; q.rk = Math.max(0, c(a)) * amp * 1.5; q.lsx = -s(a) * arm; q.rsx = s(a) * arm; q.hy = Math.abs(c(a)) * .07; q.tz = s(a) * .05; };
    switch (this.act) {
      case 'walk': step(8, .55, .5); q.tx = .08; q.le = q.re = -.5; break;
      case 'trudge': step(4.6, .42, .3); q.tx = .32; q.hx = .15; q.hy -= .05; break;
      case 'run': step(13, .95, 1); q.tx = .25; q.le = q.re = -1.5; break;
      case 'cheer': q.lsz = 2.5 + s(t * 11) * .22; q.rsz = -2.5 - s(t * 11 + .6) * .22; q.jy = Math.abs(s(t * 6.5)) * .38; q.llx = -.2 * Math.abs(c(t * 6.5)); q.lk = .5 * Math.abs(c(t * 6.5)); q.rk = q.lk; q.le = q.re = -.2; q.hx = -.2; break;
      case 'strut': q.lsz = .95; q.rsz = -.95; q.le = q.re = -1.75; q.lsx = .35; q.rsx = .35; q.tx = -.12; q.hx = -.12; q.hyw = s(t * 3) * .22; q.hz = s(t * 3) * .1; break;
      case 'point': q.rsx = -1.5; q.rsz = -.1; q.re = 0; q.tx = .1; q.tz = s(t * 9) * .02; q.hx = .05; break;
      case 'sad': q.tx = .38; q.hx = .5; q.lsx = q.rsx = -.35; q.le = q.re = 0; q.hy = -.04; q.hyw = 0; break;
      case 'crouch': q.hy = -.34; q.llx = q.rlx = -1.25; q.lk = q.rk = 2.1; q.tx = .5; q.lsx = q.rsx = -.9; q.hx = -.1; break;
      case 'scoop': q.hy = -.36; q.llx = q.rlx = -1.3; q.lk = q.rk = 2.2; q.tx = .7; q.lsx = -1 + s(t * 6) * .3; q.rsx = -1 - s(t * 6) * .3; q.re = q.le = -.5; q.hx = .1; break;
      case 'shock': q.lsz = 1.5; q.rsz = -1.5; q.le = q.re = -1.9; q.tx = -.2; q.hx = -.1; q.tz = s(t * 30) * .02; rate = 20; break;
      case 'shrug': q.lsz = .75 + s(t * 3) * .1; q.rsz = -.75 - s(t * 3) * .1; q.lsx = q.rsx = -.7; q.le = q.re = -1.2; q.hz = .2; break;
      case 'rage': q.lsz = 2.2; q.rsz = -2.2; q.le = q.re = -.9 + s(t * 22) * .3; q.tx = .1 + s(t * 22) * .05; q.hx = -.25; q.jy = Math.abs(s(t * 11)) * .1; break;
      case 'throw': { const k = clamp(u / .22), j = clamp((u - .22) / .14); q.rsx = lerp(lerp(0, 1.4, k), -2.6, j); q.re = lerp(-1.6, -.1, j); q.tx = lerp(-.25 * k, .4, j); q.ty = lerp(-.6 * k, .5, j); q.llx = -.4; q.rlx = .4; q.lsx = -1.1; rate = 26; break; }
      case 'fall': q.rx = -1.5; q.hy = -.62; q.lsz = 1.4; q.rsz = -1.4; q.llx = -.3; q.rlx = .15; q.lk = .4; rate = 7; break;
      case 'windup': q.hy = -.3; q.llx = q.rlx = -1; q.lk = q.rk = 1.8; q.tx = .6; q.lsx = q.rsx = 1; rate = 9; break;
      case 'leap': q.lsz = 2.4; q.rsz = -2.4; q.llx = -1.1; q.rlx = .6; q.lk = .4; q.rk = 1; q.tx = .25; rate = 18; break;
      case 'float': q.lsz = 1 + s(t * 2) * .2; q.rsz = -1 - s(t * 2) * .2; q.jy = .35 + s(t * 1.7) * .14; q.llx = .3; q.rlx = .5; q.lk = q.rk = .5; break;
      case 'fold': q.lsx = q.rsx = -.95; q.lsz = -.45; q.rsz = .45; q.le = q.re = -1.55; q.tx = -.06; q.hz = .06; break;
    }
    if (this.talk > .02) { q.hx += s(t * 13) * .07 * (.4 + this.talk); q.hz += s(t * 5) * .05; if (this.act === 'idle') { q.rsx = -.9 + s(t * 6) * .3; q.re = -1.1; } }
    const e = 1 - Math.exp(-rate * dt), p = this.p; for (const k of PO) p[k] += (q[k] - p[k]) * e;
    this.kick *= Math.exp(-7 * dt);
    this.body.position.y = p.jy; this.body.rotation.x = p.rx - this.kick * .5; this.body.rotation.z = p.rz; this.hips.position.y = .82 + p.hy; this.ll.a.position.y = this.rl.a.position.y = .8 + p.hy;
    this.torso.rotation.set(p.tx, p.ty, p.tz); this.head.rotation.set(p.hx - this.kick * .6, p.hyw, p.hz);
    this.la.a.rotation.set(p.lsx, 0, p.lsz); this.ra.a.rotation.set(p.rsx, 0, p.rsz); this.la.b.rotation.x = p.le; this.ra.b.rotation.x = p.re;
    this.ll.a.rotation.x = p.llx; this.rl.a.rotation.x = p.rlx; this.ll.b.rotation.x = p.lk; this.rl.b.rotation.x = p.rk;
    if (this.dest) { const P = this.root.position, dx = this.dest.x - P.x, dz = this.dest.z - P.z, d = Math.hypot(dx, dz), m = this.speed * dt; this.dir = Math.atan2(dx, dz); if (d <= m) { P.x = this.dest.x; P.z = this.dest.z; this.dest = null; this.do('idle'); const r = this.done; this.done = null; r && r(); } else { P.x += dx / d * m; P.z += dz / d * m; } }
    let dr = this.dir - this.root.rotation.y; dr = Math.atan2(s(dr), c(dr)); this.root.rotation.y += dr * (1 - Math.exp(-9 * dt));
    this.drawFace(this.mood, this.talk, this.mood !== 'dead' && (t % 3.7) < .12);
  }
}
export { mat, add, G };
