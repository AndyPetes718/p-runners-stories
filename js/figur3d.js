// 3D-figuren i spillet. Anders er en rigtig 3D-model med optagede menneskebevægelser, tegnet fra siden.
// animate() i js/anim.js siger, hvad han laver. Her vælges det rigtige sted i den rigtige optagelse, og stillingen glider over i den næste.
// Kan maskinen ikke vise 3D, eller er filerne ikke hentet endnu, bruges den tegnede figur fra js/rig.js.
const F3 = (() => {
  const H = 44.5; // figurens højde i banens enheder
  const FIG = { anders: () => typeof ANDERS3D !== 'undefined' && ANDERS3D };
  let krop = null, klip = null, off = false, M, N, IX = {};
  const init = () => {
    if (krop || off) return !off;
    const m = FIG.anders(); if (!m || typeof BEV3D === 'undefined') return false;
    try {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1024; cv.addEventListener('webglcontextlost', () => { off = true; });
      krop = new Krop3D(cv, m); M = m; N = m.navne; N.forEach((n, i) => { IX[n] = i; });
      klip = {}; for (const k in BEV3D.klip) { const b = BEV3D.klip[k]; klip[k] = { ...b, l: (b.n - 1) / 30, q: new Int16Array(bytes(b.q).buffer) }; }
    } catch { off = true; return false; }
    return true;
  };
  const on = id => !!FIG[id] && init();

  // ---------- Stillinger: R = hver knogles drejning, p = hoftens plads ----------
  const inv = q => [-q[0], -q[1], -q[2], q[3]], sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), len = v => Math.hypot(...v), mul3 = (a, k) => a.map(v => v * k);
  const mix = (A, B, k) => k <= 0 ? A : k >= 1 ? B : { R: A.R.map((q, i) => Q.slerp(q, B.R[i], k)), p: A.p.map((v, i) => v + (B.p[i] - v) * k) };
  // Stillingen i en optagelse til tiden t (sekunder i den oprindelige optagelse)
  const still = (navn, t) => {
    const c = klip[navn], f = clamp((t - c.fra) * 30, 0, c.n - 1), i = Math.min(c.n - 2, f | 0), u = f - i, get = (i, j) => { const o = (i * 26 + j) * 4; return [c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]].map(v => v / 32767); };
    return { R: N.map((_, j) => Q.slerp(get(i, j), get(i + 1, j), u)), p: c.p[i].map((v, a) => v + (c.p[i + 1][a] - v) * u) };
  };
  const omkring = (navn, t) => still(navn, ((t % klip[navn].l) + klip[navn].l) % klip[navn].l);
  const FASE = { gaa: 0.226, loeb: 0.21, snig: 0.176, pgaa: 0.167, ploeb: 0.227 }, SKRIDT = { gaa: 0.884, loeb: 0.806, snig: 0.586, pgaa: 0.955, ploeb: 0.982 };
  const skridt = (navn, f) => { const u = (((f + FASE[navn]) % 1) + 1) % 1, S = still(navn, u * klip[navn].l); S.p[0] = 0; return S; };
  const solve = S => {
    const D = [], P = [];
    for (let i = 0; i < N.length; i++) { const f = M.far[i]; if (f < 0) { D[i] = S.R[i]; P[i] = add(M.led[i], S.p); } else { D[i] = Q.mul(D[f], S.R[i]); P[i] = add(P[f], Q.rot(D[f], sub(M.led[i], M.led[f]))); } }
    S.D = D; S.P = P; return S;
  };
  const arc = (a, b) => { const la = len(a), lb = len(b), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], w = la * lb + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (w < 1e-6) return [0, 0, 1, 0]; const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
  // Drejer en knogle og alt, der hænger på den. q er i verdens retninger
  const drej = (S, navn, q) => { solve(S); const i = IX[navn]; S.R[i] = Q.mul(inv(S.D[M.far[i]]), Q.mul(q, S.D[i])); return S; };
  const laen = (S, a, hoved = 0.6) => { drej(S, 'sp1', Q.ax(0, 0, 1, -a * 0.5)); drej(S, 'chest', Q.ax(0, 0, 1, -a * 0.5)); return drej(S, 'neck', Q.ax(0, 0, 1, a * hoved)); };
  // Fører en hånd hen til et punkt målt fra midten af skuldrene. pol: den vej, albuen peger
  const haand = (S, s, T, w = 1, pol = [0, -1, 0]) => {
    solve(S); const a = IX['arm' + s], b = IX['fore' + s], c = IX['ha' + s], A = S.P[a], v1 = sub(S.P[b], A), v2 = sub(S.P[c], S.P[b]), l1 = len(v1), l2 = len(v2);
    const mid = mul3(add(S.P[IX.armL], S.P[IX.armR]), 0.5), d = sub(add(mid, T), A), L = clamp(len(d), 0.06, (l1 + l2) * 0.995), u = mul3(d, 1 / (len(d) || 1)), k = pol[0] * u[0] + pol[1] * u[1] + pol[2] * u[2], z = sub(pol, mul3(u, k)), zl = len(z) || 1, x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const e = add(mul3(u, x), mul3(z, h / zl)), q1 = arc(v1, e), q2 = arc(Q.rot(q1, v2), sub(mul3(u, L), e));
    const Da = Q.slerp(S.D[a], Q.mul(q1, S.D[a]), w), Db = Q.slerp(S.D[b], Q.mul(q2, Q.mul(q1, S.D[b])), w);
    S.R[a] = Q.mul(inv(S.D[M.far[a]]), Da); S.R[b] = Q.mul(inv(Da), Db); return S;
  };
  // Benene fra den ene stilling og overkroppen fra den anden
  const OVER = ['sp2', 'chest', 'neck', 'head', 'claL', 'armL', 'foreL', 'claR', 'armR', 'foreR', 'haL', 'f1L', 'f2L', 'haR', 'f1R', 'f2R'];
  const saml = (ben, krop) => { solve(ben); solve(krop); const S = { R: ben.R.slice(), p: ben.p.slice() }; for (const n of OVER) S.R[IX[n]] = krop.R[IX[n]]; S.R[IX.sp1] = Q.mul(inv(ben.D[0]), krop.D[IX.sp1]); return S; };

  // ---------- Slag og spark: [optagelse, start, rammer, slipper, slut] i sekunder ----------
  const SLAG = {
    jab: ['slag', 0.12, 0.38, 0.44, 0.52], cross: ['slag', 0.42, 0.64, 0.72, 1.1], dash: ['slag', 0.42, 0.64, 0.74, 1.1], hook: ['krog', 0.12, 0.43, 0.55, 1], body: ['krop', 0.42, 0.62, 0.74, 1.15], elbow: ['albue', 0.25, 0.66, 0.76, 1.5],
    upper: ['upper', 0.15, 0.5, 0.64, 1.2], hammer: ['slag', 0.42, 0.64, 0.76, 1.1], high: ['spark', 0.5, 1.03, 1.15, 1.7], side: ['side', 0.3, 0.67, 0.87, 1.4], lowk: ['lavt', 0.27, 0.57, 0.67, 1.05], sweep: ['fej', 0.5, 1, 1.09, 1.6],
    spin: ['hvirvel', 0.6, 0.87, 0.94, 1.02], knee: ['knae', 0.4, 0.75, 0.87, 1.25], flyk: ['flyv', 0.05, 0.36, 0.52, 1], slide: ['glid', 0.1, 0.43, 0.62, 1.1],
  };
  const NULX = ['rul', 'over', 'glid', 'hop', 'flyv', 'hvirvel', 'kast', 'fald'];
  const spor = (K, t) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return x + (y - x) * clamp((t - a) / (b - a), 0, 1); };
  const ved = (navn, K, t) => { const S = still(navn, spor(K, t)); if (NULX.includes(navn)) { S.p[0] = S.p[2] = 0; } return S; };
  const angreb = (m, t) => {
    if (LAV[m.clip]) return LAV[m.clip]({ vy: 1 }, { t });
    const [navn, a, h, h2, r] = SLAG[m.clip], K = [[0, a], [m.hit[0], h], [m.hit[1], h2], [m.dur, r]], S = ved(navn, K, t), u = t / m.hit[0];
    if (m.clip === 'dash') laen(S, 0.3 * smooth(clamp(u, 0, 1)) * clamp((m.dur - t) / 8, 0, 1));
    if (m.clip === 'body') laen(S, 0.18, 0.4);
    if (m.clip === 'hammer') { // hånden op over hovedet og ned
      const w = smooth(clamp(t / 5, 0, 1)) * smooth(clamp((m.dur - t) / 7, 0, 1)), k = smooth(clamp((t - m.hit[0] * 0.6) / (m.hit[1] - m.hit[0] * 0.6), 0, 1)), v = 1.9 - 2.5 * k;
      laen(S, (-0.2 + 0.55 * k) * w, 0.4); haand(S, 'R', [Math.cos(v) * 0.34 + 0.04, Math.sin(v) * 0.32 + 0.04, 0.05], w, [-0.3, -0.4, 0.8]);
    }
    if (m.clip === 'flyk') S.min = lerp(-0.05, -0.35, clamp((t - m.hit[1]) / 9, 0, 1)); // springer: benet trækkes op, ikke kroppen ned
    S.g = m.clip === 'slide' ? 2 : 1; return S;
  };

  // ---------- Alt det andet ----------
  const luft = vy => { const S = still('hop', spor([[-4.7, 0.2], [-2, 0.3], [0.5, 0.42], [3, 0.52], [5.5, 0.6]], vy || 0)); S.p = [0, -0.02, 0]; S.g = 0; return S; };
  const sigt = (e, o) => {
    const v = o.v || 0, w = smooth(clamp((v - 1) / 0.7, 0, 1)), st = omkring('psta', e.tid3);
    const ben = o.low ? omkring('psid', e.tid3) : o.air ? luft(e.vy) : v > 0.3 ? mix(skridt('pgaa', e.fase3), skridt('ploeb', e.fase3), w) : st;
    const S = ben === st ? st : saml(ben, st), vil = -(o.a || 0) + (e.rec || 0) * 0.16;
    if (Math.abs(vil) > 0.05) drej(S, 'sp2', Q.ax(0, 0, 1, vil * 0.3));
    solve(S); const mid = q => mul3(add(q.P[IX.armL], q.P[IX.armR]), 0.5), R = S.P[IX.haR], L = S.P[IX.haL], d = sub(mul3(add(R, L), 0.5), mid(S)), nu = Math.atan2(d[1] + 0.02, d[0]), q = Q.ax(0, 0, 1, vil - nu), skub = (e.rec || 0) * 0.05;
    for (const [s, X] of [['R', R], ['L', L]]) { const T = Q.rot(q, sub(X, mid(S))); T[0] -= Math.cos(vil) * skub; T[1] -= Math.sin(vil) * skub; haand(S, s, T, 1, [-0.2, -0.8, s === 'R' ? 0.5 : -0.5]); }
    S.g = o.air ? 0 : 1; return S;
  };
  const vagt = (e, fart = 1) => omkring('vagt', e.tid3 * fart), J = (S, g = 1) => { S.g = g; return S; };
  const LAV = {
    idle: e => J(omkring('staa', e.tid3)), guard: e => J(vagt(e, 1.15)), tired: e => J(laen(vagt(e, 1.7), 0.28)), aim: sigt,
    walk: (e, o) => { const w = smooth(clamp((o.v - 1.15) / 0.55, 0, 1)), S = mix(skridt('gaa', e.fase3), skridt('loeb', e.fase3), w); if (o.v > 2.4) laen(S, 0.14); return J(S, w > 0.5 ? 0 : 1); },
    shuffle: (e, o) => J(saml(skridt('pgaa', e.fase3), vagt(e, 1.15))), sneak: e => J(skridt('snig', e.fase3)), crouch: e => { const S = skridt('snig', 0.18); return J(laen(S, 0.05 + 0.03 * Math.sin(e.beat))); },
    block: e => J(ved('parer', [[0, 0.3], [5, 0.44], [12, 0.3]], e.state === 'bstun' ? e.t : e.blockHit ? 12 - e.blockHit : 0)), lowblock: e => { const S = saml(skridt('snig', 0.18), laen(still('parer', 0.3), 0.35, 0.8)); return J(S); },
    jump: e => luft(e.vy), leap: e => luft(e.vy), wall: () => { const S = luft(0.8); haand(S, 'R', [0.3, 0.2, 0.06], 1, [-0.3, -1, 0.3]); haand(S, 'L', [0.3, 0.02, -0.06], 1, [-0.3, -1, -0.3]); return J(S, 0); },
    fall: (e, o) => J(ved('fald', [[0, 0.12], [6, 0.7], [14, 1.02], [50, 1.25]], o.t), 2), lie: e => { e.lie3 = e.nyt3 ? 0 : (e.lie3 || 0) + 1; return J(ved('fald', [[0, 1.3], [12, 1.85], [26, 2.8]], e.lie3), 2); },
    roll: (e, o) => J(ved('rul', [[0, 0.14], [o.n * 0.2, 0.36], [o.n * 0.72, 0.8], [o.n, 1.08]], o.t), 2),
    flip: (e, o) => { let u = Math.abs(o.r) / (Math.PI * 2); if (o.r < 0) u = 1 - u; const S = ved('rul', [[0, 0.36], [0.2, 0.46], [0.8, 0.8], [1, 0.95]], u); S.p = [0, 0.02, 0]; return J(S, 0); },
    vault: (e, o) => { const S = ved('over', [[0, 0.4], [9, 0.75], [15, 0.98], [20, 1.08]], 20 - o.v); S.p = [0, 0, 0]; return J(S, 0); },
    dizzy: e => { const S = omkring('svimmel', e.tid3 * 1.3), a = Math.sin(e.beat * 1.1); laen(S, 0.16 + 0.16 * a, -0.5); return J(S); },
    held: (e, o) => J(still('hov', 0.22 + 0.06 * Math.sin((o.t || 0) * 0.5))), shocked: e => J(laen(still('hov', 0.28), 0.12 * Math.sin(e.beat * 40))), remote: e => J(haand(omkring('staa', e.tid3), 'R', [0.4, 0.02, 0.08], 1)),
    hh: (e, o) => J(ved('hov', [[0, 0.02], [3, 0.15], [8, 0.38], [21, 1.15]], o.t)), gh: (e, o) => J(ved('mave', [[0, 0.05], [4, 0.27], [10, 0.45], [22, 1.05]], o.t)),
    up: (e, o) => J(ved('op', [[0, 4.1], [8, 4.7], [16, 5.35], [24, 6.05]], o.t), 2), land: (e, o) => J(ved('over', [[0, 2.35], [3, 2.57], [12, 3.3]], o.t)), stomp: (e, o) => J(ved('hop', [[0, 0.42], [10, 0.58]], o.t), 0),
    toss: (e, o) => J(ved('kast', [[0, 0.45], [6, 0.65], [14, 1.75], [20, 2.45], [27, 3.1], [34, 3.7]], o.t)),
    choke: (e, o) => { const t = o.t || 0, w = smooth(clamp(t / 9, 0, 1)) * smooth(clamp((44 - t) / 8, 0, 1)), k = smooth(clamp((t - 11) / 6, 0, 1)), n = smooth(clamp((t - 29) / 7, 0, 1)), S = vagt(e); laen(S, 0.1 + 0.35 * n); const x = 0.36 - 0.14 * k + 0.08 * n, y = 0.02 - 0.22 * n; haand(S, 'R', [x, y, -0.02], w, [0, -0.4, 1]); haand(S, 'L', [x - 0.03, y + 0.04, 0.05], w, [0, -0.4, -1]); return J(S); },
    flurry: (e, o) => J(laen(ved('slag', [[0, 0.24], [3.5, 0.38], [8.5, 0.64], [12, 0.84]], (o.t || 0) % 12), 0.12)),
    win: e => { const t = e.vt3 = (e.nyt3 ? 0.25 : e.vt3 + 1 / 60); return J(still('sejr', t < 2.6 ? t : 2 + 0.6 * Math.cos((t - 2.6) * 1.6))); },
    call: (e, o) => { const w = smooth(clamp(o.t / 10, 0, 1)), S = omkring('staa', e.tid3); haand(S, 'L', [0.08, 0.13, -0.13], w, [0, -0.6, -1]); haand(S, 'R', [0.4, 0, 0.1], w, [0, -1, 0.2]); return J(S); },
    throwIt: (e, o) => J(ved('slag', [[0, 0.5], [5, 0.64], [10, 0.9]], o.t)), kneel: e => J(omkring('psid', e.tid3)), pick: () => J(laen(skridt('snig', 0.18), 0.5)),
  };
  LAV.lh = LAV.gh; LAV.fly = (e, o) => J(ved('flyv', [[0, 0.1], [5, 0.34], [40, 0.53]], o.t), 0);

  // Fødderne (eller kroppen) skal røre jorden. g: 0 = i luften, 1 = fødderne, 2 = det laveste på kroppen
  const SAAL = [['ftL', [-0.062, 0, -0.082]], ['toL', [0.09, 0, -0.115]], ['toL', [0.045, 0, -0.1]], ['ftR', [-0.062, 0, 0.082]], ['toR', [0.09, 0, 0.115]], ['toR', [0.045, 0, 0.1]]];
  const jord = S => {
    solve(S); let y = 9; for (const [n, v] of SAAL) { const i = IX[n]; y = Math.min(y, S.P[i][1] + Q.rot(S.D[i], sub(v, M.led[i]))[1]); }
    if (S.g === 2) for (const n of ['hips', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR']) y = Math.min(y, S.P[IX[n]][1] - (n === 'chest' || n === 'hips' ? 0.09 : 0.05));
    if (S.g || y < 0) S.p[1] -= y; if (S.min !== undefined) S.p[1] = Math.max(S.p[1], S.min); return S;
  };

  // Kaldes af animate() 60 gange i sekundet
  const pose = (e, name, o) => {
    if (!on(e.fig)) return;
    const v = Math.abs(e.vx || 0), back = (e.vx || 0) * e.dir < 0 ? -1 : 1, size = BODY_OF[e.fig].size, w = smooth(clamp((v - 1.15) / 0.55, 0, 1));
    const sk = name === 'sneak' ? SKRIDT.snig : name === 'walk' ? lerp(SKRIDT.gaa, SKRIDT.loeb * 1.35, w) : lerp(SKRIDT.pgaa, SKRIDT.ploeb * 1.2, w); // i løb flyver man et stykke af vejen
    e.fase3 = (e.fase3 || 0) + v * back / (sk * H * size); e.tid3 = (e.tid3 || 0) + 1 / 60;
    const key = name + (o.m ? o.m.clip : '') + (name === 'aim' ? (o.low ? 'l' : o.air ? 'h' : (o.v || 0) > 0.3 ? 'g' : 's') : ''), t = o.t || 0;
    e.nyt3 = !e.p3 || key !== e.key3 || t < e.t3 - 1 && name !== 'flurry';
    if (e.nyt3 && e.p3) { e.fra3 = e.p3; e.bl3 = 0; e.bn3 = o.m ? clamp(o.m.hit[0] * 0.8, 3, 7) : Math.max(4, o.blend || 9); }
    e.key3 = key; e.t3 = t;
    let S = jord(name === 'hit' ? angreb(o.m, t) : (LAV[name] || LAV.idle)(e, o));
    if (e.landK > 0.05 && S.g === 1 && e.ground) { const g = S.g; S = mix(S, still('over', 2.57), e.landK * 0.45); S.p[0] = S.p[2] = 0; S.g = g; jord(S); } // knæene fjedrer, når han lander
    if (e.fra3) { const u = ++e.bl3 / e.bn3; if (u >= 1) e.fra3 = null; else { const g = S.g; S = mix(e.fra3, S, smooth(u)); S.g = g; if (g === 1) jord(S); } }
    solve(S); const P = S.P, h = mul3(add(P[IX.f1R], P[IX.f1L]), 0.5); e.haand3 = [h[0] * H, h[1] * H];
    const xs = ['ftL', 'ftR', 'toL', 'toR', 'hips', ...(P[IX.head][1] < 0.45 ? ['head'] : [])].map(n => P[IX[n]][0] * H); e.sky3 = [Math.min(...xs), Math.max(...xs)];
    // Han vender sig med kroppen hen mod os
    const til = e.dir < 0 ? -Math.PI : 0; e.yaw3a = e.yaw3 === undefined ? til : e.yaw3; e.yaw3 = e.yaw3a + clamp(til - e.yaw3a, -0.36, 0.36);
    e.p3a = e.p3 || S; e.p3 = S;
  };
  const tegn = (c, e, dir) => {
    const k = G.mix === undefined || !e.p3a ? 1 : G.mix, S0 = mix(e.p3a || e.p3, e.p3, k), yaw = e.yaw3 === undefined ? (dir < 0 ? -Math.PI : 0) : lerp(e.yaw3a ?? e.yaw3, e.yaw3, k), q = Q.ax(0, 1, 0, yaw);
    const S = solve({ R: [Q.mul(q, S0.R[0]), ...S0.R.slice(1)], p: Q.rot(q, S0.p) });
    if (e.gun) { const h = mul3(add(S.P[IX.f1R], S.P[IX.f1L]), 0.5), s = e.dir || 1; c.save(); c.scale(s, 1); drawGun(c, e.gun[0], h[0] * H * s, -h[1] * H, e.gun[1]); c.restore(); }
    const m = c.getTransform(), px = Math.hypot(m.a, m.b), n = clamp(Math.ceil(2 * H * px), 64, 1024), [x, y] = S.P[0];
    krop.D = S.D; krop.P = S.P; krop.draw([x, y + 0.25, 7], [x, y, 0], 2 * Math.atan(1 / 7.0045), n);
    c.drawImage(krop.canvas, 0, 1024 - n, n, n, (x - 1) * H, -(y + 1) * H, 2 * H, 2 * H);
  };
  // En enkelt stilling uden et spil omkring, til startfilmen
  const billede = (id, navn, e, o = {}) => on(id) ? jord(LAV[navn]({ tid3: 0, beat: 0, fase3: 0, ...e }, o)) : null;
  return { on, pose, tegn, billede, H, vis: (id, e) => !!e.p3 && on(id) && krop.ready, glem: e => { if (e.p3) { e.p3a = e.p3; e.yaw3a = e.yaw3; } } };
})();