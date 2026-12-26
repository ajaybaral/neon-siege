// Small goals that pay coins, kept on the phone.
import { save, store, pick } from './core.js';

const M = { // id: [text, icon, goals, coins per goal level, event test]
  kills: [n => `Destroy ${n} robots`, 'burst', [40, 90, 160], [60, 110, 180], (k) => k === 'kill'],
  heads: [n => `Finish ${n} robots with a hit to the head or core`, 'aim', [10, 25, 45], [70, 130, 210], (k, e, o) => k === 'kill' && o.crit],
  hounds: [n => `Destroy ${n} Hounds`, 'dash', [8, 18, 30], [60, 110, 170], (k, e) => k === 'kill' && e.type === 'hound'],
  drones: [n => `Shoot down ${n} Drones`, 'wing', [6, 14, 24], [60, 110, 170], (k, e) => k === 'kill' && e.type === 'drone'],
  brutes: [n => `Take down ${n} Brutes`, 'shield', [2, 4, 8], [80, 140, 230], (k, e) => k === 'kill' && e.type === 'brute'],
  elites: [n => `Destroy ${n} elite robots`, 'star', [2, 5, 10], [80, 150, 240], (k, e) => k === 'kill' && e.elite],
  barrel: [n => `Catch ${n} robots in barrel blasts`, 'nade', [3, 8, 15], [70, 140, 220], (k, e, o, g) => k === 'kill' && g.src === 'barrel'],
  nades: [n => `Destroy ${n} robots with grenades`, 'nade', [4, 10, 20], [70, 130, 210], (k, e, o, g) => k === 'kill' && g.src === 'nade'],
  over: [n => `Use Overdrive ${n} times`, 'over', [2, 5, 10], [60, 120, 200], k => k === 'over'],
  clean: [n => `Clear ${n} waves without losing health`, 'heart', [2, 5, 9], [70, 140, 220], (k, w) => k === 'wave' && !w.hurt],
  waves: [n => `Clear ${n} waves`, 'play', [6, 14, 25], [60, 120, 190], k => k === 'wave'],
  boss: [n => `Beat ${n} ${n > 1 ? 'bosses' : 'boss'}`, 'bolt', [1, 2, 4], [100, 180, 320], (k, e) => k === 'kill' && e.t.boss],
  dash: [n => `Dash ${n} times`, 'dash', [15, 40, 80], [50, 90, 150], k => k === 'dash']
};
const make = skip => { const lv = Math.min(2, Math.floor((save.mdone || 0) / 5)), id = pick(Object.keys(M).filter(k => !skip.includes(k) && !(save.bestWave < 6 && ['elites', 'brutes'].includes(k)))), i = Math.random() < .3 ? Math.max(0, lv - 1) : lv; return { id, i, p: 0 }; };
export function missions() { save.miss = (Array.isArray(save.miss) ? save.miss : []).filter(m => M[m?.id] && m.i in M[m.id][2]); while (save.miss.length < 3) save.miss.push(make(save.miss.map(m => m.id))); return save.miss.map(m => ({ ...m, text: M[m.id][0](M[m.id][2][m.i]), icon: M[m.id][1], n: M[m.id][2][m.i], coins: M[m.id][3][m.i], done: m.p >= M[m.id][2][m.i] })); }
// Tell the missions what just happened. Gives back the text of any mission this finished.
export function event(k, a, b, g) { missions(); let out = null; for (const m of save.miss) { const d = M[m.id], n = d[2][m.i]; if (m.p < n && d[4](k, a, b, g)) { m.p++; if (m.p >= n) out = d[0](n); } } return out; }
export function claim(i) { const m = missions()[i]; if (!m?.done) return 0; save.coins += m.coins; save.mdone = (save.mdone || 0) + 1; const rest = save.miss.map(q => q.id); save.miss[i] = make(rest); store(); return m.coins; }
export const ready = () => missions().filter(m => m.done).length;
