// All sound is made here in code: effects, plus an original synth track that builds with the action.
import { save, rnd } from './core.js';
let ac, master, fxBus, muBus, duck, muIn, echo, verb, noise, comp;
export const audio = { intensity: 0, sector: 0, on: false, pan: 0, far: 1, lite: false, heat: 0 }; let bed = null;
export function initAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; const lim2 = ac.createDynamicsCompressor(), trim = ac.createGain(); lim2.threshold.value = -5; lim2.knee.value = 2; lim2.ratio.value = 20; lim2.attack.value = .001; lim2.release.value = .07; trim.gain.value = .8; master.connect(comp).connect(lim2).connect(trim).connect(ac.destination);
    fxBus = ac.createGain(); muBus = ac.createGain(); fxBus.connect(master); muBus.connect(master);
    muIn = ac.createGain(); duck = ac.createGain(); duck.connect(muBus); muIn.connect(muBus); // duck: pads, arps and lead dip on each kick
    { echo = ac.createGain(); const l = ac.createDelay(1), r = ac.createDelay(1), f = ac.createGain(), c = ac.createBiquadFilter(), w = ac.createGain(); c.type = 'bandpass'; c.frequency.value = 1500; c.Q.value = .4; f.gain.value = .42; w.gain.value = .5; echo.connect(l); l.connect(r); r.connect(c).connect(f).connect(l); echo.l = l; echo.r = r; if (ac.createStereoPanner) { const a = ac.createStereoPanner(), b = ac.createStereoPanner(); a.pan.value = -.75; b.pan.value = .75; l.connect(a).connect(w); r.connect(b).connect(w); } else { l.connect(w); r.connect(w); } w.connect(duck); }
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, ac.sampleRate * 1.1 | 0, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .22; verb.connect(vg).connect(master); applyVolume(); audio.on = true; next = ac.currentTime + .1;
  } catch { ac = null; }
}
export function applyVolume() { if (!ac) return; fxBus.gain.setTargetAtTime(save.set.sfx * .9, ac.currentTime, .03); muBus.gain.setTargetAtTime(save.set.music * .6, ac.currentTime, .05); }
export function suspendAudio(off) { if (!ac) return; (off ? ac.suspend() : ac.resume()).catch(() => { }); if (!off) next = 0; }

// Wind, rain or furnace rumble under everything
function ambience() {
  if (!ac || bed) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = .5; g.gain.value = 0; l.frequency.value = .13; lg.gain.value = 180; l.connect(lg).connect(f.frequency); s.connect(f).connect(g).connect(fxBus); s.start(); l.start(); bed = { f, g, k: -1 };
}
export function setAmbience(k, v) { ambience(); if (!bed) return; const q = [[2600, .034], [240, .11], [620, .07], [170, .13], [95, .16]][k % 5]; if (bed.k !== k) { bed.k = k; bed.f.frequency.setTargetAtTime(q[0], ac.currentTime, .4); } bed.g.gain.setTargetAtTime(q[1] * v, ac.currentTime, .5); }
function out(g, wet, bus = fxBus) {
  if (bus === fxBus && (audio.pan || audio.far < 1)) { const v = ac.createGain(); v.gain.value = audio.far; g.connect(v); g = v; if (audio.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = audio.pan; g.connect(p); g = p; } }
  g.connect(bus); if (wet && save.set.sfx > 0) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } }
