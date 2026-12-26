// The four sector bosses: how they move, attack and are animated.
import * as T from '../vendor/three.min.js';
import { Q } from './gfx.js';
import { HL, HW } from './world.js';
import { sfx } from './audio.js';
import { clamp, lerp, rnd, pick, damp, angDiff, smooth, TAU } from './core.js';

const v = new T.Vector3(), HOME = -HL + 5;
const at = (e, node, x = 0, y = 0, z = 0) => { const p = e.rig.nodes[node].localToWorld(v.set(x, y, z)); return { x: p.x, y: p.y, z: p.z }; };

/* Each boss walks through its plan in order, winding up before every attack. */
const PLAN = {
  warden: ['fan', 'stomp', 'missiles', 'fan', 'summon'],
  smelter: ['slag', 'hammer', 'charge', 'slag', 'summon', 'hammer', 'charge'],
  glacier: ['shards', 'pounce', 'sweep', 'spikes', 'summon', 'pounce', 'shards'],
  overlord: ['fists', 'blink', 'wheel', 'meteor', 'missiles', 'blink', 'fists', 'summon'],
  leviathan: ['breath', 'dive', 'coil', 'strike', 'dive', 'missiles', 'summon']
};
const GUN = { // where shots leave from: [node, x, y, z]
  warden: { fan: [['armUL', 0, -1.05, 2.1], ['armUR', 0, -1.05, 2.1]], core: ['torso', 0, .82, 1], pods: [['podL', 0, .1, .7], ['podR', 0, .1, .7]] },
  smelter: { fan: [['armUL', 0, .8, 1.8]], core: ['torso', 0, 1.25, 1.4], pods: [['armUL', 0, .8, 1.8]] },
  glacier: { fan: [['head', 0, 0, 1.2]], core: ['head', 0, 0, 1.1], pods: [['hips', .5, 1.6, -.3], ['hips', -.5, 1.6, -.3]] },
  overlord: { fan: [['handL', 0, 0, 1.2], ['handR', 0, 0, 1.2]], core: ['hips', 0, .8, .8], pods: [['halo', 2.2, 0, 0], ['halo', -2.2, 0, 0]] },
  leviathan: { fan: [['hips', 0, -.1, 2.2]], core: ['hips', 0, -.2, 2.2], pods: [['s2', 0, 1, 0], ['s4', 0, 1, 0], ['s6', 0, 1, 0]] }
};

export function bossThink(G, e, dt, dist, set) {
  const P = G.P, W = G.world, fast = e.rage ? .7 : 1, col = e.col.getHex();
  if (e.type === 'leviathan') return serpent(G, e, dt, dist, set);
  if (e.intro) { // comes out of the gate during the camera shot
    e.z = damp(e.z, HOME, 1.5, dt); e.mv = Math.abs(HOME - e.z) * 1.2; const t = G.cine ? G.cine.t : 9; W.gate(smooth(0, 1, t) * .88 * (1 - smooth(3.2, 4.2, t))); if (!G.cine) { e.intro = 0; e.cd = 1.4; W.gate(0); } return;
  }
  const C = { P, W, fast, col, dist, dt, set, done: cd => { set('move'); e.cd = cd * fast; }, gun: GUN[e.type], face: 2.2 }, px = e.x, pz = e.z;
  if (e.st === 'move') {
    if (e.type !== 'overlord' || !e.away) { const tx = clamp(P.x * .6 + Math.sin(G.t * .35) * 5, -7, 7); e.x += clamp(tx - e.x, -1, 1) * e.t.speed * dt; const dz = HOME - e.z; e.z += clamp(dz, -1, 1) * Math.min(Math.abs(dz) * 2, e.type === 'glacier' ? 9 : 7) * dt; if (Math.abs(dz) > 1.5) smash(G, e, 2.3); }
    if (e.cd <= 0) { const plan = PLAN[e.type]; e.plan = ((e.plan ?? -1) + 1) % plan.length; e.act = plan[e.plan]; e.shots = 0; set('wind'); sfx.charge(.9 * fast); }
  } else if (e.st === 'wind') { e.aim = Math.min(1, e.aim + dt * 2); if (e.stT > .85 * fast) { set(e.act); e.mem = null; } }
  else { ACT[e.st]?.(G, e, C); e.aim = Math.max(.3, e.aim); }
  if (C.face) e.yaw += angDiff(e.yaw, Math.atan2(P.x - e.x, P.z - e.z)) * Math.min(1, dt * C.face);
  e.mv = Math.hypot(e.x - px, e.z - pz) / Math.max(dt, 1e-4); e.x = clamp(e.x, -HW + 2, HW - 2);
  if (e.y < 1 && dist < e.t.r + .6 && dist > .01) { const k = (e.t.r + .6 - dist) / dist; P.x += (P.x - e.x) * k; P.z += (P.z - e.z) * k; W.collide(P, .42); }
}
export function smash(G, e, r) { G.breakCover(e.x, e.z, r); }

