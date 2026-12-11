/* The house: eight rooms, two to a floor, from the attic down to the hall, then out to the garden.
   The marble comes down the chimney and takes the long way round through every room.
   Each room's way out is closed until its chore is done (ring the bell, fill the tub, light the lamp...). */
import { build } from './rooms.js';

export const W = 14, H = 18;

/* parts you can use, in the order they turn up */
export const UNLOCK = [
  ['dig', 'stone', 'wood', 'domino'],
  ['plank', 'nail', 'ball', 'rubber'],
  ['tap', 'bucket'],
  ['balloon', 'rope', 'fan'],
  ['candle'],
  ['spring', 'pulley', 'ice'],
  ['magnet', 'steel'],
  [],
];

const E = '#............#';
const ROOMS = [
  { id: 'attic', name: 'Attic', es: 'el desván', ox: 0, oy: 54, chore: 'bell',
    tip: 'Build a slope on the shelf so the marble rolls to the bell',
    paper: { a: 0xd8c3a0, b: 0xcfb894, kind: 'boards', skirt: 0x9a6a44 }, windows: [{ x: 9, y: 13, w: 2, h: 2 }],
    decor: [{ m: 'trunk', x: 2, y: 1 }, { m: 'frame', x: 2, y: 7 }],
    rows: [
      '#####i########',
      '##D.........C#',
      '#D...........#',
      E, E,
      '#SSSSSSS.....#',
      E, E, E, E, E, E, E, E, E, E, E,
      '############o#'],
    fixtures: [{ t: 'bell', x: 10.5, y: 10.9, chore: true, hang: 2 }],
    par: 1, grand: 4, wild: 'domino' },

  { id: 'nursery', name: 'Nursery', es: 'el cuarto de juegos', ox: 14, oy: 54, chore: 'chimes',
    tip: 'The chimes hang in a nook. Nail a plank in the middle to make a seesaw that throws a ball up',
    paper: { a: 0xc9dbe8, b: 0xbcd1e2, kind: 'stripe', skirt: 0xa77a55 }, windows: [{ x: 5, y: 9, w: 2, h: 3 }],
    decor: [{ m: 'books', x: 1.3, y: 1 }, { m: 'rug', x: 3, y: 1 }],
    rows: [
      '##############',
      '#D..........C#',
      '#...........C#',
      E,
      'i............#',
      '#SSS.........#',
      E,
      '#.....XXXXX..#',
      '#.....X...X..#',
      '#.....X...X..#',
      '#.....X...X..#',
      E, E, E, E, E, E,
      '########o#####'],
    fixtures: [{ t: 'chimes', x: 8.5, y: 8.9, chore: true, hang: .9 }],
    par: 3, grand: 5, wild: 'rubber' },

  { id: 'bath', name: 'Bathroom', es: 'el baño', ox: 14, oy: 36, chore: 'tub',
    tip: 'Put a tap over the tub. The marble opens it as it brushes past',
    paper: { a: 0xd3ece6, b: 0xc4e3dc, kind: 'tiles', skirt: 0x8fb8b0 }, windows: [{ x: 8, y: 11, w: 2, h: 2 }],
    decor: [{ m: 'plant', x: 11, y: 1 }],
    rows: [
      '###########i##',
      E, E, E, E, E, E, E, E, E,
      'o............#',
      '#SSSSS.......#',
      E, E, E, E, E,
      '##############'],
    fixtures: [{ t: 'tub', x: 8.6, y: 1, w: 2.4, h: 1, need: 20, chore: true }],
    par: 5, grand: 4, wild: 'bucket' },

  { id: 'bedroom', name: 'Bedroom', es: 'la recámara', ox: 0, oy: 36, chore: 'clock',
    tip: 'Tie a balloon to a ball. When the marble bumps them, up they go',
    paper: { a: 0xeadbe8, b: 0xe2d0e0, kind: 'dots', skirt: 0xa1785a }, windows: [{ x: 6, y: 9, w: 2, h: 3 }],
    decor: [{ m: 'frame', x: 7, y: 13.5 }],
    rows: [
      '##############',
      E, E, E, E, E, E, E, E, E, E,
      '#XXXX........#',
      '#XXXX........#',
      '#XXXX........i',
      '#XXXX........#',
      '#XXXX........#',
      '#XXXX........#',
      '#####o########'],
    fixtures: [{ t: 'clock', x: 9.5, y: 14.2, chore: true, wall: true }],
    par: 2, grand: 5, wild: 'fan' },


  { id: 'study', name: 'Study', es: 'el estudio', ox: 0, oy: 18, chore: 'lamp',
    tip: 'Fire spreads along wood. A lit candle can reach the lamp through the bookshelf',
    paper: { a: 0x9fb59a, b: 0x94ab8f, kind: 'stripe', skirt: 0x6e4a30 }, windows: [{ x: 9, y: 13, w: 2, h: 2 }],
    decor: [{ m: 'books', x: 8, y: 9 }, { m: 'clockw', x: 11, y: 9 }],
    rows: [
      '#####i########',
      E, E, E, E,
      '#....W.......o',
      '#XXXXW.SSSSSS#',
      '#...XW.......#',
      '#...WW.......#',
      '#XXXX........#',
      E, E, E, E, E, E, E,
      '##############'],
    fixtures: [{ t: 'lamp', x: 3.5, y: 9.45, chore: true }],
    par: 3, grand: 5, wild: 'rope' },

  { id: 'kitchen', name: 'Kitchen', es: 'la cocina', ox: 14, oy: 18, chore: 'triangle',
    tip: 'A spring throws whatever lands on it the way it points',
    paper: { a: 0xf3e2b8, b: 0xeed8a6, kind: 'check', skirt: 0xb0603f }, windows: [{ x: 4, y: 12, w: 2, h: 2 }],
    decor: [{ m: 'plant', x: 1.5, y: 8 }],
    rows: [
      '##############',
      E, E, E, E,
      E,
      'i............#',
      '#SSSS........#',
      E, E, E,
      '#........SSSS#',
      '#........SSSS#',
      '#........SSSS#',
      '#........SSSS#',
      '#........SSSS#',
      '#........SSSS#',
      '#######o######'],
    fixtures: [{ t: 'triangle', x: 6.2, y: 14.9, chore: true, hang: 2.1 }],
    par: 3, grand: 6, wild: 'pulley' },

  { id: 'living', name: 'Living room', es: 'la sala', ox: 14, oy: 0, chore: 'cat',
    tip: 'Wake the cat gently. A magnet pulls steel balls to it',
    paper: { a: 0xe9c9a8, b: 0xe1bd99, kind: 'stripe', skirt: 0x8a5a3b }, windows: [{ x: 6, y: 11, w: 3, h: 3 }],
    decor: [{ m: 'frame', x: 9.5, y: 13 }, { m: 'rug', x: 6, y: 1 }],
    rows: [
      '############i#',
      E, E, E, E, E, E, E, E, E,
      'o............#',
      '#XXXXXX......#',
      E, E, E, E, E,
      '##############'],
    fixtures: [{ t: 'cat', x: 9.4, y: 1, chore: true }],
    par: 3, grand: 5, wild: 'magnet' },

  { id: 'hall', name: 'Hall', es: 'el pasillo', ox: 0, oy: 0, chore: 'bell',
    tip: 'Last room. Ring the doorbell and the front door opens onto the garden',
    paper: { a: 0xc7a98a, b: 0xbd9f80, kind: 'brick', skirt: 0x6e4a30 }, windows: [{ x: 5, y: 12, w: 2, h: 3 }],
    decor: [{ m: 'plant', x: 10.5, y: 1 }, { m: 'clockw', x: 9, y: 12 }],
    rows: [
      '##############',
      E, E, E, E, E, E, E, E, E, E, E,
      '#............i',
      E, E,
      E,
      'o..........XX#',
      '##############'],
    fixtures: [{ t: 'bell', x: 1.6, y: 7.6, chore: true, hang: 1.2 }],
    par: 4, grand: 6, wild: 'balloon' },
];

/* the workshop: a garden shed with every part and no goal */
const SHED = { id: 'shed', name: 'Workshop', es: 'el taller', ox: 31, oy: 0, sandbox: true, gate: false,
  paper: { a: 0xb98f63, b: 0xae8559, kind: 'boards', skirt: 0x7d5434 }, windows: [{ x: 13, y: 10, w: 2, h: 2 }],
  rows: [
    '###i##############',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................#',
    '#................o',
    '##################'],
  fixtures: [{ t: 'bell', x: 14.5, y: 11.5, hang: 1.2 }, { t: 'tub', x: 4, y: 1, w: 2, h: .9, need: 30 }] };

export function makeHouse() {
  const rooms = ROOMS.map((r, k) => Object.assign(build(r), { k }));
  const shed = Object.assign(build(SHED), { k: rooms.length });
  return { rooms, shed, W: 28, H: 72, chimney: { x: 5.5 }, pond: { x: -8, r: 3.2 } };
}
