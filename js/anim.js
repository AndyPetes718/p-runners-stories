// Bevægelser. En positur er 14 tal, som glider jævnt fra den ene til den anden:
// [læn, armF over, under, armB over, under, benF over, under, benB over, under, hofte x, løft fra jorden, hoved, skuldervrid, drejning]
// Vinkler i radianer: 0 = lige ned, positiv = fremad. F = den forreste, B = den bageste.
const PN = 14;
const pad14 = a => a.length === PN ? a : [...a, ...Array(PN - a.length).fill(0)];
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// Finder led-vinkler, så en hånd eller fod rammer et punkt. bend: 1 = knæ frem, -1 = albue tilbage
const reachTo = (dx, dy, len, bend) => {
  const d = clamp(Math.hypot(dx, dy), 2, len * 0.995), th = Math.atan2(dx, dy), k = Math.acos(d / len) * bend;
  return [th + k, th - k];
};
// Bygger en positur ud fra, hvor hænder og fødder er. Så bliver fødderne stående, mens kroppen flytter sig.
// h: hoftens højde (17 = strakte ben), f/b: fødder [x, højde], hf/hb: hænder i forhold til skulderen [frem, ned]
const K = o => {
  const q = { lean: 0.12, x: 0, h: 14.8, f: [6, 0], b: [-6, 0], hf: [7, -1.5], hb: [4.6, 0], head: 0, tw: 0, yaw: 0, ...o };
  return [q.lean, ...reachTo(q.hf[0], q.hf[1], 13, -1), ...reachTo(q.hb[0], q.hb[1], 13, -1),
    ...reachTo(q.f[0] - q.x - 1.2, q.h - q.f[1], 17, 1), ...reachTo(q.b[0] - q.x + 1.4, q.h - q.b[1], 17, 1),
    q.x, Math.min(q.f[1], q.b[1]), q.head, q.tw, q.yaw];
};
// Blød kurve gennem nøglebillederne [tid, værdier]. loop: længden på en gentagende bevægelse
const track = (keys, t, loop) => {
  const n = keys.length;
  if (loop) t = ((t % loop) + loop) % loop;
  else if (t <= keys[0][0]) return keys[0][1];
  else if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && t >= keys[i + 1][0]) i++;
  const at = j => loop ? (j < 0 ? [keys[j + n - 1][0] - loop, keys[j + n - 1][1]] : j >= n ? [keys[j - n + 1][0] + loop, keys[j - n + 1][1]] : keys[j]) : keys[clamp(j, 0, n - 1)];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], w = c[0] - b[0], u = (t - b[0]) / w, u2 = u * u, u3 = u2 * u;
  return b[1].map((v, k) => {
    const m0 = (c[1][k] - a[1][k]) / (c[0] - a[0] || 1) * w * 0.85, m1 = (d[1][k] - v) / (d[0] - b[0] || 1) * w * 0.85;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[1][k] + (u3 - u2) * m1;
  });
};

// Fodens bane gennem ét skridt: [tid 0-1, [x, højde]]
const RUN_FOOT = [[0, [9, 0]], [0.15, [1, 0]], [0.3, [-8, 0.6]], [0.42, [-11.5, 5]], [0.55, [-7, 9.5]], [0.7, [2, 9]], [0.85, [9.5, 5]], [1, [9, 0]]];
const WALK_FOOT = [[0, [6, 0]], [0.3, [0, 0]], [0.6, [-6, 0]], [0.74, [-5.5, 3]], [0.88, [2, 2.8]], [1, [6, 0]]];
const foot = (tab, ph) => { const [x, y] = track(tab, ph, 1); return [x, Math.max(0, y)]; };

