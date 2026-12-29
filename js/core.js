// Fælles motor: input, kollision, partikler og skrift.
const G = {
  W: 384, H: 216, T: 16,
  S: 4, // tegnes i fire gange så høj opløsning som banens enheder
  Z: 1.25, VW: 384 / 1.25, VH: 216 / 1.25, // kameraets zoom og udsnit i banen
  time: 0, shake: 0, stop: 0,
  cam: { x: 0, y: 104 },
  particles: [], effects: [], shots: [], pickups: [], enemies: [],
};

// Mobil og tablet. on: fingrene er det, der sidst blev brugt. Telefoner tegnes i lidt lavere opløsning, så det glider
G.touch = { on: matchMedia('(pointer: coarse)').matches, slow: false };
if (G.touch.on && Math.min(screen.width, screen.height) < 600) G.S = 3;
{ const cv = document.getElementById('game'); cv.width = G.W * G.S; cv.height = G.H * G.S; }
G.point = e => (G.view.rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]); // skærmpunkt -> spillets flade, også når den er drejet

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Input ----------
G.keys = {
  KeyA: ['left'], ArrowLeft: ['left'], KeyD: ['right'], ArrowRight: ['right'],
  KeyW: ['up', 'jump'], ArrowUp: ['up', 'jump'], Space: ['jump'],
  KeyS: ['down'], ArrowDown: ['down'],
  ShiftLeft: ['sprint'], ShiftRight: ['sprint'], KeyC: ['sneak'],
  KeyF: ['attack'], KeyE: ['attack'], KeyL: ['special'],
  KeyU: ['hp'], KeyI: ['hk'], KeyJ: ['lp'], KeyK: ['lk'], KeyH: ['grab'], // højt slag, højt spark, lavt slag, lavt spark og kast
  KeyQ: ['super'], KeyR: ['reload'],
  Enter: ['start'], KeyP: ['pause'], Escape: ['pause'],
};
// Venstre museknap skyder, højre slår. Musen sigter.
G.mouse = { x: 300, y: 120, on: false, moved: false, click: false };
G.held = {};     // handling -> antal taster/knapper der holder den nede
G.pressed = {};  // handlinger trykket i dette frame
const heldBy = {};
G.press = (src, act) => {
  heldBy[act] = heldBy[act] || new Set();
  if (heldBy[act].has(src)) return;
  heldBy[act].add(src);
  G.held[act] = true;
  G.pressed[act] = true;
};
G.keep = (src, act) => { (heldBy[act] = heldBy[act] || new Set()).add(src); G.held[act] = true; };
G.release = (src, act) => {
  if (!heldBy[act]) return;
  heldBy[act].delete(src);
  G.held[act] = heldBy[act].size > 0;
};
addEventListener('keydown', e => {
  const acts = G.keys[e.code];
  if (!acts) return;
  e.preventDefault();
  if (e.repeat) return;
  G.pad.on = G.touch.on = false;
  G.audio.unlock();
  acts.forEach(a => G.press(e.code, a));
});
addEventListener('keyup', e => (G.keys[e.code] || []).forEach(a => G.release(e.code, a)));
G.releaseAll = () => {
  for (const a in heldBy) heldBy[a].clear();
  G.held = {};
};
addEventListener('blur', G.releaseAll);

{
  let px, py;
  const at = e => {
    const [x, y] = G.point(e), v = G.view;
    G.mouse.x = (x - v.x) / v.k;
    G.mouse.y = (y - v.y) / v.k;
  };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') { if (G.mouse.drag) { at(e); G.mouse.moved = true; } } else if (e.clientX !== px || e.clientY !== py) { px = e.clientX; py = e.clientY; at(e); G.pad.on = G.touch.on = false; G.mouse.on = G.mouse.moved = true; } });
  addEventListener('pointerdown', e => {
    G.pad.on = false;
    G.touch.on = e.pointerType !== 'mouse';
    if (G.touch.on) G.mouse.on = false;
    if (e.target.closest('#touch')) return;
    at(e);
    G.audio.unlock();
    G.mouse.click = e.button === 0;
    if (G.touch.on) { G.mouse.drag = true; return; }
    G.mouse.on = true;
    if (e.button === 0) G.press('mus0', 'special');
    if (e.button === 2) G.press('mus2', 'attack');
  });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { G.mouse.drag = false; });
  addEventListener('pointerup', () => { G.release('mus0', 'special'); G.release('mus2', 'attack'); });
  addEventListener('mousedown', e => { if (e.button) e.preventDefault(); });
  addEventListener('mouseup', e => G.release('mus' + e.button, e.button ? 'attack' : 'special'));
  addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- Controller (Xbox, PlayStation og andre) ----------
