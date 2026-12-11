/* Checks every room can be finished with a known setup, and the badges are reachable.
   node test/engine.test.js */
import { room, setup, run } from './solve.mjs';

const SOL = {
  attic: [
    ['thrifty', s => s.b(5, 13, '\\')],
    ['grand', s => { s.b(5, 13, '\\'); for (const x of [9.5, 10, 10.5, 11, 11.5]) s.p({ t: 'domino', x, y: 2 }); }],
  ],
  nursery: [
    ['thrifty', s => { s.p({ t: 'plank', x: 7, y: 3, n: 4, a: -25 }).nails = [0]; s.p({ t: 'ball', x: 8.5, y: 4 }); }],
  ],
  bath: [
    ['thrifty', s => { s.b(11, 13, '/').b(10, 12, '/').b(9, 11, '/'); s.p({ t: 'tap', x: 7.5, y: 9.5, d: 1 }); }],
  ],
  bedroom: [
    ['thrifty', s => { s.p({ t: 'balloon', x: 9.5, y: 1.5 }); }],
  ],
  study: [
    ['thrifty', s => { s.b(5, 13, '\\'); s.p({ t: 'candle', x: 6.5, y: 12.5 }); }],
  ],
  kitchen: [
    ['thrifty', s => { s.p({ t: 'spring', x: 5.5, y: 8.5, a: 0 }); }],
  ],
  living: [
    ['done', s => { s.line(12, 13, 7, 8, '/'); s.b(10, 2, '/'); s.p({ t: 'ball', x: 6.5, y: 7.5 }); }],
    // a seesaw catapult: the marble lands on the long end and throws the ball onto the shelf
    ['thrifty', s => { s.p({ t: 'plank', x: 11.5, y: 5, n: 3, a: 15, nails: [0] }, false); s.p({ t: 'ball', x: 10, y: 8 }); }],
  ],
  hall: [
    ['thrifty', s => { const b = s.p({ t: 'ball', x: 2, y: 2 }); const bl = s.p({ t: 'balloon', x: 2, y: 3 }); s.p({ t: 'rope', a: { id: bl.id, ly: -.42 }, b: { id: b.id } }); }],
  ],
};

let bad = 0;
for (const [id, list] of Object.entries(SOL)) {
  const d = room(id);
  for (const [want, f] of list) {
    const s = setup(d); f(s);
    const r = run(d, s.S);
    const ok = r.success && r.chore && (want === 'done' || r[want]);
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(8)} ${want.padEnd(8)} parts ${r.used}/${d.par} chain ${r.chain}/${d.grand} ${r.t}s`);
  }
}
// the same setup always gives the same run
{
  const d = room('nursery'), s = setup(d); s.p({ t: 'plank', x: 7, y: 3, n: 4, a: -25 }).nails = [0]; s.p({ t: 'ball', x: 8.5, y: 4 });
  const a = run(d, s.S), b = run(d, JSON.parse(JSON.stringify(s.S)));
  const same = a.t === b.t && a.chain === b.chain;
  if (!same) bad++;
  console.log(`${same ? 'ok  ' : 'FAIL'} same setup, same run`);
}
if (bad) { console.log(bad + ' failed'); process.exit(1); }
console.log('all good');