const POSE = {
  stand: () => POSE.idle(0),
  idle: t => { const s = Math.sin(t * 0.045), w = Math.sin(t * 0.017); return K({ lean: 0.03 + s * 0.012, x: w * 0.5, h: 16.3 + s * 0.2, f: [2.8, 0], b: [-3.2, 0], hf: [2.4 + s * 0.3, 12.1 - s * 0.3], hb: [0.2 - s * 0.2, 12.2 - s * 0.3], head: w * 0.05, tw: w * 0.3 }); },
  // Kampklar: let på tæerne med næverne oppe
  guard: t => { const s = Math.sin(t * 0.13), w = Math.sin(t * 0.047); return K({ lean: 0.14 + w * 0.03, x: w * 0.9, h: 14.7 + s * 0.45, hf: [7.2 + w * 0.6, -1.6 + s * 0.5], hb: [4.6 - w * 0.4, -0.2 + s * 0.4], tw: w * 0.6 }); },
  walk: t => {
    const ph = t / (Math.PI * 2), s = Math.cos(t);
    return K({ lean: 0.07, h: 16 - 0.5 * Math.cos(t * 2), f: foot(WALK_FOOT, ph), b: foot(WALK_FOOT, ph + 0.5), hf: [1.5 - s * 4.5, 11.5 - Math.abs(s) * 0.6], hb: [1 + s * 4.5, 11.5 - Math.abs(s) * 0.6], tw: -s * 0.8 });
  },
  run: t => {
    const ph = t / (Math.PI * 2), s = Math.cos(t - 0.3), arm = a => [a, a + 1.55 + a * 0.25];
    const q = K({ lean: 0.24 + 0.03 * Math.cos(t * 2), h: 14.6 - 0.9 * Math.cos((ph - 0.15) * Math.PI * 4), f: foot(RUN_FOOT, ph), b: foot(RUN_FOOT, ph + 0.5), head: -0.1, tw: -s * 1.5 });
    [q[1], q[2]] = arm(-s * 0.95 - 0.1); [q[3], q[4]] = arm(s * 0.95 - 0.1);
    return q;
  },
  // Sprint: kroppen lægges frem, og armene pumper
  sprint: t => { const q = POSE.run(t); q[0] += 0.2; q[1] *= 1.18; q[3] *= 1.18; q[11] -= 0.14; return q; },
  // Går, løber eller sprinter alt efter fart
  move: (t, v) => {
    const k = clamp((v - 0.9) / 0.7, 0, 1), z = clamp((v - 2.3) / 0.6, 0, 1), run = z ? mix(POSE.run(t), POSE.sprint(t), z) : POSE.run(t);
    return k <= 0 ? POSE.walk(t) : k >= 1 ? run : mix(POSE.walk(t), run, k);
  },
  brake: () => K({ lean: -0.16, x: -3, h: 13.4, f: [8, 0], b: [-4, 0], hf: [6, 5], hb: [-3, 7], head: 0.1 }),
  crouch: (t, moving) => {
    const s = moving ? Math.cos(t) : 0, ph = t / (Math.PI * 2), step = q => { const [x, y] = foot(WALK_FOOT, q); return [x * 0.85 + 1, y * 0.8]; };
    return K({ lean: 0.62, x: -2, h: 9 + (moving ? 0.4 * Math.cos(t * 2) : Math.sin(G.time * 0.05) * 0.15), f: moving ? step(ph) : [5, 0], b: moving ? step(ph + 0.5) : [-4.5, 1], hf: [6.5 - s * 1.6, 5], hb: [5 + s * 1.6, 6], head: -0.35 });
  },
  land: () => K({ lean: 0.5, x: -1.5, h: 9, f: [5.5, 0], b: [-4.5, 0], hf: [5, 9], hb: [-3, 9], head: -0.2 }),
  // Op- og nedfart glider over i hinanden efter lodret fart
  air: vy => {
    const up = K({ lean: 0.2, h: 15, f: [6, 8], b: [-6, 0], hf: [7, -4], hb: [-5, 5], head: -0.1 });
    const top = K({ lean: 0.12, h: 13, f: [6, 6], b: [-3, 4], hf: [8, 2], hb: [-6, 3] });
    const down = K({ lean: 0.02, h: 15.6, f: [5, 1.5], b: [-4, 0], hf: [8, -5], hb: [-8, -3], head: 0.12 });
    return vy < 0 ? mix(top, up, clamp(-vy / 3, 0, 1)) : mix(top, down, clamp(vy / 3, 0, 1));
  },
  jump: () => POSE.air(-3),
  tuck: () => pad14([0.75, 1.1, 2.1, 1, 2, 2.05, -0.35, 1.9, -0.5]),
  ball: () => pad14([1.1, 0.3, -0.9, 0.5, -0.7, 2.3, -0.9, 2.2, -1]),
  reach: () => pad14([1.05, 1.5, 1.2, 1.7, 1.4, 0.7, -0.5, -0.4, -1.3]),
  wall: t => { const s = Math.sin(t * 0.3) * 0.08; return pad14([-0.1, -2.2 + s, -2.6 + s, 0.5, 1, 0.9 - s, -0.5, -0.4 + s, -1]); },
  dead: () => pad14([-0.2, 0.4, 0.6, -0.4, -0.2, 0.5, 0.2, -0.1, -0.3]),
  limp: () => pad14([-0.05, -0.5, -0.2, -0.9, -0.7, 0.25, -0.15, -0.05, -0.2, 0, 0, -0.25]),
  radio: () => pad14([0.02, 1.2, 2.9, -0.2, 0.1, 0.14, 0, -0.14, -0.14]),
  remote: t => { const s = Math.sin((t || 0) * 0.1) * 0.05; return pad14([-0.03, 1.4 + s, 2.2 + s, -0.3, 0.4, 0.25, 0, -0.25, -0.3, 0, 0, 0.05]); },
  kneel: () => pad14([0.3, 0.3, 0.6, -0.1, 0.4, 1.55, 0, 0.1, -1.55, 0, 0, 0.25]),
  win: () => POSE.idle(G.time),
  tired: t => { const s = Math.sin(t * 0.16); return K({ lean: 0.62 + s * 0.05, h: 12.6 + s * 0.4, hf: [3.5, 10.5], hb: [1, 11], head: 0.25 }); },
  headHit: () => K({ lean: -0.5, x: -3, h: 14.6, f: [4, 1.5], b: [-8, 0], hf: [6, 5], hb: [-6, 2], head: -0.6, tw: -2 }),
  gutHit: () => K({ lean: 0.72, x: -4, h: 12.8, f: [3, 0], b: [-7, 0], hf: [4, 8], hb: [3, 8.5], head: 0.35 }),
  block: t => { const s = Math.sin((t || 0) * 0.2) * 0.2; return K({ lean: 0.2, x: -1.5, h: 13.6 + s, f: [6, 0], b: [-7, 0], hf: [5.6, -5], hb: [4.2, -4], head: 0.28 }); },
  blockHit: () => K({ lean: 0.05, x: -3.5, h: 13, f: [5, 0], b: [-8.5, 0], hf: [4.4, -5], hb: [3.4, -4], head: 0.3 }),
  fly: () => K({ lean: -0.7, x: -2, h: 15, f: [8, 9], b: [3, 6], hf: [8, -2], hb: [6, -6], head: -0.5 }),
  held: t => { const s = Math.sin((t || 0) * 0.6) * 0.8; return K({ lean: -0.32, x: 1, h: 13.8, f: [5 + s, 0], b: [-3, 0], hf: [1.5, -4], hb: [2.5, -3.4], head: -0.35 }); },
  stance: () => K({ lean: 0.06, h: 15.3, f: [6, 0], b: [-6.4, 0] }),
  flyKick: () => K({ lean: -0.45, h: 15, f: [17, 13], b: [2, 8], hf: [-3, 5], hb: [6, 2], head: 0.3 }),
};
// Arme, der holder våbnet i vinkel a. rec: tilbageslag 0-1
POSE.withGun = (q, a, rec = 0, long) => {
  const r = a - rec * 0.35, d = 12.4 - rec * 2.4, at = (u, v) => [Math.cos(r) * u - Math.sin(r) * v, Math.sin(r) * u + Math.cos(r) * v];
  const [fx, fy] = at(long ? 8 : d, long ? 2 : 0), [bx, by] = at(long ? 11.5 : d - 2.4, 1);
  const f = reachTo(fx + 1.2, fy, 13, -1), b = reachTo(bx - 1.6, by, 13, -1);
  // Hånden vender våbnet, så den forreste underarm følger sigteretningen
  if (!long) { f[0] = f[1] = Math.PI / 2 - r; f[0] -= rec * 0.25; }
  return q.map((v, i) => i === 1 ? f[0] : i === 2 ? (long ? Math.PI / 2 - r : f[1]) : i === 3 ? b[0] : i === 4 ? b[1] : i === 0 ? v - rec * 0.1 : i === 11 ? -a * -0.3 : i === 12 ? 0 : v);
};
POSE.aim = (a = 0, rec = 0) => POSE.withGun(POSE.stance(), a, rec);

