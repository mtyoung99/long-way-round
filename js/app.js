/* The Long Way Round: screens, building, running, replays and the house tour. */
import { $, esc, store, OPT, saveOPT, buzz, dur } from './settings.js';
import { View } from './render.js';
import { makeHouse, UNLOCK } from './house.js';
import { Sim, EditWorld, M, MAT, code, matOf, shapeOf, SHAPES, PARTS, DT, hookPoint, BALLOON_R } from './sim.js';
import { SND } from './sound.js';
import { makeIcons, BLOCKS } from './icons.js';
import { Director } from './director.js';

/* ---------- icons ---------- */
const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const I = {
  hand: sv('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-6.5v-1a1.5 1.5 0 0 1 3 0V12m0-6a1.5 1.5 0 0 1 3 0v6m0-3.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1.5a7 7 0 0 1-5.2-2.3L4 16.5a1.6 1.6 0 0 1 2.3-2.2L8 16"/>'),
  dig: sv('<path d="M14 4c3 0 6 3 6 6M14 4C9 4 5 7 4 10M14 4l-1 3m7 3l-3 1"/><path d="M13 7l4 4M15 9L5 19a1.4 1.4 0 0 1-2-2L13 7"/>'),
  block: sv('<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 12l9-5M12 12v10M12 12L3 7"/>'),
  part: sv('<circle cx="7" cy="16" r="4"/><rect x="14" y="3" width="4" height="12" rx="1"/><path d="M3 21h18"/>'),
  play: sv('<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>'),
  rewind: sv('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  undo: sv('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),
  house: sv('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  back: sv('<path d="M15 18l-6-6 6-6"/>'),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  chart: sv('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  rotL: sv('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  rotR: sv('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
  flip: sv('<path d="M12 3v18M16 7l4 5-4 5M8 7l-4 5 4 5"/>'),
  trash: sv('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>'),
  len: sv('<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>'),
  swap: sv('<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  check: sv('<path d="M5 12l5 5L20 7"/>'),
  lock: sv('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  link: sv('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  coin: sv('<circle cx="12" cy="12" r="9"/><path d="M15 9.5a3 3 0 0 0-3-1.5c-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2a3 3 0 0 1-3-1.5M12 6v2m0 8v2"/>'),
  star: sv('<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'),
  wild: sv('<rect x="4" y="3" width="13" height="18" rx="2"/><path d="M8 3.5L20 6l-2.5 15"/><path d="M10.5 10l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="currentColor"/>'),
  film: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>'),
  next: sv('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  tour: sv('<path d="M3 17c3-6 6 2 9-4s6-6 9-2"/><circle cx="21" cy="11" r="1.5" fill="currentColor"/><circle cx="3" cy="17" r="1.5" fill="currentColor"/>'),
  hammer: sv('<path d="M14 6l4 4M3 21l9-9M12.5 4.5l7 7-3 3-7-7z"/>'),
  slow: sv('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'),
  nail: sv('<path d="M7 3h10M12 3v14l-2 4M12 17l2 4"/>'),
  rope: sv('<path d="M4 20c4-2 2-8 8-8s4-6 8-8"/><circle cx="4" cy="20" r="1.6" fill="currentColor"/><circle cx="20" cy="4" r="1.6" fill="currentColor"/>'),
  unhook: sv('<path d="M12 3v7a3 3 0 1 1-3 3"/><path d="M15 15l5 5M20 15l-5 5"/>'),
  sound: sv('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
  close: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
};
const shapeIcon = s => { const P = SHAPES[s].map(([u, v]) => `${3 + u * 18},${21 - v * 18}`).join(' '); return `<svg viewBox="0 0 24 24"><polygon points="${P}" fill="currentColor" opacity=".85"/></svg>`; };

/* ---------- the house and what's saved ---------- */
const HOUSE = makeHouse(), ROOMS = HOUSE.rooms, SHED = HOUSE.shed;
const SAVE = Object.assign({ rooms: {}, seen: {} }, store.get('lwr-save-v1', {}));
const RES = new Map((store.get('lwr-results-v1', []) || []).map(r => [r.id, r]));
const saveAll = () => store.set('lwr-save-v1', SAVE);
const saveRes = () => store.set('lwr-results-v1', [...RES.values()].sort((a, b) => b.at - a.at).slice(0, 500));
const roomSave = def => SAVE.rooms[def.id] || (SAVE.rooms[def.id] = { cells: {}, parts: [], nid: 1, best: {}, runs: 0, secs: 0 });
const done = def => !!(SAVE.rooms[def.id] && SAVE.rooms[def.id].best && SAVE.rooms[def.id].best.done);
const DEV = /[?&]all\b/.test(location.search);
const isOpen = k => DEV || k === 0 || done(ROOMS[k - 1]);
const allDefs = () => SHED ? [...ROOMS, SHED] : ROOMS;
const furthest = () => { let k = 0; while (k < ROOMS.length - 1 && done(ROOMS[k])) k++; return k; };

// what you may use in each room: everything unlocked up to it
function unlocked(def) {
  if (def.sandbox) return new Set(UNLOCK.flat());
  const s = new Set(); for (let i = 0; i <= def.k; i++) for (const u of UNLOCK[i]) s.add(u); return s;
}
const PART_LIST = ['domino', 'ball', 'plank', 'nail', 'rope', 'balloon', 'fan', 'tap', 'bucket', 'candle', 'spring', 'pulley', 'magnet'];
const PART_NAME = { domino: 'Domino', ball: 'Ball', plank: 'Plank', nail: 'Nail', rope: 'Rope', balloon: 'Balloon', fan: 'Fan', tap: 'Tap', bucket: 'Bucket', candle: 'Candle', spring: 'Spring', pulley: 'Pulley', magnet: 'Magnet' };
const PART_ES = { domino: 'el dominó', ball: 'la pelota', plank: 'la tabla', nail: 'el clavo', rope: 'la cuerda', balloon: 'el globo', fan: 'el ventilador', tap: 'la llave', bucket: 'la cubeta', candle: 'la vela', spring: 'el resorte', pulley: 'la polea', magnet: 'el imán' };
const MAT_KEY = { [M.STONE]: 'stone', [M.WOOD]: 'wood', [M.RUBBER]: 'rubber', [M.ICE]: 'ice' };
const MAT_NAME = { stone: 'Stone', wood: 'Wood', rubber: 'Rubber', ice: 'Ice' };
const CHORE = { bell: 'Ring the bell', chimes: 'Ring the chimes', tub: 'Fill the bathtub', pot: 'Fill the pot', clock: 'Wake the alarm clock', lamp: 'Light the lamp', stove: 'Light the stove', furnace: 'Light the stove', triangle: 'Ring the triangle', cat: 'Wake the cat', doorbell: 'Ring the doorbell' };

/* ---------- 3D view ---------- */
const view = new View($('c'));
view.buildHouse({ ...HOUSE, rooms: allDefs() });
for (const def of allDefs()) { const S = roomSave(def); view.setCells(def.k, cellsOf(def, S)); view.setSetup(def.k, S.parts); }
let ICONS = {};
function cellsOf(def, S) { const c = def.cells.slice(); for (const k in S.cells) c[+k] = S.cells[k]; return c; }

/* ---------- screens ---------- */
let screen = 'home', G = null, PLAYER = null, TOUR = null;
function show(s) {
  screen = s; document.body.dataset.screen = s;
  BACKDROP.hold(s === 'game'); // the liquid holds still inside a room, where the 3D view needs the phone's attention
  $('home').classList.toggle('hide', s !== 'home');
  $('mapUI').classList.toggle('hide', s !== 'map');
  $('game').classList.toggle('hide', s !== 'game');
  $('tourUI').classList.toggle('hide', s !== 'tour' && s !== 'replay');
  $('tourCap').classList.toggle('hide', s !== 'tour');
  if (s === 'home') homeCam();
  if (s === 'map') drawMap();
}
function homeCam() {
  const d = view.fitDist(40, 90, { top: 120, bottom: 220 });
  view.lookAt(14, 40, d); view.cam.tpitch = .12; view.cam.tyaw = .25;
  const k = furthest();
  $('hPlay').innerHTML = I.play + (done(ROOMS[0]) || Object.keys(SAVE.rooms).length > 1 ? ROOMS[k].name : 'Play');
}
function fade(fn, ms = 350) { const f = $('fade'); f.style.opacity = 1; setTimeout(() => { fn(); requestAnimationFrame(() => { f.style.opacity = 0; }); }, ms); }

$('hPlay').addEventListener('click', () => { SND.ui(); openRoom(furthest()); });
$('hHouse').innerHTML = I.house + 'House'; $('hHouse').addEventListener('click', () => { SND.ui(); show('map'); });
$('hShop').innerHTML = I.hammer + 'Workshop'; $('hShop').addEventListener('click', () => { SND.ui(); if (SHED) openRoom(SHED.k); });
$('hTour').innerHTML = I.tour + 'Tour'; $('hTour').addEventListener('click', () => { SND.ui(); startTour(); });
$('hSet').innerHTML = I.gear; $('hSet').addEventListener('click', () => { SND.ui(); openSettings(); });
$('hRes').innerHTML = I.chart; $('hRes').addEventListener('click', () => { SND.ui(); openStats(); });
$('mBack').innerHTML = I.back; $('mBack').addEventListener('click', () => { SND.ui(); show('home'); });

/* house map: every room with its badges; tap one to go in */
function drawMap() {
  const d = view.fitDist(30, 76, { top: 70, bottom: 20 });
  view.lookAt(14, 36 + 2, d); view.cam.tpitch = .06; view.cam.tyaw = .08;
  setTimeout(placeLabels, 30);
}
function placeLabels() {
  if (screen !== 'map') return;
  $('lbls').innerHTML = ROOMS.map((def, k) => {
    const p = view.toScreen(def.ox + def.W / 2, def.oy + def.H / 2, .6);
    const b = roomSave(def).best || {};
    const open = isOpen(k);
    return `<div class="lbl ${open ? '' : 'lock'}" style="left:${p.x}px;top:${p.y}px">${open ? esc(def.name) + `<div class="bs">${['done', 'thrifty', 'grand', 'wild'].map(x => `<i class="${b[x] ? 'got' : ''}"></i>`).join('')}</div>` : I.lock}</div>`;
  }).join('');
}

/* ---------- a room: building ---------- */
function openRoom(k) {
  const def = allDefs()[k];
  if (!def.sandbox && !isOpen(k)) { toast(`Finish the ${ROOMS[k - 1].name.toLowerCase()} first`); return; }
  fade(() => {
    if (G && G.sim) stopRunQuiet();
    const S = roomSave(def);
    G = { k, def, S, tool: 'part', blockMat: M.STONE, blockShape: 0, partT: null, sel: null, undo: [], redo: [], mode: 'edit', avail: unlocked(def), secs: 0, lastIn: performance.now() };
    G.partT = PART_LIST.find(t => G.avail.has(t)) || null;
    if (!G.partT) G.tool = 'block';
    view.setActive(k);
    refresh();
    show('game'); drawTop(); drawTools(); drawTray();
    view.fitRoom(k, pads(), true);
    coach();
  });
}
const pads = () => ({ top: 70 + 10, bottom: ($('bottom').offsetHeight || 140) + 6 });
function refresh(marble = true) {
  const { def, S } = G;
  G.cells = cellsOf(def, S);
  G.edit = new EditWorld(def, G.cells, S.parts);
  view.setCells(def.k, G.cells);
  view.setSetup(def.k, S.parts, { marble });
  if (G.sel != null && !S.parts.find(p => p.id === G.sel)) G.sel = null;
  view.select(G.sel);
  placeSel();
}
function save() { saveAll(); }
function pushUndo() { G.undo.push(JSON.stringify({ c: G.S.cells, p: G.S.parts, n: G.S.nid })); if (G.undo.length > 80) G.undo.shift(); G.redo.length = 0; drawTop(); }
$('gUndo').innerHTML = I.undo;
$('gUndo').addEventListener('click', () => {
  if (G.mode !== 'edit') return;
  const u = G.undo.pop(); if (!u) { SND.nope(); return; }
  const o = JSON.parse(u); G.S.cells = o.c; G.S.parts = o.p; G.S.nid = o.n; save(); refresh(); SND.remove(); buzz(8); drawTop();
});
$('gHome').innerHTML = I.house;
$('gHome').addEventListener('click', () => { SND.ui(); if (G && G.sim) stopRunQuiet(); fade(() => { closeSel(); show('map'); }); });

function drawTop() {
  const { def } = G;
  $('tName').textContent = def.name;
  const b = G.S.best || {};
  if (def.sandbox) $('goal').innerHTML = '<span>Build anything</span>';
  else {
    const ic = ICONS['fx-' + def.chore] ? `<img src="${ICONS['fx-' + def.chore]}" alt="">` : '';
    const wildIc = def.wild && (ICONS['p-' + def.wild] || ICONS['b-' + def.wild]);
    $('goal').innerHTML = `${ic}<span>${esc(CHORE[def.chore] || '')}</span><span id="badges">${badge('done', b.done, I.check)}${badge('thrifty', b.thrifty, I.coin)}${badge('grand', b.grand, I.link)}${wildIc ? `<span class="bdg ${b.wild ? 'got' : ''}" style="${b.wild ? '' : 'opacity:.55'}"><img src="${wildIc}" style="width:18px;height:18px"></span>` : ''}</span>`;
  }
  $('gUndo').style.opacity = G.undo.length && G.mode === 'edit' ? 1 : .45;
}
const badge = (k, got, ic) => `<span class="bdg ${got ? 'got' : ''}">${ic}</span>`;

/* tools */
document.querySelectorAll('#tools .tb').forEach(b => {
  b.innerHTML = I[b.dataset.tool];
  b.addEventListener('click', () => {
    if (G.mode !== 'edit') return;
    SND.tick(); buzz(5);
    const t = b.dataset.tool;
    if (t === 'block' && !G.avail.has('stone') && !G.avail.has('wood')) return;
    G.tool = t; closeSel(); drawTools(); drawTray();
  });
});
function drawTools() {
  document.querySelectorAll('#tools .tb').forEach(b => {
    b.classList.toggle('on', b.dataset.tool === G.tool);
    const t = b.dataset.tool; b.style.display = (t === 'dig' && !G.avail.has('dig')) ? 'none' : '';
  });
  $('play').innerHTML = G.mode === 'edit' ? I.play : I.rewind; $('play').classList.toggle('run', G.mode !== 'edit');
}
function drawTray() {
  const tr = $('tray');
  if (G.mode !== 'edit' || G.tool === 'hand' || G.tool === 'dig') { tr.classList.add('hide'); return; }
  tr.classList.remove('hide');
  let h = '';
  if (G.tool === 'block') {
    for (const B of BLOCKS) { const k = MAT_KEY[B.m]; if (!G.avail.has(k)) continue; h += `<button class="ti ${G.blockMat === B.m ? 'on' : ''}" data-mat="${B.m}"><img src="${ICONS[B.key] || ''}" alt=""><span>${MAT_NAME[k]}</span></button>`; }
    h += '<div class="sep"></div>';
    for (let s = 0; s < 5; s++) h += `<button class="ti ${G.blockShape === s ? 'on' : ''}" data-shape="${s}">${shapeIcon(s)}</button>`;
  } else {
    for (const t of PART_LIST) {
      if (!G.avail.has(t)) continue;
      const ic = t === 'nail' ? I.nail : t === 'rope' ? I.rope : `<img src="${ICONS['p-' + t] || ''}" alt="">`;
      h += `<button class="ti ${G.partT === t ? 'on' : ''}" data-part="${t}">${ic}<span>${OPT.names ? PART_NAME[t] : ''}</span></button>`;
    }
  }
  tr.innerHTML = h;
  tr.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    SND.tick(); buzz(5);
    if (b.dataset.mat) G.blockMat = +b.dataset.mat;
    if (b.dataset.shape) G.blockShape = +b.dataset.shape;
    if (b.dataset.part) { G.partT = b.dataset.part; if (OPT.names) toast(PART_NAME[G.partT] + ' · ' + PART_ES[G.partT], 1100); }
    drawTray();
  }));
}

/* ---------- touch: one finger builds, two fingers move the camera ---------- */
const ptrs = new Map(); let pinch = null, act = null;
const cv = $('c');
cv.addEventListener('pointerdown', e => {
  SND.init();
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
  if (screen === 'map') return;
  if (screen !== 'game') return;
  closeSel(true);
  if (ptrs.size === 2) { cancelAct(); startPinch(); return; }
  if (ptrs.size > 2) return;
  G.lastIn = performance.now();
  down(e.clientX, e.clientY);
});
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  p.x = e.clientX; p.y = e.clientY;
  if (screen !== 'game') return;
  if (pinch && ptrs.size >= 2) { movePinch(); return; }
  if (act) move(e.clientX, e.clientY);
});
const ptrUp = e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  ptrs.delete(e.pointerId);
  if (screen === 'map') { if (Math.hypot(p.x - p.x0, p.y - p.y0) < 10) mapTap(p.x, p.y); return; }
  if (screen !== 'game') return;
  if (pinch) { if (ptrs.size < 2) pinch = null; return; }
  if (act) finish(e.clientX, e.clientY, e.type === 'pointercancel');
};
cv.addEventListener("pointerup", ptrUp); cv.addEventListener("pointercancel", ptrUp);
cv.addEventListener('wheel', e => { if (screen !== 'game') return; e.preventDefault(); const c = view.cam; c.td = clampD(c.td * (1 + Math.sign(e.deltaY) * .1)); }, { passive: false });
function mapTap(x, y) {
  const w = view.pick(x, y);
  ROOMS.forEach((def, k) => { if (w.x >= def.ox && w.x < def.ox + def.W && w.y >= def.oy && w.y < def.oy + def.H) { SND.ui(); if (isOpen(k)) openRoom(k); else toast('Finish ' + ROOMS[k - 1].name + ' first'); } });
}
function startPinch() {
  const [a, b] = [...ptrs.values()];
  pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cam: { ...view.cam }, ppc: view.pxPerCell() };
}
const clampD = d => { const def = G.def, f = view.fitDist(def.W + .6, def.H + .6, pads()); return Math.max(9, Math.min(f * 1.35, d)); };
function movePinch() {
  const [a, b] = [...ptrs.values()], c = view.cam;
  const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  c.td = c.d = clampD(pinch.cam.d * pinch.d / Math.max(20, d));
  const k = pinch.ppc * pinch.cam.d / c.d;
  c.tx = c.x = clampX(pinch.cam.x - (cx - pinch.cx) / k); c.ty = c.y = clampY(pinch.cam.y + (cy - pinch.cy) / k);
}
const clampX = x => Math.max(G.def.ox - 2, Math.min(G.def.ox + G.def.W + 2, x));
const clampY = y => Math.max(G.def.oy - 3, Math.min(G.def.oy + G.def.H + 2, y));

