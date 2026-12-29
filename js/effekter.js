// Effekter: mundingsild, sporlys, patronhylstre, gnister, splinter, støv, røg og eksplosioner. Og dybden i forhindringerne.

// Partikler i en bestemt retning. a: vinkel, w: spredning
G.spray = (x, y, a, w, n, colors, speed = 2, life = 18, grav = 0.1) => {
  for (let i = 0; i < n; i++) {
    const q = a + rnd(-w, w), v = rnd(0.25, 1) * speed;
    G.particles.push({ x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, grav, life: rnd(0.5, 1) * life, c: colors[Math.random() * colors.length | 0], s: Math.random() < 0.3 ? 2 : 1 });
  }
};
G.smoke = (x, y, r, o = {}) => G.fx('smoke', { x, y, r, vx: rnd(-0.15, 0.15), vy: -rnd(0.1, 0.3), a: 0.22, c: '#b9b3aa', life: 40, ...o });
// Tomt hylster, der springer ud af våbnet og hopper på jorden
G.shell = (e, x, y) => {
  if (G.effects.filter(q => q.type === 'shell').length > 24) return;
  G.fx('shell', { x: x - e.dir * 14, y: y + 1, vx: -e.dir * rnd(0.5, 1.2), sy: -rnd(1.6, 2.5), spin: rnd(-0.6, 0.6), rot: rnd(0, 6), floor: G.bout ? 256 : G.floorUnder(e.x, e.y - 4), life: 90 });
  if (Math.random() < 0.6) G.audio.play('shell', x);
};
// Hvad forhindringerne er lavet af
const STUFF = { skip: 'metal', case: 'metal', post: 'metal', wall: 'metal', door: 'metal', fence: 'wood', plank: 'wood', shed: 'wood', logs: 'wood', table: 'wood', hedge: 'leaf' };
const CHIPS = { metal: ['#fff', '#ffd98a', '#ffab4a'], wood: ['#caa06a', '#8a5f37', '#5e3f24'], leaf: ['#5d8a3c', '#3f6b2d', '#7da455'], dirt: ['#8d8577', '#6a5c4a', '#4c4236'] };
// Kuglen rammer noget. Den trækkes tilbage til overfladen, og materialet bestemmer gnister, splinter og lyd
G.bulletHit = s => {
  const v = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v; let x = s.x, y = s.y;
  for (let i = 0; i < 10 && G.solidAt(x, y); i++) { x -= ux; y -= uy; }
  const q = G.level.solids.find(k => !k.oneway && s.x >= k.x && s.x < k.x + k.w && s.y >= k.y && s.y < k.y + k.h), kind = (q && STUFF[q.kind]) || (G.level.def.floor === 'grass' ? 'dirt' : 'metal'), side = q && x > q.x - 1 && x < q.x + q.w + 1 && y > q.y ? Math.PI * (ux > 0 ? 1 : 0) : -Math.PI / 2;
  const near = Math.abs(x - G.cam.x - G.VW / 2) < G.VW / 2 + 60;
  G.spray(x, y, side, 1, kind === 'metal' ? 9 : 7, CHIPS[kind], kind === 'metal' ? 3.2 : 2, kind === 'metal' ? 12 : 22, 0.12);
  if (kind === 'metal') { G.fx('spark', { x, y, r: 5, life: 6 }); if (Math.random() < 0.6) G.fx('ric', { x, y, a: side + rnd(-0.9, 0.9), life: 7 }); } else G.smoke(x, y, 5, { c: kind === 'dirt' ? '#7d7263' : '#a48d70', life: 26, vx: Math.cos(side) * 0.35 });
  if (q && kind !== 'leaf' && y > q.y + 1 && G.effects.filter(e => e.type === 'hole').length < 30) G.fx('hole', { x: x + ux * 1.5, y: y + uy, life: 420, kind });
  if (!near) return;
  G.audio.play(kind === 'metal' ? 'metal' : kind === 'wood' ? 'wood' : 'dirt', x);
  if (Math.random() < (kind === 'metal' ? 0.55 : kind === 'leaf' ? 0 : 0.25)) G.audio.play('ric', x);
};
const stepFx = e => { // hylstre og røg flytter sig selv
  if (e.type === 'smoke') { e.x += e.vx; e.vx *= 0.97; }
  if (e.type !== 'shell' || e.rest) return;
  e.x += e.vx; e.sy += 0.2; e.y += e.sy; e.rot += e.spin;
  if (e.y > e.floor - 0.6) { e.y = e.floor - 0.6; if (e.sy < 0.7) { e.rest = true; e.rot = 0; } else { e.sy *= -0.38; e.vx *= 0.6; } }
};

