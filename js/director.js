/* The replay camera. It knows the whole run in advance, so it can look where things are about to
   happen, frame the action tightly, and slow time down for the big moments. */
const KEY = { chore: 1, out: 1, pop: .8, gate: .6, snap: .5, lit: .5, boing: .35, tapon: .4, fanon: .4, magon: .4 };

export class Director {
  constructor(rec, def, view) {
    this.def = def; this.view = view;
    const F = rec.frames, n = F.length, ox = def.ox, oy = def.oy;
    const fx = new Float32Array(n), fy = new Float32Array(n), sp = new Float32Array(n);
    let lx = def.in.x, ly = def.in.y;
    const ev = rec.ev.filter(e => e.k !== 'hit');
    let ei = 0;
    for (let i = 0; i < n; i++) {
      const a = F[i].b, b = F[Math.min(n - 1, i + 4)].b;
      let wx = 0, wy = 0, w = 0, xs = 0, ys = 0, xx = 0, yy = 0;
      for (let j = 0; j + 2 < a.length && j + 2 < b.length; j += 3) {
        const x = a[j], y = a[j + 1]; if (x !== x || b[j] !== b[j]) continue;
        const v = Math.hypot(b[j] - x, b[j + 1] - y) * 15; if (v < .6) continue;
        const k = Math.min(4, v); wx += x * k; wy += y * k; w += k; xs += x * k; ys += y * k; xx += x * x * k; yy += y * y * k;
      }
      // things happening now count too
      const t = i / 60;
      while (ei < ev.length && ev[ei].t < t - .6) ei++;
      for (let q = ei; q < ev.length && ev[q].t <= t + .2; q++) { const k = ev[q].k === 'join' ? 2 : 3; wx += ev[q].x * k; wy += ev[q].y * k; w += k; xs += ev[q].x * k; ys += ev[q].y * k; xx += ev[q].x * ev[q].x * k; yy += ev[q].y * ev[q].y * k; }
      if (w > 0) { lx = wx / w; ly = wy / w; const vx = xx / w - (xs / w) ** 2, vy = yy / w - (ys / w) ** 2; sp[i] = Math.sqrt(Math.max(0, vx + vy)); }
      else sp[i] = i ? sp[i - 1] * .98 : 0;
      fx[i] = lx; fy[i] = ly;
    }
    // smooth both ways so the camera never jerks, then look a little ahead
    const smooth = (A, tau) => { const k = 1 - Math.exp(-1 / 60 / tau); for (let i = 1; i < n; i++) A[i] += (A[i - 1] - A[i]) * (1 - k); for (let i = n - 2; i >= 0; i--) A[i] += (A[i + 1] - A[i]) * (1 - k); };
    smooth(fx, .45); smooth(fy, .45); smooth(sp, .8); smooth(fx, .3); smooth(fy, .3);
    this.fx = fx; this.fy = fy; this.sp = sp; this.n = n; this.ox = ox; this.oy = oy;
    this.keys = rec.ev.filter(e => KEY[e.k]).map(e => ({ t: e.t, s: KEY[e.k] }));
    // one slow moment per kind is enough
    const seen = new Set(); this.keys = this.keys.filter(k => { const key = k.s + ':' + Math.round(k.t * 2); if (seen.has(key)) return false; seen.add(key); return true; });
    const W = def.W, H = def.H;
    this.dMax = view.fitDist(W + 1, H + 1, { top: 40, bottom: 80 });
    this.dMin = view.fitDist(9.5, 12, { top: 40, bottom: 80 });
  }
  at(A, t) { const i = Math.max(0, Math.min(this.n - 1, t * 60)), a = Math.floor(i), b = Math.min(this.n - 1, a + 1), u = i - a; return A[a] * (1 - u) + A[b] * u; }
  rate(t) {
    let r = 1;
    for (const k of this.keys) { const x = (t - k.t - .05) / .5; r = Math.min(r, 1 - .72 * k.s * Math.exp(-x * x)); }
    return Math.max(.22, r);
  }
  cam(t) {
    const la = t + .35;
    const x = this.ox + this.at(this.fx, la), y = this.oy + this.at(this.fy, la), s = this.at(this.sp, la);
    const slow = 1 - this.rate(t);
    let d = this.dMin + (this.dMax - this.dMin) * Math.min(1, s / 4.5);
    d *= 1 - slow * .25;
    // keep the camera's view inside the room
    const def = this.def, half = d * Math.tan(14 * Math.PI / 180);
    const cx = Math.max(this.ox + Math.min(def.W / 2, half * .6), Math.min(this.ox + def.W - Math.min(def.W / 2, half * .6), x));
    const cy = Math.max(this.oy + Math.min(def.H / 2, half), Math.min(this.oy + def.H - Math.min(def.H / 2, half), y));
    return { x: cx, y: cy, d, yaw: .16 + Math.sin(t * .35) * .09, pitch: .08 + Math.sin(t * .23) * .03 };
  }
}
