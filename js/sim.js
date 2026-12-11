/* The Long Way Round: the physics of one room.
   A room is a voxel slice (cells you can dig and build) plus the parts you place in it.
   Everything you place waits, still, until something already moving touches it or an element
   (wind, fire, water, a magnet) reaches it. The marble from the pipe is the first thing to move,
   so every run is one chain reaction. Fixed time step and no randomness: the same setup always
   gives the same run. No DOM, no drawing: the renderer reads snapshots and events. */
const P = globalThis.planck;

export const G = 20;            // gravity, cells per second squared
export const DT = 1 / 120;      // one physics step
export const MAXT = 75;         // a run never lasts longer than this (seconds)
export const LIFT = 8;          // what a balloon can lift, a little more than a wooden ball
export const SPRING_V = 16;     // how fast a spring throws things

/* ---------- cells ---------- */
// a cell code is (material << 3) | shape, 0 is empty
export const M = { FRAME: 1, STONE: 2, WOOD: 3, ICE: 4, RUBBER: 5, IRON: 6 };
export const MAT = {
  1: { name: 'frame', fr: .5, re: .1, dig: false },
  2: { name: 'stone', fr: .55, re: .08, dig: true },
  3: { name: 'wood', fr: .6, re: .12, dig: true, burn: true },
  4: { name: 'ice', fr: .01, re: .04, dig: true },
  5: { name: 'rubber', fr: .9, re: .88, dig: true },
  6: { name: 'iron', fr: .4, re: .1, dig: false },
};
// shapes, in cell units, counter-clockwise: full, ◢ rises to the right, ◣ rises to the left, ◥ and ◤ hang from above
export const SHAPES = [
  [[0, 0], [1, 0], [1, 1], [0, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [0, 1]],
  [[1, 0], [1, 1], [0, 1]],
  [[0, 0], [1, 1], [0, 1]],
];
export const code = (m, s = 0) => (m << 3) | s;
export const matOf = c => c >> 3;
export const shapeOf = c => c & 7;

/* Is a point inside the solid part of a cell code? (cell-local u,v in 0..1) */
export function solidAt(c, u, v) {
  if (!c) return false;
  switch (shapeOf(c)) {
    case 0: return true;
    case 1: return v <= u;
    case 2: return v <= 1 - u;
    case 3: return v >= 1 - u;
    case 4: return v >= u;
  }
  return false;
}

/* The outline of all solid cells: closed loops of segments, each with the material it belongs to.
   Shared edges cancel, so the marble rolls along long smooth surfaces with no seams to catch on. */
export function outline(cells, W, H) {
  const edges = new Map(); // "x1,y1,x2,y2" -> material
  const key = (a, b, c, d) => a + ',' + b + ',' + c + ',' + d;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = cells[y * W + x]; if (!c) continue;
    const pts = SHAPES[shapeOf(c)], m = matOf(c);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const x1 = x + a[0], y1 = y + a[1], x2 = x + b[0], y2 = y + b[1];
      const rev = key(x2, y2, x1, y1);
      if (edges.has(rev)) edges.delete(rev); else edges.set(key(x1, y1, x2, y2), m);
    }
  }
  // link edges into loops
  const from = new Map();
  for (const [k, m] of edges) {
    const [x1, y1, x2, y2] = k.split(',').map(Number);
    const e = { x1, y1, x2, y2, m, used: false };
    const s = x1 + ',' + y1; if (!from.has(s)) from.set(s, []); from.get(s).push(e);
  }
  const loops = [];
  for (const list of from.values()) for (const start of list) {
    if (start.used) continue;
    const loop = []; let e = start;
    while (e && !e.used) {
      e.used = true; loop.push(e);
      const nxt = (from.get(e.x2 + ',' + e.y2) || []).filter(n => !n.used);
      if (nxt.length <= 1) { e = nxt[0]; continue; }
      // at a pinch point keep turning left, so touching shapes stay separate loops
      const dx = e.x2 - e.x1, dy = e.y2 - e.y1; let best = null, bestA = -9;
      for (const n of nxt) {
        const ex = n.x2 - n.x1, ey = n.y2 - n.y1;
        const a = Math.atan2(dx * ey - dy * ex, dx * ex + dy * ey);
        if (a > bestA) { bestA = a; best = n; }
      }
      e = best;
    }
    // merge straight runs of the same material
    const segs = [];
    for (const e of loop) {
      const l = segs[segs.length - 1];
      if (l && l.m === e.m && l.x2 === e.x1 && l.y2 === e.y1 &&
        (l.x2 - l.x1) * (e.y2 - e.y1) - (l.y2 - l.y1) * (e.x2 - e.x1) === 0 &&
        (l.x2 - l.x1) * (e.x2 - e.x1) + (l.y2 - l.y1) * (e.y2 - e.y1) > 0) { l.x2 = e.x2; l.y2 = e.y2; }
      else segs.push({ x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, m: e.m });
    }
    if (segs.length > 1) {
      const f = segs[0], l = segs[segs.length - 1];
      if (l.m === f.m && l.x2 === f.x1 && l.y2 === f.y1 &&
        (l.x2 - l.x1) * (f.y2 - f.y1) - (l.y2 - l.y1) * (f.x2 - f.x1) === 0 &&
        (l.x2 - l.x1) * (f.x2 - f.x1) + (l.y2 - l.y1) * (f.y2 - f.y1) > 0) { f.x1 = l.x1; f.y1 = l.y1; segs.pop(); }
    }
    loops.push(segs);
  }
  return loops;
}

/* ---------- parts ---------- */
// sizes in cells; every part has a footprint used for placing, overlap and hit tests
export const BALL_R = .3, DROP_R = .12, BALLOON_R = .42;
export const PARTS = {
  ball:    { dyn: true,  fire: false },
  domino:  { dyn: true,  fire: true },
  plank:   { dyn: true,  fire: true },
  balloon: { dyn: true,  fire: false, float: true },
  bucket:  { dyn: true,  fire: false },
  fan:     { dyn: false },
  candle:  { dyn: false },
  tap:     { dyn: false },
  spring:  { dyn: false },
  magnet:  { dyn: false },
  pulley:  { dyn: false },
};
const DENS = { wood: .75, steel: 6, glass: 2.4 };

