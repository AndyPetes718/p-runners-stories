// Styring, bevægelse og kamera i sandkassen. Bevægelserne vælges af js/figur3d.js, ligesom i spillet.
const canvas = document.getElementById('c'), start = document.getElementById('start'), hjaelp = document.getElementById('hjaelp');
hjaelp.innerHTML = [['W A S D', 'Gå'], ['Shift', 'Løb'], ['Mellemrum', 'Hop. Igen i luften: salto'], ['C', 'Duk dig og snig'], ['Q', 'Rul'], ['Venstre / højre museknap', 'Slå / spark'], ['Mus og hjul', 'Kig rundt og zoom'], ['R', 'Tilbage til start'], ['H', 'Skjul denne liste'], ['Controller', 'Virker også']].map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('');

const ENHED = HOEJ / F3.H; // spillets fart (enheder pr. billede) lavet om til meter
const FART = { snig: 0.62, gaa: 0.8, loeb: 2.15, spurt: 2.9 }, TYNGDE = 0.0062, HOP = 0.13, TRIN = 0.36;
const nyMand = () => ({ fig: 'anders', dir: 1, vx: 0, vy: 0, beat: 0, ground: true, x: 0, y: 0, z: 0, ret: -Math.PI / 2, fart: 0, dy: 0, duk: false, roll: 0, slag: null, st: 0, koe: null, kaede: 0, hop: 0, salto: 0, landK: 0, siden: 0 });
let e = nyMand(), foer = null;
const kam = { ret: -Math.PI / 2, op: 0.24, zoom: 4.2, d: 4.2, y: 1.3 };

// ---------- Tastatur, mus og controller ----------
const nede = {}, tryk = {};
const TAST = { KeyW: 'frem', ArrowUp: 'frem', KeyS: 'bag', ArrowDown: 'bag', KeyA: 'v', KeyD: 'h', ArrowLeft: 'kv', ArrowRight: 'kh', ShiftLeft: 'loeb', ShiftRight: 'loeb', Space: 'hop', KeyC: 'duk', KeyQ: 'rul', KeyR: 'forfra', KeyH: 'liste' };
addEventListener('keydown', k => { const a = TAST[k.code]; if (!a || k.ctrlKey || k.metaKey) return; k.preventDefault(); if (!k.repeat) tryk[a] = true; nede[a] = true; });
addEventListener('keyup', k => { const a = TAST[k.code]; if (a) nede[a] = false; });
addEventListener('blur', () => { for (const k in nede) nede[k] = false; });
const laast = () => document.pointerLockElement === canvas;
canvas.addEventListener('pointerdown', p => {
  start.hidden = true;
  if (laast() || p.pointerType !== 'mouse') { if (laast()) tryk[p.button === 2 ? 'spark' : 'slag'] = true; return; }
  try { const l = canvas.requestPointerLock(); if (l && l.catch) l.catch(() => {}); } catch { /* så kan man trække i stedet */ }
});
addEventListener('pointermove', p => { if (laast() || (p.buttons && p.pointerType === 'mouse')) drejKam(p.movementX * 0.0026, p.movementY * 0.0022); });
addEventListener('contextmenu', k => k.preventDefault());
addEventListener('wheel', k => { kam.zoom = clamp(kam.zoom * (1 + k.deltaY * 0.001), 1.8, 9); }, { passive: true });
const drejKam = (a, b) => { kam.ret += a; kam.op = clamp(kam.op + b, -0.5, 1.3); };
document.addEventListener('pointerlockchange', () => { if (!laast()) start.hidden = false; }); // Esc: musen er fri, så man kan trykke på Til forsiden
let pad0 = [];
const laesPad = () => {
  const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!p) return { x: finger.x, y: finger.y, pad: document.body.classList.contains('finger') };
  const d = v => Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84, b = p.buttons.map(q => q.pressed);
  ['hop', 'duk', 'slag', 'spark', , 'spark', , 'slag', , 'forside', 'spurt'].forEach((n, i) => { if (b[i] && !pad0[i]) tryk[n] = true; });
  if (b.some(Boolean) || Math.hypot(d(p.axes[0]), d(p.axes[1])) > 0) start.hidden = true;
  pad0 = b; drejKam(d(p.axes[2] || 0) * 0.05, d(p.axes[3] || 0) * 0.035);
  return { x: d(p.axes[0]) + finger.x, y: finger.y - d(p.axes[1]), pad: true };
};