function tone(f, f2, dur, { type = 'square', v = .12, at = 0, wet = 0, a = .002, bus, cut } = {}) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(18, f2), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur); if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q).connect(g); } else o.connect(g); out(g, wet, bus); o.start(t); o.stop(t + dur + .02);
}
function hiss(dur, f, f2, { v = .2, at = 0, wet = 0, type = 'lowpass', q = .7, bus } = {}) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g); out(g, wet, bus); s.start(t, Math.random() * .5, dur + .02);
}
const last = {}; const lim = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
export const sfx = {
  pulse() { const p = rnd(.94, 1.06); hiss(.08, 5200, 900, { v: .26 }); tone(760 * p, 130, .085, { v: .13, type: 'sawtooth', cut: 3800 }); tone(170 * p, 55, .09, { v: .28, type: 'sine', wet: .12 }); },
  scatter() { hiss(.34, 4200, 180, { v: .62, wet: .4 }); tone(150, 36, .26, { type: 'triangle', v: .5 }); tone(420, 80, .07, { type: 'sawtooth', v: .16 }); hiss(.05, 2600, 2000, { v: .13, at: .3, type: 'bandpass', q: 3 }); hiss(.05, 1700, 1500, { v: .15, at: .4, type: 'bandpass', q: 3 }); },
  rail() { tone(2400, 70, .5, { type: 'sawtooth', v: .2, wet: .5, cut: 6000 }); hiss(.4, 8000, 300, { v: .42, wet: .5 }); tone(90, 30, .5, { type: 'sine', v: .55 }); },
  plasma() { tone(300, 820, .1, { type: 'sine', v: .24 }); tone(620, 110, .22, { type: 'triangle', v: .26, wet: .3 }); hiss(.12, 1800, 500, { v: .16 }); },
  storm() { if (!lim('storm', 60)) return; hiss(.1, rnd(5200, 8200), 2200, { v: .17, type: 'bandpass', q: 1.6 }); tone(rnd(110, 150), 70, .1, { type: 'sawtooth', v: .15, cut: 1500 }); tone(rnd(1500, 2600), 700, .05, { type: 'square', v: .035 }); },
  dry() { tone(1200, 900, .03, { v: .06 }); }, swap() { hiss(.05, 3200, 2400, { v: .13, type: 'bandpass', q: 2 }); hiss(.06, 1500, 1100, { v: .17, at: .08, type: 'bandpass', q: 2 }); },
  reload(d) { hiss(.05, 2400, 1700, { v: .18, type: 'bandpass', q: 2 }); hiss(.06, 1300, 900, { v: .2, at: d * .55, type: 'bandpass', q: 2 }); tone(420, 640, .06, { v: .08, at: d * .92, type: 'triangle' }); },
  hit(crit) { if (!lim('hit', 35)) return; crit ? (tone(1900, 1500, .07, { type: 'triangle', v: .24 }), tone(2850, 2500, .05, { type: 'sine', v: .12 })) : tone(980, 720, .035, { type: 'triangle', v: .15 }); },
  // Each kill in a row plays the next note up, always from the chord the music is on
  kill(n = 1) { const f = note(Math.min(n - 1, 13)); tone(f, f, .16, { type: 'triangle', v: .24, wet: .15 }); tone(f * 2, f * 2, .22, { type: 'sine', v: .13, at: .045, wet: .25 }); if (n > 7) tone(f * 1.5, f * 1.5, .14, { type: 'triangle', v: .08, at: .09, wet: .3 }); },
  multi(n) { for (let i = 0; i < Math.min(6, n + 1); i++) { const f = note(3 + i * 1); tone(f, f, .3, { type: 'sawtooth', v: .085, at: i * .045, wet: .4, cut: 3400 }); } hiss(.25, 700, 7000, { v: .12, type: 'bandpass', q: 1.2 }); if (n > 3) tone(82, 41, .4, { type: 'sine', v: .5 }); },
  card(r) { [[523], [523, 784], [523, 784, 1047, 1319], [392, 523, 659, 784, 1047, 1319, 1568, 2093]][r].forEach((f, i) => tone(f, f, .22 + r * .1, { type: r > 1 ? 'sawtooth' : 'triangle', v: r > 1 ? .08 : .13, at: i * (r > 2 ? .07 : .06), wet: .2 + r * .12, cut: 4200 })); if (r > 1) hiss(.5 + r * .15, 500, 9000, { v: .1, type: 'bandpass', q: .8, wet: .4 }); if (r > 2) tone(65, 65, 1.1, { type: 'sine', v: .4 }); },
  rankup() { [392, 523, 659, 784, 1047].forEach((f, i) => { tone(f, f, .5, { type: 'sawtooth', v: .1, at: i * .08, wet: .5, cut: 3600 }); tone(f / 2, f / 2, .5, { type: 'triangle', v: .12, at: i * .08 }); }); hiss(.9, 400, 9000, { v: .12, at: .3, type: 'bandpass', q: .8, wet: .5 }); },
  tick(k = 0) { if (!lim('tick', 42)) return; const f = 700 + k * 900; tone(f, f, .03, { type: 'square', v: .035 }); }, shake() { hiss(.07, 900, 500, { v: .3, type: 'bandpass', q: 2 }); tone(150, 90, .08, { type: 'triangle', v: .25 }); },
  sky() { tone(1600, 60, .5, { type: 'sawtooth', v: .16, wet: .5, cut: 5200 }); hiss(.5, 6000, 200, { v: .4, wet: .5 }); tone(80, 28, .6, { type: 'sine', v: .55 }); }, thunder() { hiss(.45, 7000, 160, { v: .42, wet: .5 }); tone(96, 38, .4, { type: 'sine', v: .4 }); tone(2100, 500, .07, { type: 'square', v: .04 }); }, blade() { if (!lim('blade', 90)) return; hiss(.07, 6400, 3000, { v: .15, type: 'bandpass', q: 2 }); }, slowmo() { tone(420, 90, .7, { type: 'sine', v: .22, wet: .5 }); hiss(.7, 2400, 200, { v: .12, type: 'bandpass', q: 1 }); },
  boom(k = 1) { if (!lim('boom', 45)) return; hiss(.75 * k, 2200, 60, { v: .6 * Math.min(1.2, k), wet: .5 }); tone(110, 26, .6 * k, { type: 'sine', v: .65 }); },
  hurt() { if (!lim('hurt', 90)) return; tone(220, 70, .2, { type: 'sawtooth', v: .24, cut: 1400 }); hiss(.12, 900, 200, { v: .28 }); }, shieldBreak() { tone(1500, 160, .4, { type: 'triangle', v: .22, wet: .4 }); hiss(.3, 7000, 900, { v: .18, type: 'highpass' }); },
  dash() { hiss(.28, 500, 5200, { v: .3, type: 'bandpass', q: 1.2, wet: .2 }); tone(180, 520, .16, { type: 'sine', v: .13 }); }, throwN() { hiss(.16, 900, 2400, { v: .14, type: 'bandpass' }); },
  enemyShot() { if (!lim('es', 60)) return; tone(560, 180, .14, { type: 'square', v: .07, cut: 2200 }); }, charge(d = .5) { if (lim('ch', 120)) tone(260, 980, d, { type: 'triangle', v: .07, a: d * .6 }); }, lancer() { tone(1700, 120, .4, { type: 'sawtooth', v: .17, wet: .4, cut: 5000 }); hiss(.25, 6000, 400, { v: .2 }); }, beep() { tone(1400, 1400, .05, { v: .1, type: 'square', cut: 4000 }); }, leap() { tone(150, 420, .2, { type: 'sawtooth', v: .12, cut: 1600 }); },
  over1() { tone(110, 880, .55, { type: 'sawtooth', v: .26, wet: .5, cut: 3200 }); tone(55, 220, .6, { type: 'sine', v: .5 }); hiss(.6, 300, 8000, { v: .22, type: 'bandpass', q: .9, wet: .4 }); }, over0() { tone(660, 110, .5, { type: 'sawtooth', v: .16, cut: 1800, wet: .4 }); }, full() { [659, 988, 1319].forEach((f, i) => tone(f, f, .16, { type: 'triangle', v: .14, at: i * .07, wet: .3 })); },
  block() { if (!lim('blk', 45)) return; tone(2300, 1500, .07, { type: 'square', v: .06, cut: 5000 }); hiss(.05, 5200, 3000, { v: .1, type: 'bandpass', q: 4 }); }, slash() { hiss(.16, 1800, 7000, { v: .3, type: 'bandpass', q: 1.4 }); tone(900, 300, .14, { type: 'triangle', v: .1 }); }, wing() { if (lim('wg', 70)) tone(1150, 420, .06, { type: 'square', v: .045, cut: 3600 }); }, zap() { if (!lim('zap', 90)) return; hiss(.3, 6500, 1200, { v: .26, type: 'highpass' }); tone(90, 60, .28, { type: 'sawtooth', v: .2, cut: 900 }); },
  heart() { tone(68, 40, .13, { type: 'sine', v: .5 }); tone(60, 36, .15, { type: 'sine', v: .38, at: .17 }); }, bigkill() { tone(392, 392, .1, { type: 'square', v: .07, cut: 2600 }); tone(784, 784, .22, { type: 'square', v: .07, at: .08, cut: 3000, wet: .3 }); },
  spawn() { if (lim('sp', 110)) { tone(90, 700, .45, { type: 'sine', v: .1, wet: .4 }); hiss(.4, 400, 4200, { v: .06, type: 'bandpass', q: 3 }); } }, stomp() { tone(80, 24, .5, { type: 'sine', v: .8 }); hiss(.4, 700, 60, { v: .45, wet: .3 }); }, step() { tone(62, 30, .2, { type: 'sine', v: .4 }); hiss(.1, 500, 100, { v: .12 }); },
  coin(n = 0) { if (!lim('coin', 45)) return; const p = Math.pow(2, Math.min(n, 12) / 12); tone(1320 * p, 1320 * p, .06, { type: 'triangle', v: .09 }); tone(1980 * p, 1980 * p, .11, { type: 'triangle', v: .09, at: .05 }); }, pickup() { [660, 880, 1320].forEach((f, i) => tone(f, f, .14, { type: 'triangle', v: .13, at: i * .06, wet: .2 })); },
  ui() { tone(880, 880, .035, { type: 'triangle', v: .1 }); }, buy() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .18, { type: 'triangle', v: .13, at: i * .055, wet: .25 })); }, no() { tone(200, 150, .14, { v: .1, cut: 900 }); },
  wave() { [220, 330, 440].forEach((f, i) => tone(f, f, .5, { type: 'sawtooth', v: .09, at: i * .08, wet: .5, cut: 1800 })); }, clear() { [392, 494, 587, 784].forEach((f, i) => tone(f, f, .5, { type: 'triangle', v: .13, at: i * .09, wet: .5 })); }, over() { [330, 277, 220, 165].forEach((f, i) => tone(f, f * .97, .7, { type: 'sawtooth', v: .12, at: i * .2, wet: .6, cut: 1200 })); }, alarm() { for (let i = 0; i < 3; i++) tone(440, 620, .42, { type: 'sawtooth', v: .12, at: i * .5, cut: 1700, wet: .3 }); }, warp() { tone(60, 1400, 1.1, { type: 'sine', v: .28, wet: .6 }); hiss(1.1, 200, 7000, { v: .2, type: 'bandpass', q: .8, wet: .5 }); }
};

