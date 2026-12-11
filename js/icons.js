/* Part and block icons, rendered once from the same 3D models the game uses, so the bins match the room. */
import * as THREE from './vendor/three.min.js';
import { makePart, makeFixture, mat } from './parts3d.js';
import { roomGeometry } from './vox.js';
import { code, M } from './sim.js';

export function makeIcons(list, size = 96) {
  const out = {};
  let r;
  try {
    const c = document.createElement('canvas'); c.width = c.height = size;
    r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (e) { return out; }
  r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x806050, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(3, 5, 6); scene.add(d);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
  for (const it of list) {
    let o;
    if (it.cell != null) {
      const cells = new Uint8Array(1); cells[0] = it.cell;
      o = new THREE.Mesh(roomGeometry(cells, 1, 1, { z0: -.5, z1: .5 }), mat('vc')); o.position.set(-.5, -.5, 0);
      const g = new THREE.Group(); g.add(o); o = g;
    } else if (it.fixture) o = makeFixture(it.def);
    else o = makePart(it.def);
    const box = new THREE.Box3().setFromObject(o), s = box.getSize(new THREE.Vector3()), cn = box.getCenter(new THREE.Vector3());
    const R = Math.max(s.x, s.y, s.z * .6) * .5 + .05;
    o.rotation.y = it.cell != null ? -.5 : -.3; o.rotation.x = it.cell != null ? .3 : .12;
    const piv = new THREE.Group(); o.position.sub(cn); piv.add(o); scene.add(piv);
    cam.position.set(0, 0, R / Math.tan(15 * Math.PI / 180) * 1.05); cam.lookAt(0, 0, 0);
    r.render(scene, cam);
    out[it.key] = r.domElement.toDataURL();
    scene.remove(piv);
  }
  r.dispose(); try { r.forceContextLoss(); } catch (e) { }
  return out;
}
export const BLOCKS = [
  { key: 'b-stone', cell: code(M.STONE), m: M.STONE },
  { key: 'b-wood', cell: code(M.WOOD), m: M.WOOD },
  { key: 'b-rubber', cell: code(M.RUBBER), m: M.RUBBER },
  { key: 'b-ice', cell: code(M.ICE), m: M.ICE },
];
