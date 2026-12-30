// Skelettet. Hver figur er tegnet én gang, delt op i hoved, krop, arm, ben og sko (assets/krop-*.webp).
// Her bøjes delene i skuldre, albuer, rygsøjle, hofter, knæ og ankler. Stillingerne og bevægelserne ligger i js/anim.js.
//
// En stilling er en række tal i denne rækkefølge. x er fremad, y er opad, vinkler er i radianer:
//   x y     hoftens plads (y = højde over jorden)       p c h   hofte, bryst og hoved lænet fremad
//   w       kroppen drejet: 1 = brystet mod os, -1 = ryggen mod os
//   nx ny   nærmeste hånd, målt fra skulderen           np      albuen: -1 ned, 1 op, 0 mod os. fx fy fp er den anden arm
//   ax ay at  nærmeste fod og dens vinkel (tæerne op)   bx by bt  den anden fod
//   r       hele kroppen drejet om hoften
const FIELDS = ['x', 'y', 'p', 'c', 'h', 'w', 'nx', 'ny', 'np', 'fx', 'fy', 'fp', 'ax', 'ay', 'at', 'bx', 'by', 'bt', 'r'];
const F_ = Object.fromEntries(FIELDS.map((k, i) => [k, i]));

// Figurernes størrelse og bredde. gun: våbnet, de bruger
const BODY_OF = {
  anders: { size: 1.02, gun: 'pistol' }, bob: { size: 1.03, gun: 'pistol' }, pablo: { size: 1.02, wide: 1.03, gun: 'g36' }, direktor: { size: 1.03, gun: 'pistol' },
  hoej: { size: 1.16, wide: 0.88, gun: 'g36' }, vagt: { size: 1.03, wide: 1.03, gun: 'pistol' }, slagsbror: { size: 1, wide: 1.03, gun: 'pistol' }, kleppert: { size: 1.08, wide: 1.1, gun: 'shotgun' },
};
// Hvordan figurens våben lyder. Vagterne har en anden pistol end Anders
const gunSound = id => ['vagt', 'slagsbror'].includes(id) ? 'vagtskud' : { pistol: 'pistol', g36: 'g36', shotgun: 'hagl' }[BODY_OF[id].gun];
// Knoglernes længder i banens enheder
const BONE = { back: 6.5, chest: 6.7, neck: 1.7, upper: 7.7, fore: 8.2, thigh: 10.1, shin: 10.1, ankle: 2.3, shoulder: 4, hip: 1.5 };

