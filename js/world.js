// Sectors: street, buildings, signs, cover, sky and weather. Built from a seed, with neon light baked into the walls.
import * as T from '../vendor/three.min.js';
import { Geo, S } from './models.js';
import { hardMat, U, Q } from './gfx.js';
import { liteHard, liteWall, liteFloor, liteTheme, slices, glowOnly } from './lite.js';
import { rng, rnd, clamp, TAU } from './core.js';

export const HW = 13, HL = 42;
export const THEMES = [
  { name: 'NEON DISTRICT', boss: 'WARDEN', bossCol: 0xff3d6e, sky: [0x04040f, 0x120e30, 0x4a1a52], glowSky: 0xd8487a, fog: 0x161230, dens: .0165, hemi: [0x6a78d8, 0x24121f, .8], sun: [0xa8c0ff, 1.3, [14, 30, 10]], neon: [0xff2f6d, 0x26d9ff, 0xffb02e, 0x9a5bff], wall: 0x2c2c44, prop: 0x59607c, floor: 'road', puddle: .62, weather: 'rain', moon: 0xffd9c4, tint: [1.0, 1.0, 1.03], shade: [.004, .004, .026], expo: 1.12, lit: ['#ffce8a', '#7fe0ff', '#ff7fae', '#ffe9c9'], words: ['BARAL TECH', 'NOODLE', 'HOTEL', 'ARCADE', '24H', 'VOLT', 'SECTOR 1', 'KARAOKE', 'CHAI', 'REPAIR', 'BYTE BAR', 'OPEN'] },
  { name: 'TOXIC FOUNDRY', boss: 'SMELTER', bossCol: 0xff8420, sky: [0x06100a, 0x1a2a12, 0x8a6a16], glowSky: 0xffa21f, fog: 0x1b2416, dens: .019, hemi: [0xa8c090, 0x33240f, .9], sun: [0xffd9a0, 1.4, [-16, 26, 8]], neon: [0xffa01f, 0xa8ff2e, 0xff5a1f, 0x2effb0], wall: 0x3a3426, prop: 0x6e6650, floor: 'plate', puddle: .5, weather: 'spores', moon: 0xffc46a, tint: [1.02, 1.01, .96], shade: [.006, .014, .012], expo: 1.1, lit: ['#ffb347', '#ffdf80', '#c6ff6a', '#ff8a3c'], words: ['DANGER', 'SMELTER 4', 'BARAL TECH', 'HOT METAL', 'TOXIC', 'NO ENTRY', 'SECTOR 2', 'COOLANT', 'LOADING', 'BAY 07', 'ACID', 'HARD HAT'] },
  { name: 'FROST STATION', boss: 'GLACIER', bossCol: 0x5ad7ff, sky: [0x04101f, 0x123a5c, 0x7fc0d8], glowSky: 0x8fe8ff, fog: 0x2a4a63, dens: .0185, hemi: [0xbfe6ff, 0x2a4a66, 1.35], sun: [0xe6f4ff, 1.7, [10, 28, -14]], neon: [0x4fdcff, 0xf2fbff, 0xff6a3d, 0x4f8dff], wall: 0x4a5a70, prop: 0x8a9ab2, floor: 'ice', puddle: .8, weather: 'snow', bake: .55, moon: 0xe8fbff, tint: [.95, 1.01, 1.07], shade: [.0, .012, .028], expo: 1.02, lit: ['#cfefff', '#ffd9a0', '#8fdcff', '#ffffff'], words: ['OUTPOST 9', 'BARAL TECH', 'CRYO LAB', 'FUEL', 'AIRLOCK', 'WARM ROOM', 'SECTOR 3', 'THIN ICE', 'RADIO', 'DOCK B', 'MED BAY', '-40 C'] },
  { name: 'CRIMSON CORE', boss: 'OVERLORD', bossCol: 0xffb52e, sky: [0x07030a, 0x2a0714, 0xb8301a], glowSky: 0xff5a1f, fog: 0x260b12, dens: .017, hemi: [0xc09aa0, 0x221018, .85], sun: [0xffb08a, 1.6, [-10, 22, -20]], neon: [0xff3b1f, 0xffc02e, 0xff1f5a, 0xffffff], wall: 0x2e1c22, prop: 0x5c4650, floor: 'basalt', puddle: .7, weather: 'embers', moon: 0xff7a3d, tint: [1.03, .99, .98], shade: [.012, .002, .018], expo: 1.1, lit: ['#ff7a3d', '#ffd08a', '#ff3d5a', '#ffb070'], words: ['CORE', 'BARAL TECH', 'MELTDOWN', 'OVERRIDE', 'REACTOR', 'NO EXIT', 'SECTOR 4', 'ZERO DAY', 'PURGE', 'GATE X', 'HEAT SINK', 'LAST STOP'] },
  { name: 'HALO STATION', boss: 'LEVIATHAN', bossCol: 0x3dffc8, sky: [0x010108, 0x05061a, 0x141a44], glowSky: 0x6a7cff, fog: 0x0b0d26, dens: .0125, hemi: [0xaeb8ff, 0x1a1438, .95], sun: [0xf4f0ff, 2, [12, 24, -12]], neon: [0x8a5bff, 0x2ef2c8, 0xffffff, 0xff4fa3], bake: .8, wall: 0x565b7a, prop: 0x8f95b4, floor: 'deck', puddle: .74, weather: 'dust', moon: 0xffffff, tint: [.98, 1, 1.05], shade: [.006, .002, .03], expo: 1.1, tall: [11, 21], lit: ['#bfc8ff', '#8affe0', '#ffd9f0', '#ffffff'], words: ['AIRLOCK', 'ZERO G', 'BARAL TECH', 'HANGAR', 'ORBIT', 'OXYGEN', 'SECTOR 5', 'LAST LIGHT', 'EARTH VIEW', 'NO SOUND', 'DOCK 01', 'CREW ONLY'] }
];

export const SECTORS = THEMES.length;

const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
function texture(c, o = {}) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; if (o.srgb !== false) t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.aniso ?? 4; return t; }
const css = h => '#' + (h >>> 0).toString(16).padStart(6, '0');

let noiseTex;
export function getNoise() { // smooth noise that repeats without a seam
  if (noiseTex) return noiseTex; const N = 128, r = rng(7), d = new Uint8Array(N * N * 4), oct = [[4, .5], [8, .27], [16, .15], [32, .08]].map(([n, a]) => ({ n, a, g: Array.from({ length: n * n }, () => r()) }));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const { n, a, g } of oct) { const fx = x / N * n, fy = y / N * n, ix = fx | 0, iy = fy | 0, u = fx - ix, w = fy - iy, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w), G = (i, j) => g[(j % n) * n + i % n]; s += a * ((G(ix, iy) * (1 - su) + G(ix + 1, iy) * su) * (1 - sw) + (G(ix, iy + 1) * (1 - su) + G(ix + 1, iy + 1) * su) * sw); } const i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = s * 255; d[i + 3] = 255; }
  noiseTex = new T.DataTexture(d, N, N, T.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping; noiseTex.magFilter = T.LinearFilter; noiseTex.minFilter = T.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true; return noiseTex;
}