// ---------- Slag og spark: [billede, positur] med tilløb, træffer og tilbagetrækning ----------
const G0 = K({});
const CLIP = {
  jab: [[0, G0], [3, K({ lean: 0.02, x: -1, hf: [4, -0.5], tw: -1.2 })], [6, K({ lean: 0.28, x: 3.5, h: 14.2, f: [10, 0], hf: [13, -2.4], hb: [3.6, 0], tw: 2.4 })], [9, K({ lean: 0.3, x: 4, h: 14, f: [10, 0], hf: [12.4, -2], hb: [3.6, 0], tw: 2.2 })], [14, K({ lean: 0.18, x: 2, f: [8.5, 0], hf: [8, -2] })], [20, G0]],
  cross: [[0, G0], [4, K({ lean: -0.02, x: -1.6, hf: [6.5, -2], hb: [1, 1.5], tw: 1.8 })], [7, K({ lean: 0.42, x: 4.6, h: 13.6, f: [10, 0], b: [-7, 1.4], hf: [3, 0.5], hb: [13, -2], tw: -3.2 })], [11, K({ lean: 0.45, x: 5, h: 13.4, f: [10, 0], b: [-7, 1.6], hf: [3, 0.5], hb: [12, -1], tw: -3 })], [16, K({ lean: 0.2, x: 2, f: [8, 0], hb: [6, 1], tw: -1 })], [23, G0]],
  hook: [[0, G0], [5, K({ lean: 0.05, x: -1, h: 14, hf: [-3, 1.5], hb: [5, -1.5], tw: -2.6 })], [8, K({ lean: 0.3, x: 4, h: 14, f: [9.5, 0], b: [-6, 1.5], hf: [11, -4.5], hb: [3, 0], tw: 2.8, yaw: 0.2 })], [12, K({ lean: 0.38, x: 4.4, h: 13.8, f: [9.5, 0], b: [-6, 2], hf: [6, -5], hb: [3, 0], tw: 3.2, yaw: 0.5 })], [17, K({ lean: 0.2, x: 2, f: [8, 0], hf: [5, -1] })], [24, G0]],
  knee: [[0, G0], [4, K({ lean: 0.3, x: 1, hf: [11, -4], hb: [10, -3], b: [-7, 0.5] })], [8, K({ lean: -0.16, x: 4.5, h: 16.4, f: [4.5, 0], b: [9, 9.5], hf: [7, 2], hb: [6, 3], tw: -1.5 })], [12, K({ lean: -0.2, x: 4.8, h: 16.6, f: [4.5, 0], b: [9, 10.5], hf: [6.5, 3], hb: [6, 4], tw: -1.5 })], [17, K({ lean: 0.1, x: 2, f: [5, 0], b: [2, 4] })], [24, G0]],
  uppercut: [[0, G0], [5, K({ lean: 0.45, x: -0.5, h: 11, hf: [6, -1], hb: [0.5, 7], tw: 1.5 })], [9, K({ lean: -0.1, x: 4.5, h: 16.7, f: [8, 0], b: [-4, 2], hf: [3, 2], hb: [7, -10.5], head: -0.2, tw: -3 })], [13, K({ lean: -0.2, x: 4.5, h: 16.8, f: [8, 0], b: [-4, 2.4], hf: [2, 3], hb: [4.5, -12], head: -0.25, tw: -3 })], [20, K({ lean: 0.05, x: 2, f: [7, 0], hb: [6, -4] })], [28, G0]],
  roundhouse: [[0, G0], [5, K({ lean: 0.18, x: 1, h: 13.8, b: [-8, 1.5], hf: [5, -1], hb: [2, 2], tw: 2, yaw: 0.5 })], [9, K({ lean: -0.2, x: 2, h: 15.8, f: [2, 0], b: [4, 11], hf: [5, 1], hb: [4, 1], yaw: 0.3 })], [12, K({ lean: -0.55, x: 2.6, h: 16.2, f: [1, 0], b: [18.5, 18], hf: [-4, 4], hb: [6, 3], head: 0.35, tw: -2 })], [16, K({ lean: -0.58, x: 3, h: 16.2, f: [1, 0], b: [18, 16], hf: [-5, 5], hb: [6, 3], head: 0.35, tw: -2.4 })], [22, K({ lean: -0.15, x: 2, h: 15.6, f: [2, 0], b: [8, 6], hf: [4, 2] })], [32, G0]],
  spinkick: [[0, G0], [5, K({ lean: 0.2, h: 13.8, hf: [3, 2], hb: [2, 3], yaw: 1.1 })], [10, K({ lean: 0.1, x: 1, h: 15.4, f: [1, 0], b: [0, 8], hf: [3, 3], hb: [3, 3], yaw: 3.5 })], [14, K({ lean: -0.25, x: 2, h: 16, f: [1, 0], b: [9, 13], hf: [0, 4], hb: [4, 3], yaw: 5.7 })], [16, K({ lean: -0.5, x: 3, h: 16.2, f: [1, 0], b: [19, 15.5], hf: [-4, 4], hb: [5, 4], head: 0.35, yaw: 6.283 })], [20, K({ lean: -0.52, x: 3.2, h: 16.2, f: [1, 0], b: [18.6, 14.5], hf: [-4, 5], hb: [5, 4], head: 0.35, yaw: 6.283 })], [26, K({ lean: -0.1, x: 2, h: 15.4, f: [3, 0], b: [7, 5], yaw: 6.283 })], [36, K({ yaw: 6.283 })]],
  upkick: [[0, G0], [4, K({ lean: 0.4, h: 11, hf: [3, 6], hb: [-3, 7] })], [7, K({ lean: -0.4, h: 16.4, f: [8, 24], b: [-1, 0], hf: [-6, 3], hb: [-4, 6], head: 0.2 })], [12, K({ lean: -0.75, h: 16.4, f: [2, 28], b: [2, 2], hf: [-8, 2], hb: [-7, 5], head: 0.3 })], [18, K({ lean: -0.3, h: 15, f: [9, 10], b: [-1, 3], hf: [2, 4], hb: [-5, 4] })], [26, G0]],
  airkick: [[0, POSE.air(0)], [3, K({ lean: 0.1, h: 13, f: [4, 10], b: [-2, 7], hf: [4, 0], hb: [-3, 2] })], [6, POSE.flyKick()], [12, POSE.flyKick()], [18, POSE.air(1)]],
  dive: [[0, POSE.tuck()], [8, K({ lean: -0.1, h: 11, f: [2, 4], b: [-2, 5], hf: [6, -8], hb: [-6, -8] })], [12, K({ lean: -0.12, h: 16.8, f: [2.4, 0], b: [-1.6, 0], hf: [5, -11], hb: [-5, -11] })]],
  vault: [[0, K({ lean: 0.95, x: 1, h: 12, f: [2, 6], b: [-9, 3], hf: [8, 9], hb: [6, 10] })], [7, K({ lean: 0.85, h: 11, f: [8, 9], b: [1, 9], hf: [2, 12], hb: [5, 9] })], [13, K({ lean: 0.3, h: 14, f: [12, 7], b: [7, 6], hf: [-6, 8], hb: [3, 5] })], [20, K({ lean: 0.1, h: 15.5, f: [7, 1], b: [-1, 0], hf: [-3, 7], hb: [4, 5] })]],
  elbow: [[0, G0], [4, K({ lean: 0.05, x: -1, h: 14, hf: [3, -4], hb: [5, -1], tw: -2.4 })], [8, K({ lean: 0.4, x: 5.5, h: 13.8, f: [11, 0], b: [-6, 1.6], hf: [2.5, -5.5], hb: [2, 1], tw: 3.2, yaw: 0.3 })], [12, K({ lean: 0.44, x: 6, h: 13.7, f: [11, 0], b: [-6, 2], hf: [2, -5], hb: [2, 1.4], tw: 3.4, yaw: 0.4 })], [17, K({ lean: 0.2, x: 2.4, f: [8, 0] })], [24, G0]],
  bodyblow: [[0, G0], [4, K({ lean: 0.45, x: 1, h: 11.5, f: [8, 0], hf: [5, -2], hb: [-1, 5], tw: 2.4 })], [8, K({ lean: 0.62, x: 5, h: 11.4, f: [11, 0], b: [-7, 1.5], hf: [4, -1], hb: [11.5, 3.5], tw: -3.2 })], [12, K({ lean: 0.6, x: 5, h: 11.6, f: [11, 0], b: [-7, 1.6], hf: [4, -1], hb: [10.5, 2.5], tw: -3 })], [17, K({ lean: 0.3, x: 2.5, h: 13.4, f: [9, 0] })], [23, G0]],
  backfist: [[0, G0], [5, K({ lean: 0.2, h: 13.6, hf: [-1, 1], hb: [3, 0], yaw: 1.4 })], [10, K({ lean: 0.1, x: 2, h: 14.6, f: [5, 0], hf: [0, 0], hb: [3, 2], yaw: 4.2 })], [14, K({ lean: 0.16, x: 4, h: 14.6, f: [9, 0], b: [-6, 1], hf: [13, -3], hb: [-3, 3], tw: 2.6, yaw: 6.283 })], [18, K({ lean: 0.2, x: 4.2, h: 14.4, f: [9, 0], b: [-6, 1], hf: [12.4, -1], hb: [-4, 4], tw: 2.4, yaw: 6.283 })], [32, K({ yaw: 6.283 })]],
  lowkick: [[0, G0], [4, K({ lean: 0.1, x: 0, h: 14, b: [-8, 1], hf: [6, -1], tw: 1.4 })], [8, K({ lean: -0.14, x: 2.6, h: 14.4, f: [2, 0], b: [16.5, 5], hf: [2, 1], hb: [6, 0], tw: -1.8 })], [11, K({ lean: -0.16, x: 2.8, h: 14.4, f: [2, 0], b: [16, 4.5], hf: [1, 2], hb: [6, 0], tw: -2 })], [16, K({ x: 2, h: 14.6, f: [3, 0], b: [6, 3] })], [22, G0]],
  sidekick: [[0, G0], [5, K({ lean: -0.1, x: 0, h: 15.6, f: [6, 10], b: [-1, 0], hf: [4, -1], hb: [4, 0], yaw: 0.4 })], [9, K({ lean: -0.62, x: 1.6, h: 16.2, f: [19, 14.5], b: [-1, 0], hf: [-3, 1], hb: [5, 2], head: 0.4 })], [13, K({ lean: -0.64, x: 2, h: 16.2, f: [19, 14], b: [-1, 0], hf: [-4, 2], hb: [5, 2], head: 0.4 })], [19, K({ lean: -0.15, x: 1.5, h: 15.4, f: [8, 7], b: [-2, 0] })], [27, G0]],
  axekick: [[0, G0], [6, K({ lean: -0.2, x: 1, h: 16, f: [1, 0], b: [9, 14], hf: [3, 3], hb: [4, 4] })], [11, K({ lean: -0.5, x: 2, h: 16.6, f: [1, 0], b: [10, 30], hf: [-3, 5], hb: [2, 6], head: 0.3 })], [16, K({ lean: 0.1, x: 4, h: 15.4, f: [2, 0], b: [18, 13], hf: [-2, 5], hb: [2, 5] })], [20, K({ lean: 0.4, x: 5, h: 13, f: [1, 0], b: [15, 2], hf: [1, 6], hb: [2, 6] })], [34, G0]],
  sweep: [[0, POSE.crouch(0, false)], [5, K({ lean: 0.5, x: -1, h: 7.5, f: [4, 0], b: [-6, 0], hf: [4, 6], hb: [-4, 8], yaw: 1.2 })], [9, K({ lean: 0.1, x: -2, h: 7.2, f: [-1, 0], b: [16, 1.4], hf: [4, 4], hb: [-6, 8], yaw: 6.283 })], [14, K({ lean: 0.05, x: -2, h: 7.2, f: [-1, 0], b: [16, 1.2], hf: [4, 4], hb: [-6, 8], yaw: 6.283 })], [20, K({ lean: 0.5, x: -2, h: 8.4, f: [4, 0], b: [2, 1], hf: [6, 5], hb: [4, 6], yaw: 6.283 })], [27, K({ lean: 0.62, x: -2, h: 9, f: [5, 0], b: [-4.5, 1], hf: [6.5, 5], hb: [5, 6], head: -0.35, yaw: 6.283 })]],
  superman: [[0, POSE.run(0)], [5, K({ lean: 0.5, x: -1, h: 11.5, f: [6, 0], b: [-8, 1], hf: [5, 2], hb: [-6, 2], tw: 2.6 })], [10, K({ lean: 0.75, x: 4, h: 15.4, f: [3, 9], b: [-12, 7], hf: [2, 3], hb: [13, -3], head: -0.35, tw: -3.4 })], [18, K({ lean: 0.72, x: 4, h: 15, f: [6, 5], b: [-11, 6], hf: [1, 4], hb: [12.6, -1], head: -0.35, tw: -3.4 })], [24, K({ lean: 0.5, x: 3, h: 11, f: [9, 0], b: [-6, 1], hf: [4, 4], hb: [8, 5] })], [32, G0]],
  flurry: [[0, K({ lean: 0.3, x: 3, h: 13.8, f: [9, 0], b: [-7, 0.8], hf: [13, -3], hb: [3, 0], tw: 3 })], [4, K({ lean: 0.34, x: 3.4, h: 13.6, f: [9, 0], b: [-7, 0.8], hf: [3, 0], hb: [13, 0.5], tw: -3 })], [8, K({ lean: 0.3, x: 3, h: 13.8, f: [9, 0], b: [-7, 0.8], hf: [13, 1.5], hb: [3, 0], tw: 3 })], [12, K({ lean: 0.34, x: 3.4, h: 13.6, f: [9, 0], b: [-7, 0.8], hf: [3, 0], hb: [13, -4], tw: -3 })], [16, K({ lean: 0.3, x: 3, h: 13.8, f: [9, 0], b: [-7, 0.8], hf: [13, -3], hb: [3, 0], tw: 3 })]],
  // Bagfra: grib om halsen, hold fast og læg ham stille ned
  choke: [[0, POSE.crouch(0, false)], [8, K({ lean: 0.1, x: 3, h: 15.6, f: [8, 0], b: [-3, 0], hf: [10, -4], hb: [8, -2] })], [14, K({ lean: -0.18, x: 1, h: 14.6, f: [7, 0], b: [-6, 0], hf: [7, -4.5], hb: [5, -5], head: 0.2 })], [26, K({ lean: -0.3, x: -1, h: 13.6, f: [7, 0], b: [-7, 0], hf: [6, -4], hb: [4.5, -4.6], head: 0.25 })], [34, K({ lean: 0.4, x: 1, h: 11.5, f: [7, 0], b: [-5, 0], hf: [8, 5], hb: [6, 6] })], [44, POSE.crouch(0, false)]],
  enemyPunch: [[0, POSE.guard(0)], [9, K({ lean: -0.2, x: -2.5, h: 14, hf: [6, -2], hb: [-6, 1], tw: 2.6 })], [19, K({ lean: -0.26, x: -3, h: 13.7, hf: [6, -2], hb: [-7, 0.5], tw: 3 })], [22, K({ lean: 0.46, x: 5, h: 13.5, f: [10, 0], b: [-7, 1.5], hf: [2, 1], hb: [13, -2], tw: -3.2 })], [27, K({ lean: 0.5, x: 5.4, h: 13.3, f: [10, 0], b: [-7, 1.5], hf: [2, 1], hb: [11, 1], tw: -3 })], [40, G0]],
  enemyKick: [[0, POSE.guard(0)], [10, K({ lean: 0.2, x: -2, h: 13.4, b: [-8, 0], hf: [5, 1], hb: [1, 3], tw: 1.5 })], [18, K({ lean: -0.1, x: 0, h: 15.6, f: [1, 0], b: [3, 11], hf: [4, 1], hb: [3, 2] })], [22, K({ lean: -0.45, x: 3, h: 16.2, f: [1, 0], b: [19, 14], hf: [-3, 5], hb: [5, 3], head: 0.3 })], [27, K({ lean: -0.45, x: 3, h: 16.2, f: [1, 0], b: [18, 13], hf: [-3, 5], hb: [5, 3], head: 0.3 })], [40, G0]],
  charge: [[0, POSE.guard(0)], [14, K({ lean: 0.65, x: -3, h: 10.5, f: [6, 0], b: [-8, 0.5], hf: [3, 8], hb: [-4, 7], head: -0.4 })], [24, K({ lean: 0.72, x: -4, h: 10, f: [6, 0], b: [-9, 0.5], hf: [2, 8], hb: [-5, 7], head: -0.45 })], [29, POSE.flyKick()], [50, POSE.flyKick()]],
  toss: [[0, POSE.guard(0)], [17, K({ lean: -0.35, x: -3, h: 14, f: [7, 1], hf: [8, 0], hb: [-8, -6], tw: 2.6 })], [22, K({ lean: 0.35, x: 4, h: 14, f: [9, 0], b: [-6, 1.5], hf: [-1, 5], hb: [11, -6], tw: -3 })], [28, K({ lean: 0.5, x: 4.5, h: 13.5, f: [9, 0], b: [-6, 2], hf: [-3, 5], hb: [8, 7], tw: -3 })], [40, G0]],
};

