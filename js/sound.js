/* Sounds, all made with Web Audio (no sound files): wooden clacks, the glass marble, bells, water,
   fire, balloons, springs and a soft music box. Each new link in a chain plays the next note of a
   rising scale, so every machine plays its own little tune. Written for this game. */
import { OPT } from './settings.js';

export const SND = (() => {
  let ac = null, master, fx, mus, verb, noiseBuf, rollG, rollF, timer = null, nextT = 0, bar = 0;
  const m2f = m => 440 * Math.pow(2, (m - 69) / 12);
  const on = () => ac && !OPT.mute;
  const fxOn = () => on() && OPT.sfx !== false;
  // C major pentatonic, from low to high: the chain climbs it
  const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
  function init() {
    if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = vol();
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 10; lim.attack.value = .003; lim.release.value = .25;
    master.connect(lim); lim.connect(ac.destination);
    verb = ac.createConvolver(); verb.buffer = room(2.4); const wet = ac.createGain(); wet.gain.value = .28; verb.connect(wet); wet.connect(master);
    fx = ac.createGain(); fx.gain.value = .9; fx.connect(master); fx.connect(verb);
    mus = ac.createGain(); mus.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; mus.connect(lp); lp.connect(master); lp.connect(verb);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .05 * w) / 1.05; d[i] = b * 2.4 + w * .2; }
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true; rollF = ac.createBiquadFilter(); rollF.type = 'bandpass'; rollF.frequency.value = 400; rollF.Q.value = 1.2;
    rollG = ac.createGain(); rollG.gain.value = 0; src.connect(rollF); rollF.connect(rollG); rollG.connect(master); src.start();
    apply();
  }
  function room(sec) { const n = ac.sampleRate * sec, buf = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } return buf; }
  const vol = () => OPT.mute ? 0 : .15 + .85 * (OPT.vol == null ? .7 : OPT.vol);
  const now = () => ac.currentTime;
  function tone(f, t, dur, type, v, dest, att = .005, glide) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest || fx); o.start(t); o.stop(t + dur + .05); return o;
  }
  function noise(t, f, q, v, len, type = 'bandpass', dest, f2) {
    const n = ac.createBufferSource(), bq = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; bq.type = type; bq.frequency.setValueAtTime(f, t); bq.Q.value = q;
    if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); n.connect(bq); bq.connect(g); g.connect(dest || fx); n.start(t, Math.random()); n.stop(t + len + .02);
  }
  // a music-box tine: bright fundamental, a glassy partial, short tail
  const tine = (f, t, v, dest) => { tone(f, t, 1.4, 'sine', v, dest, .002); tone(f * 3.01, t, .35, 'sine', v * .25, dest, .001); tone(f * 5.4, t, .12, 'sine', v * .08, dest, .001); };
  const bellT = (f, t, v = .14, dest) => { tone(f, t, 2.6, 'sine', v, dest); tone(f * 2.76, t, .9, 'sine', v * .3, dest); tone(f * 5.4, t, .3, 'sine', v * .1, dest); tone(f * 1.003, t, 2.6, 'sine', v * .4, dest); };
  const knock = (t, f, v) => { noise(t, f * 3, 2.5, v * 1.6, .06); tone(f, t, .12, 'sine', v, fx, .002); };

  /* ---------- music: a slow music box over a warm pad ---------- */
  const CH = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 60], [43, 50, 59, 62]]; // C  Am  F  G
  let mel = 6;
  function sched() {
    if (!ac) return;
    while (nextT < now() + 1.5) {
      const t = nextT, ch = CH[bar % 4], beat = .75, R = Math.random;
      for (const m of ch) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = m2f(m - 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018, t + .8); g.gain.linearRampToValueAtTime(.0001, t + beat * 4 + .3); o.connect(g); g.connect(mus); o.start(t); o.stop(t + beat * 4 + .4); }
      for (let k = 0; k < 8; k++) {
        if (R() < (k === 0 ? .7 : k % 2 ? .22 : .42)) {
          mel = Math.max(2, Math.min(PENTA.length - 4, mel + [-2, -1, -1, 0, 1, 1, 2][Math.floor(R() * 7)]));
          tine(m2f(PENTA[mel]), t + k * beat / 2, .045, mus);
        }
      }
      nextT += beat * 4; bar++;
    }
  }
  function music() {
    if (!ac) return;
    const want = on() && OPT.music !== false;
    mus.gain.setTargetAtTime(want ? .9 : 0, now(), .8);
    if (want && !timer) { nextT = Math.max(nextT, now() + .1); timer = setInterval(sched, 500); sched(); }
    if (!want && timer) { clearInterval(timer); timer = null; }
  }
  function apply() { if (!ac) return; master.gain.setTargetAtTime(vol(), now(), .05); music(); if (!fxOn()) rollG.gain.setTargetAtTime(0, now(), .05); }
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });

  const last = {};
  const gap = (k, s) => { const t = now(); if (t - (last[k] || -9) < s) return false; last[k] = t; return true; };
  const SURF = { stone: 170, wood: 260, frame: 140, ice: 520, rubber: 110, iron: 220, domino: 900, plank: 300, bucket: 420, ball: 300, 'ball:steel': 620, 'ball:wood': 320, marble: 800, gate: 200 };
  return {
    init, apply,
    tick() { if (!fxOn()) return; tone(1700, now(), .03, 'sine', .025); },
    ui() { if (!fxOn()) return; tone(880, now(), .07, 'sine', .04); tone(1320, now() + .03, .07, 'sine', .025); },
    place() { if (!fxOn()) return; knock(now(), 210, .08); },
    dig() { if (!fxOn() || !gap('dig', .04)) return; noise(now(), 900, 1, .18, .09, 'lowpass', null, 200); knock(now(), 120, .05); },
    block(m) { if (!fxOn() || !gap('blk', .04)) return; knock(now(), SURF[m] || 200, .09); },
    remove() { if (!fxOn()) return; tone(500, now(), .12, 'sine', .05, fx, .004, 250); },
    nope() { if (!fxOn() || !gap('nope', .2)) return; tone(220, now(), .14, 'triangle', .05); },
    roll(a, sp) { if (!ac) return; const want = fxOn() ? Math.min(.35, a * .35) : 0; rollG.gain.setTargetAtTime(want, now(), .06); rollF.frequency.setTargetAtTime(250 + sp * 700, now(), .08); },
    hit(e) {
      if (!fxOn()) return;
      const v = Math.min(1, e.v / 2.5); if (v < .04) return;
      const k = (e.a + e.b); if (!gap('h' + k, .03)) return;
      const t = now();
      if (k.includes('domino') && (e.a === 'domino' && e.b === 'domino')) { knock(t, 1050 + Math.random() * 200, .05 + v * .09); return; }
      if (k.includes('marble') || k.includes('steel')) { tone(2400 + Math.random() * 600, t, .06, 'sine', .02 + v * .06, fx, .001); }
      const f = SURF[e.a] || SURF[e.b] || 240; knock(t, f * (.9 + Math.random() * .2), .03 + v * .11);
    },
    // each link in the chain: the next note up
    chain(n) { if (!fxOn()) return; const m = PENTA[Math.min(PENTA.length - 1, 2 + n)]; tine(m2f(m), now(), .09); },
    ring(t) {
      if (!fxOn() || !gap('ring' + t, .25)) return; const T = now();
      if (t === 'bell') { bellT(m2f(69), T, .16); bellT(m2f(76), T + .02, .05); }
      else if (t === 'chimes') [84, 88, 91, 93, 96].forEach((m, i) => bellT(m2f(m), T + i * .09 + Math.random() * .03, .05));
      else if (t === 'triangle') { for (let i = 0; i < 3; i++) tone(m2f(93) * (1 + i * .5), T, 2.2, 'sine', .05 / (i + 1)); }
      else if (t === 'clock') for (let i = 0; i < 14; i++) { tone(2600, T + i * .055, .04, 'square', .025); tone(3400, T + i * .055 + .02, .03, 'sine', .02); }
      else bellT(m2f(72), T, .12);
    },
    meow() { if (!fxOn()) return; const t = now(); const o = ac.createOscillator(), g = ac.createGain(), bq = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(820, t + .18); o.frequency.exponentialRampToValueAtTime(430, t + .6); bq.type = 'bandpass'; bq.frequency.setValueAtTime(900, t); bq.frequency.linearRampToValueAtTime(1600, t + .25); bq.Q.value = 3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .65); o.connect(bq); bq.connect(g); g.connect(fx); o.start(t); o.stop(t + .7); },
    fill() { if (!fxOn()) return; const t = now(); [72, 76, 79, 84].forEach((m, i) => tine(m2f(m), t + i * .08, .07)); },
    lit() { if (!fxOn()) return; const t = now(); noise(t, 3000, 1, .2, .25, 'highpass'); tone(300, t, .4, 'sine', .04, fx, .05, 600); },
    burn() { if (!fxOn() || !gap('burn', .09)) return; const t = now(); for (let i = 0; i < 4; i++) noise(t + Math.random() * .2, 1500 + Math.random() * 2500, 8, .05 + Math.random() * .05, .03); },
    crumble() { if (!fxOn() || !gap('crumble', .08)) return; const t = now(); noise(t, 400, .8, .25, .4, 'lowpass', null, 120); knock(t, 90, .08); },
    douse() { if (!fxOn() || !gap('douse', .12)) return; noise(now(), 4000, .7, .18, .5, 'highpass', null, 1500); },
    drip() { if (!fxOn() || !gap('drip', .05)) return; const t = now(), f = 900 + Math.random() * 900; tone(f, t, .07, 'sine', .03, fx, .002, f * 1.8); },
    splash() { if (!fxOn() || !gap('splash', .1)) return; noise(now(), 1800, .6, .25, .45, 'bandpass', null, 600); },
    pop() { if (!fxOn()) return; const t = now(); noise(t, 1200, .5, .5, .12, 'lowpass'); tone(160, t, .1, 'sine', .15, fx, .001, 60); },
    snap() { if (!fxOn()) return; const t = now(); noise(t, 2500, 3, .25, .08); tone(900, t, .06, 'triangle', .04, fx, .001, 300); },
    boing() { if (!fxOn() || !gap('boing', .08)) return; const t = now(); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(480, t + .12); o.frequency.exponentialRampToValueAtTime(260, t + .35);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 28; lg.gain.value = 40; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + .4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.14, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .4); o.connect(g); g.connect(fx); o.start(t); o.stop(t + .42); },
    fan() { if (!fxOn()) return; const t = now(); noise(t, 600, 2, .12, 1.4, 'bandpass', null, 900); tone(90, t, 1.2, 'sawtooth', .02, fx, .3); },
    magnet() { if (!fxOn()) return; const t = now(); tone(110, t, 1, 'sawtooth', .025, fx, .1); tone(220, t, .8, 'sine', .03, fx, .05); },
    tap() { if (!fxOn()) return; const t = now(); knock(t, 600, .05); noise(t + .05, 2500, .8, .12, 1.6, 'bandpass', null, 1800); },
    gate() { if (!fxOn()) return; const t = now(); noise(t, 300, 4, .15, .5, 'bandpass', null, 700); knock(t + .35, 150, .1); },
    out() { if (!fxOn()) return; const t = now(); for (let i = 0; i < 8; i++) tone(m2f(72 + i * 3) * (1 + Math.random() * .002), t + i * .035, .35, 'sine', .035); },
    in() { if (!fxOn()) return; const t = now(); tone(1200, t, .08, 'sine', .04); for (let i = 1; i < 5; i++) tone(2200 - i * 200, t + i * .07, .05, 'sine', .02 / i); },
    win() { if (!fxOn()) return; const t = now(); [72, 76, 79, 84, 88].forEach((m, i) => { tine(m2f(m), t + i * .11, .08); }); bellT(m2f(84), t + .6, .07); },
    badge(i) { if (!fxOn()) return; const t = now(); tine(m2f([79, 84, 88][i % 3]), t, .09); tine(m2f([84, 88, 91][i % 3]), t + .07, .06); },
    whoosh() { if (!fxOn()) return; noise(now(), 500, .7, .15, .8, 'bandpass', null, 2200); },
  };
})();