function windowTex(th, r) {
  const lit = canvas(512, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); });
  const alb = canvas(512, 512, (g) => {
    g.fillStyle = '#8f8f99'; g.fillRect(0, 0, 512, 512); const L = lit.getContext('2d');
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r(.06)})`; g.fillRect(r(512), r(512), r(2, 22), r(1, 5)); }
    for (let i = 0; i < 8; i++) { g.fillStyle = '#5d5d68'; g.fillRect(0, i * 64 + 58, 512, 6); g.fillStyle = '#b5b5c0'; g.fillRect(0, i * 64 + 56, 512, 2); }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const X = x * 64 + 9, Y = y * 64 + 8, w = 46, h = 42; g.fillStyle = '#3a3a45'; g.fillRect(X - 3, Y - 3, w + 6, h + 6); g.fillStyle = '#0c0e18'; g.fillRect(X, Y, w, h);
      if (r() < .42) { const c = r.pick(th.lit), a = r(.35, 1); const gr = L.createLinearGradient(0, Y, 0, Y + h); gr.addColorStop(0, c); gr.addColorStop(1, '#000'); L.globalAlpha = a; L.fillStyle = gr; L.fillRect(X, Y, w, h); L.globalAlpha = a * .5; L.fillStyle = c; L.fillRect(X, Y, w, h);
        L.globalAlpha = 1; L.fillStyle = '#000'; if (r() < .5) for (let k = 0; k < 6; k++) L.fillRect(X, Y + r(h * .7) | 0, w, 2); if (r() < .35) L.fillRect(X + r(8, 28), Y + 14, 9, h); L.fillRect(X + w / 2 - 1, Y, 3, h); }
      g.fillStyle = '#33333d'; g.fillRect(X + w / 2 - 1, Y, 3, h);
    }
  });
  return [texture(alb), texture(lit)];
}

/* sign atlas: 6 upright signs, 6 wide ones, and two tall billboards */
function signAtlas(th, r) {
  const cells = []; const c = canvas(1024, 1024, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
    const neon = th.neon.map(css);
    for (let i = 0; i < 6; i++) { // upright, letters stacked
      const x = i * 80, w = 76, h = 470, k = neon[i % 4], word = th.words[i]; cells.push({ kind: 'v', u: x, v: 0, w, h, color: th.neon[i % 4] });
      const solid = i % 3 === 1; g.fillStyle = solid ? k : '#0a0a12'; g.fillRect(x + 2, 2, w - 4, h - 4); g.strokeStyle = solid ? '#fff' : k; g.lineWidth = 4; g.strokeRect(x + 7, 7, w - 14, h - 14);
      const n = word.length, step = Math.min(62, (h - 40) / n); g.font = `800 ${Math.min(54, step * .92) | 0}px Tektur, sans-serif`; for (let j = 0; j < n; j++) { g.fillStyle = solid ? '#0a0a12' : '#fff'; if (!solid) { g.shadowColor = k; g.shadowBlur = 16; } g.fillText(word[j], x + w / 2, h / 2 + (j - (n - 1) / 2) * step); } g.shadowBlur = 0;
    }
    for (let i = 0; i < 6; i++) { // wide
      const x = 490, y = i * 78, w = 530, h = 74, k = neon[(i + 1) % 4], word = th.words[6 + i]; cells.push({ kind: 'h', u: x, v: y, w, h, color: th.neon[(i + 1) % 4] });
      const solid = i % 2; g.fillStyle = solid ? k : '#0a0a12'; g.fillRect(x + 2, y + 2, w - 4, h - 4); g.strokeStyle = k; g.lineWidth = 4; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.font = '800 48px Tektur, sans-serif'; g.fillStyle = solid ? '#0a0a12' : '#fff'; if (!solid) { g.shadowColor = k; g.shadowBlur = 18; } g.fillText(word, x + w / 2, y + h / 2 + 3, w - 60); g.shadowBlur = 0;
      if (solid) { g.fillStyle = '#0a0a12'; for (let q = 0; q < 4; q++) { g.fillRect(x + 14 + q * 8, y + 14, 4, h - 28); g.fillRect(x + w - 18 - q * 8, y + 14, 4, h - 28); } }
    }
    for (let i = 0; i < 2; i++) { // tall billboards
      const x = i * 512, y = 480, w = 508, h = 540, a = neon[i ? 1 : 0], b = neon[i ? 3 : 2]; cells.push({ kind: 'b', u: x, v: y, w, h, color: th.neon[i ? 1 : 0] }); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, i ? '#04040a' : a); gr.addColorStop(1, i ? a : '#0a0410'); g.fillStyle = gr; g.fillRect(x, y, w, h); const cx = x + w / 2;
      if (!i) { g.strokeStyle = '#fff'; for (let q = 0; q < 6; q++) { g.globalAlpha = 1 - q * .15; g.lineWidth = 10 - q; g.beginPath(); g.arc(cx, y + 200, 40 + q * 26, r(TAU), r(TAU) + 3.4); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, y + 200, 28, 0, 7); g.fill(); g.font = '800 74px Tektur, sans-serif'; g.fillText('BARAL', cx, y + 410); g.fillStyle = b; g.fillText('TECH', cx, y + 482); }
      else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - 130, y + 90); g.lineTo(cx + 130, y + 90); g.lineTo(cx + 160, y + 230); g.lineTo(cx + 90, y + 330); g.lineTo(cx - 90, y + 330); g.lineTo(cx - 160, y + 230); g.fill(); g.fillStyle = '#05050c'; g.fillRect(cx - 130, y + 170, 260, 54); g.fillStyle = b; g.fillRect(cx - 110, y + 188, 220, 18); g.fillStyle = '#05050c'; for (let q = 0; q < 5; q++) g.fillRect(cx - 52 + q * 24, y + 270, 10, 44); g.fillStyle = '#fff'; g.font = '800 58px Tektur, sans-serif'; g.fillText('THEY SEE', cx, y + 402); g.fillText('YOU', cx, y + 466); }
      g.fillStyle = 'rgba(0,0,0,.2)'; for (let q = 0; q < h; q += 6) g.fillRect(x, y + q, w, 2); g.restore();
    }
  }); return [texture(c, { clamp: true, aniso: 8 }), cells];
}

function floorTex(kind, th, r) {
  return texture(canvas(512, 512, (g, W) => {
    const speck = (n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${r(a)})`; g.fillRect(r(W), r(W), r(1, 3), r(1, 3)); } };
    if (kind === 'road') { g.fillStyle = '#41424e'; g.fillRect(0, 0, W, W); speck(9000, .13); g.strokeStyle = '#1b1c25'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = r(W), y = r(W); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) g.lineTo(x += r(-34, 34), y += r(6, 38)); g.stroke(); } g.fillStyle = '#34353f'; g.fillRect(60, 330, 120, 90); g.strokeStyle = '#22232c'; g.strokeRect(60, 330, 120, 90); }
    else if (kind === 'plate') { g.fillStyle = '#4c483c'; g.fillRect(0, 0, W, W); speck(5000, .12); for (let y = 0; y < W; y += 16) for (let x = 0; x < W; x += 16) { g.save(); g.translate(x + 8, y + 8); g.rotate((x + y) / 16 % 2 ? .8 : -.8); g.fillStyle = '#6a6552'; g.fillRect(-5, -1.5, 10, 3); g.restore(); } g.strokeStyle = '#1e1c14'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 0, 256, 256); g.strokeRect(0, 256, 256, 256); g.strokeRect(256, 256, 256, 256); g.fillStyle = '#8a8468'; for (const x of [14, 242, 270, 498]) for (const y of [14, 242, 270, 498]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }
    else if (kind === 'ice') { g.fillStyle = '#7f9cb4'; g.fillRect(0, 0, W, W); for (let i = 0; i < 26; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 70); gr.addColorStop(0, 'rgba(240,250,255,.35)'); gr.addColorStop(1, 'rgba(240,250,255,0)'); g.save(); g.translate(r(W), r(W)); g.fillStyle = gr; g.fillRect(-70, -70, 140, 140); g.restore(); } g.strokeStyle = 'rgba(235,248,255,.6)'; for (let i = 0; i < 16; i++) { let x = r(W), y = r(W); g.lineWidth = r(.6, 2.4); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) g.lineTo(x += r(-60, 60), y += r(-60, 60)); g.stroke(); } speck(1500, .2); }
    else if (kind === 'deck') { g.fillStyle = '#4b4f6a'; g.fillRect(0, 0, W, W); speck(3500, .08); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const a = 34 + (x * 7 + y * 5) % 4 * 5; g.fillStyle = `rgb(${a + 34},${a + 37},${a + 62})`; g.fillRect(x * 128 + 4, y * 128 + 4, 120, 120); g.fillStyle = '#23253a'; for (const [q, w] of [[14, 14], [106, 14], [14, 106], [106, 106]]) { g.beginPath(); g.arc(x * 128 + q + 4, y * 128 + w + 4, 3, 0, 7); g.fill(); } if ((x + y) % 3 === 0) for (let k = 0; k < 5; k++) g.fillRect(x * 128 + 34, y * 128 + 34 + k * 14, 60, 6); } }
    else { g.fillStyle = '#33282c'; g.fillRect(0, 0, W, W); speck(6000, .12); g.strokeStyle = '#0c0607'; g.lineWidth = 7; const s = 64; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const cx = x * s + (y % 2) * s / 2, cy = y * s * .889; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k * TAU / 6 + TAU / 12; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * s * .57, cy + Math.sin(a) * s * .57); } g.stroke(); } }
  }), { aniso: 8 });
}

const VS_FOG = 'varying float vF; uniform float dens;', FOGV = 'float fz = length(mv.xyz)*dens; vF = 1.-exp(-fz*fz);';

export class World {
  constructor(gfx) { this.gfx = gfx; this.group = null; this.colliders = []; this.lights = []; }

