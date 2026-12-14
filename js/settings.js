/* Small helpers and saved settings shared by every screen. */
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
};
// sound and play options; bg = a background from the shared set (js/backdrop.js) in place of the sky, '' = the sky
export const OPT = Object.assign({ sfx: true, music: true, vol: .7, mute: false, vib: true, names: true, bg: '', bgmove: true }, store.get('lwr-opt-v1', {}));
export const saveOPT = () => store.set('lwr-opt-v1', OPT);
export function buzz(ms) {
  if (!OPT.vib) return;
  try { if (window.LongWayApp && window.LongWayApp.vibrate) window.LongWayApp.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { }
}
export const dur = s => { s = Math.max(0, Math.round(s)); if (s < 60) return s + 's'; const m = Math.floor(s / 60); if (m < 60) return m + 'm ' + String(s % 60).padStart(2, '0') + 's'; return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; };
