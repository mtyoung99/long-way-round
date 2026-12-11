/* Voxel meshes: the rooms' blocks and the little voxel models (furniture, the cat, the house outside).
   Every block is a chunky voxel with a soft bevel on its open edges and a slight colour wobble,
   lit by the scene's warm light. No textures: colours live on the vertices. */
import * as THREE from './vendor/three.min.js';
import { SHAPES, shapeOf, matOf, M } from './sim.js';

// a tiny hash for repeatable colour variation
export const hash = (x, y, z = 0) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export const PAL = {
  [M.FRAME]: { c: 0x8a5a44, top: 0xa8714f, d: .05 },
  [M.STONE]: { c: 0xb4ab9c, top: 0xcfc6b6, d: .06 },
  [M.WOOD]: { c: 0xc58a52, top: 0xd9a066, d: .07, grain: true },
  [M.ICE]: { c: 0xa9def0, top: 0xd6f3fb, d: .03 },
  [M.RUBBER]: { c: 0xe0624f, top: 0xf07a63, d: .03 },
  [M.IRON]: { c: 0x505a68, top: 0x6c7786, d: .04 },
};

class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, n, col) {
    this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.n.push(...n);
    for (const k of [col[0], col[1] || col[0], col[2] || col[0]]) this.c.push(k.r, k.g, k.b);
  }
  quad(a, b, c, d, n, col) { // a b c d counter-clockwise seen from the normal side; col: one colour or four
    const k = Array.isArray(col) ? col : [col, col, col, col];
    this.tri(a, b, c, n, [k[0], k[1], k[2]]); this.tri(a, c, d, n, [k[0], k[2], k[3]]);
  }
  box(x0, y0, z0, x1, y1, z1, col, sides) {
    const s = sides || 63, C = typeof col === 'function' ? col : () => col;
    if (s & 1) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], C('f'));
    if (s & 2) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], C('b'));
    if (s & 4) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], C('t'));
    if (s & 8) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], C('d'));
    if (s & 16) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], C('r'));
    if (s & 32) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], C('l'));
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}
export { Geo };

const tmp = new THREE.Color();
export const col = (hex, k = 0) => { const c = new THREE.Color(hex); if (k) c.offsetHSL(0, 0, k); return c; };
const shade = (c, k) => { const o = c.clone(); o.r *= k; o.g *= k; o.b *= k; return o; };

