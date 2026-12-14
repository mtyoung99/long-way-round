/* The 3D view: the house of rooms, the parts in them, particles and the camera.
   It never runs physics. It draws a room's setup while you build, and snapshots + events while a run plays. */
import * as THREE from './vendor/three.min.js';
import { roomGeometry, Geo, col, hash, model } from './vox.js';
import { makePart, makeFixture, mat, dot, flameSprite, glowSprite } from './parts3d.js';
import { DROP_R } from './sim.js';

const UP = new THREE.Vector3(0, 1, 0);

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.outputColorSpace = THREE.SRGBColorSpace;
    const s = this.scene = new THREE.Scene();
    this.sky = s.background = skyTexture();
    s.fog = new THREE.Fog(0xf3dcc0, 80, 190);
    this.camera = new THREE.PerspectiveCamera(28, 1, .5, 400);
    // light: a warm evening sun through the open front of the house, and a soft sky fill
    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x8a6a5a, 1.35); s.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffe2b8, 2.1);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 80;
    sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
    s.add(sun); s.add(sun.target);
    const fill = new THREE.DirectionalLight(0xc9dcff, .35); fill.position.set(-30, 10, 40); s.add(fill);
    this.rooms = []; this.house = new THREE.Group(); s.add(this.house);
    this.layers = new Map(); this.L = null;
    this.fx = new FX(s);
    this.cam = { x: 0, y: 0, d: 40, tx: 0, ty: 0, td: 40, yaw: .1, pitch: .07, tyaw: .1, tpitch: .07, roll: 0 };
    this.size(); this.time = 0;
  }
  /* A chosen background (Settings > Background) shows through where the sky was: the scene clears to
     see-through and far-off ground fades into the background's colour. edge = '#rrggbb', or '' for the sky. */
  setBackdrop(edge) {
    const s = this.scene;
    if (edge) { s.background = null; s.fog.color.set(edge); this.renderer.setClearColor(0x000000, 0); }
    else { s.background = this.sky; s.fog.color.set(0xf3dcc0); }
  }
  size() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.w = w; this.h = h;
  }

  /* ---------- the house ---------- */
  buildHouse(house) {
    this.houseDef = house;
    for (const def of house.rooms) this.addRoom(def);
    this.house.add(exterior(house));
  }
  addRoom(def) {
    const g = new THREE.Group(); g.position.set(def.ox, def.oy, 0);
    const R = { def, g, k: this.rooms.length };
    this.house.add(g); this.rooms.push(R);
    g.add(backWall(def));
    for (const d of def.decor || []) { const m = decor(d); if (m) g.add(m); }
    R.fix = [];
    for (const f of def.fixtures) { const m = makeFixture(f); m.position.set(f.x, f.y, 0); if (f.t === 'bell' || f.t === 'chimes' || f.t === 'triangle') { m.userData.swing.position.y = 0; } g.add(m); R.fix.push(m); }
    g.add(pipes(def));
    this.setCells(R.k, def.cells);
    return R;
  }
  setCells(k, cells) {
    const R = this.rooms[k]; if (!R) return;
    if (R.vox) { R.g.remove(R.vox); R.vox.geometry.dispose(); }
    R.vox = new THREE.Mesh(roomGeometry(cells, R.def.W, R.def.H), mat('vc'));
    R.vox.castShadow = R.vox.receiveShadow = true; R.g.add(R.vox);
    R.cells = cells;
  }
  resetFixtures(k) {
    const R = this.rooms[k];
    R.fix.forEach((m, i) => {
      const f = R.def.fixtures[i];
      m.visible = true; m.userData.swingV = 0; m.userData.swingA = 0; if (m.userData.swing) m.userData.swing.rotation.z = 0;
      const fl = m.getObjectByName('flame'), gl = m.getObjectByName('glow'); if (fl) fl.visible = false; if (gl) gl.visible = false;
      if (m.userData.level) { m.userData.level.scale.y = .001; m.userData.fill = 0; }
      if (m.userData.door) { m.userData.door.rotation.set(0, 0, 0); m.userData.door.position.set(0, 0, 0); m.userData.open = 0; }
      if (m.userData.cat) { m.getObjectByName('sleep').visible = true; m.getObjectByName('awake').visible = false; }
      void f;
    });
  }

  /* ---------- parts while building: drawn where they were put ---------- */
  setSetup(k, parts, opt = {}) {
    const R = this.rooms[k];
    if (R.setupG) { this.house.remove(R.setupG); }
    const g = R.setupG = new THREE.Group(); this.house.add(g);
    R.meshes = new Map();
    const ox = R.def.ox, oy = R.def.oy;
    for (const p of parts) {
      if (p.t === 'rope') continue;
      const m = makePart(p); m.position.set(ox + p.x, oy + p.y, 0); m.rotation.z = p.t === 'fan' || p.t === 'magnet' ? 0 : (p.a || 0) * Math.PI / 180;
      g.add(m); R.meshes.set(p.id, m);
    }
    for (const p of parts) if (p.t === 'pulley') this.pulleyCords(R, p, g);
    this.ropeSetup(R, parts, g);
    if (opt.marble) { const mb = makePart({ t: 'marble' }); mb.position.set(ox + R.def.in.x, oy + R.def.in.y, 0); g.add(mb); R.waiting = mb; }
    g.visible = !this.running || this.active !== R;
  }
  pulleyCords(R, p, g) {
    const ends = [];
    for (const [k, len, hold] of [[0, p.la || 2, p.ha], [1, p.lb || 2, p.hb]]) {
      const gx = R.def.ox + p.x + (k ? .32 : -.32), gy = R.def.oy + p.y;
      let ex = gx, ey = gy - len + .14;
      const held = hold != null ? R.meshes.get(hold) : null;
      if (held) { ex = held.position.x; ey = held.position.y + (held.userData.t === 'bucket' ? .5 : 0); }
      else { const h = makePart({ t: 'hook' }); h.position.set(gx, gy - len, 0); g.add(h); }
      ends.push([gx, gy, ex, ey]);
    }
    for (const e of ends) { const rb = new Ribbon(.045, 'rope'); rb.set(e[0], e[1], e[2], e[3], 0); g.add(rb.mesh); }
  }
  ropeSetup(R, parts, g) {
    const byId = new Map(parts.map(p => [p.id, p]));
    for (const p of parts) {
      if (p.t !== 'rope') continue;
      const a = ropeEnd(R, byId, p.a), b = ropeEnd(R, byId, p.b); if (!a || !b) continue;
      const rb = new Ribbon(.05, 'rope'); rb.set(a[0], a[1], b[0], b[1], p.len || Math.hypot(b[0] - a[0], b[1] - a[1])); g.add(rb.mesh);
      if (p.a.id == null) g.add(anchorMesh(a[0], a[1])); if (p.b.id == null) g.add(anchorMesh(b[0], b[1]));
    }
  }
  /* a see-through copy of a part (or a block) that shows where it will go */
  ghost(def, ok) {
    if (this.ghostM) { this.scene.remove(this.ghostM); this.ghostM = null; }
    if (!def) return;
    const R = this.active, g = def.t === 'cell' ? cellGhost(def) : def.t === 'rope' ? ropeGhost(def, R) : makePart(def);
    const m = new THREE.MeshBasicMaterial({ color: ok ? 0xbfffd8 : 0xff8a7a, transparent: true, opacity: ok ? .5 : .45, depthWrite: false });
    g.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = false; } if (o.isSprite) o.visible = false; });
    if (def.t !== 'rope') { g.position.set(R.def.ox + def.x, R.def.oy + def.y, .02); g.rotation.z = def.t === 'fan' || def.t === 'magnet' || def.t === 'cell' ? 0 : (def.a || 0) * Math.PI / 180; }
    g.renderOrder = 8; this.ghostM = g; this.scene.add(g);
    if (def.drop != null) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(.04, Math.max(.01, def.drop)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false })); ln.position.set(0, def.drop / 2, .3); g.add(ln); }
  }
  select(id) {
    if (this.selM) { this.selM.parent && this.selM.parent.remove(this.selM); this.selM = null; }
    const R = this.active; if (id == null || !R || !R.meshes) return;
    const m = R.meshes.get(id); if (!m) return;
    const s = glowSprite(0xffffff, m.userData.t === 'plank' ? 1.5 : 1.3, .55); s.material.blending = THREE.NormalBlending; s.renderOrder = 1; s.position.z = -.4;
    s.scale.x *= m.userData.t === 'plank' ? 2.2 : 1; m.add(s); this.selM = s;
  }
  setActive(k) { this.active = this.rooms[k]; }
  marbleMesh() { return makePart({ t: 'marble' }); }
  /* ---------- runs: each room that runs gets its own layer of meshes; the setup is hidden meanwhile ---------- */
  bindRun(k, meta) {
    this.dropRun(k);
    const R = this.rooms[k]; this.active = R; this.running = true;
    if (R.setupG) R.setupG.visible = false;
    this.resetFixtures(k);
    const L = { R, k, g: new THREE.Group(), slots: [], ropes: [], puls: [], statics: new Map(), cellFlames: new Map(), partFlames: new Map() };
    L.drops = new THREE.InstancedMesh(DROPG || (DROPG = new THREE.SphereGeometry(DROP_R * 1.45, 10, 8)), mat('water'), 160);
    L.drops.count = 0; L.drops.frustumCulled = false; L.g.add(L.drops);
    this.scene.add(L.g); this.layers.set(k, L); this.L = L;
    this.bindSlots(meta);
    return L;
  }
  dropRun(k) {
    const L = this.layers.get(k); if (!L) return;
    this.scene.remove(L.g); L.g.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); });
    this.layers.delete(k); if (this.L === L) this.L = null;
    const R = this.rooms[k]; if (R.setupG) R.setupG.visible = true;
  }
  stopRun() { for (const k of [...this.layers.keys()]) this.dropRun(k); this.running = false; this.fx.clear(); }
  bindSlots(meta) {
    const L = this.L;
    while (L.slots.length < meta.slots.length) {
      const s = meta.slots[L.slots.length];
      const m = makePart(s.hook != null ? { t: 'hook' } : s.def); m.visible = false; L.g.add(m); L.slots.push(m);
    }
    while (L.ropes.length < meta.ropes) { const rb = new Ribbon(.05, 'rope'); L.g.add(rb.mesh); L.ropes.push(rb); }
    while (L.puls.length < meta.pulleys * 2) { const rb = new Ribbon(.045, 'rope'); L.g.add(rb.mesh); L.puls.push(rb); }
  }
  frame(snap, meta) {
    const L = this.L, R = L.R, ox = R.def.ox, oy = R.def.oy;
    if (meta.slots.length > L.slots.length || meta.ropes > L.ropes.length) this.bindSlots(meta);
    const b = snap.b;
    for (let i = 0; i < L.slots.length; i++) {
      const m = L.slots[i], x = b[i * 3];
      if (i * 3 >= b.length || x !== x) { m.visible = false; continue; }
      m.visible = true; m.position.set(ox + x, oy + b[i * 3 + 1], 0); m.rotation.z = b[i * 3 + 2];
    }
    // water
    const d = snap.d, M4 = TMPM; let n = 0;
    for (let i = 0; i < d.length / 2 && n < 160; i++) { const x = d[i * 2]; if (x !== x) continue; M4.makeTranslation(ox + x, oy + d[i * 2 + 1], 0); L.drops.setMatrixAt(n++, M4); }
    L.drops.count = n; L.drops.instanceMatrix.needsUpdate = true;
    // ropes and pulley cords
    const r = snap.r;
    for (let i = 0; i < L.ropes.length; i++) {
      const x = r[i * 5];
      if (i * 5 >= r.length || x !== x) { L.ropes[i].mesh.visible = false; continue; }
      L.ropes[i].mesh.visible = true; L.ropes[i].set(ox + x, oy + r[i * 5 + 1], ox + r[i * 5 + 2], oy + r[i * 5 + 3], Math.abs(r[i * 5 + 4]), r[i * 5 + 4] < 0);
    }
    const p = snap.pul;
    for (let i = 0; i < L.puls.length; i++) {
      const j = i * 4; if (j >= p.length || p[(i >> 1) * 8] !== p[(i >> 1) * 8]) { L.puls[i].mesh.visible = false; continue; }
      L.puls[i].mesh.visible = true; L.puls[i].set(ox + p[j], oy + p[j + 1], ox + p[j + 2], oy + p[j + 3], 0);
    }
    // part states: flames, fans spinning, magnets humming, candles, tubs filling
    const st = snap.st;
    meta.parts.forEach((q, i) => {
      if (i >= st.length) return;
      const s = st[i];
      if (q.fx) {
        const m = R.fix[q.fi]; if (!m) return;
        if (s & 16) m.userData.done = true;
        if (q.t === 'lamp' || q.t === 'stove' || q.t === 'furnace') { const on = !!(s & 2); m.getObjectByName('flame').visible = on; m.getObjectByName('glow').visible = on; }
        if (q.t === 'cat' && (s & 16)) { m.getObjectByName('sleep').visible = false; m.getObjectByName('awake').visible = true; }
        if (q.t === 'tub' || q.t === 'pot') m.userData.fillT = Math.floor(s / 256) / (q.need || 20);
        return;
      }
      if (q.t === 'candle' || q.t === 'fan' || q.t === 'magnet' || q.t === 'tap' || q.t === 'spring' || q.t === 'pulley') {
        let m = L.statics.get(q.id);
        if (!m) { m = makePart(q.def); m.position.set(ox + q.def.x, oy + q.def.y, 0); m.rotation.z = q.t === 'spring' ? (q.def.a || 0) * Math.PI / 180 : 0; L.g.add(m); L.statics.set(q.id, m); }
        m.visible = !!(s & 1);
        if (q.t === 'candle') { const on = !!(s & 2); m.getObjectByName('flame').visible = on; m.getObjectByName('glow').visible = on; }
        if (q.t === 'fan' || q.t === 'magnet' || q.t === 'tap') m.userData.on = !!(s & 4);
        return;
      }
      const sm = q.slot != null && q.slot >= 0 ? L.slots[q.slot] : null;
      if (sm) {
        const burning = !!(s & 8);
        let f = L.partFlames.get(q.id);
        if (burning && !f) {
          f = new THREE.Group(); for (let k = 0; k < (q.t === 'plank' ? 3 : 1); k++) { const fl = flameSprite(.55); fl.name = 'flame'; fl.position.x = q.t === 'plank' ? (k - 1) * (q.def.n || 3) / 3 : 0; f.add(fl); }
          sm.add(f); L.partFlames.set(q.id, f);
          sm.traverse(o => { if (o.isMesh && o.material && o.material.color && !o.userData.charred) { o.material = o.material.clone(); o.material.color.multiplyScalar(.5); o.userData.charred = 1; } });
        }
        if (!burning && f) { sm.remove(f); L.partFlames.delete(q.id); }
      }
    });
  }

  /* ---------- events: sparks, splashes, swings ---------- */
  event(e) {
    const L = this.L; if (!L) return;
    const R = L.R;
    const X = R.def.ox + e.x, Y = R.def.oy + e.y, F = this.fx;
    switch (e.k) {
      case 'join': F.ring(X, Y, e.why === 'ring' || e.why === 'lit' || e.why === 'fill' || e.why === 'meow' ? 0xffe08a : 0xffffff, e.why ? 1.8 : 1.1); break;
      case 'ring': { const m = R.fix.find(f => Math.abs(f.position.x - e.x) < .01 && Math.abs(f.position.y - e.y) < .01); if (m) { m.userData.swingV = (m.userData.swingV || 0) + Math.min(6, 1.5 + e.v * 6) * (Math.random() < .5 ? -1 : 1); m.userData.jig = 1; } F.burst(X, Y, 0xffe3a0, 8, 2.2, .5); break; }
      case 'chore': F.burst(X, Y, 0xffd36e, 26, 4, 1.1); F.ring(X, Y, 0xffd36e, 3.2); break;
      case 'gate': { const i = R.def.fixtures.findIndex(f => f.t === 'gate'); if (i >= 0) R.fix[i].userData.open = 1e-3; F.dust(X, Y, 10, 0xc9a27c); break; }
      case 'burn': { const fl = new THREE.Group(); for (let k = 0; k < 2; k++) { const f = flameSprite(.8 + k * .2); f.position.set((k - .5) * .35, -.25, .55); fl.add(f); } fl.position.set(X, Y, 0); L.g.add(fl); L.cellFlames.set(e.cell, fl); break; }
      case 'crumble': case 'douse': {
        if (e.cell != null) { const f = L.cellFlames.get(e.cell); if (f) { L.g.remove(f); L.cellFlames.delete(e.cell); } }
        if (e.k === 'crumble') { const c = R.cells.slice(); c[e.cell] = 0; this.setCells(R.k, c); F.dust(X, Y, 16, 0x4a3a30); F.burst(X, Y, 0xff9a40, 10, 2, .8); }
        else F.dust(X, Y, 8, 0xe8eef2);
        break;
      }
      case 'ash': F.dust(X, Y, 18, 0x3b322c); F.burst(X, Y, 0xff9a40, 8, 2, .7); break;
      case 'pop': F.burst(X, Y, 0xe5484d, 18, 4.5, .5); F.ring(X, Y, 0xffffff, 1.6); break;
      case 'snap': F.burst(X, Y, 0xffb060, 10, 2, .6); break;
      case 'splash': F.burst(X, Y, 0x8fd0f5, 10, 2.5, .5); break;
      case 'boing': { const m = L.statics.get(e.id); if (m) m.userData.boing = 1; F.ring(X, Y, 0xff8a6a, 1.4); break; }
      case 'out': F.burst(X, Y, 0x7fe8dc, 24, 3, .9); F.ring(X, Y, 0x7fe8dc, 2.4); break;
      case 'in': F.dust(X, Y, 8, 0xd7c8b5); break;
      case 'lit': F.burst(X, Y, 0xffc060, 10, 1.6, .5); break;
      case 'puff': F.dust(X, Y, 6, 0xdddddd); break;
      case 'fanon': case 'magon': case 'tapon': F.ring(X, Y, 0xffffff, 1.2); break;
    }
  }

  /* ---------- camera ---------- */
  // look at a room: fit it to the screen (leaving room for the bars)
  fitRoom(k, pad = { top: 60, bottom: 90 }, now = false) {
    const def = this.rooms[k].def;
    const d = this.fitDist(def.W + 1.6, def.H + 1, pad);
    // centre the room in the space between the top bar and the tray, in world units at the wall
    const perPx = 2 * d * Math.tan(this.camera.fov * Math.PI / 360) / this.h;
    this.lookAt(def.ox + def.W / 2 - .25, def.oy + def.H / 2 - (pad.bottom - pad.top) / 2 * perPx, d, now); this.cam.tyaw = .07; this.cam.tpitch = .06;
  }
  fitDist(w, h, pad = { top: 0, bottom: 0 }) {
    const vf = this.camera.fov * Math.PI / 180, aspect = this.w / this.h;
    const usable = Math.max(.4, (this.h - pad.top - pad.bottom) / this.h);
    const dh = h / 2 / Math.tan(vf / 2) / usable, dw = w / 2 / Math.tan(vf / 2) / aspect;
    return Math.max(dh, dw) + 1.2;
  }
  lookAt(x, y, d, now) { const c = this.cam; c.tx = x; c.ty = y; c.td = d; if (now) { c.x = x; c.y = y; c.d = d; } }
  updateCamera(dt, fast) {
    const c = this.cam, k = fast ? 1 : 1 - Math.exp(-dt * 6);
    c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; c.d += (c.td - c.d) * k;
    c.yaw += (c.tyaw - c.yaw) * k; c.pitch += (c.tpitch - c.pitch) * k;
    const cam = this.camera;
    cam.position.set(c.x + Math.sin(c.yaw) * c.d, c.y + Math.sin(c.pitch) * c.d, Math.cos(c.yaw) * Math.cos(c.pitch) * c.d);
    cam.up.copy(UP); if (c.roll) cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0);
    cam.lookAt(c.x, c.y, 0);
    this.scene.fog.near = c.d * 1.6 + 20; this.scene.fog.far = c.d * 4 + 120;
    // the sun's shadow follows what we look at
    this.sun.position.set(c.x + 12, c.y + 22, 30); this.sun.target.position.set(c.x, c.y, 0);
    const sh = Math.min(40, Math.max(12, c.d * .5)), sc = this.sun.shadow.camera;
    if (Math.abs(sc.right - sh) > .5) { sc.left = -sh; sc.right = sh; sc.top = sh; sc.bottom = -sh; sc.updateProjectionMatrix(); }
  }
  /* screen pixel -> point on the play plane (z = 0), in house coordinates */
  pick(px, py) {
    const v = new THREE.Vector3((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1, .5).unproject(this.camera);
    const o = this.camera.position, dir = v.sub(o).normalize();
    const t = -o.z / dir.z; return { x: o.x + dir.x * t, y: o.y + dir.y * t };
  }
  toScreen(x, y, z = 0) { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h }; }
  pxPerCell() { const a = this.toScreen(this.cam.x, this.cam.y), b = this.toScreen(this.cam.x + 1, this.cam.y); return Math.hypot(b.x - a.x, b.y - a.y); }

  /* ---------- per frame ---------- */
  render(dt) {
    this.time += dt;
    const t = this.time;
    // fixtures: swinging bells, jiggling clocks, filling tubs, opening gates
    for (const R of this.rooms) for (const m of R.fix) {
      const u = m.userData;
      if (u.swing && (u.swingV || u.swingA)) { u.swingA = (u.swingA || 0) + u.swingV * dt; u.swingV += (-u.swingA * 30 - u.swingV * 1.6) * dt; u.swing.rotation.z = u.swingA * .35; if (Math.abs(u.swingA) < .001 && Math.abs(u.swingV) < .01) u.swingA = u.swingV = 0; }
      if (u.jiggle && u.jig > 0) { u.jig = Math.max(0, u.jig - dt * .8); m.rotation.z = Math.sin(t * 60) * .08 * u.jig; }
      if (u.level) { u.fill = (u.fill || 0) + ((Math.min(1, u.fillT || 0)) - (u.fill || 0)) * Math.min(1, dt * 3); const h = Math.max(.001, u.fill * u.h * .85); u.level.scale.y = h; u.level.position.y = .06 + h / 2; }
      if (u.door && u.open > 0) { u.open = Math.min(1, u.open + dt * 2.2); u.door.rotation.y = -u.open * 1.4; u.door.position.z = u.open * .5; }
      if (u.cat && u.done) { const a = m.getObjectByName('awake'); if (a) a.position.y = .71 + Math.abs(Math.sin(t * 6)) * .08 * Math.max(0, 1 - (u.catT = (u.catT || 0) + dt) / 2); }
      if (u.cat && !u.done) { const s = m.getObjectByName('sleep'); if (s) s.scale.y = 1 + Math.sin(t * 2) * .03; }
    }
    const anim = m => {
      const u = m.userData;
      if (u.spin) u.spin.rotation.z += (u.on ? 26 : 0) * dt;
      if (u.boing > 0) { u.boing = Math.max(0, u.boing - dt * 4); const c = m.getObjectByName('coil'), p = m.getObjectByName('pad'); const k = Math.sin(u.boing * Math.PI) * .45; if (c) c.scale.y = 1 + k; if (p) p.position.y = -.02 + k * .2; }
      if (u.t === 'magnet') { const g = m.getObjectByName('glow'); if (g) g.material.opacity = u.on ? .35 + Math.sin(t * 9) * .12 : 0; }
      if (u.t === 'tap' && u.on) { const h = m.getObjectByName('handle'); if (h) h.rotation.y += dt * 6; }
    };
    for (const L of this.layers.values()) {
      for (const m of L.g.children) anim(m);
      for (const fl of L.cellFlames.values()) fl.children.forEach((f, i) => { f.scale.y = (.8 + i * .2) * (1 + Math.sin(t * 17 + i * 2 + fl.position.x) * .12); });
      L.g.traverse(o => { if (o.isSprite && o.name === 'flame') { o.scale.y = .5 * (1 + Math.sin(t * 19 + o.id) * .1); o.scale.x = .28 * (1 + Math.sin(t * 13 + o.id) * .08); } });
    }
    this.fx.update(dt, this.camera);
    this.renderer.render(this.scene, this.camera);
  }
}

