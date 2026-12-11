/* 3D models for the parts and the room fixtures, in the same chunky, warm style as the blocks.
   Each maker returns a THREE.Group centred on the part's physics origin (z = 0 is the play plane). */
import * as THREE from './vendor/three.min.js';
import { Geo, col, model } from './vox.js';
import { BALL_R, BALLOON_R } from './sim.js';

const mats = {};
export function mat(key) {
  if (mats[key]) return mats[key];
  const S = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .7, metalness: 0 }, o));
  const M = {
    vc: () => S({ vertexColors: true, roughness: .85 }),
    vcShiny: () => S({ vertexColors: true, roughness: .45 }),
    wood: () => S({ color: 0xc98d55, roughness: .75 }),
    woodDark: () => S({ color: 0x8b5a33, roughness: .8 }),
    steel: () => S({ color: 0xb9c2cc, roughness: .22, metalness: .9 }),
    brass: () => S({ color: 0xd6a548, roughness: .3, metalness: .85 }),
    copper: () => S({ color: 0xc97b4a, roughness: .35, metalness: .8 }),
    ivory: () => S({ color: 0xf4ecd8, roughness: .5 }),
    ink: () => S({ color: 0x2a2522, roughness: .6 }),
    marble: () => new THREE.MeshPhysicalMaterial({ color: 0x2fb8b0, roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive: 0x0b3a38, emissiveIntensity: .6 }),
    balloon: () => new THREE.MeshPhysicalMaterial({ color: 0xe5484d, roughness: .25, clearcoat: .8, clearcoatRoughness: .2, sheen: .5 }),
    tin: () => S({ color: 0x9aa7b3, roughness: .35, metalness: .7 }),
    red: () => S({ color: 0xd94a3d, roughness: .5 }),
    blue: () => S({ color: 0x4f7fb5, roughness: .55 }),
    teal: () => S({ color: 0x3b9c94, roughness: .5 }),
    cream: () => S({ color: 0xf1e6cf, roughness: .6 }),
    candle: () => S({ color: 0xf6eedc, roughness: .55, emissive: 0x332211, emissiveIntensity: .2 }),
    rope: () => S({ color: 0xc8a66b, roughness: .95 }),
    water: () => new THREE.MeshPhysicalMaterial({ color: 0x5fb6e8, roughness: .1, metalness: 0, transparent: true, opacity: .82, clearcoat: 1, emissive: 0x0c3550, emissiveIntensity: .35 }),
    ghost: () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, depthWrite: false }),
    glass: () => new THREE.MeshPhysicalMaterial({ color: 0xd8f0f4, roughness: .05, transparent: true, opacity: .28, clearcoat: 1, depthWrite: false }),
    glow: () => new THREE.MeshBasicMaterial({ color: 0xffd27a }),
    black: () => S({ color: 0x23201e, roughness: .7 }),
    fur: () => S({ color: 0xe39a4f, roughness: .9 }),
  };
  mats[key] = M[key]();
  return mats[key];
}
const geos = {};
const G = (k, f) => geos[k] || (geos[k] = f());
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); o.castShadow = cast; o.receiveShadow = true; return o; };
const roundBox = (w, h, d, r = .04) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -(d - r * 2) / 2); return g;
};