/* screen point -> room cell coordinates */
function local(px, py) { const w = view.pick(px, py); return { x: w.x - G.def.ox, y: w.y - G.def.oy }; }
const snap = (v, s) => Math.round(v / s) * s;
const CENTRED = new Set(['fan', 'magnet', 'tap', 'spring', 'pulley', 'candle']);
function newPart(t, x, y) {
  const d = { t, id: 0, x, y };
  if (t === 'plank') { d.n = 3; d.a = 0; }
  if (t === 'ball') d.v = 'wood';
  if (t === 'fan' || t === 'magnet') d.d = 0;
  if (t === 'tap') d.d = 1;
  if (t === 'spring') d.a = 0;
  if (t === 'pulley') { d.la = 2; d.lb = 2; }
  return d;
}
const loose = p => PARTS[p.t] && PARTS[p.t].dyn && !PARTS[p.t].float && !(p.t === 'plank' && p.nails && p.nails.length) && !p.hungOn;
/* put a part on the grid: centred parts in the middle of a cell, loose ones dropped to rest */
function place(p, lx, ly, skip) {
  const q = Object.assign({}, p);
  if (CENTRED.has(q.t)) { q.x = Math.floor(lx) + .5; q.y = Math.floor(ly) + .5; }
  else { const s = q.t === 'domino' ? .25 : .5; q.x = snap(lx, s); q.y = snap(ly, .5); if (q.t === 'plank' && (q.n || 3) % 2 === 1 && Math.abs(Math.sin((q.a || 0) * Math.PI / 180)) < .01) q.x = Math.floor(lx) + .5; }
  if (loose(q) && !hungOnPulley(q.id)) {
    const r = G.edit.drop(q, skip); if (!r) return { q, ok: false };
    return { q: r, ok: true, drop: q.y - r.y };
  }
  return { q, ok: G.edit.fits(q, skip) };
}
const hungOnPulley = id => id && G.S.parts.some(p => p.t === 'pulley' && (p.ha === id || p.hb === id));