/* a flat rope that faces the camera, sagging when slack */
export class Ribbon {
  constructor(w = .05, m = 'rope', n = 16) {
    this.n = n; this.w = w;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array((n + 1) * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const idx = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.computeVertexNormals();
    const nr = new Float32Array((n + 1) * 2 * 3); for (let i = 0; i < nr.length; i += 3) nr[i + 2] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
    this.mesh = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.userData.own = true;
  }
  set(ax, ay, bx, by, L, burning) {
    const n = this.n, d = Math.hypot(bx - ax, by - ay), slack = L ? Math.max(0, L - d) : 0;
    const sag = Math.sqrt(slack * (L || 0) * .375);
    for (let i = 0; i <= n; i++) {
      const u = i / n; let x = ax + (bx - ax) * u, y = ay + (by - ay) * u - sag * 4 * u * (1 - u);
      const dx = (bx - ax) / (d || 1), dy = (by - ay) / (d || 1);
      const w = this.w * (burning ? .6 : 1);
      this.pos.set([x - dy * w, y + dx * w, .05, x + dy * w, y - dx * w, .05], i * 6);
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.computeBoundingSphere();
  }
}
function ropeEnd(R, byId, e) {
  if (e.id != null) { const q = byId.get(e.id); if (!q) return null; const a = (q.a || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), lx = e.lx || 0, ly = e.ly || 0; return [R.def.ox + q.x + c * lx - s * ly, R.def.oy + q.y + s * lx + c * ly]; }
  return [R.def.ox + e.x, R.def.oy + e.y];
}
function cellGhost(def) {
  const g = new THREE.Group();
  const shape = new THREE.Shape(); const P = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const pts = def.dig ? P : (def.pts || P);
  shape.moveTo(pts[0][0] - .5, pts[0][1] - .5); for (const p of pts.slice(1)) shape.lineTo(p[0] - .5, p[1] - .5);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.1, bevelEnabled: false }); geo.translate(.5, .5, -1.55);
  const m = new THREE.Mesh(geo, mat('ghost')); g.add(m);
  return g;
}
function ropeGhost(def, R) { const rb = new Ribbon(.06, 'ghost'); rb.set(R.def.ox + def.ax, R.def.oy + def.ay, R.def.ox + def.bx, R.def.oy + def.by, 0); const g = new THREE.Group(); g.add(rb.mesh); return g; }
function anchorMesh(x, y) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .1, 10), mat('brass')); m.rotation.x = Math.PI / 2; m.position.set(x, y, -.05); return m; }

