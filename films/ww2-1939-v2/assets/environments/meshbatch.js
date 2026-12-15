// Accumulates arbitrary quads/triangles/boxes with metric UVs (u,v in tiles of `tile` metres) and per-vertex colour.
import * as THREE from 'three';

export class MeshBatch {
  constructor(tile = 2.0) { this.tile = tile; this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.n = 0; }
  // quad a,b,c,d counter-clockwise seen from outside; u runs a->b, v runs a->d
  quad(a, b, c, d, color = 0xffffff, tile = this.tile, uvOff = [0, 0]) {
    const ab = b.clone().sub(a), ad = d.clone().sub(a); const nrm = ab.clone().cross(ad).normalize();
    const lu = ab.length(), lv = ad.length(); const eu = ab.clone().divideScalar(lu), ev = ad.clone().divideScalar(lv);
    const col = new THREE.Color(color);
    for (const p of [a, b, c, d]) {
      const r = p.clone().sub(a);
      this.pos.push(p.x, p.y, p.z); this.nor.push(nrm.x, nrm.y, nrm.z); this.col.push(col.r, col.g, col.b);
      this.uv.push(r.dot(eu) / tile + uvOff[0], r.dot(ev) / tile + uvOff[1]);
    }
    this.idx.push(this.n, this.n + 1, this.n + 2, this.n, this.n + 2, this.n + 3); this.n += 4;
  }
  tri(a, b, c, color = 0xffffff, tile = this.tile) {
    const ab = b.clone().sub(a), ac = c.clone().sub(a); const nrm = ab.clone().cross(ac).normalize();
    const eu = ab.clone().normalize(); const ev = nrm.clone().cross(eu).normalize(); const col = new THREE.Color(color);
    for (const p of [a, b, c]) { const r = p.clone().sub(a); this.pos.push(p.x, p.y, p.z); this.nor.push(nrm.x, nrm.y, nrm.z); this.col.push(col.r, col.g, col.b); this.uv.push(r.dot(eu) / tile, r.dot(ev) / tile); }
    this.idx.push(this.n, this.n + 1, this.n + 2); this.n += 3;
  }
  // axis-aligned box in a local frame transformed by matrix m (Matrix4); faces: bitmask optional (all by default)
  box(x0, y0, z0, x1, y1, z1, m, color = 0xffffff, tile = this.tile, skipBottom = true, skipTop = false) {
    const P = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m);
    // +z front
    this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), color, tile);
    // -z back
    this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), color, tile);
    // +x
    this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), color, tile);
    // -x
    this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), color, tile);
    // top
    if (!skipTop) this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), color, tile);
    if (!skipBottom) this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), color, tile);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