// Fælles for spiller og fjender: glider mod målet, vender kroppen, fjedrer ved landing og ryster af våbnets tilbageslag
const animate = (e, target, ease) => {
  const v = Math.abs(e.vx), rate = lerp(0.285, 0.115, clamp((v - 0.9) / 0.7, 0, 1));
  e.runT += (e.crouch ? v * 0.34 : v * rate) * (e.vx * e.dir < 0 ? -1 : 1); // baglæns skridt, når man bakker
  if (e.ground && !e.wasDown && e.fall > 1.5) e.landK = clamp(e.fall / 5.5, 0.3, 0.95);
  e.wasDown = e.ground;
  if (!e.ground) e.fall = e.vy;
  e.landK = (e.landK || 0) * 0.87;
  if (e.landK > 0.02 && e.ground) target = mix(target, POSE.land(), e.landK);
  e.rec = (e.rec || 0) * 0.8;
  if (e.pose[13] - target[13] > 3.2) e.pose[13] -= Math.PI * 2;
  e.pose = e.pose.map((q, i) => lerp(q, target[i], ease));
  e.sway = lerp(e.sway || 0, clamp(e.vx * e.dir * 0.5 + e.vy * 0.12, -1, 1.8), 0.15);
  e.face = e.face === undefined ? e.dir : e.face + clamp(e.dir - e.face, -0.3, 0.3);
};
const facing = e => { const f = e.face === undefined ? e.dir : e.face; return Math.abs(f) < 0.5 ? 0.5 * (Math.sign(f) || e.dir) : f; };

