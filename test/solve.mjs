/* helpers to write reference solutions: blocks by cell, parts dropped to rest like the editor does */
import './setup.mjs';
const { Sim, EditWorld, code, M } = await import('../js/sim.js');
const { makeHouse } = await import('../js/house.js');
export const H = makeHouse();
export const room = id => H.rooms.find(r => r.id === id) || (H.shed.id === id ? H.shed : null);
const MC = { S: code(M.STONE), '/': code(M.STONE, 1), '\\': code(M.STONE, 2), '7': code(M.STONE, 3), 'F': code(M.STONE, 4), W: code(M.WOOD), p: code(M.WOOD, 1), q: code(M.WOOD, 2), R: code(M.RUBBER), r1: code(M.RUBBER, 1), r2: code(M.RUBBER, 2), I: code(M.ICE), i1: code(M.ICE, 1), i2: code(M.ICE, 2), '.': 0 };
/* setup builder: b(x,y,kind) blocks (or '.' to dig), p(part) parts */
export function setup(def) {
  const S = { cells: {}, parts: [], nid: 1 };
  const api = {
    S,
    b(x, y, k = 'S') { S.cells[y * def.W + x] = MC[k]; return api; },
    line(x0, y0, x1, y1, k) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) api.b(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), k); return api; },
    p(o, drop = true) {
      const cells = def.cells.slice(); for (const k in S.cells) cells[+k] = S.cells[k];
      const E = new EditWorld(def, cells, S.parts);
      const q = Object.assign({ id: S.nid++ }, o);
      const loose = ['ball', 'domino', 'bucket', 'plank'].includes(q.t) && !(q.nails && q.nails.length) && drop;
      if (loose) { const r = E.drop(q); if (!r) throw new Error('no room for ' + JSON.stringify(o)); Object.assign(q, r); }
      else if (q.t !== 'rope' && !E.fits(q)) throw new Error('does not fit ' + JSON.stringify(o));
      S.parts.push(q); return q;
    },
  };
  return api;
}
export function run(def, S, verbose, maxT) {
  const s = new Sim(def, S, { maxT });
  while (!s.done) s.step();
  const used = S.parts.length + Object.entries(S.cells).filter(([k, c]) => c && c !== def.cells[+k]).length;
  const joined = new Set(s.parts.filter(p => p.joined).map(p => p.t));
  const wild = joined.has(def.wild) || (def.wild === 'rubber' && s.ev.some(e => e.k === 'hit' && (e.a === 'rubber' || e.b === 'rubber')));
  const r = { success: s.success, chore: s.chore, chain: s.chain, used, thrifty: used <= def.par, grand: s.chain >= def.grand, wild, t: +s.t.toFixed(1) };
  if (verbose) console.log(s.ev.filter(e => e.k !== 'hit').map(e => `${e.k}${e.part ? '(' + e.part + ')' : ''}@${e.t.toFixed(2)}[${e.x.toFixed(1)},${e.y.toFixed(1)}]`).join(' '));
  return r;
}