// ---------- Et skridt, 60 gange i sekundet ----------
const flyt = (dx, dz) => { // langs væggene, og op ad lave trin
  const h = e.duk || e.roll ? 1.35 : HOEJ;
  for (const [x, z] of [[dx, 0], [0, dz]]) {
    if (!x && !z) continue;
    const nx = e.x + x, nz = e.z + z, k = ramt(nx, e.y, nz, h);
    if (!k) { e.x = nx; e.z = nz; } else if (e.ground && k.y1 - e.y <= TRIN && !ramt(nx, k.y1, nz, h)) { e.dy += e.y - k.y1; e.y = k.y1; e.x = nx; e.z = nz; }
  }
};
const vinkel = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function skridt() {
  foer = { x: e.x, y: e.y + e.dy, z: e.z, ret: e.ret, kret: kam.ret, kop: kam.op, d: kam.d, ky: kam.y, p3: e.p3 };
  const P = laesPad(), jx = (nede.h ? 1 : 0) - (nede.v ? 1 : 0) + P.x, jy = (nede.frem ? 1 : 0) - (nede.bag ? 1 : 0) + P.y, j = Math.min(1, Math.hypot(jx, jy));
  drejKam(((nede.kh ? 1 : 0) - (nede.kv ? 1 : 0)) * 0.04, 0);
  if (tryk.forfra) { e = nyMand(); Object.assign(kam, { ret: -Math.PI / 2, op: 0.24 }); foer = null; for (const k in tryk) delete tryk[k]; }
  if (tryk.forside) location.href = '../index.html#menu';
  if (tryk.liste) hjaelp.hidden = !hjaelp.hidden;
  if (tryk.spurt) e.spurt = !e.spurt; if (j < 0.5) e.spurt = false;
  if (Object.keys(tryk).length) start.hidden = true;
  const vil = j > 0.05 ? kam.ret + Math.atan2(jx, jy) : null;
  let rul = tryk.rul || (tryk.duk && P.pad && e.fart > 1.4);
  if (tryk.duk && !rul && e.ground) { if (!e.duk) e.duk = true; else if (!ramt(e.x, e.y, e.z, HOEJ)) e.duk = false; }
  // Slag og spark. Tryk igen undervejs for det næste
  const nyt = tryk.spark ? 'spark' : tryk.slag ? 'slag' : null;
  if (nyt && e.ground && !e.roll && !e.duk) e.koe = nyt;
  if (e.slag && ++e.st >= SLAG[e.slag].dur) { e.slag = null; e.kaede = e.koe ? e.kaede + 1 : 0; }
  if (e.koe && !e.slag) { e.slag = (e.koe === 'slag' ? ['jab', 'cross', 'krog'] : ['spark', 'side'])[e.kaede % (e.koe === 'slag' ? 3 : 2)]; e.st = 0; e.koe = null; if (vil !== null) e.ret = vil; }
  // Rul
  if (rul && e.ground && !e.roll && !e.slag) { e.roll = 34; if (vil !== null) e.ret = vil; }
  if (e.roll && --e.roll === 0 && ramt(e.x, e.y, e.z, HOEJ)) e.duk = true;
  // Fart og retning: han drejer kroppen i en bue i stedet for at glide sidelæns
  const maal = e.slag ? (e.st < SLAG[e.slag].hit[0] ? 0.7 : 0) : e.roll ? 1.9 : vil === null ? 0 : e.duk ? FART.snig : P.pad ? (e.spurt ? FART.spurt : lerp(0.5, FART.loeb, j)) : nede.loeb ? FART.loeb : e.ground ? FART.gaa : 1.5; // i luften kommer man lidt længere frem
  let bremse = 1;
  if (vil !== null && !e.slag && !e.roll) { const v = vinkel(e.ret, vil); e.ret += clamp(v * 0.25, -0.19, 0.19) * (e.ground ? 1 : 0.45); bremse = clamp(Math.cos(v) + 0.25, 0.15, 1); }
  e.fart = lerp(e.fart, maal * bremse, e.ground ? 0.14 : 0.08); if (e.fart < 0.03) e.fart = 0;
  // Hop og salto
  e.siden = e.ground ? 0 : e.siden + 1;
  if (tryk.hop && !e.roll && !e.slag) {
    if ((e.ground || e.siden < 7) && !e.hop) { if (e.duk && !ramt(e.x, e.y, e.z, HOEJ)) e.duk = false; if (!e.duk) { e.vh = HOP; e.ground = false; e.hop = 1; } }
    else if (e.hop < 2) { e.vh = HOP * 0.92; e.hop = 2; e.salto = 1; e.ground = false; }
  }
  const foerX = e.x, foerZ = e.z, m = e.fart * ENHED; flyt(Math.cos(e.ret) * m, Math.sin(e.ret) * m);
  if (m > 0.01 && Math.hypot(e.x - foerX, e.z - foerZ) < m * 0.2) e.fart *= 0.8; // løber mod en mur
  if (e.ground) {
    const g = gulv(e.x, e.y, e.z); if (e.y - g > TRIN) { e.ground = false; e.vh = 0; } else if (g < e.y) { e.dy += e.y - g; e.y = g; }
  } else {
    e.vh -= TYNGDE; let y = e.y + e.vh; const h = HOEJ;
    if (e.vh > 0) { const k = ramt(e.x, y, e.z, h); if (k) { y = Math.max(e.y, k.y0 - h); e.vh = 0; } }
    else { const g = gulv(e.x, e.y, e.z); if (y <= g) { y = g; e.ground = true; e.landK = clamp(-e.vh / 0.15, 0.3, 1); e.hop = e.salto = 0; e.vh = 0; } }
    e.y = y;
  }
  e.dy *= 0.78; e.landK *= 0.88; e.beat += 0.03; if (e.salto && ++e.salto > 32) e.salto = 0;
  // Hvilken bevægelse?
  e.vx = Math.hypot(e.x - foerX, e.z - foerZ) / ENHED; e.vy = e.ground ? 0 : -(e.vh || 0) / HOP * 4.7;
  let n = 'idle', o = {};
  if (e.slag) { n = 'hit'; o = { m: SLAG[e.slag], t: e.st }; } else if (e.roll) { n = 'roll'; o = { t: 34 - e.roll, n: 34, blend: 5 }; }
  else if (!e.ground) { if (e.salto) { n = 'flip'; o = { r: (e.salto - 1) / 31 * Math.PI * 2, blend: 5 }; } else n = 'leap'; }
  else if (e.duk) n = e.vx > 0.12 ? 'sneak' : 'crouch'; else if (e.vx > 0.12) { n = 'walk'; o = { v: e.vx }; }
  F3.pose(e, n, o);
  // Kameraet følger blødt efter og går tættere på, hvis noget er i vejen
  kam.y = lerp(kam.y, e.y + (e.duk || e.roll ? 0.95 : 1.35), 0.14);
  const r = kamRetning(kam.ret, kam.op); let d = 0.3; while (d < kam.zoom && !iKasse(e.x - r[0] * d, kam.y - r[1] * d, e.z - r[2] * d, 0.14)) d += 0.06;
  d = Math.min(d, kam.zoom); kam.d = d < kam.d ? lerp(kam.d, d, 0.5) : lerp(kam.d, d, 0.07);
  for (const k in tryk) delete tryk[k];
}
const kamRetning = (a, b) => [Math.cos(a) * Math.cos(b), -Math.sin(b), Math.sin(a) * Math.cos(b)];