function down(px, py) {
  if (G.mode !== 'edit') { act = { kind: 'pan', px, py, cam: { ...view.cam }, ppc: view.pxPerCell() }; return; }
  const L = local(px, py);
  act = { px, py, L, moved: false };
  switch (G.tool) {
    case 'hand': {
      const hook = hookAt(L.x, L.y);
      if (hook) { act.kind = 'hook'; act.hook = hook; return; }
      const id = G.edit.partAt(L.x, L.y);
      if (id != null) { const p = G.S.parts.find(q => q.id === id); act.kind = 'drag'; act.id = id; act.off = { x: p.x - L.x, y: p.y - L.y }; return; }
      const r = ropeAt(L.x, L.y); if (r) { act.kind = 'tapRope'; act.id = r.id; return; }
      act.kind = 'pan'; act.cam = { ...view.cam }; act.ppc = view.pxPerCell(); return;
    }
    case 'dig': act.kind = 'dig'; pushUndo(); act.any = false; paint(L); return;
    case 'block': act.kind = 'block'; pushUndo(); act.any = false; paint(L); return;
    case 'part': {
      if (G.partT === 'nail') { act.kind = 'nail'; return; }
      if (G.partT === 'rope') { const a = ropeEnd(L.x, L.y); if (!a) { act.kind = 'pan'; act.cam = { ...view.cam }; act.ppc = view.pxPerCell(); return; } act.kind = 'rope'; act.a = a; ropeGhost(L); return; }
      // touching an existing part with the part tool picks it up instead
      const id = G.edit.partAt(L.x, L.y, .05);
      if (id != null) { const p = G.S.parts.find(q => q.id === id); act.kind = 'drag'; act.id = id; act.off = { x: p.x - L.x, y: p.y - L.y }; return; }
      act.kind = 'new'; ghostNew(L); return;
    }
  }
}
function move(px, py) {
  const L = local(px, py), d = Math.hypot(px - act.px, py - act.py);
  if (d > 8) act.moved = true;
  switch (act.kind) {
    case 'pan': { const c = view.cam, k = act.ppc; c.tx = c.x = clampX(act.cam.x - (px - act.px) / k); c.ty = c.y = clampY(act.cam.y + (py - act.py) / k); return; }
    case 'dig': case 'block': paint(L); return;
    case 'new': ghostNew(L); return;
    case 'drag': if (act.moved) ghostMove(L); return;
    case 'rope': ropeGhost(L); return;
    case 'hook': if (act.moved) hookGhost(L); return;
  }
}
function finish(px, py, cancel) {
  const a = act; act = null; view.ghost(null);
  if (cancel) return;
  const L = local(px, py);
  switch (a.kind) {
    case 'dig': case 'block': if (!a.any) G.undo.pop(); drawTop(); return;
    case 'new': if (a.cand && a.ok) addPart(a.cand); else if (a.cand) { SND.nope(); buzz(20); } return;
    case 'drag':
      if (!a.moved) { selectPart(a.id); return; }
      if (a.cand && a.ok) { pushUndo(); const p = G.S.parts.find(q => q.id === a.id); Object.assign(p, { x: a.cand.x, y: a.cand.y }); save(); refresh(); SND.place(); buzz(10); }
      else { SND.nope(); refresh(); }
      return;
    case 'tapRope': selectRope(a.id); return;
    case 'nail': nailAt(L); return;
    case 'rope': ropeDone(a, L); return;
    case 'hook': if (!a.moved) { selectPart(a.hook.p.id); return; } hookDone(a, L); return;
  }
}
function cancelAct() { if (act) { act = null; view.ghost(null); } }

/* blocks: paint as the finger moves, cell by cell */
function paint(L) {
  const { def } = G, cx = Math.floor(L.x), cy = Math.floor(L.y);
  if (act.last && act.last[0] === cx && act.last[1] === cy) return;
  // fill in any cells skipped between this move and the last
  const cells = [];
  if (act.last) { const [x0, y0] = act.last, n = Math.max(Math.abs(cx - x0), Math.abs(cy - y0)); for (let i = 1; i <= n; i++) cells.push([Math.round(x0 + (cx - x0) * i / n), Math.round(y0 + (cy - y0) * i / n)]); }
  else cells.push([cx, cy]);
  act.last = [cx, cy];
  let changed = false;
  for (const [x, y] of cells) {
    if (x < 1 || y < 1 || x >= def.W - 1 || y >= def.H - 1) continue;
    const i = y * def.W + x, c = G.cells[i];
    if (act.kind === 'dig') {
      if (!c || !MAT[matOf(c)].dig) { if (c) { view.ghost({ t: 'cell', x, y, dig: 1 }, false); SND.nope(); } continue; }
      setCell(i, 0); changed = true; SND.dig(); buzz(6); view.fx.dust(def.ox + x + .5, def.oy + y + .5, 6, PAL_HEX[matOf(c)] || 0x9a8a7a);
    } else {
      const want = code(G.blockMat, G.blockShape);
      if (c) continue;
      if (!G.edit.cellFree(x, y)) { view.ghost({ t: 'cell', x, y, pts: SHAPES[G.blockShape] }, false); SND.nope(); continue; }
      setCell(i, want); changed = true; SND.block(MAT_KEY[G.blockMat]); buzz(6);
    }
  }
  if (changed) { act.any = true; save(); G.cells = cellsOf(def, G.S); G.edit = new EditWorld(def, G.cells, G.S.parts); view.setCells(def.k, G.cells); }
}
const PAL_HEX = { [M.STONE]: 0xb4ab9c, [M.WOOD]: 0xc58a52, [M.ICE]: 0xbfe7f2, [M.RUBBER]: 0xe0624f };
function setCell(i, c) { const orig = G.def.cells[i]; if (c === orig) delete G.S.cells[i]; else G.S.cells[i] = c; G.cells[i] = c; }