/* soft round sprite texture used by glows, flames, dust and splashes */
let dotTex = null;
export function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  dotTex = new THREE.CanvasTexture(c); dotTex.colorSpace = THREE.SRGBColorSpace; return dotTex;
}
let flameTex = null;
export function flameTexture() {
  if (flameTex) return flameTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 92, 2, 32, 80, 44);
  g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.25, 'rgba(255,214,110,.95)'); g.addColorStop(.6, 'rgba(255,130,40,.6)'); g.addColorStop(1, 'rgba(255,80,20,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(58, 60, 62, 96, 32, 124); x.bezierCurveTo(2, 96, 6, 60, 32, 4); x.fill();
  flameTex = new THREE.CanvasTexture(c); flameTex.colorSpace = THREE.SRGBColorSpace; return flameTex;
}
export function flameSprite(s = .5) {
  const m = new THREE.SpriteMaterial({ map: flameTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const sp = new THREE.Sprite(m); sp.scale.set(s * .55, s, 1); sp.center.set(.5, .1); sp.renderOrder = 5; return sp;
}
export function glowSprite(color = 0xffc66b, s = 1.4, o = .5) {
  const m = new THREE.SpriteMaterial({ map: dot(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o });
  const sp = new THREE.Sprite(m); sp.scale.set(s, s, 1); sp.renderOrder = 4; return sp;
}

/* domino face with pips */
let domTex = null;
function dominoTex() {
  if (domTex) return domTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#f6efdd'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#3a302a'; x.fillRect(6, 126, 52, 4);
  const pip = (px, py) => { x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); };
  pip(32, 64); pip(18, 40); pip(46, 88); pip(18, 170); pip(46, 170); pip(18, 214); pip(46, 214); pip(32, 192);
  domTex = new THREE.CanvasTexture(c); domTex.colorSpace = THREE.SRGBColorSpace; return domTex;
}

/* ---------- part makers ---------- */
export function makePart(def) {
  const g = new THREE.Group(); g.userData.t = def.t;
  switch (def.t) {
    case 'marble': {
      const m = mesh(G('sph', () => new THREE.SphereGeometry(BALL_R, 24, 16)), 'marble'); g.add(m);
      const sw = mesh(G('swirl', () => new THREE.TorusGeometry(BALL_R * .62, .035, 6, 18)), 'cream', false); sw.rotation.x = .6; g.add(sw);
      g.add(glowSprite(0x7fe8dc, 1.0, .28));
      break;
    }
    case 'ball': {
      const steel = def.v === 'steel';
      g.add(mesh(G('sph', () => new THREE.SphereGeometry(BALL_R, 24, 16)), steel ? 'steel' : 'wood'));
      if (!steel) { const b = mesh(G('band', () => new THREE.TorusGeometry(BALL_R * .99, .025, 6, 24)), 'woodDark', false); g.add(b); }
      break;
    }
    case 'domino': {
      const m = new THREE.MeshStandardMaterial({ map: dominoTex(), roughness: .45 });
      const side = mat('ivory');
      const b = new THREE.Mesh(G('dom', () => new THREE.BoxGeometry(.2, .9, .46)), [side, side, side, side, m, side]);
      b.castShadow = b.receiveShadow = true; b.rotation.y = 0; g.add(b);
      break;
    }
    case 'plank': {
      const n = def.n || 3;
      g.add(mesh(G('plank' + n, () => roundBox(n, .2, .55, .04)), 'wood'));
      for (let u = -n / 2 + .5; u < n / 2; u += 1) { const s = mesh(G('seam', () => new THREE.BoxGeometry(.015, .201, .56)), 'woodDark', false); s.position.x = u; g.add(s); }
      for (const u of def.nails || []) { const h = mesh(G('nail', () => new THREE.CylinderGeometry(.07, .07, .05, 10)), 'steel'); h.rotation.x = Math.PI / 2; h.position.set(u, 0, .3); g.add(h); }
      break;
    }
    case 'balloon': {
      const b = mesh(G('bal', () => { const s = new THREE.SphereGeometry(BALLOON_R, 24, 18); s.scale(1, 1.12, 1); return s; }), 'balloon'); g.add(b);
      const k = mesh(G('knot', () => new THREE.ConeGeometry(.07, .1, 8)), 'balloon'); k.position.y = -BALLOON_R * 1.12 - .02; g.add(k);
      const hl = glowSprite(0xffffff, .22, .45); hl.position.set(-.14, .2, .38); g.add(hl);
      break;
    }
    case 'bucket': {
      const b = new THREE.Group();
      const body = mesh(G('bucket', () => { const c = new THREE.CylinderGeometry(.62, .5, .9, 18, 1, true); return c; }), mat('tin')); body.material.side = THREE.DoubleSide; body.position.y = -.02; b.add(body);
      const bot = mesh(G('bbot', () => new THREE.CylinderGeometry(.5, .5, .06, 18)), 'tin'); bot.position.y = -.45; b.add(bot);
      const rim = mesh(G('brim', () => new THREE.TorusGeometry(.62, .03, 6, 24)), 'tin'); rim.rotation.x = Math.PI / 2; rim.position.y = .43; b.add(rim);
      const h = mesh(G('bhandle', () => new THREE.TorusGeometry(.5, .025, 6, 20, Math.PI)), 'steel'); h.position.y = .42; b.add(h);
      b.scale.set(1, 1, .55); g.add(b);
      break;
    }
    case 'fan': {
      const d = def.d || 0;
      const base = mesh(G('fanbase', () => roundBox(.84, .84, .6, .08)), 'teal'); g.add(base);
      const ring = mesh(G('fanring', () => new THREE.TorusGeometry(.3, .04, 8, 24)), 'brass'); g.add(ring);
      const blades = new THREE.Group(); blades.name = 'spin';
      for (let i = 0; i < 4; i++) { const bl = mesh(G('blade', () => new THREE.BoxGeometry(.08, .26, .02)), 'cream', false); bl.position.y = .13; const p = new THREE.Group(); p.add(bl); p.rotation.z = i * Math.PI / 2; blades.add(p); }
      const hub = mesh(G('hub', () => new THREE.SphereGeometry(.06, 10, 8)), 'brass'); blades.add(hub);
      // the face points the way the wind goes
      const face = new THREE.Group(); face.add(ring, blades);
      face.position.z = 0;
      if (d === 0) { face.rotation.y = Math.PI / 2; face.position.x = .43; }
      else if (d === 2) { face.rotation.y = -Math.PI / 2; face.position.x = -.43; }
      else if (d === 1) { face.rotation.x = -Math.PI / 2; face.position.y = .43; }
      else { face.rotation.x = Math.PI / 2; face.position.y = -.43; }
      g.add(face); g.userData.spin = blades;
      // wind arrow on the box
      const ar = mesh(G('arrow', () => { const s = new THREE.Shape(); s.moveTo(-.16, -.07); s.lineTo(.04, -.07); s.lineTo(.04, -.15); s.lineTo(.2, 0); s.lineTo(.04, .15); s.lineTo(.04, .07); s.lineTo(-.16, .07); return new THREE.ShapeGeometry(s); }), 'cream', false);
      ar.position.z = .31; ar.rotation.z = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d]; g.add(ar);
      break;
    }
    case 'candle': {
      const dish = mesh(G('dish', () => new THREE.CylinderGeometry(.3, .24, .07, 16)), 'brass'); dish.position.y = -.46; g.add(dish);
      const c = mesh(G('candle', () => new THREE.CylinderGeometry(.13, .14, .52, 14)), 'candle'); c.position.y = -.18; g.add(c);
      const w = mesh(G('wick', () => new THREE.CylinderGeometry(.015, .015, .08, 4)), 'ink', false); w.position.y = .12; g.add(w);
      const f = flameSprite(.5); f.position.y = .1; f.visible = false; f.name = 'flame'; g.add(f);
      const gl = glowSprite(0xffb24d, 1.8, .5); gl.position.y = .28; gl.visible = false; gl.name = 'glow'; g.add(gl);
      break;
    }
    case 'tap': {
      const dir = def.d === -1 ? -1 : 1;
      const plate = mesh(G('tapplate', () => new THREE.CylinderGeometry(.22, .22, .08, 16)), 'brass'); plate.rotation.x = Math.PI / 2; plate.position.set(-dir * .3, .05, -.25); g.add(plate);
      const pipe = mesh(G('tappipe', () => new THREE.CylinderGeometry(.09, .09, .7, 12)), 'brass'); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, .1, 0); g.add(pipe);
      const sp = mesh(G('tapspout', () => new THREE.CylinderGeometry(.08, .1, .22, 12)), 'brass'); sp.position.set(dir * .38, -.02, 0); g.add(sp);
      const hd = new THREE.Group(); hd.name = 'handle';
      const h1 = mesh(G('taph', () => new THREE.BoxGeometry(.42, .06, .06)), 'cream'); hd.add(h1); const h2 = h1.clone(); h2.rotation.y = Math.PI / 2; hd.add(h2);
      const stem = mesh(G('tapst', () => new THREE.CylinderGeometry(.04, .04, .18, 8)), 'brass'); stem.position.y = -.09; hd.add(stem);
      hd.position.set(-dir * .1, .3, 0); g.add(hd);
      break;
    }
    case 'spring': {
      const base = mesh(G('spbase', () => roundBox(.96, .1, .55, .03)), 'woodDark'); base.position.y = -.43; g.add(base);
      const coil = new THREE.Group(); coil.name = 'coil';
      const helix = mesh(G('coil', () => { const pts = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * Math.PI * 2 * 4; pts.push(new THREE.Vector3(Math.cos(a) * .2, i / 80 * .36, Math.sin(a) * .2)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .03, 5); }), 'steel'); coil.add(helix);
      coil.position.y = -.38; g.add(coil);
      const pad = mesh(G('sppad', () => roundBox(.9, .09, .5, .03)), 'red'); pad.name = 'pad'; pad.position.y = -.02; g.add(pad);
      break;
    }
    case 'magnet': {
      const d = def.d || 0;
      const m = new THREE.Group();
      const arc = mesh(G('magarc', () => new THREE.TorusGeometry(.22, .1, 8, 18, Math.PI)), 'red'); arc.rotation.z = Math.PI / 2; m.add(arc);
      for (const s of [-1, 1]) { const leg = mesh(G('magleg', () => new THREE.BoxGeometry(.2, .2, .2)), 'red'); leg.position.set(.12, s * .22, 0); m.add(leg); const tip = mesh(G('magtip', () => new THREE.BoxGeometry(.12, .2, .2)), 'steel'); tip.position.set(.28, s * .22, 0); m.add(tip); }
      m.position.x = -.05; m.rotation.z = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d];
      g.add(m);
      const gl = glowSprite(0x9ad7ff, 1.6, .0); gl.name = 'glow'; g.add(gl);
      break;
    }
    case 'pulley': {
      const br = mesh(G('pbr', () => new THREE.BoxGeometry(.16, .5, .12)), 'woodDark'); br.position.set(0, .3, -.2); g.add(br);
      const wh = mesh(G('pwheel', () => new THREE.CylinderGeometry(.34, .34, .14, 24)), 'brass'); wh.rotation.x = Math.PI / 2; wh.name = 'wheel'; g.add(wh);
      const ax = mesh(G('pax', () => new THREE.CylinderGeometry(.06, .06, .3, 8)), 'steel'); ax.rotation.x = Math.PI / 2; g.add(ax);
      break;
    }
    case 'hook': {
      const w = mesh(G('hookw', () => new THREE.CylinderGeometry(.12, .14, .28, 10)), 'steel'); g.add(w);
      const h = mesh(G('hookh', () => new THREE.TorusGeometry(.08, .02, 6, 12, Math.PI * 1.4)), 'steel'); h.position.y = -.2; g.add(h);
      break;
    }
  }
  return g;
}

