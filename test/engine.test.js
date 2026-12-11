/* Checks every room can be finished with a known setup, and the badges are reachable.
   node test/engine.test.js */
import { room, setup, run } from './solve.mjs';

import { SOL } from './solutions.mjs';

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