/* new parts: a ghost follows the finger and settles where the part would rest */
function ghostNew(L) {
  const t = G.partT;
  const { q, ok, drop } = place(newPart(t, L.x, L.y), L.x, L.y + (t === 'balloon' ? 0 : 0));
  if (!act.cand || act.cand.x !== q.x || act.cand.y !== q.y) { SND.tick(); buzz(4); }
  act.cand = q; act.ok = ok;
  view.ghost(Object.assign({}, q, { drop: ok && drop > .3 ? drop : null }), ok);
}
function ghostMove(L) {
  const p = G.S.parts.find(q => q.id === act.id);
  const { q, ok, drop } = place(p, L.x + act.off.x, L.y + act.off.y, p.id);
  if (!act.cand || act.cand.x !== q.x || act.cand.y !== q.y) { SND.tick(); buzz(4); }
  act.cand = q; act.ok = ok;
  view.ghost(Object.assign({}, q, { drop: ok && drop > .3 ? drop : null }), ok);
}
function addPart(q) {
  pushUndo();
  q.id = G.S.nid++;
  G.S.parts.push(q); save(); refresh(); SND.place(); buzz(12);
  view.fx.dust(G.def.ox + q.x, G.def.oy + q.y - .3, 5, 0xd9c8b0);
}

/* nails: tap a plank to nail it (one nail: it swings; two: it's fixed). Tap a nail to pull it out. */
function nailAt(L) {
  const id = G.edit.partAt(L.x, L.y, .15); const p = id != null && G.S.parts.find(q => q.id === id);
  if (!p || p.t !== 'plank') { SND.nope(); toast('Nails go in planks'); return; }
  const a = (p.a || 0) * Math.PI / 180, u = (L.x - p.x) * Math.cos(a) + (L.y - p.y) * Math.sin(a);
  const n = p.n || 3, s = Math.max(-n / 2 + .25, Math.min(n / 2 - .25, snap(u, .5)));
  pushUndo();
  p.nails = p.nails || [];
  const i = p.nails.findIndex(v => Math.abs(v - s) < .3);
  if (i >= 0) { p.nails.splice(i, 1); SND.remove(); if (!p.nails.length) { const r = G.edit.drop(p, p.id); if (r) p.y = r.y; } }
  else { p.nails.push(s); SND.block('iron'); }
  buzz(10); save(); refresh();
}

/* ropes: drag from a part (or a wall) to another */
function attachPoint(p, x, y) {
  const a = (p.a || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  let lx = (x - p.x) * c + (y - p.y) * s;
  if (p.t === 'plank') { const n = p.n || 3; lx = Math.max(-n / 2 + .1, Math.min(n / 2 - .1, snap(lx, .5))); return { lx, ly: 0 }; }
  const h = hookPoint(p); return { lx: h.x, ly: h.y };
}
function ropeEnd(x, y) {
  const id = G.edit.partAt(x, y, .15);
  if (id != null) { const p = G.S.parts.find(q => q.id === id); if (PARTS[p.t] && PARTS[p.t].dyn) { const ap = attachPoint(p, x, y); return { id, lx: ap.lx, ly: ap.ly }; } }
  // a wall or block: tie to the nearest solid face
  const sx = snap(x, .5), sy = snap(y, .5);
  for (const [dx, dy] of [[0, 0], [.25, 0], [-.25, 0], [0, .25], [0, -.25]]) if (G.edit.solid(sx + dx, sy + dy)) return { x: sx, y: sy };
  return null;
}
function endXY(e) { if (e.id != null) { const p = G.S.parts.find(q => q.id === e.id); const a = (p.a || 0) * Math.PI / 180; return { x: p.x + Math.cos(a) * (e.lx || 0) - Math.sin(a) * (e.ly || 0), y: p.y + Math.sin(a) * (e.lx || 0) + Math.cos(a) * (e.ly || 0) }; } return { x: e.x, y: e.y }; }
function ropeGhost(L) { const a = endXY(act.a), b = ropeEnd(L.x, L.y); const B = b ? endXY(b) : L; view.ghost({ t: 'rope', ax: a.x, ay: a.y, bx: B.x, by: B.y }, !!b && !(b.id != null && b.id === act.a.id)); }
function ropeDone(a, L) {
  const b = ropeEnd(L.x, L.y);
  if (!b || (b.id != null && b.id === a.a.id) || (b.id == null && a.a.id == null)) { SND.nope(); if (a.moved) toast('Tie a rope to a part'); return; }
  const A = endXY(a.a), B = endXY(b);
  if (Math.hypot(A.x - B.x, A.y - B.y) < .3) { SND.nope(); return; }
  pushUndo();
  G.S.parts.push({ t: 'rope', id: G.S.nid++, a: a.a, b, len: Math.round(Math.hypot(A.x - B.x, A.y - B.y) * 100) / 100 });
  save(); refresh(); SND.snap(); buzz(10);
}
function ropeAt(x, y) {
  for (const p of G.S.parts) {
    if (p.t !== 'rope') continue;
    const A = endXY(p.a), B = endXY(p.b);
    const dx = B.x - A.x, dy = B.y - A.y, l2 = dx * dx + dy * dy || 1; let u = ((x - A.x) * dx + (y - A.y) * dy) / l2; u = Math.max(0, Math.min(1, u));
    if (Math.hypot(A.x + dx * u - x, A.y + dy * u - y) < .35) return p;
  }
  return null;
}

/* pulley hooks: drag one up or down, or onto a part to hang it there */
function hookAt(x, y) {
  for (const p of G.S.parts) {
    if (p.t !== 'pulley') continue;
    for (const k of [0, 1]) {
      if ((k ? p.hb : p.ha) != null) continue;
      const hx = p.x + (k ? .32 : -.32), hy = p.y - (k ? p.lb : p.la);
      if (Math.hypot(hx - x, hy - y) < .45) return { p, k };
    }
  }
  return null;
}
function hookGhost(L) {
  const { p, k } = act.hook, len = Math.max(.5, Math.min(12, snap(p.y - L.y, .5)));
  const hx = p.x + (k ? .32 : -.32);
  const on = G.edit.partAt(hx, p.y - len, .2);
  const held = on != null && G.S.parts.find(q => q.id === on);
  act.len = len; act.hold = held && PARTS[held.t] && PARTS[held.t].dyn ? held.id : null;
  view.ghost({ t: 'rope', ax: hx, ay: p.y, bx: hx, by: p.y - len }, true);
}
function hookDone(a) {
  const { p, k } = a.hook; if (a.len == null) return;
  pushUndo();
  if (a.hold != null) { if (k) p.hb = a.hold; else p.ha = a.hold; SND.snap(); }
  else { if (k) p.lb = a.len; else p.la = a.len; SND.tick(); }
  buzz(10); save(); refresh();
}

/* ---------- the little menu over a selected part ---------- */
function selectPart(id) {
  if (G.sel === id) { closeSel(); return; }
  G.sel = id; G.selRope = null; view.select(id); SND.tick(); buzz(5); placeSel();
}
function selectRope(id) { G.sel = null; G.selRope = id; view.select(null); SND.tick(); placeSel(); }
function closeSel(keepSel) { if (!G) return; if (!keepSel) { G.sel = null; G.selRope = null; view.select(null); } $('sel').classList.add('hide'); if (keepSel) { G.sel = null; G.selRope = null; view.select(null); } }
function placeSel() {
  const el = $('sel');
  if (!G || G.mode !== 'edit' || (G.sel == null && G.selRope == null)) { el.classList.add('hide'); return; }
  let p = G.sel != null ? G.S.parts.find(q => q.id === G.sel) : null, at;
  const btn = (k, ic, cls = '') => `<button data-k="${k}" class="${cls}" aria-label="${k}">${ic}</button>`;
  let h = '';
  if (p) {
    if (p.t === 'plank' || p.t === 'domino') h += btn('rl', I.rotL) + btn('rr', I.rotR);
    if (p.t === 'plank') h += btn('len', I.len);
    if (p.t === 'spring') h += btn('rl', I.rotL) + btn('rr', I.rotR);
    if (p.t === 'fan' || p.t === 'magnet') h += btn('dir', I.rotR);
    if (p.t === 'tap') h += btn('flip', I.flip);
    if (p.t === 'ball' && G.avail.has('steel')) h += btn('swap', I.swap);
    if (p.t === 'pulley' && (p.ha != null || p.hb != null)) h += btn('unhook', I.unhook);
    h += btn('del', I.trash, 'del');
    at = view.toScreen(G.def.ox + p.x, G.def.oy + p.y + (p.t === 'plank' ? .5 : .7));
  } else {
    const r = G.S.parts.find(q => q.id === G.selRope); if (!r) { el.classList.add('hide'); return; }
    const A = endXY(r.a), B = endXY(r.b); h = btn('del', I.trash, 'del');
    at = view.toScreen(G.def.ox + (A.x + B.x) / 2, G.def.oy + (A.y + B.y) / 2 + .4);
  }
  el.innerHTML = h; el.classList.remove('hide');
  const w = el.offsetWidth;
  el.style.left = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, at.x)) + 'px';
  el.style.top = Math.max(120, at.y - 8) + 'px';
  el.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', ev => { ev.stopPropagation(); }));
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); selAction(b.dataset.k); }));
}
function selAction(k) {
  const id = G.sel ?? G.selRope, p = G.S.parts.find(q => q.id === id); if (!p) return;
  if (k === 'del') {
    pushUndo();
    G.S.parts = G.S.parts.filter(q => q.id !== id && !(q.t === 'rope' && ((q.a && q.a.id === id) || (q.b && q.b.id === id))));
    for (const q of G.S.parts) if (q.t === 'pulley') { if (q.ha === id) q.ha = null; if (q.hb === id) q.hb = null; }
    G.sel = G.selRope = null; save(); refresh(); SND.remove(); buzz(10); return;
  }
  const q = Object.assign({}, p);
  if (k === 'rl' || k === 'rr') q.a = ((q.a || 0) + (k === 'rl' ? 1 : -1) * (p.t === 'spring' ? 45 : 15) + 540) % 360 - 180;
  if (k === 'len') q.n = (q.n || 3) % 4 + 2 > 4 ? 2 : (q.n || 3) + 1 > 4 ? 2 : (q.n || 3) + 1;
  if (k === 'dir') q.d = ((q.d || 0) + 1) % 4;
  if (k === 'flip') q.d = q.d === -1 ? 1 : -1;
  if (k === 'swap') q.v = q.v === 'steel' ? 'wood' : 'steel';
  if (k === 'unhook') { q.ha = null; q.hb = null; }
  if (q.nails) q.nails = q.nails.filter(v => Math.abs(v) <= (q.n || 3) / 2 - .2);
  let r = { q, ok: true };
  if (loose(q) && !hungOnPulley(q.id)) { const d = G.edit.drop(q, p.id); r = { q: d || q, ok: !!d }; }
  else r.ok = G.edit.fits(q, p.id);
  if (!r.ok) { SND.nope(); buzz(20); toast('No room for that here'); return; }
  pushUndo(); Object.assign(p, r.q); save(); refresh(); SND.tick(); buzz(6);
}

