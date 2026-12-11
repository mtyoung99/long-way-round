/* Print what happens in a room for a setup: the marble's path and the events. node tools/trace.mjs <room> '<setup json>' */
import '../test/setup.mjs';
const { Sim } = await import('../js/sim.js');
const { makeHouse } = await import('../js/house.js');
const H = makeHouse();
const [room, json, every] = process.argv.slice(2);
const def = [...H.rooms, H.shed].find(r => r.id === room || String(r.k) === room);
const setup = JSON.parse(json || '{}');
const s = new Sim(def, setup);
let line = [];
while (!s.done) {
  s.step();
  if (s.steps % (+(every) || 12) === 0) {
    const m = s.marble && s.marble.alive ? s.marble.body.getPosition() : null;
    line.push((s.t.toFixed(1)) + ':' + (m ? m.x.toFixed(1) + ',' + m.y.toFixed(1) : '-'));
  }
}
console.log(line.join('  '));
console.log(s.ev.filter(e => e.k !== 'hit').map(e => `${e.k}${e.part ? '(' + e.part + ')' : ''}@${e.t.toFixed(2)}[${e.x.toFixed(1)},${e.y.toFixed(1)}]`).join(' '));
console.log('success', s.success, 'chore', s.chore, 'chain', s.chain, 't', s.t.toFixed(1));
