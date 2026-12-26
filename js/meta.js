// Everything that lasts between runs: ranks, crates, the daily streak, weapon levels and today's free power.
import { save, store, pick } from './core.js';
import { WEAPONS, PAINTS, POWERS } from './data.js';

/* ---------- ranks: every rank gives a crate, and most unlock something ---------- */
export const LADDER = {
  2: { power: 'thunder' }, 3: { gun: 'rail' }, 4: { power: 'blades' }, 5: { paint: 'ember' }, 6: { gun: 'plasma' }, 7: { power: 'time' }, 8: { power: 'midas' }, 9: { paint: 'aurora' }, 10: { gun: 'storm' }, 11: { power: 'endless' }, 15: { paint: 'void' }, 20: { paint: 'gold' }
};
export const TOP = 50, need = r => 40 + 30 * r + 4 * r * r; // points from rank r to r + 1
export function rankOf(xp) { let r = 1; while (r < TOP && xp >= need(r)) xp -= need(r++); return { r, xp, n: need(r), k: r >= TOP ? 1 : xp / need(r) }; }
export const rank = () => rankOf(save.xp).r;
export const nameOf = g => g.gun ? WEAPONS[g.gun].name : g.power ? POWERS.find(p => p.id === g.power).name : g.paint ? PAINTS[g.paint].name + ' paint' : 'Crate';
export const kindOf = g => g.gun ? 'New weapon' : g.power ? 'New legendary power' : g.paint ? 'New paint' : 'Reward';
export const nextUnlock = r => { for (let i = r + 1; i <= TOP; i++) if (LADDER[i]) return { r: i, ...LADDER[i] }; return null; };
function give(g) { if (g.gun && !save.owned.includes(g.gun)) save.owned.push(g.gun); if (g.paint && !save.paints.includes(g.paint)) save.paints.push(g.paint); }
// Adds points and hands out whatever the new ranks bring
export function gainXp(n) { const a = rank(), ups = []; save.xp += n; const b = rank(); for (let r = a + 1; r <= b; r++) { const g = LADDER[r] || {}; give(g); save.crates++; ups.push({ r, ...g }); } return ups; }
export const powers = () => { const r = rank(); return POWERS.filter(p => !Object.entries(LADDER).some(([k, g]) => g.power === p.id && +k > r)); };
// Players from the version without ranks start at the rank their play has earned
export function settle() { if (save.xp >= 0) return; save.xp = (save.kills || 0) * 2 + (save.bosses || 0) * 50; const r = rank(); for (let i = 2; i <= r; i++) give(LADDER[i] || {}); save.crates = Math.min(3, r - 1); store(); }

/* ---------- weapon levels: use a weapon and it gets stronger ---------- */
const STEPS = [0, 30, 80, 160, 280, 440, 650, 920, 1260, 1700]; // robots destroyed with it
export function gunLv(k) { const n = save.wk[k] || 0; let l = 1; while (l < 10 && n >= STEPS[l]) l++; return { l, n, a: STEPS[l - 1], b: STEPS[l] ?? STEPS[9], k: l === 10 ? 1 : (n - STEPS[l - 1]) / (STEPS[l] - STEPS[l - 1]) }; }
export const gunPow = k => 1 + .04 * (gunLv(k).l - 1);
export function gunKill(k) { const a = gunLv(k).l; save.wk[k] = (save.wk[k] || 0) + 1; const b = gunLv(k).l; return b > a ? b : 0; }

/* ---------- days ---------- */
const stamp = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), today = () => stamp(new Date());
export const STREAK = [{ coins: 100 }, { crates: 1 }, { coins: 200 }, { crates: 1 }, { coins: 350 }, { crates: 2 }, { coins: 500, crates: 3 }];
export const daily = () => save.daily !== today();
// The day of the streak that is waiting, or was just taken. Missing a day repeats a step, it never goes back to zero.
export function streakDay() { if (!daily()) return Math.max(1, save.streak); const y = new Date(); y.setDate(y.getDate() - 1); return save.daily === stamp(y) ? save.streak + 1 : Math.max(1, save.streak); }
export function takeDaily() { if (!daily()) return null; const n = streakDay(), g = STREAK[(n - 1) % 7]; save.streak = n; save.daily = today(); save.coins += g.coins || 0; save.crates += g.crates || 0; store(); return g; }
// One legendary power is free in the first run of each day
export function todayPower() { const l = powers(), d = new Date(), n = Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 864e5) + d.getFullYear(); return l[(n * 7 + 3) % l.length]; }
export const freePower = () => save.runs > 0 && save.powerDay !== today();
export function usePower() { save.powerDay = today(); return todayPower(); }
export function adCrates() { const q = save.adc; return q && q.d === today() ? Math.max(0, 3 - q.n) : 3; }
export function addAdCrate() { const left = adCrates(); if (!left) return; save.adc = { d: today(), n: 4 - left }; save.crates++; store(); }

/* ---------- crates: three things in each, and always one that is rare or better ---------- */
export const RARITY = ['Common', 'Rare', 'Epic', 'Legendary'], ODDS = [.55, .3, .12, .03];
function roll(min) { save.pity = (save.pity || 0) + 1; let x = Math.random(), r = x < .03 ? 3 : x < .15 ? 2 : x < .45 ? 1 : 0; if (save.pity > 30) r = 3; else r = Math.max(r, min); if (r === 3) save.pity = 0; return r; }
export function openCrate() {
  if (save.crates < 1) return null; save.crates--; save.opened = (save.opened || 0) + 1;
  const sure = Math.random() * 3 | 0, first = save.opened === 1, out = [0, 1, 2].map(i => { const r = roll(i === sure ? (first ? 2 : 1) : 0), n = a => Math.round((a[0] + Math.random() * (a[1] - a[0])) / 10) * 10, free = Object.entries(PAINTS).filter(([k, p]) => !save.paints.includes(k) && p.price > 0 && (r === 3 ? p.price > 700 : p.price <= 800)).map(q => q[0]);
    if (r >= 2 && free.length && Math.random() < .6) { const k = pick(free); save.paints.push(k); return { r, paint: k }; }
    if (r === 2 && Math.random() < .4) { const k = pick(save.owned); save.wk[k] = (save.wk[k] || 0) + 60; return { r, gun: k, n: 60 }; }
    const c = n([[40, 80], [130, 210], [320, 480], [1000, 1400]][r]); save.coins += c; return { r, coins: c }; });
  store(); return out.sort((a, b) => a.r - b.r);
}