/* The planck shapes for a part, in body-local coordinates, plus its body settings. */
export function partShapes(p) {
  const V = (x, y) => P.Vec2(x, y);
  switch (p.t) {
    case 'ball': return [{ s: new P.Circle(BALL_R), d: DENS[p.v || 'wood'], f: .35, r: p.v === 'steel' ? .2 : .3 }];
    case 'marble': return [{ s: new P.Circle(BALL_R), d: DENS.glass, f: .3, r: .25 }];
    case 'domino': return [{ s: new P.Box(.1, .45), d: 1.2, f: .5, r: .05 }];
    case 'plank': return [{ s: new P.Box((p.n || 3) / 2, .1), d: .9, f: .6, r: .1 }];
    case 'balloon': return [{ s: new P.Circle(BALLOON_R), d: .25, f: .2, r: .5 }];
    case 'bucket': return [
      { s: new P.Box(.55, .06, V(0, -.42), 0), d: 1, f: .6, r: .05 },
      { s: new P.Box(.06, .42, V(-.55, -.02), 0), d: 1, f: .6, r: .05 },
      { s: new P.Box(.06, .42, V(.55, -.02), 0), d: 1, f: .6, r: .05 }];
    case 'fan': return [{ s: new P.Box(.42, .42), f: .5, r: .1 }];
    case 'candle': return [{ s: new P.Box(.16, .28, V(0, -.2), 0), f: .5, r: .1 }];
    case 'tap': return [{ s: new P.Box(.42, .2, V(0, .05), 0), f: .5, r: .1 }];
    case 'spring': return [{ s: new P.Box(.48, .16, V(0, -.32), 0), f: .5, r: .1 }];
    case 'magnet': return [{ s: new P.Box(.4, .4), f: .5, r: .1 }];
    case 'pulley': return [{ s: new P.Circle(.32), f: .3, r: .1 }];
  }
  return [];
}
export const rad = d => d * Math.PI / 180;
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];  // right, up, left, down

/* ---------- the simulation ---------- */
export class Sim {
  /* room: from rooms.js build(); setup: {cells:{idx:code}, parts:[...]} the player's changes */
  constructor(room, setup, opt = {}) {
    this.room = room; this.W = room.W; this.H = room.H; this.opt = opt;
    this.t = 0; this.steps = 0; this.ev = []; this.done = false; this.success = false; this.outT = -1;
    this.chore = false; this.chain = 0; this.quiet = 0;
    this.cells = room.cells.slice();
    for (const k in (setup && setup.cells) || {}) this.cells[+k] = setup.cells[k];
    this.world = new P.World({ gravity: P.Vec2(0, -G) });
    this.ground = this.world.createBody({ type: 'static' });
    this.buildStatic();
    this.parts = []; this.byId = new Map(); this.slots = []; this.ropes = []; this.drops = [];
    this.fire = new Map(); // burning cell index -> seconds burning
    this.wind = []; this.pending = [];
    this.launch = [];
    for (const f of room.fixtures || []) this.addFixture(f);
    const parts = ((setup && setup.parts) || []).slice().sort((a, b) => (a.t === 'rope') - (b.t === 'rope'));
    for (const p of parts) this.addPart(p);
    this.listen();
  }

  emit(k, x, y, o) { const e = Object.assign({ t: this.t, k, x, y }, o || {}); this.ev.push(e); return e; }

