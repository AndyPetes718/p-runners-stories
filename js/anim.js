// Bevægelserne. Hver bevægelse er nogle få stillinger, og spillet regner alle billederne imellem dem ud, 60 i sekundet eller flere.
// Løb og gang regnes helt ud: fødderne følger jorden, og armene svinger modsat benene. Skelettet ligger i js/rig.js.
const smooth = t => t * t * (3 - 2 * t);
const mixP = (A, B, k) => A.map((a, i) => a + (B[i] - a) * k);
const pose = (base, o) => { const P = base.slice(); for (const k in o) P[F_[k]] = o[k]; return P; };

// ---------- Grundstillinger ----------
//                  x    y    p    c    h    w    nx   ny    np  fx   fy    fp   ax   ay at  bx  by bt r
const RELAX = [0, 21.9, 0, 0.03, 0.02, 0.75, 1.6, -14.8, -1, 2.4, -14.7, -1, -2.6, 0, 0, 2.8, 0, 0, 0]; // står afslappet
const GUARD = [0, 19.2, 0.06, 0.13, 0.06, 0.75, 7.4, 1.6, -1, 7.6, 0.4, -1, -8.5, 0, -0.3, 7.5, 0, 0, 0]; // klar til kamp
const CROUCH = pose(GUARD, { y: 12, p: 0.28, c: 0.42, h: 0.1, nx: 7, ny: 0.5, fx: 8, fy: -1, ax: -7.5, at: -0.6, bx: 5.5 });
const BLOCK = pose(GUARD, { x: -1.2, y: 18.6, c: 0.05, h: 0.2, w: 0.5, nx: 6.8, ny: 5.2, fx: 5.6, fy: 5.4, np: -0.85, fp: -0.85 });
const LOWBLOCK = pose(CROUCH, { x: -0.8, c: 0.3, h: 0.25, w: 0.5, nx: 6.8, ny: 4.6, fx: 6, fy: 4.8, np: -0.85, fp: -0.85 });
const LYING = pose(RELAX, { x: 1, y: 4.3, p: 0, c: 0.05, h: 0.08, w: 0.9, nx: -2.4, ny: -13.6, np: -0.6, fx: 5.5, fy: -11.5, fp: -0.7, ax: -2.2, ay: -17.6, at: -0.3, bx: 1.6, by: -15.6, bt: -0.3, r: -1.52 });
const BALL = pose(CROUCH, { x: 0, y: 8, p: 0.75, c: 1.3, h: 1.95, w: 0.35, nx: -2, ny: -8.2, fx: -1, fy: -8.4, ax: 4, ay: 0.4, at: -0.4, bx: 5.5, by: 0.8, bt: -0.4 });