// Sporlys: lang, tynd hale, der bliver lysere mod spidsen
const drawTracer = (c, x, y, vx, vy, own, len = 3.4) => {
  const x0 = x - vx * len, y0 = y - vy * len, col = own ? '#ffcf6a' : '#ff6a4d', g = c.createLinearGradient(x0, y0, x, y);
  g.addColorStop(0, col + '00'); g.addColorStop(0.6, col + '90'); g.addColorStop(1, '#fff6dc');
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  c.strokeStyle = g; c.globalAlpha = 0.5; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
  c.globalAlpha = 1; c.lineWidth = 0.9; c.stroke(); c.restore();
  G.glow(c, x, y, 7, col, 0.55);
};
// Mundingsild: følger løbet, også mens våbnet bevæger sig. Hvert skud ser lidt forskelligt ud
const drawFlash = (c, e) => {
  const k = e.t / e.life, big = e.who ? { pistol: 0.8, g36: 1, shotgun: 1.5 }[BODY_OF[e.who.fig].gun] : 0.8; let { x, y } = e, a = e.a || 0, dir = e.dir || 1;
  if (e.who && e.who.gun && e.who.pose) { [x, y] = G.muzzle(e.who); a = e.who.gun[1]; dir = e.who.dir; }
  e.seed = e.seed || Math.random() * 9 + 1;
  const r = n => 0.7 + 0.6 * Math.abs(Math.sin(e.seed * n * 7.3)), s = big * (1 - k * 0.75);
  G.glow(c, x, y, 34 * big, '#ff9a3a', 0.5 * (1 - k)); G.glow(c, x, y, 13 * big, '#ffe9b0', 0.8 * (1 - k));
  c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(a); c.scale(s, s); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k * 0.6;
  const tongue = (q, L, w, col) => { c.save(); c.rotate(q); c.fillStyle = col; c.beginPath(); c.moveTo(-1, 0); c.quadraticCurveTo(L * 0.3, -w, L, 0); c.quadraticCurveTo(L * 0.3, w, -1, 0); c.fill(); c.restore(); };
  tongue(0, 15 * r(1), 3.4, '#ff7a28'); tongue(0, 10 * r(2), 2.3, '#ffd36b'); tongue(0, 6, 1.4, '#ffffff');
  for (const [q, n] of [[0.95, 3], [-0.95, 4], [0.45, 5], [-0.45, 6]]) tongue(q, 7 * r(n), 1.4, '#ff9d3c');
  c.restore();
};

