// Rendering: materials, one-draw-call particles, and the post effects (bloom, colour, damage).
import * as T from '../vendor/three.min.js';
import { clamp, rnd, damp } from './core.js';

export const U = { time: { value: 0 } };

/* One material for all hard surfaces. Per-vertex: colour, metalness, roughness, glow, baked light.
   Robots are instanced and also carry a glow colour, a hit flash and a dissolve amount each. */
export function hardMat({ inst = false, baked = false, paint = false, glow = 0xffffff } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1 });
  m.userData.u = { uGlow: { value: new T.Color(glow) }, uFlash: { value: 0 }, uPaint: { value: new T.Color(1, 1, 1) }, uPaintK: { value: new T.Vector3(0, .5, .5) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aMat; varying vec3 vMat; varying vec3 vObj;
      ${inst ? 'attribute vec3 aGlow; attribute vec2 aFx; varying vec3 vGlow; varying vec2 vFx;' : ''} ${baked ? 'attribute vec3 aLight; varying vec3 vBake;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vMat = aMat; vObj = position; ${inst ? 'vGlow = aGlow; vFx = aFx;' : ''} ${baked ? 'vBake = aLight;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMat; varying vec3 vObj; uniform vec3 uGlow; uniform float uFlash; ${paint ? 'uniform vec3 uPaint, uPaintK; float isP;' : ''}
      ${inst ? 'varying vec3 vGlow; varying vec2 vFx; float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}' : ''} ${baked ? 'varying vec3 vBake;' : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(vMat.y, .08, 1.); ${paint ? 'isP = uPaintK.x * (step(.53, vMat.x) * step(vMat.x, .57) + step(.78, vMat.x) * step(vMat.x, .82)) * step(vMat.z, .01); diffuseColor.rgb = mix(diffuseColor.rgb, uPaint * (vMat.x > .7 ? 1.25 : 1.), isP); roughnessFactor = mix(roughnessFactor, uPaintK.z, isP);' : ''}`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = vMat.x; ${paint ? 'metalnessFactor = mix(metalnessFactor, uPaintK.y, isP);' : ''}`)
      .replace('#include <emissivemap_fragment>', `
        vec3 gl = ${inst ? 'vGlow' : 'uGlow'};
        if (vMat.z > 0.) { totalEmissiveRadiance += vColor.rgb * gl * vMat.z; diffuseColor.rgb = vec3(0.); }
        ${baked ? 'totalEmissiveRadiance += vBake * diffuseColor.rgb;' : ''}
        ${inst ? `float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6); totalEmissiveRadiance += (gl * .8 + .12) * rim * .75;
          totalEmissiveRadiance += mix(gl, vec3(1.), .5) * vFx.x * 1.3;
          if (vFx.y > 0.) { float n = h31(floor(vObj * 26.)); if (n < vFx.y) discard; totalEmissiveRadiance += gl * (vFx.y > .3 && vFx.y < .7 ? .7 : 6.) * smoothstep(.16, 0., n - vFx.y); }` : 'totalEmissiveRadiance += vec3(uFlash) * .4 * diffuseColor.rgb;'}`);
  };
  m.customProgramCacheKey = () => 'hard' + inst + baked + paint;
  return m;
}

/* ---------- glowing quads: sparks, tracers, smoke, bolts, halos ----------
   Rebuilt every frame and drawn once, plus once upside-down for the wet floor. */
