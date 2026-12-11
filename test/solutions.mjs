/* Reference setups for each room: [badge it should earn, builder]. Used by the tests and tools/search.mjs */
export const SOL = {
  attic: [
    ['thrifty', s => s.b(5, 13, '\\')],
    // the marble drops off the bell onto a short row of dominoes by the way out
    ['grand', s => { s.b(5, 13, '\\'); for (const x of [10, 10.5, 11]) s.p({ t: 'domino', x, y: 14 }); }],
  ],
  nursery: [
    ['thrifty', s => { s.p({ t: 'plank', x: 7, y: 3, n: 4, a: -25 }).nails = [0]; s.p({ t: 'ball', x: 8.5, y: 4 }); }],
    ['grand', s => { s.p({ t: 'plank', x: 7, y: 3, n: 4, a: -25 }).nails = [0]; s.p({ t: 'ball', x: 8.5, y: 4 }); s.p({ t: 'ball', x: 4.5, y: 10 }); s.p({ t: 'ball', x: 9, y: 4 }); }],
    ['wild', s => { s.p({ t: 'plank', x: 7, y: 3, n: 4, a: -25 }).nails = [0]; s.p({ t: 'ball', x: 8.5, y: 4 }); s.b(10, 2, 'R'); s.p({ t: 'ball', x: 9, y: 8 }); }],
  ],
  bath: [
    ['thrifty', s => { s.b(11, 13, '/').b(10, 12, '/').b(9, 11, '/'); s.p({ t: 'tap', x: 7.5, y: 9.5, d: 1 }); }],
    ['grand', s => { s.b(11, 13, '/').b(10, 12, '/').b(9, 11, '/'); s.p({ t: 'tap', x: 7.5, y: 9.5, d: 1 }); s.row([7.5, 8, 8.5], 3); }],
    ['wild', s => { s.b(11, 13, '/').b(10, 12, '/').b(9, 11, '/'); s.p({ t: 'tap', x: 7.5, y: 9.5, d: 1 }); s.p({ t: 'bucket', x: 8, y: 2.5 }); s.p({ t: 'plank', x: 10.5, y: 7, n: 2, a: -45, nails: [0] }, false); }],
  ],
  bedroom: [
    ['thrifty', s => { s.p({ t: 'balloon', x: 9.5, y: 1.5 }); }],
    ['grand', s => { s.p({ t: 'balloon', x: 9.5, y: 1.5 }); s.row([10.5, 11], 15); s.p({ t: 'ball', x: 9, y: 13 }); }],
    ['wild', s => { s.p({ t: 'balloon', x: 9.5, y: 1.5 }); s.p({ t: 'fan', x: 8.5, y: 13.5, d: 1 }); }],
  ],
  study: [
    ['thrifty', s => { s.b(5, 13, '\\'); s.p({ t: 'candle', x: 6.5, y: 12.5 }); }],
    // a ball hung on a rope over the shelf: the marble knocks it swinging
    ['wild', s => { s.b(5, 13, '\\'); s.p({ t: 'candle', x: 6.5, y: 12.5 }); const b = s.p({ t: 'ball', x: 9.5, y: 12.8 }, false); s.p({ t: 'rope', a: { id: b.id }, b: { x: 9.5, y: 16 } }); }],
    ['grand', s => { s.b(5, 13, '\\'); s.p({ t: 'candle', x: 6.5, y: 12.5 }); s.row([10.5, 11], 12.5); s.p({ t: 'ball', x: 11.5, y: 15.5 }); }],
  ],
  kitchen: [
    ['thrifty', s => { s.p({ t: 'spring', x: 5.5, y: 8.5, a: 0 }); }],
    ['grand', s => { s.p({ t: 'spring', x: 5.5, y: 8.5, a: 0 }); s.row([5, 5.5, 6], 10.5); s.p({ t: 'plank', x: 3.5, y: 4, n: 3, a: -30, nails: [0] }, false); }],
    ['wild', s => { s.p({ t: 'spring', x: 5.5, y: 8.5, a: 0 }); s.p({ t: 'pulley', x: 7, y: 15, la: 7.5, lb: 7.5 }); }],
  ],
  living: [
    // a seesaw catapult: the marble lands on the long end and throws the ball onto the shelf
    ['thrifty', s => { s.p({ t: 'plank', x: 11.5, y: 5, n: 3, a: 15, nails: [0] }, false); s.p({ t: 'ball', x: 10, y: 8 }); }],
    ['done', s => { s.line(12, 13, 7, 8, '/'); s.b(10, 2, '/'); s.p({ t: 'ball', x: 6.5, y: 7.5 }); }],
    ['grand', s => { s.p({ t: 'plank', x: 11.5, y: 5, n: 3, a: 15, nails: [0] }, false); s.p({ t: 'ball', x: 10, y: 8 }); s.p({ t: 'bucket', x: 11, y: 15 }); s.p({ t: 'balloon', x: 11, y: 14.5 }); s.p({ t: 'ball', x: 6, y: 11 }); }],
    ['wild', s => { s.p({ t: 'plank', x: 11.5, y: 5, n: 3, a: 15, nails: [0] }, false); s.p({ t: 'ball', x: 10, y: 8 }); s.p({ t: 'tap', x: 11, y: 14.5, d: 1 }); s.p({ t: 'magnet', x: 6.5, y: 8 }); s.p({ t: 'bucket', x: 7.5, y: 9.5 }); }],
  ],
  hall: [
    ['thrifty', s => { const b = s.p({ t: 'ball', x: 2, y: 2 }); const bl = s.p({ t: 'balloon', x: 2, y: 3 }); s.p({ t: 'rope', a: { id: bl.id, ly: -.42 }, b: { id: b.id } }); }],
    ['grand', s => { const b = s.p({ t: 'ball', x: 2, y: 2 }); const bl = s.p({ t: 'balloon', x: 2, y: 3 }); s.p({ t: 'rope', a: { id: bl.id, ly: -.42 }, b: { id: b.id } }); s.p({ t: 'ball', x: 7, y: 15.5, v: 'steel' }); s.p({ t: 'balloon', x: 7, y: 12 }); s.p({ t: 'tap', x: 9.5, y: 1.5, d: 1 }); s.p({ t: 'spring', x: 12.5, y: 4.5, a: -45 }); }],
    ['wild', s => { const b = s.p({ t: 'ball', x: 2, y: 2 }); const bl = s.p({ t: 'balloon', x: 2, y: 3 }); s.p({ t: 'rope', a: { id: bl.id, ly: -.42 }, b: { id: b.id } });  }],
  ],
};
