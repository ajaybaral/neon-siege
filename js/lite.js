// Light-weight surfaces for phones. All lighting is worked out per corner instead of per pixel:
// nearly everything here is flat, so it looks close to the full version at a fraction of the cost.
import * as T from '../vendor/three.min.js';
import { U } from './gfx.js';

const v3 = (r = 0, g = 0, b = 0) => ({ value: new T.Vector3(r, g, b) }), col = (c = 0) => ({ value: new T.Color(c) });
const lights = () => ({ hS: col(), hG: col(), sC: col(), sD: v3(0, 1, 0), eS: col(), eH: col(), eG: col(), nA: col(), nB: col(), l1: v3(), c1: col(), l2: v3(), c2: col(), fC: col(), fD: { value: 0 } });
export const LW = lights(), LG = lights(); // the street, and the weapon in your hands

const COMMON = `uniform vec3 hS,hG,sC,sD,eS,eH,eG,nA,nB,l1,c1,l2,c2; uniform float fD;
  vec3 envc(vec3 R, float ro){ vec3 e = mix(eH, eS, smoothstep(0., .7, R.y)); e = mix(e, eG, smoothstep(.05, -.35, R.y)); float s = mix(20., 3., ro); e += nA*pow(max(0., R.x*.92 + R.y*.38), s) + nB*pow(max(0., -R.x*.92 + R.y*.38), s); return e + sC*.6*pow(max(dot(R, sD), 0.), s*1.6); }
  vec3 pnt(vec3 P, vec3 N, vec3 L, vec3 C){ vec3 d = L - P; float q = dot(d, d) + .01; return C*max(0., dot(N, d)*inversesqrt(q)*.8 + .2)/(1.4 + q*1.1)*clamp(1. - q/380., 0., 1.); }
  vec3 lights(vec3 P, vec3 N){ return (mix(hG, hS, N.y*.5 + .5) + sC*max(dot(N, sD), 0.) + pnt(P, N, l1, c1) + pnt(P, N, l2, c2))*.3183; }
  vec3 shine(vec3 N, vec3 V, vec3 A, float me, float ro){ vec3 F = mix(vec3(.04), A, me); F += (max(vec3(1. - ro), F) - F)*pow(1. - max(dot(N, V), 0.), 5.); return envc(reflect(-V, N), ro)*F*(1. - ro*.5); }
  float fogf(vec3 p){ float z = length(p - cameraPosition)*fD; return exp(-z*z); }`;
const make = (L, vs, fs, u = {}, o = {}) => new T.ShaderMaterial({ uniforms: { ...L, ...u }, vertexShader: COMMON + vs, fragmentShader: 'uniform vec3 fC;' + fs, ...o });