/* ---------- sparks, dust, rings ---------- */
class FX {
  constructor(scene) { this.scene = scene; this.list = []; this.g = new THREE.Group(); scene.add(this.g); }
  clear() { for (const p of this.list) this.g.remove(p.s); this.list = []; }
  sprite(color, o) { const m = new THREE.SpriteMaterial({ map: dot(), color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }); const s = new THREE.Sprite(m); s.renderOrder = 6; this.g.add(s); return s; }
  burst(x, y, color, n, sp, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = sp * (.4 + Math.random() * .6);
      const s = this.sprite(color, 1); const k = .12 + Math.random() * .12; s.scale.set(k, k, 1); s.position.set(x, y, .4);
      this.list.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v + sp * .3, vz: (Math.random() - .5) * 2, g: -6, life, t: 0, k });
    }
  }
  dust(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: dot(), color, transparent: true, opacity: .6, depthWrite: false });
      const s = new THREE.Sprite(m); this.g.add(s); const k = .3 + Math.random() * .35; s.scale.set(k, k, 1);
      s.position.set(x + (Math.random() - .5) * .8, y + (Math.random() - .5) * .8, .5);
      this.list.push({ s, vx: (Math.random() - .5) * 1.5, vy: Math.random() * 1.2, vz: Math.random() * .5, g: -.5, life: .9 + Math.random() * .6, t: 0, k, grow: 1.2 });
    }
  }
  ring(x, y, color, size) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const s = new THREE.Mesh(RING || (RING = new THREE.RingGeometry(.86, 1, 40)), m); s.position.set(x, y, .6); s.scale.setScalar(.1); this.g.add(s);
    this.list.push({ s, ring: size, life: .6, t: 0 });
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.t += dt; const u = p.t / p.life;
      if (u >= 1) { this.g.remove(p.s); p.s.material.dispose(); this.list.splice(i, 1); continue; }
      if (p.ring) { p.s.scale.setScalar(.15 + p.ring * (1 - Math.pow(1 - u, 3)) * .5); p.s.material.opacity = .8 * (1 - u); continue; }
      p.vy += p.g * dt; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.s.material.opacity = (p.grow ? .55 : 1) * (1 - u);
      if (p.grow) { const k = p.k * (1 + u * p.grow); p.s.scale.set(k, k, 1); }
    }
  }
}
let RING = null, DROPG = null;
const TMPM = new THREE.Matrix4();