/* ---------- music: one bar of 16 steps at a time ---------- */
const SONG = [
  { bpm: 104, root: 45, ch: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], arp: [0, 2, 1, 2, 0, 1, 2, 1] }, { bpm: 98, root: 40, ch: [[0, 3, 7], [0, 3, 8], [-2, 3, 5], [-4, 0, 3]], arp: [0, 1, 0, 2, 0, 1, 2, 2] },
  { bpm: 108, root: 43, ch: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [-1, 2, 7]], arp: [0, 1, 2, 1, 2, 1, 0, 2] }, { bpm: 116, root: 38, ch: [[0, 3, 7], [1, 5, 8], [-2, 1, 5], [-4, 0, 3]], arp: [0, 0, 2, 1, 0, 2, 1, 2] },
  { bpm: 112, root: 42, ch: [[0, 3, 7], [-5, -2, 2], [-4, 0, 3], [3, 7, 10]], arp: [0, 1, 2, 0, 1, 2, 1, 2] }];
const _ = null, LEAD = [ // one short original tune per sector
  [[12, _, _, 10, _, _, 7, _, _, _, 10, _, 7, _, 5, _], [7, _, _, _, 3, _, 5, _, 7, _, _, _, _, _, _, _]], [[0, _, _, _, 7, _, _, 6, _, _, 3, _, _, _, 0, _], [_, _, 3, _, _, 5, _, _, 7, _, _, _, 5, _, 3, _]],
  [[7, _, 12, _, _, _, 11, _, 7, _, _, _, 4, _, _, _], [9, _, _, _, 7, _, _, _, 4, _, 7, _, _, _, _, _]], [[12, _, 12, _, _, 13, _, 12, _, _, 8, _, _, 7, _, _], [12, _, 12, _, _, 10, _, 8, _, _, 7, _, 5, _, 7, _]],
  [[7, _, _, 12, _, _, 14, _, 15, _, _, _, 14, _, 12, _], [10, _, _, _, 7, _, _, 10, _, _, 12, _, _, _, _, _]]];