// ---------- Slag og spark ----------
// [tid, ændringer fra kampstillingen]. 0-1 er optakten, 1-2 er når det rammer, 2-3 er vejen tilbage
const HIT = {
  jab: [[0.5, { x: -0.8, c: 0.06, w: 0.5, fx: 5, fy: 1, nx: 6.6 }], [1, { x: 3.6, y: 18.6, c: 0.24, h: 0.1, w: 1.1, fx: 15.6, fy: 1.4, fp: -0.3, nx: 5.6, ny: 2.6, bx: 11, at: -0.6 }], [2, { x: 3.2, y: 18.6, c: 0.22, w: 1.05, fx: 14.4, fy: 1.4, fp: -0.5, nx: 5.8, ny: 2.4, bx: 11, at: -0.5 }], [2.45, { x: 1.6, w: 0.8, fx: 8.4, fy: 1.6, bx: 9 }]],
  cross: [[0.5, { x: -1.2, y: 18.8, w: 1.1, c: 0.04, nx: 4.6, ny: 0.6, fx: 8 }], [1, { x: 4.8, y: 18, p: 0.14, c: 0.32, h: 0.16, w: -0.8, nx: 15.7, ny: 1, np: -0.25, fx: 4.2, fy: 2, ax: -6.5, at: -0.95, bx: 9.5 }], [2, { x: 5, y: 17.9, p: 0.14, c: 0.36, h: 0.18, w: -0.9, nx: 14.6, ny: 0.4, np: -0.4, fx: 4, fy: 2, ax: -6.5, at: -1, bx: 9.5 }], [2.5, { x: 2, w: 0.1, nx: 8, ny: 1, at: -0.6, bx: 9 }]],
  hook: [[0.55, { x: -0.6, y: 18, w: 0.25, c: 0.08, fx: 3, fy: -4, fp: -0.5, nx: 6 }], [1, { x: 3.4, y: 18.6, w: 1.2, c: 0.2, h: 0.05, fx: 12, fy: 2.2, fp: 0.85, nx: 5.4, ny: 2.4, bx: 10, at: -0.8 }], [2, { x: 3.4, w: 1.45, c: 0.16, fx: 6.5, fy: 3.4, fp: 0.95, nx: 5.2, ny: 2.2, bx: 10, at: -0.8 }], [2.5, { x: 1.4, w: 1, fx: 5, fy: 1, fp: 0, bx: 9 }]],
  body: [[0.5, { y: 17, c: 0.32, w: 1.05, nx: 3, ny: -5 }], [1, { x: 4.4, y: 16.2, p: 0.22, c: 0.58, h: 0.24, w: -0.55, nx: 14.4, ny: -3.4, np: -0.4, fx: 5, fy: 3.4, ax: -7.5, at: -0.9, bx: 10 }], [2, { x: 4.4, y: 16.2, p: 0.22, c: 0.6, h: 0.24, w: -0.6, nx: 13.4, ny: -3.6, np: -0.5, fx: 5, fy: 3.4, ax: -7.5, at: -0.9, bx: 10 }], [2.5, { x: 2, y: 17.6, c: 0.3, w: 0.3, nx: 8, ny: -1 }]],
  elbow: [[0.5, { x: 0.5, w: 1.1, c: 0.05, nx: 1.5, ny: -6, np: -0.6 }], [1, { x: 6, y: 18.2, c: 0.28, h: 0.05, w: -0.75, nx: 0.8, ny: -3.6, np: 1, fx: 4, fy: 0, ax: -5, at: -0.8, bx: 11 }], [2, { x: 6.4, y: 18.2, c: 0.3, w: -1, nx: -0.5, ny: -4, np: 1, fx: 4, fy: 0, ax: -5, at: -0.8, bx: 11 }], [2.5, { x: 3, w: 0, nx: 5, ny: -2, np: 0, bx: 9.5 }]],
  upper: [[0.55, { x: -0.6, y: 13.4, p: 0.3, c: 0.55, h: 0.1, w: 1.15, nx: 1, ny: -9, fx: 6, fy: 1, at: -0.5 }], [1, { x: 4.4, y: 20, p: 0, c: -0.02, h: -0.05, w: -0.4, nx: 11, ny: 6, np: -0.9, fx: 3, fy: -3, ax: -5, at: -1.05, bx: 9 }], [1.6, { x: 4.6, y: 21.4, p: -0.1, c: -0.24, h: -0.3, w: -0.8, nx: 5.5, ny: 14.4, np: -0.5, fx: 1, fy: -6, ax: -4, at: -1.2, bx: 9 }], [2.3, { x: 4, y: 20.6, c: -0.16, h: -0.2, w: -0.6, nx: 5.6, ny: 12.6, np: -0.7, fx: 3, fy: -4, ax: -5, at: -1, bx: 9 }]],
  hammer: [[0.45, { x: -1, y: 20, c: -0.12, h: 0, w: 1.15, nx: -1, ny: 11, np: -0.7, fx: 9, fy: 2 }], [0.75, { x: -0.4, y: 20.6, c: -0.2, w: 1.2, nx: -4, ny: 11.5, np: -0.8, fx: 10, fy: 2 }], [1, { x: 5, y: 17.4, p: 0.24, c: 0.5, h: 0.3, w: -0.55, nx: 13.6, ny: 3, np: -0.3, fx: 3, fy: -4, at: -0.9, bx: 10.5 }], [1.6, { x: 5.4, y: 16, p: 0.3, c: 0.68, h: 0.4, w: -0.8, nx: 11, ny: -7, np: -0.4, fx: 1, fy: -6, at: -0.9, bx: 10.5 }], [2.3, { x: 4.4, y: 16.6, c: 0.5, h: 0.2, w: -0.3, nx: 9, ny: -6, fx: 4, fy: -3, at: -0.7, bx: 10 }]],
  high: [[0.5, { x: 1.6, y: 20.4, p: -0.05, c: -0.04, w: 0.1, ax: 3, ay: 11, at: -0.9, bx: 3.5, nx: 4, ny: -2 }], [1, { x: 3, y: 21, p: -0.42, c: -0.62, h: -0.12, w: -0.5, ax: 20.5, ay: 32, at: 0.95, bx: 1.6, nx: -5, ny: -9, fx: 7, fy: 0.5 }], [2, { x: 3, y: 21, p: -0.42, c: -0.6, h: -0.12, w: -0.75, ax: 18.5, ay: 33.5, at: 1, bx: 1.6, nx: -6, ny: -8, fx: 7, fy: 0.5 }], [2.45, { x: 2, y: 20.6, p: -0.12, c: -0.15, w: 0, ax: 6, ay: 14, at: -0.4, bx: 3, nx: 3, ny: -3 }]],
  side: [[0.55, { x: 1.6, y: 20.4, p: -0.1, c: -0.12, w: -0.15, ax: 5, ay: 13.5, at: 0.2, bx: 2.5, nx: 5, ny: -1 }], [1, { x: 4.4, y: 20.6, p: -0.4, c: -0.72, h: -0.2, w: -0.6, ax: 29, ay: 19.6, at: 1.35, bx: 2, nx: 1, ny: -7, fx: 5, fy: 0.5 }], [2, { x: 4, y: 20.6, p: -0.4, c: -0.7, h: -0.2, w: -0.6, ax: 28, ay: 19.6, at: 1.35, bx: 2, nx: 1, ny: -7, fx: 5, fy: 0.5 }], [2.45, { x: 2, y: 20.4, p: -0.12, c: -0.2, w: 0, ax: 6, ay: 12, at: 0.1, bx: 3 }]],
  lowk: [[0.5, { x: 1, y: 19, c: 0.02, w: 0.3, ax: -5, ay: 5, at: -1, bx: 6 }], [1, { x: 2, y: 19, p: -0.12, c: -0.2, w: -0.5, ax: 19.5, ay: 3.4, at: 0.3, bx: 4, nx: 3, ny: -4, fx: 7 }], [2, { x: 2, y: 19, p: -0.12, c: -0.18, w: -0.7, ax: 18, ay: 5.4, at: 0.2, bx: 4, nx: 2, ny: -5, fx: 7 }], [2.5, { x: 1.4, y: 19.4, c: 0, w: 0.2, ax: 4, ay: 5, at: -0.4, bx: 5 }]],
  sweep: [[0.55, { x: -1, y: 11.5, p: 0.2, c: 0.4, w: 1, nx: 2, ny: -6, ax: -10, at: -0.7, bx: 5 }], [1, { x: -2, y: 9.4, p: -0.1, c: 0.02, h: 0.02, w: -0.3, nx: -7, ny: -10, fx: 7, fy: 0, ax: 22, ay: 0.6, at: 0.55, bx: 3.5, bt: -0.5 }], [2, { x: -2, y: 9.4, p: -0.1, c: 0.05, w: -0.9, nx: -6, ny: -10, fx: 7, fy: 0, ax: 17.5, ay: 0.6, at: 0.4, bx: 3.5, bt: -0.5 }], [2.45, { x: -1, y: 12, c: 0.3, w: -0.2, nx: 2, ny: -7, ax: 3, ay: 1, at: -0.3, bx: 5 }]],
  spin: [[0.35, { x: 0.6, y: 18.4, w: 1.5, c: 0.16, nx: 5, ny: -1, fx: 5, fy: -1 }], [0.62, { x: 1.6, y: 19.6, w: -1.5, c: 0.1, h: 0.05, nx: 4, ny: -2, fx: 4, fy: -2, ax: -3, ay: 3, at: -0.9, bx: 3 }], [1, { x: 3.4, y: 21, p: -0.42, c: -0.56, h: -0.05, w: -1.2, ax: 23.5, ay: 30, at: 1.1, bx: 1.4, nx: 6, ny: -5, fx: -8, fy: -3 }], [2, { x: 3.4, y: 21, p: -0.38, c: -0.46, w: -0.6, ax: 16, ay: 32, at: 0.8, bx: 1.4, nx: 5, ny: -6, fx: -6, fy: -4 }], [2.4, { x: 2.4, y: 20.4, p: -0.1, c: -0.1, w: 0.1, ax: 5, ay: 13, at: -0.4, bx: 3, nx: 5, ny: -3 }]],
  knee: [[0.5, { x: 1.4, y: 19.4, w: 0.8, c: 0.2, ax: -8, at: -1, nx: 11, ny: 2.6, fx: 9, fy: 2.6 }], [1, { x: 6, y: 21.4, p: -0.16, c: -0.16, h: 0.05, w: -0.45, ax: 8.4, ay: 13.4, at: -0.9, bx: 3.6, bt: -0.3, nx: 7, ny: -5, fx: 6, fy: -5 }], [2, { x: 5.8, y: 21.2, p: -0.14, c: -0.12, w: -0.4, ax: 8, ay: 13, at: -0.9, bx: 3.6, bt: -0.2, nx: 7, ny: -5, fx: 6, fy: -5 }], [2.45, { x: 3, y: 20, ax: 2, ay: 5, at: -0.5, bx: 5 }]],
  flyk: [[0.6, { x: -1, y: 13, p: 0.25, c: 0.45, w: 0.8, nx: -4, ny: -9, fx: 0, fy: -9 }], [1, { x: 2, y: 20, p: -0.3, c: -0.34, h: 0, w: -0.45, ax: 27, ay: 13, at: 1.3, bx: 1.5, by: 9, bt: -0.9, nx: -5, ny: -5, fx: 7, fy: 0 }], [2, { x: 2, y: 19.6, p: -0.3, c: -0.3, w: -0.45, ax: 26, ay: 10, at: 1.3, bx: 1, by: 6, bt: -0.9, nx: -5, ny: -5, fx: 7, fy: 0 }], [2.4, { x: 2, y: 13, p: 0.2, c: 0.4, w: 0.4, nx: 3, ny: -7, fx: 6, fy: -5, bx: 8 }]],
  dash: [[0.55, { x: -2, y: 14.6, p: 0.32, c: 0.55, h: 0.1, w: 1.15, nx: -4, ny: -6, fx: 8, fy: 0 }], [1, { x: 6, y: 16.6, p: 0.36, c: 0.62, h: 0.12, w: -0.85, nx: 15.8, ny: 2, np: -0.2, fx: -2, fy: -7, ax: -12.5, at: -1, bx: 12 }], [2, { x: 6, y: 16.4, p: 0.36, c: 0.64, h: 0.14, w: -0.95, nx: 15, ny: 1, np: -0.3, fx: -3, fy: -7, ax: -12, at: -1, bx: 12 }], [2.5, { x: 3, y: 17.6, c: 0.34, w: 0, nx: 8, ny: -1, fx: 5, fy: -2, bx: 10 }]],
  slide: [[0.45, { x: -1, y: 11, p: 0.1, c: 0.2, w: 0.4 }], [1, { x: -5, y: 5.4, p: -0.62, c: -0.72, h: -0.1, w: -0.15, nx: -6, ny: -7.5, fx: 6, fy: 2, ax: 15.5, ay: 1.2, at: 0.75, bx: 4, by: 0, bt: 0 }], [2, { x: -5, y: 5.4, p: -0.6, c: -0.68, h: -0.1, w: -0.15, nx: -6, ny: -7.5, fx: 6, fy: 1, ax: 15, ay: 1, at: 0.7, bx: 4 }], [2.5, { x: -1, y: 11, p: 0.2, c: 0.4, w: 0.4, nx: 3, ny: -7, ax: -2, bx: 6 }]],
};
// ---------- Andre bevægelser. Tiden er i 60-dele af et sekund ----------
const SEQ = {
  fly: [GUARD, [0, { y: 20, c: 0.2, ax: -1, ay: 8, at: -0.8, bx: 3, by: 10, bt: -0.6 }], [5, { x: 1, y: 20, p: -0.28, c: -0.24, h: 0.02, w: -0.45, ax: 26, ay: 11, at: 1.25, bx: 1, by: 9, bt: -1, nx: -5, ny: -6, fx: 7, fy: 0 }], [60, { x: 1, y: 20, p: -0.24, c: -0.18, w: -0.4, ax: 25, ay: 8.5, at: 1.2, bx: 0, by: 6, bt: -1, nx: -5, ny: -4, fx: 7, fy: 1 }]],
  toss: [GUARD, [0, {}], [6, { x: 5.5, y: 18, c: 0.3, w: 0.1, nx: 14.5, ny: 0.5, fx: 13.5, fy: 1.5, bx: 11, at: -0.7 }], [11, { x: 2, y: 17.6, c: 0.06, w: 0.2, nx: 9, ny: 0, fx: 8.5, fy: 1, bx: 9 }], [16, { x: 1, y: 15.8, p: 0.1, c: 0.16, w: -1.1, nx: 6, ny: 5, fx: 6, fy: 7, bx: 6 }], [21, { x: -1, y: 18.4, p: -0.1, c: -0.34, h: -0.2, w: -1.5, nx: -6, ny: 6, np: 0.8, fx: -7, fy: 5, fp: 0.8, bx: 5 }], [27, { x: -1, y: 18, c: -0.1, w: -0.9, nx: -6, ny: -7, fx: -5, fy: -6 }], [36, {}]],
  choke: [GUARD, [0, { y: 17, c: 0.3 }], [11, { x: 4, y: 19.4, c: 0.16, w: -0.1, nx: 13, ny: 2, np: 0.6, fx: 12, fy: 3 }], [16, { x: 3, y: 19.6, c: -0.06, w: 0.1, nx: 9.5, ny: 2.6, np: 0.5, fx: 9, fy: 3.4 }], [29, { x: 2.4, y: 19, c: -0.12, h: 0.05, w: 0.15, nx: 8.8, ny: 2, np: 0.5, fx: 8.6, fy: 3 }], [36, { x: 4, y: 14.5, p: 0.25, c: 0.55, h: 0.4, w: 0.2, nx: 9, ny: -7, fx: 9, fy: -6 }], [46, {}]],
  flurry: [GUARD, [0, { x: 3, c: 0.3, w: 1.1, fx: 15, fy: 1.5, fp: -0.3, nx: 4, ny: 0 }], [3, { x: 3, c: 0.3, w: 0, fx: 8, nx: 8 }], [6, { x: 4, c: 0.38, w: -0.9, nx: 15, ny: 0.5, np: -0.3, fx: 4, fy: 0 }], [9, { x: 3, c: 0.34, w: 0.2, nx: 7, ny: -2, fx: 5, fy: -3 }], [12, { x: 4, c: 0.3, w: 1.25, fx: 12, fy: 2.4, fp: 0.7, nx: 4, ny: -4 }], [15, { x: 3, c: 0.44, w: 0.2, nx: 7, ny: -5, fx: 7 }], [18, { x: 4.4, y: 17.4, c: 0.52, w: -0.7, nx: 14, ny: -3, np: -0.4, fx: 5, fy: 1 }], [21, { x: 3, c: 0.36, w: 0.4, nx: 7, fx: 8 }], [24, { x: 3, c: 0.3, w: 1.1, fx: 15, fy: 1.5, fp: -0.3, nx: 4, ny: 0 }]],
  hh: [GUARD, [0, {}], [3, { x: -2.6, y: 18.8, p: -0.1, c: -0.38, h: -0.75, w: 1.15, nx: 1, ny: -9, fx: 3, fy: -7, bt: 0.2 }], [8, { x: -2.6, y: 18.2, c: -0.22, h: -0.3, w: 1, nx: 3, ny: -8, fx: 5, fy: -5 }], [21, {}]],
  gh: [GUARD, [0, {}], [4, { x: -3.4, y: 17.2, p: 0.16, c: 0.82, h: 1, w: 0.4, nx: 5, ny: -7.5, fx: 3, fy: -8, ax: -9.5 }], [10, { x: -3, y: 16.8, p: 0.14, c: 0.7, h: 0.75, w: 0.45, nx: 5, ny: -7, fx: 4, fy: -7 }], [22, {}]],
  lh: [GUARD, [0, {}], [4, { x: -1, y: 15.4, p: 0.1, c: 0.4, h: 0.5, w: 0.5, nx: 6, ny: -6, fx: 8, fy: -7, bx: 2.5, by: 2, bt: -0.5 }], [10, { x: -1, y: 16, c: 0.34, h: 0.3, w: 0.6, nx: 6, ny: -4, fx: 8, fy: -5, bx: 4, bt: -0.3 }], [21, {}]],
  up: [LYING, [0, {}], [7, { x: 0, y: 6, p: 0.3, c: 0.75, h: 0.6, w: 0.5, nx: -8, ny: -7, fx: 5, fy: -9, ax: 9, ay: -5, bx: 11, by: -2, r: -0.6 }], [14, { x: 0, y: 9.6, p: 0.3, c: 0.75, h: 0.4, w: 0.4, nx: 5, ny: -11, fx: 7, fy: -10, ax: -8, ay: 0, at: -1.2, bx: 6.5, by: 0, bt: 0, r: 0 }], [24, Object.fromEntries(FIELDS.map((k, i) => [k, GUARD[i]]))]],
  land: [GUARD, [0, { y: 13, p: 0.3, c: 0.5, nx: 0, ny: -10, fx: 2, fy: -9 }], [3, { y: 11.4, p: 0.34, c: 0.62, h: 0.3, nx: 3, ny: -9, fx: 6, fy: -8 }], [12, { y: 16.6, c: 0.3 }]],
  stomp: [GUARD, [0, { y: 20, ax: 0, ay: 6, at: -0.6, bx: 4, by: 8, bt: -0.5 }], [6, { y: 21, p: 0.05, c: 0.1, h: 0.25, w: 0.4, ax: 2, ay: 10, at: -0.4, bx: 5, by: 12.5, bt: -0.3, nx: -8, ny: 5, np: 0.5, fx: 8, fy: 7 }], [10, { y: 21, p: 0, c: 0.12, h: 0.35, w: 0.4, ax: -1.4, ay: -0.6, at: -0.1, bx: 2.4, by: 0, bt: 0, nx: -10, ny: 7, np: 0.5, fx: 8, fy: 9 }]],
  throwIt: [GUARD, [0, { w: 1.1, c: -0.05, nx: -5, ny: 8, np: -0.6 }], [5, { x: 3, w: -0.5, c: 0.3, nx: 12, ny: 5, np: -0.4 }], [10, { w: 1.1, c: -0.05, nx: -5, ny: 8, np: -0.6 }]],
  win: [RELAX, [0, {}], [16, { c: -0.04, h: -0.04, w: 0.9, fx: 3.6, fy: 6, fp: -0.8 }], [28, { c: -0.1, h: -0.14, w: 0.95, y: 22, fx: 2.6, fy: 14.6, fp: -0.4, ax: -3.6, bx: 3.8 }], [999, { c: -0.1, h: -0.14, w: 0.95, y: 22, fx: 2.6, fy: 14.6, fp: -0.4, ax: -3.6, bx: 3.8 }]],
  pick: [GUARD, [0, { y: 16, c: 0.4 }], [12, { x: 1, y: 11, p: 0.5, c: 1.15, h: 0.8, w: 0.2, nx: 5, ny: -13, fx: 3, fy: -10 }], [22, { x: 1, y: 11, p: 0.5, c: 1.1, h: 0.7, w: 0.2, nx: 4, ny: -12, fx: 3, fy: -10 }], [36, { c: 0.1, nx: 6, ny: -5 }]],
  kneel: [GUARD, [0, { y: 9.6, p: 0.2, c: 0.6, h: 0.8, nx: 5, ny: -10.5, fx: 7, fy: -9, ax: -8, at: -1.2, bx: 6.5 }], [40, { y: 9.8, p: 0.16, c: 0.5, h: 0.5, nx: 5, ny: -10.5, fx: 7, fy: -9, ax: -8, at: -1.2, bx: 6.5 }]],
  call: [RELAX, [0, {}], [10, { w: 0.6, c: 0.06, nx: 3.6, ny: 3.4, np: -0.7, fx: 15, fy: 1.6, fp: -0.3 }], [99, { w: 0.6, c: 0.06, nx: 3.6, ny: 3.4, np: -0.7, fx: 15, fy: 1.6, fp: -0.3 }]],
};
// Blød kurve gennem stillingerne uden at skyde over målet
const track = (keys, t) => {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1].slice(); if (t >= keys[n - 1][0]) return keys[n - 1][1].slice();
  let i = 0; while (keys[i + 1][0] < t) i++;
  const [t0, A] = keys[i], [t1, B] = keys[i + 1], h = t1 - t0, u = (t - t0) / h, Z = keys[i - 1], Q = keys[i + 2], u2 = u * u, u3 = u2 * u;
  return A.map((a, k) => {
    const d = (B[k] - a) / h, d0 = Z ? (a - Z[1][k]) / (t0 - Z[0]) : 0, d2 = Q ? (Q[1][k] - B[k]) / (Q[0] - t1) : 0, m0 = d0 * d > 0 ? 2 * d0 * d / (d0 + d) : 0, m1 = d2 * d > 0 ? 2 * d * d2 / (d + d2) : 0;
    return a * (2 * u3 - 3 * u2 + 1) + B[k] * (3 * u2 - 2 * u3) + h * (m0 * (u3 - 2 * u2 + u) + m1 * (u3 - u2));
  });
};
const HITS = {}, SEQS = {};
for (const k in HIT) HITS[k] = [[0, GUARD], ...HIT[k].map(([t, o]) => [t, pose(GUARD, o)]), [3, GUARD]];
for (const k in SEQ) SEQS[k] = SEQ[k].slice(1).map(([t, o]) => [t, pose(SEQ[k][0], o)]);
// m: angrebet fra js/moves.js. Bevægelsen strækkes, så den rammer præcis, når angrebet gør
const hitPose = (m, t) => SEQS[m.clip] ? track(SEQS[m.clip], t) : track(HITS[m.clip], t < m.hit[0] ? t / m.hit[0] : t < m.hit[1] ? 1 + (t - m.hit[0]) / (m.hit[1] - m.hit[0]) : 2 + (t - m.hit[1]) / (m.dur - m.hit[1]));