/* ---------- running ---------- */
$('play').innerHTML = I.play;
$('play').addEventListener('click', () => {
  SND.init();
  if (!G) return;
  if (G.mode === 'edit') { closeSel(); startRun(); }
  else { rewind(); }
});
function metaOf(sim) {
  const fixIdx = new Map(G.def.fixtures.map((f, i) => [f, i]));
  for (const p of sim.parts) { if (p.fi == null && p.fx) p.fi = fixIdx.get(p.def); if (p.slot == null || p.slot < 0) p.slot = sim.slots.findIndex(s => s.p === p && s.b === p.body); }
  return { slots: sim.slots.map(s => ({ def: s.p.def, hook: s.p.t === 'pulley' ? 1 : null })), ropes: sim.ropes.length, pulleys: sim.parts.filter(p => p.t === 'pulley').length, parts: sim.parts };
}
function startRun() {
  const sim = new Sim(G.def, G.S);
  G.sim = sim; G.mode = 'run'; G.acc = 0; G.evi = 0; G.speed = 1; G.slowT = 0; G.rec = { k: G.def.k, frames: [], ev: sim.ev, cells: G.cells.slice() };
  G.meta = metaOf(sim);
  view.bindRun(G.def.k, G.meta); view.select(null); view.ghost(null);
  G.S.runs = (G.S.runs || 0) + 1; save();
  $('tray').classList.add('hide'); $('tools').style.visibility = 'hidden';
  $('chainC').classList.remove('hide'); $('chainC').innerHTML = I.link + '0';
  drawTools(); drawTop(); SND.ui(); buzz(8);
  G.focus = null;
}
function rewind() {
  if (!G.sim) return;
  stopRunQuiet();
  SND.whoosh(); buzz(10);
  view.fitRoom(G.def.k, pads());
}
function stopRunQuiet() {
  if (!G || !G.sim) return;
  G.sim = null; G.mode = 'edit'; $('resM').classList.add('hide');
  view.stopRun(); refresh(); SND.roll(0, 0);
  $('tools').style.visibility = ''; $('chainC').classList.add('hide'); $('play').classList.remove('pulse');
  drawTools(); drawTray(); drawTop();
}
function runTick(dt) {
  const sim = G.sim; if (!sim) return;
  // slow motion for the big moments
  if (G.slowT > 0) { G.slowT -= dt; G.speed += (.28 - G.speed) * Math.min(1, dt * 8); } else G.speed += (1 - G.speed) * Math.min(1, dt * 3);
  G.acc += dt * G.speed;
  let n = 0;
  while (G.acc >= DT && n < 12 && !sim.done) { sim.step(); G.acc -= DT; n++; if (sim.steps % 2 === 0) G.rec.frames.push(sim.snapshot()); }
  if (sim.parts.length !== G.meta.parts.length || sim.slots.length !== G.meta.slots.length || sim.ropes.length !== G.meta.ropes) G.meta = metaOf(sim);
  const snap = G.rec.frames[G.rec.frames.length - 1] || sim.snapshot();
  view.frame(snap, G.meta);
  while (G.evi < sim.ev.length) onEvent(sim.ev[G.evi++], true);
  // rolling sound from the marble and balls
  let roll = 0, sp = 0;
  for (const p of sim.parts) if ((p.t === 'marble' || p.t === 'ball') && p.alive && p.live) {
    const b = p.body; let touch = false; for (let ce = b.getContactList(); ce; ce = ce.next) if (ce.contact.isTouching()) { touch = true; break; }
    if (touch) { const v = b.getLinearVelocity().length(); roll = Math.max(roll, Math.min(1, v / 6)); sp = Math.max(sp, Math.min(1, v / 10)); }
  }
  SND.roll(roll, sp);
  // the camera leans gently towards the action
  const def = G.def; let fx = null;
  const recent = sim.ev.filter(e => e.k === 'join' && sim.t - e.t < .8);
  if (recent.length) fx = recent[recent.length - 1];
  else if (sim.marble && sim.marble.alive) { const q = sim.marble.body.getPosition(); fx = { x: q.x, y: q.y }; }
  if (fx && !G.userCam) {
    const base = view.fitDist(def.W + .6, def.H + .6, pads());
    const cx = def.ox + def.W / 2, cy = def.oy + def.H / 2 + (pads().bottom - pads().top) / view.h * def.H * .5;
    G.focus = G.focus || { x: cx, y: cy };
    G.focus.x += ((def.ox + fx.x) - G.focus.x) * Math.min(1, dt * 1.5); G.focus.y += ((def.oy + fx.y) - G.focus.y) * Math.min(1, dt * 1.5);
    view.lookAt(cx + (G.focus.x - cx) * .22, cy + (G.focus.y - cy) * .22, base * (G.slowT > 0 ? .82 : .93));
  }
  if (sim.done && G.mode === 'run') { G.mode = 'done'; SND.roll(0, 0); if (sim.success) setTimeout(() => G && G.sim === sim && finishRoom(sim), 250); else { $('play').classList.add('pulse'); view.fitRoom(def.k, pads()); } }
}
function onEvent(e, live) {
  view.event(e);
  switch (e.k) {
    case 'hit': SND.hit(e); if (e.v > 1.2 && live) buzz(Math.min(25, 4 + e.v * 6)); break;
    case 'join': SND.chain(e.n); if (live) { $('chainC').innerHTML = I.link + e.n; $('chainC').classList.remove('bump'); void $('chainC').offsetWidth; $('chainC').classList.add('bump'); buzz(6); } break;
    case 'ring': SND.ring(e.part); if (live) buzz(20); break;
    case 'chore': (G && G.def.chore === 'cat') ? SND.meow() : (G && (G.def.chore === 'tub' || G.def.chore === 'pot')) ? SND.fill() : null; if (live) { G.slowT = .9; buzz([20, 40, 30]); } break;
    case 'gate': SND.gate(); break;
    case 'out': SND.out(); if (live) { G.slowT = 1.1; buzz(30); } break;
    case 'in': SND.in(); break;
    case 'burn': case 'ignite': SND.burn(); break;
    case 'crumble': case 'ash': SND.crumble(); break;
    case 'douse': SND.douse(); break;
    case 'lit': SND.lit(); break;
    case 'pop': SND.pop(); if (live) buzz(25); break;
    case 'snap': SND.snap(); break;
    case 'splash': SND.splash(); break;
    case 'boing': SND.boing(); if (live) buzz(15); break;
    case 'fanon': SND.fan(); break;
    case 'magon': SND.magnet(); break;
    case 'tapon': SND.tap(); break;
  }
}

