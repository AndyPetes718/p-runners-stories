// Billeder, figurtegning og baggrunde. Alt tegnes i banens enheder og skaleres op med G.S.
G.canvas = (w, h, s = G.S) => {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
  const x = c.getContext('2d');
  x.scale(s, s);
  return x;
};
G.put = (c, src, x, y) => c.drawImage(src.canvas, x, y, src.canvas.width / G.S, src.canvas.height / G.S);
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
const oval = (c, col, x, y, rx, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const line = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const INK = '#0b0a12';

// ---------- Billeder fra assets ----------
G.img = {};
G.load = n => { if (!G.img[n]) { G.img[n] = new Image(); G.img[n].src = `assets/${n}.jpg`; } };
['cover', 'figurer', 'bg-plaene', 'bg-gaard', 'bg-gang', 'bg-scene'].forEach(G.load);
const ready = i => i && i.complete && i.naturalWidth > 0;
// Fylder feltet ud og beskærer resten. fx/fy = hvor i billedet fokus ligger (0-1)
G.cover = (c, name, x, y, w, h, fx = 0.5, fy = 0.5, zoom = 1) => {
  const i = G.img[name];
  if (!ready(i)) { box(c, '#1c1d2a', x, y, w, h); return; }
  const k = Math.max(w / i.naturalWidth, h / i.naturalHeight) * zoom, sw = w / k, sh = h / k;
  c.drawImage(i, (i.naturalWidth - sw) * fx, (i.naturalHeight - sh) * fy, sw, sh, x, y, w, h);
};
// Udsnit af figurarket: [midte x, ansigt y] som andel af arket
const SHEET = { anders: [0.083, 0.213], pablo: [0.213, 0.235], direktor: [0.33, 0.2], bob: [0.461, 0.255], esmeralda: [0.575, 0.268], martin: [0.681, 0.235], hoej: [0.803, 0.165], tjener: [0.93, 0.235] };
G.portrait = (c, id, x, y, s) => {
  box(c, INK, x - 1, y - 1, s + 2, s + 2); box(c, '#a5a5a8', x, y, s, s);
  const i = G.img.figurer, a = SHEET[id];
  if (!ready(i) || !a) return;
  const r = i.naturalWidth * 0.064, sx = a[0] * i.naturalWidth - r / 2, sy = Math.max(0, a[1] * i.naturalHeight - r / 2);
  c.drawImage(i, sx, sy, r, r, x, y, s, s);
};

// ---------- Figurer ----------
const BW = 130, BH = 110, OX = 65, OY = 84;
const buf = G.canvas(BW, BH), mask = G.canvas(BW, BH), rim = G.canvas(BW, BH);
const tint = (m, col) => {
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = 'copy';
  m.drawImage(buf.canvas, 0, 0);
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = col;
  m.fillRect(0, 0, m.canvas.width, m.canvas.height);
};
// Tegner en figur med tusch-omrids og svagt kantlys, så sort tøj kan ses mod mørk baggrund.
G.sprite = (c, x, y, dir, flash, fn) => {
  const S = G.S;
  buf.setTransform(1, 0, 0, 1, 0, 0);
  buf.clearRect(0, 0, buf.canvas.width, buf.canvas.height);
  buf.setTransform(dir * S, 0, 0, S, OX * S, OY * S);
  fn(buf);
  tint(mask, INK);
  tint(rim, '#9db4dc');
  x -= OX; y -= OY;
  const ga = c.globalAlpha;
  c.globalAlpha = 0.5 * ga;
  for (const [a, b] of [[1.25, -0.6], [-1.25, -0.6], [0, -1.35]]) G.put(c, rim, x + a, y + b);
  c.globalAlpha = ga;
  for (const [a, b] of [[0.75, 0], [-0.75, 0], [0, 0.75], [0, -0.75], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) G.put(c, mask, x + a, y + b);
  G.put(c, buf, x, y);
  if (flash) { tint(mask, '#fff4dc'); c.globalAlpha = 0.5 * ga; G.put(c, mask, x, y); c.globalAlpha = ga; }
};

// Et lem, der smalner til, med lys og skygge
const limb = (c, a, b, w0, w1, col, light, dark) => {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(t), ny = Math.cos(t);
  const shape = (k, off) => {
    const r0 = w0 / 2 * k, r1 = w1 / 2 * k, ox = nx * off, oy = ny * off;
    c.beginPath();
    c.arc(a[0] + ox * w0, a[1] + oy * w0, r0, t + Math.PI / 2, t - Math.PI / 2);
    c.arc(b[0] + ox * w1, b[1] + oy * w1, r1, t - Math.PI / 2, t + Math.PI / 2);
    c.closePath();
    c.fill();
  };
  c.fillStyle = dark || col; shape(1, 0);
  const side = ny > 0 ? -1 : 1; // lyset kommer oppefra
  if (dark) { c.fillStyle = col; shape(0.78, side * 0.11); }
  if (light) { c.fillStyle = light; shape(0.22, side * 0.3); }
};

function drawHead(c, L) { // origo i nakken, front mod højre
  const [s, sl, sd] = L.skin, [h, hl, hd] = L.hairCol, has = k => L.extra.includes(k), masked = L.hair === 'balaclava';
  poly(c, sd, [[-1.9, -3], [2, -3], [2.3, 1.2], [-2.4, 1.2]]);
  poly(c, s, [[-3.9, -9], [-2.5, -11.6], [1, -12.3], [3.7, -10.7], [4.2, -8], [4.1, -6.9], [5, -5.5], [4.1, -5], [4, -3], [2.9, -1.5], [0.7, -1.5], [-1.9, -3.8]]);
  poly(c, sd, [[-3, -6], [-1.9, -3.8], [0.7, -1.5], [2.9, -1.5], [1.2, -2.4], [-0.6, -4.6], [-1, -7]]);
  oval(c, sl, 3.1, -5.2, 0.7, 0.5);
  oval(c, sd, -1.1, -6.3, 0.95, 1.4); oval(c, s, -1, -6.4, 0.55, 0.9);
  line(c, INK, 0.42, [[2.5, -3.2], [4, -3.3]]);
  oval(c, '#fff', 3.1, -7.2, 0.95, 0.65); oval(c, INK, 3.5, -7.2, 0.5, 0.65);
  line(c, hd, 0.6, [[2.1, -8.6], [4.1, -8.4]]);

  if (L.hair === 'crew') { // klippet helt ned i siderne med en skarp kant, og kun længde på toppen
    c.globalAlpha = 0.75; poly(c, hd, [[-3.1, -5.4], [-4, -8], [-3.9, -10.4], [3.8, -10.9], [3.7, -9.9], [1.4, -9.9], [-0.4, -9.3], [-1.5, -7.2]]); c.globalAlpha = 1;
    poly(c, h, [[-4.1, -10.2], [-4.3, -12.2], [-3.4, -12.6], [-2.8, -13.8], [-1.8, -13.2], [-0.8, -14.4], [0.2, -13.6], [1.4, -14.6], [2.2, -13.6], [3.7, -14], [4.3, -12.4], [4.2, -10.8], [1, -11]]);
    for (const [x, y] of [[-2.7, -12.6], [-0.7, -13.2], [1.4, -13.4], [3.2, -12.9]]) line(c, hl, 0.45, [[x, y], [x + 0.3, y + 1.5]]);
  } else if (L.hair === 'spiky') {
    poly(c, hd, [[-3.6, -4.4], [-4.7, -8], [-4.3, -11], [-1, -9.6], [-1.6, -7.2], [-2.2, -4.6]]);
    poly(c, h, [[-4.5, -8], [-5.2, -11.2], [-3.9, -11], [-4.2, -13.4], [-2.4, -12.4], [-1.7, -14.8], [-0.4, -13.1], [1, -15.1], [1.8, -13.2], [3.7, -14.4], [3.7, -12.4], [5.1, -12], [4, -9.7], [1.6, -10.4], [-0.7, -9.4], [-1.7, -7.4]]);
    for (const [x, y] of [[-3, -12], [-0.9, -13.5], [1.4, -13.7], [3.3, -13]]) line(c, hl, 0.5, [[x, y], [x + 0.4, y + 2.3]]);
  } else if (L.hair === 'dark' || L.hair === 'brown') {
    poly(c, h, [[-2.6, -4.4], [-4.7, -7], [-4.8, -11], [-2.6, -13.6], [1, -14.3], [4.2, -13.2], [4.8, -11], [3.6, -9.6], [2.4, -10.8], [0.4, -9.8], [-0.9, -9.4], [-1.7, -7]]);
    line(c, hl, 0.6, [[-3.6, -11], [-1.4, -12.9], [2, -13.3]]); line(c, hl, 0.4, [[-2.6, -10.4], [0.4, -12]]);
  } else if (L.hair === 'neat') {
    poly(c, h, [[-2.6, -4.6], [-4.4, -7.2], [-4.5, -10.8], [-2.4, -13], [1.6, -13.5], [4.3, -12.1], [4.2, -10], [1, -10.7], [-1, -9.4], [-1.7, -7]]);
    line(c, hl, 0.6, [[-3.2, -10.8], [-1, -12.2], [3, -12.4]]);
  } else if (L.hair === 'long') {
    poly(c, h, [[-3.8, 1], [-5.4, -4], [-5, -10.6], [-2.6, -13.4], [1.4, -13.8], [4.4, -12], [4.5, -9.8], [1.6, -10.8], [0.2, -8], [-0.2, -3], [-1.4, 1.4]]);
    line(c, hl, 0.5, [[-4, -8], [-2.6, -11.8], [1, -12.7]]); line(c, hl, 0.4, [[-2.6, 0], [-2.8, -6], [-1.4, -10]]);
  } else if (L.hair === 'cap') {
    poly(c, h, [[-4.4, -8.4], [-4.6, -11], [-2.6, -13.8], [1.6, -14], [4.2, -11.6], [7.4, -9.8], [7, -9.1], [3, -9.4]]);
    line(c, hl, 0.6, [[-3.4, -11.4], [-1.6, -12.9], [1.4, -13.1]]); line(c, hd, 0.5, [[-4.3, -8.9], [4, -9.6]]);
  } else if (L.hair === 'beanie') {
    poly(c, h, [[-4.7, -7.6], [-4.9, -11.4], [-2.4, -14.4], [1.4, -14.6], [4.2, -12.2], [4.5, -9.2]]);
    poly(c, hl, [[-4.8, -7.4], [-4.7, -9.4], [4.6, -10.8], [4.7, -8.9]]);
  } else if (masked) {
    poly(c, h, [[-4.3, -9], [-2.6, -12.7], [1.2, -13.1], [4.2, -11.2], [4.6, -8.7], [1.6, -8.6], [1.6, -6], [4.9, -6], [4.5, -3], [3, -1], [0.5, -0.8], [-2.6, 1], [-4, -4]]);
    line(c, hl, 0.5, [[-3, -10.6], [-1, -12]]);
  } else if (L.hair === 'hood') {
    poly(c, hd, [[-4.6, 1.8], [-6.2, -6], [-5, -12.4], [-1, -15.4], [3.4, -14.4], [5, -11.2], [3.2, -11], [1.4, -8.6], [1.6, -4], [3, 0.2], [2, 2]]);
    poly(c, h, [[-3.6, 1.6], [-5.5, -6], [-4.4, -12], [-0.8, -14.7], [3, -13.8], [4.4, -11.6], [1.8, -10.6], [0.4, -8], [0.6, -3.6], [2, 0.6]]);
    line(c, hl, 0.6, [[-4, -8], [-3, -12], [0.4, -13.8]]);
    c.globalAlpha = 0.38; poly(c, INK, [[1.6, -10.7], [4.2, -11.2], [4.4, -8.2], [1.2, -7.6]]); c.globalAlpha = 1;
  }
  if (has('shades')) { poly(c, INK, [[-1.4, -8], [1.2, -8.3], [5, -8.4], [5.2, -7.4], [4.4, -6.5], [2.6, -6.3], [1.5, -6.9], [-1.4, -7.3]]); line(c, '#9fb8ea', 0.4, [[2.2, -7.7], [3.8, -7.8]]); }
  if (has('glasses')) { c.strokeStyle = INK; c.lineWidth = 0.55; c.strokeRect(1.8, -8.4, 2.8, 2.2); line(c, INK, 0.5, [[1.8, -7.6], [-1, -7.3]]); }
  if (has('earpiece')) { oval(c, '#5cc8ff', -0.9, -6, 0.6, 0.8); line(c, '#5cc8ff', 0.3, [[-0.9, -5.4], [-1.2, -3], [-2, -1]]); }
  if (has('headset')) { line(c, INK, 0.9, [[-1.2, -6], [-1.6, -12.6], [0, -14.4]]); oval(c, INK, -1.2, -6.4, 1.5, 1.9); line(c, INK, 0.5, [[-0.6, -5], [2.6, -2.8]]); }
}

function drawGun(c, kind) { // origo i hånden, løb mod højre
  if (kind === 'pistol') { box(c, '#3c414f', -0.6, -2, 6.6, 1.9); box(c, '#7a8296', -0.4, -1.9, 6, 0.5); poly(c, '#191b23', [[-0.6, -0.3], [1.5, -0.3], [0.9, 2.6], [-1.1, 2.6]]); }
  else if (kind === 'smg') {
    box(c, '#2b2e39', -4, -2.2, 11, 2.6); box(c, '#6b7387', -3.6, -2.1, 10, 0.5); box(c, '#3c414f', 7, -1.5, 4, 1.1);
    poly(c, '#191b23', [[3, 0.3], [5, 0.3], [5.8, 5], [3.9, 5.2]]); poly(c, '#191b23', [[-1, 0.3], [0.8, 0.3], [0.2, 2.8], [-1.6, 2.8]]);
    line(c, '#191b23', 0.9, [[-4, -1.4], [-7.6, -0.6], [-7.6, 1.6]]);
  } else {
    box(c, '#2b2e39', -2, -1.8, 15, kind === 'shotgun' ? 2 : 1.3); box(c, '#7a8296', -1, -1.7, 13, 0.45); box(c, '#6b4a30', 3.4, -0.2, 4.6, 1.5);
    poly(c, '#6b4a30', [[-2, -1.6], [-8, 0.2], [-8, 2.6], [-1.4, 0.6]]);
    if (kind === 'rifle') { box(c, '#191b23', 0.5, -3.6, 5, 1.4); oval(c, '#ff5e57', 5.4, -2.9, 0.4, 0.6); }
  }
}

// o: air, spin (salto), roll (0-1), crouch, sway, gun, long, item ('remote')
G.drawMan = (c, L, p, o = {}) => {
  const roll = o.roll !== undefined, dress = L.outfit === 'dress', has = k => L.extra.includes(k);
  const [t, tl, td] = L.top, [g, gl, gd] = L.leg, [s, sl, sd] = L.skin;
  const end = (a, ang, len) => [a[0] + Math.sin(ang) * len, a[1] + Math.cos(ang) * len];
  const foot = (u, l) => Math.cos(u) * 8.5 + Math.cos(l) * 8.5;
  const tuck = roll ? Math.min(1, o.roll * 5, (1 - o.roll) * 5) : 0;
  const tw = p[12] || 0, yaw = Math.cos(p[13] || 0);
  const hipY = roll ? -7.5 : o.air ? -16 : -Math.max(foot(p[5], p[6]), foot(p[7], p[8]), 5) - 2 - (p[10] || 0);
  const spin = roll ? o.roll * Math.PI * 2 : o.spin || 0;
  c.save();
  if (L.scale) c.scale(L.scale * (L.slim || 1), L.scale);
  if (p[13]) c.scale(Math.abs(yaw) < 0.55 ? 0.55 * (Math.sign(yaw) || 1) : yaw, 1); // kroppen drejer rundt
  if (roll) { c.translate(lerp(7, 1, tuck), lerp(-7, -11.5, tuck)); c.rotate(spin); c.translate(-7, 7); } // kuglen triller hen ad jorden
  else if (spin) { c.translate(0, -20); c.rotate(spin); c.translate(0, 20); }
  const hip = [p[9] || 0, hipY], sh = end(hip, Math.PI - p[0], 11.5), at = k => [lerp(hip[0], sh[0], k), lerp(hip[1], sh[1], k)];

  const leg = (u, l, back) => {
    const a = [hip[0] + (back ? -1.4 : 1.2), hip[1]], k = end(a, u, 8.5), f = end(k, l, 8.5), [m, li, da] = back ? [gd, null, gd] : [g, gl, gd];
    limb(c, a, k, dress ? 3.6 : 5.8, dress ? 3 : 4.6, m, li, da);
    limb(c, k, f, dress ? 3 : 4.6, dress ? 2.2 : 3.8, m, li, da);
    if (has('cargo')) { const q = end(a, u, 5.6); limb(c, q, end(q, u, 2.2), 4.4, 4.4, back ? gd : g, null, gd); if (!back) line(c, gd, 0.5, [end(q, u + 1.57, 1.8), end(q, u - 1.57, 1.8)]); }
    if (!back && !dress) line(c, gd, 0.45, [end(k, l + 1.9, 1.7), end(k, l - 1.2, 1.2)]);
    const toe = l + 1.42;
    limb(c, [f[0], f[1] + 0.2], end(f, toe, 4), 3.6, 2.6, L.shoe, back ? null : '#4a4e5e');
    line(c, L.sole, 0.7, [end(end(f, l, 1.9), toe, -1.2), end(end(f, l, 1.9), toe, 5)]);
  };
  const arm = (u, l, back) => {
    const a = [sh[0] + (back ? 1.6 - tw : tw - 1.2), sh[1] + 2], e = end(a, u, 6.6), h = end(e, l, 6.4), short = L.outfit === 'tee' || dress;
    limb(c, a, e, 4.8, 3.8, back ? td : t, back ? null : tl, td);
    if (short) limb(c, end(a, u, 4.4), e, 3, 3, back ? sd : s, null, sd);
    const bare = short || has('rolled'), mid = end(e, l, bare ? 1.4 : 5);
    if (bare) limb(c, e, h, 3, 2.3, back ? sd : s, back ? null : sl, sd);
    if (!short) limb(c, e, mid, 3.8, 3.4, back ? td : t, back ? null : tl, td);
    if (has('wristband') && !back) line(c, INK, 1.3, [end(end(e, l, 4.6), l + 1.57, 1.1), end(end(e, l, 4.6), l - 1.57, 1.1)]);
    oval(c, back ? sd : s, h[0], h[1], 1.75, 1.75);
    return h;
  };

  if (L.hair === 'long') { // langt hår bølger efter bevægelsen
    let q = [sh[0] - 2.6, sh[1] - 4];
    for (let i = 0; i < 4; i++) { const n = end(q, -0.12 - (o.sway || 0) * (0.3 + i * 0.12) + Math.sin(G.time * 0.08 - i) * 0.06, 3.6); limb(c, q, n, 5.4 - i * 0.7, 4.8 - i * 0.7, L.hairCol[0], L.hairCol[1], L.hairCol[2]); q = n; }
  }
  arm(p[3], p[4], true);
  leg(p[7], p[8], true);
  leg(p[5], p[6], false);

  // Overkrop
  const suit = L.outfit === 'suit', coat = L.outfit === 'jacket';
  const inner = suit || coat ? L.shirt : t;
  limb(c, hip, at(0.92), 7, 9, inner, null, suit || coat ? null : td);
  if (!suit && !coat) limb(c, at(0.15), at(0.85), 3.6, 4.4, t, tl);
  if (coat || suit) { // jakke, der står åben foran
    const low = end(hip, -p[0], has('long') ? 12 : suit ? 4.4 : 1), n = [Math.cos(p[0]), Math.sin(p[0])], off = (q, d) => [q[0] + n[0] * d, q[1] + n[1] * d], top = at(1.06);
    const fl = clamp(o.sway || 0, -0.6, 1.8), tail = [low[0] - n[0] * 4 - fl * 2.6, low[1] - n[1] * 4 + 1.6 - Math.abs(fl) * 1.1];
    poly(c, td, [tail, off(at(0.45), -4.7), off(at(0.3), 0), off(low, -0.5)]);
    poly(c, td, [off(low, -4.6), off(at(0.5), -4.7), off(top, -4), off(top, 1), off(at(0.6), 1.2), off(low, 1.4)]);
    poly(c, t, [off(low, -3.7), off(at(0.5), -3.9), off(top, -3), off(top, 0.8), off(at(0.6), 0.9), off(low, 1)]);
    line(c, tl, 0.6, [off(top, 0.9), off(at(0.6), 1.1), off(low, 1.2)]);
    poly(c, t, [off(low, 4.4), off(at(0.5), 4.4), off(top, 3.9), off(top, 2.9), off(at(0.55), 3.3), off(low, 3.4)]);
    poly(c, tl, [off(at(1.1), -2.6), off(at(1.14), 1.6), off(at(0.84), 1.9), off(at(0.95), -0.4)]); // krave
    if (L === LOOKS.pablo) poly(c, L.skin[0], [off(at(1.08), 1.2), off(at(1.08), 3.6), off(at(0.76), 2.8)]); // v-hals
    if (coat) line(c, tl, 0.4, [off(at(0.3), -3), off(at(0.3), -0.2)]);
  }
  if (L.outfit === 'hoodie') {
    const n = [Math.cos(p[0]), Math.sin(p[0])], off = (q, d) => [q[0] + n[0] * d, q[1] + n[1] * d];
    line(c, L.shirt, 0.6, [off(at(0.98), 3), off(at(0.02), 2.7)]);
    line(c, L.shirt, 0.45, [off(at(0.96), 1.6), off(at(0.66), 1.4)]);
    line(c, td, 0.6, [off(at(0.38), -1.4), off(at(0.12), 1.2)]);
  }
  if (dress) {
    const w = 6 + Math.abs(p[5] - p[7]) * 2, y = hip[1];
    poly(c, td, [[-3.4, y - 4], [3.4, y - 4], [4.9, y + 1], [w + 0.6, y + 10], [-w - (o.sway || 0) * 2, y + 10]]);
    poly(c, t, [[-2.6, y - 3], [3.4, y - 3], [w, y + 9.6], [-w + 2, y + 9.6]]);
    line(c, tl, 0.5, [[0.6, y], [1.8, y + 8]]); line(c, tl, 0.7, [[-3.2, y - 2.6], [3.4, y - 2.6]]);
  } else line(c, INK, 1, [[hip[0] - 3.2, hip[1] - 0.6], [hip[0] + 3.4, hip[1] - 0.6]]);

  // Hoved
  c.save();
  c.translate(sh[0] + p[0] * 1.6, sh[1] - 0.4);
  c.rotate(roll ? lerp(0.7, 2, tuck) : o.spin ? 0.5 : p[0] * 0.35 + (p[11] || 0));
  if (L.round) c.scale(L.round, 1); else if (L.slim) c.scale(0.94 / L.slim, 0.94); // hovedet bliver ikke smallere sammen med kroppen
  drawHead(c, L);
  c.restore();

  const a = [sh[0] - 1.2 + tw, sh[1] + 2], hand = end(end(a, p[1], 6.6), p[2], 6.4);
  if (o.gun || o.item) {
    c.save();
    c.translate(hand[0], hand[1]);
    if (o.gun) { c.rotate(Math.PI / 2 - p[2]); drawGun(c, o.long || L.weapon); }
    else { box(c, '#14151c', -1.2, -4.6, 2.6, 5); oval(c, '#ff3b3b', 0.1, -3.4, 0.8, 0.8); line(c, '#8d96b8', 0.4, [[0.8, -4.6], [1.6, -7.4]]); }
    c.restore();
  }
  arm(p[1], p[2], false);
  c.restore();
};

G.glow = (c, x, y, r, col, a = 0.5) => {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = a;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
};

// Malede baggrunde fra banens bg-liste: [fra felt, billede]. Ude glider de over i hinanden, inde skifter de ved en væg.
G.drawBackground = (c, camX, camY) => {
  const def = G.level.def, y = -60 + (121 - camY) * 0.35, h = 284, mid = (camX + G.VW / 2) / 16;
  box(c, '#141824', 0, 0, G.W, G.H);
  def.bg.forEach(([from, name], i) => {
    const to = i + 1 < def.bg.length ? def.bg[i + 1][0] : def.width, img = G.img[name];
    const l = i && !def.fade ? (from * 16 - camX) * G.Z : 0, r = def.fade || to === def.width ? G.W : (to * 16 - camX) * G.Z;
    const a = def.fade && i ? clamp((mid - from) / 12 + 0.5, 0, 1) : 1;
    if (r <= 0 || l >= G.W || !a || !ready(img)) return;
    const w = h * img.naturalWidth / img.naturalHeight, span = (to - from) * 16, k = Math.min(0.17, (w - G.W) / span);
    c.save(); c.beginPath(); c.rect(Math.max(0, l), 0, Math.min(G.W, r) - Math.max(0, l), G.H); c.clip();
    c.globalAlpha = a;
    c.drawImage(img, -clamp((camX - from * 16 + G.VW / 2) * k, 0, w - G.W), y, w, h);
    c.restore();
  });
};