const beam = (G, m, a, col, hot, reach = 1.1, w = .24) => { // a laser along the ground plane, blocked by cover
  const P = G.P, d = Math.hypot(P.x - m.x, P.z - m.z) || 1, dy = (reach - m.y) / Math.max(6, d), L = Math.hypot(1, dy), dx = Math.sin(a) / L, y = dy / L, dz = Math.cos(a) / L, end = G.world.ray(m.x, m.y, m.z, dx, y, dz, 95), ex = m.x + dx * end, ey = m.y + y * end, ez = m.z + dz * end;
  G.fx.quad(Q.BEAM, m.x + dx * end / 2, m.y + y * end / 2, m.z + dz * end / 2, hot ? w + Math.sin(G.t * 60) * .04 : .03, col, hot ? 2 : 1, dx * end, y * end, dz * end); if (!hot) return;
  G.fx.quad(Q.GLOW, m.x, m.y, m.z, 2.2, col, 1.5); G.fx.quad(Q.GLOW, ex, ey, ez, 1.1, col, 1.4); if (Math.random() < .5) G.fx.sparks(ex, ey, ez, col, 3, 6);
  const px = P.x - m.x, pz = P.z - m.z, q = px * Math.sin(a) + pz * Math.cos(a); if (q > 0 && Math.abs(px * Math.cos(a) - pz * Math.sin(a)) < .5 && G.world.sees(m.x, m.y, m.z, P.x, 1.2, P.z)) { G.hurtPlayer(20, m.x, m.z); P.inv = Math.max(P.inv, .5); }
};
const ACT = {
  /* shared */
  fan(G, e, C) { if (e.stT < .42 * C.fast) return; e.stT = 0; const g = C.gun.fan, q = g[e.shots % g.length], m = at(e, ...q), n = e.rage ? 7 : 5, a0 = Math.atan2(C.P.x - m.x, C.P.z - m.z), D = Math.hypot(C.P.x - m.x, C.P.z - m.z); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .1; G.bolt(e, m.x, m.y, m.z, m.x + Math.sin(a) * D, 1.3, m.z + Math.cos(a) * D, 17, { size: .46 }); } e.rig.nodes[q[0]].userData.kick = 1; G.fx.add({ t: Q.SPARK, ...m, size: 2, color: C.col, life: .1 }); sfx.enemyShot(); sfx.boom(.4); if (++e.shots >= (e.rage ? 6 : 4)) C.done(1.5); },
  missiles(G, e, C) { if (e.stT < .2) return; e.stT = 0; const g = C.gun.pods, m = at(e, ...g[e.shots % g.length]); G.bolts.push({ ...m, vx: rnd(-5, 5), vy: rnd(5, 8), vz: rnd(3, 8), dmg: 13, life: 7, color: C.col, size: .4, hp: 1, home: 2.6, t: 0 }); sfx.leap(); if (++e.shots >= (e.rage ? 9 : 6)) C.done(2.4); },
  stomp(G, e, C) { if (e.stT < .75 * C.fast) return; e.stT = 0; G.ring(e.x, e.z, 1.5, 15, 70, 16, C.col); G.shake = .42; sfx.stomp(); G.dust(e.x, e.z, 10); if (++e.shots >= (e.rage ? 4 : 3)) C.done(1.5); },
  sweep(G, e, C) { const M = e.mem ??= { a: Math.atan2(C.P.x - e.x, C.P.z - e.z), d: Math.random() < .5 ? 1 : -1 }, k = clamp((e.stT - .7) / (2.6 * C.fast), 0, 1); C.face = 0; const a = M.a + M.d * lerp(-.62, .62, k); e.yaw += angDiff(e.yaw, a) * Math.min(1, C.dt * 8); beam(G, at(e, ...C.gun.core), a, C.col, e.stT > .7); if (k >= 1) C.done(1.7); },
  summon(G, e, C) { const kinds = { warden: ['hound', 'trooper', 'drone'], smelter: ['bomber', 'bomber', 'trooper'], glacier: ['hound', 'hound', 'drone'], overlord: ['drone', 'trooper', 'bomber', 'hound'], leviathan: ['drone', 'phantom', 'guard', 'trooper'] }[e.type]; for (let i = 0; i < 2 + (e.rage ? 1 : 0) + Math.min(2, G.sector / 3 | 0); i++) { const [x, z] = C.W.freeSpot(C.P.x, C.P.z, 9, 18, .7); G.spawn(pick(kinds), x, z); } C.done(2.6); },
  /* Smelter */
  slag(G, e, C) { if (e.stT < .26) return; e.stT = 0; const m = at(e, 'armUL', 0, .85, 1.8), P = C.P, f = e.shots % 3; e.rig.nodes.armUL.userData.kick = 1; G.lob(m, clamp(P.x + (f ? P.vx * .9 + rnd(-3.4, 3.4) : 0), -HW + 1, HW - 1), clamp(P.z + (f ? P.vz * .9 + rnd(-3.4, 3.4) : 0), -HL + 2, HL - 1), { T: 1.35, r: 1.9, dmg: 15, pool: 4.5, c: 0xff8a1f }); G.fx.add({ t: Q.SPARK, ...m, size: 1.8, color: 0xffa01f, life: .1 }); sfx.plasma(); sfx.boom(.35); if (++e.shots >= (e.rage ? 11 : 7)) C.done(1.8); },
  hammer(G, e, C) { C.face = e.stT < .55 * C.fast ? 3 : 0; if (e.stT < .8 * C.fast) return; e.stT = 0; const m = at(e, 'armLR', 0, 0, 1.9), a = Math.atan2(C.P.x - m.x, C.P.z - m.z), n = e.rage ? 5 : 3; for (let i = 0; i < n; i++) G.crack(m.x, m.z, a + (i - (n - 1) / 2) * .24, { v: 17, max: 62, dmg: 18, c: 0xff8a1f }); G.shake = .45; sfx.stomp(); sfx.boom(.9); G.dust(m.x, m.z, 9); G.fx.boom(m.x, .4, m.z, 0xff8a1f, 1.3); if (++e.shots >= (e.rage ? 4 : 3)) C.done(1.6); },
  charge(G, e, C) { // lines up, rams down the street through any cover, then sits stunned with the furnace open
    const M = e.mem ??= { ph: 0, t: 0 }, P = C.P; M.t += C.dt; if (M.ph === 0) { C.face = 5; M.a = Math.atan2(P.x - e.x, P.z - e.z); const L = 46; for (const s of [-1, 1]) G.fx.quad(Q.BEAM, e.x + Math.sin(M.a) * L / 2 + Math.cos(M.a) * 1.9 * s, .06, e.z + Math.cos(M.a) * L / 2 - Math.sin(M.a) * 1.9 * s, .07, C.col, .5 + M.t, Math.sin(M.a) * L, 0, Math.cos(M.a) * L); if (Math.random() < .5) G.dust(e.x, e.z, 1); if (M.t > .95) { M.ph = 1; M.t = 0; M.hit = false; M.end = clamp(P.z + 5, HOME, HL - 5); sfx.boom(1); sfx.dash(); } }
    else if (M.ph === 1) { C.face = 0; const sp = 21; e.x += Math.sin(M.a) * sp * C.dt; e.z += Math.cos(M.a) * sp * C.dt; smash(G, e, 2.5); G.shake = Math.max(G.shake, .14); if (Math.random() < .8) G.dust(e.x, e.z, 1); if (!M.hit && C.dist < 3 && P.inv <= 0) { M.hit = true; G.hurtPlayer(26, e.x, e.z); P.vx = Math.cos(M.a) * 14; } if (e.z > M.end || M.t > 3.2 || Math.abs(e.x) > HW - 2.1) { M.ph = 2; M.t = 0; G.shake = .4; sfx.stomp(); } }
    else { C.face = 1.2; e.open = 1; if (Math.random() < .3) G.fx.add({ t: Q.SMOKE, x: e.x + rnd(-1, 1), y: 4, z: e.z + rnd(-1, 1), vy: 2, size: .5, grow: 1, color: 0x2a2833, life: 1 }); if (M.t > (e.rage ? 1.7 : 2.4)) { e.open = 0; C.done(1.6); } }
  },
  /* Glacier */
  shards(G, e, C) { if (e.stT < .5 * C.fast) return; e.stT = 0; const m = at(e, 'hips', 0, 1.4, .4), n = e.rage ? 13 : 10, a0 = Math.atan2(C.P.x - m.x, C.P.z - m.z) + (e.shots % 2 ? .055 : 0), D = Math.max(8, C.dist); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .115; G.bolt(e, m.x, m.y, m.z, m.x + Math.sin(a) * D, 1.25, m.z + Math.cos(a) * D, 15.5, { size: .34, ice: 1 }); } G.fx.add({ t: Q.RING, ...m, size: .6, grow: 8, color: C.col, life: .3, a: 1.2 }); sfx.lancer(); if (++e.shots >= (e.rage ? 6 : 4)) C.done(1.5); },
  pounce(G, e, C) { // jumps onto the player; the ground marker shows where
    const M = e.mem ??= { ph: 0, t: 0, n: 0 }, P = C.P; M.t += C.dt; C.face = 4; if (M.ph === 0) { if (M.t > .42 * C.fast) { M.ph = 1; M.t = 0; M.x0 = e.x; M.z0 = e.z; const last = M.n >= (e.rage ? 3 : 2); M.x = last ? 0 : clamp(P.x, -HW + 3, HW - 3); M.z = last ? HOME : clamp(P.z, HOME, HL - 5); M.back = last; M.T = last ? 1.1 : 1.05 * C.fast + .15; if (!last) G.zones.push({ x: M.x, z: M.z, r: 3, t: M.T, T: M.T, dmg: 24, c: C.col, quiet: true }); sfx.leap(); G.dust(e.x, e.z, 5); } }
    else { const k = clamp(M.t / M.T, 0, 1); e.x = lerp(M.x0, M.x, k); e.z = lerp(M.z0, M.z, k); e.y = Math.sin(k * Math.PI) * 8; if (k >= 1) { e.y = 0; smash(G, e, 2.6); G.shake = .45; sfx.stomp(); G.dust(e.x, e.z, 12); if (M.back) return C.done(1.4); G.ring(e.x, e.z, 2, 12, e.rage ? 20 : 13, 14, C.col); G.fx.boom(e.x, .5, e.z, C.col, 1.4); M.ph = 0; M.t = -.35; M.n++; } }
  },
  spikes(G, e, C) { C.face = 3; if (e.stT < .55 * C.fast) return; e.stT = 0; const a = Math.atan2(C.P.x - e.x, C.P.z - e.z), n = e.shots % 2 ? 4 : 3; for (let i = 0; i < n; i++) G.crack(e.x, e.z, a + (i - (n - 1) / 2) * .2, { v: 19, max: 64, dmg: 16, c: 0x8fe8ff, ice: 1 }); sfx.stomp(); G.shake = .3; if (++e.shots >= (e.rage ? 7 : 4)) C.done(1.5); },
  /* Overlord */
  blink(G, e, C) { // vanishes and comes back closer
    const M = e.mem ??= { ph: 0 }; if (M.ph === 0) { e.spawnT = clamp(1 - e.stT / .45, .02, 1); if (e.stT > .5) { M.ph = 1; const d = C.P.z > -10 ? -1 : -.6; e.away = true; e.x = clamp(C.P.x * .3 + rnd(-3, 3), -6, 6); e.z = clamp(C.P.z + d * rnd(13, 17), HOME, HL - 10); G.fx.add({ t: Q.RING, x: e.x, y: 4, z: e.z, size: 5, grow: -7, color: C.col, life: .6, a: 1.4 }); sfx.warp(); } } else { e.spawnT = clamp((e.stT - .5) / .5, .02, 1); if (e.stT > 1.05) { e.spawnT = 1; C.done(.35); } }
  },
  wheel(G, e, C) { // turning spokes of light: keep walking with them, use cover, or dash through
    const n = e.rage ? 4 : 3, T0 = .95, D = 6.2, M = e.mem ??= { a: Math.atan2(C.P.x - e.x, C.P.z - e.z) + Math.PI / n, d: Math.random() < .5 ? 1 : -1 }; C.face = .6; const hot = e.stT > T0; if (hot) M.a += M.d * C.dt * (e.rage ? .74 : .56); const m = { x: e.x, y: 1.25, z: e.z }; for (let i = 0; i < n; i++) beam(G, m, M.a + i * TAU / n, C.col, hot, 1.15, .2); G.fx.quad(Q.BEAM, e.x, 2.4, e.z, hot ? .5 : .08, C.col, hot ? 1.6 : .8, 0, 3.4, 0); if (e.stT > T0 + D) C.done(1.4); },
  meteor(G, e, C) { if (e.stT < .24 * C.fast) return; e.stT = 0; const P = C.P, f = e.shots % 3 === 0, x = clamp(P.x + (f ? P.vx * .5 : rnd(-6, 6)), -HW + 1, HW - 1), z = clamp(P.z + (f ? P.vz * .5 : rnd(-7, 5)), -HL + 2, HL - 1); G.lob({ x: x + rnd(-9, 9), y: 34, z: z - 16 }, x, z, { T: 1.25, r: 2.3, dmg: 20, flat: true, c: 0xff5a1f, big: 1, pool: e.rage ? 1.8 : 0 }); if (e.shots % 2 === 0) sfx.throwN(); if (++e.shots >= (e.rage ? 22 : 14)) C.done(2); },
  fists(G, e, C) { // a hand hovers over the player, then drops
    const k = e.shots % 2 ? 'handL' : 'handR', M = e.mem ??= { t: 0, x: C.P.x, z: C.P.z, ph: 0 }, P = C.P; M.t += C.dt; M.k = k; const up = .75 * C.fast, lock = .42; if (M.ph === 0) { M.x = damp(M.x, clamp(P.x, -HW + 2, HW - 2), 9, C.dt); M.z = damp(M.z, clamp(P.z, -HL + 3, HL - 2), 9, C.dt); M.y = damp(M.y ?? 5, 6.2, 5, C.dt); G.fx.quad(Q.DISC, M.x, .05, M.z, 2.5, C.col, .35); if (M.t > up) { M.ph = 1; M.t = 0; G.zones.push({ x: M.x, z: M.z, r: 2.5, t: lock, T: lock, dmg: 22, c: C.col, quiet: true }); sfx.beep(); } }
    else if (M.ph === 1) { const q = M.t / lock; M.y = q < .6 ? 6.6 : lerp(6.6, .4, (q - .6) / .4); if (q >= 1) { M.y = .4; M.ph = 2; M.t = 0; G.breakCover(M.x, M.z, 1.8); G.ring(M.x, M.z, 1.5, 11, 11, 12, C.col); G.shake = .42; sfx.stomp(); G.dust(M.x, M.z, 9); G.fx.boom(M.x, .5, M.z, C.col, 1.2); } }
    else if (M.t > .4) { e.mem = null; e.stT = 0; if (++e.shots >= (e.rage ? 7 : 4)) C.done(1.6); }
  }
};

