// Opstarten: indlæsning -> klik for at starte -> intro med logoet -> forsiden.
// Klikket skal til, fordi browseren først tillader lyd, når man har trykket på noget.
let anyKey = false, shown = 0, fromIntro = false;
addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(F\d+|Escape|Tab|Shift|CapsLock)$/.test(e.key)) { anyKey = true; if (scene === 'boot') G.audio.unlock(); } });
const pressedAny = () => { const k = anyKey || G.mouse.click || Object.keys(G.pressed).length > 0; anyKey = false; return k; };
SCENES.aabning.forEach(q => G.load(q.img));

// Hvor meget der er hentet (0-1): menuens billeder, åbningsscenen og Main Theme
const loadedPart = () => {
  const need = [...new Set([...FIRST, ...SCENES.aabning.slice(0, G.touch.on ? 12 : 99).map(q => q.img)])]; // på mobil hentes resten, mens man spiller
  const music = G.touch.on || G.audio.fetched('main') || document.readyState === 'complete';
  return (need.filter(n => G.img[n].complete).length + (music ? 4 : 0)) / (need.length + 4);
};

// Tegner et af logoerne. o: p, tekst (antal bogstaver, 0-7), mand, kant (0-1)
function drawLogo(c, kind, x, y, size, o = {}) {
  const L = LOGO[kind], { p = 1, tekst = 7, mand = 1, kant = 1, col = '#fff' } = o;
  c.save();
  c.translate(x, y); c.scale(size / 256, size / 256);
  c.fillStyle = c.strokeStyle = col;
  c.lineWidth = 3; c.lineCap = 'butt';
  if (kant > 0) {
    c.beginPath();
    if (kind === 'rund') c.arc(128, 128, 125.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * kant);
    else { c.setLineDash([1012 * kant, 1012]); c.rect(1.5, 1.5, 253, 253); }
    c.stroke(); c.setLineDash([]);
  }
  if (p) c.fill(L.p);
  for (let i = 0; i < 7; i++) { // bogstaverne lander ét ad gangen
    const k = clamp(tekst - i, 0, 1);
    if (k <= 0) continue;
    c.save(); c.globalAlpha *= k; c.translate(0, -26 * (1 - k) ** 2); c.fill(L.tekst[i]); c.restore();
  }
  if (mand) c.fill(L.mand);
  c.restore();
}
// Rødt bånd med STORIES. k: hvor langt det er foldet ud (0-1)
function drawStories(c, x, y, w, k = 1) {
  const h = w * 0.13;
  c.save();
  c.beginPath(); c.rect(x - 6, y - 4, (w + 12) * k, h + 8); c.clip();
  poly(c, '#d8343f', [[x + 3, y], [x + w + 3, y], [x + w - 3, y + h], [x - 3, y + h]]);
  c.font = `800 ${h * 0.68}px "Trebuchet MS", "Segoe UI", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#fff';
  [...'STORIES'].forEach((ch, i) => c.fillText(ch, x + w * (0.11 + i * 0.13), y + h * 0.54));
  c.restore();
}

// ---------- Indlæsning ----------
function updateBoot() {
  const part = loadedPart(), done = shown >= 1;
  shown = Math.min(part, shown + 0.018);
  if (pressedAny() && done) { G.audio.play('start'); go(location.hash === '#menu' ? 'title' : 'intro'); } // tilbage fra 3D-sandbox: lige til forsiden
}
function drawBoot(c) {
  box(c, INK, 0, 0, G.W, G.H);
  const s = 124, x = (G.W - s) / 2, y = 26, done = shown >= 1;
  c.globalAlpha = 0.16; drawLogo(c, 'rund', x, y, s); c.globalAlpha = 1; // logoet fyldes nedefra, og ringen lukker sig
  c.save(); c.beginPath(); c.rect(0, y + s * (0.86 - 0.72 * shown), G.W, G.H); c.clip(); drawLogo(c, 'rund', x, y, s, { kant: 0 }); c.restore();
  drawLogo(c, 'rund', x, y, s, { p: 0, tekst: 0, mand: 0, kant: shown });
  if (!done) return G.text(c, 'Indlæser ' + Math.round(shown * 100) + '%', G.W / 2, 172, '#a9afc4', 1.1, 0.5);
  c.globalAlpha = 0.65 + 0.35 * Math.sin(sceneT * 0.08);
  if (G.pad.on) G.hints(c, [['A', 'Start']], G.W / 2, 172, 0.5);
  else G.text(c, G.touch.on ? 'Tryk på skærmen for at starte' : 'Klik eller tryk på en tast for at starte', G.W / 2, 172, '#fff', 1.2, 0.5);
  c.globalAlpha = 1;
}

// ---------- Intro ----------
const INTRO = { p: 105, run: 118, top: 138, jump: 152, land: 178, tekst: 184, kant: 206, stories: 228, end: 320 };
const LS = 146, LX = (384 - 146) / 2, LY = 14; // logoets størrelse og plads
function updateIntro() {
  const t = sceneT, I = INTRO, hit = { [I.p]: 'heavy', [I.run]: 'jump', [I.top]: 'vault', [I.jump]: 'flip', [I.land]: 'hit', [I.stories]: 'heavy' }[t];
  G.audio.music('title');
  if (hit) G.audio.play(hit);
  if (t === I.p || t === I.stories) G.rumble(160, 0.6);
  if (t >= I.tekst && t < I.tekst + 28 && (t - I.tekst) % 4 === 0) G.audio.play('empty');
  const skip = pressedAny() && t > 12;
  if (skip || t >= I.end) { fromIntro = true; go('title'); }
}
// Hvor den løbende mand er: [x, y (fødder), stilling]
function introMan(t) {
  const I = INTRO, at = (x, y) => [LX + x * LS / 256, LY + y * LS / 256], u = (a, b) => clamp((t - a) / (b - a), 0, 1);
  if (t < I.top) { const k = u(I.run, I.top), [x, y] = at(38, 12); return [lerp(-20, x, k), y + 60 * (1 - k) - 150 * k * (1 - k), MOTION.leap({ vy: lerp(-4, 2, k) }), ['leap', { vy: lerp(-4, 2, k) }]]; } // springer ind fra venstre
  if (t < I.jump) { const [x, y] = at(lerp(38, 112, u(I.top, I.jump)), 12); return [x, y, MOTION.walk({ gait: t / 22 }, { v: 3 }), ['walk', { fase3: t / 26 }, { v: 3 }]]; } // løber hen over P'et
  const k = u(I.jump, I.land), [x0, y0] = at(112, 12), [x1, y1] = at(197, 160);
  const flip = k < 0.87, r = Math.PI * 2 * smooth(clamp(k * 1.15, 0, 1));
  return [lerp(x0, x1, k), lerp(y0, y1, k * k) - 34 * Math.sin(k * Math.PI) * (1 - k * 0.5), flip ? MOTION.flip({ vy: 1 }, { r }) : MOTION.leap({ vy: 3 }), flip ? ['flip', { vy: 1 }, { r }] : ['leap', { vy: -1 }]]; // salto ned på plads
}
function drawIntroMan(c, t, a) {
  const [x, y, pose, tre] = introMan(t), p3 = F3.billede('anders', ...tre);
  c.globalAlpha = a; G.figure(c, { fig: 'anders', pose, p3, x, y, dir: 1 }, { tint: '#fff', size: 0.62 }); c.globalAlpha = 1;
}
function drawIntro(c) {
  const t = sceneT, I = INTRO;
  box(c, INK, 0, 0, G.W, G.H);
  if (t < 98) { // Haase Arts præsenterer
    const k = smooth(clamp(Math.min(t / 22, (96 - t) / 18), 0, 1));
    c.save(); c.globalAlpha = k; c.translate(G.W / 2, 96); c.scale(1 + t * 0.0006, 1 + t * 0.0006);
    G.text(c, 'Haase Arts', 0, -10, '#fff', 3.2, 0.5); G.text(c, 'præsenterer', 0, 16, '#ffd36b', 1.2, 0.5);
    c.restore();
    return;
  }
  if (t < I.p - 5) return;
  const jolt = Math.max(0, 1 - (t - I.p) / 12) * (t >= I.p ? 1 : 0) + Math.max(0, 1 - (t - I.stories) / 10) * (t >= I.stories ? 0.6 : 0);
  const slam = 1 + 1.4 * clamp((I.p - t) / 5, 0, 1) ** 2, cx = LX + LS / 2, cy = LY + LS / 2;
  c.save();
  const cam = 38 * (1 - smooth(clamp((t - I.jump) / (I.tekst - I.jump), 0, 1))); // kameraet følger løberen ned
  c.translate(rnd(-3, 3) * jolt, rnd(-3, 3) * jolt + cam);
  if (t >= I.p) G.glow(c, cx, cy, 170, '#d8343f', 0.28 * clamp((t - I.p) / 30, 0, 1));
  c.save(); c.translate(cx, cy); c.scale(slam, slam); c.translate(-cx, -cy); c.globalAlpha = clamp((t - I.p + 5) / 5, 0, 1);
  drawLogo(c, 'firkant', LX, LY, LS, { tekst: (t - I.tekst) / 4, mand: t >= I.land, kant: smooth(clamp((t - I.kant) / 22, 0, 1)) });
  c.restore();
  if (t >= I.run && t < I.land) { for (const [d, a] of [[4, 0.14], [2, 0.3]]) if (t - d >= I.run) drawIntroMan(c, t - d, a); drawIntroMan(c, t, 1); }
  if (t >= I.land && t < I.land + 16) { // et kort glimt, når han fryser fast i logoet
    const k = (t - I.land) / 16; G.glow(c, LX + 198 * LS / 256, LY + 136 * LS / 256, 40 + 30 * k, '#ffffff', 0.9 * (1 - k));
  }
  if (t >= I.stories) drawStories(c, LX, LY + LS + 10, LS, smooth(clamp((t - I.stories) / 9, 0, 1)));
  c.restore();
  if (t > I.end - 14) { c.globalAlpha = (t - I.end + 14) / 14; box(c, INK, 0, 0, G.W, G.H); c.globalAlpha = 1; }
}

// ---------- Gemt spil: seneste checkpoint, så man kan fortsætte en anden dag ----------
let saving = true; // slås fra af testbotten
const saveGame = () => { if (saving) try { localStorage.setItem('prunners-spil', JSON.stringify({ who: PLAYABLE[pick].id, ...checkpoint, seen: [...seen] })); } catch { /* privat vindue */ } };
const clearSave = () => { if (saving) try { localStorage.removeItem('prunners-spil'); } catch { /* privat vindue */ } };
const readSave = () => {
  try { const s = JSON.parse(localStorage.getItem('prunners-spil')); return s && LEVELS[s.lv] && Number.isFinite(s.x + s.y) && PLAYABLE.some(p => p.id === s.who) ? s : null; } catch { return null; }
};
function continueGame() {
  const s = readSave();
  if (!s) return go('select');
  pick = PLAYABLE.findIndex(p => p.id === s.who); seen = new Set(s.seen || []);
  checkpoint = { lv: s.lv, x: s.x, y: s.y };
  startLevel(checkpoint);
}

// ---------- Fuld skærm ----------
const canFull = () => !!document.fullscreenEnabled;
const toggleFull = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p) p.catch(() => {}); };