/* ---------- the house around the rooms ---------- */
function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#9fc6e6'); g.addColorStop(.55, '#f3d9bf'); g.addColorStop(1, '#f6c79c');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* wallpaper: the back wall of a room, with a skirting of boards */
function backWall(def) {
  const g = new Geo(), P = def.paper || { a: 0xe9dcc4, b: 0xe1d2b6, kind: 'stripe' };
  const z = -1.5;
  for (let y = 1; y < def.H - 1; y++) for (let x = 1; x < def.W - 1; x++) {
    let c;
    const v = (hash(x, y, 9) - .5) * .03;
    if (y <= (def.skirt ?? 2)) c = col(P.skirt || 0xb07a4c, v + (y % 2 ? -.03 : 0));
    else if (P.kind === 'stripe') c = col(x % 2 ? P.a : P.b, v);
    else if (P.kind === 'check') c = col((x + y) % 2 ? P.a : P.b, v);
    else if (P.kind === 'boards') c = col(P.a, v + ((x * 7 + (y >> 2)) % 3 === 0 ? -.04 : 0) + (y % 4 === 0 ? -.05 : 0));
    else if (P.kind === 'tiles') c = col((x + y) % 2 ? P.a : P.b, v * .5);
    else if (P.kind === 'brick') c = col(P.a, v + ((y % 2 === 0 ? x : x + .5) % 2 < 1 ? 0 : -.04));
    else c = col(P.a, v + ((x % 3 === 1 && y % 3 === 1) ? .06 : 0));
    g.quad([x, y, z], [x + 1, y, z], [x + 1, y + 1, z], [x, y + 1, z], [0, 0, 1], c);
  }
  const m = new THREE.Mesh(g.build(), mat('vc')); m.receiveShadow = true;
  const grp = new THREE.Group(); grp.add(m);
  // a window with evening light
  for (const w of def.windows || []) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w.w + .3, w.h + .3, .25), mat('woodDark')); fr.position.set(w.x + w.w / 2, w.y + w.h / 2, z + .05); fr.receiveShadow = true; grp.add(fr);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), new THREE.MeshBasicMaterial({ color: 0xffe9c4 })); gl.position.set(w.x + w.w / 2, w.y + w.h / 2, z + .19); grp.add(gl);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.1, w.h, .1), mat('woodDark')); bar.position.set(w.x + w.w / 2, w.y + w.h / 2, z + .22); grp.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(w.w, .1, .1), mat('woodDark')); bar2.position.set(w.x + w.w / 2, w.y + w.h / 2, z + .22); grp.add(bar2);
    const glow = glowSprite(0xffd9a0, Math.max(w.w, w.h) * 2.2, .25); glow.position.set(w.x + w.w / 2, w.y + w.h / 2, z + .4); grp.add(glow);
  }
  return grp;
}