/* ---------- Leviathan: the head steers, the body follows its trail ---------- */
const GAP = 1.42;
function trail(e) { const T = e.trail ??= []; const l = T[0]; if (!l || (l.x - e.x) ** 2 + (l.y - e.y) ** 2 + (l.z - e.z) ** 2 > .05) { T.unshift({ x: e.x, y: e.y, z: e.z }); if (T.length > 120) T.length = 120; } }
function serpent(G, e, dt, dist, set) {
  const P = G.P, W = G.world, fast = e.rage ? .75 : 1, col = e.col.getHex(), t = G.t, C = { P, W, fast, col, dist, dt, set, gun: GUN.leviathan, done: cd => { set('move'); e.cd = cd * fast; e.mem = null; } };
  if (!e.hv) { e.hv = { x: 0, y: 0, z: 1 }; e.y = 4; e.trail = []; for (let i = 0; i < 110; i++) e.trail.push({ x: 0, y: 4 - Math.min(2, i * .02), z: -HL - 3 - i * .23 }); }
  let tx, ty, tz, sp = 8.5, turn = 2.6; const M = e.mem;
  if (e.intro) { const k = G.cine ? G.cine.t : 9; W.gate(smooth(0, .8, k) * .88 * (1 - smooth(3.4, 4.2, k))); tx = Math.sin(k * 1.5) * 1.8; ty = 3.6 + Math.sin(k * 2) * .8; tz = -HL + 6.8; sp = 4.2; turn = 5; if (!G.cine) { e.intro = 0; e.cd = 2; W.gate(0); } }
  else { const zc = clamp(P.z - 19, -HL + 13, 6); tx = Math.sin(t * .62) * 8; ty = 5.4 + Math.sin(t * 1.05) * 2; tz = zc + Math.cos(t * .47) * 7; }
  if (!e.intro) switch (e.st) {
    case 'move': if (e.cd <= 0) { const plan = PLAN.leviathan; e.plan = ((e.plan ?? -1) + 1) % plan.length; e.act = plan[e.plan]; e.shots = 0; e.mem = null; set('wind'); sfx.charge(.9 * fast); } break;
    case 'wind': sp = 5; e.aim = Math.min(1, e.aim + dt * 2); if (e.stT > .8 * fast) set(e.act); break;
    case 'breath': { // hovers and sweeps a beam from its mouth
      const m = M || (e.mem = { a: Math.atan2(P.x - e.x, P.z - e.z), d: Math.random() < .5 ? 1 : -1, x: e.x * .5, z: Math.min(e.z, P.z - 12) }); tx = m.x; tz = m.z; ty = 3.4; sp = 3; const k = clamp((e.stT - .9) / (2.8 * fast), 0, 1), a = m.a + m.d * lerp(-.66, .66, k); e.look = a; e.open = 1; beam(G, at(e, ...C.gun.core), a, col, e.stT > .9, 1.1, .3); if (k >= 1) { e.look = null; e.open = 0; if (e.rage && !m.two) { m.two = 1; m.d *= -1; e.stT = .5; } else C.done(1.6); } break; }
    case 'dive': { // a marked line, then a run along the street through any cover
      const m = M || (e.mem = { ph: 0, t: 0, n: 0 }); m.t += dt; if (m.ph === 0) { const zs = P.z > 0 ? -1 : 1; m.sx ??= clamp(P.x + rnd(-5, 5), -9, 9); m.sz ??= clamp(P.z + zs * 24, -HL + 4, HL - 4); tx = m.sx; tz = m.sz; ty = 6.5; sp = 15; turn = 5; const near = Math.hypot(e.x - tx, e.z - tz) < 5; if (near || m.t > 3) { m.a ??= Math.atan2(P.x + P.vx * .3 - e.x, P.z + P.vz * .3 - e.z); m.w = (m.w || 0) + dt; const L = 56; for (const q of [-1, 1]) G.fx.quad(Q.BEAM, e.x + Math.sin(m.a) * L / 2 + Math.cos(m.a) * 1.6 * q, .06, e.z + Math.cos(m.a) * L / 2 - Math.sin(m.a) * 1.6 * q, .07, col, .6 + m.w, Math.sin(m.a) * L, 0, Math.cos(m.a) * L); tx = e.x; tz = e.z; ty = 7; sp = 2; e.look = m.a; if (m.w > .85 * fast) { m.ph = 1; m.t = 0; e.look = null; m.x0 = e.x; m.z0 = e.z; m.y0 = e.y; sfx.dash(); sfx.boom(.9); } } }
      else { const v = 25, d = m.t * v; e.x = m.x0 + Math.sin(m.a) * d; e.z = m.z0 + Math.cos(m.a) * d; e.y = lerp(m.y0, 1.25, smooth(0, .32, m.t)) + smooth(1.7, 2.3, m.t) * 9; e.hv = { x: Math.sin(m.a) * v, y: m.t < .32 ? -14 : m.t > 1.7 ? 14 : 0, z: Math.cos(m.a) * v }; if (e.y < 2.4 && Math.abs(e.x) < HW && Math.abs(e.z) < HL) { G.breakCover(e.x, e.z, 1.7); G.shake = Math.max(G.shake, .16); if (Math.random() < .7) G.dust(e.x, e.z, 1); } tx = null; e.open = 1; if (m.t > 2.4 || Math.abs(e.z) > HL + 14 || Math.abs(e.x) > HW + 10) { e.open = 0; if (++m.n < (e.rage ? 2 : 1)) { m.ph = 0; m.t = 0; m.w = 0; m.sx = m.sz = m.a = undefined; } else C.done(1.8); } } break; }
    case 'coil': { // circles the player while its sides fire inwards
      const m = M || (e.mem = { a: Math.atan2(e.x - P.x, e.z - P.z), cx: clamp(P.x, -4, 4), cz: clamp(P.z, -HL + 12, HL - 12), s: 0 }); const v = 15, R = 9; m.a += v / R * dt; m.cx = damp(m.cx, clamp(P.x, -4, 4), .8, dt); m.cz = damp(m.cz, clamp(P.z, -HL + 12, HL - 12), .8, dt); tx = m.cx + Math.sin(m.a + .5) * R; tz = m.cz + Math.cos(m.a + .5) * R; ty = 2.9 + Math.sin(t * 2) * .5; sp = v * 1.15; turn = 9; if (e.stT > 1.2 && (m.s -= dt) <= 0) { m.s = .34 * fast; for (const i of [1 + (e.shots % 3), 6 + (e.shots % 3), 10 + (e.shots % 2)]) { const q = at(e, 's' + i); G.bolt(e, q.x, q.y, q.z, P.x + rnd(-.6, .6), 1.3, P.z + rnd(-.6, .6), 9.5, { size: .36 }); } e.shots++; sfx.enemyShot(); } if (e.stT > 6.2) C.done(1.8); break; }
    case 'strike': sp = 5; ty = 9; if (e.stT > .3 * fast) { e.stT = 0; const f = e.shots % 3 === 0; G.zones.push({ x: clamp(P.x + (f ? P.vx * .6 : rnd(-6, 6)), -HW + 1.5, HW - 1.5), z: clamp(P.z + (f ? P.vz * .6 : rnd(-6, 5)), -HL + 2, HL - 2), r: 2.1, t: 1.15, T: 1.15, dmg: 20, c: col, sky: 1 }); if (++e.shots >= (e.rage ? 18 : 12)) C.done(1.8); } break;
    default: ACT[e.st]?.(G, e, C);
  }
  if (tx !== null && tx !== undefined) { const dx = tx - e.x, dy = ty - e.y, dz = tz - e.z, L = Math.hypot(dx, dy, dz) || 1, v = Math.min(sp, L * 2.2 + .6), k = 1 - Math.exp(-turn * dt); e.hv.x += (dx / L * v - e.hv.x) * k; e.hv.y += (dy / L * v - e.hv.y) * k; e.hv.z += (dz / L * v - e.hv.z) * k; e.x += e.hv.x * dt; e.y += e.hv.y * dt; e.z += e.hv.z * dt; }
  if (!(e.st === 'dive' && M?.ph === 1)) { e.x = clamp(e.x, -HW + 1.5, HW - 1.5); if (!e.intro) e.z = clamp(e.z, -HL + 2, HL - 2); } e.y = Math.max(1.1, e.y);
  const want = e.look ?? (e.st === 'coil' ? Math.atan2(e.hv.x, e.hv.z) : Math.hypot(e.hv.x, e.hv.z) > 6 ? Math.atan2(e.hv.x, e.hv.z) : Math.atan2(P.x - e.x, P.z - e.z)); e.yaw += angDiff(e.yaw, want) * Math.min(1, dt * 7); trail(e); e.mv = 1;
  if (P.inv <= 0 && !e.intro) for (const h of e.hits || []) if (h.y < 2.6 && (h.x - P.x) ** 2 + (h.z - P.z) ** 2 < (h.r + .35) ** 2) { G.hurtPlayer(e.st === 'dive' ? 24 : 10, h.x, h.z); P.inv = Math.max(P.inv, .8); break; }
}
function serpentPose(G, e, dt) {
  const N = e.rig.nodes, R = e.rig.root, show = G.mode === 'menu'; if (show || !e.trail) { e.trail = []; for (let i = 0; i < 110; i++) { const s = i * .23, a = s * .42 - G.t * .5; e.trail.push({ x: e.x + Math.sin(a) * (1.1 + s * .14) - Math.sin(-G.t * .5) * 1.1, y: e.y + Math.sin(a * .8 + 1) * .8 - Math.sin(-G.t * .4 + 1) * .8 + Math.max(0, s - 8) * .12, z: e.z - s * .62 }); } }
  R.position.set(0, 0, 0); R.rotation.set(0, 0, 0); const T = e.trail; N.hips.position.set(e.x, e.y, e.z); N.hips.rotation.order = 'YXZ'; const pit = show ? .05 : clamp(-Math.atan2(e.hv?.y || 0, Math.hypot(e.hv?.x || 0, e.hv?.z || 1)), -.9, .9) * (e.look != null ? 0 : 1) + (e.look != null ? .12 : 0); e.pit = damp(e.pit || 0, pit, 6, dt || .1); N.hips.rotation.set(e.pit - e.hurt * .03, e.yaw, Math.sin(G.t * 1.7) * .08); e.jaw = damp(e.jaw || 0, e.open ? .62 : .12 + Math.sin(G.t * 3) * .06, 8, dt || .1); N.jaw.rotation.x = e.jaw;
  let j = 0, acc = 0, px = e.x, py = e.y, pz = e.z, need = GAP * .95, lx = e.x, ly = e.y, lz = e.z; for (let i = 0; i < 14; i++) { while (j < T.length) { const q = T[j], d = Math.hypot(q.x - px, q.y - py, q.z - pz); if (acc + d >= need) { const k = d > 1e-6 ? (need - acc) / d : 0; px += (q.x - px) * k; py += (q.y - py) * k; pz += (q.z - pz) * k; acc = 0; break; } acc += d; px = q.x; py = q.y; pz = q.z; j++; } need = GAP; const S = N['s' + i]; S.position.set(px, py, pz); if (Math.hypot(lx - px, ly - py, lz - pz) > .01) S.lookAt(lx, ly, lz); const w = i > 8 ? 1 - (i - 8) * .09 : i === 0 ? .92 : 1; S.scale.setScalar(w); lx = px; ly = py; lz = pz; }
}