/* The blocks of one room. cells: Uint8Array W*H. Depth runs from the back wall (z0) to the front (z1). */
export function roomGeometry(cells, W, H, opt = {}) {
  const g = new Geo();
  const z0 = opt.z0 ?? -1.5, z1 = opt.z1 ?? .5, fz1 = opt.fz1 ?? .75, fz0 = opt.fz0 ?? -2.2;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : cells[y * W + x];
  const full = (x, y) => { const c = at(x, y); return c && shapeOf(c) === 0; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = cells[y * W + x]; if (!c) continue;
    const m = matOf(c), sh = shapeOf(c), pal = PAL[m] || PAL[M.STONE];
    const isF = m === M.FRAME;
    const za = isF ? fz0 : z0, zb = isF ? fz1 : z1;
    const v = (hash(x, y) - .5) * 2 * pal.d;
    let base = col(pal.c, v);
    if (pal.grain) base = col(pal.c, v + ((y % 2) ? -.03 : .02));
    const top = col(pal.top, v), side = shade(base, .78), dark = shade(base, .62);
    const pts = SHAPES[sh];
    if (sh === 0) {
      // front face with a bevel on open edges
      const open = { l: !full(x - 1, y), r: !full(x + 1, y), u: !full(x, y + 1), d: !full(x, y - 1) };
      const b = .07, X0 = x + (open.l ? b : 0), X1 = x + 1 - (open.r ? b : 0), Y0 = y + (open.d ? b : 0), Y1 = y + 1 - (open.u ? b : 0);
      const front = isF ? col(0xe8d5b8, (hash(x, y, 3) - .5) * .05) : base;
      const fr = isF ? shade(front, .92) : base;
      g.quad([X0, Y0, zb], [X1, Y0, zb], [X1, Y1, zb], [X0, Y1, zb], [0, 0, 1], [front, front, fr, fr]);
      const zbb = zb - b;
      if (open.u) g.quad([X0, Y1, zb], [X1, Y1, zb], [x + 1, y + 1, zbb], [x, y + 1, zbb], [0, .7, .7], col(isF ? 0xf3e4cc : pal.top, v));
      if (open.d) g.quad([x, y, zbb], [x + 1, y, zbb], [X1, Y0, zb], [X0, Y0, zb], [0, -.7, .7], shade(front, .7));
      if (open.l) g.quad([x, y, zbb], [X0, Y0, zb], [X0, Y1, zb], [x, y + 1, zbb], [-.7, 0, .7], shade(front, .82));
      if (open.r) g.quad([X1, Y0, zb], [x + 1, y, zbb], [x + 1, y + 1, zbb], [X1, Y1, zb], [.7, 0, .7], shade(front, .86));
      // corners of the bevel
      if (open.u && open.l) g.tri([x, y + 1, zbb], [X0, Y1, zb], [x, y + 1, zbb], [0, .7, .7], [top]);
      const zs = open.u || open.d || open.l || open.r ? zbb : zb;
      if (open.u) g.quad([x, y + 1, zs], [x + 1, y + 1, zs], [x + 1, y + 1, za], [x, y + 1, za], [0, 1, 0], [top, top, shade(top, .7), shade(top, .7)]);
      if (open.d) g.quad([x, y, za], [x + 1, y, za], [x + 1, y, zs], [x, y, zs], [0, -1, 0], dark);
      if (open.r) g.quad([x + 1, y, zs], [x + 1, y, za], [x + 1, y + 1, za], [x + 1, y + 1, zs], [1, 0, 0], side);
      if (open.l) g.quad([x, y, za], [x, y, zs], [x, y + 1, zs], [x, y + 1, za], [-1, 0, 0], side);
    } else {
      // a slope: triangle front, and the sides that face open space
      const P = pts.map(([u, w]) => [x + u, y + w]);
      g.tri([...P[0], zb], [...P[1], zb], [...P[2], zb], [0, 0, 1], [isF ? col(0xe8d5b8) : base]);
      for (let i = 0; i < 3; i++) {
        const a = P[i], bb = P[(i + 1) % 3];
        const dx = bb[0] - a[0], dy = bb[1] - a[1], L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L;
        // skip sides covered by a full neighbour
        if (Math.abs(nx) + Math.abs(ny) < 1.01) { const nxC = x + (nx > .5 ? 1 : nx < -.5 ? -1 : 0), nyC = y + (ny > .5 ? 1 : ny < -.5 ? -1 : 0); if (full(nxC, nyC)) continue; }
        const cc = ny > .3 ? top : ny < -.3 ? dark : side;
        g.quad([a[0], a[1], za], [a[0], a[1], zb], [bb[0], bb[1], zb], [bb[0], bb[1], za], [nx, ny, 0], [shade(cc, .75), cc, cc, shade(cc, .75)]);
      }
    }
  }
  return g.build();
}

/* A small voxel model from layers of text. Each string row is one line of voxels (top first);
   layers go from back to front. pal maps letters to colours. s: voxel size. */
export function model(layers, pal, s = .125, opt = {}) {
  const g = new Geo();
  const D = layers.length, Hh = layers[0].length, Ww = layers[0][0].length;
  const at = (x, y, z) => { if (z < 0 || z >= D || y < 0 || y >= Hh || x < 0 || x >= Ww) return ' '; const ch = layers[z][y][x]; return ch === '.' ? ' ' : ch; };
  const ox = opt.cx ? -Ww * s / 2 : 0, oy = opt.cy ? Hh * s / 2 : Hh * s, oz = opt.cz ? -D * s / 2 : 0;
  for (let z = 0; z < D; z++) for (let y = 0; y < Hh; y++) for (let x = 0; x < Ww; x++) {
    const ch = at(x, y, z); if (ch === ' ') continue;
    const base = col(pal[ch] ?? 0xff00ff, (hash(x, y, z) - .5) * .06);
    let sides = 0;
    if (at(x, y, z + 1) === ' ') sides |= 1; if (at(x, y, z - 1) === ' ') sides |= 2;
    if (at(x, y - 1, z) === ' ') sides |= 4; if (at(x, y + 1, z) === ' ') sides |= 8;
    if (at(x + 1, y, z) === ' ') sides |= 16; if (at(x - 1, y, z) === ' ') sides |= 32;
    const X = ox + x * s, Y = oy - (y + 1) * s, Z = oz + z * s;
    g.box(X, Y, Z, X + s, Y + s, Z + s, k => k === 't' ? col(pal[ch] ?? 0xff00ff, .05) : k === 'd' ? shade(base, .65) : k === 'l' || k === 'r' ? shade(base, .82) : base, sides);
  }
  return g.build();
}
void tmp;