function drawFx(c) {
  for (const e of G.effects) if (e.type === 'hole') { c.globalAlpha = Math.min(0.85, (e.life - e.t) / 60); oval(c, e.kind === 'metal' ? '#c9ccd4' : '#d8b98a', e.x, e.y, 1.3, 1.1); oval(c, '#0c0a0a', e.x, e.y, 0.8, 0.7); c.globalAlpha = 1; }
  for (const e of G.effects) {
    const k = e.t / e.life;
    if (e.type === 'boom') { // ildkugle, gløder og røg
      const r = e.r * (0.4 + 0.6 * Math.sqrt(k));
      G.glow(c, e.x, e.y, r * 2.1, '#ff7a3a', 0.8 * (1 - k));
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + e.x, q = r * 0.55 * (i % 3) / 2.2, x = e.x + Math.cos(a) * q, y = e.y + Math.sin(a) * q * 0.8 - k * 6, R = r * (0.62 - (i % 3) * 0.12); c.save(); c.globalAlpha = (1 - k) * 0.9; c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, k < 0.35 ? '#fff6d0' : '#ffb347'); g.addColorStop(0.45, '#ff7a2a'); g.addColorStop(1, '#7a1a0600'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); c.restore(); }
      if (e.t === 3 && !e.puffed) { e.puffed = true; for (let i = 0; i < 6; i++) G.smoke(e.x + rnd(-14, 14), e.y + rnd(-10, 6), rnd(12, 20), { c: '#57504c', a: 0.4, life: 70 }); }
    } else if (e.type === 'wave') {
      c.globalAlpha = 1 - k; c.strokeStyle = e.c; c.lineWidth = 2 * (1 - k * 0.6);
      c.beginPath(); c.ellipse(e.x, e.y, e.r * Math.sqrt(k), 5 * Math.sqrt(k), 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    } else if (e.type === 'flash') drawFlash(c, e);
    else if (e.type === 'smoke') {
      const R = e.r * (0.5 + k), g = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, R); g.addColorStop(0, e.c); g.addColorStop(1, e.c + '00');
      c.globalAlpha = e.a * (1 - k); c.fillStyle = g; c.fillRect(e.x - R, e.y - R, R * 2, R * 2); c.globalAlpha = 1;
    } else if (e.type === 'shell') {
      c.save(); c.globalAlpha = Math.min(1, (e.life - e.t) / 20); c.translate(e.x, e.y); c.rotate(e.rot); box(c, '#7a5a1e', -1.1, -0.45, 2.2, 1); box(c, '#ffd77a', -1.1, -0.45, 2.2, 0.45); c.restore();
    } else if (e.type === 'ric') { // kuglen springer videre
      const d = 10 + k * 46, x = e.x + Math.cos(e.a) * d, y = e.y + Math.sin(e.a) * d; c.globalAlpha = 1 - k; drawTracer(c, x, y, Math.cos(e.a) * 4, Math.sin(e.a) * 4, true, 3); c.globalAlpha = 1;
    } else if (e.type === 'ghost') { // efterbillede ved hurtige angreb
      c.globalAlpha = 0.3 * (1 - k); G.figure(c, e); c.globalAlpha = 1;
    } else if (e.type === 'spark') { // gnist, når slag mødes
      const R = e.r * (0.5 + 0.5 * k); c.globalAlpha = 1 - k;
      G.glow(c, e.x, e.y, R * 2.2, '#ffd36b', 0.7 * (1 - k));
      poly(c, '#fff', Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2 + e.x, q = i % 2 ? R * 0.28 : i % 4 ? R * 0.7 : R; return [e.x + Math.cos(a) * q, e.y + Math.sin(a) * q]; })); c.globalAlpha = 1;
    } else if (e.type === 'label') G.text(c, e.s, e.x, e.y, e.c, e.k || 1.1, 0.5);
    else if (e.type === 'fall') { // slås omkuld, lander på ryggen og toner ud
      c.globalAlpha = clamp((e.life - e.t) / 18, 0, 1); G.figure(c, e, { flash: e.t < 3, shadow: e.vy2 ? null : e.y }); c.globalAlpha = 1;
    }
  }
  for (const p of G.particles) line(c, p.c, p.s * 0.55, [[p.x, p.y], [p.x - p.vx * 1.6, p.y - p.vy * 1.6]]);
}

// ---------- Dybde ----------
// En ting får sider og en overside: billedet tegnes bagfra og frem mod os. Siderne vender efter kameraet,
// så man ser højre side af det, der står til venstre, og omvendt, og det skifter, når man løber forbi.
const thick = {};
const shadeOf = (sheet, n) => { // mørk udgave til siderne
  const key = sheet + n, i = G.load(sheet);
  if (!thick[key] && ready(i)) {
    const f = FRAMES[sheet].f[n], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = f[2] - 4; c.height = f[3] - 4;
    x.drawImage(i, f[0] + 2, f[1] + 2, f[2] - 4, f[3] - 4, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#07060c'; x.globalAlpha = 0.58; x.fillRect(0, 0, c.width, c.height); thick[key] = c;
  }
  return thick[key];
};
// deep: hvor dyb tingen er. lid: farven på oversiden (udelades for runde ting)
G.solid3 = (c, sheet, n, x, y, w, h, deep, lid) => {
  const d = shadeOf(sheet, n), mid = G.cam.x + G.VW / 2, side = clamp((mid - (x + w / 2)) / G.VW, -0.8, 0.8) * deep, up = deep * 0.42, N = Math.ceil(deep * 1.3);
  if (d) for (let i = N; i > 0; i--) { const k = i / N; c.drawImage(d, x + side * k + w * 0.02 * k, y - up * k, w * (1 - 0.04 * k), h); }
  G.prop(c, sheet, n, x, y, w, h);
  if (lid) { const [col, a, inset = 0, top = 0] = lid, X = x + inset, W = w - inset * 2, Y = y + top; const g = c.createLinearGradient(0, Y - up, 0, Y); g.addColorStop(0, col + '30'); g.addColorStop(1, col); c.globalAlpha = a; poly(c, g, [[X, Y], [X + W, Y], [X + W * 0.98 + side, Y - up], [X + W * 0.02 + side, Y - up]]); c.globalAlpha = 1; }
};
// Lys ovenfra og mørke mod jorden, så fladen ikke ser flad ud
G.roundOff = (c, s, light = 0.16) => {
  const g = c.createLinearGradient(0, s.y, 0, s.y + s.h); g.addColorStop(0, `rgba(255,236,200,${light})`); g.addColorStop(0.16, 'rgba(255,236,200,0)'); g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.42)'); c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h);
};