// ---------- Delene klippes ud af arket ----------
// Alle mål herunder passer til det store ark på 2576 x 1449, hvor en enhed er 43,9 punkter
const PU = 43.9, bodies = {};
const cutPart = (img, q, x0, y0, x1, y1, o = {}) => {
  const w = x1 - x0, h = y1 - y0, c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (o.flip) { x.translate(c.width, 0); x.scale(-1, 1); }
  const k = img.naturalWidth / 2576; x.drawImage(img, x0 * k, y0 * k, w * k, h * k, 0, 0, w * q, h * q);
  x.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
  if (o.cap) { // rund afslutning øverst, så delen glider ind over kroppen uden kant
    const [cx, cy, r] = o.cap, m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const z = m.getContext('2d'); z.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
    const g = z.createRadialGradient(cx, cy, r * 0.72, cx, cy, r); g.addColorStop(0, '#000'); g.addColorStop(1, '#00000000'); z.fillStyle = g; z.fillRect(cx - r, cy - r, r * 2, r); z.fillStyle = '#000'; z.fillRect(x0, cy, w, h);
    x.globalCompositeOperation = 'destination-in'; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(m, 0, 0); x.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
  }
  if (o.fade) { const g = x.createLinearGradient(0, o.fade[0], 0, o.fade[1]); g.addColorStop(0, '#000'); g.addColorStop(1, '#00000000'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(x0, y0, w, h); }
  if (o.dark) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#05060c'; x.globalAlpha = o.dark; x.fillRect(x0, y0, w, h); }
  return { c, q, x0, y0, w, h };
};
const partsOf = id => {
  if (bodies[id]) return bodies[id];
  const img = G.load('krop-' + id); if (!ready(img)) return null;
  const set = q => {
    const limb = dark => ({
      arm: Object.assign(cutPart(img, q, 1725, 330, 1955, 1185, { dark }), { v: [430, 715, 1075], cx: [1822, 1822, 1850], top: 335, end: 1160, wk: 1 / PU, r: 2.5 }),
      leg: Object.assign(cutPart(img, q, 2150, 340, 2440, 1175, { dark, cap: [2282, 470, 118], fade: [1145, 1172] }), { v: [470, 800, 1140], cx: [2284, 2282, 2246], top: 352, end: 1172, wk: 1.12 / PU, r: 3.4 }),
      shoe: Object.assign(cutPart(img, q, 2180, 1105, 2480, 1262, { dark }), { at: [2246, 1140], k: 1.1 / PU }),
    });
    const spine = (x0, x1, cx, flip) => Object.assign(cutPart(img, q, x0, 300, x1, 1180, { flip }), { v: [395, 765, 1050], cx: flip ? [x0 + x1 - 1338, x0 + x1 - 1332, x0 + x1 - 1325] : [750, 752, 754], top: 305, end: 1178, wk: 1 / PU, r: 4.6 });
    return { near: limb(0), far: limb(0.3), front: spine(495, 985), back: spine(1130, 1575, 0, true), head: Object.assign(cutPart(img, q, 88, 215, 450, 640), { at: [222, 566], k: 0.95 / PU }) };
  };
  return bodies[id] = [set(0.328), set(0.18)]; // stor til kampene, lille til banerne
};
const WEAPON = { // udsnit af vaaben.webp, håndens og løbets plads, og længden i enheder
  pistol: { r: [370, 240, 510, 350], grip: [478, 400], tip: [868, 296], k: 6.2 / 500 }, g36: { r: [1305, 195, 1230, 410], grip: [1690, 455], tip: [2525, 337], k: 22 / 1215 },
  shotgun: { r: [40, 1005, 1230, 245], grip: [385, 1110], tip: [1256, 1045], k: 23 / 1215 }, remote: { r: [1755, 1015, 350, 160], grip: [1840, 1095], tip: [2090, 1095], k: 4 / 340 },
};

// ---------- Knoglerne regnes ud ----------
const ik = (A, X, Y, l1, l2, pole) => { // to knogler fra A mod (X, Y). Returnerer leddet og enden
  let dx = X - A[0], dy = Y - A[1], d = Math.hypot(dx, dy) || 0.01; dx /= d; dy /= d; d = clamp(d, Math.abs(l1 - l2) + 0.8, (l1 + l2) * 0.997);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * pole;
  return [[A[0] + dx * a + dy * h, A[1] + dy * a - dx * h], [A[0] + dx * d, A[1] + dy * d]];
};
const solve = P => {
  const B = BONE, [x, y, p, c, h, w, nx, ny, np, fx, fy, fp, ax, ay, at, bx, by, bt, r] = P;
  const H = [x, -y], M = [x + Math.sin(p) * B.back, -y - Math.cos(p) * B.back], S = [M[0] + Math.sin(c) * B.chest, M[1] - Math.cos(c) * B.chest], N = [S[0] + Math.sin(c) * B.neck, S[1] - Math.cos(c) * B.neck];
  const sn_ = Math.sin(w), sw = B.shoulder * Math.sign(sn_) * Math.abs(sn_) ** 0.6, hw = B.hip * Math.sin(w * 0.8), cc = Math.cos(c), cs = Math.sin(c);
  const sn = [S[0] - cc * sw, S[1] - cs * sw + 0.2], sf = [S[0] + cc * sw * 0.78, S[1] + cs * sw + 0.5];
  const arm = (A, X, Y, pole) => { const [e, q] = ik(A, A[0] + X, A[1] - Y, B.upper, B.fore, pole); return [A, e, q]; };
  // Foden drejer om tæerne, når hælen løftes, og om hælen, når tæerne løftes
  const leg = (A, X, Y, t) => { const o = t < 0 ? 5 : -2, u = -o, ca = Math.cos(t), sa = Math.sin(t), [k, e] = ik(A, X + o + u * ca - B.ankle * sa, -(Y + u * sa + B.ankle * ca), B.thigh, B.shin, 1); return [A, k, e, t]; };
  return { H, M, S, N, h, w, r, near: arm(sn, nx, ny, np), far: arm(sf, fx, fy, fp), a: leg([H[0] - hw, H[1]], ax, ay, at), b: leg([H[0] + hw, H[1] - 0.3], bx, by + 0.9, bt) };
};

// ---------- Tegning ----------
// Tegner en del langs to knogler. Omkring leddet deles den i smalle skiver, så stoffet bøjer blødt uden samling
const strip = (c, T, J, wide = 1) => {
  const [A, B, C] = J, [v0, v1, v2] = T.v, wk = T.wk * wide;
  let ux = B[0] - A[0], uy = B[1] - A[1]; const L1 = Math.hypot(ux, uy) || 0.01; ux /= L1; uy /= L1;
  let wx = C[0] - B[0], wy = C[1] - B[1]; const L2 = Math.hypot(wx, wy) || 0.01; wx /= L2; wy /= L2;
  const s1 = L1 / (v1 - v0), s2 = L2 / (v2 - v1), r = Math.min(T.r, L1 * 0.46, L2 * 0.46), k1 = (T.cx[1] - T.cx[0]) / (v1 - v0), k2 = (T.cx[2] - T.cx[1]) / (v2 - v1), q = T.q;
  const cut = (va, vb, px, py, tx, ty, ls, ext) => { // én skive med midten i (px, py) og retningen t
    const vm = (va + vb) / 2, low = vm > v1, k = low ? k2 : k1, cx = low ? T.cx[1] + (vm - v1) * k2 : T.cx[0] + (vm - v0) * k1, nx = ty * wk, ny = -tx * wk;
    va = Math.max(T.y0, va - ext / ls); vb = Math.min(T.y0 + T.h, vb + ext / ls); if (vb <= va) return;
    c.save(); c.transform(nx, ny, tx * ls - nx * k, ty * ls - ny * k, px, py);
    c.drawImage(T.c, 0, (va - T.y0) * q, T.c.width, (vb - va) * q, T.x0 - cx, va - vm, T.w, vb - va); c.restore();
  };
  const a1 = v1 - r / s1, b1 = v1 + r / s2, ax = B[0] - ux * r, ay = B[1] - uy * r, bx = B[0] + wx * r, by = B[1] + wy * r;
  let d = (T.top - v0) / 2 * wk; cut(T.top, v0, A[0] + ux * d, A[1] + uy * d, ux, uy, wk, 0.12);
  cut(v0, a1, (A[0] + ax) / 2, (A[1] + ay) / 2, ux, uy, s1, 0.12);
  const turn = Math.abs(Math.atan2(ux * wy - uy * wx, ux * wx + uy * wy)), n = turn < 0.05 ? 1 : Math.min(12, 2 + Math.ceil(turn / 0.2)), half = T.w * 0.42 * wk;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, m = 1 - t, x = m * m * ax + 2 * m * t * B[0] + t * t * bx, y = m * m * ay + 2 * m * t * B[1] + t * t * by;
    let tx = m * ux + t * wx, ty = m * uy + t * wy; const l = Math.hypot(tx, ty) || 0.01; tx /= l; ty /= l;
    const len = 2 * r * l / n; cut(a1 + (b1 - a1) * i / n, a1 + (b1 - a1) * (i + 1) / n, x, y, tx, ty, Math.max(0.004, len / ((b1 - a1) / n)), Math.min(1.6, half * Math.tan(Math.min(1, turn / n)) * 0.6) + 0.12);
  }
  cut(b1, v2, (bx + C[0]) / 2, (by + C[1]) / 2, wx, wy, s2, 0.12);
  d = (T.end - v2) / 2 * wk; cut(v2, T.end, C[0] + wx * d, C[1] + wy * d, wx, wy, wk, 0);
};
const pin = (c, T, x, y, a, wide = 1) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(T.k * wide, T.k); c.drawImage(T.c, T.x0 - T.at[0], T.y0 - T.at[1], T.w, T.h); c.restore(); };
const drawGun = (c, name, x, y, a) => {
  const i = G.load('vaaben'), W = WEAPON[name]; if (!ready(i)) return;
  const q = i.naturalWidth / 2576, [X, Y, w, h] = W.r; c.save(); c.translate(x, y); c.rotate(a); c.scale(W.k, W.k); c.drawImage(i, X * q, Y * q, w * q, h * q, X - W.grip[0], Y - W.grip[1], w, h); c.restore();
};
// Hele kroppen med fødderne i (0, 0). gun: [våben, vinkel]
const drawBody = (c, id, P, gun, scale) => {
  const set = partsOf(id); if (!set) return;
  const T = set[scale > 5.4 ? 0 : 1], K = solve(P), W = BODY_OF[id].wide || 1, leg = (Q, [A, B, C, t]) => { pin(c, Q.shoe, C[0], C[1], -t); strip(c, Q.leg, [A, B, C], W); };
  c.save();
  if (K.r) { c.translate(K.H[0], K.H[1]); c.rotate(K.r); c.translate(-K.H[0], -K.H[1]); }
  strip(c, T.far.arm, K.far, W);
  leg(T.far, K.b);
  const open = Math.abs(Math.sin(K.w)), body = K.w < -0.22 ? T.back : T.front, head = () => pin(c, T.head, K.N[0] + 0.1, K.N[1] - 0.3, K.h);
  if (body === T.back) head();
  strip(c, body, [K.N, K.M, K.H], W * (0.72 + 0.28 * open));
  if (body === T.front) head();
  leg(T.near, K.a);
  if (gun) { const [, e, q] = K.near, f = 0.9; drawGun(c, gun[0], q[0] + (q[0] - e[0]) / BONE.fore * f, q[1] + (q[1] - e[1]) / BONE.fore * f, gun[1]); }
  strip(c, T.near.arm, K.near, W);
  c.restore();
};
// Hvor løbet på våbnet er lige nu, i banens mål
G.muzzle = e => {
  if (e.haand3 && F3.vis(e.fig, e)) { const [name, g] = e.gun || ['pistol', 0], W = WEAPON[name], k = BODY_OF[e.fig].size, dx = (W.tip[0] - W.grip[0]) * W.k, dy = (W.tip[1] - W.grip[1]) * W.k; return [e.x + (e.haand3[0] + dx * Math.cos(g) - dy * Math.sin(g)) * k * e.dir, e.y + (-e.haand3[1] + dx * Math.sin(g) + dy * Math.cos(g)) * k]; }
  const K = solve(e.pose), [, a, q] = K.near, [name, g] = e.gun || ['pistol', 0], W = WEAPON[name], k = BODY_OF[e.fig].size, dx = (W.tip[0] - W.grip[0]) * W.k, dy = (W.tip[1] - W.grip[1]) * W.k;
  const x = q[0] + (q[0] - a[0]) * 0.11 + dx * Math.cos(g) - dy * Math.sin(g), y = q[1] + (q[1] - a[1]) * 0.11 + dx * Math.sin(g) + dy * Math.cos(g);
  return [e.x + x * k * e.dir, e.y + y * k];
};
