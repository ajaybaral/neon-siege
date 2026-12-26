// Small helpers and the save file.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Repeatable random numbers, so a sector always has the same layout.
export function rng(seed) {
  let s = seed >>> 0;
  const f = (a = 1, b) => {
    s = (s + 0x6D2B79F5) >>> 0; let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return b === undefined ? r * a : a + r * (b - a);
  };
  f.pick = a => a[f(a.length) | 0];
  return f;
}

const KEY = 'neonSiege2';
const fresh = () => ({
  coins: 0, best: 0, bestWave: 0, runs: 0, kills: 0, bosses: 0, tutorial: false, miss: [], mdone: 0, daily: '', paints: ['std'], paint: 'std', from: 0, seen: {}, run: null, auto: null, wins: 0, dex: {}, xp: 0, crates: 0, streak: 0, wk: {}, powerDay: '', pity: 0, opened: 0, adc: null,
  owned: ['pulse', 'scatter'],
  lv: { power: 0, armor: 0, shield: 0, hands: 0, greed: 0 },
  set: { sens: 1, fov: 80, autofire: true, assist: true, music: 0.6, sfx: 0.9, haptics: true, lefty: false, calm: false, fps: false, view: 'wide', quality: 'auto' }
});
export const save = fresh();
export function loadSave() {
  try {
    const old = +localStorage.getItem('neonBest') || 0;            // score from the first version of the game
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') {
      const f = fresh();
      Object.assign(save, f, raw, { lv: { ...f.lv, ...raw.lv }, set: { ...f.set, ...raw.set } });
      if (!(raw.xp >= 0)) save.xp = -1; if (!save.wk || typeof save.wk !== 'object') save.wk = {}; if (!(save.crates >= 0)) save.crates = 0; // xp -1: from before there were ranks
      if (!Array.isArray(save.owned)) save.owned = f.owned; if (!Array.isArray(save.paints)) save.paints = f.paints; if (!save.seen || typeof save.seen !== 'object') save.seen = {}; if (!save.dex || typeof save.dex !== 'object') save.dex = {};
    } else save.best = old;
  } catch { /* storage can be blocked: the game still runs, it just forgets */ }
}
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } }
export function wipe() { const set = save.set; Object.assign(save, fresh(), { set, tutorial: true }); store(); }
