// Every model in the game is built here from code: bevelled boxes, tubes and balls.
import * as T from '../vendor/three.min.js';

const v = () => new T.Vector3();
const _a = v(), _b = v(), _c = v(), _n = v(), _q = new T.Quaternion(), _e = new T.Euler(), _s = v(1, 1, 1);
const col = new T.Color(), col2 = new T.Color();

// Surface presets: [metalness, roughness, glow]
export const S = { armor: [.55, .38, 0], dark: [.35, .62, 0], steel: [.95, .24, 0], gloss: [.2, .12, 0], rubber: [0, .92, 0], glow: [0, 1, 2.6], soft: [0, 1, 1.1], hot: [0, 1, 5] };

export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.base = new T.Matrix4(); this.M = new T.Matrix4(); }
  // Move everything added inside fn
  at(x, y, z, fn, rx = 0, ry = 0, rz = 0, s = 1) {
    const keep = this.base.clone();
    this.base.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s)));
    fn(this); this.base = keep; return this;
  }
  _mat(x, y, z, o) {
    _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0));
    this.M.compose(_a.set(x, y, z), _q, _s.set(1, 1, 1)).premultiply(this.base);
  }
  _tri(a, b, c, color, mat, out) {
    // out: a point on the inside, used to face the triangle outwards
    _a.copy(a); _b.copy(b); _c.copy(c);
    _n.copy(_b).sub(_a).cross(_c.clone().sub(_a)); if (_n.lengthSq() < 1e-12) return;
    if (out && _n.dot(_a.clone().sub(out)) < 0) { const t = _b.clone(); _b.copy(_c); _c.copy(t); _n.negate(); }
    _n.normalize().transformDirection(this.M);
    for (const q of [_a, _b, _c]) { q.applyMatrix4(this.M); this.p.push(q.x, q.y, q.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(color.r, color.g, color.b); this.m.push(mat[0], mat[1], mat[2]); }
  }
  // Bevelled box. tx/tz narrow the top, sz slides the top forwards.
  box(x, y, z, w, h, d, color, mat = S.armor, o = {}) {
    this._mat(x, y, z, o);
    const b = Math.min(o.b ?? .02, w * .45, h * .45, d * .45), hx = w / 2, hy = h / 2, hz = d / 2, tx = o.tx ?? 1, tz = o.tz ?? 1, sh = o.sz ?? 0, sx = o.sx ?? 0;
    const fix = p => { if (p.y > 0) { p.x = p.x * tx + sx; p.z = p.z * tz + sh; } return p; };
    const X = {}, Y = {}, Z = {}, S2 = [-1, 1];
    for (const i of S2) for (const j of S2) for (const k of S2) {
      const id = i + ',' + j + ',' + k;
      X[id] = fix(new T.Vector3(i * hx, j * (hy - b), k * (hz - b)));
      Y[id] = fix(new T.Vector3(i * (hx - b), j * hy, k * (hz - b)));
      Z[id] = fix(new T.Vector3(i * (hx - b), j * (hy - b), k * hz));
    }
    col.set(color); const edge = mat[2] ? col.clone() : col2.copy(col).lerp(new T.Color(1, 1, 1), .16).multiplyScalar(1.35).clone(), em = mat[2] ? mat : [Math.min(1, mat[0] + .25), mat[1] * .7, 0];
    const c = new T.Vector3(sx / 2, 0, sh / 2), quad = (p, q, r, s, cl, m) => { this._tri(p, q, r, cl, m, c); this._tri(p, r, s, cl, m, c); };
    const base = col.clone();
    for (const s of S2) {
      quad(X[s + ',-1,-1'], X[s + ',1,-1'], X[s + ',1,1'], X[s + ',-1,1'], base, mat);
      quad(Y['-1,' + s + ',-1'], Y['1,' + s + ',-1'], Y['1,' + s + ',1'], Y['-1,' + s + ',1'], base, mat);
      quad(Z['-1,-1,' + s], Z['1,-1,' + s], Z['1,1,' + s], Z['-1,1,' + s], base, mat);
    }
    if (b > .0005) {
      for (const i of S2) for (const j of S2) {
        quad(X[`${i},${j},-1`], Y[`${i},${j},-1`], Y[`${i},${j},1`], X[`${i},${j},1`], edge, em);
        quad(X[`${i},-1,${j}`], Z[`${i},-1,${j}`], Z[`${i},1,${j}`], X[`${i},1,${j}`], edge, em);
        quad(Y[`-1,${i},${j}`], Z[`-1,${i},${j}`], Z[`1,${i},${j}`], Y[`1,${i},${j}`], edge, em);
        for (const k of S2) this._tri(X[`${i},${j},${k}`], Y[`${i},${j},${k}`], Z[`${i},${j},${k}`], edge, em, c);
      }
    }
    return this;
  }
  _geo(g, x, y, z, color, mat, o) {
    this._mat(x, y, z, o); const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal; col.set(color);
    for (let i = 0; i < P.count; i++) {
      _a.fromBufferAttribute(P, i).applyMatrix4(this.M); _n.fromBufferAttribute(N, i).transformDirection(this.M);
      this.p.push(_a.x, _a.y, _a.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(col.r, col.g, col.b); this.m.push(...mat);
    }
    return this;
  }
  // Tubes stand along Y; use rx: Math.PI/2 to point them along Z
  cyl(x, y, z, r1, r2, h, color, mat = S.steel, o = {}) { return this._geo(new T.CylinderGeometry(r1, r2, h, o.seg || 12, 1, !!o.open), x, y, z, color, mat, o); }
  ball(x, y, z, r, color, mat = S.steel, o = {}) { const g = new T.SphereGeometry(r, o.seg || 14, o.rows || 10); if (o.s) g.scale(...o.s); return this._geo(g, x, y, z, color, mat, o); }
  ring(x, y, z, r, t, color, mat = S.steel, o = {}) { return this._geo(new T.TorusGeometry(r, t, o.rows || 6, o.seg || 20, o.arc || Math.PI * 2), x, y, z, color, mat, o); }
  // The same thing on the left and the right
  both(fn) { for (const s of [-1, 1]) fn(this, s); return this; }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aMat', new T.Float32BufferAttribute(this.m, 3));
    return g;
  }
}

const PI2 = Math.PI / 2, W = 0xffffff;
const ARM = 0x59627e, ARM2 = 0x2b3044, DK = 0x14161f, ST = 0x9aa4bf;

/* ---------- robots ----------
   A rig is a list of nodes: [name, part, parent, x, y, z]. White glow areas take the robot's own colour. */
