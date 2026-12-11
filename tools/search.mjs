/* Random search for setups that earn a badge, starting from a room's reference setup.
   node tools/search.mjs <room> <grand|wild|thrifty> [seconds] [maxExtra] */
import { room, setup, run, H } from '../test/solve.mjs';
import { SOL } from '../test/solutions.mjs';
import { UNLOCK } from '../js/house.js';
const [id, want = 'grand', secs = 60, maxN = 5] = process.argv.slice(2);
const d = room(id);
const avail = new Set(); for (let i = 0; i <= d.k; i++) for (const u of UNLOCK[i]) avail.add(u);
const base = (SOL[id] || [])[0];
const R = (a, b) => a + Math.random() * (b - a), I = (a, b) => Math.floor(R(a, b + 1)), pick = a => a[I(0, a.length - 1)];
const h = v => Math.round(v * 2) / 2;
const blocks = []; if (avail.has('stone')) blocks.push('S', '/', '\\'); if (avail.has('wood')) blocks.push('W', 'p', 'q'); if (avail.has('rubber')) blocks.push('R', 'r1', 'r2'); if (avail.has('ice')) blocks.push('I', 'i1', 'i2');
const gens = {
  block: s => { const x = I(1, d.W - 2), y = I(1, d.H - 2); const k = pick(blocks); if (d.cells[y * d.W + x]) return; s.b(x, y, k); return `b(${x},${y},'${k}')`; },
  domino: s => { const n = I(2, 5), x0 = h(R(1.5, d.W - 3)), y = h(R(1, d.H - 2)), out = []; for (let i = 0; i < n; i++) { const o = { t: 'domino', x: x0 + i * .5, y }; s.p(o); out.push(o); } return 'dominoes ' + JSON.stringify(out.map(o => o.x)) + '@' + y; },
  ball: s => { const o = { t: 'ball', x: h(R(1.5, d.W - 1.5)), y: h(R(1.5, d.H - 2)) }; if (avail.has('steel') && Math.random() < .4) o.v = 'steel'; s.p(o); return JSON.stringify(o); },
  plank: s => { const o = { t: 'plank', x: h(R(2, d.W - 2)), y: h(R(1.5, d.H - 2)), n: I(2, 4), a: pick([-45, -30, -15, 0, 15, 30, 45]) }; const r = Math.random(); if (r < .4) o.nails = [0]; else if (r < .6) o.nails = [-1, 1]; s.p(o, !o.nails); return JSON.stringify(o); },
  bucket: s => { const o = { t: 'bucket', x: h(R(2, d.W - 2)), y: h(R(1.5, d.H - 2)) }; s.p(o); return JSON.stringify(o); },
  balloon: s => { const o = { t: 'balloon', x: h(R(1.5, d.W - 1.5)), y: h(R(1.5, d.H - 2)) }; s.p(o, false); return JSON.stringify(o); },
  fan: s => { const o = { t: 'fan', x: h(R(1.5, d.W - 1.5)), y: h(R(1.5, d.H - 2)), d: I(0, 3) }; s.p(o, false); return JSON.stringify(o); },
  candle: s => { const o = { t: 'candle', x: h(R(1.5, d.W - 1.5)), y: h(R(1.5, d.H - 2)) }; s.p(o, false); return JSON.stringify(o); },
  tap: s => { const o = { t: 'tap', x: h(R(1.5, d.W - 1.5)), y: h(R(1.5, d.H - 2)), d: I(0, 1) }; s.p(o, false); return JSON.stringify(o); },
  spring: s => { const o = { t: 'spring', x: h(R(1.5, d.W - 1.5)), y: h(R(1.5, d.H - 2)), a: pick([-45, 0, 45, -90, 90]) }; s.p(o, false); return JSON.stringify(o); },
  pulley: s => {
    const o = { t: 'pulley', x: h(R(2, d.W - 2)), y: h(R(6, d.H - 1.5)), la: h(R(1, 8)), lb: h(R(1, 8)) };
    const hang = I(0, 2);
    if (hang) { const side = I(0, 1), k = side ? 'lb' : 'la'; const q = { t: pick(['bucket', 'ball', 'balloon']), x: o.x + (side ? .32 : -.32), y: o.y - o[k] - .45 }; s.p(q, false); o[side ? 'hb' : 'ha'] = q.id; }
    s.p(o, false); return JSON.stringify(o);
  },
  magnet: s => { const o = { t: 'magnet', x: h(R(1.5, d.W - 1.5)), y: h(R(1.5, d.H - 2)) }; s.p(o, false); return JSON.stringify(o); },
};
const kinds = Object.keys(gens).filter(k => k === 'block' ? blocks.length : avail.has(k));
console.log('room', id, 'par', d.par, 'grand', d.grand, 'wild', d.wild, 'kinds', kinds.join(','));
const t0 = Date.now(); let tries = 0, best = []; const seen = new Set();
while (Date.now() - t0 < secs * 1000) {
  const s = setup(d); const desc = [];
  try { if (base) base[1](s); const n = I(1, +maxN); for (let i = 0; i < n; i++) { const k = pick(kinds); try { const r = gens[k](s); if (r) desc.push(r); } catch (e) { } } } catch (e) { continue; }
  tries++;
  const r = run(d, s.S, false, 30);
  const ok = r.success && r.chore && r[want];
  if (ok) { const key = desc.join(' | '); if (!seen.has(key)) { seen.add(key); best.push([r.used, r.chain, key]); } }
}
best.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
console.log(tries, 'tries');
for (const b of best.slice(0, 8)) console.log(b[0], 'parts chain', b[1], ' ', b[2]);