// ---------- Gang og løb ----------
const table = (T, v) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < v) i++; const [a, ...A] = T[i], [b, ...B] = T[i + 1], k = clamp((v - a) / (b - a), 0, 1); return A.map((q, j) => lerp(q, B[j], k)); };
//            fart  i jorden  løft  hofte  lænet  drej  arme  albue
const GAIT = [[0, 0.68, 1.5, 21.6, 0.02, 0.2, 0.3, 0], [0.5, 0.62, 2.6, 21.4, 0.05, 0.22, 0.6, 0.05], [1.07, 0.58, 3, 21.2, 0.08, 0.28, 0.85, 0.22], [2.15, 0.32, 10.5, 20.4, 0.24, 0.42, 1, 1], [3.05, 0.26, 13, 20, 0.36, 0.5, 1.15, 1]];
const footAt = (f, duty, reach, lift) => { // f: 0-1 gennem ét skridt. Returnerer x, y og fodens vinkel
  if (f < duty) { const u = f / duty; return [lerp(reach * 0.46, -reach * 0.54, u), 0, u < 0.15 ? 0.3 * (1 - u / 0.15) : u > 0.55 ? -1.05 * ((u - 0.55) / 0.45) ** 1.4 : 0]; }
  const u = (f - duty) / (1 - duty), s = u - Math.sin(u * 2 * Math.PI) / (2 * Math.PI) * 0.55;
  return [lerp(-reach * 0.54, reach * 0.46, s), lift * Math.sin(Math.PI * u ** 0.7) ** 1.3, lerp(-1.05 - lift * 0.035, 0.3, smooth(clamp(u * 1.15, 0, 1)))];
};
const wrap1 = f => ((f % 1) + 1) % 1;
const gait = (e, v) => {
  const [duty, lift, hip, lean, turn, swing, bend] = table(GAIT, v), f = wrap1(e.gait), reach = 21.5, A = footAt(f, duty, reach, lift), B = footAt(wrap1(f + 0.5), duty, reach, lift);
  const s = Math.cos((f - duty * 0.5 + 0.02) * 2 * Math.PI), bob = Math.cos((f - duty * 0.5) * 4 * Math.PI), run = clamp((v - 0.8) / 1, 0, 1); // s: 1 når det nære ben er fremme
  const hand = q => { const k = q * swing; return [lerp(k * 6.5 + 0.8, k * 6.6 + 1.2, bend), lerp(-14.9 + k * k * 1.2, -7.4 + k * 4.6 + Math.abs(k) * 0.6, bend)]; };
  const arm = Math.sin((f - duty * 0.5 + 0.27) * 2 * Math.PI), [nx, ny] = hand(-arm), [fx, fy] = hand(arm);
  return [0, hip + bob * lerp(0.35, -1.1, run), lean * 0.7, lean + 0.03 * bob * run, lean * 0.35, 0.5 + arm * turn, nx, ny, -1, fx, fy, -1, A[0], A[1], A[2], B[0], B[1], B[2], 0];
};
const stride = v => 21.5 / table(GAIT, v)[0]; // hvor langt ét helt skridt rækker, så fødderne ikke glider
// Skridt i kampstilling: den ene fod flyttes, mens den anden står fast
const shuffle = (e, base, len = 15) => {
  const f = wrap1(e.gait), P = base.slice(), foot = (q, i, x) => { const d = 0.56, u = q < d ? q / d : (q - d) / (1 - d); P[i] = x + (q < d ? lerp(len * 0.28, -len * 0.28, u) : lerp(-len * 0.28, len * 0.28, smooth(u))); if (q >= d) { P[i + 1] = 1.7 * Math.sin(Math.PI * u); P[i + 2] = -0.35 * Math.sin(Math.PI * u); } };
  foot(f, 12, base[12]); foot(wrap1(f + 0.5), 15, base[15]);
  P[1] += 0.5 * Math.cos(f * 4 * Math.PI); P[5] += 0.12 * Math.sin(f * 2 * Math.PI); P[7] += 0.4 * Math.sin(f * 4 * Math.PI); P[10] += 0.4 * Math.cos(f * 4 * Math.PI);
  return P;
};