// Knapnumre i browserens standardopsætning. PlayStation-knapperne sidder samme sted: kryds = A, cirkel = B, firkant = X, trekant = Y
// LT sigter, RT skyder, X lader, B dukker eller ruller, L3 sprinter. Uden LT slår RT.
const PAD = { 0: 'jump', 1: 'duck', 2: 'reload', 3: 'super', 4: 'roll', 5: 'attack', 6: 'aim', 7: 'fire', 9: 'menu', 10: 'sprint', 11: 'attack', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
G.pad = { on: false, ax: 0, ay: 0, aiming: false, slow: false, dev: null }; // on: controlleren er det, der sidst blev brugt
let trigger = null, padWas = {}, padIndex = -1, rumbleEnd = 0, rumblePower = 0;

// PlayStation eller Xbox? Browseren fortæller controllerens navn og fabriksnummer (054c = Sony). Kan den ikke kende den, kan man vælge selv under Indstillinger
const isSony = id => !/xbox|xinput|045e/i.test(id) && /054c|dualsense|dualshock|playstation|ps[345]|wireless controller/i.test(id);
const padStyle = p => { const v = G.settings.knapper || 0; G.pad.ps = v ? v === 1 : !!p && isSony(p.id); };
// Firefox kender ikke altid PlayStation-controllere og giver knapperne i Sonys egen rækkefølge
const readPad = p => {
  const sony = p.mapping !== 'standard' && isSony(p.id);
  const b = n => { const q = p.buttons[sony && n < 3 ? [1, 2, 0][n] : n]; return q ? Math.max(q.value, q.pressed ? 1 : 0) : 0; };
  return { b, lx: p.axes[0] || 0, ly: p.axes[1] || 0, rx: p.axes[2] || 0, ry: p.axes[sony ? 5 : 3] || 0 };
};
const padActive = r => Object.keys(PAD).some(n => r.b(n) > 0.4) || Math.hypot(r.lx, r.ly) > 0.5 || Math.hypot(r.rx, r.ry) > 0.5;

G.pollPad = () => {
  const all = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected && p.buttons.length > 9) : [];
  const p = all.find(q => padActive(readPad(q))) || all.find(q => q.index === padIndex) || all[0];
  const on = {};
  if (p) {
    padIndex = p.index; padStyle(p);
    const r = readPad(p);
    if (padActive(r) && !G.pad.on) { G.pad.on = true; G.touch.on = false; G.mouse.on = false; G.mouse.x = G.mouse.y = -99; }
    for (const n in PAD) if (r.b(n) > 0.4) on[PAD[n]] = true;
    // RT er slag eller skud, alt efter om LT holdes nede
    if (on.fire) { if (on.aim) trigger = 'special'; else if (!padWas.fire) trigger = 'attack'; if (trigger === 'attack' || on.aim) on[trigger] = true; }
    const tall = Math.abs(r.ly) > Math.abs(r.lx) * 0.8; // op og ned kræver en tydelig bevægelse
    if (r.lx < -0.3) on.left = true;
    if (r.lx > 0.3) on.right = true;
    if (r.ly < -0.5 && tall) on.up = true;
    if (r.ly > 0.5 && tall) on.down = true;
    Object.assign(G.pad, { dev: p, ax: r.rx, ay: r.ry, aiming: Math.hypot(r.rx, r.ry) > 0.35, slow: Math.abs(r.lx) > 0.3 && Math.hypot(r.lx, r.ly) < 0.68 });
  } else Object.assign(G.pad, { on: false, dev: null, aiming: false, slow: false });
  for (const a of new Set([...Object.keys(on), ...Object.keys(padWas)])) {
    if (!on[a]) { if (padWas[a]) G.release('pad', a); continue; }
    if (!padWas[a]) { G.press('pad', a); G.audio.unlock(); }
    else G.keep('pad', a); // holdes stadig efter en cutscene
  }
  padWas = on;
};
G.rumble = (ms, power) => {
  if (G.touch.on) { if (G.settings.rumble && navigator.vibrate) navigator.vibrate(Math.min(90, ms * power * G.settings.rumble / 14)); return; }
  const act = G.pad.on && G.pad.dev && G.pad.dev.vibrationActuator, now = performance.now(), v = power * G.settings.rumble / 10;
  if (!act || !act.playEffect || !v || (now < rumbleEnd && v < rumblePower)) return;
  rumbleEnd = now + ms; rumblePower = v;
  Promise.resolve(act.playEffect('dual-rumble', { duration: ms, strongMagnitude: v, weakMagnitude: Math.min(1, v * 0.8) })).catch(() => {});
};