const MAXQ = 1400;
export const Q = { GLOW: 0, STREAK: 1, RING: 2, SMOKE: 3, SPARK: 4, BEAM: 5, DISC: 6, SHADE: 7 };
export class Fx {
  constructor(scene) {
    const g = this.g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (n, s) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAXQ * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.pos = mk('iPos', 4); this.dir = mk('iDir', 4); this.col = mk('iCol', 4);
    g.instanceCount = 0; this.n = 0; this.parts = []; this.scale = 1;
    const vs = `attribute vec4 iPos, iDir, iCol; varying vec2 vUv; varying vec4 vCol; varying float vType; varying float vFog; uniform float uMirror; uniform float uFog;
      void main(){ vUv = position.xy; vCol = iCol; vType = iDir.w; vec3 p = iPos.xyz; vec3 d = iDir.xyz; p.y *= uMirror; d.y *= uMirror;
        vec4 mv; float L = length(d);
        if (vType > 5.5) { mv = modelViewMatrix * vec4(p + vec3(position.x, 0., position.y) * iPos.w, 1.); }
        else if (L > .0001) { vec4 a = modelViewMatrix * vec4(p - d*.5, 1.), b = modelViewMatrix * vec4(p + d*.5, 1.);
          a.z = min(a.z, -.05); b.z = min(b.z, -.05); vec3 ax = b.xyz - a.xyz; vec3 c = mix(a.xyz, b.xyz, position.x*.5+.5); vec3 side = normalize(cross(ax, c) + vec3(1e-5)); mv = vec4(c + side * position.y * iPos.w, 1.); }
        else { mv = modelViewMatrix * vec4(p, 1.); mv.xy += position.xy * iPos.w; }
        float z = length(mv.xyz) * uFog; vFog = exp(-z*z); gl_Position = projectionMatrix * mv; }`;
    const fs = `varying vec2 vUv; varying vec4 vCol; varying float vType; varying float vFog; uniform float uGain;
      void main(){ float r = length(vUv), a = 0., k = 0.;
        if (vType < .5) { float f = max(0., 1.-r); a = f*f*(.35 + f*1.6); }
        else if (vType < 1.5) { float y = 1.-abs(vUv.y), x = smoothstep(-1., .9, vUv.x) * smoothstep(1., .9, vUv.x); a = y*y*x*1.6; }
        else if (vType < 2.5) { a = smoothstep(.16, 0., abs(r-.82)) * .9; }
        else if (vType < 3.5) { float f = max(0., 1.-r); a = f*f*.55; k = 1.; }
        else if (vType < 4.5) { float s = max(0., 1.-abs(vUv.x*vUv.y)*26.) * max(0., 1.-r); float f = max(0., 1.-r*2.2); a = s*1.2 + f*2.; }
        else if (vType < 5.5) { float y = abs(vUv.y); a = smoothstep(1., .0, y)*.45 + smoothstep(.35, .15, y)*1.6; }
        else if (vType < 6.5) { float f = max(0., 1.-r); a = smoothstep(.12, 0., abs(r-.9)) + f*.18; }
        else { float f = max(0., 1.-r); a = f*(2.-f)*.8; k = 1.; }
        a *= vCol.a * vFog; if (a < .003) discard;
        gl_FragColor = vec4(vCol.rgb * a * uGain, k * a); }`;
    this.mat = mirror => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { uMirror: { value: mirror }, uFog: this.fog, uGain: { value: mirror > 0 ? 1 : .55 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide });
    this.fog = { value: .015 };
    this.mesh = new T.Mesh(g, this.mat(1)); this.mirror = new T.Mesh(g, this.mat(-1));
    this.mesh.frustumCulled = this.mirror.frustumCulled = false; this.mesh.renderOrder = 10; this.mirror.renderOrder = -5;
    scene.add(this.mesh, this.mirror); this.c = new T.Color();
  }
  // Immediate quad, lasts one frame
  quad(type, x, y, z, size, color, a = 1, dx = 0, dy = 0, dz = 0) {
    if (this.n >= MAXQ) return; const i = this.n++ * 4, P = this.pos.array, D = this.dir.array, C = this.col.array, c = this.c.set(color);
    P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = size; D[i] = dx; D[i + 1] = dy; D[i + 2] = dz; D[i + 3] = type; C[i] = c.r; C[i + 1] = c.g; C[i + 2] = c.b; C[i + 3] = a;
  }
  // Particle: lives for a while
  add(o) { if (this.parts.length < 700) { o.max = o.life; o.grav ??= 0; o.drag ??= 0; o.grow ??= 0; o.a ??= 1; o.vx ??= 0; o.vy ??= 0; o.vz ??= 0; this.parts.push(o); } }
  sparks(x, y, z, color, n, speed, nx = 0, ny = 0, nz = 0) {
    n = Math.ceil(n * this.scale);
    for (let i = 0; i < n; i++) { const s = speed * rnd(.3, 1); this.add({ t: Q.STREAK, x, y, z, vx: (rnd(-1, 1) + nx) * s, vy: (rnd(-.5, 1.2) + ny) * s, vz: (rnd(-1, 1) + nz) * s, size: rnd(.012, .03), color, life: rnd(.15, .55), grav: 13, a: 2.2, stretch: .045 }); }
  }
  boom(x, y, z, color, s = 1) {
    if (this.calm) { this.add({ t: Q.RING, x, y, z, size: .4 * s, color, life: .35, grow: 7 * s, a: .8 }); this.add({ t: Q.GLOW, x, y, z, size: .9 * s, color, life: .5, grow: 1.2 * s, a: .35 }); this.sparks(x, y, z, color, 12 * s, 8); return; }
    this.add({ t: Q.GLOW, x, y, z, size: 1.1 * s, color: 0xffffff, life: .1, a: 1.3 }); this.add({ t: Q.GLOW, x, y, z, size: 1.2 * s, color, life: .36, grow: 4 * s, a: .85 });
    this.add({ t: Q.RING, x, y, z, size: .4 * s, color, life: .35, grow: 9 * s, a: 1.2 }); this.add({ t: Q.SPARK, x, y, z, size: 2.6 * s, color, life: .16, a: 1.3 });
    const n = Math.ceil(7 * this.scale); for (let i = 0; i < n; i++) this.add({ t: Q.SMOKE, x: x + rnd(-.3, .3) * s, y: y + rnd(-.2, .4) * s, z: z + rnd(-.3, .3) * s, vx: rnd(-1.6, 1.6) * s, vy: rnd(.3, 2) * s, vz: rnd(-1.6, 1.6) * s, size: rnd(.3, .6) * s, grow: 1.3 * s, color: i % 3 ? 0x14131a : color, life: rnd(.5, 1.1), a: i % 3 ? .9 : .5, drag: 2 });
    this.sparks(x, y, z, color, 16 * s, 9);
  }
  update(dt) {
    const a = this.parts; let j = 0;
    for (let i = 0; i < a.length; i++) {
      const p = a[i]; p.life -= dt; if (p.life <= 0) continue; a[j++] = p;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt;
      if (p.grav && p.y < .03) { p.y = .03; p.vy *= -.35; p.vx *= .6; p.vz *= .6; }
    } a.length = j;
  }
  begin() { this.n = 0; for (const p of this.parts) { const k = p.life / p.max, s = p.stretch || 0; this.quad(p.t, p.x, p.y, p.z, p.size * (p.t === Q.STREAK ? .4 + k * .6 : 1), p.color, p.a * (p.t === Q.SMOKE ? k * Math.min(1, (1 - k) * 6) : k), p.vx * s, p.vy * s, p.vz * s); } }
  end() { this.g.instanceCount = this.n; for (const b of [this.pos, this.dir, this.col]) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } }
  clear() { this.parts.length = 0; }
}