// ---------- Glat visning mellem spillets 60 opdateringer i sekundet ----------
const SMOOTH = ['x', 'y', 'spin', 'sway', 'face', 't'];
const moving = () => [G.cam, G.player, ...G.enemies, ...G.shots, ...G.effects, ...G.particles, ...G.pickups];
G.remember = () => { for (const e of moving()) if (e) { const q = e.prev = { pose: e.pose, state: e.state }; for (const k of SMOOTH) q[k] = e[k]; } };
G.between = (a, fn) => {
  const undo = [];
  if (a < 1) for (const e of moving()) {
    const q = e && e.prev;
    if (!q || Math.abs(e.x - q.x) > 40 || Math.abs(e.y - q.y) > 40) continue;
    const o = { pose: e.pose };
    for (const k of SMOOTH) {
      o[k] = e[k];
      if (typeof e[k] === 'number' && typeof q[k] === 'number' && (k !== 't' || (e.t >= q.t && e.state === q.state)) && (k !== 'spin' || Math.abs(e.spin - q.spin) < 1)) e[k] = lerp(q[k], e[k], a);
    }
    if (e.pose && q.pose) e.pose = e.pose.map((v, i) => Math.abs(v - q.pose[i]) > 3 ? v : lerp(q.pose[i], v, a));
    undo.push([e, o]);
  }
  fn();
  for (const [e, o] of undo) for (const k in o) if (o[k] !== undefined) e[k] = o[k];
};