export const PARTS = {
  hips: g => g.box(0, 0, 0, .34, .2, .24, ARM2, S.dark, { b: .03 }).box(0, .02, .125, .14, .15, .05, ARM, S.armor, { b: .015 }).box(0, .07, 0, .38, .05, .27, DK, S.rubber)
    .both((g, s) => g.box(s * .19, -.02, 0, .05, .17, .2, ARM, S.armor, { b: .015, rz: s * .12 })),
  torso: g => { for (let i = 0; i < 3; i++) g.cyl(0, .02 + i * .055, 0, .125 + i * .008, .12 + i * .008, .042, i % 2 ? DK : 0x23273a, S.dark, { seg: 12 });
    g.box(0, .32, .01, .4, .36, .27, ARM, S.armor, { b: .05, tx: 1.25, tz: 1.08 }).box(0, .36, .16, .2, .2, .06, ARM2, S.dark, { b: .02, tx: 1.2 })
      .ball(0, .36, .185, .045, W, S.glow).ring(0, .36, .19, .062, .012, ST, S.steel).box(0, .52, -.02, .36, .06, .2, DK, S.dark)
      .both((g, s) => g.box(s * .14, .3, .155, .055, .2, .05, ARM, S.armor, { b: .012, rz: -s * .16 }).box(s * .13, .47, .13, .1, .016, .03, W, S.soft)
        .box(s * .1, .3, -.18, .13, .3, .12, ARM2, S.dark, { b: .02 }).cyl(s * .1, .3, -.25, .03, .03, .26, ST).box(s * .1, .4, -.247, .06, .02, .03, W, S.glow)); },
  head: g => g.cyl(0, .02, 0, .06, .07, .1, DK, S.rubber).box(0, .17, .01, .21, .23, .25, ARM, S.armor, { b: .045, tx: .82, tz: .86 }).box(0, .175, .125, .18, .07, .05, DK, S.gloss, { b: .015 })
    .box(0, .18, .148, .15, .026, .02, W, S.hot, { b: .004 }).box(0, .07, .1, .12, .06, .08, ARM2, S.dark, { b: .015 })
    .both((g, s) => g.cyl(s * .115, .17, 0, .04, .04, .03, ST, S.steel, { rz: PI2 }).box(s * .125, .27, -.04, .012, .16, .02, DK, S.dark, { rx: -.35 })),
  armU: g => g.ball(0, 0, 0, .075, DK, S.dark).box(0, .02, 0, .2, .19, .25, ARM, S.armor, { b: .04, tx: .8, tz: .85 }).box(0, -.055, 0, .205, .022, .255, W, S.soft).cyl(0, -.18, 0, .05, .045, .22, ARM2, S.dark).cyl(0, -.31, 0, .055, .055, .11, ST, S.steel, { rz: PI2 }),
  armL: g => g.box(0, -.15, 0, .12, .26, .14, ARM, S.armor, { b: .025, tx: 1.15, tz: 1.1 }).box(0, -.13, .072, .05, .16, .02, W, S.soft).box(0, -.32, .01, .08, .1, .1, DK, S.rubber, { b: .02 }),
  gun: g => g.box(0, 0, .1, .075, .12, .42, DK, S.dark, { b: .015 }).box(0, .07, .08, .05, .03, .3, ST).cyl(0, .015, .42, .024, .028, .28, ST, S.steel, { rx: PI2 }).ring(0, .015, .5, .036, .01, W, S.glow).box(0, -.11, .12, .045, .13, .08, ARM2, S.dark, { rx: .2 })
    .both((g, s) => g.box(s * .04, .015, .12, .006, .02, .28, W, S.glow, { b: .001 })),
  legU: g => g.ball(0, 0, 0, .085, DK, S.dark).box(0, -.21, .01, .16, .36, .19, ARM, S.armor, { b: .035, tx: 1.15, tz: 1.12 }).box(0, -.2, .115, .07, .2, .03, ARM2, S.dark, { b: .01 }).cyl(0, -.43, 0, .07, .07, .15, ST, S.steel, { rz: PI2 }),
  legL: g => g.box(0, .01, .075, .13, .15, .06, ARM, S.armor, { b: .02 }).box(0, -.21, 0, .13, .34, .16, ARM2, S.dark, { b: .03, tx: 1.15, tz: 1.15 }).box(0, -.18, .085, .1, .26, .04, ARM, S.armor, { b: .015 }).box(0, -.2, .107, .02, .16, .012, W, S.soft)
    .box(0, -.43, .05, .15, .1, .3, ARM, S.armor, { b: .03, tz: .75, sz: -.03 }),
  // long-range trooper
  ltorso: g => { PARTS.torso(g); g.both((g, s) => g.box(s * .2, .55, -.12, .06, .3, .1, ARM, S.armor, { b: .015, rz: -s * .3 })); },
  lhead: g => g.cyl(0, .04, 0, .05, .06, .14, DK, S.rubber).box(0, .22, -.02, .17, .28, .3, ARM, S.armor, { b: .04, tx: .7, tz: .6, sz: -.05 }).cyl(0, .2, .15, .07, .08, .06, ST, S.steel, { rx: PI2 }).ball(0, .2, .165, .052, W, S.hot),
  lgun: g => g.box(0, 0, .1, .08, .13, .5, DK, S.dark, { b: .015 }).both((g, s) => g.box(s * .03, .02, .75, .018, .05, .8, ST, S.steel)).box(0, .02, .7, .02, .02, .7, W, S.glow).cyl(0, .11, .1, .035, .035, .26, ARM2, S.dark, { rx: PI2 }).box(0, -.12, .02, .05, .14, .1, ARM2, S.dark),
  // hound
  hbody: g => g.box(0, 0, .22, .4, .36, .5, ARM, S.armor, { b: .06, tx: .7, tz: .9 }).box(0, -.02, -.22, .28, .26, .5, ARM2, S.dark, { b: .05 }).box(0, .1, -.24, .2, .1, .46, ARM, S.armor, { b: .03 }).cyl(0, .02, 0, .15, .15, .1, DK, S.rubber, { rx: PI2 })
    .both((g, s) => g.box(s * .17, .08, .25, .02, .04, .34, W, S.glow, { rz: s * .4 }).box(s * .09, .24, .16, .025, .18, .2, ARM, S.armor, { b: .008, rx: -.7 }).box(s * .06, .2, -.24, .02, .14, .14, ST, S.steel, { b: .006, rx: -.7 })),
  hhead: g => g.cyl(0, 0, .02, .07, .09, .16, DK, S.rubber, { rx: PI2 }).box(0, .03, .22, .23, .18, .3, ARM, S.armor, { b: .04, tx: .7, tz: .9 }).box(0, -.09, .26, .15, .06, .26, ARM2, S.steel, { b: .015, rx: .15 })
    .both((g, s) => g.box(s * .085, .055, .34, .05, .035, .06, W, S.hot, { b: .008, rz: s * .35 }).box(s * .09, .15, .1, .03, .16, .08, ARM, S.armor, { b: .01, rx: -.6 }).box(s * .05, -.03, .37, .015, .06, .02, W, S.steel)),
  hlegU: g => g.ball(0, 0, 0, .08, ST).box(0, -.15, 0, .1, .3, .15, ARM, S.armor, { b: .025, tz: 1.4 }),
  hlegL: g => g.cyl(0, 0, 0, .05, .05, .11, ST, S.steel, { rz: PI2 }).box(0, -.17, 0, .06, .32, .08, ARM2, S.dark, { b: .015, tz: 1.3 }).box(0, -.35, .04, .09, .06, .14, ST, S.steel, { b: .015 }),
  // drone
  dbody: g => g.ball(0, 0, 0, .3, ARM, S.armor, { s: [1, .8, 1.1] }).box(0, .14, -.08, .3, .14, .42, ARM2, S.dark, { b: .04, tx: .6 }).cyl(0, 0, .26, .17, .2, .1, DK, S.gloss, { rx: PI2, seg: 18 }).ball(0, 0, .28, .1, W, S.hot).ring(0, 0, .31, .14, .015, ST)
    .box(0, -.26, .08, .08, .1, .3, DK, S.dark, { b: .015 }).cyl(0, -.27, .3, .022, .022, .2, ST, S.steel, { rx: PI2 })
    .both((g, s) => g.box(s * .42, .03, 0, .3, .07, .12, ARM2, S.dark, { b: .02 }).ring(s * .66, .03, 0, .25, .045, ARM, S.armor, { rx: PI2, seg: 24 }).ring(s * .66, .03, 0, .255, .012, W, S.glow, { rx: PI2, seg: 24, z: 0 }).box(s * .16, -.2, -.1, .03, .22, .04, ST, S.steel, { rz: s * .3 })),
  drotor: g => { g.cyl(0, 0, 0, .05, .05, .09, ST); for (let i = 0; i < 3; i++) g.box(0, 0, 0, .42, .008, .05, DK, S.dark, { ry: i * Math.PI / 3, b: .002 }); },
  // rolling bomb
  bcore: g => { g.ball(0, 0, 0, .3, W, S.glow); for (let i = 0; i < 3; i++) g.ring(0, 0, 0, .37, .055, i % 2 ? ARM2 : ARM, S.armor, { ry: i * Math.PI / 3, seg: 22 }); g.ring(0, 0, 0, .39, .06, ARM, S.armor, { rx: PI2, seg: 22 });
    for (const [a, b] of [[0, .4], [0, -.4]]) g.cyl(a, b, 0, .1, .1, .08, ST); g.cyl(.4, 0, 0, .1, .1, .08, ST, S.steel, { rz: PI2 }).cyl(-.4, 0, 0, .1, .1, .08, ST, S.steel, { rz: PI2 }).cyl(0, 0, .4, .1, .1, .08, ST, S.steel, { rx: PI2 }).cyl(0, 0, -.4, .1, .1, .08, ST, S.steel, { rx: PI2 }); },
  // brute
  xhips: g => g.box(0, 0, 0, .7, .36, .5, ARM2, S.dark, { b: .07 }).box(0, .02, .26, .3, .3, .1, ARM, S.armor, { b: .03 }).box(0, .16, 0, .78, .09, .56, DK, S.rubber),
  xtorso: g => g.box(0, .16, 0, .56, .3, .42, DK, S.dark, { b: .05 }).box(0, .62, .03, .98, .7, .68, ARM, S.armor, { b: .12, tx: 1.22, tz: .95 }).cyl(0, .6, .37, .2, .23, .1, ARM2, S.dark, { rx: PI2, seg: 18 }).ball(0, .6, .37, .15, W, S.glow, { s: [1, 1, .5] }).ring(0, .6, .42, .19, .03, ST)
    .box(0, .86, -.42, .8, .5, .3, ARM2, S.dark, { b: .06 }).both((g, s) => g.box(s * .4, .62, .37, .16, .5, .1, ARM2, S.dark, { b: .03, rz: -s * .12 }).box(s * .4, .66, .425, .04, .3, .02, W, S.soft, { rz: -s * .12 })
      .cyl(s * .28, 1.2, -.42, .07, .09, .36, ST).cyl(s * .28, 1.39, -.42, .05, .05, .03, W, S.glow).box(s * .3, 1.0, .1, .34, .1, .4, ARM, S.armor, { b: .03, rz: -s * .15 })),
  xhead: g => g.box(0, .1, .06, .3, .24, .3, ARM, S.armor, { b: .05, tx: .75 }).box(0, .1, .215, .24, .06, .03, W, S.hot, { b: .01 }).box(0, -.01, .19, .2, .08, .08, ARM2, S.dark, { b: .02 }),
  xarmU: g => g.box(0, .08, 0, .46, .4, .52, ARM, S.armor, { b: .1, tx: .8, tz: .85 }).box(0, -.1, 0, .47, .04, .53, W, S.soft).cyl(0, -.32, 0, .13, .12, .34, ARM2, S.dark).cyl(0, -.52, 0, .13, .13, .28, ST, S.steel, { rz: PI2 }),
  xarmL: g => { g.box(0, -.28, .02, .34, .5, .4, ARM, S.armor, { b: .07, tx: .85, tz: .9 }).box(0, -.26, .235, .1, .32, .02, W, S.soft).cyl(0, -.62, 0, .15, .17, .2, DK, S.dark); for (let i = 0; i < 4; i++) { const a = i * PI2 + .78; g.cyl(Math.cos(a) * .085, -.78, Math.sin(a) * .085, .045, .045, .34, ST); } g.ring(0, -.9, 0, .13, .025, W, S.glow, { rx: PI2 }); },
  xlegU: g => g.ball(0, 0, 0, .19, DK, S.dark).box(0, -.3, .02, .36, .5, .42, ARM, S.armor, { b: .08, tx: 1.1 }).cyl(0, -.58, 0, .15, .15, .34, ST, S.steel, { rz: PI2 }),
  xlegL: g => g.box(0, .0, .2, .3, .28, .12, ARM, S.armor, { b: .04 }).box(0, -.3, 0, .32, .5, .38, ARM2, S.dark, { b: .07, tx: .85 }).box(0, -.26, .2, .22, .36, .08, ARM, S.armor, { b: .03 }).box(0, -.26, .245, .05, .24, .02, W, S.soft).box(0, -.6, .08, .42, .18, .64, ARM, S.armor, { b: .06, tx: .8, tz: .75, sz: -.05 }),
  // boss
  whips: g => g.box(0, 0, 0, 1.5, .7, 1.1, ARM2, S.dark, { b: .16 }).cyl(0, .4, 0, .5, .55, .34, DK, S.rubber, { seg: 18 }).both((g, s) => g.cyl(s * .8, -.05, 0, .36, .36, .3, ST, S.steel, { rz: PI2, seg: 18 }).box(s * .45, -.1, .56, .4, .5, .16, ARM, S.armor, { b: .06 })),
  wtorso: g => { g.box(0, .75, 0, 2.1, 1.15, 1.5, ARM, S.armor, { b: .22, tx: 1.12, tz: .82 }).box(0, .3, .72, 1.1, .5, .35, ARM2, S.dark, { b: .1, tx: 1.2 }).cyl(0, .82, .76, .42, .5, .2, DK, S.dark, { rx: PI2, seg: 22 }).ball(0, .82, .78, .33, W, S.hot, { s: [1, 1, .5] }).ring(0, .82, .87, .42, .06, ST, S.steel, { seg: 26 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.box(Math.cos(a) * .42, .82 + Math.sin(a) * .42, .88, .1, .1, .1, ARM, S.armor, { rz: a, b: .02 }); }
    g.box(0, 1.1, -.75, 1.5, 1, .5, ARM2, S.dark, { b: .12 }).both((g, s) => g.box(s * .82, .75, .72, .26, .9, .2, ARM2, S.dark, { b: .06, rz: -s * .1 }).box(s * .82, .8, .835, .07, .6, .03, W, S.glow, { rz: -s * .1 }).cyl(s * .5, 1.75, -.8, .13, .18, .7, ST).cyl(s * .5, 2.1, -.8, .1, .1, .05, W, S.glow)
      .box(s * .45, .2, .85, .5, .1, .12, W, S.soft, { b: .02 })); },
  whead: g => g.box(0, .2, .1, .62, .46, .7, ARM, S.armor, { b: .12, tx: .7, tz: .8 }).box(0, .2, .48, .48, .13, .05, W, S.hot, { b: .02 }).box(0, -.02, .4, .4, .16, .2, ARM2, S.dark, { b: .04 }).both((g, s) => g.box(s * .32, .42, -.05, .08, .5, .22, ARM, S.armor, { b: .025, rz: -s * .3, rx: -.3 })),
  wpod: g => { g.box(0, .1, 0, .95, .85, 1.15, ARM, S.armor, { b: .16, tx: .85 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.cyl(-.26 + i * .26, -.05 + j * .28, .56, .1, .1, .08, DK, S.dark, { rx: PI2 }).cyl(-.26 + i * .26, -.05 + j * .28, .59, .06, .06, .04, W, S.glow, { rx: PI2 }); g.box(0, -.36, 0, .98, .06, 1.18, W, S.soft); },
  warm: g => { g.ball(0, 0, 0, .32, DK, S.dark).cyl(0, -.5, 0, .24, .22, .8, ARM2, S.dark).box(0, -1.05, .35, .72, .66, 1.3, ARM, S.armor, { b: .13, tx: .8 }).box(0, -1.05, .5, .74, .06, 1, W, S.soft).cyl(0, -1.05, 1.35, .27, .3, .8, DK, S.dark, { rx: PI2, seg: 16 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.cyl(Math.cos(a) * .17, -1.05 + Math.sin(a) * .17, 1.5, .06, .06, 1, ST, S.steel, { rx: PI2 }); } g.ring(0, -1.05, 1.86, .24, .05, W, S.glow); },
  wlegU: g => g.ball(0, 0, 0, .36, ST).box(0, -.55, .05, .7, 1.1, .8, ARM, S.armor, { b: .15, tx: 1.1 }).box(0, -.5, .47, .3, .7, .08, ARM2, S.dark, { b: .03 }).cyl(0, -1.15, 0, .3, .3, .75, ST, S.steel, { rz: PI2, seg: 16 }),
  wlegL: g => g.box(0, 0, .38, .55, .6, .22, ARM, S.armor, { b: .08 }).box(0, -.62, 0, .62, 1.05, .74, ARM2, S.dark, { b: .13, tx: .8 }).box(0, -.55, .4, .42, .8, .14, ARM, S.armor, { b: .05 }).box(0, -.55, .48, .1, .55, .03, W, S.glow).box(0, -1.32, .2, .95, .34, 1.5, ARM, S.armor, { b: .12, tx: .75, tz: .7, sz: -.12 })
    .both((g, s) => g.box(s * .3, -1.4, .95, .26, .22, .36, ST, S.steel, { b: .06 }))
};

/* ---------- the other three bosses ---------- */
const RU = 0x7a4e34, RU2 = 0x33261f, IC = 0xa9c4d8, IC2 = 0x40566c, CRY = [0, .12, .85], OB = 0x1d1a24, GO = 0xd0a040, GOLD = [1, .28, 0];
const crystal = (g, x, y, z, r, h, rx, rz) => g.cyl(x, y, z, 0, r, h, W, CRY, { seg: 5, rx, rz }).cyl(x, y, z, 0, r * .55, h * 1.02, W, S.glow, { seg: 5, rx, rz });
Object.assign(PARTS, {
  // Smelter: a furnace on tank tracks
  sbase: g => { g.box(0, .95, 0, 2.3, .8, 3, RU2, S.dark, { b: .14 }).box(0, 1.3, .1, 2.7, .3, 2.5, RU, S.armor, { b: .1 }).cyl(0, 1.55, 0, .95, 1.1, .35, DK, S.steel, { seg: 22 });
    g.both((g, s) => { g.box(s * 1.65, .72, 0, .95, 1.4, 3.9, RU2, S.dark, { b: .32 }).box(s * 1.65, 1.36, 0, 1.12, .2, 3.3, RU, S.armor, { b: .07 }); for (let i = 0; i < 9; i++) for (const y of [.05, 1.4]) g.box(s * 1.65, y, -1.6 + i * .4, 1, .09, .2, DK, S.steel, { b: .02 }); for (let i = 0; i < 4; i++) g.cyl(s * 2.14, .66, -1.3 + i * .87, .36, .36, .1, ST, S.steel, { rz: PI2, seg: 14 }).cyl(s * 2.2, .66, -1.3 + i * .87, .12, .12, .06, W, S.glow, { rz: PI2 }); g.box(s * 1.65, .85, 1.98, .7, .3, .1, RU, S.armor, { b: .04 }).box(s * 1.65, 1.05, 1.98, .5, .08, .1, W, S.glow, { b: .02 }); }); },
  sbody: g => { g.cyl(0, 1.25, -.1, 1.45, 1.45, 2.5, RU, S.armor, { rx: PI2, seg: 24 }).cyl(0, 1.25, 1.2, 1.2, 1.3, .16, DK, S.dark, { rx: PI2, seg: 24 }).ball(0, 1.25, 1.12, .98, W, S.hot, { s: [1, 1, .22], seg: 20 }); for (const z of [-1.2, -.4, .4, 1.22]) g.ring(0, 1.25, z, 1.46, .1, z > 1 ? ST : RU2, S.steel, { seg: 30 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.cyl(Math.cos(a) * 1.46, 1.25 + Math.sin(a) * 1.46, 1.32, .06, .06, .1, ST, S.steel, { rx: PI2, seg: 6 }); }
    g.box(0, .1, 0, 1.7, .5, 1.9, RU2, S.dark, { b: .12 }).both((g, s) => g.cyl(s * .75, 3, -.75, .24, .32, 1.5, RU2, S.steel, { seg: 14 }).ring(s * .75, 3.75, -.75, .25, .05, W, S.glow, { rx: PI2, seg: 16 }).box(s * 1.5, 1.35, -.1, .6, .9, 1.1, RU2, S.dark, { b: .12 }).box(s * 1.15, 2.35, .5, .5, .3, .8, RU, S.armor, { b: .08, rz: -s * .5 })); },
  sjaw: g => { for (let i = -2; i <= 2; i++) g.box(i * .36, .68, 0, .16, 1.36 - Math.abs(i) * .2, .12, DK, S.steel, { b: .04 }); g.box(0, .1, 0, 1.9, .2, .2, RU2, S.armor, { b: .05 }).box(0, .75, .02, 1.75, .12, .14, RU2, S.armor, { b: .04 }); },
  shead: g => g.box(0, .3, .1, 1, .6, 1, RU, S.armor, { b: .14, tx: .75, tz: .8 }).box(0, .34, .6, .78, .16, .08, W, S.hot, { b: .03 }).box(0, .66, -.05, .6, .14, .6, RU2, S.dark, { b: .04 }).both((g, s) => g.box(s * .55, .4, .1, .12, .4, .5, RU2, S.dark, { b: .03 })),
  smortar: g => { g.ball(0, 0, 0, .5, DK, S.dark).box(0, 0, .2, .85, .8, .9, RU, S.armor, { b: .14 }).cyl(0, .35, .95, .5, .42, 1.5, RU2, S.steel, { rx: 1.05, seg: 18 }).cyl(0, .72, 1.6, .56, .56, .3, RU, S.armor, { rx: 1.05, seg: 18 }).cyl(0, .8, 1.74, .4, .4, .05, W, S.glow, { rx: 1.05, seg: 18 }); },
  sarm: g => g.ball(0, 0, 0, .55, DK, S.dark).box(0, .1, 0, .95, .85, 1, RU, S.armor, { b: .16, tx: .8 }).cyl(0, -.75, 0, .27, .25, 1.2, RU2, S.steel).cyl(0, -1.35, 0, .34, .34, .8, ST, S.steel, { rz: PI2, seg: 16 }),
  shammer: g => g.cyl(0, 0, .7, .24, .28, 1.5, RU2, S.steel, { rx: PI2 }).box(0, 0, 1.75, 1.05, 1.9, 1.1, RU, S.armor, { b: .16 }).both((g, s) => g.box(0, s * .98, 1.75, 1.2, .24, 1.25, DK, S.steel, { b: .08 }).box(s * .54, 0, 1.75, .06, 1.2, .3, W, S.glow, { b: .02 })),
  // Glacier: a six-legged crystal crawler
  gbody: g => { g.box(0, 0, 0, 2.5, .95, 3.3, IC, S.armor, { b: .3, tx: .62, tz: .72 }).box(0, -.42, .05, 1.9, .4, 2.7, IC2, S.dark, { b: .14 }).box(0, .1, 0, 2.7, .1, 2.9, W, S.soft, { b: .02 }).both((g, s) => g.box(s * 1.05, .34, -.2, .5, .25, 2.4, IC, S.armor, { b: .08, rz: -s * .45 }).cyl(s * 1.2, -.2, 1.1, .3, .3, .34, IC2, S.steel, { rz: PI2 }).cyl(s * 1.25, -.2, 0, .3, .3, .34, IC2, S.steel, { rz: PI2 }).cyl(s * 1.2, -.2, -1.1, .3, .3, .34, IC2, S.steel, { rz: PI2 }));
    for (const [x, z, R, h, a, b] of [[0, -.5, .5, 2.7, -.25, 0], [.55, -.2, .36, 1.9, -.1, -.4], [-.55, -.3, .38, 2.1, -.2, .42], [.4, -1.1, .32, 1.6, -.65, -.3], [-.42, -1.15, .3, 1.5, -.7, .32], [.1, .35, .28, 1.3, .3, .05], [.85, -.8, .24, 1.15, -.35, -.75], [-.88, -.75, .24, 1.2, -.35, .75]]) crystal(g, x - Math.sin(b) * h * .4, .4 + h * .42, z + Math.sin(a) * h * .4, R, h, a, b); },
  ghead: g => g.cyl(0, 0, 0, .5, .6, .7, IC2, S.dark, { rx: PI2, seg: 16 }).box(0, .05, .6, 1.35, .8, .9, IC, S.armor, { b: .2, tx: .6, tz: .75 }).ball(0, .02, 1.02, .36, W, S.hot, { s: [1, 1, .5] }).ring(0, .02, 1.06, .4, .06, ST, S.steel, { seg: 22 }).both((g, s) => g.ball(s * .5, .2, .98, .1, W, S.hot).box(s * .4, -.42, 1.05, .16, .3, .9, ST, S.steel, { b: .05, tz: .4, rz: s * .25 }).cyl(s * .55, .62, .3, 0, .15, .8, W, CRY, { seg: 5, rx: -.6, rz: -s * .3 })),
  gleg1: g => g.ball(0, 0, 0, .36, IC2, S.steel).box(.85, 0, 0, 1.7, .5, .55, IC, S.armor, { b: .14 }).box(.85, .26, 0, 1.2, .08, .2, W, S.soft, { b: .02 }).cyl(1.7, 0, 0, .34, .34, .62, ST, S.steel, { rx: PI2, seg: 14 }),
  gleg2: g => g.box(0, -.75, 0, .46, 1.5, .5, IC, S.armor, { b: .12, tx: 1.1, tz: 1.1 }).cyl(0, -2.15, 0, .2, .02, 1.6, ST, S.steel, { seg: 6 }).box(.24, -.7, 0, .03, .9, .16, W, S.glow, { b: .01 }).cyl(.2, .2, 0, 0, .16, .8, W, CRY, { seg: 5, rz: -.5 }),
  // Overlord: a floating machine king
  otorso: g => { g.box(0, .75, 0, 2.3, 1.35, 1.25, OB, S.gloss, { b: .22, tx: 1.3, tz: .8 }).box(0, -.3, 0, 1.15, 1, .85, OB, S.dark, { b: .16, tx: 1.5, tz: 1.2 }).ball(0, .8, .58, .44, W, S.hot, { s: [1, 1, .5] }).ring(0, .8, .68, .52, .07, GO, GOLD, { seg: 28 }).ring(0, .8, .64, .68, .03, W, S.glow, { seg: 28 });
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .4, L = 2.7 - Math.abs(i - 4) * .22; g.box(Math.sin(a) * .85, -.95 - L / 2, Math.cos(a) * .3 - .25, .42, L, .1, OB, S.gloss, { b: .04, ry: a, rx: -.14, rz: Math.sin(a) * .22 }).box(Math.sin(a) * 1.0, -.95 - L * .55, Math.cos(a) * .36 - .2, .05, L * .7, .06, i % 2 ? GO : W, i % 2 ? GOLD : S.glow, { b: .01, ry: a, rx: -.14, rz: Math.sin(a) * .22 }); }
    g.both((g, s) => g.box(s * 1.75, 1.45, -.05, 1.25, .5, 1.3, OB, S.gloss, { b: .16, rz: -s * .28, tx: .8 }).box(s * 1.8, 1.72, -.05, 1.1, .08, 1.1, GO, GOLD, { b: .03, rz: -s * .28 }).cyl(s * 2.15, 2.15, -.1, 0, .16, 1.2, GO, GOLD, { seg: 5, rz: -s * .5 }).box(s * .85, .75, .62, .09, .95, .08, W, S.glow, { b: .02, rz: -s * .3 })); },
  ohead: g => { g.cyl(0, -.1, 0, .2, .26, .4, DK, S.rubber).box(0, .35, .05, .72, .8, .76, OB, S.gloss, { b: .16, tx: .82, tz: .9 }).box(0, .42, .44, .1, .5, .06, W, S.hot, { b: .02 }).both((g, s) => g.box(s * .2, .48, .44, .22, .08, .06, W, S.hot, { b: .02, rz: s * .35 }).box(s * .28, .1, .4, .1, .4, .12, GO, GOLD, { b: .03, rz: s * .15 })); for (let i = -3; i <= 3; i++) g.cyl(i * .16, .98 + (3 - Math.abs(i)) * .1, -.02 - Math.abs(i) * .05, 0, .085, .55 + (3 - Math.abs(i)) * .16, GO, GOLD, { seg: 4, rz: -i * .13 }); },
  ohalo: g => { g.ring(0, 0, 0, 2.3, .09, GO, GOLD, { seg: 48 }).ring(0, 0, 0, 2.05, .035, W, S.hot, { seg: 48 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, L = i % 3 ? .7 : 1.4; g.cyl(Math.cos(a) * (2.35 + L / 2), Math.sin(a) * (2.35 + L / 2), 0, 0, .13, L, i % 3 ? GO : W, i % 3 ? GOLD : S.glow, { seg: 4, rz: a - PI2 }); } },
  ohand: g => { g.box(0, 0, 0, 1.05, .5, 1.15, OB, S.gloss, { b: .14 }).box(0, .27, -.05, .8, .1, .85, GO, GOLD, { b: .03 }).ball(0, -.24, .05, .24, W, S.hot, { s: [1, .5, 1] }).cyl(0, 0, -.72, .42, .3, .4, OB, S.dark, { rx: PI2, seg: 14 }).ring(0, 0, -.9, .34, .06, W, S.glow, { seg: 18 }); for (let i = 0; i < 4; i++) g.box(-.39 + i * .26, -.02, .82, .2, .26, .62, OB, S.gloss, { b: .05 }).box(-.39 + i * .26, -.14, 1.28, .17, .2, .48, GO, GOLD, { b: .04, rx: .5 }); g.box(.62, -.08, .3, .24, .24, .7, OB, S.gloss, { b: .05, ry: .6 }); },
  // Leviathan: a flying serpent built from many segments (long axis is Z, facing +Z)
  vhead: g => { g.box(0, .15, .2, 1.7, 1, 2.2, 0x3a3f66, S.armor, { b: .24, tx: .62, tz: .85 }).box(0, .1, 1.75, 1.15, .62, 1.5, 0x3a3f66, S.armor, { b: .18, tx: .6, tz: .85, sz: -.1 }).box(0, -.22, 1.3, 1.0, .16, 2.2, DK, S.dark, { b: .04 }).ball(0, -.1, .75, .4, W, S.hot).box(0, .72, -.1, .3, .5, 1.7, 0xaeb6da, S.steel, { b: .08, tx: .2, tz: .6, sz: -.3 });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.cyl(s * (.46 - i * .03), -.42, 1.0 + i * .33, .07, 0, .34, 0xdfe4ff, S.steel, { seg: 5 });
    g.both((g, s) => g.box(s * .56, .42, 1.0, .1, .16, .6, W, S.hot, { b: .03, rz: s * .5, ry: s * .22 }).box(s * .95, .3, -.5, .5, .7, 1.5, 0x272a48, S.armor, { b: .14, rz: -s * .3 }).cyl(s * 1.15, .85, -1.0, 0, .2, 2.1, 0xaeb6da, S.steel, { seg: 5, rx: -1.15, rz: -s * .35 }).cyl(s * .8, .2, -1.35, 0, .16, 1.5, W, S.glow, { seg: 5, rx: -1.4, rz: -s * .3 })); },
  vjaw: g => { g.box(0, -.12, .85, .92, .26, 2.0, 0x272a48, S.armor, { b: .08, tx: 1.05 }).box(0, .03, .9, .5, .05, 1.7, W, S.soft, { b: .01 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.cyl(s * .4, .16, .55 + i * .33, 0, .06, .3, 0xdfe4ff, S.steel, { seg: 5 }); },
  vseg: g => { g.cyl(0, 0, 0, .74, .8, 1.15, 0x3a3f66, S.armor, { rx: PI2, seg: 10 }).cyl(0, 0, -.72, .56, .56, .5, DK, S.rubber, { rx: PI2, seg: 10 }).ring(0, 0, .5, .78, .08, 0xaeb6da, S.steel, { seg: 20 }).ring(0, 0, -.1, .81, .045, W, S.glow, { seg: 20 }).box(0, .9, -.1, .16, .8, .9, 0xaeb6da, S.steel, { b: .04, tz: .35, sz: -.35 }).box(0, .72, 0, .5, .3, 1, 0x272a48, S.armor, { b: .08, tx: .6 }).box(0, -.72, 0, .7, .2, .9, 0x272a48, S.armor, { b: .06 }); g.both((g, s) => g.box(s * .95, .1, -.15, .75, .1, .8, 0x272a48, S.armor, { b: .03, rz: s * .35, tz: .5 }).box(s * 1.25, .22, -.2, .1, .06, .5, W, S.glow, { b: .01, rz: s * .35 })); },
  vtail: g => { g.cyl(0, 0, 0, .3, .6, 1.4, 0x3a3f66, S.armor, { rx: -PI2, seg: 10 }).ring(0, 0, .3, .55, .05, W, S.glow, { seg: 18 }); for (let i = 0; i < 4; i++) { const a = i * PI2 + .78; g.box(Math.cos(a) * .6, Math.sin(a) * .6, -.9, .9, .08, 1.5, 0xaeb6da, S.steel, { b: .02, rz: a, tz: .4, sz: -.3 }); } g.cyl(0, 0, -1.4, .2, 0, 1.6, W, S.hot, { rx: PI2, seg: 6 }); },
  // guard's shield, mender, phantom blades
  shield: g => { g.box(0, 0, 0, .84, 1.36, .07, ARM, S.armor, { b: .06 }).box(0, .3, .045, .5, .13, .03, DK, S.gloss, { b: .02 }).box(0, .3, .06, .42, .035, .02, W, S.hot, { b: .004 }).box(0, -.25, .05, .1, .6, .03, W, S.soft, { b: .01 }); g.both((g, s) => g.box(s * .47, 0, -.05, .22, 1.3, .06, ARM2, S.armor, { b: .04, ry: s * .5 }).box(s * .405, 0, .05, .03, 1.2, .03, W, S.glow, { b: .006 }).box(s * .2, -.25, .045, .1, .45, .03, ARM2, S.dark, { b: .02, rz: s * .2 })); },
  mbody: g => { g.ball(0, 0, 0, .3, 0xc9d4de, S.armor, { seg: 16 }).ball(0, 0, .2, .15, W, S.hot).box(0, .34, 0, .1, .34, .1, W, S.glow, { b: .02 }).box(0, .34, 0, .34, .1, .1, W, S.glow, { b: .02 }).cyl(0, -.34, 0, .05, .16, .22, ARM2, S.dark); g.both((g, s) => g.box(s * .3, -.02, -.06, .1, .34, .3, ARM2, S.armor, { b: .03, rz: s * .2 })); },
  mring: g => { g.ring(0, 0, 0, .62, .045, 0xc9d4de, S.armor, { rx: PI2, seg: 28 }); for (let i = 0; i < 4; i++) { const a = i * PI2; g.box(Math.cos(a) * .62, 0, Math.sin(a) * .62, .16, .12, .16, ARM2, S.armor, { b: .03, ry: -a }).box(Math.cos(a) * .7, 0, Math.sin(a) * .7, .03, .06, .1, W, S.glow, { b: .006, ry: -a }); } },
  blade: g => g.box(0, -.12, 0, .07, .3, .1, ARM2, S.dark, { b: .015 }).box(0, -.62, .03, .022, .95, .12, ST, S.steel, { b: .01, tx: 1, tz: 1.3 }).box(0, -.62, .1, .012, .95, .02, W, S.hot, { b: .002 }),
  // bits of broken cover, and barrels
  chunk: g => g.box(0, 0, 0, .5, .36, .42, 0x6a6f86, S.armor, { b: .06, tx: .7, tz: .8 }).box(.05, .1, .2, .3, .05, .05, W, S.soft, { b: .01 }),
  barrel: g => { g.cyl(0, .55, 0, .36, .36, 1.06, 0xb0301c, S.armor, { seg: 16 }).cyl(0, 1.1, 0, .31, .35, .06, ST, S.steel, { seg: 16 }).cyl(0, .55, 0, .368, .368, .26, W, S.glow, { seg: 16, open: 1 }); for (const y of [.08, .36, .76, 1.05]) g.ring(0, y, 0, .365, .028, ST, S.steel, { rx: PI2, seg: 18, rows: 5 }); }
});

const HUMAN = (torso, head, gun) => [
  ['hips', 'hips', null, 0, .98, 0], ['torso', torso, 'hips', 0, .12, 0], ['head', head, 'torso', 0, .56, .02],
  ['armUL', 'armU', 'torso', -.34, .44, 0], ['armLL', 'armL', 'armUL', 0, -.31, 0], ['armUR', 'armU', 'torso', .34, .44, 0], ['armLR', 'armL', 'armUR', 0, -.31, 0], ['gun', gun, 'armLR', 0, -.34, .06],
  ['legUL', 'legU', 'hips', -.13, -.06, 0], ['legLL', 'legL', 'legUL', 0, -.44, 0], ['legUR', 'legU', 'hips', .13, -.06, 0], ['legLR', 'legL', 'legUR', 0, -.44, 0]];
export const RIGS = {
  trooper: HUMAN('torso', 'head', 'gun'),
  lancer: HUMAN('ltorso', 'lhead', 'lgun'),
  guard: [...HUMAN('torso', 'head', 'gun'), ['shield', 'shield', 'hips', -.12, .3, .56]],
  phantom: [...HUMAN('ltorso', 'lhead', 'blade').map(n => n[0] === 'gun' ? ['bladeR', 'blade', 'armLR', 0, -.26, 0] : n), ['bladeL', 'blade', 'armLL', 0, -.26, 0]],
  mender: [['hips', 'mbody', null, 0, 0, 0], ['ring', 'mring', 'hips', 0, 0, 0]],
  hound: [['hips', 'hbody', null, 0, .72, 0], ['head', 'hhead', 'hips', 0, .1, .5],
    ['f1U', 'hlegU', 'hips', -.2, -.04, .32], ['f1L', 'hlegL', 'f1U', 0, -.3, 0], ['f2U', 'hlegU', 'hips', .2, -.04, .32], ['f2L', 'hlegL', 'f2U', 0, -.3, 0],
    ['b1U', 'hlegU', 'hips', -.16, -.04, -.38], ['b1L', 'hlegL', 'b1U', 0, -.3, 0], ['b2U', 'hlegU', 'hips', .16, -.04, -.38], ['b2L', 'hlegL', 'b2U', 0, -.3, 0]],
  drone: [['hips', 'dbody', null, 0, 0, 0], ['r1', 'drotor', 'hips', -.66, .03, 0], ['r2', 'drotor', 'hips', .66, .03, 0]],
  bomber: [['hips', 'bcore', null, 0, .46, 0]],
  brute: [['hips', 'xhips', null, 0, 1.42, 0], ['torso', 'xtorso', 'hips', 0, .16, 0], ['head', 'xhead', 'torso', 0, 1.0, .18],
    ['armUL', 'xarmU', 'torso', -.82, .82, 0], ['armLL', 'xarmL', 'armUL', 0, -.52, 0], ['armUR', 'xarmU', 'torso', .82, .82, 0], ['armLR', 'xarmL', 'armUR', 0, -.52, 0],
    ['legUL', 'xlegU', 'hips', -.27, -.12, 0], ['legLL', 'xlegL', 'legUL', 0, -.6, 0], ['legUR', 'xlegU', 'hips', .27, -.12, 0], ['legLR', 'xlegL', 'legUR', 0, -.6, 0]],
  warden: [['hips', 'whips', null, 0, 2.85, 0], ['torso', 'wtorso', 'hips', 0, .5, 0], ['head', 'whead', 'torso', 0, 1.35, .45],
    ['podL', 'wpod', 'torso', -1.55, 1.25, -.1], ['podR', 'wpod', 'torso', 1.55, 1.25, -.1], ['armUL', 'warm', 'torso', -1.5, .75, 0], ['armUR', 'warm', 'torso', 1.5, .75, 0],
    ['legUL', 'wlegU', 'hips', -.85, -.15, 0], ['legLL', 'wlegL', 'legUL', 0, -1.18, 0], ['legUR', 'wlegU', 'hips', .85, -.15, 0], ['legLR', 'wlegL', 'legUR', 0, -1.18, 0]],
  smelter: [['hips', 'sbase', null, 0, 0, 0], ['torso', 'sbody', 'hips', 0, 1.7, 0], ['jaw', 'sjaw', 'torso', 0, .5, 1.36], ['head', 'shead', 'torso', 0, 2.62, .1], ['armUL', 'smortar', 'torso', -2.1, 1.5, 0], ['armUR', 'sarm', 'torso', 2.1, 1.5, 0], ['armLR', 'shammer', 'armUR', 0, -1.35, 0]],
  glacier: [['hips', 'gbody', null, 0, 2.15, 0], ['head', 'ghead', 'hips', 0, -.05, 1.6], ...[[1, 1.15], [1, 0], [1, -1.15], [-1, 1.15], [-1, 0], [-1, -1.15]].flatMap(([x, z], i) => [['l' + i, 'gleg1', 'hips', x * 1.35, -.2, z], ['k' + i, 'gleg2', 'l' + i, 1.7, 0, 0]])],
  leviathan: [['hips', 'vhead', null, 0, 0, 0], ['jaw', 'vjaw', 'hips', 0, -.32, .25], ...Array.from({ length: 13 }, (_, i) => ['s' + i, 'vseg', null, 0, 0, 0]), ['s13', 'vtail', null, 0, 0, 0]],
  overlord: [['hips', 'otorso', null, 0, 4.4, 0], ['head', 'ohead', 'hips', 0, 1.6, .1], ['halo', 'ohalo', 'hips', 0, 1.2, -.95], ['handL', 'ohand', 'hips', -3.1, -.6, 1.2], ['handR', 'ohand', 'hips', 3.1, -.6, 1.2]]
};

/* ---------- weapons held by the player (pointing along -Z) ---------- */
const GM = 0x3a4056, GM2 = 0x1b1e2a, GA = 0x7a86a8;
const hand = (g, x, y, z, s) => { // glove and forearm
  g.box(x, y, z, .075, .085, .09, 0x20232f, S.rubber, { b: .02 }); for (let i = 0; i < 4; i++) g.box(x - s * .035, y - .028 + i * .02, z - .03, .035, .016, .05, 0x2c3040, S.dark, { b: .006 });
  g.at(x + s * .012, y - .03, z + .06, q => q.box(0, 0, .16, .08, .08, .3, GM2, S.dark, { b: .02, tx: 1.05 }).box(0, .045, .16, .05, .012, .2, GM, S.armor, { b: .004 }).box(0, .053, .16, .01, .004, .16, W, S.soft, { b: 0 }).box(0, 0, .02, .1, .1, .03, GA, S.steel, { b: .01 }).cyl(0, 0, .34, .05, .055, .16, GM2, S.rubber, { rx: PI2 }), .72, s * .3, 0);
};
export const GUNS = {
  pulse: { body: g => { g.box(0, 0, 0, .062, .085, .34, GM, S.armor, { b: .012 }).box(0, .048, .01, .04, .02, .3, GM2, S.dark, { b: .004 }).box(0, .005, -.24, .05, .06, .18, GM2, S.dark, { b: .01 }).cyl(0, .008, -.37, .014, .016, .14, GA, S.steel, { rx: PI2 }).cyl(0, .008, -.44, .022, .022, .05, GM2, S.dark, { rx: PI2 })
      .box(0, -.085, .1, .036, .12, .05, GM2, S.rubber, { b: .01, rx: .3 }).box(0, -.005, .22, .045, .075, .13, GM, S.armor, { b: .014, tz: .9 }).box(0, .085, -.02, .034, .042, .07, GM2, S.dark, { b: .008 }).box(0, .1, .017, .018, .005, .003, W, S.soft, { b: 0 });
      for (let i = 0; i < 5; i++) g.box(0, .042, -.18 - i * .027, .03, .008, .012, GA, S.steel, { b: .002 }); g.both((g, s) => g.box(s * .032, .012, -.05, .003, .012, .22, W, S.glow, { b: 0 }).box(s * .026, .005, -.24, .003, .02, .13, W, S.soft, { b: 0 })); hand(g, .002, -.075, .1, 1); hand(g, -.004, -.055, -.22, -1); },
    slide: g => g.box(.034, .022, .04, .014, .022, .07, GA, S.steel, { b: .004 }), mag: g => g.box(0, -.1, -.06, .034, .13, .06, GM2, S.dark, { b: .008, rx: -.15 }).box(0, -.1, -.093, .014, .08, .004, W, S.glow, { b: 0, rx: -.15 }), muzzle: [0, .008, -.5], len: .5 },
  scatter: { body: g => { g.box(0, 0, .02, .078, .09, .26, GM, S.armor, { b: .014 }).both((g, s) => g.cyl(s * .02, .018, -.27, .019, .019, .36, GA, S.steel, { rx: PI2 }).box(s * .041, .005, .02, .003, .03, .16, W, S.glow, { b: 0 })).cyl(0, -.022, -.24, .015, .015, .3, GM2, S.dark, { rx: PI2 }).box(0, .018, -.44, .092, .05, .035, GM2, S.dark, { b: .008 })
      .box(0, -.085, .1, .04, .12, .055, GM2, S.rubber, { b: .01, rx: .35 }).box(0, -.02, .23, .05, .085, .16, 0x4a3324, S.gloss, { b: .016 }); for (let i = 0; i < 4; i++) g.cyl(.047, .012, -.04 + i * .036, .012, .012, .05, 0xff7a2a, S.soft); hand(g, .002, -.075, .1, 1); },
    slide: g => { g.box(0, -.022, -.2, .06, .05, .13, GM2, S.dark, { b: .01 }); for (let i = 0; i < 4; i++) g.box(0, -.022, -.155 - i * .03, .064, .054, .01, GM, S.dark, { b: .003 }); hand(g, -.004, -.055, -.2, -1); }, mag: g => g.box(0, -.05, .0, .02, .01, .02, GM2, S.dark), muzzle: [0, .018, -.5], len: .5 },
  rail: { body: g => { g.box(0, 0, .04, .07, .1, .34, GM2, S.dark, { b: .014 }).both((g, s) => g.box(s * .025, .012, -.36, .014, .055, .5, GA, S.steel, { b: .004, tx: .8 })).box(0, .012, -.35, .012, .012, .46, W, S.hot, { b: 0 }); for (let i = 0; i < 4; i++) g.box(0, .012, -.2 - i * .1, .078, .078, .024, GM, S.armor, { b: .012 });
      g.cyl(0, .09, .02, .025, .025, .18, GM2, S.dark, { rx: PI2 }).cyl(0, .09, -.075, .021, .021, .005, W, S.soft, { rx: PI2 }).box(0, .06, .02, .02, .04, .05, GM, S.dark).box(0, -.09, .12, .036, .12, .05, GM2, S.rubber, { b: .01, rx: .3 }).box(0, -.01, .26, .05, .09, .14, GM, S.armor, { b: .016 }).both((g, s) => g.box(s * .037, 0, .05, .003, .05, .2, W, S.glow, { b: 0 })); hand(g, .002, -.08, .12, 1); hand(g, -.004, -.055, -.18, -1); },
    slide: g => g.box(.04, .03, .1, .02, .02, .05, GA), mag: g => g.cyl(0, -.075, -.03, .032, .032, .1, GM, S.armor, { rx: PI2 }).cyl(0, -.075, -.03, .034, .034, .03, W, S.glow, { rx: PI2 }), muzzle: [0, .012, -.64], len: .64 },
  plasma: { body: g => { g.box(0, 0, .04, .1, .11, .3, GM, S.armor, { b: .022 }).cyl(0, .01, -.2, .06, .05, .2, GM2, S.dark, { rx: PI2, seg: 16 }).cyl(0, .01, -.32, .07, .06, .06, GA, S.steel, { rx: PI2, seg: 16 }).cyl(0, .01, -.352, .05, .05, .005, W, S.glow, { rx: PI2, seg: 16 }); for (let i = 0; i < 3; i++) g.ring(0, .01, -.13 - i * .05, .062, .008, W, S.glow);
      g.box(0, .07, .05, .05, .04, .2, GM2, S.dark, { b: .01 }).box(0, -.09, .12, .04, .12, .055, GM2, S.rubber, { b: .01, rx: .3 }).both((g, s) => g.box(s * .056, .01, .05, .012, .06, .18, GM2, S.dark, { b: .004 }).cyl(s * .03, .1, .05, .012, .012, .18, GA, S.steel, { rx: PI2 })); hand(g, .002, -.08, .12, 1); hand(g, -.004, -.075, -.18, -1); },
    slide: g => g.box(0, .105, 0, .03, .02, .06, GA), mag: g => g.ball(0, -.07, -.02, .045, W, S.glow).ring(0, -.07, -.02, .048, .01, GM, S.armor), muzzle: [0, .01, -.4], len: .4 }
};
GUNS.storm = { body: g => { g.box(0, 0, .05, .08, .1, .3, GM, S.armor, { b: .02 }).box(0, .06, .04, .05, .03, .22, GM2, S.dark, { b: .008 }).cyl(0, .01, -.2, .026, .034, .3, GM2, S.dark, { rx: PI2, seg: 12 }); for (let i = 0; i < 5; i++) g.ring(0, .01, -.1 - i * .055, .05 - i * .004, .0085, i % 2 ? GA : W, i % 2 ? S.steel : S.glow, { seg: 18 }); g.ball(0, .01, -.4, .036, W, S.hot, { seg: 12 }); for (const a of [.5, 2.6, 4.7]) g.box(Math.cos(a) * .06, .01 + Math.sin(a) * .06, -.36, .014, .014, .17, GA, S.steel, { b: .003, rx: Math.sin(a) * .28, ry: -Math.cos(a) * .28 });
  g.box(0, -.09, .12, .038, .12, .052, GM2, S.rubber, { b: .01, rx: .3 }).box(0, -.005, .25, .06, .09, .12, GM, S.armor, { b: .016 }).both((g, s) => g.box(s * .043, .01, .06, .003, .035, .2, W, S.glow, { b: 0 })); hand(g, .002, -.08, .12, 1); hand(g, -.004, -.06, -.16, -1); },
  slide: g => g.ring(0, .01, -.4, .058, .006, GA, S.steel, { seg: 16 }), mag: g => g.cyl(0, -.075, -.02, .03, .03, .09, GM, S.armor).cyl(0, -.075, -.02, .032, .032, .04, W, S.glow), muzzle: [0, .01, -.45], len: .45 };
export function buildParts() { const out = {}; for (const k in PARTS) { const g = new Geo(); PARTS[k](g); out[k] = g.build(); } return out; }
export function buildGuns() {
  const out = {};
  for (const k in GUNS) { out[k] = { muzzle: GUNS[k].muzzle }; for (const p of ['body', 'slide', 'mag']) { const g = new Geo(); GUNS[k][p](g); out[k][p] = g.build(); } }
  return out;
}