// ---------- Alle tilstande ----------
const breathe = (P, b, k = 1) => { const s = Math.sin(b), q = Math.sin(b * 0.5 + 1), z = Math.sin(b * 0.31); P[0] += 0.5 * q * k; P[1] += 0.35 * s * k; P[3] += 0.018 * s * k; P[4] += 0.02 * q * k; P[5] += 0.05 * z * k; P[6] += 0.35 * q * k; P[7] += 0.45 * Math.sin(b + 0.9) * k; P[9] -= 0.4 * z * k; P[10] += 0.5 * Math.sin(b + 1.7) * k; return P; };
// Sigter i vinklen a (opad er minus). legs: stillingen for benene
const aiming = (e, legs, a, gun) => {
  const P = legs.slice(), long = gun !== 'pistol', rec = (e.rec || 0), ca = Math.cos(a), sa = -Math.sin(a), K = long ? 6.4 - rec * 2 : 15 - rec * 3;
  P[3] = legs[3] * 0.4 + (long ? 0.1 : 0.03) - sa * 0.16 - rec * 0.07; P[4] = -sa * 0.5 + 0.02; P[5] = long ? 0.45 : 0.5;
  const S = [Math.sin(P[2]) * BONE.back + Math.sin(P[3]) * BONE.chest, 0], sw = BONE.shoulder * Math.sin(P[5]), up = long ? -0.8 : 1.4; void S;
  P[6] = K * ca - sa * up + sw * 0.5; P[7] = K * sa + ca * up + rec * 1.6; P[8] = long ? -0.8 : -0.35;
  const L = long ? 13.6 - rec * 2 : 14 - rec * 3; P[9] = L * ca - sa * (up - 0.6) - sw * 1.5; P[10] = L * sa + ca * (up - (long ? 0.2 : 0.6)) + rec * 1.4; P[11] = -0.6;
  return P;
};
const tuck = (o, r, high) => { const P = BALL.slice(), x = 4.6, y = 3.4, cr = Math.cos(r), sr = Math.sin(r); P[18] = r; P[0] = -(x * cr + y * sr); P[1] = high - (y * cr - x * sr); P[12] += P[0]; P[15] += P[0]; P[13] += P[1] - 8; P[16] += P[1] - 8; return P; };
const airborne = (e, base) => { // hop: benene trækkes op på vej op og strækkes før landing
  const u = smooth(clamp((e.vy + 4) / 7.5, 0, 1)), up = pose(base, { y: 21.2, p: 0.08, c: 0.16, ax: -6.5, ay: 1.5, at: -1.1, bx: 5, by: 10, bt: -0.5, nx: 3, ny: -9, fx: 8, fy: 2 }), dn = pose(base, { y: 21, p: 0.02, c: 0.1, h: 0.16, ax: -4.5, ay: 1.6, at: -0.45, bx: 4.5, by: 3, bt: -0.1, nx: -2, ny: -6, fx: 6, fy: -3 });
  const P = mixP(up, dn, u), k = Math.sin(u * Math.PI); P[13] += 4 * k; P[16] += 1.5 * k; return P;
};
const falling = (e, t) => { // slået omkuld: kroppen vipper bagover, mens den flyver
  const u = clamp(t / 16, 0, 1), fly = pose(LYING, { y: 13, p: -0.1, c: -0.2, h: 0.35, nx: 6, ny: 6, np: -0.5, fx: 9, fy: 8, ax: 6, ay: -5, at: -0.4, bx: 10, by: -1, bt: -0.3, r: -1.05 });
  const P = mixP(pose(GUARD, { x: -2, c: -0.4, h: -0.6, nx: 2, ny: -4, fx: 5, fy: 0 }), fly, smooth(clamp(u * 1.4, 0, 1))); P[18] = -1.3 * smooth(u); P[8] = -0.5; return P;
};
const MOTION = {
  idle: e => breathe(RELAX.slice(), e.beat * 0.8, 0.6), guard: e => breathe(GUARD.slice(), e.beat * 1.5), tired: e => breathe(pose(GUARD, { y: 18.2, c: 0.3, h: 0.24, ny: -1.5, fy: -2.5 }), e.beat * 2.3, 1.5),
  walk: (e, o) => gait(e, o.v), shuffle: (e, o) => shuffle(e, GUARD, o.len), crouch: e => breathe(CROUCH.slice(), e.beat, 0.5),
  sneak: e => { const P = gait(e, 0.85), Q = pose(P, { y: 13.4 + (P[1] - 21), p: 0.42, c: 0.72, h: 0.14 }); Q[12] *= 0.8; Q[15] *= 0.8; Q[6] += 3; Q[9] += 3; Q[7] = -9 + P[6] * 0.2; Q[10] = -9 + P[9] * 0.2; return Q; },
  block: e => breathe(BLOCK.slice(), e.beat, 0.5), lowblock: e => breathe(LOWBLOCK.slice(), e.beat, 0.4),
  jump: e => airborne(e, GUARD), leap: e => airborne(e, RELAX), fall: (e, o) => falling(e, o.t), lie: () => LYING.slice(),
  wall: () => pose(GUARD, { x: -1, y: 21, c: -0.08, h: 0.3, w: 0.1, nx: 7, ny: 8, fx: 7.5, fy: 4, ax: 3.6, ay: 4, at: 0.9, bx: 4.4, by: 11, bt: 0.8 }),
  roll: (e, o) => { const u = clamp(o.t / o.n, 0, 1), k = smooth(clamp(Math.min(u / 0.16, (1 - u) / 0.2), 0, 1)), r = Math.PI * 2 * (u * 0.35 + smooth(u) * 0.65), P = mixP(pose(CROUCH, { c: 0.7, h: 0.6 }), tuck(0, r, 10.6), k); P[18] = r; return P; },
  flip: (e, o) => { const u = Math.abs(o.r) / (Math.PI * 2), k = smooth(clamp(Math.min(u / 0.18, (1 - u) / 0.2), 0, 1)), P = mixP(airborne(e, GUARD), tuck(0, o.r, 22), k); P[18] = o.r; return P; },
  vault: (e, o) => { const u = 1 - o.v / 20, k = Math.sin(clamp(u, 0, 1) * Math.PI); return pose(GUARD, { y: 20.5, p: 0.3 * (1 - u), c: 0.55 - 0.5 * u, h: 0.1, w: 0.5, nx: 6 - 10 * u, ny: -14.6, np: -0.4, fx: 6 + 3 * u, fy: -4 + 5 * u, ax: -9 + 17 * u, ay: 3 + 10 * k, at: -0.9 + 0.9 * u, bx: -4 + 16 * u, by: 5 + 11 * k, bt: -0.7 + 0.8 * u, r: 0.22 * k }); },
  dizzy: e => { const s = Math.sin(e.beat * 1.1), q = Math.sin(e.beat * 0.73 + 1); return pose(GUARD, { x: s * 1.8, y: 19 + 0.6 * q, c: 0.22 + 0.16 * q, h: 0.45 + 0.28 * s, w: 0.8 + 0.2 * q, nx: 2.5 + s, ny: -14 , fx: 4 + q, fy: -13.6, ax: -6, at: 0, bx: 5.5 }); },
  held: (e, o) => pose(GUARD, { x: -1, y: 19.6, c: -0.12, h: -0.25 + 0.1 * Math.sin(o.t * 0.5), w: 0.9, nx: 6, ny: 1, fx: 7, fy: 2, at: -0.7 }),
  shocked: e => { const j = () => Math.sin(e.beat * 40 + j.n++ * 2.1) * 0.8; j.n = 0; return pose(GUARD, { y: 19, c: 0.1 + j() * 0.06, h: -0.2 + j() * 0.1, w: 0.9, nx: 4 + j(), ny: -9 + j(), fx: 7 + j(), fy: -8 + j(), at: -0.4 }); },
  aim: (e, o) => { const v = o.v || 0, P = o.low ? pose(CROUCH, { y: 10, p: 0.02, c: 0.02, ax: -7.5, at: -1.2, bx: 6.5 }) : o.air ? airborne(e, RELAX) : v > 0.3 ? gait(e, v) : breathe(pose(GUARD, { y: 20, p: 0.02, w: 0.2, ax: -6.5, bx: 6 }), e.beat, 0.35); if (v > 0.3 && !o.low && !o.air) { P[2] *= 0.6; } return aiming(e, P, o.a || 0, o.gun || 'pistol'); },
  remote: e => pose(RELAX, { c: 0.04, w: 0.5, y: 21, ax: -4.5, bx: 4.5, nx: 14.6, ny: 2.4 + 0.3 * Math.sin(e.beat * 3), np: -0.4, fx: 2, fy: -14 }),
};
// Vælger bevægelse og glider over i den. name: fra MOTION eller SEQS, eller 'hit' med o.m = angrebet
const animate = (e, name, o = {}) => {
  const v = Math.abs(e.vx || 0), back = (e.vx || 0) * e.dir < 0 ? -1 : 1, len = name === 'shuffle' ? (o.len || 15) * 0.56 / 0.56 : name === 'sneak' ? 31 : stride(v);
  e.gait = (e.gait || 0) + v / len * back / (BODY_OF[e.fig] ? BODY_OF[e.fig].size : 1);
  e.beat = (e.beat || 0) + (o.breath || 0.05);
  if (e.ground && !e.wasDown && e.fall > 1.5) e.landK = clamp(e.fall / 5.5, 0.3, 1);
  e.wasDown = e.ground; if (!e.ground) e.fall = e.vy;
  e.landK = (e.landK || 0) * 0.86; e.rec = (e.rec || 0) * 0.8;
  e.face = e.face === undefined ? e.dir : e.face + clamp(e.dir - e.face, -0.34, 0.34);
  const T = name === 'hit' ? hitPose(o.m, o.t) : SEQS[name] ? track(SEQS[name], o.t) : MOTION[name](e, o), key = name + (o.m ? o.m.clip : ''), t = o.t || 0;
  // Ny bevægelse: afstanden fra den gamle stilling svinder ind over nogle få billeder, så intet hopper
  if (e.pose && (key !== e.mKey || t < e.mT - 1)) {
    e.off = e.pose.map((q, i) => q - T[i]); e.off[18] = Math.atan2(Math.sin(e.off[18]), Math.cos(e.off[18])); e.offT = 0; e.offN = o.blend || (o.m ? Math.max(4, Math.min(8, o.m.hit[0])) : 9);
  }
  e.mKey = key; e.mT = t; e.fr = name;
  if (e.off) { const u = ++e.offT / e.offN; if (u >= 1) e.off = null; else { const k = (1 - u) * (1 - u) * (1 + 2 * u); for (let i = 0; i < T.length; i++) T[i] += e.off[i] * k; } }
  // Vægt: kroppen hænger lidt efter, når farten ændrer sig, og knæene fjedrer ved landing
  const acc = clamp(((e.vx || 0) - (e.vxWas || 0)) * e.dir, -1.2, 1.2); e.vxWas = e.vx || 0;
  e.lagV = ((e.lagV || 0) + acc * -0.035 - (e.lag || 0) * 0.09) * 0.8; e.lag = clamp((e.lag || 0) + e.lagV, -0.25, 0.25);
  if (!T[18] && !e.off) { T[3] += e.lag; T[4] -= e.lag * 0.5; }
  if (e.landK > 0.02 && T[1] > 14) { T[1] -= e.landK * 5.5; T[3] += e.landK * 0.28; T[2] += e.landK * 0.14; }
  e.pose0 = e.pose && Math.abs(e.x - (e.poseX ?? e.x)) < 40 ? e.pose : T; e.pose = T; e.poseX = e.x;
  e.gun = o.gun ? [o.gun, (o.a || 0) - (e.rec || 0) * 0.18] : null;
  F3.pose(e, name, o);
};
const facing = e => { const f = e.face === undefined ? e.dir : e.face; return Math.abs(f) < 0.3 ? 0.3 * (Math.sign(f) || e.dir) : f; };
// Stillingen lige nu, også mellem to opdateringer på hurtige skærme
const poseNow = e => { const k = G.mix === undefined ? 1 : G.mix; if (k >= 1 || !e.pose0 || e.pose0 === e.pose) return e.pose; const P = mixP(e.pose0, e.pose, k), d = e.pose[18] - e.pose0[18]; if (Math.abs(d) > Math.PI) P[18] = e.pose[18]; return P; };