// Everything solid. Kinds: baked (street), inst (robots), paint (weapons)
export function liteHard({ inst = false, baked = false, paint = false, u = {} } = {}) {
  return make(paint ? LG : LW, `attribute vec3 color, aMat; ${baked ? 'attribute vec3 aLight;' : ''} ${inst ? 'attribute vec3 aGlow; attribute vec2 aFx; varying vec2 vFx; varying vec3 vO, vG;' : 'uniform vec3 uGlow;'} ${paint ? 'uniform vec3 uPaint, uPaintK;' : ''} varying vec3 vC; varying float vF;
    void main(){ mat4 M = modelMatrix ${inst ? '* instanceMatrix' : ''}; vec4 w = M*vec4(position, 1.); vec3 N = normalize(mat3(M)*normal), V = normalize(cameraPosition - w.xyz), A = color; float me = aMat.x, ro = clamp(aMat.y, .08, 1.);
      ${paint ? 'float isP = uPaintK.x*(step(.53, me)*step(me, .57) + step(.78, me)*step(me, .82))*step(aMat.z, .01); A = mix(A, uPaint*(me > .7 ? 1.25 : 1.), isP); me = mix(me, uPaintK.y, isP); ro = mix(ro, uPaintK.z, isP);' : ''}
      vec3 gl = ${inst ? 'aGlow' : 'uGlow'}; if (aMat.z > 0.) vC = color*gl*aMat.z; else vC = A*(lights(w.xyz, N)*(1. - me) ${baked ? '+ aLight' : ''}) + shine(N, V, A, me, ro);
      ${inst ? 'float rim = pow(1. - max(dot(N, V), 0.), 2.6); vC += (gl*.8 + .12)*rim*.75 + mix(gl, vec3(1.), .5)*aFx.x*1.3; vFx = aFx; vO = position; vG = gl;' : ''}
      vF = ${paint ? '1.' : 'fogf(w.xyz)'}; gl_Position = projectionMatrix*viewMatrix*w; }`,
    `varying vec3 vC; varying float vF; ${inst ? 'varying vec2 vFx; varying vec3 vO, vG; float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }' : ''}
    void main(){ vec3 c = vC; ${inst ? 'if (vFx.y > 0.) { float n = h31(floor(vO*26.)); if (n < vFx.y) discard; c += vG*(vFx.y > .3 && vFx.y < .7 ? .7 : 6.)*smoothstep(.16, 0., n - vFx.y); }' : ''} gl_FragColor = vec4(mix(fC, c, vF), 1.); }`,
    { ...(inst ? {} : { uGlow: col(0xffffff) }), ...u });
}
export const liteWall = (map, lit) => make(LW, `attribute vec3 color, aLight; varying vec3 vL; varying vec2 vU; varying float vF; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vec3 N = normalize(mat3(modelMatrix)*normal); vU = uv; vL = color*(lights(w.xyz, N)*.75 + aLight + envc(reflect(normalize(w.xyz - cameraPosition), N), .6)*.09); vF = fogf(w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  `uniform sampler2D tM, tE; varying vec3 vL; varying vec2 vU; varying float vF; void main(){ gl_FragColor = vec4(mix(fC, texture2D(tM, vU).rgb*vL + texture2D(tE, vU).rgb*1.5, vF), 1.); }`, { tM: { value: map }, tE: { value: lit } });
export const liteFloor = (map, rep, u, mirror) => make(LW, `attribute vec3 aLight; varying vec3 vL, vB, vW, vR; varying float vF, vE; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vec3 N = vec3(0., 1., 0.), V = normalize(cameraPosition - w.xyz); vW = w.xyz; vB = aLight; vL = lights(w.xyz, N); vE = 1. - max(V.y, 0.); vE *= vE*vE; vR = envc(reflect(-V, N), .1); vF = fogf(w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  `uniform sampler2D tM, tN; uniform vec2 rep; uniform float time, wet, lane, crack; uniform vec3 laneCol, hot; varying vec3 vL, vB, vW, vR; varying float vF, vE;
  void main(){ vec3 A = texture2D(tM, vW.xz*rep).rgb; float n1 = texture2D(tN, vW.xz*.045).r, n2 = texture2D(tN, vW.xz*.21 + .3).r, pud = smoothstep(1.02 - wet, 1.14 - wet, n1*.75 + n2*.25);
    if (lane > .5) { float ax = abs(vW.x); float d = step(.5, fract(vW.z/6.))*smoothstep(.12, .09, ax) + smoothstep(.1, .07, abs(ax - 9.4)); A = mix(A, laneCol*.8, d*.75*(.5 + n2*.7)); A *= 1. + smoothstep(10.2, 10.3, ax)*.5; }
    A *= mix(.8 + n2*.5, .38, pud); vec3 c = A*vL + vB*(A*1.1 + .02 + pud*.05) + vR*(.04 + pud*(.05 + vE*.75));
    ${mirror ? '' : 'c += (pud*.8 + .12)*(vB*(.16 + vE*.5) + vR*.1);'}
    if (crack > .5) { float k = smoothstep(.06, 0., abs(texture2D(tN, vW.xz*.03 + .7).r - .5)); c += hot*k*(.9 + .5*sin(time*1.6 + vW.z*.3)); }
    gl_FragColor = vec4(mix(fC, c, vF), ${mirror ? 'mix(.93, mix(.62, .4, vE), pud)' : '1.'}); }`, { ...u, tM: { value: map }, rep: { value: rep }, time: U.time }, { transparent: mirror });

// Colours for a sector
export function liteTheme(th) {
  const c = (o, a, k = 1) => o.value.set(a).multiplyScalar(k), gray = new T.Color(0x5a6070), base = new T.Color(th.sky[1]).lerp(gray, .5).multiplyScalar(.5);
  for (const L of [LW, LG]) { c(L.eS, th.hemi[0], .42); L.eH.value.copy(base).add(new T.Color(th.glowSky).multiplyScalar(.3)); c(L.eG, th.fog, .8); c(L.nA, th.neon[0], 1.5); c(L.nB, th.neon[1], 1.5); c(L.fC, th.fog); }
  c(LW.hS, th.hemi[0], th.hemi[2]); c(LW.hG, th.hemi[1], th.hemi[2]); c(LW.sC, th.sun[0], th.sun[1]); LW.sD.value.set(...th.sun[2]).normalize(); LW.fD.value = th.dens; LG.fD.value = 0;
}
// Street geometry: shares corners and is cut into slices, so slices behind you are never drawn
export function slices(geo, n, z0, z1) {
  const P = geo.attributes.position.array, A = ['position', 'normal', 'color', 'aMat', 'aLight'].map(k => geo.attributes[k].array), cnt = P.length / 3, out = Array.from({ length: n }, () => []), idx = new Uint32Array(cnt);
  const same = (a, b) => { for (const q of A) if (q[a * 3] !== q[b * 3] || q[a * 3 + 1] !== q[b * 3 + 1] || q[a * 3 + 2] !== q[b * 3 + 2]) return false; return true; };
  for (let i = 0; i < cnt; i++) { idx[i] = i; const t = i - i % 3; for (let j = Math.max(0, t - 3); j < t; j++) if (idx[j] === j && same(i, j)) { idx[i] = j; break; } }
  for (let i = 0; i < cnt; i += 3) { const z = (P[i * 3 + 2] + P[i * 3 + 5] + P[i * 3 + 8]) / 3, k = Math.max(0, Math.min(n - 1, Math.floor((z - z0) / (z1 - z0) * n))); out[k].push(idx[i], idx[i + 1], idx[i + 2]); }
  return out.filter(a => a.length).map(a => { const g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new T.BufferAttribute(new Uint32Array(a), 1)); const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const i of a) for (let j = 0; j < 3; j++) { const q = P[i * 3 + j]; if (q < b[j]) b[j] = q; if (q > b[j + 3]) b[j + 3] = q; } g.boundingSphere = new T.Sphere(new T.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2); return g; });
}
// Only the glowing parts, for the reflections in the wet floor. map tells where each original corner went.
export function glowOnly(geo) {
  const M = geo.attributes.aMat.array, cnt = M.length / 3, map = new Uint32Array(cnt + 1), keep = []; for (let i = 0; i < cnt; i += 3) { map[i] = map[i + 1] = map[i + 2] = keep.length; if (M[i * 3 + 2] > .9) keep.push(i, i + 1, i + 2); } map[cnt] = keep.length;
  const g = new T.BufferGeometry(); for (const k in geo.attributes) { const s = geo.attributes[k].array, d = new Float32Array(keep.length * 3); for (let i = 0; i < keep.length; i++) { d[i * 3] = s[keep[i] * 3]; d[i * 3 + 1] = s[keep[i] * 3 + 1]; d[i * 3 + 2] = s[keep[i] * 3 + 2]; } g.setAttribute(k, new T.BufferAttribute(d, 3)); } return { g, map };
}