// ---------- Knapnavne: tastatur, Xbox eller mobil, alt efter hvad der bruges ----------
const KEYNAMES = {
  move: ['A og D', 'venstre stick', 'venstre tommel'], jump: ['mellemrum', 'A', 'HOP'], crouch: ['Tryk C', 'Tryk B', 'Tryk DUK'], sprint: ['Shift', 'L3', 'et langt træk'], hit: ['højre museknap', 'RT', 'SLÅ'],
  aimshoot: ['sigter du med musen og skyder med venstre', 'sigter du med LT og skyder med RT', 'holder du SKYD nede. Våbnet sigter selv'], roll: ['S, mens du bevæger dig,', 'B, mens du bevæger dig,', 'RUL, mens du løber,'], super: ['Q', 'Y', 'SPECIAL'],
  low: ['S og højre museknap, eller K', 'stick ned og RT', 'joystick ned og SLÅ'], over: ['W og højre museknap', 'stick op og RT', 'joystick op og SLÅ'],
};
const PS_NAMES = { A: 'kryds', B: 'cirkel', X: 'firkant', Y: 'trekant', LT: 'L2', RT: 'R2', LB: 'L1', RB: 'R1' };
const padText = s => (G.pad.ps ? s.replace(/\b(A|B|X|Y|LT|RT|LB|RB)\b/g, k => PS_NAMES[k]) : s);
G.keyText = s => s.replace(/\{(\w+)\}/g, (_, k) => { const t = KEYNAMES[k][G.touch.on ? 2 : G.pad.on ? 1 : 0]; return G.pad.on && !G.touch.on ? padText(t) : t; });
const FACE = { A: '#4f9e3c', B: '#cf2f3a', X: '#2a74c4', Y: '#d99a12' };
// PlayStation: de fire symboler med deres egne farver på en mørk knap
const SYMBOL = { A: '#8fb4f2', B: '#ff7078', X: '#f09ad2', Y: '#5fe0b4' };
const sticks = { LS: 'L', RS: 'R' }, padName = n => (G.pad.ps && !FACE[n] ? PS_NAMES[n] || sticks[n] || n : n);
G.btnW = n => FACE[n] ? 9.6 : G.textW(padName(n), 0.8) + 7;
G.btn = (c, n, x, y) => { // y som i G.text
  const w = G.btnW(n), h = 9.6, r = FACE[n] || (G.pad.ps && sticks[n]) ? 4.8 : 2.6, ps = G.pad.ps && FACE[n];
  c.beginPath(); c.roundRect(x, y - 2, w, h, r);
  c.fillStyle = ps ? '#1b1e2a' : FACE[n] || '#3a4056'; c.fill();
  c.lineWidth = 0.9; c.strokeStyle = '#fff'; c.stroke();
  if (ps) {
    const X = x + 4.8, Y = y + 2.8; c.beginPath(); c.lineCap = c.lineJoin = 'round';
    if (n === 'A') { c.moveTo(X - 2, Y - 2); c.lineTo(X + 2, Y + 2); c.moveTo(X + 2, Y - 2); c.lineTo(X - 2, Y + 2); } else if (n === 'B') c.arc(X, Y, 2.4, 0, 7); else if (n === 'X') c.rect(X - 2, Y - 2, 4, 4); else { c.moveTo(X, Y - 2.6); c.lineTo(X + 2.4, Y + 1.6); c.lineTo(X - 2.4, Y + 1.6); c.closePath(); }
    c.strokeStyle = SYMBOL[n]; c.lineWidth = 1.05; c.stroke(); return;
  }
  G.text(c, padName(n), x + w / 2, y + 0.5, '#fff', 0.8, 0.5, null);
};
// Række af [knap, tekst]
G.hints = (c, list, x, y, align = 0) => {
  const w = list.map(([b, s]) => G.btnW(b) + 3 + G.textW(s, 0.9) + 9);
  x -= (w.reduce((a, b) => a + b, 0) - 9) * align;
  list.forEach(([b, s], i) => { G.btn(c, b, x, y); G.text(c, s, x + G.btnW(b) + 3, y + 0.2, '#fff', 0.9); x += w[i]; });
};