  /* static outline from cells */
  buildStatic() {
    for (let f = this.ground.getFixtureList(); f;) { const n = f.getNext(); if (f.getUserData() && f.getUserData().cell) this.ground.destroyFixture(f); f = n; }
    for (const loop of outline(this.cells, this.W, this.H)) {
      const n = loop.length;
      for (let i = 0; i < n; i++) {
        const s = loop[i], pv = loop[(i + n - 1) % n], nx = loop[(i + 1) % n];
        const e = new P.Edge(P.Vec2(s.x1, s.y1), P.Vec2(s.x2, s.y2));
        if (n > 1) { e.setPrevVertex(P.Vec2(pv.x1, pv.y1)); e.setNextVertex(P.Vec2(nx.x2, nx.y2)); }
        const m = MAT[s.m];
        this.ground.createFixture(e, { friction: m.fr, restitution: m.re, userData: { cell: true, m: s.m } });
      }
    }
  }
  cellAt(x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.W || y >= this.H) return code(M.FRAME); return this.cells[y * this.W + x]; }
  solidPt(x, y) { const c = this.cellAt(x, y); return solidAt(c, x - Math.floor(x), y - Math.floor(y)); }

  /* room fixtures: the chore (bell, clock, tub, lamp...), the exit gate, the pipe */
  addFixture(f) {
    const o = { fx: true, t: f.t, def: f, x: f.x, y: f.y, joined: false, st: 0, alive: true, id: 'f' + (this.parts.length) };
    const body = this.ground;
    const ud = { fixture: o };
    if (f.t === 'bell' || f.t === 'clock' || f.t === 'triangle' || f.t === 'chimes') {
      o.fix = body.createFixture(new P.Circle(P.Vec2(f.x, f.y), f.t === 'clock' ? .45 : .4), { friction: .3, restitution: .3, userData: ud });
      o.hitV = f.t === 'clock' ? 1.6 : 1.2;
    } else if (f.t === 'cat') {
      o.fix = body.createFixture(new P.Box(.55, .3, P.Vec2(f.x, f.y + .3), 0), { friction: .6, restitution: .1, userData: ud });
      o.hitV = .4;
    } else if (f.t === 'tub' || f.t === 'pot') {
      // a container you fill with water: two walls and a floor, plus a counter inside
      const w = f.w || 1.6, h = f.h || .9;
      body.createFixture(new P.Box(.06, h / 2, P.Vec2(f.x - w / 2, f.y + h / 2), 0), { friction: .3, userData: ud });
      body.createFixture(new P.Box(.06, h / 2, P.Vec2(f.x + w / 2, f.y + h / 2), 0), { friction: .3, userData: ud });
      body.createFixture(new P.Box(w / 2, .06, P.Vec2(f.x, f.y + .03), 0), { friction: .3, userData: ud });
      o.need = f.need || 20; o.count = 0; o.w = w; o.h = h;
    } else if (f.t === 'lamp' || f.t === 'stove' || f.t === 'furnace') {
      o.fix = body.createFixture(new P.Box(.3, .3, P.Vec2(f.x, f.y - .1), 0), { friction: .5, userData: ud });
    } else if (f.t === 'gate') {
      o.fix = body.createFixture(new P.Box(f.w / 2, f.h / 2, P.Vec2(f.x, f.y), 0), { friction: .5, restitution: .1, userData: ud });
    } else if (f.t === 'peg') {
      o.fix = body.createFixture(new P.Circle(P.Vec2(f.x, f.y), .12), { friction: .4, userData: ud });
    }
    this.parts.push(o); if (f.t === 'gate') this.gate = o; else if (f.chore) this.choreFx = o;
    return o;
  }

  /* a placed part (or a fixture-like part the room starts with) */
  addPart(def) {
    const T = PARTS[def.t];
    if (def.t === 'rope') return this.addRope(def);
    const p = { t: def.t, def, id: def.id, joined: false, st: 0, alive: true, bodies: [], x: def.x, y: def.y, burn: -1 };
    if (this.byId.has(def.id)) return null;
    this.byId.set(def.id, p); this.parts.push(p);
    const ang = rad(def.a || 0);
    if (T && T.dyn) {
      const b = this.world.createDynamicBody({ position: P.Vec2(def.x, def.y), angle: ang, bullet: def.t === 'ball', angularDamping: def.t === 'balloon' ? 2 : .05, linearDamping: def.t === 'balloon' ? 17 : 0 });
      for (const s of partShapes(def)) b.createFixture(s.s, { density: s.d, friction: s.f, restitution: s.r, userData: { part: p } });
      p.body = b; p.bodies.push(b); this.slot(p, b); b.__p = p;
      if (def.t === 'plank' && def.nails && def.nails.length) {
        // one nail: the plank swings on it; two or more: it's fixed in place
        if (def.nails.length >= 2) { b.setType('static'); p.fixed = true; }
        else {
          const u = def.nails[0], c = Math.cos(ang), s = Math.sin(ang);
          const j = this.world.createJoint(new P.RevoluteJoint({}, this.ground, b, P.Vec2(def.x + c * u, def.y + s * u)));
          p.joints = [j];
        }
      }
      if (b.getType() === 'dynamic') { b.__rest = [def.x, def.y, ang]; b.setAwake(false); }
    } else {
      // fixed parts are screwed to the back wall
      const b = this.world.createBody({ type: 'static', position: P.Vec2(def.x, def.y), angle: def.t === 'spring' ? ang : 0 });
      for (const s of partShapes(def)) {
        if (def.t === 'pulley') continue;
        b.createFixture(s.s, { friction: s.f, restitution: s.r, userData: { part: p } });
      }
      p.body = b; p.bodies.push(b);
      if (def.t === 'fan' || def.t === 'magnet') p.dir = DIRS[def.d || 0];
      if (def.t === 'tap') { p.dir = def.d === -1 ? -1 : 1; p.flow = 0; }
      if (def.t === 'candle') p.lit = !!def.lit;
      if (def.t === 'pulley') this.addPulley(p);
    }
    return p;
  }
  slot(p, b) { this.slots.push({ p, b }); }

  /* pulley: a wheel with a cord over it and a hook on each side. A hook holds the part hung on it,
     otherwise a small weight. Pull one side down and the other comes up. */
  addPulley(p) {
    const d = p.def, gx = .32;
    const side = (k, len, holdId) => {
      const gpt = P.Vec2(d.x + (k ? gx : -gx), d.y);
      let body, anchor, hp = null;
      const held = holdId != null ? this.byId.get(holdId) : null;
      if (held && held.body && held.body.getType() === 'dynamic') {
        body = held.body; anchor = body.getWorldPoint(hookPoint(held.def));
        held.hung = p;
      } else {
        body = this.world.createDynamicBody({ position: P.Vec2(gpt.x, gpt.y - len), fixedRotation: true });
        body.createFixture(new P.Box(.12, .14), { density: 2.2, friction: .4, userData: { part: p, hook: k } });
        anchor = P.Vec2(gpt.x, gpt.y - len + .14); hp = body; this.slot(p, body);
        body.__p = p; p.bodies.push(body); body.__rest = [gpt.x, gpt.y - len, 0]; body.setAwake(false);
      }
      return { body, anchor, gpt, hook: hp };
    };
    const A = side(0, d.la || 2, d.ha), B = side(1, d.lb || 2, d.hb);
    p.sides = [A, B];
    const j = new P.PulleyJoint({ collideConnected: true }, A.body, B.body, A.gpt, B.gpt, A.anchor, B.anchor, 1);
    p.joint = this.world.createJoint(j);
    // the axle holds the wheel; a tiny static block keeps a hook from riding over it
    this.ground.createFixture(new P.Box(.36, .08, P.Vec2(d.x, d.y + .02), 0), { friction: .3, userData: { part: p } });
  }

  /* rope: ties a part to another part or to the wall; burns in fire */
  addRope(def) {
    const end = e => {
      if (e.id != null) { const q = this.byId.get(e.id); if (!q || !q.body) return null; return { b: q.body, l: P.Vec2(e.lx || 0, e.ly || 0), p: q }; }
      return { b: this.ground, l: P.Vec2(e.x, e.y), p: null };
    };
    const A = end(def.a), B = end(def.b); if (!A || !B) return null;
    const pa = A.b.getWorldPoint(A.l), pb = B.b.getWorldPoint(B.l);
    const L = Math.max(.2, def.len || P.Vec2.distance(pa, pb));
    const j = this.world.createJoint(new P.RopeJoint({ bodyA: A.b, bodyB: B.b, localAnchorA: A.l, localAnchorB: B.l, maxLength: L, collideConnected: true }));
    const r = { def, A, B, L, j, alive: true, id: def.id, burn: -1 };
    this.ropes.push(r);
    return r;
  }

  /* contact listeners: chain links, impacts, springs */
  listen() {
    const W = this.world;
    this.hits = [];
    W.on('begin-contact', c => {
      const fa = c.getFixtureA(), fb = c.getFixtureB();
      const ua = fa.getUserData() || {}, ub = fb.getUserData() || {};
      this.touch(ua, fb.getBody(), c);
      this.touch(ub, fa.getBody(), c);
      // water into the exit pipe or a container is handled by position checks
    });
    W.on('post-solve', (c, imp) => {
      let n = 0; for (const v of imp.normalImpulses) n = Math.max(n, v);
      if (n < .05) return;
      const fa = c.getFixtureA(), fb = c.getFixtureB();
      this.hits.push([fa, fb, n]);
    });
  }
  touch(u, other, c) {
    const moving = other.getType() === 'dynamic' && other.__p && other.__p.live && other.getLinearVelocity().lengthSquared() > .01;
    const od = other.getFixtureList() && other.getFixtureList().getUserData();
    if (u.part && !PARTS[u.part.t]?.dyn && moving) this.pending.push(['nudge', u.part, other]);
    if (u.fixture && moving) this.pending.push(['fx', u.fixture, other]);
    if (u.part && u.part.t === 'spring' && moving) this.pending.push(['spring', u.part, other]);
    void od; void c;
  }

  /* ---------- one step ---------- */
  step() {
    if (this.done) return;
    const t = this.t;
    // the marble leaves the pipe
    if (!this.marble && t >= .25) this.spawnMarble();
    this.forces();
    this.world.step(DT, 8, 3);
    this.t += DT; this.steps++;
    this.afterStep();
  }

  spawnMarble() {
    const I = this.room.in;
    const b = this.world.createDynamicBody({ position: P.Vec2(I.x, I.y), bullet: true, angularDamping: .05 });
    const p = { t: 'marble', def: { t: 'marble' }, id: 'marble', joined: true, live: true, alive: true, bodies: [b], body: b, st: 0 };
    b.__p = p;
    for (const s of partShapes({ t: 'marble' })) b.createFixture(s.s, { density: s.d, friction: s.f, restitution: s.r, userData: { part: p } });
    b.setLinearVelocity(P.Vec2(I.vx || 0, I.vy || 0));
    b.setSleepingAllowed(false);
    this.marble = p; this.parts.push(p); this.byId.set('marble', p); this.slot(p, b);
    // the pipe closes behind it
    const cx = Math.floor(I.x), cy = Math.floor(I.y);
    this.cap = { x: cx + .5, y: cy + .5, side: I.side };
    this.capLater = true;
    this.emit('in', I.x, I.y);
  }

  /* wind, magnets, balloons, water from taps */
  forces() {
    const dt = DT;
    for (const p of this.parts) {
      if (!p.alive) continue;
      if ((p.t === 'ball' || p.t === 'marble') && p.live) {
        // rolling resistance, so a ball on the level comes to rest
        const b = p.body, w = b.getAngularVelocity();
        let touching = false; for (let ce = b.getContactList(); ce; ce = ce.next) if (ce.contact.isTouching()) { touching = true; break; }
        if (touching && w) { const k = .45 * dt / BALL_R; b.setAngularVelocity(Math.abs(w) <= k ? 0 : w - Math.sign(w) * k); }
      }
      if (p.t === 'balloon' && p.live) {
        // lifts about a wooden ball on its own
        const m = p.body.getMass();
        p.body.applyForceToCenter(P.Vec2(0, m * G + LIFT), false);
      }
      if (p.t === 'fan' && p.on) this.blow(p);
      if ((p.t === 'ball' || p.t === 'marble') && p.live && (!this.gate || this.gate.open)) {
        // a gentle draught from the open way out draws a ball that's right beside it
        const O = this.room.out, q = p.body.getPosition(), dx = O.x - q.x, dy = O.y - q.y, d = Math.hypot(dx, dy);
        const near = O.side === 'floor' ? d < 1.4 : Math.abs(dx) < 2.8 && Math.abs(dy) < .8;
        if (near && d > .05) p.body.applyForceToCenter(P.Vec2(dx / d * 4 * p.body.getMass(), dy / d * 4 * p.body.getMass()), true);
      }
      if (p.t === 'magnet' && p.on) this.pull(p);
      if (p.t === 'tap' && p.on && p.flow > 0) {
        p.acc = (p.acc || 0) + dt;
        while (p.acc > .045 && p.flow > 0) { p.acc -= .045; p.flow--; this.addDrop(p.x + p.dir * .5, p.y - .1, p.dir * 1.2, -.5); }
      }
    }
  }
  windAt(fan, x, y) {
    const [dx, dy] = fan.dir, rx = x - fan.x, ry = y - fan.y;
    const along = rx * dx + ry * dy, across = Math.abs(rx * dy - ry * dx);
    if (along < .3 || along > 7.5) return 0;
    const w = .7 + along * .12;
    if (across > w) return 0;
    // blocked by a solid cell between the fan and the point?
    for (let s = .6; s < along; s += .5) if (this.solidPt(fan.x + dx * s, fan.y + dy * s + (dx ? (ry / along) * s : 0))) return 0;
    return (1 - along / 8) * (1 - .5 * across / w);
  }
  blow(fan) {
    const [dx, dy] = fan.dir;
    for (const p of this.parts) {
      if (!p.alive || !p.bodies) continue;
      for (const b of p.bodies) {
        if (b.getType() !== 'dynamic') continue;
        const q = b.getWorldCenter(), k = this.windAt(fan, q.x, q.y); if (k <= 0) continue;
        const area = p.t === 'balloon' ? 1.1 : p.t === 'ball' || p.t === 'marble' ? .45 : p.t === 'domino' ? .7 : p.t === 'plank' ? .5 : p.t === 'bucket' ? .9 : .4;
        if (!p.live) this.setLive(p, 'wind');
        b.applyForceToCenter(P.Vec2(dx * 7 * k * area, dy * 7 * k * area), true);
      }
    }
    for (const d of this.drops) { if (!d.alive) continue; const q = d.b.getPosition(), k = this.windAt(fan, q.x, q.y); if (k > 0) d.b.applyForceToCenter(P.Vec2(dx * .5 * k, dy * .5 * k), true); }
    // wind puts out candles
    for (const p of this.parts) if (p.t === 'candle' && p.lit && this.windAt(fan, p.x, p.y + .25) > .3) { p.lit = false; this.emit('puff', p.x, p.y + .25, { id: p.id }); }
  }
  pull(mag) {
    const [dx, dy] = mag.dir;
    for (const p of this.parts) {
      if (!p.alive || !(p.t === 'ball' && p.def.v === 'steel')) continue;
      const b = p.body, q = b.getPosition();
      const rx = q.x - mag.x, ry = q.y - mag.y, d = Math.hypot(rx, ry);
      if (d > 6.5 || rx * dx + ry * dy < .2) continue;
      if (!p.live) this.setLive(p, 'magnet');
      const m = b.getMass(), k = Math.min(55, 60 / Math.max(.8, d * d)) * m;
      b.applyForceToCenter(P.Vec2(-rx / d * k, -ry / d * k), true);
    }
  }
  addDrop(x, y, vx, vy) {
    if (this.drops.filter(d => d.alive).length >= 140) return;
    const b = this.world.createDynamicBody({ position: P.Vec2(x, y), linearVelocity: P.Vec2(vx, vy), fixedRotation: true, linearDamping: .2 });
    const d = { b, alive: true, i: this.drops.length, age: 0, live: true };
    b.__p = d;
    b.createFixture(new P.Circle(DROP_R), { density: 1, friction: 0, restitution: .05, userData: { drop: d } });
    this.drops.push(d);
  }

  /* everything that isn't a force: chain links, impacts, springs, fire, water, the goal */
  afterStep() {
    const t = this.t;
    // queued contact consequences
    const pend = this.pending; this.pending = [];
    for (const [k, a, other] of pend) {
      if (!other || other.m_destroyed || a.alive === false) continue;
      if (k === 'nudge') this.nudge(a, other);
      else if (k === 'fx') this.fxTouch(a, other);
      else if (k === 'spring') this.spring(a, other);
    }
    // impacts -> sounds and chore triggers
    for (const [fa, fb, n] of this.hits) this.hit(fa, fb, n);
    this.hits.length = 0;
    this.dormancy();
    // chain: a part joins when it starts moving
    const moved = b => {
      if (b.getType() !== 'dynamic') return false;
      if (!b.__rest) return b.getLinearVelocity().lengthSquared() > .03 || Math.abs(b.getAngularVelocity()) > .5;
      const q = b.getPosition(), r = b.__rest;
      return Math.hypot(q.x - r[0], q.y - r[1]) > .2 || Math.abs(b.getAngle() - r[2]) > .3;
    };
    for (const p of this.parts) {
      if (p.joined || !p.alive || p.fx || !p.live) continue;
      // it has to really go somewhere: settling or a nudge from waking up doesn't count
      if ((p.t === 'pulley' ? p.sides.map(q => q.body) : p.bodies).some(moved)) this.join(p);
    }
    // ropes slung over pulleys join with their hooks
    this.water();
    if (this.steps % 6 === 0) this.fireTick(6 * DT);
    this.goal();
    if (this.capLater && this.marble && this.marble.alive) {
      const q = this.marble.body.getPosition(), c = this.cap;
      if (Math.abs(q.x - c.x) > .95 || Math.abs(q.y - c.y) > .95) {
        this.capLater = false;
        this.ground.createFixture(new P.Box(.5, .5, P.Vec2(c.x, c.y), 0), { friction: .5, restitution: .1, userData: { cap: true } });
      }
    }
    // anything that leaves the room is gone
    if (this.steps % 15 === 0) for (const p of this.parts) if (p.alive && p.bodies && p.live) {
      const q = p.body.getPosition();
      if (q.x < -2 || q.y < -2 || q.x > this.W + 2 || q.y > this.H + 2) this.destroyPart(p, 'lost');
    }
    // the run winds down
    if (this.success && t - this.outT > 2.2) this.finish();
    if (this.steps % 30 === 0 && !this.success) {
      const mv = b => b.getType() === 'dynamic' && b.isAwake() && (b.getLinearVelocity().lengthSquared() > .004 || Math.abs(b.getAngularVelocity()) > .3);
      const active = this.parts.some(p => p.alive && p.bodies && p.bodies.some(mv)) ||
        this.fire.size || this.parts.some(p => (p.t === 'tap' && p.on && p.flow > 0) || p.burn >= 0) || this.drops.some(d => d.alive && d.b.getLinearVelocity().lengthSquared() > .09);
      this.quiet = active ? 0 : this.quiet + 30 * DT;
      if (t > 1.5 && this.quiet > 1.2) this.finish();
    }
    if (t > (this.opt.maxT || MAXT)) this.finish();
  }
  /* Parts wait until something moving touches them. Physics may stir a waiting part
     (a near miss); if nothing live is touching it, it is put back exactly where it was. */
  dormancy() {
    const liveB = b => b.getType() === 'dynamic' && b.__p && b.__p.live && b.__p.alive !== false;
    let changed = true, guard = 0;
    while (changed && guard++ < 4) {
      changed = false;
      for (const p of this.parts) {
        if (p.live || !p.alive || !p.bodies || p.fx) continue;
        for (const b of p.bodies) {
          if (b.getType() !== 'dynamic' || !b.isAwake()) continue;
          let hit = false;
          for (let ce = b.getContactList(); ce && !hit; ce = ce.next) if (ce.contact.isTouching() && liveB(ce.other)) hit = true;
          for (let je = b.getJointList(); je && !hit; je = je.next) if (liveB(je.other)) hit = true;
          if (hit) { this.setLive(p, 'touch'); changed = true; break; }
        }
      }
    }
    for (const p of this.parts) {
      if (p.live || !p.alive || !p.bodies || p.fx) continue;
      for (const b of p.bodies) if (b.getType() === 'dynamic' && b.isAwake() && b.__rest) {
        b.setTransform(P.Vec2(b.__rest[0], b.__rest[1]), b.__rest[2]); b.setAwake(false);
      }
    }
  }
  setLive(p, why) {
    if (!p || p.live || p.alive === false || !p.bodies) return;
    p.live = true; p.why = why;
    for (const b of p.bodies) if (b.getType() === 'dynamic') b.setAwake(true);
    // whatever hangs on or is tied to it comes along
    if (p.hung) this.setLive(p.hung, why);
    if (p.t === 'pulley') for (const s of p.sides) if (s.body.__p && s.body.__p !== p) this.setLive(s.body.__p, why);
  }
  /* the room's wild card: did that kind of part play a real part in the run? */
  wild(kind) {
    if (kind === 'rubber') return this.ev.some(e => e.k === 'hit' && (e.a === 'rubber' || e.b === 'rubber'));
    if (kind === 'steel') return this.parts.some(p => p.joined && p.t === 'ball' && p.def && p.def.v === 'steel');
    if (kind === 'rope') return this.ropes.some(r => !r.alive || (r.A.p && r.A.p.joined) || (r.B.p && r.B.p.joined));
    return this.parts.some(p => p.joined && p.t === kind);
  }
  finish() { if (this.done) return; this.done = true; this.emit('end', 0, 0, { success: this.success }); }

  join(p, why) {
    if (p.joined) return;
    p.joined = true; if (p.t !== 'marble') this.chain++;
    const q = p.body ? p.body.getPosition() : { x: p.x, y: p.y };
    this.emit('join', q.x, q.y, { id: p.id, part: p.t, n: this.chain, why });
  }

  /* a fixed part is touched by something moving: it switches on */
  nudge(p, other) {
    if (!p.alive) return;
    if (p.t === 'fan' && !p.on) { p.on = true; this.join(p); this.emit('fanon', p.x, p.y, { id: p.id }); }
    else if (p.t === 'magnet' && !p.on) { p.on = true; this.join(p); this.emit('magon', p.x, p.y, { id: p.id }); }
    else if (p.t === 'tap' && !p.on) { p.on = true; p.flow = 90; this.join(p); this.emit('tapon', p.x, p.y, { id: p.id }); }
    else if (p.t === 'candle' && !p.lit && !p.out) { p.lit = true; this.join(p); this.emit('lit', p.x, p.y + .25, { id: p.id }); }
    void other;
  }
  spring(p, other) {
    const now = this.t;
    other.__sp = other.__sp || 0;
    if (now - other.__sp < .25) return;
    const a = rad(p.def.a || 0), nx = -Math.sin(a), ny = Math.cos(a);
    // only from the top: the pad's face
    const q = other.getPosition(), rx = q.x - p.x, ry = q.y - p.y;
    if (rx * nx + ry * ny < -.05) return;
    other.__sp = now;
    this.launch.push([other, nx, ny]);
    if (!p.joined) this.join(p);
    this.emit('boing', p.x, p.y, { id: p.id });
    // apply after the solver is done with this contact
    const V = SPRING_V;
    if (other.__p) this.setLive(other.__p, 'spring');
    other.setLinearVelocity(P.Vec2(nx * V, ny * V)); other.setAngularVelocity(0); other.setAwake(true);
  }
  fxTouch(f, other) {
    if (f.t === 'clock' && !f.rung) {
      // the alarm clock's button: any touch sets it ringing
      f.rung = true; this.choreDone(f, 'ring'); this.emit('ring', f.x, f.y, { id: f.id, v: .5, part: 'clock' }); return;
    }
    if (f.t === 'cat' && !f.awake) {
      const v = other.getLinearVelocity().length(); if (v < f.hitV) return;
      f.awake = true; this.choreDone(f, 'meow');
    }
  }
  hit(fa, fb, n) {
    const ua = fa.getUserData() || {}, ub = fb.getUserData() || {};
    const ba = fa.getBody(), bb = fb.getBody();
    // something may have burnt, popped or crumbled earlier in this step
    if (!ba || !bb || ba.m_destroyed || bb.m_destroyed) return;
    const va = ba.getLinearVelocity().length(), vb = bb.getLinearVelocity().length();
    // chores that ring when struck
    for (const [u, other] of [[ua, bb], [ub, ba]]) {
      const f = u.fixture; if (!f) continue;
      if ((f.t === 'bell' || f.t === 'clock' || f.t === 'triangle' || f.t === 'chimes') && n > .12) {
        if (!f.rung) { this.choreDone(f, 'ring'); f.rung = true; }
        this.emit('ring', f.x, f.y, { id: f.id, v: n, part: f.t });
      }
      void other;
    }
    if (ua.drop || ub.drop) return;
    // a sound for every knock, louder for harder knocks (rate-limited per body)
    const now = this.t, body = va > vb ? ba : bb;
    if (now - (body.__h || -1) < .045) return;
    body.__h = now;
    const m = x => x.cell ? MAT[x.m].name : x.part ? x.part.t + (x.part.def && x.part.def.v ? ':' + x.part.def.v : '') : x.fixture ? x.fixture.t : '';
    const pt = (ba.getType() === 'dynamic' ? ba : bb).getPosition();
    this.emit('hit', pt.x, pt.y, { a: m(ua), b: m(ub), v: n });
  }

  choreDone(f, why) {
    if (f.done) return;
    f.done = true; f.joined = true; this.chain++;
    this.emit('join', f.x, f.y, { id: f.id, part: f.t, n: this.chain, why });
    if (f.def.chore) {
      this.chore = true; this.emit('chore', f.x, f.y, { part: f.t });
      if (this.gate && this.gate.fix) {
        this.ground.destroyFixture(this.gate.fix); this.gate.fix = null; this.gate.open = true;
        this.emit('gate', this.gate.x, this.gate.y);
        this.wakeNear(this.gate.x, this.gate.y, .7);
      }
    }
  }

  wakeNear(x, y, r) {
    for (const p of this.parts) if (p.alive && p.bodies) for (const b of p.bodies) {
      if (b.getType() !== 'dynamic') continue;
      const q = b.getPosition(); if (Math.abs(q.x - x) < r + .6 && Math.abs(q.y - y) < r + .6) { this.setLive(p, 'fall'); b.setAwake(true); }
    }
    for (const d of this.drops) if (d.alive) { const q = d.b.getPosition(); if (Math.abs(q.x - x) < r + .4 && Math.abs(q.y - y) < r + .4) d.b.setAwake(true); }
  }

  /* water: counts in containers, puts out fire, leaves through the exit */
  water() {
    for (const d of this.drops) {
      if (!d.alive) continue;
      d.age += DT;
      const q = d.b.getPosition();
      if (q.y < -1 || q.x < -1 || q.x > this.W + 1) { this.killDrop(d); continue; }
      // into a container
      for (const f of this.parts) {
        if (!(f.t === 'tub' || f.t === 'pot') || !f.fx) continue;
        if (!d.counted && Math.abs(q.x - f.x) < f.w / 2 && q.y > f.y && q.y < f.y + f.h) {
          d.counted = true; f.count++;
          if (f.count === 1) this.emit('splash', q.x, q.y, { big: 1 });
          if (f.count >= f.need && !f.done) this.choreDone(f, 'fill');
        }
      }
      // in a bucket: weighs it down (physics does that), nothing to do
      // puts out fire
      if (this.steps % 3 === 0) {
        const cx = Math.floor(q.x), cy = Math.floor(q.y - DROP_R - .05);
        for (const [i] of this.fire) {
          const x = i % this.W, y = (i / this.W) | 0;
          if (Math.abs(x + .5 - q.x) < .75 && Math.abs(y + .5 - q.y) < .75) { this.fire.delete(i); this.emit('douse', x + .5, y + .5, { cell: i }); }
        }
        void cx; void cy;
        for (const p of this.parts) {
          if (!p.alive) continue;
          if (p.t === 'candle' && p.lit && Math.hypot(q.x - p.x, q.y - p.y - .25) < .35) { p.lit = false; p.out = false; this.emit('douse', p.x, p.y + .25, { id: p.id }); }
          if (p.burn >= 0 && p.body) {
            const c = p.body.getWorldCenter(); if (Math.hypot(q.x - c.x, q.y - c.y) < (p.t === 'plank' ? (p.def.n || 3) / 2 : .6)) { p.burn = -1; this.emit('douse', q.x, q.y, { id: p.id }); }
          }
        }
      }
      // through the exit pipe
      const O = this.room.out;
      if (Math.abs(q.x - O.x) < O.w / 2 + .1 && Math.abs(q.y - O.y) < O.h / 2 + .1) this.killDrop(d);
    }
  }
  killDrop(d) { d.alive = false; this.world.destroyBody(d.b); }

  /* fire: candles burn rope, balloons and wood; wood burns, spreads along wood and crumbles away */
  flames() {
    const F = [];
    for (const p of this.parts) {
      if (!p.alive) continue;
      if (p.t === 'candle' && p.lit) F.push([p.x, p.y + .3, .56, 1]);
      if (p.burn >= 0 && p.body) {
        if (p.t === 'plank') {
          const b = p.body, n = p.def.n || 3;
          for (let u = -n / 2 + .25; u <= n / 2 - .2; u += .5) { const w = b.getWorldPoint(P.Vec2(u, 0)); F.push([w.x, w.y, .45]); }
        } else { const c = p.body.getWorldCenter(); F.push([c.x, c.y, .45]); }
      }
    }
    for (const [i] of this.fire) F.push([i % this.W + .5, ((i / this.W) | 0) + .5, .75, 2]);
    return F;
  }
  fireTick(dt) {
    const F = this.flames();
    // burning cells: spread after a moment, crumble when burnt through
    let rebuilt = false;
    for (const [i, age] of [...this.fire]) {
      const na = age + dt; this.fire.set(i, na);
      const x = i % this.W, y = (i / this.W) | 0;
      if (age < .55 && na >= .55) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.igniteCell(x + dx, y + dy);
      if (na >= 2.2) {
        this.fire.delete(i); this.cells[i] = 0; rebuilt = true;
        this.emit('crumble', x + .5, y + .5, { cell: i });
        this.wakeNear(x + .5, y + .5, 1);
      }
    }
    if (rebuilt) this.buildStatic();
    // flames light things
    for (const [fx, fy, r, kind] of F) {
      // wood cells next to a flame (burning cells spread on their own, above)
      if (kind !== 2) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const cx = Math.floor(fx) + dx, cy = Math.floor(fy) + dy;
        const nx = Math.max(cx, Math.min(fx, cx + 1)), ny = Math.max(cy, Math.min(fy, cy + 1));
        if (Math.hypot(nx - fx, ny - fy) < r) this.igniteCell(cx, cy);
      }
      for (const p of this.parts) {
        if (!p.alive) continue;
        if (p.t === 'candle' && !p.lit && Math.hypot(p.x - fx, p.y + .3 - fy) < .6) { p.lit = true; this.join(p); this.emit('lit', p.x, p.y + .25, { id: p.id }); }
        if (p.fx && (p.t === 'lamp' || p.t === 'stove' || p.t === 'furnace') && !p.done && Math.hypot(p.x - fx, p.y - fy) < .75 + r * .42) { p.lit = true; this.choreDone(p, 'lit'); this.emit('lit', p.x, p.y, { id: p.id, part: p.t }); }
        if (p.body && p.body.getType && PARTS[p.t] && PARTS[p.t].fire && p.burn < 0 && this.nearBody(p, fx, fy, r * .5)) {
          p.burn = 0; this.emit('ignite', fx, fy, { id: p.id }); this.setLive(p, 'fire');
        }
        if (p.t === 'balloon' && Math.hypot(p.body.getPosition().x - fx, p.body.getPosition().y - fy) < BALLOON_R + r * .5) this.pop(p);
      }
      for (const r2 of this.ropes) {
        if (!r2.alive || r2.burn >= 0) continue;
        const a = r2.A.b.getWorldPoint(r2.A.l), b = r2.B.b.getWorldPoint(r2.B.l);
        if (segDist(fx, fy, a.x, a.y, b.x, b.y) < r * .55) { r2.burn = 0; this.emit('ignite', fx, fy, { rope: r2.id }); }
      }
    }
    // burning parts and ropes
    for (const p of this.parts) if (p.alive && p.burn >= 0) {
      p.burn += dt;
      if (p.burn > (p.t === 'plank' ? 3.2 : 2.4)) this.destroyPart(p, 'ash');
    }
    for (const r of this.ropes) if (r.alive && r.burn >= 0) { r.burn += dt; if (r.burn > .35) this.cutRope(r); }
  }
  igniteCell(x, y) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
    const i = y * this.W + x, c = this.cells[i];
    if (!c || !MAT[matOf(c)].burn || this.fire.has(i)) return;
    this.fire.set(i, 0); this.emit('burn', x + .5, y + .5, { cell: i });
  }
  nearBody(p, x, y, r) {
    for (const b of p.bodies) for (let f = b.getFixtureList(); f; f = f.getNext()) {
      if (f.testPoint(P.Vec2(x, y))) return true;
      for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (f.testPoint(P.Vec2(x + dx, y + dy))) return true;
    }
    return false;
  }
  pop(p) {
    if (!p.alive) return;
    const q = p.body.getPosition();
    this.emit('pop', q.x, q.y, { id: p.id });
    if (!p.joined) this.join(p);
    this.destroyPart(p, 'pop');
  }
  destroyPart(p, why) {
    if (!p.alive) return;
    p.alive = false;
    const q = p.body.getPosition();
    for (const r of this.ropes) if (r.alive && (r.A.p === p || r.B.p === p)) this.cutRope(r, true);
    if (p.hung && p.hung.joint) { this.world.destroyJoint(p.hung.joint); p.hung.joint = null; }
    for (const b of p.bodies) { this.wakeTouching(b); this.world.destroyBody(b); }
    if (why === 'ash') this.emit('ash', q.x, q.y, { id: p.id, part: p.t });
  }
  wakeTouching(b) {
    for (let ce = b.getContactList(); ce; ce = ce.next) { if (ce.other.__p) this.setLive(ce.other.__p, 'fall'); ce.other.setAwake(true); }
    for (let je = b.getJointList(); je; je = je.next) { if (je.other.__p) this.setLive(je.other.__p, 'fall'); je.other.setAwake(true); }
  }
  cutRope(r, quiet) {
    if (!r.alive) return; r.alive = false;
    this.world.destroyJoint(r.j);
    if (r.A.p) this.setLive(r.A.p, 'rope'); if (r.B.p) this.setLive(r.B.p, 'rope');
    r.A.b.setAwake(true); r.B.b.setAwake(true);
    const a = r.A.b.getWorldPoint(r.A.l), b = r.B.b.getWorldPoint(r.B.l);
    if (!quiet) this.emit('snap', (a.x + b.x) / 2, (a.y + b.y) / 2, { rope: r.id });
  }

  /* the goal: any ball through the open exit */
  goal() {
    const O = this.room.out;
    for (const p of this.parts) {
      if (!p.alive || !(p.t === 'ball' || p.t === 'marble')) continue;
      const q = p.body.getPosition();
      if (Math.abs(q.x - O.x) < O.w / 2 && Math.abs(q.y - O.y) < O.h / 2) {
        const v = p.body.getLinearVelocity();
        p.alive = false; this.world.destroyBody(p.body);
        if (!this.success) { this.success = true; this.outT = this.t; this.outBall = p.id; }
        this.emit('out', q.x, q.y, { id: p.id, vx: v.x, vy: v.y });
      }
    }
  }

  /* ---------- for the renderer ---------- */
  snapshot(out) {
    const S = this.slots;
    const b = out && out.b && out.b.length === S.length * 3 ? out.b : new Float32Array(S.length * 3);
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      if (!s.p.alive) { b[i * 3] = NaN; continue; }
      const q = s.b.getPosition(); b[i * 3] = q.x; b[i * 3 + 1] = q.y; b[i * 3 + 2] = s.b.getAngle();
    }
    const D = this.drops, d = new Float32Array(D.length * 2);
    for (let i = 0; i < D.length; i++) { if (!D[i].alive) { d[i * 2] = NaN; continue; } const q = D[i].b.getPosition(); d[i * 2] = q.x; d[i * 2 + 1] = q.y; }
    const R = this.ropes, r = new Float32Array(R.length * 5);
    for (let i = 0; i < R.length; i++) {
      const o = R[i]; if (!o.alive) { r[i * 5] = NaN; continue; }
      const a = o.A.b.getWorldPoint(o.A.l), c = o.B.b.getWorldPoint(o.B.l);
      r[i * 5] = a.x; r[i * 5 + 1] = a.y; r[i * 5 + 2] = c.x; r[i * 5 + 3] = c.y; r[i * 5 + 4] = o.burn >= 0 ? -o.L : o.L;
    }
    // pulley cords: wheel side, hook point
    const pul = [];
    for (const p of this.parts) if (p.t === 'pulley') {
      if (p.joint) { const A = p.joint.getAnchorA(), B = p.joint.getAnchorB(); pul.push(p.x - .32, p.y, A.x, A.y, p.x + .32, p.y, B.x, B.y); }
      else pul.push(NaN, 0, 0, 0, 0, 0, 0, 0);
    }
    // part states: lit, on, burning
    const st = new Float32Array(this.parts.length);
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      st[i] = (p.alive === false ? 0 : 1) | (p.lit ? 2 : 0) | (p.on ? 4 : 0) | (p.burn >= 0 ? 8 : 0) | (p.done ? 16 : 0) | (p.awake ? 32 : 0) | (p.open ? 64 : 0) | (p.joined ? 128 : 0) + (p.count ? Math.min(255, p.count) * 256 : 0);
    }
    return { t: this.t, b, d, r, pul: new Float32Array(pul), st };
  }
}