/* ---------- a room done: badges ---------- */
function partsUsed(def, S) {
  let n = S.parts.length;
  for (const k in S.cells) { const c = S.cells[k]; if (c && c !== def.cells[+k]) n++; }
  return n;
}
function finishRoom(sim) {
  const { def, S } = G;
  if (def.sandbox) { showResult(sim, null); return; }
  const used = partsUsed(def, S), chain = sim.chain;
  const wild = sim.wild(def.wild);
  const now = { done: true, thrifty: used <= def.par, grand: chain >= def.grand, wild };
  const was = Object.assign({}, S.best || {});
  S.best = { done: true, thrifty: was.thrifty || now.thrifty, grand: was.grand || now.grand, wild: was.wild || now.wild };
  S.bestChain = Math.max(S.bestChain || 0, chain); S.bestParts = Math.min(S.bestParts || 999, used);
  S.lastWin = JSON.stringify({ c: S.cells, p: S.parts });
  save();
  addResult({ room: def.id, parts: used, par: def.par, chain, goal: def.grand, thrifty: now.thrifty ? 1 : 0, grand: now.grand ? 1 : 0, wild: now.wild ? 1 : 0, runs: S.runs, secs: Math.round(S.secs || 0) });
  RECS.set(def.k, G.rec);
  showResult(sim, { now, was, used, chain });
  drawTop();
}
const RECS = new Map();  // this session's recordings of each room's last winning run
function showResult(sim, r) {
  const { def } = G;
  SND.win(); buzz([30, 60, 30]);
  const c = $('resCard');
  if (!r) {
    c.innerHTML = `<h2>Chain of ${sim.chain}</h2><div class="row"><button class="btn" id="rReplay">${I.film}Replay</button><button class="btn pri" id="rKeep">${I.hammer}Keep building</button></div>`;
  } else {
    const W = (k, ic, label, sub, img) => `<div class="win ${r.now[k] ? 'got' : ''} ${r.now[k] && !r.was[k] ? 'new' : ''}" style="${r.now[k] ? '' : 'opacity:.6'}"><div class="ic">${img ? `<img src="${img}">` : ic}</div><b>${label}</b><span>${sub}</span></div>`;
    const wildIc = ICONS['p-' + def.wild] || ICONS['b-' + def.wild];
    const last = def.k === ROOMS.length - 1;
    c.innerHTML = `<h2>${esc(def.name)}</h2>
      <div class="wins">${W('thrifty', I.coin, r.used + ' / ' + def.par, 'parts')}${W('grand', I.link, r.chain + ' / ' + def.grand, 'chain')}${W('wild', I.wild, 'Wild card', '', wildIc)}</div>
      <div class="row"><button class="btn" id="rReplay">${I.film}Replay</button>${last ? `<button class="btn pri" id="rTour">${I.tour}House tour</button>` : `<button class="btn pri" id="rNext">${I.next}${esc(ROOMS[def.k + 1].name)}</button>`}</div>
      <div class="row" style="margin-top:6px"><button class="btn" id="rKeep">${I.hammer}Keep building</button></div>`;
    ['thrifty', 'grand', 'wild'].forEach((k, i) => { if (r.now[k]) setTimeout(() => SND.badge(i), 350 + i * 180); });
  }
  $('resM').classList.remove('hide');
  const on = (id, f) => { const b = $(id); if (b) b.addEventListener('click', () => { SND.ui(); f(); }); };
  on('rKeep', () => { $('resM').classList.add('hide'); rewind(); });
  on('rReplay', () => { $('resM').classList.add('hide'); replay(G.rec); });
  on('rNext', () => { $('resM').classList.add('hide'); stopRunQuiet(); openRoom(def.k + 1); });
  on('rTour', () => { $('resM').classList.add('hide'); stopRunQuiet(); startTour(); });
}
$('resM').addEventListener('click', e => { if (e.target === $('resM')) { $('resM').classList.add('hide'); } });

/* ---------- replays and the house tour ---------- */
function replay(rec) {
  if (G && G.sim) { G.sim = null; G.mode = 'edit'; }
  view.stopRun();
  PLAYER = new Player(rec, { onEnd: () => { endReplay(); } });
  show('replay'); $('tStop').innerHTML = I.close; $('game').classList.add('hide');
}
function endReplay() {
  PLAYER = null; view.stopRun(); show('game'); $('tools').style.visibility = ''; $('chainC').classList.add('hide');
  G.mode = 'edit'; refresh(); drawTools(); drawTray(); drawTop(); view.fitRoom(G.def.k, pads());
}
$('tStop').addEventListener('click', () => { SND.ui(); if (TOUR) endTour(); else if (PLAYER) PLAYER.onEnd(); });

/* plays a recorded run with a cinematic camera */
class Player {
  constructor(rec, opt = {}) {
    this.rec = rec; this.opt = opt; this.t = 0; this.evi = 0; this.def = allDefs()[rec.k];
    view.setCells(rec.k, rec.cells.slice());
    this.meta = { slots: [], ropes: 0, pulleys: 0, parts: [] };
    const last = rec.meta || (G && G.meta) || this.meta;
    this.meta = last;
    view.bindRun(rec.k, this.meta);
    this.dir = new Director(rec, this.def, view);
    this.end = rec.frames.length / 60;
  }
  tick(dt) {
    const rate = this.dir.rate(this.t);
    this.t += dt * rate;
    const i = Math.min(this.rec.frames.length - 1, Math.floor(this.t * 60));
    if (i >= 0) view.frame(this.rec.frames[i], this.meta);
    while (this.evi < this.rec.ev.length && this.rec.ev[this.evi].t <= this.t) onEvent(this.rec.ev[this.evi++], false);
    const c = this.dir.cam(this.t);
    view.lookAt(c.x, c.y, c.d); view.cam.tyaw = c.yaw; view.cam.tpitch = c.pitch;
    if (this.t >= this.end + (this.opt.hold ?? .8) && !this.ended) { this.ended = true; this.opt.onEnd && this.opt.onEnd(); }
  }
}