  bake(geo, ao = true) {
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, out = new Float32Array(P.length), bk = []; for (let i = 0; i < 40; i++) { const z = -80 + i * 4 + 2; bk.push(this.lights.filter(l => Math.abs(l.z - z) < Math.sqrt(l.r2) + 2)); }
    for (let i = 0; i < P.length; i += 3) { let r = 0, g = 0, b = 0; const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2], L = bk[clamp((z + 80) / 4 | 0, 0, 39)];
      for (const l of L) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r2) continue; const d = Math.sqrt(d2) || 1, nl = (nx * dx + ny * dy + nz * dz) / d, k = l.i * Math.max(0, nl * .8 + .2) / (1 + d2 * .22) * (1 - d2 / l.r2); r += l.c.r * k; g += l.c.g * k; b += l.c.b * k; }
      const a = ao ? clamp(.45 + y * .3, .45, 1) : 1; out[i] = r * a; out[i + 1] = g * a; out[i + 2] = b * a; }
    geo.setAttribute('aLight', new T.BufferAttribute(out, 3)); return geo;
  }
  light(x, y, z, color, i = 6, r = 13) { this.lights.push({ x, y, z, c: new T.Color(color), i: i * (this.theme.bake || 1), r2: r * r }); }
  solid(x, z, w, d, h) { this.colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h }); }

  load(index, lap = 0) {
    const th = this.theme = THEMES[index % THEMES.length], r = this.r = rng(101 + index * 37 + lap * 991), { scene, gunScene, r: R } = this.gfx;
    if (this.group) { scene.remove(this.group); const seen = new Set(); this.group.traverse(o => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } if (o.material) { for (const k of ['map', 'emissiveMap']) o.material[k]?.dispose(); o.material.uniforms?.t?.value?.dispose?.(); } }); for (const m of this.mats) { for (const k of ['map', 'emissiveMap']) if (m !== this.doorMat) m[k]?.dispose(); (this.oldMats ??= new Set()).add(m); } this.oldAge = 0; this.sun?.dispose(); this.env?.dispose(); this.env = null; scene.environment = gunScene.environment = null; }
    this.mats = [];
    const G = this.group = new T.Group(), M = this.mirror = new T.Group(); M.scale.y = -1; G.add(M); scene.add(G); this.colliders = []; this.lights = []; this.halos = []; this.quads = [];
    scene.fog = new T.FogExp2(th.fog, th.dens); this.gfx.fx && (this.gfx.fx.fog.value = th.dens);
    const o = this.gfx.mOut.uniforms; o.tint.value.setRGB(...th.tint); o.shadow.value.setRGB(...th.shade); o.expo.value = th.expo;

    const [walb, wlit] = windowTex(th, r), [atlas, cells] = signAtlas(th, r); this.cells = cells;
    const g = new Geo(), wall = { p: [], n: [], u: [], c: [], i: [] };
    this.facades(g, wall, r, th); this.scenery(g, r, th); this.cover(g, r, th); this.lamps(g, r, th); this.gateway(g, th);

    /* walls with windows */
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wall.p, 3)); wg.setAttribute('normal', new T.Float32BufferAttribute(wall.n, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(wall.u, 2)); wg.setAttribute('color', new T.Float32BufferAttribute(wall.c, 3)); wg.setIndex(wall.i); this.bake(wg);
    const wm = new T.MeshStandardMaterial({ map: walb, emissiveMap: wlit, emissive: 0xffffff, emissiveIntensity: 1.5, vertexColors: true, roughness: .62, metalness: .25 }); this.patchBake(wm);
    /* solid pieces */
    const hg = this.bake(g.build()), hm = hardMat({ baked: true }); hm.envMapIntensity = .9;
    /* signs */
    const sg = new T.BufferGeometry(); { const p = [], u = [], ix = []; for (const q of this.quads) { const c = q.cell, b = p.length / 3, hw = q.w / 2, hh = q.h / 2, cs = Math.cos(q.ry), sn = Math.sin(q.ry), U0 = c.u / 1024, U1 = (c.u + c.w) / 1024, V1 = 1 - c.v / 1024, V0 = 1 - (c.v + c.h) / 1024; for (const [a, d, uu, vv] of [[-1, -1, U0, V0], [1, -1, U1, V0], [1, 1, U1, V1], [-1, 1, U0, V1]]) { p.push(q.x + a * hw * cs, q.y + d * hh, q.z - a * hw * sn); u.push(uu, vv); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } sg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); sg.setIndex(ix); }
    const sm = new T.MeshBasicMaterial({ map: atlas, color: new T.Color(1.7, 1.7, 1.7) });
    const walls = new T.Mesh(wg, wm), signs = new T.Mesh(sg, sm), hard = slices(hg, 7, -HL - 4, HL + 4).map(q => { const m = new T.Mesh(q, hm); m.castShadow = m.receiveShadow = true; return m; }), glow = this.glow = glowOnly(hg); walls.receiveShadow = true; G.add(walls, signs, ...hard); this.signs = signs; this.hard = hard; this.hardGeo = hg;
    for (const c of this.covers) { c.g0 = glow.map[c.v0 / 3] * 3; c.g1 = glow.map[c.v1 / 3] * 3; }
    const add = (g, m) => { const o = new T.Mesh(g, m); o.renderOrder = 3; M.add(o); return o; }, mWalls = add(wg, wm), mGlow = add(glow.g, hm), mHard = hard.map(h => add(h.geometry, hm)); add(sg, sm);

    /* floor */
    const fg = new T.PlaneGeometry(HW * 2 + 6, HL * 2 + 10, 32, 94); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, 0); this.bake(fg, false);
    const fm = new T.MeshStandardMaterial({ map: floorTex(th.floor, th, r), roughness: .9, metalness: th.floor === 'plate' ? .5 : .1, transparent: true }); fm.map.repeat.set(8, 24); this.patchFloor(fm, th);
    const floor = new T.Mesh(fg, fm); floor.receiveShadow = true; floor.renderOrder = -1; G.add(floor); this.floor = floor;
    const under = new T.Mesh(new T.PlaneGeometry(200, 260), new T.MeshBasicMaterial({ color: th.fog })); under.rotation.x = -Math.PI / 2; under.position.y = -60; under.renderOrder = 4; G.add(under);

    this.sky(G, th, r, wlit); this.weather(G, th); this.cones(G, th);
    /* light and reflections */
    const hemi = new T.HemisphereLight(...th.hemi), sun = new T.DirectionalLight(th.sun[0], th.sun[1]); sun.position.set(...th.sun[2]); this.sun = sun; this.sunOff = new T.Vector3(...th.sun[2]);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 20, bottom: -20, near: 1, far: 80 }); sun.shadow.bias = -.0015; sun.shadow.normalBias = .03; G.add(hemi, sun, sun.target);
    this.tintGun?.(th); liteTheme(th);
    // Two sets of materials: the full ones, and light ones for phones
    const lw = liteWall(walb, wlit), lh = liteHard({ baked: true }), ld = liteHard({ u: { uGlow: { value: new T.Color(th.neon[0]) } } }), fu = this.floorU, fr = new T.Vector2(8 / 32, 24 / 94), lfm = liteFloor(fm.map, fr, fu, true), lfo = liteFloor(fm.map, fr, fu, false), dm = this.doorMat; this.mats.push(wm, hm, fm, lw, lh, ld, lfm, lfo, dm);
    this.swap = q => { const L = q.lite; walls.material = mWalls.material = L ? lw : wm; for (const h of [...hard, ...mHard, mGlow]) h.material = L ? lh : hm; floor.material = L ? (q.mirror ? lfm : lfo) : fm; for (const d of this.doors) d.material = L ? ld : dm; for (const h of mHard) h.visible = !L; mGlow.visible = !!L; if (!L && !this.env) this.makeEnv(th); };
    /* path grid: 1 m cells */
    this.gw = HW * 2; this.gh = HL * 2; this.grid();
    this.flow = new Int16Array(this.gw * this.gh); this.queue = new Int32Array(this.gw * this.gh); this.gate(0); this.applyQuality();
  }
  // Reflections for the full materials. Only made when they are used.
  makeEnv(th) {
    const { scene, gunScene, r: R } = this.gfx;
    const es = new T.Scene(), mk = (x, y, z, w, h, d, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); es.add(m); };
    mk(0, 0, 0, 60, 60, 60, new T.Color(th.sky[1]).lerp(new T.Color(0x5a6070), .5), .5); mk(0, 26, 0, 50, 1, 50, th.hemi[0], .5); mk(0, -10, 0, 50, 1, 50, th.fog, .7); mk(0, 2, -28, 50, 9, 1, th.glowSky, 1.1);
    for (let i = 0; i < 7; i++) mk((i % 2 ? 1 : -1) * 16, 4 + (i * 5) % 14, -21 + i * 7, 1, 7, 2.2, th.neon[i % 4], 7); mk(5, 18, 6, 6, .5, 6, th.sun[0], 5);
    const pm = this.pm ??= new T.PMREMGenerator(R), env = this.env = pm.fromScene(es, .03); es.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); });
    scene.environment = env.texture; gunScene.environment = env.texture; scene.environmentIntensity = 1; gunScene.environmentIntensity = .95;
  }
  grid() {
    this.block = new Uint8Array(this.gw * this.gh); for (let z = 0; z < this.gh; z++) for (let x = 0; x < this.gw; x++) { const X = x - HW + .5, Z = z - HL + .5; for (const c of this.colliders) if (X > c.x0 - .55 && X < c.x1 + .55 && Z > c.z0 - .55 && Z < c.z1 + .55) { this.block[z * this.gw + x] = 1; break; } }
  }
  // Break cover near a point. soft: only crates and kiosks. Gives back what broke.
  smash(x, z, r, soft = false) {
    const out = []; for (const c of this.covers) { if (c.gone || (soft && !['crate', 'stack', 'kiosk'].includes(c.kind))) continue; if (!c.cs.some(b => { const dx = x - clamp(x, b.x0, b.x1), dz = z - clamp(z, b.z0, b.z1); return dx * dx + dz * dz < r * r; })) continue;
      c.gone = true; out.push(c); for (const [g, a0, a1] of [[this.hardGeo, c.v0, c.v1], [this.glow.g, c.g0, c.g1]]) { const a = g.attributes.position; if (a1 > a0) { a.array.fill(-40, a0, a1); a.addUpdateRange(a0, a1 - a0); a.needsUpdate = true; } } this.colliders = this.colliders.filter(b => b.cov !== c); }
    if (out.length) this.grid(); return out;
  }
  patchBake(m) {
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLight; varying vec3 vBake;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = aLight;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vBake * diffuseColor.rgb;'); };
    m.customProgramCacheKey = () => 'bake';
  }
  patchFloor(m, th) {
    const u = { tN: { value: getNoise() }, time: U.time, wet: { value: th.puddle }, rain: { value: th.weather === 'rain' ? 1 : 0 }, lane: { value: th.floor === 'road' ? 1 : 0 }, crack: { value: th.floor === 'basalt' ? 1 : 0 }, laneCol: { value: new T.Color(th.neon[2]) }, hot: { value: new T.Color(th.neon[0]) } };
    this.floorU = u; m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLight; varying vec3 vBake; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = aLight; vW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake; varying vec3 vW; uniform sampler2D tN; uniform float time, wet, rain, lane, crack; uniform vec3 laneCol, hot; float pud;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float n1 = texture2D(tN, vW.xz*.045).r, n2 = texture2D(tN, vW.xz*.21 + .3).r; pud = smoothstep(1.02 - wet, 1.14 - wet, n1*.75 + n2*.25);
          if (lane > .5) { float ax = abs(vW.x); float dash = step(.5, fract(vW.z/6.)) * smoothstep(.12, .09, ax); float side = smoothstep(.1, .07, abs(ax - 9.4)); float curb = smoothstep(10.2, 10.3, ax); diffuseColor.rgb = mix(diffuseColor.rgb, laneCol*.8, (dash + side)*.75*(.5 + n2*.7)); diffuseColor.rgb *= 1. + curb*.5; }
          diffuseColor.rgb *= mix(.8 + n2*.5, .38, pud);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.78 - n2*.2, .07, pud);')
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vBake * (diffuseColor.rgb*1.1 + .02 + pud*.05);
          if (crack > .5) { float k = smoothstep(.06, .0, abs(texture2D(tN, vW.xz*.03 + .7).r - .5)); totalEmissiveRadiance += hot * k * (.9 + .5*sin(time*1.6 + vW.z*.3)); }`)
        .replace('#include <opaque_fragment>', 'float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); diffuseColor.a = mix(.93, mix(.62, .4, fr), pud);\n#include <opaque_fragment>');
    }; m.customProgramCacheKey = () => 'floor';
  }

  /* ---------- street sides ---------- */
  wallQuad(W, ox, oy, oz, ux, uz, w, h, color, uo, vo) { // gridded so baked light looks smooth
    const nx = Math.max(1, Math.round(w / 2)), ny = Math.max(1, Math.round(h / 2.4)), b = W.p.length / 3, c = new T.Color(color), n = [-uz, 0, ux];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx * w, y = j / ny * h; W.p.push(ox + ux * a, oy + y, oz + uz * a); W.n.push(...n); W.u.push(uo + a / 13.6, vo + y / 20.8); const k = .75 + .25 * Math.min(1, y / 14); W.c.push(c.r * k, c.g * k, c.b * k); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = b + j * (nx + 1) + i; W.i.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); }
  }
  sign(cell, x, y, z, ry, h, lit = 5) {
    const c = this.cells[cell], w = h * c.w / c.h; this.quads.push({ cell: c, x, y, z, ry, w, h }); this.light(x + Math.sin(ry) * 1.2, y, z + Math.cos(ry) * 1.2, c.color, lit, 14); this.halos.push([x + Math.sin(ry) * .3, y, z + Math.cos(ry) * .3, Math.max(w, h) * .85, c.color, .16]); return w;
  }
  facades(g, W, r, th) {
    const wc = new T.Color(th.wall).multiplyScalar(2.1), trim = new T.Color(th.wall).multiplyScalar(1.25).getHex(), dark = 0x12121a; let vi = 0, hi = 0, bi = 0;
    for (const s of [-1, 1]) { let z = -HL - 6; const face = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      while (z < HL + 6) {
        const w = r(7, 12.5), h = r(...(th.tall || [15, 44])), x = s * (HW + r(0, .7)), cz = z + w / 2, base = 3.9, u = r(1), c = wc.clone().multiplyScalar(r(.7, 1.15)); c.offsetHSL(r(-.02, .02), 0, 0);
        if (s < 0) this.wallQuad(W, x, base, z + w, 0, -1, w, h - base, c, Math.round(u * 8) / 8, 0); else this.wallQuad(W, x, base, z, 0, 1, w, h - base, c, Math.round(u * 8) / 8, 0);
        // ground floor: frame, shutters or glowing shopfronts
        g.box(x + s * .5, 1.95, cz, 1, 3.9, w, trim, S.dark, { b: .05 }); g.box(x - s * .1, 3.95, cz, .5, .35, w - .1, trim, S.armor, { b: .06 });
        const bays = Math.max(2, Math.round(w / 3)); for (let i = 0; i < bays; i++) { const bz = z + (i + .5) * w / bays, bw = w / bays - .7, k = r(); g.box(x - s * .04, 1.6, bz - bw / 2 - .16, .2, 3.2, .2, trim, S.armor, { b: .03 });
          if (k < .4) { for (let j = 0; j < 7; j++) g.box(x - s * .02, .35 + j * .4, bz, .08, .34, bw, 0x4a4c5a, S.armor, { b: .03 }); }
          else if (k < .75) { const nc = r.pick(th.neon); g.box(x - s * .01, 1.7, bz, .04, 2.1, bw, dark, S.gloss, { b: .01 }); g.box(x - s * .05, 2.84, bz, .06, .07, bw, nc, S.glow, { b: .005 }); g.box(x - s * .05, .6, bz, .06, .05, bw, nc, S.soft, { b: .005 }); for (let j = 0; j < 3; j++) g.box(x - s * .03, 1.1 + j * .55, bz, .05, .03, bw * .9, r.pick(th.neon), S.soft, { b: .004 }); this.light(x - s * 1, 2.4, bz, nc, 3.2, 9); }
          else { g.box(x - s * .02, 1.3, bz, .1, 2.6, Math.min(1.4, bw), 0x3a3c4a, S.armor, { b: .04 }).box(x - s * .09, 1.35, bz + .4, .04, .3, .05, 0xffffff, S.steel); g.box(x - s * .09, 2.75, bz, .05, .08, .8, r.pick(th.neon), S.glow, { b: .01 }); } }
        if (r() < .5) { const aw = r(2.5, w * .6); g.box(x - s * .75, 3.35, cz + r(-1, 1), 1.5, .08, aw, r.pick(th.neon), S.dark, { b: .02, rz: s * .22 }); }
        // edges, ledges, pipes, machines
        for (const e of [z + .18, z + w - .18]) g.box(x - s * .1, (h + base) / 2, e, .34, h - base, .36, trim, S.armor, { b: .06 });
        for (let y = base + 5.2; y < h - 3; y += r(5.2, 10.4)) g.box(x - s * .14, y, cz, .5, .24, w - .3, trim, S.armor, { b: .05 });
        const nc = r.pick(th.neon); g.box(x - s * .22, h - .3, cz, .14, .12, w - .4, nc, S.hot, { b: .02 }); g.box(x + s * .2, h + .15, cz, 1.2, .5, w, trim, S.dark, { b: .08 }); this.light(x - s * 1.5, h - 1, cz, nc, 3, 12);
        if (r() < .7) { const pz = z + r(1, w - 1); g.cyl(x - s * .16, h * .5, pz, .09, .09, h - 5, 0x6a6e80, S.steel, { seg: 7 }); for (let y = 6; y < h - 4; y += 6) g.box(x - s * .14, y, pz, .28, .12, .28, trim, S.armor, { b: .02 }); }
        const ac = r(1, 5) | 0; for (let i = 0; i < ac; i++) { const y = base + 1.4 + (r(5) | 0) * 2.6, az = z + r(1.4, w - 1.4); g.box(x - s * .35, y, az, .7, .72, 1.05, 0x767a8c, S.armor, { b: .05 }).cyl(x - s * .71, y, az + .12, .27, .27, .03, 0x15161e, S.dark, { rz: Math.PI / 2, seg: 14 }).box(x - s * .72, y - .22, az - .38, .02, .04, .06, th.neon[1], S.glow, { b: .003 }); }
        if (r() < .55) { const y = base + 2.6 * (1 + (r(3) | 0)), bw = r(2.6, 4), bz = z + r(bw / 2 + .3, w - bw / 2 - .3); g.box(x - s * .6, y, bz, 1.2, .14, bw, trim, S.armor, { b: .03 }).box(x - s * 1.17, y + .95, bz, .05, .06, bw, 0x9aa0b4, S.steel, { b: .01 }); for (let i = 0; i <= 8; i++) g.box(x - s * 1.17, y + .5, bz - bw / 2 + i * bw / 8, .03, .9, .03, 0x6a6e80, S.steel, { b: .004 }); }
        // signs
        const y0 = r(6.2, 8.5); if (r() < .85) { const sz = z + (r() < .5 ? .9 : w - .9), sh = r(4.2, 6.5), X = x - s * 1.05, cell = vi++ % 6, sw = sh * 76 / 470; this.sign(cell, X, y0 + sh / 2, sz + .13, 0, sh, 6); this.sign(cell, X, y0 + sh / 2, sz - .13, Math.PI, sh, 6); g.box(X, y0 + sh / 2, sz, sw + .16, sh + .16, .2, dark, S.dark, { b: .03 }); for (const q of [.2, .8]) g.box(x - s * .45, y0 + sh * q, sz, .7, .09, .09, 0x6a6e80, S.steel, { b: .01 }); }
        if (r() < .8) { const sw = Math.min(w - 2.5, r(4, 6.5)), sh = sw * 74 / 530; g.box(x - s * .2, 4.75 + sh / 2, cz, .3, sh + .14, sw + .14, dark, S.dark, { b: .03 }); this.sign(6 + hi++ % 6, x - s * .37, 4.75 + sh / 2, cz, face, sh, 6); }
        if (h > 24 && w > 8.4 && bi < 5) { const bh = 8.2, bw = bh * 508 / 540; g.box(x - s * .35, 15.5, cz, .5, bh + .5, bw + .5, dark, S.dark, { b: .06 }); this.sign(12 + bi++ % 2, x - s * .64, 15.5, cz, face, bh, 13); }
        z += w + r(0, .25);
      } }
    for (let i = 0; i < 6; i++) { // bridges and cables overhead
      const z = -33 + i * 13 + r(-2, 2), y = r(8.5, 14); if (i % 2) { g.box(0, y, z, HW * 2 + 1, .5, 1.6, trim, S.armor, { b: .08 }).box(0, y - .3, z + .7, HW * 2, .07, .07, r.pick(th.neon), S.glow, { b: .01 }).box(0, y + 1, z + .75, HW * 2, .06, .06, 0x8a90a4, S.steel, { b: .01 }); for (let j = -12; j <= 12; j += 2) g.box(j, y + .6, z + .75, .05, .8, .05, 0x6a6e80, S.steel, { b: .005 }); const c = 6 + i, sh = 1.15; g.box(r(-4, 4), 0, 0, .001, .001, .001, 0, S.dark); g.box(0, y - 1.15, z + .5, 8.4, 1.3, .22, dark, S.dark, { b: .04 }); this.sign(c, 0, y - 1.15, z + .63, 0, sh, 7); this.sign(c, 0, y - 1.15, z + .37, Math.PI, sh, 7); for (const q of [-3.6, 3.6]) g.box(q, y - .4, z + .5, .08, .5, .08, 0x6a6e80, S.steel, { b: .01 }); }
      for (let k = 0; k < 2; k++) { const y0 = r(9, 17), y1 = r(9, 17), dz = r(-4, 4); let px = -HW, py = y0, pz = z + 4; for (let j = 1; j <= 10; j++) { const t = j / 10, x = -HW + t * HW * 2, yy = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 1.8, zz = z + 4 + dz * t, L = Math.hypot(x - px, yy - py, zz - pz); g.box((x + px) / 2, (yy + py) / 2, (zz + pz) / 2, L, .04, .04, 0x0c0c12, S.rubber, { b: .004, rz: Math.atan2(yy - py, x - px), ry: -Math.atan2(zz - pz, x - px) }); if (k && j < 10 && th.floor !== 'plate') { const c = r.pick(th.neon); g.ball(x, yy - .22, zz, .13, c, S.glow, { seg: 7, rows: 5 }); } px = x; py = yy; pz = zz; } }
    }
    // back wall behind the player
    this.wallQuad(W, HW + 1, 0, HL + 2, -1, 0, HW * 2 + 2, 30, wc, 0, 0); g.box(0, 3, HL + 1.6, 12, 6, .8, trim, S.armor, { b: .1 }); for (let i = 0; i < 6; i++) g.box(0, .7 + i, HL + 1.15, 11, .5, .1, 0x3c3e4c, S.armor, { b: .04 });
  }
  /* what makes each street its own place */
  scenery(g, r, th) {
    const n = () => r.pick(th.neon), k = THEMES.indexOf(th), P2 = Math.PI / 2;
    if (k === 0) { // market stalls, steam pipes and parked flying taxis
      for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, z = -30 + i * 12 + r(-1.5, 1.5), x = s * 12, c = n(); this.solid(x, z, 1.6, 3.2, 2.4); g.box(x, .5, z, 1.4, 1, 3, 0x3a3240, S.dark, { b: .06 }).box(x - s * .1, 1.04, z, 1.6, .08, 3.2, 0x8a5a34, S.dark, { b: .02 }); for (let j = 0; j < 9; j++) g.box(x - s * .1 + r(-.4, .4), 1.18, z - 1.3 + j * .32, .24, .2 + r(.12), .22, n(), S.soft, { b: .04, ry: r(1) }); for (const q of [-1.5, 1.5]) g.box(x - s * .6, 1.3, z + q, .06, 2.6, .06, 0x8a90a4, S.steel, { b: .01 }); for (let j = 0; j < 6; j++) g.box(x - s * .3, 2.62, z - 1.35 + j * .54, 1.9, .06, .5, j % 2 ? 0xe8e2d4 : c, S.dark, { b: .01, rz: s * .2 }); g.ball(x - s * .9, 2.1, z - 1, .16, 0xffc98a, S.glow, { seg: 8, rows: 6 }).ball(x - s * .9, 2.1, z + 1, .16, 0xffc98a, S.glow, { seg: 8, rows: 6 }); this.light(x - s * 1, 2, z, 0xffb36a, 4, 7); }
      for (let i = 0; i < 4; i++) { const x = r(-7, 7), y = r(15, 24), z = -26 + i * 18, c = r.pick([0xf2b90f, 0xc22b4a, 0x2a6a9a]); g.at(x, y, z, q => q.box(0, 0, 0, 2.1, .7, 4.6, c, S.gloss, { b: .2 }).box(0, .5, -.1, 1.7, .55, 2.3, 0x0b0d14, S.gloss, { b: .15, tx: .8, tz: .7 }).box(0, -.42, 0, 1.6, .16, 3.8, 0xffffff, S.glow, { b: .04 }).box(0, .02, 2.32, 1.7, .12, .05, 0xffffff, S.hot, { b: .01 }).box(0, .02, -2.32, 1.7, .12, .05, 0xff2a2a, S.hot, { b: .01 }), 0, r(-.3, .3), r(-.08, .08)); }
    } else if (k === 1) { // pipes, furnaces in the walls, pouring ladles
      for (const s of [-1, 1]) { for (const [y, R] of [[5.4, .38], [6.4, .24], [9.5, .55]]) { g.cyl(s * 12.3, y, 0, R, R, 88, 0x7a6a4a, S.steel, { rx: P2, seg: 12 }); for (let z = -40; z <= 40; z += 8) g.cyl(s * 12.3, y, z + R * 3, R * 1.3, R * 1.3, .3, 0x3a3226, S.steel, { rx: P2, seg: 12 }); } for (let i = 0; i < 4; i++) { const z = -31 + i * 20 + (s > 0 ? 9 : 0); g.box(s * 12.75, 1.9, z, .7, 3.8, 4.4, 0x3a3226, S.armor, { b: .2 }).box(s * 12.42, 1.6, z, .1, 2.2, 2.9, 0xff8a1f, S.hot, { b: .1 }); for (let j = -2; j <= 2; j++) g.box(s * 12.34, 1.6, z + j * .56, .12, 2.3, .12, 0x15120c, S.steel, { b: .02 }); g.box(s * 12.3, 3.1, z, .5, .3, 3.6, 0x6a5a3a, S.armor, { b: .06 }); this.light(s * 11.2, 1.6, z, 0xff8a1f, 13, 11); this.halos.push([s * 12, 1.6, z, 2.6, 0xff8a1f, .3]); } }
      for (let i = 0; i < 3; i++) { const z = -27 + i * 25, x = i % 2 ? 6 : -6; g.box(x, 13.4, z, .3, .3, 9, 0x3a3226, S.steel, { b: .04 }).cyl(x, 12, z, .06, .06, 2.6, 0x8a8a90, S.steel, { seg: 6 }).cyl(x, 10, z, 1.3, .9, 1.9, 0x4a4232, S.armor, { seg: 18 }).cyl(x, 10.95, z, 1.12, 1.12, .06, 0xffa01f, S.hot, { seg: 18 }).ring(x, 10.7, z, 1.3, .1, 0x8a7a54, S.steel, { rx: P2, seg: 22 }); this.light(x, 9.5, z, 0xffa01f, 9, 13); this.halos.push([x, 11, z, 2.6, 0xffa01f, .4]); }
    } else if (k === 2) { // snow drifts, icicles, dishes
      for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const z = -41 + i * 5.1 + r(2), R = r(1.1, 2.4); g.ball(s * 13, 0, z, R, 0xdfeaf4, S.dark, { s: [.7, r(.25, .5), 1.4], seg: 12, rows: 8 }); }
      for (let i = 0; i < 6; i++) { const z = -33 + i * 13; for (let j = 0; j < 16; j++) { const h = r(.4, 1.9), x = r(-12, 12); g.cyl(x, 8 - h / 2 + r(1), z + r(-1.5, 1.5), .11, 0, h, 0xbfe6ff, S.gloss, { seg: 5 }); } }
      for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const h = r(.3, 1.3); g.cyl(s * 12.5, 3.85 - h / 2, -41 + i * 3.2 + r(1), .08, 0, h, 0xbfe6ff, S.gloss, { seg: 5 }); }
      for (const [x, z, a] of [[-12.4, -20, .7], [12.4, 4, -.7], [-12.4, 24, .7]]) { g.at(x, 9.5, z, q => q.cyl(0, -1.2, 0, .14, .2, 2.4, 0x8a9ab2, S.steel).ball(0, 0, 0, 2, 0xdfe8f2, S.armor, { s: [1, 1, .32], seg: 20 }).ring(0, 0, .1, 1.98, .08, 0x4a5a70, S.armor, { seg: 28 }).cyl(0, 0, 1, .05, .05, 1.6, 0x4a5a70, S.steel, { rx: P2, seg: 6 }).ball(0, 0, 1.8, .16, 0xff6a3d, S.hot, { seg: 8 }), -.5, a, 0); }
    } else if (k === 4) { // docking rings, solar wings, airlocks and drifting rocks
      for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const z = -34 + i * 17; g.at(s * 15.5, r(19, 24), z, q => { q.box(0, 0, 0, .3, .3, 9, 0xb8bed8, S.steel, { b: .05 }); for (let j = 0; j < 4; j++) q.box(s * 3.4, 0, -3.6 + j * 2.4, 6, .08, 2.1, 0x18245c, S.gloss, { b: .02 }).box(s * 3.4, .05, -3.6 + j * 2.4, 6, .03, .06, 0x8a9aff, S.soft, { b: .005 }); }, 0, 0, s * r(.15, .5)); }
        for (let i = 0; i < 6; i++) { const z = -36 + i * 14 + (s > 0 ? 6 : 0); g.cyl(s * 12.8, 2.1, z, 1.9, 1.9, .5, 0xb8bed8, S.armor, { rz: P2, seg: 26 }).cyl(s * 12.55, 2.1, z, 1.45, 1.45, .3, 0x23263c, S.dark, { rz: P2, seg: 26 }).ring(s * 12.45, 2.1, z, 1.6, .07, 0x2ef2c8, S.hot, { ry: P2, seg: 30 }).box(s * 12.38, 2.1, z, .06, 2.4, .12, 0x2ef2c8, S.glow, { b: .01 }); this.light(s * 11, 2.1, z, 0x2ef2c8, 6, 9); } }
      for (let i = 0; i < 5; i++) { const z = -35 + i * 17; for (let j = 0; j <= 14; j++) { const a = Math.PI * j / 14; g.box(Math.cos(a) * 13.4, 10 + Math.sin(a) * 7.5, z, .9, .7, 1.1, 0x9aa2c4, S.armor, { b: .1, rz: a + P2 }); if (j < 14) { const b = Math.PI * (j + .5) / 14; g.box(Math.cos(b) * 13.1, 10 + Math.sin(b) * 7.2, z, 2.4, .1, .16, i % 2 ? 0x8a5bff : 0x2ef2c8, S.hot, { b: .01, rz: b + P2 }); } } }
      const big = (R, t, x, y, z, rx, ry, c) => g.at(x, y, z, q => { q.ring(0, 0, 0, R, t, 0x7a82a6, S.armor, { seg: 64, rows: 8 }).ring(0, 0, t * .75, R - t * .55, t * .12, c, S.hot, { seg: 64, rows: 4 }); for (let j = 0; j < 6; j++) { const a = j * TAU / 6; q.box(Math.cos(a) * R * .5, Math.sin(a) * R * .5, 0, R, t * .5, t * .5, 0x6a7296, S.armor, { b: .2, rz: a }); } q.ball(0, 0, 0, R * .16, 0xb8bed8, S.armor, { seg: 18 }); }, rx, ry, 0); big(26, 2.2, 34, 42, -120, .35, -.5, 0x8a5bff); big(13, 1.2, -36, 50, -90, -.4, .5, 0xff4fa3);
      for (let i = 0; i < 16; i++) { const R = r(.8, 3.4), a = r(TAU); g.at(Math.cos(a) * r(20, 46), r(16, 46), -r(20, 100), q => q.ball(0, 0, 0, R, 0x4a4560, S.dark, { s: [1.2, .8, 1], seg: 7, rows: 5 }), r(6), r(6)); }
    } else { // black pylons, lava falls, rocks hanging in the air
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -38 + i * 9.4 + r(-1, 1), h = r(5, 10); g.box(s * 12.7, h / 2, z, 1.2, h, 1.5, 0x17121a, S.gloss, { b: .2, tx: .3, tz: .4, sx: -s * .5 }).box(s * 12.05, h * .4, z, .06, h * .6, .12, 0xff5a1f, S.glow, { b: .01, rz: s * .05 }); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -32 + i * 20 + (s > 0 ? 10 : 0), w = r(1.4, 2.4); g.box(s * 12.72, 8, z, .1, 16, w, 0xff4a14, S.glow, { b: .03 }).box(s * 12.68, 8, z + r(-.3, .3), .1, 16, w * .4, 0xffc04a, S.hot, { b: .03 }).box(s * 12.5, 16.2, z, 1.2, .6, w + .8, 0x17121a, S.gloss, { b: .12 }).ball(s * 12.6, 0, z, w * .9, 0xffa03a, S.hot, { s: [.5, .16, 1], seg: 10 }); this.light(s * 11, 3, z, 0xff5a1f, 13, 12); this.light(s * 11, 9, z, 0xff5a1f, 9, 13); this.halos.push([s * 12.2, .8, z, 2.6, 0xff6a1f, .4]); }
      for (let i = 0; i < 12; i++) { const R = r(.7, 2); g.at(r(-10, 10), r(12, 25), -40 + i * 7, q => q.box(0, 0, 0, R * 1.6, R, R * 1.3, 0x241a20, S.dark, { b: R * .25, tx: .6, tz: .7 }).box(0, -R * .45, 0, R * .8, R * .25, R * .7, 0xff5a1f, S.glow, { b: .05 }), r(.6), r(6), r(.5)); }
    }
  }
  cover(g, r, th) {
    const pc = th.prop, d2 = new T.Color(pc).multiplyScalar(.45).getHex(), P = {
      barrier: (x, z, n) => { const w = 3; this.solid(x, z, w, .7, 1.15); g.box(x, .57, z, w, 1.15, .7, pc, S.dark, { b: .07, tz: .45 }).box(x, .95, z, w - .3, .1, .5, n, S.glow, { b: .02 }); for (const q of [-1, 0, 1]) g.box(x + q * .95, .5, z + .27, .5, .1, .06, 0xffc02e, S.dark, { b: .01, rz: .6 }); },
      crate: (x, z, n) => { const s = 1.45; this.solid(x, z, s, s, s); g.box(x, s / 2, z, s, s, s, pc, S.armor, { b: .1 }); for (const q of [-1, 1]) { g.box(x + q * s / 2, s / 2, z, .07, s * .6, s * .6, d2, S.dark, { b: .03 }).box(x, s / 2, z + q * s / 2, s * .6, s * .6, .07, d2, S.dark, { b: .03 }).box(x, s / 2, z + q * (s / 2 + .035), s * .4, .07, .03, n, S.glow, { b: .005 }).box(x + q * (s / 2 + .035), s / 2, z, .03, .07, s * .4, n, S.glow, { b: .005 }); } },
      stack: (x, z, n) => { P.crate(x, z, n, true); this.solid(x + 1.6, z + .1, 1.45, 1.45, 1.45); g.at(1.6, 0, .1, () => { const s = 1.45; g.box(x, s / 2, z, s, s, s, pc, S.armor, { b: .1 }).box(x, s / 2, z + s / 2, s * .6, s * .6, .07, d2, S.dark, { b: .03 }); }); g.box(x + .7, 2.05, z, 1.2, 1.15, 1.2, d2, S.armor, { b: .08, ry: .3 }).box(x + .7, 2.05, z + .63, .6, .08, .03, n, S.glow, { b: .005, ry: .3 }); this.colliders.at(-1).h = 2.6; },
      car: (x, z, n) => { this.solid(x, z, 2, 4.4, 1.35); const c = r.pick([0x8a1f34, 0x1f4a6a, 0x6a6e80, 0x7a5a1f]); g.box(x, .62, z, 1.95, .5, 4.3, c, S.gloss, { b: .14, tz: .95 }).box(x, 1.05, z + .15, 1.6, .5, 2.1, 0x0b0d14, S.gloss, { b: .12, tx: .8, tz: .65 }).box(x, 1.31, z + .15, 1.2, .05, 1.3, c, S.gloss, { b: .02 }).box(x, .3, z, 1.7, .24, 3.9, 0x101118, S.dark, { b: .06 }).box(x, .66, z + 2.13, 1.6, .06, .05, 0xffffff, S.hot, { b: .01 }).box(x, .66, z - 2.13, 1.6, .06, .05, 0xff2a2a, S.hot, { b: .01 }); for (const a of [-1, 1]) for (const b of [-1.35, 1.35]) g.cyl(x + a * .92, .32, z + b, .32, .32, .24, 0x1c1d26, S.rubber, { rz: Math.PI / 2, seg: 14 }).ring(x + a * 1.05, .32, z + b, .2, .025, n, S.glow, { ry: Math.PI / 2, seg: 14 }); this.light(x, .8, z + 3.2, 0xfff0d8, 3, 7); },
      kiosk: (x, z, n) => { this.solid(x, z, 1.7, 1.2, 2.5); g.box(x, 1.25, z, 1.7, 2.5, 1.2, pc, S.armor, { b: .1 }).box(x, 1.45, z + .6, 1.35, 1.4, .05, 0x080a12, S.gloss, { b: .02 }).box(x, 2.33, z, 1.74, .16, 1.24, n, S.glow, { b: .03 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) g.box(x - .45 + j * .3, 1 + i * .42, z + .63, .14, .24, .05, r.pick(th.neon), S.soft, { b: .02 }); this.light(x, 1.7, z + 1.4, n, 4, 8); },
      pillar: (x, z, n) => { this.solid(x, z, 1.6, 1.6, 9); g.box(x, 4.5, z, 1.4, 9, 1.4, pc, S.dark, { b: .14 }).box(x, .35, z, 1.8, .7, 1.8, d2, S.armor, { b: .1 }).box(x, 8.7, z, 1.9, .6, 1.9, d2, S.armor, { b: .1 }); for (const y of [2.2, 5.2]) g.box(x, y, z, 1.5, .09, 1.5, n, S.hot, { b: .02 }); for (const a of [-1, 1]) g.box(x + a * .71, 3.7, z, .05, 2.6, .5, d2, S.dark, { b: .02 }).box(x, 3.7, z + a * .71, .5, 2.6, .05, d2, S.dark, { b: .02 }); this.light(x, 3.7, z + 1.5, n, 4, 9); this.light(x, 3.7, z - 1.5, n, 4, 9); },
      container: (x, z, n) => { this.solid(x, z, 2.5, 5, 2.6); const c = r.pick(th.neon), cc = new T.Color(c).multiplyScalar(.35).getHex(); g.box(x, 1.3, z, 2.4, 2.5, 5, cc, S.armor, { b: .08 }); for (let i = -7; i <= 7; i++) for (const a of [-1, 1]) g.box(x + a * 1.22, 1.3, z + i * .32, .08, 2.2, .14, cc, S.armor, { b: .03 }); for (const a of [-.55, .55]) g.box(x + a, 1.3, z + 2.52, 1, 2.2, .07, cc, S.armor, { b: .03 }).cyl(x + a, 1.3, z + 2.6, .03, .03, 2.1, 0xa0a6b8, S.steel, { seg: 6 }); g.box(x, 2.45, z + 2.56, 1.8, .06, .05, n, S.glow, { b: .01 }); },
      tank: (x, z, n) => { this.solid(x, z, 2.1, 2.1, 2.7); g.cyl(x, 1.35, z, 1, 1, 2.5, pc, S.steel, { seg: 20 }).ball(x, 2.6, z, 1, pc, S.steel, { s: [1, .3, 1], seg: 20 }).cyl(x, .1, z, 1.12, 1.12, .2, d2, S.dark, { seg: 20 }); for (const y of [.7, 2]) g.ring(x, y, z, 1.02, .05, d2, S.armor, { rx: Math.PI / 2, seg: 24 }); g.cyl(x, 1.35, z, 1.015, 1.015, .28, n, S.soft, { seg: 20, open: 1 }).cyl(x + .5, 2.9, z, .1, .1, .6, 0x9aa0b4, S.steel); }
    };
    const low = { road: ['barrier', 'crate', 'car', 'barrier'], plate: ['barrier', 'crate', 'stack'], ice: ['barrier', 'crate', 'stack'], basalt: ['barrier', 'crate'], deck: ['barrier', 'crate', 'stack', 'barrier'] }[th.floor], high = { road: ['kiosk', 'pillar', 'container'], plate: ['tank', 'container', 'pillar'], ice: ['container', 'tank', 'pillar'], basalt: ['pillar', 'tank', 'pillar'], deck: ['tank', 'container', 'pillar'] }[th.floor];
    this.covers = []; for (const k in P) { const f = P[k]; P[k] = (x, z, n, inner) => { const c0 = this.colliders.length, v0 = g.p.length; f(x, z, n, true); if (inner !== true) { const cs = this.colliders.slice(c0); if (th.floor === 'ice') for (const c of cs) if (c.h < 4) g.box((c.x0 + c.x1) / 2, c.h + .06, (c.z0 + c.z1) / 2, (c.x1 - c.x0) * .96, .16, (c.z1 - c.z0) * .96, 0xe8f1f8, S.dark, { b: .07 }); const cov = { kind: k, x, z, v0, v1: g.p.length, cs }; for (const c of cs) c.cov = cov; this.covers.push(cov); } }; }
    let row = THEMES.indexOf(th); for (let z = -26.5; z <= 27; z += 7.4, row++) { const n = () => r.pick(th.neon), k = row % 4, sd = r() < .5 ? -1 : 1, j = () => r(-1, 1);
      if (k === 0) { P[r.pick(high)](-7.6 + j(), z + j(), n()); P[r.pick(low)](j() * 1.5, z + j(), n()); P[r.pick(high)](7.6 + j(), z + j(), n()); }
      else if (k === 1) { P[r.pick(low)](-4.2 + j(), z + j(), n()); P[r.pick(low)](5 + j(), z + j(), n()); }
      else if (k === 2) { P[r.pick(low)](-sd * 7.4 + j(), z + j(), n()); P[r.pick(high)](sd * 4.6 + j() * .6, z + j(), n()); P[r.pick(low)](-sd * 1.8 + j() * .6, z + 2.4, n()); }
      else { P[r.pick(low)](-5.6 + j(), z + j(), n()); P[r.pick(low)](3.4 + j(), z + j(), n()); } }
  }
  lamps(g, r, th) {
    this.lampPos = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -34 + i * 13.5 + (s > 0 ? 6 : 0), x = s * 11.7, c = th.neon[(i + (s > 0 ? 2 : 0)) % 4]; this.solid(x, z, .4, .4, 6);
      g.cyl(x, .25, z, .22, .28, .5, 0x3a3c4a, S.dark).cyl(x, 3, z, .07, .1, 6, 0x4c4f60, S.steel, { seg: 8 }).box(x - s * .8, 6, z, 1.8, .1, .16, 0x4c4f60, S.steel, { b: .03 }).box(x - s * 1.4, 5.9, z, .9, .12, .34, 0x2a2c38, S.armor, { b: .04 }).box(x - s * 1.4, 5.82, z, .74, .04, .24, c, S.hot, { b: .01 });
      this.light(x - s * 1.4, 5.2, z, c, 10, 12); this.lampPos.push([x - s * 1.4, 5.8, z, c]); this.halos.push([x - s * 1.4, 5.8, z, .9, c, .6]); }
  }
  gateway(g, th) {
    const z = -HL - .6, c = new T.Color(th.wall).multiplyScalar(1.3).getHex(), n = th.neon[0]; g.box(-8.6, 6, z, 7, 12, 1.8, c, S.armor, { b: .25 }).box(8.6, 6, z, 7, 12, 1.8, c, S.armor, { b: .25 }).box(0, 13, z, 26, 4, 2, c, S.armor, { b: .3 }).box(0, 11.2, z + .95, 11, .16, .12, n, S.hot, { b: .02 });
    g.both((g, s) => { g.box(s * 5.4, 5.6, z + .7, .9, 11.2, 1.3, 0x3a3c4a, S.armor, { b: .12, rz: 0 }).box(s * 4.96, 5.5, z + 1, .1, 10.6, .16, n, S.hot, { b: .02 }); for (let i = 0; i < 5; i++) g.box(s * 8.8, 1.6 + i * 2.1, z + .95, 4.4, .9, .16, 0x3a3c4a, S.armor, { b: .06 }).box(s * 10.6, 1.6 + i * 2.1, z + 1.05, .3, .3, .06, th.neon[i % 4], S.glow, { b: .02 }); });
    this.light(0, 8, z + 3, n, 14, 18); this.quads.push({ cell: this.cells[6], x: 0, y: 13.2, z: z + 1.05, ry: 0, w: 14, h: 14 * 74 / 530 });
    const d = new Geo(); d.box(0, 5.5, 0, 5, 11, .5, 0x4a4d60, S.armor, { b: .1 }); for (let i = 0; i < 5; i++) d.box(0, 1.2 + i * 2.1, .28, 4.2, 1.5, .14, 0x33354a, S.armor, { b: .08 }).box(0, 1.2 + i * 2.1, .36, 3, .08, .04, 0xffffff, S.glow, { b: .01 });
    const geo = d.build(), m = this.doorMat = hardMat({ glow: n }); this.doors = [-1, 1].map(s => { const o = new T.Mesh(geo, m); o.position.set(s * 2.5, 0, z); this.group.add(o); return o; });
    this.portal = new T.Mesh(new T.PlaneGeometry(10, 11), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, a: { value: 0 }, c1: { value: new T.Color(th.weather === 'snow' ? 0x2f6fe0 : th.neon[1]) }, c2: { value: new T.Color(th.neon[0]) }, tN: { value: getNoise() } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float time, a; uniform vec3 c1, c2; uniform sampler2D tN; void main(){ vec2 p = v-.5; float r = length(p), an = atan(p.y, p.x)/6.2832; float n = texture2D(tN, vec2(an + time*.05 + r*.6, r - time*.35)).r; vec3 c = mix(c1, c2, n)*(.6 + 2.6*smoothstep(.45, .7, n)) + vec3(1.)*smoothstep(.25, .0, r); gl_FragColor = vec4(c, a); }' }));
    this.portal.position.set(0, 5.5, z - .4); this.portal.visible = false; this.group.add(this.portal);
  }
  gate(k) { this.gateK = k; const z = -HL - .6; this.doors[0].position.set(-2.5 - k * 4.8, 0, z - .1); this.doors[1].position.set(2.5 + k * 4.8, 0, z - .1); this.portal.visible = k > 0; this.portal.material.uniforms.a.value = k; }

  /* ---------- sky, weather, light cones ---------- */
  sky(G, th, r, lit) {
    const dome = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(th.sky[0]) }, b: { value: new T.Color(th.sky[1]) }, c: { value: new T.Color(th.sky[2]) }, m: { value: new T.Color(th.moon) }, time: U.time, tN: { value: getNoise() }, kind: { value: THEMES.indexOf(th) }, au: { value: new T.Color(th.neon[1]) } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = (projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,c,m,au; uniform float time, kind; uniform sampler2D tN; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9,78.2,37.7)))*43758.5); }
        void main(){ vec3 n = normalize(d); float y = max(n.y, 0.); vec3 col = mix(c, b, smoothstep(.0, .22, y)); col = mix(col, a, smoothstep(.18, .75, y)); vec2 uv = n.xz/(n.y + .25);
          float cl = texture2D(tN, uv*.16 + time*.003).r*.6 + texture2D(tN, uv*.42 - time*.004).r*.4; col += c*smoothstep(.5, .8, cl)*.35*(1.-y*.6);
          vec3 g = floor(n*120.); vec3 gf = fract(n*120.) - .5; float s = step(.994, h(g))*smoothstep(.42, .1, length(gf))*smoothstep(.15, .5, y)*(1.-smoothstep(.45, .65, cl)); col += vec3(s)*(.4 + .6*h(g + 1.));
          vec3 md = normalize(kind > 2.5 ? vec3(-.12,.3,-1.) : vec3(.2,.52,-.9)); float q = dot(n, md), R = kind > 3.5 ? 2. : kind > 2.5 ? .982 : .9925; float disc = smoothstep(R, R + .0012, q); float cr = texture2D(tN, n.xy*3.).r; col = mix(col, m*(1.1 + cr*.5), disc*(kind > 2.5 ? 1. : .9)); if (kind < 3.5) col += m*pow(max(q, 0.), kind > 2.5 ? 24. : 90.)*.4;
          if (kind > 1.5 && kind < 2.5) { float w = texture2D(tN, vec2(n.x*.7 + time*.012, .3)).r; float k = smoothstep(.09, 0., abs(n.y - .42 - w*.35))*smoothstep(.2, -.4, n.z); col += mix(au, vec3(.2,1.,.6), w)*k*(.5 + texture2D(tN, vec2(n.x*5. + time*.05, 0.)).r); }
          if (kind > 3.5) { col = mix(a, b, smoothstep(.55, -.1, n.y)); vec3 g2 = floor(n*95.), f2 = fract(n*95.) - .5; float st = step(.985, h(g2))*smoothstep(.36, .05, length(f2)); col += vec3(.8,.86,1.)*st*(.35 + 1.1*h(g2 + 3.)); float mw = texture2D(tN, n.xy*.9 + .2).r*texture2D(tN, n.zy*2.1).r; col += vec3(.24,.16,.5)*smoothstep(.2, .5, mw)*smoothstep(.5, .0, abs(n.y - .45 - n.x*.4))*.55;
            vec3 pd = normalize(vec3(-.2, .1, -1.)); float q2 = dot(n, pd), pr = .885; float an = acos(clamp(q2, -1., 1.))/acos(pr); vec3 up = normalize(cross(pd, vec3(1.,0.,0.))), ri = cross(up, pd); vec2 pp = vec2(dot(n, ri), dot(n, up))/sqrt(1. - pr*pr);
            if (an < 1.) { float zz = sqrt(max(0., 1. - dot(pp, pp))); vec3 sn = vec3(pp, zz); vec2 su = vec2(atan(sn.x, sn.z), asin(clamp(sn.y, -1., 1.)))*.32; su.x += time*.0016; float land = smoothstep(.5, .56, texture2D(tN, su).r*.65 + texture2D(tN, su*3.1).r*.35), cd = smoothstep(.5, .75, texture2D(tN, su*1.7 + vec2(time*.002, .4)).r*.6 + texture2D(tN, su*5.).r*.4); float day = smoothstep(-.15, .55, dot(sn, normalize(vec3(.75, .55, .35))));
              vec3 pc = mix(vec3(.02,.1,.3), vec3(.06,.2,.13), land); pc = mix(pc, vec3(.75,.82,.95), cd*.8)*day*1.25; float ct = texture2D(tN, su*31.).r*texture2D(tN, su*9.).r; pc += vec3(1.,.66,.3)*land*(1.-cd*.8)*smoothstep(.3, .52, ct)*(1.-day)*1.1; pc += vec3(.2,.5,1.)*pow(1.-zz, 2.6)*(.25 + day); col = pc; }
            col += vec3(.25,.5,1.)*exp(-max(0., an - 1.)*26.)*step(1., an)*.75; }
          gl_FragColor = vec4(col, 1.); }` })); dome.renderOrder = 20; dome.frustumCulled = false; G.add(dome); this.dome = dome;
    // distant towers
    const P = [], N = [], Uv = [], C = [], I = [], haze = new T.Color(th.sky[2]).lerp(new T.Color(th.fog), .5), add = (x, z, w, d, h) => { const u = Math.round(r(8)) / 8, dist = Math.hypot(x, z), k = clamp((dist - 50) / 190, .1, .85); for (const [ax, az, nx, nz] of [[-1, 1, 0, 1], [1, 1, 1, 0], [1, -1, 0, -1], [-1, -1, -1, 0]]) { const b = P.length / 3, ex = nz === 1 ? 1 : nz === -1 ? -1 : 0, ez = nx === 1 ? -1 : nx === -1 ? 1 : 0, L = ex ? w : d; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x + ax * w / 2 + ex * i * L, j * h - 2, z + az * d / 2 + ez * i * L); N.push(nx, 0, nz); Uv.push(u + i * L / 16, j * h / 26); const f = j ? k * .5 : k; C.push(haze.r * f, haze.g * f, haze.b * f); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } };
    const space = th.floor === 'deck'; if (!space) for (let i = 0; i < 90; i++) { const a = r(TAU), R = r(75, 210); let x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(x) < 22 && Math.abs(z) < 64) continue; add(x, z, r(9, 22), r(9, 22), r(24, 60) + R * .22); }
    if (space) add(0, 260, 1, 1, 1); else for (let i = 0; i < 9; i++) add(-34 + i * 8.5, -62 - (i % 3) * 16, 8, 8, r(26, 62));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = new T.ShaderMaterial({ uniforms: { t: { value: lit.clone() } }, vertexColors: true, side: T.DoubleSide, vertexShader: 'varying vec2 u; varying vec3 k; void main(){ u = uv; k = color; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying vec3 k; uniform sampler2D t; void main(){ gl_FragColor = vec4(k + texture2D(t, u).rgb*.55, 1.); }' }); m.uniforms.t.value.needsUpdate = true;
    const o = new T.Mesh(g, m); o.renderOrder = 10; G.add(o); this.traffic = Array.from({ length: 12 }, (_, i) => ({ x: rnd(-26, 26), y: rnd(22, 46), z: rnd(-120, 60), v: (i % 2 ? 1 : -1) * rnd(14, 30), c: i % 2 ? 0xfff2d8 : 0xff3a3a }));
  }
  weather(G, th) {
    const N = 420, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(N * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('seed', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
    const k = { rain: { v: [-.6, -17, 0], len: .75, w: .007, c: 0x9fc4ff, a: .34, sw: 0 }, snow: { v: [.8, -1.5, .3], len: 0, w: .026, c: 0xffffff, a: .85, sw: .5 }, embers: { v: [.5, 1.1, .2], len: 0, w: .02, c: 0xff7a2a, a: 1.6, sw: .8 }, spores: { v: [.2, .15, .3], len: 0, w: .022, c: 0xc6ff6a, a: .8, sw: 1 }, dust: { v: [.12, .05, .5], len: 0, w: .014, c: 0xcfd6ff, a: .9, sw: .3 } }[th.weather];
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time: U.time, v: { value: new T.Vector3(...k.v) }, len: { value: k.len }, w: { value: k.w }, col: { value: new T.Color(k.c) }, al: { value: k.a }, sw: { value: k.sw } },
      vertexShader: `attribute vec4 seed; uniform float time, len, w, sw; uniform vec3 v; varying vec2 q; varying float f; void main(){ vec3 B = vec3(16., 14., 16.); vec3 p = seed.xyz*B + v*time*(.7 + seed.w*.6); p.xz += sw*vec2(sin(time*.9 + seed.w*40.), cos(time*.7 + seed.x*40.)); vec3 c = cameraPosition + vec3(0., 2., 0.); p = mod(p - c, B) - B*.5 + c; if (p.y < 0.) p.y = -50.; f = seed.w;
        vec4 a = viewMatrix*vec4(p, 1.); q = position.xy; if (len > 0.) { vec4 b = viewMatrix*vec4(p - normalize(v)*len, 1.); vec3 s = normalize(cross(b.xyz - a.xyz, a.xyz)); a.xyz = mix(a.xyz, b.xyz, position.y) + s*position.x*w*(1. - a.z*.06); q.y = position.y; } else { a.xy += vec2(position.x, position.y*2. - 1.)*w*(1. + f); q.y = position.y*2. - 1.; } gl_Position = projectionMatrix*a; f *= smoothstep(.3, 1.2, -a.z); }`,
      fragmentShader: 'uniform vec3 col; uniform float al, len; varying vec2 q; varying float f; void main(){ float a = len > 0. ? 1.-abs(q.x) : max(0., 1.-length(q)); gl_FragColor = vec4(col*a*al*(.4 + f), 1.); }' });
    const o = this.rain = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 11; G.add(o);
  }
  cones(G, th) { // soft light shafts under the lamps
    const P = [], C = [], c = new T.Color(); for (const [x, y, z, col] of this.lampPos) { c.set(col); const n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, r0 = .3, r1 = 2.5; const q = [[a, r0, y, 1], [b, r0, y, 1], [b, r1, 0, 0], [a, r0, y, 1], [b, r1, 0, 0], [a, r1, 0, 0]]; for (const [t, R, yy, k] of q) { P.push(x + Math.cos(t) * R, yy, z + Math.sin(t) * R); C.push(c.r * k, c.g * k, c.b * k); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .085, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); o.renderOrder = 5; G.add(o); this.cone = o;
  }
  applyQuality() { const q = this.gfx.q; if (!this.group) return; this.mirror.visible = q.mirror; this.rain.geometry.instanceCount = Math.round(420 * q.rain); this.sun.castShadow = !!q.shadow; this.cone.visible = q.cones; this.gfx.fx && (this.gfx.fx.mirror.visible = q.mirror); this.swap(q); }

  /* per frame */
  frame(dt, cam, fx, t) {
    if (this.oldMats && ++this.oldAge > 5) { for (const m of this.oldMats) m.dispose(); this.oldMats = null; } // kept a few frames so their shaders get reused
    this.dome.position.copy(cam.position); this.sun.position.set(cam.position.x, 0, cam.position.z - 6).add(this.sunOff); this.sun.target.position.set(cam.position.x, 0, cam.position.z - 6);
    const fl = Math.sin(t * 31) * Math.sin(t * 7.3) > .82 ? .35 : 1; const mh = this.gfx.q.halo, far = mh < 20 ? 400 : mh < 99 ? 1100 : 2200, fx0 = -Math.sin(cam.rotation.y), fz0 = -Math.cos(cam.rotation.y); let hn = 0; for (let i = 0; i < this.halos.length && hn < mh; i++) { const h = this.halos[i], dz = h[2] - cam.position.z; if (dz * dz > far || (h[0] - cam.position.x) * fx0 + dz * fz0 < -2 || (mh < 20 && h[3] > 5)) continue; hn++; fx.quad(Q.GLOW, h[0], h[1], h[2], h[3], h[4], h[5] * (i % 9 === 4 ? fl : 1)); }
    for (const c of this.traffic) { c.z += c.v * dt; if (c.z > 70) c.z = -150; if (c.z < -150) c.z = 70; fx.quad(Q.STREAK, c.x, c.y, c.z, .22, c.c, 1.6, 0, 0, c.v * .16); }
    if (this.theme.weather === 'rain' && Math.random() < .8) for (let i = 0; i < 2; i++) { const a = rnd(TAU), d = rnd(2, 12); fx.add({ t: Q.DISC, x: cam.position.x + Math.cos(a) * d, y: .025, z: cam.position.z + Math.sin(a) * d, size: .03, grow: .7, color: 0x9fc4ff, a: .4, life: .3 }); }
    if (this.portal.visible) fx.quad(Q.GLOW, 0, 5, -HL + .6, 9, this.theme.neon[1], .35 * this.gateK);
  }

  /* ---------- collisions, sight and paths ---------- */
  collide(p, r) {
    for (const b of this.colliders) { const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d = dx * dx + dz * dz; if (d >= r * r) continue;
      if (d > 1e-7) { const l = Math.sqrt(d); p.x += dx / l * (r - l); p.z += dz / l * (r - l); } else { const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = Math.min(...o), i = o.indexOf(m); if (i === 0) p.x = b.x0 - r; else if (i === 1) p.x = b.x1 + r; else if (i === 2) p.z = b.z0 - r; else p.z = b.z1 + r; } }
    p.x = clamp(p.x, -HW + r + .15, HW - r - .15); p.z = clamp(p.z, -HL + (this.gateK > .9 && Math.abs(p.x) < 4.6 ? -2 : r + .3), HL - r); return p;
  }
  // Distance along a ray to the first wall or box; also says which side was hit
  ray(ox, oy, oz, dx, dy, dz, max = 120) {
    let t = max; this.hitC = null; const n = this.hit = [0, 0, 0]; const plane = (q, x, y, z) => { if (q > 0 && q < t) { t = q; n[0] = x; n[1] = y; n[2] = z; } };
    if (dy < 0) plane(-oy / dy, 0, 1, 0); if (dx > 0) plane((HW - ox) / dx, -1, 0, 0); if (dx < 0) plane((-HW - ox) / dx, 1, 0, 0); if (dz > 0) plane((HL + 1 - oz) / dz, 0, 0, -1); if (dz < 0) plane((-HL - .3 - oz) / dz, 0, 0, 1);
    for (const b of this.colliders) { let a = 0, z = t, ax = -1, sg = 0, ok = true; for (let i = 0; i < 3; i++) { const p = i === 0 ? ox : i === 1 ? oy : oz, v = i === 0 ? dx : i === 1 ? dy : dz, lo = i === 0 ? b.x0 : i === 1 ? 0 : b.z0, hi = i === 0 ? b.x1 : i === 1 ? b.h : b.z1; if (Math.abs(v) < 1e-8) { if (p < lo || p > hi) { ok = false; break; } continue; } let q = (lo - p) / v, w = (hi - p) / v, s = -1; if (q > w) { const k = q; q = w; w = k; s = 1; } if (q > a) { a = q; ax = i; sg = s; } if (w < z) z = w; if (a > z) { ok = false; break; } } if (ok && ax >= 0 && a < t) { t = a; this.hitC = b; n[0] = n[1] = n[2] = 0; n[ax] = sg; } }
    return t;
  }
  sees(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1; return this.ray(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - .05; }
  cell(x, z) { return clamp(Math.floor(z + HL), 0, this.gh - 1) * this.gw + clamp(Math.floor(x + HW), 0, this.gw - 1); }
  buildFlow(px, pz) { // steps from every free cell to the player
    const f = this.flow.fill(-1), q = this.queue, w = this.gw, b = this.block; let h = 0, n = 0; const s = this.cell(px, pz); f[s] = 0; q[n++] = s;
    while (h < n) { const c = q[h++], x = c % w, v = f[c] + 1; if (x > 0 && f[c - 1] < 0 && !b[c - 1]) { f[c - 1] = v; q[n++] = c - 1; } if (x < w - 1 && f[c + 1] < 0 && !b[c + 1]) { f[c + 1] = v; q[n++] = c + 1; } if (c >= w && f[c - w] < 0 && !b[c - w]) { f[c - w] = v; q[n++] = c - w; } if (c < f.length - w && f[c + w] < 0 && !b[c + w]) { f[c + w] = v; q[n++] = c + w; } }
  }
  steer(x, z, out) { // direction that gets closer to the player around cover
    const w = this.gw, c = this.cell(x, z), cx = c % w, cz = (c / w) | 0; let best = this.flow[c] < 0 ? 1e4 : this.flow[c], bx = 0, bz = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const X = cx + i, Z = cz + j; if (X < 0 || Z < 0 || X >= w || Z >= this.gh) continue; const k = Z * w + X, v = this.flow[k]; if (v < 0) continue; if (i && j && (this.block[cz * w + X] || this.block[Z * w + cx])) continue; const s = v + (i && j ? .4 : 0); if (s < best) { best = s; bx = X - HW + .5 - x; bz = Z - HL + .5 - z; } }
    const l = Math.hypot(bx, bz); out.x = l ? bx / l : 0; out.z = l ? bz / l : 0; return out;
  }
  freeSpot(px, pz, min, max, front = .8) { // a clear place to teleport a robot in, mostly up the street from the player
    const dir = pz > -8 ? -1 : 1; for (let i = 0; i < 60; i++) { const f = Math.random() < front ? dir : -dir, z = pz + f * rnd(min, max), x = rnd(-HW + 1.5, HW - 1.5); if (Math.abs(z) > HL - 3) continue; const c = this.cell(x, z); if (this.block[c] || this.flow[c] < 0) continue; if (Math.hypot(x - px, z - pz) < min * .8) continue; return [x, z]; } return [rnd(-3, 3), clamp(pz + dir * min, -HL + 4, HL - 4)];
  }
}