export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
  let u = ((px - ax) * dx + (py - ay) * dy) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u;
  return Math.hypot(px - ax - u * dx, py - ay - u * dy);
}
/* where a rope or pulley hook ties on, in the part's own coordinates */
export function hookPoint(def) {
  switch (def.t) {
    case 'bucket': return P.Vec2(0, .5);
    case 'balloon': return P.Vec2(0, -BALLOON_R);
    case 'plank': return P.Vec2(0, 0);
    default: return P.Vec2(0, 0);
  }
}

/* Run a whole room without drawing (tests, replays, the house tour). Returns the summary. */
export function runRoom(room, setup, opt = {}) {
  const s = new Sim(room, setup, opt);
  const frames = opt.record ? [] : null;
  while (!s.done) {
    s.step();
    if (frames && s.steps % 2 === 0) frames.push(s.snapshot());
  }
  return { success: s.success, chore: s.chore, chain: s.chain, t: s.t, outT: s.outT, joined: s.parts.filter(p => p.joined).map(p => p.t), ev: s.ev, frames, sim: s };
}

/* ---------- building: does a part fit here, and where does it come to rest? ---------- */
export class EditWorld {
  constructor(room, cells, parts) {
    this.room = room; this.W = room.W; this.H = room.H; this.cells = cells;
    this.world = new P.World({ gravity: P.Vec2(0, 0) });
    const g = this.world.createBody({ type: 'static' });
    for (const loop of outline(cells, this.W, this.H)) for (const s of loop) g.createFixture(new P.Edge(P.Vec2(s.x1, s.y1), P.Vec2(s.x2, s.y2)), { userData: { cell: true } });
    // the pipe mouths and the exit stay clear
    const keep = (x, y) => g.createFixture(new P.Box(.45, .45, P.Vec2(x, y), 0), { userData: { cell: true } });
    keep(room.in.x, room.in.y); keep(room.out.x, room.out.y);
    if (room.in.side === 'top') keep(room.in.x, room.in.y - .6);
    // room fixtures
    const sim = { ground: g, parts: [], byId: new Map(), world: this.world };
    for (const f of room.fixtures) Sim.prototype.addFixture.call(Object.assign(sim, { emit() {} }), f);
    this.ground = g; this.bodies = new Map();
    for (const p of parts) this.add(p);
  }
  add(p) {
    if (p.t === 'rope') return;
    const b = this.world.createBody({ type: 'static', position: P.Vec2(p.x, p.y), angle: (p.t === 'fan' || p.t === 'magnet') ? 0 : rad(p.a || 0) });
    for (const s of partShapes(p)) b.createFixture(s.s, { userData: { part: p } });
    if (p.t === 'pulley') b.createFixture(new P.Circle(.36), { userData: { part: p } });
    this.bodies.set(p.id, b);
  }
  remove(id) { const b = this.bodies.get(id); if (b) { this.world.destroyBody(b); this.bodies.delete(id); } }
  /* what's under a point: a part id, or null */
  partAt(x, y, r = .25) {
    let best = null, bd = 1e9;
    for (const [id, b] of this.bodies) for (let f = b.getFixtureList(); f; f = f.getNext()) {
      for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (f.testPoint(P.Vec2(x + dx, y + dy))) {
        const d = Math.hypot(b.getPosition().x - x, b.getPosition().y - y) + (dx || dy ? .5 : 0);
        if (d < bd) { bd = d; best = id; }
      }
    }
    return best;
  }
  /* does part p fit where it says, ignoring part `skip`? */
  fits(p, skip) {
    if (p.x < .5 || p.y < .5 || p.x > this.W - .5 || p.y > this.H - .5) return false;
    const xf = P.Transform(P.Vec2(p.x, p.y), (p.t === 'fan' || p.t === 'magnet') ? 0 : rad(p.a || 0));
    const shapes = partShapes(p).map(s => s.s);
    if (p.t === 'pulley') shapes.push(new P.Circle(.36));
    // centre and corners not inside a solid block
    for (const s of shapes) {
      const aabb = new P.AABB(); s.computeAABB(aabb, xf, 0);
      const pts = [[aabb.lowerBound.x + .04, aabb.lowerBound.y + .04], [aabb.upperBound.x - .04, aabb.lowerBound.y + .04], [aabb.lowerBound.x + .04, aabb.upperBound.y - .04], [aabb.upperBound.x - .04, aabb.upperBound.y - .04], [(aabb.lowerBound.x + aabb.upperBound.x) / 2, (aabb.lowerBound.y + aabb.upperBound.y) / 2]];
      for (const [x, y] of pts) if (s.testPoint(xf, P.Vec2(x, y)) && this.solid(x, y)) return false;
      let hit = false;
      this.world.queryAABB(aabb, fx => {
        const ud = fx.getUserData() || {};
        if (ud.part && (ud.part.id === skip)) return true;
        if (P.testOverlap(s, 0, fx.getShape(), 0, xf, fx.getBody().getTransform())) { hit = true; return false; }
        return true;
      });
      if (hit) return false;
    }
    return true;
  }
  solid(x, y) { const cx = Math.floor(x), cy = Math.floor(y); if (cx < 0 || cy < 0 || cx >= this.W || cy >= this.H) return true; return solidAt(this.cells[cy * this.W + cx], x - cx, y - cy); }
  /* let a loose part settle straight down from where it is; null if it can't fit anywhere near */
  drop(p, skip) {
    const q = Object.assign({}, p);
    if (!this.fits(q, skip)) { let ok = false; for (let k = 0; k < 24; k++) { q.y += .05; if (this.fits(q, skip)) { ok = true; break; } } if (!ok) return null; }
    for (let k = 0; k < 400; k++) { q.y -= .05; if (q.y < .3 || !this.fits(q, skip)) { q.y += .05; break; } }
    for (let k = 0; k < 6; k++) { q.y -= .01; if (!this.fits(q, skip)) { q.y += .01; break; } }
    q.y = Math.round(q.y * 1000) / 1000;
    return q;
  }
  cellFree(x, y) {
    // a block may not go where a part is
    const aabb = new P.AABB(P.Vec2(x + .02, y + .02), P.Vec2(x + .98, y + .98)); let hit = false;
    const box = new P.Box(.48, .48), xf = P.Transform(P.Vec2(x + .5, y + .5), 0);
    this.world.queryAABB(aabb, fx => { const ud = fx.getUserData() || {}; if (ud.cell) return true; if (P.testOverlap(box, 0, fx.getShape(), 0, xf, fx.getBody().getTransform())) { hit = true; return false; } return true; });
    if (hit) return false;
    const I = this.room.in, O = this.room.out;
    if (Math.floor(I.x) === x && Math.abs(Math.floor(I.y) - y) <= (I.side === 'top' ? 1 : 0)) return false;
    if (Math.floor(O.x) === x && Math.floor(O.y) === y) return false;
    return true;
  }
}