/* The tour: every finished room in turn, carried from one to the next by the marble in its glass pipe. */
function startTour() {
  const list = [];
  for (const def of ROOMS) { if (!done(def)) break; list.push(def.k); }
  if (!list.length) { toast('Finish the Attic first'); return; }
  if (G && G.sim) stopRunQuiet();
  TOUR = { list, i: -1, phase: 'intro', t: 0, total: 0, chain: 0 };
  view.stopRun();
  for (const def of ROOMS) { const S = roomSave(def); view.setCells(def.k, cellsOf(def, S)); view.setSetup(def.k, S.parts); }
  show('tour'); $('tStop').innerHTML = I.close;
  caption('The Long Way Round', '');
  // start high above the roof, then swoop down to the chimney
  view.lookAt(14, 95, 70, true); view.cam.pitch = view.cam.tpitch = .35; view.cam.yaw = view.cam.tyaw = .5;
  prepRec(list[0]);
}
function caption(a, b) { $('tourCap').innerHTML = esc(a) + (b ? `<small>${esc(b)}</small>` : ''); $('tourCap').style.opacity = 1; clearTimeout(caption.t); caption.t = setTimeout(() => { $('tourCap').style.opacity = 0; }, 2600); }
/* a room's recording: from this session, or simulated now a little at a time */
function prepRec(k) {
  if (RECS.has(k) || PREP.has(k)) return;
  const def = ROOMS[k], S = roomSave(def);
  const setup = S.lastWin ? (() => { const o = JSON.parse(S.lastWin); return { cells: o.c, parts: o.p }; })() : S;
  const sim = new Sim(def, setup);
  PREP.set(k, { sim, rec: { k, frames: [], ev: sim.ev, cells: cellsOf(def, { cells: setup.cells }) } });
}
const PREP = new Map();
function pumpPrep(budget) {
  const t0 = performance.now();
  for (const [k, P] of PREP) {
    while (!P.sim.done && performance.now() - t0 < budget) { for (let i = 0; i < 20 && !P.sim.done; i++) { P.sim.step(); if (P.sim.steps % 2 === 0) P.rec.frames.push(P.sim.snapshot()); } }
    if (P.sim.done) {
      const gm = G; G = { def: ROOMS[k] }; P.rec.meta = metaOfFor(P.sim, ROOMS[k]); G = gm;
      RECS.set(k, P.rec); PREP.delete(k);
    }
    break;
  }
}
function metaOfFor(sim, def) {
  const fixIdx = new Map(def.fixtures.map((f, i) => [f, i]));
  for (const p of sim.parts) { if (p.fx) p.fi = fixIdx.get(p.def); p.slot = sim.slots.findIndex(s => s.p === p && s.b === p.body); }
  return { slots: sim.slots.map(s => ({ def: s.p.def, hook: s.p.t === 'pulley' ? 1 : null })), ropes: sim.ropes.length, pulleys: sim.parts.filter(p => p.t === 'pulley').length, parts: sim.parts };
}
function tourTick(dt) {
  const T = TOUR; T.t += dt; T.total += dt;
  pumpPrep(6);
  if (T.phase === 'intro') {
    const k = T.list[0], def = ROOMS[k];
    if (T.t > 1.2) { view.lookAt(def.ox + def.in.x, def.oy + def.H + 4, 16); view.cam.tpitch = .25; view.cam.tyaw = .2; }
    if (T.t > 3.2 && RECS.has(k)) startTourRoom(0);
    return;
  }
  if (T.phase === 'room') {
    if (PLAYER) PLAYER.tick(dt);
    const nk = T.list[T.i + 1]; if (nk != null) prepRec(nk);
    return;
  }
  if (T.phase === 'pipe') {
    const u = Math.min(1, T.t / T.pipeDur), P = T.path, e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const q = pathAt(P, e);
    T.ball.position.set(q.x, q.y, 0);
    view.lookAt(q.x, q.y, 9); view.cam.tpitch = .1; view.cam.tyaw = .15;
    if (u >= 1) { view.scene.remove(T.ball); if (T.i + 1 < T.list.length && RECS.has(T.list[T.i + 1])) startTourRoom(T.i + 1); else if (T.i + 1 >= T.list.length) tourFinale(); }
    return;
  }
  if (T.phase === 'garden') {
    const u = Math.min(1, T.t / 1.6), P = T.path;
    const q = { x: P[0].x + (P[1].x - P[0].x) * u, y: P[0].y + (P[1].y - P[0].y) * u + Math.sin(u * Math.PI) * 3 };
    T.ball.position.set(q.x, q.y, 0); view.lookAt(q.x + 3, q.y + 2, 22); view.cam.tpitch = .16;
    if (u >= 1 && !T.splashed) { T.splashed = true; view.scene.remove(T.ball); view.fx.burst(q.x, q.y + .3, 0x8fd0f5, 30, 4, 1); view.fx.ring(q.x, q.y + .2, 0xffffff, 3); SND.splash(); buzz([30, 50, 30]); T.phase = 'outro'; T.t = 0; }
    return;
  }
  if (T.phase === 'outro') {
    if (T.t > .8) { const d = view.fitDist(40, 84, { top: 90, bottom: 60 }); view.lookAt(14, 33, d); view.cam.tpitch = .1; view.cam.tyaw = .3 + Math.sin(T.t * .2) * .1; }
    if (T.t > 1.2 && !T.capped) { T.capped = true; SND.win(); caption('The Long Way Round', `${T.list.length} ${T.list.length === 1 ? 'room' : 'rooms'} · a chain of ${T.chain} · ${dur(T.total)}`); clearTimeout(caption.t); }
  }
}
function startTourRoom(i) {
  const T = TOUR; T.i = i; T.phase = 'room'; T.t = 0;
  const k = T.list[i], def = ROOMS[k], rec = RECS.get(k);
  caption(def.name, CHORE[def.chore] || '');
  PLAYER = new Player(rec, { hold: .1, onEnd: () => afterTourRoom() });
  // the room played keeps its final state on screen as the tour moves on
  PLAYER.keep = true;
}
function afterTourRoom() {
  const T = TOUR, k = T.list[T.i], def = ROOMS[k], rec = RECS.get(k);
  T.chain += rec.ev.filter(e => e.k === 'join' && e.part !== 'marble').length;
  view.L = null; PLAYER = null;
  const out = rec.ev.find(e => e.k === 'out') || { x: def.out.x, y: def.out.y };
  const from = { x: def.ox + out.x, y: def.oy + out.y };
  if (T.i + 1 < T.list.length) {
    const nd = ROOMS[T.list[T.i + 1]], to = { x: nd.ox + nd.in.x, y: nd.oy + nd.in.y };
    T.path = pipePath(from, to); T.phase = 'pipe'; T.t = 0; T.pipeDur = .9 + pathLen(T.path) * .04;
    T.ball = view.marbleMesh(); view.scene.add(T.ball);
  } else if (k === ROOMS.length - 1 && def.out.side === 'left') {
    T.path = [from, { x: HOUSE.pond.x, y: -.2 }]; T.phase = 'garden'; T.t = 0; T.ball = view.marbleMesh(); view.scene.add(T.ball);
  } else tourFinale();
}
function tourFinale() { const T = TOUR; T.phase = 'outro'; T.t = 0; }
function endTour() {
  TOUR = null; PLAYER = null; PREP.clear();
  view.stopRun();
  for (const def of allDefs()) { const S = roomSave(def); view.setCells(def.k, cellsOf(def, S)); view.setSetup(def.k, S.parts); }
  if (G) { show('game'); G.mode = 'edit'; refresh(); drawTools(); drawTray(); view.fitRoom(G.def.k, pads()); }
  else show('home');
}
// the glass pipe between two rooms: out of the wall or floor, along, and in
function pipePath(a, b) {
  const pts = [a];
  if (Math.abs(a.y - b.y) > .1 && Math.abs(a.x - b.x) > .1) { if (Math.abs(b.x - a.x) < 3) pts.push({ x: (a.x + b.x) / 2, y: a.y }, { x: (a.x + b.x) / 2, y: b.y }); else pts.push({ x: a.x, y: (a.y + b.y) / 2 }, { x: b.x, y: (a.y + b.y) / 2 }); }
  pts.push(b); return pts;
}
const pathLen = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); return L; };
function pathAt(P, u) { let L = pathLen(P) * u; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (L <= l || i === P.length - 1) { const k = l ? Math.min(1, L / l) : 1; return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * k, y: P[i - 1].y + (P[i].y - P[i - 1].y) * k }; } L -= l; } return P[P.length - 1]; }

/* ---------- coach: one short tip the first time in a room ---------- */
function coach() {
  const el = $('coach'), tip = G.def.tip;
  if (!tip || SAVE.seen[G.def.id]) { el.classList.add('hide'); return; }
  el.style.bottom = (pads().bottom + 8) + 'px';
  el.innerHTML = `<div>${esc(tip)}</div>`; el.classList.remove('hide');
  el.onclick = () => { el.classList.add('hide'); };
  SAVE.seen[G.def.id] = 1; save();
  setTimeout(() => el.classList.add('hide'), 9000);
}

/* ---------- toast ---------- */
function toast(t, ms = 1800) { const el = $('toast'); el.textContent = t; el.classList.remove('hide'); el.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.classList.add('hide'), 300); }, ms); }

/* ---------- settings ---------- */
// background: the same set as Solitaire's tables, shown in place of the sky
function applyBg() {
  const edge = BACKDROP.set(OPT.bg, OPT.bgmove, false);
  view.setBackdrop(edge);
  const c = edge || '#f3d9bf', m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c; BACKDROP.bars(c);
}
applyBg();
function drawBg() {
  BACKDROP.picker($('bgSet'), { value: OPT.bg, move: OPT.bgmove, night: false, orig: { name: 'Sky', bg: 'linear-gradient(#9fc6e6,#f3d9bf 55%,#f6c79c)' }, accent: 'var(--accent)',
    onChange: (v, mv) => { OPT.bg = v; OPT.bgmove = mv; saveOPT(); applyBg(); drawBg(); SND.init(); SND.tick(); } });
}
function openSettings() {
  const c = $('setCard');
  const sw = (k, label) => `<div class="set"><span>${label}</span><button class="sw ${OPT[k] ? 'on' : ''}" data-k="${k}" aria-label="${label}"></button></div>`;
  c.innerHTML = `<h2>Settings</h2>${sw('sfx', 'Sounds')}${sw('music', 'Music')}<div class="set"><span>Volume</span><input type="range" min="0" max="1" step=".05" value="${OPT.vol}" id="vol"></div>${sw('vib', 'Vibration')}${sw('names', 'Part names')}<div class="set" style="border-bottom:0"><span>Background</span></div><div id="bgSet" style="padding:0 4px 8px"></div><div class="row"><button class="btn pri" id="setOk">${I.check}Done</button></div>`;
  c.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => { OPT[b.dataset.k] = !OPT[b.dataset.k]; b.classList.toggle('on', OPT[b.dataset.k]); saveOPT(); SND.init(); SND.apply(); SND.tick(); }));
  $('vol').addEventListener('input', e => { OPT.vol = +e.target.value; saveOPT(); SND.init(); SND.apply(); });
  drawBg();
  $('setOk').addEventListener('click', () => { SND.ui(); $('setM').classList.add('hide'); });
  $('setM').classList.remove('hide');
}
$('setM').addEventListener('click', e => { if (e.target === $('setM')) $('setM').classList.add('hide'); });