let next = 0, step = 0; const hz = n => 440 * Math.pow(2, (n - 69) / 12);
const note = n => { const s = SONG[audio.sector % SONG.length], c = s.ch[(step / 32 | 0) % 4]; return hz(s.root + 24 + c[n % 3] + 12 * Math.floor(n / 3)) * (s.root + 24 + 12 * Math.floor(n / 3) > 100 ? .5 : 1); };
// One music voice: up to three slightly detuned oscillators through a moving filter
function voice(f, dur, at, { v = .1, type = 'sawtooth', cut = 1200, to = cut, q = 1, n = 1, det = 7, a = .004, bus = duck, send = 0, pan = 0, hold = .6 }) {
  if (audio.lite) { n = 1; send = 0; } const t = ac.currentTime + at, g = ac.createGain(), b = ac.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(60, to), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, dur * hold)); g.gain.linearRampToValueAtTime(.0001, t + dur);
  for (let i = 0; i < n; i++) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = n > 1 ? (i / (n - 1) * 2 - 1) * det : 0; if (n > 1 && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp1(pan + (i / (n - 1) * 2 - 1) * .7); o.connect(p).connect(b); } else o.connect(b); o.start(t); o.stop(t + dur + .02); }
  b.connect(g).connect(bus); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(echo); }
}
const clamp1 = x => x < -1 ? -1 : x > 1 ? 1 : x;
function drum(k, at, v) {
  const t = ac.currentTime + at, g = ac.createGain(); g.connect(muIn);
  if (k === 'kick') { const o = ac.createOscillator(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(47, t + .09); o.frequency.exponentialRampToValueAtTime(38, t + .3); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); o.start(t); o.stop(t + .32); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(.42, t); duck.gain.linearRampToValueAtTime(1, t + .23); return; }
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(); n.buffer = noise; f.type = k === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = k === 'snare' ? 2300 : k === 'crash' ? 5200 : 8800; f.Q.value = .5; const d = k === 'snare' ? .19 : k === 'crash' ? 1.5 : k === 'open' ? .16 : .035; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(f).connect(g); n.start(t, Math.random() * .4, d + .02);
  if (k === 'snare') { const o = ac.createOscillator(), h = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(235, t); o.frequency.exponentialRampToValueAtTime(150, t + .1); h.gain.setValueAtTime(v * .9, t); h.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(h).connect(muIn); o.start(t); o.stop(t + .14); const w = ac.createGain(); w.gain.value = .3; g.connect(w).connect(verb); }
}
export function musicTick() {
  if (!ac || ac.state !== 'running' || save.set.music <= 0) return; const s = SONG[audio.sector % SONG.length], d = 60 / s.bpm / 4, I = Math.min(1, audio.intensity + audio.heat); if (next < ac.currentTime - .3) next = ac.currentTime + .05; if (echo.d !== d) { echo.d = d; echo.l.delayTime.setTargetAtTime(d * 3, ac.currentTime, .05); echo.r.delayTime.setTargetAtTime(d * 3, ac.currentTime, .05); }
  while (next < ac.currentTime + .18) {
    const at = Math.max(0, next - ac.currentTime), i = step % 16, bar = (step / 16 | 0), c = s.ch[(bar / 2 | 0) % 4], fill = bar % 8 === 7 && i > 11, R = s.root - 12 + c[0];
    // bass: pushing eighths, with sixteenths and octave jumps when it gets heated
    if (i % 2 === 0 || (I > .6 && (i % 8 === 3 || i % 8 === 7))) { const up = i % 8 === 6 ? 12 : 0; voice(hz(R + up), d * 1.75, at, { v: .22, cut: 380 + I * 1900, to: 130 + I * 260, q: 4, n: I > .5 ? 2 : 1, det: 9, bus: muIn, hold: .5 }); if (I > .4) voice(hz(R), d * 1.7, at, { v: .15, type: 'sine', cut: 400, bus: muIn }); }
    // chords
    if (i === 0) for (const n of c) voice(hz(s.root + 12 + n), d * 16.2, at, { v: .062 + I * .02, cut: 520 + I * 900, to: 700 + I * 1900, n: 3, det: 13, a: d * 2.5, hold: .82, send: .12 });
    if (I > .7 && (i === 3 || i === 6 || i === 11)) for (const n of c) voice(hz(s.root + 24 + n), d * 1.1, at, { v: .055, cut: 3800, to: 900, n: 2, det: 11, send: .25 });
    // arpeggio
    if (I > .2) { const n = c[s.arp[i % 8]] + (i > 7 ? 24 : 12); voice(hz(s.root + 12 + n), d * 1.3, at, { v: .055 + I * .045, type: 'square', cut: 1300 + I * 3200, to: 700, q: 3, send: .4, hold: .2 }); }
    // drums
    if (I > .35) { if (i % 4 === 0 && !(fill && I > .5)) drum('kick', at, .62); if (I > .65 && i === 10) drum('kick', at, .4); if (i % 8 === 4) drum('snare', at, .36); if (fill) drum('snare', at, .2 + (i - 11) * .05); drum(i % 4 === 2 ? 'open' : 'hat', at, i % 4 === 2 ? .15 : i % 2 ? .05 : .085); if (i === 0 && bar % 8 === 0) drum('crash', at, .2); }
    // tune
    if (I > .5 && bar % 4 > 1) { const m = LEAD[audio.sector % LEAD.length][bar % 2][i]; if (m !== undefined && m !== null) voice(hz(s.root + 24 + c[0] + m), d * 2.7, at, { v: .105, cut: 2800 + I * 2200, to: 1100, q: 1.6, n: 3, det: 9, a: .012, send: .45, hold: .45 }); }
    step++; next += d;
  }
}