/* glass tubes: the marble comes in by one and leaves by the other */
function pipes(def) {
  const g = new THREE.Group();
  const tube = (x, y, horiz, len) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, len, 18, 1, true), mat('glass')); t.renderOrder = 3;
    if (horiz) t.rotation.z = Math.PI / 2; t.position.set(x, y, 0); g.add(t);
    const rimG = new THREE.TorusGeometry(.44, .06, 8, 20);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(rimG, mat('brass')); if (horiz) r.rotation.y = Math.PI / 2; else r.rotation.x = Math.PI / 2; if (horiz) r.position.set(x + s * len / 2, y, 0); else r.position.set(x, y + s * len / 2, 0); g.add(r); }
  };
  const I = def.in, O = def.out;
  if (I.side === 'top') tube(I.x, def.H - .5, false, 1.2); else tube(I.side === 'left' ? .5 : def.W - .5, I.y, true, 1.2);
  if (O.side === 'floor') tube(O.x, .5, false, 1.2); else tube(O.side === 'left' ? .5 : def.W - .5, O.y, true, 1.2);
  return g;
}

/* small voxel furniture on the back wall, for a lived-in house */
const DECOR = {
  frame: [['wwwwwww', 'wbbbbbw', 'wbgggbw', 'wgggggw', 'wwwwwww']],
  books: [['r.bg.y.', 'r.bgoyn', 'rcbgoyn', 'rcbgoyn', 'wwwwwww']],
  plant: [['..g.g..', '.ggggg.', 'gg.g.gg', '..ggg..', '.ttttt.', '..ttt..', '..ttt..']],
  clockw: [['.www.', 'wcccw', 'wckcw', 'wcccw', '.www.']],
  trunk: [['wwwwwwww', 'wkkkkkkw', 'wwwwwwww', 'wwwbwwww', 'wwwwwwww']],
  rug: [['rrrrrrrrrrrr', 'ryyryyryyryr']],
};
const DPAL = { w: 0x7b4f31, b: 0x7fa7c9, g: 0x6aa35a, r: 0xc0504d, y: 0xe1b458, o: 0xd07a3b, n: 0x4f6e9c, c: 0xf1e6cf, k: 0x3a2a22, t: 0xb5653c };
function decor(d) {
  const L = DECOR[d.m]; if (!L) return null;
  const s = d.s || .16;
  const m = new THREE.Mesh(model([L[0], L[0]], DPAL, s), mat('vc')); m.position.set(d.x, d.y + L[0].length * s, -1.5); m.receiveShadow = true; m.castShadow = true;
  return m;
}