/* ---------- results ---------- */
function addResult(o) {
  const r = Object.assign({ id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), at: Date.now() }, o);
  RES.set(r.id, r); saveRes(); queueUp(r);
}
const p2 = n => String(n).padStart(2, '0');
const CSV_HEAD = 'date,room,parts,par,chain,goal,thrifty,grand,wild,runs,seconds';
function csv() {
  const rows = [CSV_HEAD];
  for (const r of [...RES.values()].sort((a, b) => a.at - b.at)) { const d = new Date(r.at); rows.push([`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`, r.room, r.parts, r.par, r.chain, r.goal, r.thrifty, r.grand, r.wild, r.runs, r.secs].join(',')); }
  return rows.join('\n');
}
function importCSV(text) {
  let n = 0;
  const have = new Set([...RES.values()].map(r => r.room + '|' + Math.floor(r.at / 60000) + '|' + r.parts + '|' + r.chain));
  for (const line of String(text).split(/\r?\n/)) {
    const f = line.split(',').map(x => x.trim()); if (f.length < 11) continue;
    const m = f[0].match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/); if (!m) continue;
    const at = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
    const r = { id: 'imp-' + at.toString(36) + '-' + f[1] + '-' + f[2] + '-' + f[4], at, room: f[1], parts: +f[2], par: +f[3], chain: +f[4], goal: +f[5], thrifty: +f[6], grand: +f[7], wild: +f[8], runs: +f[9], secs: +f[10] };
    const key = r.room + '|' + Math.floor(r.at / 60000) + '|' + r.parts + '|' + r.chain;
    if (!ROOMS.find(d => d.id === r.room) || RES.has(r.id) || have.has(key)) continue;
    have.add(key); RES.set(r.id, r); queueUp(r); n++;
  }
  saveRes(); return n;
}
function openStats() {
  const c = $('statCard'), all = [...RES.values()].sort((a, b) => b.at - a.at);
  const name = id => (ROOMS.find(d => d.id === id) || {}).name || id;
  const per = ROOMS.map(def => { const b = roomSave(def).best || {}; const S = roomSave(def); return `<div class="li"><span>${esc(def.name)}<br><small>${b.done ? `best chain ${S.bestChain || 0} · fewest parts ${S.bestParts || 0}` : isOpen(def.k) ? 'not finished yet' : 'locked'}</small></span><span class="r">${['thrifty', 'grand', 'wild'].map(k => `<span class="bdg ${b[k] ? 'got' : ''}" style="display:inline-grid;margin-left:2px">${k === 'thrifty' ? I.coin : k === 'grand' ? I.link : I.wild}</span>`).join('')}</span></div>`; }).join('');
  c.innerHTML = `<h2>Results</h2>${per}<p id="sync" style="font-size:.8rem">${SYNC_TXT}</p>
    <div style="margin-top:8px">${all.slice(0, 30).map(r => { const d = new Date(r.at); return `<div class="li"><span>${esc(name(r.room))}<br><small>${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</small></span><span class="r">${r.parts} parts · chain ${r.chain}<br><small>${r.runs} runs · ${dur(r.secs)}</small></span></div>`; }).join('') || '<p>Finished rooms show here.</p>'}</div>
    <div class="row"><button class="btn" id="csvBtn">Copy CSV</button><button class="btn" id="impBtn">Import</button><button class="btn pri" id="stOk">${I.check}Done</button></div><div id="csvBox"></div>`;
  $('csvBtn').addEventListener('click', async () => { const t = csv(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { } $('csvBox').innerHTML = `<p>${ok ? 'Copied. ' : ''}You can also select the text below.</p><textarea readonly></textarea>`; $('csvBox').querySelector('textarea').value = t; });
  $('impBtn').addEventListener('click', () => { $('csvBox').innerHTML = `<p>Paste results copied from The Long Way Round on another device.</p><textarea id="impText" placeholder="${CSV_HEAD}"></textarea><div class="row"><button class="btn pri" id="impGo">Add these results</button></div>`; $('impGo').addEventListener('click', () => { const n = importCSV($('impText').value); $('csvBox').innerHTML = `<p>${n ? 'Added ' + n + (n === 1 ? ' result.' : ' results.') : 'No new results found.'}</p>`; }); });
  $('stOk').addEventListener('click', () => { SND.ui(); $('statM').classList.add('hide'); });
  $('statM').classList.remove('hide');
}
$('statM').addEventListener('click', e => { if (e.target === $('statM')) $('statM').classList.add('hide'); });

/* ---------- sync results to the Claude account when this runs as a Claude artifact ---------- */
let col = null, upBusy = false, SYNC_TXT = 'Results are saved on this device.';
const up = [];
function queueUp(r) { if (col && !up.includes(r)) { up.push(r); pump(); } }
async function pump() { if (upBusy) return; upBusy = true; while (up.length) { const r = up.shift(); if (!RES.has(r.id)) continue; const { synced, ...body } = r; void synced; try { await col.doc(r.id).set(body); const c = RES.get(r.id); if (c) { c.synced = true; saveRes(); } } catch (e) { SYNC_TXT = 'Syncing stopped. Results are still saved on this device.'; up.length = 0; break; } } upBusy = false; }
(async () => {
  try {
    if (!window.claude || !window.claude.use) return;
    const db = await window.claude.use('db'), user = await window.claude.use('user'); if (!db || !user) return;
    const uid = await user.id(); if (!uid) return; col = db.collection('data/users/' + uid);
    SYNC_TXT = 'Loading your saved results…';
    col.onSnapshot(snap => {
      for (const d of snap.docs) { const c = Object.assign({}, d.data(), { id: d.id, synced: true }); if (c.room && c.at) RES.set(c.id, c); }
      if (!snap.metadata.fromCache) { SYNC_TXT = 'Results sync to your Claude account, so they follow you across devices.'; for (const r of RES.values()) if (!r.synced) queueUp(r); }
      saveRes();
    }, () => { SYNC_TXT = 'Syncing stopped. Results are still saved on this device.'; });
  } catch (e) { SYNC_TXT = 'Results are saved on this device.'; }
})();

/* ---------- one loop draws whatever is on screen ---------- */
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  if (screen === 'game' && G) {
    if (G.sim) runTick(dt);
    if (!document.hidden && performance.now() - G.lastIn < 90000 && G.mode === 'edit') G.S.secs = (G.S.secs || 0) + dt;
    if (G.sel != null && !$('sel').classList.contains('hide')) placeSelLight();
  } else if ((screen === 'replay') && PLAYER) PLAYER.tick(dt);
  else if (screen === 'tour' && TOUR) tourTick(dt);
  else if (screen === 'home') { view.cam.tyaw = .25 + Math.sin(now / 9000) * .12; }
  view.updateCamera(dt);
  view.render(dt);
  if (screen === 'map' && (placeLabels.n = (placeLabels.n || 0) + 1) % 10 === 0) placeLabels();
}
function placeSelLight() { const p = G.S.parts.find(q => q.id === G.sel); if (!p) return; const el = $('sel'), at = view.toScreen(G.def.ox + p.x, G.def.oy + p.y + (p.t === 'plank' ? .5 : .7)), w = el.offsetWidth; el.style.left = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, at.x)) + 'px'; el.style.top = Math.max(120, at.y - 8) + 'px'; }

/* ---------- start ---------- */
function start() {
  const list = [...BLOCKS];
  for (const t of PART_LIST) if (t !== 'nail' && t !== 'rope') list.push({ key: 'p-' + t, def: newPart(t, 0, 0) });
  list.push({ key: 'p-steel', def: { t: 'ball', v: 'steel' } });
  for (const t of ['bell', 'chimes', 'tub', 'clock', 'lamp', 'triangle', 'cat', 'stove']) list.push({ key: 'fx-' + t, fixture: true, def: { t, x: 0, y: 0, hang: .5 } });
  ICONS = makeIcons(list);
  ICONS['b-rubber'] = ICONS['b-rubber'] || ''; ICONS['p-domino'] = ICONS['p-domino'] || '';
  show('home');
  view.updateCamera(0, true);
  requestAnimationFrame(() => { $('fade').style.opacity = 0; });
  requestAnimationFrame(loop);
  deepLink();
}
addEventListener('resize', () => { view.size(); if (screen === 'game' && G && !G.sim) view.fitRoom(G.def.k, pads()); if (screen === 'map') drawMap(); placeSel(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); SND.roll(0, 0); } });
function deepLink() { const h = location.hash.slice(1); if (!h) return; if (h === 'workshop' && SHED) openRoom(SHED.k); else if (h === 'house') show('map'); else if (h === 'play') openRoom(furthest()); else if (h === 'tour') startTour(); }
addEventListener('hashchange', deepLink);
/* Android back button: close whatever is open, then step back towards the home screen. Returns false at home. */
window.__back = () => {
  for (const id of ['resM', 'setM', 'statM']) if (!$(id).classList.contains('hide')) { $(id).classList.add('hide'); return true; }
  if (TOUR) { endTour(); return true; }
  if (PLAYER) { PLAYER.onEnd(); return true; }
  if (screen === 'game') { if (G.sim) { rewind(); return true; } if (G.sel != null) { closeSel(); return true; } show('map'); return true; }
  if (screen === 'map') { show('home'); return true; }
  return false;
};
window.__pause = () => save();
window.__lwr = { get G() { return G; }, get T() { return TOUR; }, view, ROOMS, SAVE, openRoom, startRun, rewind, startTour, RECS, place, I };
start();
