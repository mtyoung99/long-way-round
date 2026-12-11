/* The house: one room per chapter. Each room is a voxel slice, top row first.
   Cell letters:  .  empty     #  wall (can't dig)     X  iron (can't dig)
     S stone   / \ stone slopes (rising right, rising left)   7 F stone slopes hanging from above (right, left)
     W wood    p q wood slopes                                 I ice    R rubber
     A B C D   wall slopes (rising right, rising left, hanging right, hanging left)
     i  the pipe the marble comes in by      o  the way out                                       */
import { code, M } from './sim.js';

const CH = {
  '.': 0, 'i': 0, 'o': 0,
  '#': code(M.FRAME), 'A': code(M.FRAME, 1), 'B': code(M.FRAME, 2), 'C': code(M.FRAME, 3), 'D': code(M.FRAME, 4),
  'X': code(M.IRON),
  'S': code(M.STONE), '/': code(M.STONE, 1), '\\': code(M.STONE, 2), '7': code(M.STONE, 3), 'F': code(M.STONE, 4),
  'W': code(M.WOOD), 'p': code(M.WOOD, 1), 'q': code(M.WOOD, 2),
  'I': code(M.ICE), 'R': code(M.RUBBER),
};

/* Turn a room description into what the physics needs. */
export function build(def) {
  const H = def.rows.length, W = def.rows[0].length;
  if (!def.sandbox && (H !== 18 || W !== 14)) throw new Error(def.id + ' is ' + W + 'x' + H + ', not 14x18');
  const cells = new Uint8Array(W * H);
  let inC = null, outC = null;
  def.rows.forEach((row, r) => {
    if (row.length !== W) throw new Error(def.id + ': row ' + r + ' is ' + row.length + ' wide, not ' + W);
    const y = H - 1 - r;
    for (let x = 0; x < W; x++) {
      const c = row[x];
      if (!(c in CH)) throw new Error(def.id + ': unknown cell ' + c);
      cells[y * W + x] = CH[c];
      if (c === 'i') inC = [x, y];
      if (c === 'o') outC = [x, y];
    }
  });
  // the pipe in: from the ceiling, or from a side wall
  const I = { x: inC[0] + .5, y: inC[1] + .5, vx: 0, vy: 0 };
  if (inC[1] === H - 1) { I.y = H - .7; I.vy = -1; I.side = 'top'; }
  else if (inC[0] === 0) { I.x = .55; I.vx = def.inV || 3; I.side = 'left'; }
  else { I.x = W - .55; I.vx = -(def.inV || 3); I.side = 'right'; }
  const O = { x: outC[0] + .5, y: outC[1] + .5, w: 1, h: 1 };
  if (outC[1] === 0) { O.side = 'floor'; O.y = .45; O.h = .9; }
  else if (outC[0] === 0) { O.side = 'left'; O.x = .4; O.w = .8; }
  else { O.side = 'right'; O.x = W - .4; O.w = .8; }
  const fixtures = (def.fixtures || []).map(f => Object.assign({}, f));
  if (def.gate !== false) {
    const g = O.side === 'floor' ? { x: O.x, y: 1 - .08, w: 1, h: .16 } : O.side === 'left' ? { x: 1 - .08, y: O.y, w: .16, h: 1 } : { x: W - 1 + .08, y: O.y, w: .16, h: 1 };
    fixtures.push(Object.assign({ t: 'gate' }, g));
  }
  return Object.assign({}, def, { W, H, cells, in: I, out: O, fixtures });
}