// ---------- Tegning ----------
let verden;
function tegn(k = 1) {
  if (!e.p3) return;
  const f = foer || { x: e.x, y: e.y + e.dy, z: e.z, ret: e.ret, kret: kam.ret, kop: kam.op, d: kam.d, ky: kam.y }, A = f.p3 || e.p3, B = e.p3;
  const S = { R: A.R.map((q, i) => Q.slerp(q, B.R[i], k)), p: A.p.map((v, i) => lerp(v, B.p[i], k)) }, x = lerp(f.x, e.x, k), z = lerp(f.z, e.z, k);
  verden.stil(S, [x, lerp(f.y, e.y + e.dy, k), z], f.ret + vinkel(f.ret, e.ret) * k);
  const r = kamRetning(lerp(f.kret, kam.ret, k), lerp(f.kop, kam.op, k)), d = lerp(f.d, kam.d, k), m = [x, lerp(f.ky, kam.y, k), z];
  verden.tegn(m.map((v, i) => v - r[i] * d), m, innerHeight > innerWidth ? 1.2 : 0.95);
}
let sidst = performance.now(), rest = 0;
function billede(nu) {
  rest = Math.min(rest + nu - sidst, 100); sidst = nu;
  while (rest >= 1000 / 60) { skridt(); rest -= 1000 / 60; }
  tegn(rest / (1000 / 60)); requestAnimationFrame(billede);
}
try {
  if (!F3.on('anders')) throw Error('Ingen 3D');
  verden = new Verden(canvas, ANDERS3D); start.innerHTML = 'Klik for at styre Anders<small>Tryk Esc for at få musen igen</small>'; requestAnimationFrame(billede);
} catch (fejl) { console.error(fejl); start.textContent = 'Din browser kan ikke vise 3D. Prøv den nyeste Chrome eller Edge.'; }