const BW = 190, BH = 150, OX = 95, OY = 110, buf = G.canvas(BW, BH);
// Tegner en figur, som animate() har sat i en stilling
G.figure = (c, e, o = {}) => {
  const id = o.fig || e.fig, dir = o.dir || facing(e), k = (o.size || 1) * BODY_OF[id].size, ground = o.shadow, m = c.getTransform(), scale = Math.hypot(m.a, m.b) * k;
  if (!e.pose) animate(e, 'idle');
  const P = poseNow(e), tre = F3.vis(id, e); // tre: figuren er i 3D
  if (ground !== undefined && ground !== null) { // skyggen følger fødderne
    const d = clamp((ground - e.y) / 90, 0, 0.8), flat = Math.abs(P[18]) > 1 && P[1] < 8, a = tre && e.sky3 ? e.sky3[0] - 3 : flat ? -21 : Math.min(P[12], P[15], P[0]) - 4, b = tre && e.sky3 ? e.sky3[1] + 3 : flat ? 20 : Math.max(P[12], P[15], P[0]) + 6, w = clamp((b - a) / 2 + 2, 9, 24) * (1 - d * 0.5) * k;
    c.save(); c.globalAlpha *= 0.62 * (1 - d); c.translate(e.x + (a + b) / 2 * dir * k, ground + 0.6); c.scale(1, 0.17);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#000000b0'); g.addColorStop(1, '#00000000');
    c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
  }
  const paint = q => { if (tre) { q.scale(k, k); F3.tegn(q, e, dir); return; } q.scale(dir * k, k); drawBody(q, id, P, e.gun, scale); };
  if (!o.flash && !o.tint) { c.save(); c.translate(e.x, e.y); paint(c); c.restore(); return; }
  buf.setTransform(1, 0, 0, 1, 0, 0); buf.globalCompositeOperation = 'source-over'; buf.globalAlpha = 1;
  buf.clearRect(0, 0, buf.canvas.width, buf.canvas.height);
  buf.setTransform(G.S, 0, 0, G.S, OX * G.S, OY * G.S);
  paint(buf);
  buf.setTransform(1, 0, 0, 1, 0, 0); buf.globalCompositeOperation = 'source-atop'; buf.globalAlpha = o.tint ? o.ta || 1 : 0.3;
  buf.fillStyle = o.tint || '#fff4dc'; buf.fillRect(0, 0, buf.canvas.width, buf.canvas.height);
  G.put(c, buf, e.x - OX, e.y - OY);
};
// Højden af det, man står over
G.floorUnder = (x, y) => { let best = 256; for (const s of G.level.solids) if (x >= s.x && x <= s.x + s.w && s.y >= y - 2 && s.y < best) best = s.y; return best; };

