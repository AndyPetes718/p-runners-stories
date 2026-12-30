// Billeder, portrætter og baggrunde. Alt tegnes i banens enheder og skaleres op med G.S.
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
const INK = '#0b0a12';

// ---------- Billeder fra assets ----------
G.img = {};
const PHOTO = /^(scener\/|cover$)/; // tegneseriebillederne er jpg, spillets egen grafik er webp
G.load = n => { if (!G.img[n]) { G.img[n] = new Image(); if (n.startsWith('krop-')) G.img[n].onload = () => typeof partsOf === 'undefined' || partsOf(n.slice(5)); G.img[n].src = `assets/${n}.${PHOTO.test(n) ? 'jpg' : 'webp'}`; } return G.img[n]; };
const FIRST = ['cover', 'portraetter', 'bg-plaene', 'bg-gaard', 'jord-graes', 'ting', 'natur', 'krop-anders', 'krop-vagt', 'krop-slagsbror', 'vaaben']; // hentes, før spillet starter
FIRST.forEach(G.load);
const ready = i => i && i.complete && i.naturalWidth > 0;
// Fylder feltet ud og beskærer resten. fx/fy = hvor i billedet fokus ligger (0-1)
G.cover = (c, name, x, y, w, h, fx = 0.5, fy = 0.5, zoom = 1) => {
  const i = G.load(name);
  if (!ready(i)) { box(c, '#1c1d2a', x, y, w, h); return; }
  const k = Math.max(w / i.naturalWidth, h / i.naturalHeight) * zoom, sw = w / k, sh = h / k;
  c.drawImage(i, (i.naturalWidth - sw) * fx, (i.naturalHeight - sh) * fy, sw, sh, x, y, w, h);
};
// En ting fra arkene ting.webp og natur.webp, strakt ud i en firkant
G.prop = (c, sheet, n, x, y, w, h) => { const i = G.load(sheet), f = FRAMES[sheet].f[n]; if (ready(i)) c.drawImage(i, f[0] + 2, f[1] + 2, f[2] - 4, f[3] - 4, x, y, w, h); };

// Portrætter: 4 x 2 på ét ark. Ansigtets midte står som andel af hvert felt
const FACES = ['anders', 'pablo', 'direktor', 'bob', 'esmeralda', 'martin', 'hoej', 'tjener'];
const FACE_AT = { anders: [0.52, 0.34], pablo: [0.55, 0.36], direktor: [0.5, 0.31], bob: [0.52, 0.42], esmeralda: [0.52, 0.36], martin: [0.5, 0.34], hoej: [0.53, 0.35], tjener: [0.5, 0.36] };
// w x h er feltet på skærmen, zoom 1 = så meget af portrættet som muligt
G.face = (c, id, x, y, w, h, zoom = 1) => {
  const i = G.load('portraetter'), n = FACES.indexOf(id);
  if (!ready(i) || n < 0) { box(c, '#1b1d28', x, y, w, h); return; }
  const W = i.naturalWidth / 4 - 8, H = i.naturalHeight / 2 - 8, X = (n % 4) * (W + 8) + 4, Y = (n / 4 | 0) * (H + 8) + 4, k = Math.max(w / W, h / H) * zoom, sw = w / k, sh = h / k, [fx, fy] = FACE_AT[id];
  c.drawImage(i, X + clamp(fx * W - sw / 2, 0, W - sw), Y + clamp(fy * H - sh * 0.45, 0, H - sh), sw, sh, x, y, w, h);
};
G.portrait = (c, id, x, y, s) => { box(c, '#c9a24a', x - 1, y - 1, s + 2, s + 2); G.face(c, id, x, y, s, s, 1.5); };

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
// Mørke kanter, så blikket holdes på midten
G.vignette = (c, a = 0.6) => {
  const g = c.createRadialGradient(G.W / 2, G.H * 0.52, 90, G.W / 2, G.H * 0.52, 235);
  g.addColorStop(0, '#00000000'); g.addColorStop(1, '#000');
  c.save(); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, G.W, G.H); c.restore();
};

// Baggrunde fra banens bg-liste: [fra felt, billede]. Ude glider de over i hinanden, inde skifter de ved en væg.
G.drawBackground = (c, camX, camY) => {
  const def = G.level.def, y = -60 + (121 - camY) * 0.35, h = 284, mid = (camX + G.VW / 2) / 16;
  box(c, '#141824', 0, 0, G.W, G.H);
  def.bg.forEach(([from, name], i) => {
    const to = i + 1 < def.bg.length ? def.bg[i + 1][0] : def.width, img = G.load(name);
    const l = i && !def.fade ? (from * 16 - camX) * G.Z : 0, r = def.fade || to === def.width ? G.W : (to * 16 - camX) * G.Z;
    const a = def.fade && i ? clamp((mid - from) / 12 + 0.5, 0, 1) : 1;
    if (r <= 0 || l >= G.W || !a || !ready(img)) return;
    const w = h * img.naturalWidth / img.naturalHeight, span = (to - from) * 16, k = Math.min(0.17, (w - G.W) / span);
    c.save(); c.beginPath(); c.rect(Math.max(0, l), 0, Math.min(G.W, r) - Math.max(0, l), G.H); c.clip();
    c.globalAlpha = a;
    c.drawImage(img, -clamp((camX - from * 16 + G.VW / 2) * k, 0, w - G.W), y, w, h);
    c.restore();
  });
  const g = c.createLinearGradient(0, 70, 0, 175); // dis, så mørkt tøj kan ses mod baggrunden
  const tone = def.floor === 'grass' ? '#8a86b8' : '#8c8470';
  g.addColorStop(0, tone + '00'); g.addColorStop(1, tone + '4a');
  c.fillStyle = g; c.fillRect(0, 0, G.W, G.H);
};