/* ---------- animation ---------- */
export function bossPose(G, e, dt) {
  if (e.type === 'leviathan') return serpentPose(G, e, dt);
  const N = e.rig.nodes, t = G.t, h = e.hurt, k = clamp(e.mv / (e.t.speed || 1), 0, 1.3), ph = e.ph, s = Math.sin(ph), c = Math.cos(ph), br = Math.sin(t * 2), kick = (n, f) => { const u = N[n].userData; u.kick = Math.max(0, (u.kick || 0) - dt * 4); return f(u.kick); }, wind = e.st === 'wind' ? Math.min(1, e.stT * 1.6) : 0;
  e.ph += dt * (e.type === 'glacier' ? 7.5 : 2.4) * (k > .06 ? Math.max(.4, k) : 0);
  const step = () => { if (e.mv > .4 && Math.sign(s) !== e.foot) { e.foot = Math.sign(s); if (!G.cine || e.z > -HL - 2) { sfx.step(); G.shake = Math.max(G.shake, .06); } } };
  if (e.type === 'warden') {
    const A = .42 * k, st = e.st === 'stomp' ? Math.max(0, Math.sin(clamp(e.stT / .75, 0, 1) * Math.PI)) : 0; N.legUL.rotation.x = -s * A - .35; N.legLL.rotation.x = .62 + Math.max(0, c) * .5 * k; N.legUR.rotation.x = s * A - .35 - st * .9; N.legLR.rotation.x = .62 + Math.max(0, -c) * .5 * k + st * .8; N.hips.position.y = 2.68 + Math.abs(c) * .12 * k + st * .2; N.hips.rotation.z = s * .045 * k; N.torso.rotation.set(.05 - h * .015 - wind * .08, Math.sin(t * .7) * .06, 0);
    for (const [n, sg] of [['armUL', -1], ['armUR', 1]]) kick(n, u => { N[n].rotation.set(-.08 + br * .02 - u * .12, 0, sg * .1); N[n].position.z = -u * .4; }); N.podL.rotation.x = N.podR.rotation.x = e.act === 'missiles' && e.st !== 'move' ? -.35 : 0; N.head.rotation.x = .15 + br * .02; step();
  } else if (e.type === 'smelter') {
    const open = e.open || (e.st !== 'move' && e.act === 'slag') ? 1 : wind * .6, sw = e.st === 'hammer' ? smooth(0, .45, e.stT) - smooth(.62 * (e.rage ? .7 : 1), .8 * (e.rage ? .7 : 1), e.stT) : wind * (e.act === 'hammer' ? 1 : 0); e.jaw = damp(e.jaw || 0, open, 7, dt); N.jaw.rotation.x = e.jaw * 1.75; N.hips.position.y = Math.sin(t * 30) * .012 + (e.st === 'charge' ? Math.sin(t * 60) * .03 : 0); N.torso.rotation.set(-h * .015 - sw * .1, Math.sin(t * .8) * .05, Math.sin(t * 17) * .006); N.torso.position.y = 1.7 + br * .02;
    kick('armUL', u => { N.armUL.rotation.x = -.12 + u * .3 - (e.act === 'slag' && e.st !== 'move' ? .3 : 0); N.armUL.position.z = -u * .35; }); N.armUR.rotation.x = -.35 - sw * 2.1; N.armLR.rotation.x = .25 - sw * .55; N.head.rotation.y = Math.sin(t * .9) * .15; if (Math.random() < .3 && dt > 0) for (const q of [-1, 1]) { const m = at(e, 'torso', q * .75, 3.9, -.75); G.fx.add({ t: Q.SMOKE, ...m, vy: 1.8, vx: rnd(-.3, .3), size: .22, grow: .9, color: 0x25222a, life: 1.1, a: .7 }); }
  } else if (e.type === 'glacier') {
    const air = e.y > .05, cr = e.st === 'pounce' && !air ? .55 : wind * .25; N.hips.position.y = damp(N.hips.position.y, 2.15 - cr + br * .05, 12, dt); N.hips.rotation.set(-h * .012 + (e.st === 'shards' ? -.12 : 0) + (air ? -.12 : 0), 0, s * .02 * k); N.head.rotation.set(.12 + br * .03, Math.sin(t * .8) * .08, 0);
    for (let i = 0; i < 6; i++) { const L = i < 3 ? 1 : -1, j = i % 3, p = ph + ((i + (i / 3 | 0)) % 2) * Math.PI, lift = Math.max(0, Math.cos(p)) * k, sw = Math.sin(p) * .3 * k, fan = (1 - j) * .55; N['l' + i].rotation.set(0, (L > 0 ? 0 : Math.PI) - L * fan - sw, .42 + lift * .35 + (air ? .5 : 0) + cr * .45); N['k' + i].rotation.set(0, 0, -.42 + .12 - lift * .15 - cr * .35 - (air ? .1 : 0)); } if (e.mv > 1 && !air && Math.sign(s) !== e.foot) { e.foot = Math.sign(s); sfx.step(); }
  } else {
    N.hips.position.y = 4.2 + Math.sin(t * 1.3) * .28; N.hips.rotation.set(.06 - h * .012 - wind * .08, 0, Math.sin(t * .9) * .03); N.head.rotation.set(.18 + br * .03, 0, 0); N.halo.rotation.z += dt * (e.st === 'wheel' ? 2.6 : e.rage ? 1 : .45); const M = e.st === 'fists' ? e.mem : null;
    for (const [n, sg] of [['handL', -1], ['handR', 1]]) { const H = N[n]; if (M && M.k === n && M.y !== undefined) { v.set(M.x, M.y, M.z); N.hips.updateWorldMatrix(true, false); N.hips.worldToLocal(v); H.position.lerp(v, 1 - Math.exp(-dt * (M.ph === 0 ? 7 : 40))); H.rotation.x = damp(H.rotation.x, 0, 8, dt); } else { const w = e.st === 'wheel' || e.st === 'meteor' ? 1 : wind; v.set(sg * (3 + w * .5), -.5 + Math.sin(t * 1.6 + sg) * .25 + w * 1.9, 1.2 - w * .6); H.position.lerp(v, 1 - Math.exp(-dt * 5)); H.rotation.x = damp(H.rotation.x, -w * 1.1, 5, dt); H.rotation.z = damp(H.rotation.z, sg * -.15, 5, dt); kick(n, u => { H.position.z -= u * .06; }); } }
  }
}