// ---------- Glat visning mellem spillets 60 opdateringer i sekundet ----------
const SMOOTH = ['x', 'y', 'face', 't'];
const moving = () => [G.cam, G.player, ...(G.bout ? [G.bout.me, G.bout.foe, G.bout.cam, ...G.bout.shots] : []), ...G.enemies, ...G.shots, ...G.effects, ...G.particles, ...G.pickups];
G.remember = () => { for (const e of moving()) if (e) { const q = e.prev = { state: e.state }; for (const k of SMOOTH) q[k] = e[k]; if (e.pose) e.pose0 = e.pose; F3.glem(e); } };
G.between = (a, fn) => {
  const undo = [];
  if (a < 1) for (const e of moving()) {
    const q = e && e.prev;
    if (!q || Math.abs(e.x - q.x) > 40 || Math.abs(e.y - q.y) > 40) continue;
    const o = {};
    for (const k of SMOOTH) {
      o[k] = e[k];
      if (typeof e[k] === 'number' && typeof q[k] === 'number' && (k !== 't' || (e.t >= q.t && e.state === q.state))) e[k] = lerp(q[k], e[k], a);
    }
    undo.push([e, o]);
  }
  G.mix = a; fn(); G.mix = 1;
  for (const [e, o] of undo) for (const k in o) if (o[k] !== undefined) e[k] = o[k];
};