/* ---------- room fixtures ---------- */
export function makeFixture(f) {
  const g = new THREE.Group(); g.userData.t = f.t;
  switch (f.t) {
    case 'bell': case 'chimes': case 'triangle': {
      const swing = new THREE.Group(); swing.name = 'swing'; g.add(swing);
      const len = f.hang || 1.2;
      const rod = mesh(new THREE.CylinderGeometry(.025, .025, len, 6), 'woodDark', false); rod.position.y = len / 2; swing.add(rod);
      if (f.t === 'bell') {
        const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(.12 + .3 * Math.pow(u, 1.6) + (u > .9 ? .06 : 0), .45 - u * .75)); }
        const b = mesh(new THREE.LatheGeometry(pts, 22), 'brass'); b.position.y = .05; swing.add(b);
        const cl = mesh(new THREE.SphereGeometry(.08, 10, 8), 'steel'); cl.position.y = -.28; swing.add(cl);
      } else if (f.t === 'chimes') {
        const bar = mesh(new THREE.CylinderGeometry(.05, .05, .9, 8), 'woodDark'); bar.rotation.z = Math.PI / 2; bar.position.y = .35; swing.add(bar);
        [-.32, -.1, .12, .32].forEach((x, i) => { const tlen = .7 - i * .1; const t = mesh(new THREE.CylinderGeometry(.045, .045, tlen, 10), 'steel'); t.position.set(x, .3 - tlen / 2, 0); t.name = 'tube' + i; swing.add(t); });
      } else {
        const tri = mesh(new THREE.TorusGeometry(.32, .035, 6, 3), 'steel'); tri.rotation.z = Math.PI / 2; swing.add(tri);
      }
      swing.position.y = 0; g.userData.swing = swing; g.userData.hang = len;
      break;
    }
    case 'clock': {
      const body = mesh(new THREE.CylinderGeometry(.4, .4, .3, 24), 'red'); body.rotation.x = Math.PI / 2; g.add(body);
      const face = mesh(new THREE.CylinderGeometry(.32, .32, .02, 24), 'cream', false); face.rotation.x = Math.PI / 2; face.position.z = .16; g.add(face);
      const h1 = mesh(new THREE.BoxGeometry(.03, .22, .02), 'ink', false); h1.position.set(0, .09, .18); g.add(h1);
      const h2 = mesh(new THREE.BoxGeometry(.16, .03, .02), 'ink', false); h2.position.set(.07, 0, .18); g.add(h2);
      for (const s of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'brass'); b.position.set(s * .26, .36, 0); b.rotation.z = -s * .5; g.add(b); }
      for (const s of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(.04, .04, .14, 6), 'ink'); l.position.set(s * .25, -.42, 0); g.add(l); }
      g.userData.jiggle = true;
      break;
    }
    case 'tub': case 'pot': {
      const w = f.w || 1.6, h = f.h || .9;
      const tubG = new THREE.Group();
      if (f.t === 'tub') {
        const shell = mesh(new THREE.CylinderGeometry(w / 2 + .1, w / 2 - .05, h, 24, 1, true, 0, Math.PI * 2), mat('ivory')); shell.material.side = THREE.DoubleSide; shell.scale.z = .55; shell.position.y = h / 2; tubG.add(shell);
        const rim = mesh(new THREE.TorusGeometry(w / 2 + .1, .06, 8, 32), 'ivory'); rim.rotation.x = Math.PI / 2; rim.scale.y = .55; rim.position.y = h; tubG.add(rim);
        for (const s of [-1, 1]) { const ft = mesh(new THREE.SphereGeometry(.09, 8, 6), 'brass'); ft.position.set(s * (w / 2 - .15), .02, .2); tubG.add(ft); }
      } else {
        const shell = mesh(new THREE.CylinderGeometry(w / 2, w / 2 - .05, h, 20, 1, true), mat('copper')); shell.material.side = THREE.DoubleSide; shell.scale.z = .6; shell.position.y = h / 2; tubG.add(shell);
        for (const s of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(.1, .03, 6, 10), 'copper'); hd.position.set(s * (w / 2 + .08), h * .8, 0); tubG.add(hd); }
      }
      const water = mesh(new THREE.CylinderGeometry(w / 2 - .02, w / 2 - .06, 1, 20), 'water', false); water.scale.set(1, .001, .5); water.position.y = .05; water.name = 'level'; tubG.add(water);
      g.add(tubG); g.userData.level = water; g.userData.h = h;
      break;
    }
    case 'lamp': case 'stove': case 'furnace': {
      if (f.t === 'lamp') {
        const base = mesh(new THREE.CylinderGeometry(.22, .28, .2, 16), 'brass'); base.position.y = -.32; g.add(base);
        const chimney = mesh(new THREE.CylinderGeometry(.13, .18, .45, 16, 1, true), 'glass', false); chimney.position.y = .02; g.add(chimney);
      } else {
        const box = mesh(roundBox(.9, .7, .6, .06), f.t === 'stove' ? 'black' : 'woodDark'); box.position.y = -.1; g.add(box);
        const door = mesh(new THREE.BoxGeometry(.5, .3, .05), 'brass'); door.position.set(0, -.12, .32); g.add(door);
      }
      const fl = flameSprite(f.t === 'lamp' ? .4 : .7); fl.position.y = f.t === 'lamp' ? -.15 : -.25; fl.visible = false; fl.name = 'flame'; g.add(fl);
      const gl = glowSprite(0xffc070, 3.2, .7); gl.visible = false; gl.name = 'glow'; g.add(gl);
      break;
    }
    case 'cat': {
      const C = { o: 0xe39a4f, w: 0xf6e7d0, p: 0xf0a0a0, k: 0x3a2a22, s: 0xc97a35 };
      const sleep = model([
        ['..........', '.o.o......', '.oooooooo.', 'oowooooooo', '.oooooosoo', '..oooooooo', '...swwwss.'],
        ['..........', '.o.o......', '.oooooooo.', 'okokoooooo', '.oowoooooo', '..oooooooo', '...wwwwww.'],
      ], C, .12, { cx: true });
      const s = mesh(sleep, 'vc'); s.position.y = .84 - .25; s.position.z = .05; s.name = 'sleep'; g.add(s);
      const awake = model([
        ['.o.o....', '.ooo....', 'okook...', '.ooo....', '.oooooo.', '.ooooooo', '.oo..oo.'],
        ['.o.o....', '.ooo....', 'ooooo...', '.owo....', '.oooooo.', '.ooooooo', '.oo..oo.'],
      ], C, .13, { cx: true });
      const a = mesh(awake, 'vc'); a.position.y = .91 - .2; a.visible = false; a.name = 'awake'; g.add(a);
      const z = glowSprite(0xffffff, .0, 0); g.add(z);
      g.userData.cat = true;
      break;
    }
    case 'gate': {
      const d = mesh(new THREE.BoxGeometry(f.w, f.h, .7), 'woodDark'); g.add(d); d.name = 'door';
      const band = mesh(new THREE.BoxGeometry(f.w + .01, f.h * .12, .72), 'steel', false); band.position.y = f.h * .25; d.add(band);
      const b2 = band.clone(); b2.position.y = -f.h * .25; d.add(b2);
      g.userData.door = d;
      break;
    }
    case 'peg': {
      const p = mesh(new THREE.CylinderGeometry(.12, .12, .6, 10), 'brass'); p.rotation.x = Math.PI / 2; g.add(p);
      break;
    }
  }
  return g;
}