/* ---------- renderer and post effects ---------- */
const FSQ = `varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`;
const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: FSQ, fragmentShader: 'varying vec2 vUv;' + fs, uniforms: u, depthTest: false, depthWrite: false, blending: T.NoBlending });
export const QUALITY = { // lite: per-corner lighting (see lite.js)
  low: { lite: true, pr: 1, msaa: 0, bloom: false, shadow: 0, mirror: false, fx: .45, rain: .35, halo: 12, cones: false, simple: true },
  medium: { lite: true, pr: 1.5, msaa: 0, bloom: true, shadow: 0, mirror: true, fx: .8, rain: .7, halo: 34, cones: true },
  high: { lite: false, pr: 2, msaa: 4, bloom: true, shadow: 1024, mirror: true, fx: 1, rain: 1, halo: 999, cones: true }
};
export class Gfx {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
    this.r.toneMapping = T.NoToneMapping; this.r.autoClear = false; this.r.shadowMap.type = T.PCFShadowMap; this.r.info.autoReset = false;
    // A small HDR format: half the memory traffic of the usual one, which matters most on phones
    this.small = !!this.r.extensions.has('EXT_color_buffer_float');
    this.half = !!(this.r.extensions.has('EXT_color_buffer_float') || this.r.extensions.has('EXT_color_buffer_half_float'));
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(80, .5, .08, 420); this.cam.rotation.order = 'YXZ';
    this.gunScene = new T.Scene(); this.gunCam = new T.PerspectiveCamera(58, .5, .02, 6);
    this.fsq = new T.Mesh(new T.PlaneGeometry(2, 2)); this.fsq.frustumCulled = false; this.fscene = new T.Scene(); this.fscene.add(this.fsq); this.fcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tx = () => ({ value: null }), px = { value: new T.Vector2() };
    this.mBright = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i=0;i<4;i++) { vec2 o = vec2(i<2?-1.:1., (i==0||i==2)?-1.:1.); vec3 s = min(texture2D(t, vUv + o*px).rgb, vec3(12.)); c += s / (1. + max(s.r, max(s.g, s.b))*.25); }
      c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.55, 1.5, l), 1.); }`, { t: tx(), px });
    this.mBlur = pass(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, vUv).rgb*.227; c += (texture2D(t, vUv+d*1.385).rgb + texture2D(t, vUv-d*1.385).rgb)*.316; c += (texture2D(t, vUv+d*3.231).rgb + texture2D(t, vUv-d*3.231).rgb)*.0703; gl_FragColor = vec4(c, 1.); }`, { t: tx(), d: { value: new T.Vector2() } });
    this.mOut = pass(`uniform sampler2D t, b1, b2; uniform float fringe, bloom, time, hurt, low, dash, fade, expo, od; uniform vec3 tint, shadow, hurtCol;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23)))*43758.5); }
      void main(){ vec2 c = vUv-.5; float r2 = dot(c, c); vec2 uv = vUv; float ab = (.0016 + hurt*.011 + dash*.008) * r2 * 4.;
        vec3 col = texture2D(t, uv).rgb; if (fringe > .5 || hurt > .02 || dash > .01) { col.r = texture2D(t, uv + c*ab).r; col.b = texture2D(t, uv - c*ab).b; }
        if (dash > .01) { vec3 s = col; for (int i=1;i<5;i++) s += texture2D(t, uv - c*float(i)*.03*dash).rgb; col = s/5.; }
        if (bloom > 0.) col += (texture2D(b1, uv).rgb*.75 + texture2D(b2, uv).rgb*.95) * bloom;
        if (od > .01) { float g = smoothstep(.12, .52, r2); col = mix(col, vec3(1.1, .62, .08), g * od * (.42 + .08*sin(time*14.))); }
        col = aces(col * expo * tint); float l = dot(col, vec3(.3,.59,.11)); col = mix(col + shadow*(1.-l)*(1.-l), col, .55); col = mix(vec3(l), col, 1.12 - low*.6);
        col *= 1. - r2*.95; float e = smoothstep(.1, .5, r2 + .06*sin(time*3.)*low); col = mix(col, hurtCol, e*clamp(hurt*.85 + low*.42, 0., .85));
        col = pow(col, vec3(1./2.2)); col += (hash(vUv*913. + fract(time)) - .5)*.028; gl_FragColor = vec4(mix(col, vec3(.02,.015,.03), fade), 1.); }`,
      { t: tx(), b1: tx(), b2: tx(), fringe: { value: 1 }, bloom: { value: 1 }, time: U.time, hurt: { value: 0 }, low: { value: 0 }, dash: { value: 0 }, od: { value: 0 }, fade: { value: 0 }, expo: { value: 1 }, tint: { value: new T.Color(1, 1, 1) }, shadow: { value: new T.Color(0, 0, 0) }, hurtCol: { value: new T.Color(.55, .01, .03) } });
    this.mOutLow = pass(`uniform sampler2D t; uniform float time, hurt, low, fade, expo, od; uniform vec3 tint, shadow, hurtCol; vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      void main(){ vec2 c = vUv - .5; float r2 = dot(c, c); vec3 col = texture2D(t, vUv).rgb; if (od > .01) col = mix(col, vec3(1.1, .62, .08), smoothstep(.12, .52, r2)*od*.42); col = aces(col*expo*tint*1.12); col += shadow*(1. - col)*.4; col *= 1. - r2*.8; col = mix(col, hurtCol, smoothstep(.1, .5, r2)*clamp(hurt*.85 + low*.42, 0., .85)); gl_FragColor = vec4(mix(pow(col, vec3(1./2.2)), vec3(.02,.015,.03), fade), 1.); }`, this.mOut.uniforms);
    this.px = px.value; this.w = this.h = 1; this.res = 1; this.zoom = 1; this.q = null; this.setQuality('medium');
  }
  setQuality(name) { if (this.name === name) return; this.name = name; this.q = QUALITY[name]; const on = !!this.q.shadow; if (this.r.shadowMap.enabled !== on) { this.r.shadowMap.enabled = on; for (const s of [this.scene, this.gunScene]) s.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.needsUpdate = true; }); } this.resize(this.w, this.h); this.onquality?.(this.q); }
  resize(w, h) {
    this.w = w; this.h = h; const pr = Math.min(devicePixelRatio || 1, this.q.pr) * this.res * this.zoom, W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr));
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.W = W; this.H = H; this.cam.aspect = this.gunCam.aspect = w / h; this.cam.updateProjectionMatrix(); this.gunCam.updateProjectionMatrix();
    for (const t of [this.rt, this.a1, this.a2, this.b1, this.b2]) t?.dispose();
    const type = this.small ? T.UnsignedInt101111Type : this.half ? T.HalfFloatType : T.UnsignedByteType, format = this.small ? T.RGBFormat : T.RGBAFormat, mk = (s, o = {}) => { const t = new T.WebGLRenderTarget(Math.max(1, W >> s), Math.max(1, H >> s), { type, format, depthBuffer: false, ...o }); t.texture.generateMipmaps = false; return t; };
    this.rt = mk(0, { depthBuffer: true, samples: this.q.msaa }); this.a1 = this.a2 = this.b1 = this.b2 = null;
    if (this.q.bloom) { this.a1 = mk(2); this.a2 = mk(2); this.b1 = mk(4); this.b2 = mk(4); }
    this.px.set(1 / W, 1 / H);
  }
  _pass(m, target) { this.fsq.material = m; this.r.setRenderTarget(target); this.r.render(this.fscene, this.fcam); }
  _blur(src, tmp, dst, w, h) { const u = this.mBlur.uniforms; u.t.value = src.texture; u.d.value.set(1 / w, 0); this._pass(this.mBlur, tmp); u.t.value = tmp.texture; u.d.value.set(0, 1 / h); this._pass(this.mBlur, dst); }
  render(gun = true) {
    const r = this.r; r.info.reset(); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam);
    if (gun) { r.setRenderTarget(this.rt); r.clearDepth(); r.render(this.gunScene, this.gunCam); }
    if (!this.q.msaa) { const gl = r.getContext(); r.setRenderTarget(this.rt); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); } // depth is finished with: phones then skip writing it to memory
    const o = this.mOut.uniforms; o.t.value = this.rt.texture; o.fringe.value = this.q.lite ? 0 : 1;
    if (this.q.bloom) {
      this.mBright.uniforms.t.value = this.rt.texture; this._pass(this.mBright, this.a1); this._blur(this.a1, this.a2, this.a1, this.a1.width, this.a1.height);
      this._blur(this.a1, this.b2, this.b1, this.b1.width, this.b1.height); this._blur(this.b1, this.b2, this.b1, this.b1.width * .55, this.b1.height * .55);
      o.b1.value = this.a1.texture; o.b2.value = this.b1.texture; o.bloom.value = 1;
    } else { o.bloom.value = 0; o.b1.value = o.b2.value = this.rt.texture; }
    this._pass(this.q.simple ? this.mOutLow : this.mOut, null);
  }
}