/* outside: the roof, the chimney, the garden with its pond */
function exterior(house) {
  const g = new THREE.Group(), G2 = new Geo();
  const W = house.W, top = house.H;
  // gable roof of terracotta tiles
  for (let r = 0; r < 9; r++) {
    const x0 = -1 + r * 1.6, x1 = W + 1 - r * 1.6, y = top + r * 1.1;
    if (x1 - x0 < 1) break;
    for (let x = x0; x < x1 - .01; x += 1) {
      const xe = Math.min(x + 1, x1); const c = col(0xb5583c, (hash(Math.round(x * 3), r, 2) - .5) * .1);
      G2.box(x, y, -2.3, xe, y + 1.1, .9, k => k === 't' ? col(0xc8694a, (hash(Math.round(x * 3), r) - .5) * .08) : k === 'f' ? c : col(0x8e412c));
    }
  }
  // chimney above room 1's pipe
  const ch = house.chimney; if (ch) G2.box(ch.x - .8, top, -1.4, ch.x + .8, top + 6, .9, k => k === 't' ? col(0x9a4a35) : col(0xa85a3e, k === 'f' ? 0 : -.08));
  // ground: grass, a garden path, the pond the marble ends in
  for (let x = -26; x < W + 30; x++) for (let z = -6; z < 4; z++) {
    if (x >= 0 && x < W && z < 1) continue;
    const pond = house.pond && Math.hypot((x + .5 - house.pond.x) / house.pond.r, (z + .5 - 0) / (house.pond.r * .5)) < 1;
    if (pond) continue;
    const c = col(0x7fae5a, (hash(x, z, 5) - .5) * .12);
    G2.box(x, -1, z, x + 1, 0, z + 1, k => k === 't' ? c : col(0x7a5a3c), 4 | 1 | 2 | 16 | 32);
  }
  const m = new THREE.Mesh(G2.build(), mat('vc')); m.receiveShadow = true; m.castShadow = true; g.add(m);
  if (house.pond) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(house.pond.r, 32), mat('water')); p.rotation.x = -Math.PI / 2; p.scale.y = .5; p.position.set(house.pond.x, -.35, .5); g.add(p);
    const bed = new THREE.Mesh(new THREE.CircleGeometry(house.pond.r + .4, 32), new THREE.MeshStandardMaterial({ color: 0x5d7f66 })); bed.rotation.x = -Math.PI / 2; bed.scale.y = .5; bed.position.set(house.pond.x, -.6, .5); g.add(bed);
  }
  // the meadow beyond the garden, fading into the evening haze
  // unlit, so its far edge can melt exactly into the colour of the sky at the horizon
  const mg = new THREE.RingGeometry(.1, 900, 64, 40), pos = mg.attributes.position, cols = [];
  const near = new THREE.Color(0x7aa652), far = new THREE.Color(0xe9d6b4), cc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i)), t = Math.min(1, Math.max(0, (r - 40) / 170));
    cc.copy(near).lerp(far, t * t * (3 - 2 * t)); cols.push(cc.r, cc.g, cc.b);
  }
  mg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const meadow = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  meadow.rotation.x = -Math.PI / 2; meadow.position.set(W / 2, -.06, -10); g.add(meadow);
  // a few far-off trees and hedges, so the house sits in a landscape
  const leaf = new THREE.MeshStandardMaterial({ color: 0x6a9a4c, roughness: .95 }), bark = new THREE.MeshStandardMaterial({ color: 0x7a5236 });
  for (let i = 0; i < 18; i++) {
    const x = -70 + hash(i, 1, 9) * 170, z = -22 - hash(i, 2, 9) * 60, s = 3 + hash(i, 3, 9) * 4;
    if (x > -12 && x < W + 26 && z > -30) continue;
    const t = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.BoxGeometry(s * .2, s, s * .2), bark); tr.position.y = s / 2; t.add(tr);
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), leaf); c.position.y = s * 1.15; t.add(c);
    t.position.set(x, 0, z); g.add(t);
  }
  // a tree
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1, 9, 1), new THREE.MeshStandardMaterial({ color: 0x7a5236 })); trunk.position.y = 4.5; tree.add(trunk);
  for (const [x, y, s] of [[0, 10, 4.5], [-1.8, 8.5, 3.2], [1.9, 8.8, 3.4], [0, 12.4, 3]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s * .8), new THREE.MeshStandardMaterial({ color: 0x6f9e4e, roughness: .9 })); c.position.set(x, y, 0); c.castShadow = true; tree.add(c); }
  tree.position.set(-15, -.2, -3); tree.traverse(o => { o.castShadow = true; }); g.add(tree);
  return g;
}
export { THREE };