// ---------- Kollision (x = midte, y = fødder) ----------
G.hits = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
G.box = e => ({ x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h });
G.solidAt = (x, y, oneway) => G.level.solids.some(s =>
  (oneway || !s.oneway) && x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h);

G.move = e => {
  if (e.ride) e.x += e.ride.dx || 0;
  e.x += e.vx;
  e.wall = 0;
  for (const s of G.level.solids) {
    if (s.oneway || !G.hits(G.box(e), s)) continue;
    const right = e.x < s.x + s.w / 2, x = right ? s.x - e.w / 2 : s.x + s.w + e.w / 2;
    if (Math.abs(x - e.x) > 30) continue; // står han inde under et loft, må han ikke skubbes ud for enden af det
    e.x = x;
    e.wall = right ? 1 : -1;
    e.vx = 0;
  }
  const prev = e.y;
  e.y += e.vy;
  e.ground = false;
  e.ride = null;
  for (const s of G.level.solids) {
    if (!G.hits(G.box(e), s)) continue;
    if (s.oneway) {
      if (e.vy < 0 || prev > s.y + 0.01 || e.drop > 0) continue;
    } else if (e.vy < 0 || (e.y > s.y + s.h && e.y - s.y > 60)) {
      e.y = s.y + s.h + e.h;
      e.vy = 0;
      continue;
    }
    e.y = s.y;
    e.vy = 0;
    e.ground = true;
    e.ride = s;
  }
};

// ---------- Effekter ----------
G.burst = (x, y, n, colors, speed = 2, life = 24, grav = 0.08) => {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(0.3, 1) * speed;
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grav,
      life: rnd(0.5, 1) * life, c: colors[Math.random() * colors.length | 0], s: Math.random() < 0.3 ? 2 : 1,
    });
  }
};
G.fx = (type, o) => G.effects.push({ type, t: 0, life: 14, ...o });
G.updateFx = () => {
  for (const p of G.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.life--;
  }
  G.particles = G.particles.filter(p => p.life > 0);
  G.effects.forEach(e => { e.t++; if (e.vy) e.y += e.vy; stepFx(e); });
  G.effects = G.effects.filter(e => e.t < e.life);
};

// ---------- Skrift ----------
const FONT = k => `800 ${7.4 * k}px "Trebuchet MS", "Segoe UI", sans-serif`;
const ruler = document.createElement('canvas').getContext('2d');
G.textW = (s, k = 1) => { ruler.font = FONT(k); return ruler.measureText(String(s).toUpperCase()).width; };
G.text = (c, s, x, y, col = '#fff', k = 1, align = 0, shadow = '#0b0a12') => {
  s = String(s).toUpperCase();
  c.font = FONT(k);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  x -= G.textW(s, k) * align;
  y += 5.6 * k;
  if (shadow) { c.lineJoin = 'round'; c.lineWidth = 1.1 + k * 0.5; c.strokeStyle = shadow; c.strokeText(s, x, y + 0.3 * k); }
  c.fillStyle = col;
  c.fillText(s, x, y);
};
// Deler en tekst i linjer på højst w enheder
G.wrap = (s, w, k = 1) => {
  const out = [''];
  for (const word of s.split(' ')) {
    const last = out[out.length - 1], next = last ? last + ' ' + word : word;
    if (last && G.textW(next, k) > w) out.push(word); else out[out.length - 1] = next;
  }
  return out;
};