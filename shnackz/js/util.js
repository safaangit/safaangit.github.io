// Small helpers: math, painting textures, and a Batch that melts many simple shapes into one mesh (keeps phones fast).
import * as T from './three.module.min.js';
export { T };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angd = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
let seed = 11; export const srnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .62, metalness: .03, ...o });

export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.redraw = d => { x.clearRect(0, 0, w, h); d(x, w, h); t.needsUpdate = true; }; return t;
}
export const text = (x, s, cx, cy, size, color, font = 'Racing Sans One', max = 1e4) => {
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  do { x.font = `${font === 'Rubik' ? '800 ' : ''}${size}px "${font}", "Arial Black", sans-serif`; size -= 2; } while (x.measureText(s).width > max && size > 8);
  x.fillText(s, cx, cy);
};

const E = new T.Euler(), Q = new T.Quaternion(), M = new T.Matrix4(), N3 = new T.Matrix3(), C = new T.Color(), v = new T.Vector3(), P0 = new T.Vector3(), S0 = new T.Vector3();
export const GEO = { box: new T.BoxGeometry(1, 1, 1).toNonIndexed(), cyl: new T.CylinderGeometry(1, 1, 1, 14).toNonIndexed(), ball: new T.IcosahedronGeometry(1, 1), ring: new T.TorusGeometry(1, .45, 6, 10).toNonIndexed(), cone: new T.ConeGeometry(1, 1, 8).toNonIndexed() };
export class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; }
  put(geo, color, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    M.compose(P0.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S0.set(sx, sy, sz)); N3.getNormalMatrix(M); C.set(color); const P = geo.attributes.position, N = geo.attributes.normal;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(C.r, C.g, C.b); }
    return this;
  }
  /** a box standing on height y, centered on x and z */
  box(c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.put(GEO.box, c, x, y + h / 2, z, w, h, d, ry, rx, rz); }
  cyl(c, x, y, z, r, h) { return this.put(GEO.cyl, c, x, y + h / 2, z, r, h, r); }
  ball(c, x, y, z, a, b = a, d = a) { return this.put(GEO.ball, c, x, y, z, a, b, d); }
  /** a flat shape on the ground; corners in any order around */
  poly(c, y, pts) {
    let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a > 0) pts = [...pts].reverse(); C.set(c);
    for (let i = 1; i < pts.length - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) { this.p.push(q[0], y, q[1]); this.n.push(0, 1, 0); this.c.push(C.r, C.g, C.b); }
    return this;
  }
  mesh(parent, o = {}) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, ...o.mat })); m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
  }
}
