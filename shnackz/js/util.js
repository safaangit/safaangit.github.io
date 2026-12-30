// Small helpers: math, painting textures, and a Batch that melts many simple shapes into one mesh (keeps phones fast).
import * as T from './three.module.min.js';
export { T };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angd = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
let seed = 11; export const srnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** the cheap kind of shading: phones draw it several times faster and a cartoon does not need more */
export const lam = ({ roughness, metalness, ...o }) => new T.MeshLambertMaterial(o);
export const mat = (color, o = {}) => lam({ color, ...o });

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
export const GEO = { box: new T.BoxGeometry(1, 1, 1).toNonIndexed(), cyl: new T.CylinderGeometry(1, 1, 1, 14).toNonIndexed(), can: new T.CylinderGeometry(1, 1, 1, 6).toNonIndexed(), ball: new T.IcosahedronGeometry(1, 1), ring: new T.TorusGeometry(1, .45, 6, 10).toNonIndexed(), cone: new T.ConeGeometry(1, 1, 8).toNonIndexed() };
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
  can(c, x, y, z, r, h) { return this.put(GEO.can, c, x, y + h / 2, z, r, h, r); }
  ball(c, x, y, z, a, b = a, d = a) { return this.put(GEO.ball, c, x, y, z, a, b, d); }
  /** a flat shape on the ground; corners in any order around */
  poly(c, y, pts) {
    let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a > 0) pts = [...pts].reverse(); C.set(c);
    for (let i = 1; i < pts.length - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) { this.p.push(q[0], y, q[1]); this.n.push(0, 1, 0); this.c.push(C.r, C.g, C.b); }
    return this;
  }
  mesh(parent, o = {}) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const m = new T.Mesh(g, lam({ vertexColors: true, roughness: .78, ...o.mat })); m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
  }
}

/** melt every plain part of a character's limb into one mesh; `keep` = parts that move or change color */
const SKINNY = lam({ vertexColors: true });
export function bake(root, keep) {
  const groups = []; root.traverse(g => { if (!g.isMesh) groups.push(g); }); root.updateMatrixWorld(true);
  for (const g of groups) {
    const ms = g.children.filter(m => m.isMesh && !keep.has(m) && m.geometry && m.material.isMeshLambertMaterial && !m.material.map && !m.material.transparent && !m.material.emissive.getHex() && !m.children.length); if (ms.length < 2) continue;
    const p = [], n = [], c = [], ix = []; for (const m of ms) {
      const G = m.geometry, P = G.attributes.position, N = G.attributes.normal, k = m.material.color, I = G.index, copies = m.isInstancedMesh ? m.count : 1, L = new T.Matrix4();
      for (let q = 0; q < copies; q++) { m.updateMatrix(); if (m.isInstancedMesh) { m.getMatrixAt(q, L); L.premultiply(m.matrix); } else L.copy(m.matrix); const nm = new T.Matrix3().getNormalMatrix(L), b = p.length / 3; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(L); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(k.r, k.g, k.b); } if (I) for (let i = 0; i < I.count; i++) ix.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(b + i); }
      g.remove(m);
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.setIndex(ix); g.add(new T.Mesh(G, SKINNY));
  }
}