/* Finds the best picture this phone can draw smoothly, and remembers it for next time.
   Steps down fast when frames are late, and only steps up when there is clearly room. */
export class AutoQuality {
  constructor(g) { this.g = g; this.names = ['low', 'medium', 'high']; this.level = 1; this.reset(); this.bad = {}; }
  reset() { this.t = this.n = this.sum = 0; this.skip = .7; this.good = 0; }
  begin(level, res) { this.level = level; this.g.res = res; this.bad = {}; this.g.setQuality(this.names[level]); this.reset(); }
  set(level, res) { const g = this.g; res = Math.round(clamp(res, .5, 1) * 100) / 100; if (level === this.level && res === g.res) return; const change = level !== this.level; this.level = level; g.res = res; if (change) g.setQuality(this.names[level]); g.resize(g.w, g.h); this.reset(); this.onchange?.(level, res); }
  frame(raw) {
    if (raw > .24) return; if (this.skip > 0) { this.skip -= raw; return; } this.t += raw; this.n++; this.sum += raw; const g = this.g, avg = this.sum / this.n; if (this.t < (avg > .045 ? .7 : 1.5)) return; this.t = this.n = this.sum = 0;
    if (avg > 1 / 46) { this.good = 0; this.bad[this.level + ':' + g.res] = 1; const k = clamp(Math.sqrt(1 / 60 / avg), .6, .93); if (this.level > 0 && (avg > .04 || g.res * k < .66)) this.set(this.level - 1, this.level === 2 ? 1 : .95); else this.set(this.level, g.res * k); }
    else if (avg < 1 / 56 && ++this.good >= 5) { this.good = 0; const up = Math.round(Math.min(1, g.res + .12) * 100) / 100; if (g.res < 1 && !this.bad[this.level + ':' + up]) this.set(this.level, up); else if (g.res >= 1 && this.level < 2 && !Object.keys(this.bad).some(k => +k[0] > this.level)) this.set(this.level + 1, this.level === 1 ? 1 : .8); }
  }
}
