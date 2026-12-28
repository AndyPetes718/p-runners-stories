// Skærme, menuer, kamera, HUD og hovedløkke.
const screen_ = document.getElementById('game').getContext('2d');
let scene = 'boot', back = 'title', pick = 0, sel = 0, sceneT = 0, boss = null, checkpoint = null, levelT = 0, lv = 0, fightT = 0, radio = null, queue = [], seen = new Set();

const go = s => { scene = s; sceneT = 0; sel = 0; };
const levelMusic = () => G.audio.music(G.level.def.music);
const say = lines => queue.push(...lines.map(([who, s]) => ({ who, s, t: 0, len: 110 + s.length * 2.6 })));

function newGame() { seen = new Set(); checkpoint = null; lv = 0; startLevel(); }
// from: checkpoint { lv, x, y }
function startLevel(from) {
  if (from) lv = from.lv || 0;
  const def = LEVELS[lv];
  G.level = G.loadLevel(def);
  G.particles = []; G.effects = []; G.shots = []; G.enemies = []; G.pickups = [];
  G.stop = G.shake = G.slow = G.punch = 0;
  G.arena = boss = radio = null; G.fists = false;
  queue = [];
  levelT = from ? 999 : 0;
  const [sx, sy] = from ? [from.x, from.y] : [def.start[0] * 16, def.start[1] * 16];
  G.player = G.makePlayer(PLAYABLE[pick], sx, sy);
  for (const [t, x, y, opt] of def.enemies) if (x * 16 > sx) G.spawnEnemy(t, x * 16, y * 16, opt);
  for (const [x, y] of def.health) if (x * 16 > sx) G.pickups.push({ x: x * 16, y: y * 16 - 6, t: 0 });
  G.level.checkpoints.forEach(k => { k.on = !!from && k.x <= sx; });
  G.level.radio = G.level.radio.filter(m => m.x > sx - 1);
  G.level.arenas.forEach(a => { a.done = sx > a.x1; });
  G.cam.x = clamp(sx - 110, 0, G.level.w - G.VW);
  G.cam.y = 121;
  levelMusic();
  go('play');
}
const nextLevel = () => { lv++; checkpoint = { lv, x: LEVELS[lv].start[0] * 16, y: 256 }; saveGame(); startLevel(); };

// Historien følger Anders. De andre figurer spiller uden cutscenes og replikker.
function story(name, done) {
  if (pick !== 0 || seen.has(name)) return done();
  seen.add(name);
  G.releaseAll();
  G.playScene(name, done);
}

G.bossDown = b => {
  b.beaten = true;
  G.shots = [];
  G.stop = 8; G.shake = 10;
  G.audio.music(null);
};

const spawnWave = a => { for (const [t, x, y] of a.waves[a.wave]) { const e = G.spawnEnemy(t, x * 16, y * 16); e.wake(); G.burst(e.x, e.y - 16, 8, ['#fff', '#8d96b8'], 2); } };
function beginArena(a) {
  if (a.waves) { a.wave = 0; a.on = true; spawnWave(a); G.audio.music('pablo'); return; }
  const p = G.player;
  boss = G.spawnEnemy(a.boss === p.who.id ? 'bob' : a.boss, a.at ? a.at * 16 : a.x0 + 290, 256);
  boss.tale = pick === 0 && !seen.has(a.outro); fightT = 0;
  a.on = true;
  if (pick === 0 && !seen.has(a.boss)) { seen.add(a.boss); say(a.talk); boss.talking = true; boss.wait = a.wait || 0; }
  G.audio.music(a.boss);
}
function endArena(a) {
  a.done = true;
  G.level.solids = G.level.solids.filter(s => !a.walls.includes(s));
  G.arena = boss = null; G.fists = false;
}
function updateArena(p) {
  if (!G.arena) {
    const a = G.level.arenas.find(a => !a.done && p.x > a.x0 + 30 && p.x < a.x1);
    if (!a || p.state === 'dead') return;
    G.arena = a;
    a.walls = [{ x: a.x0 - 16, y: -400, w: 16, h: 900 }, { x: a.x1, y: -400, w: 16, h: 900 }];
    G.level.solids.push(...a.walls);
    G.enemies = []; G.shots = [];
    radio = null; queue = [];
    if (a.intro) story(a.intro, () => beginArena(a)); else beginArena(a);
    return;
  }
  const a = G.arena;
  G.fists = !!a.fists;
  if (!a.on || p.state === 'dead') return;
  if (a.waves) {
    if (G.enemies.some(e => e.hp > 0)) { a.rest = 0; return; }
    if (++a.rest < 45) return;
    if (++a.wave < a.waves.length) return spawnWave(a);
    endArena(a); levelMusic(); G.audio.play('win');
    return;
  }
  if (!boss || !boss.beaten) return;
  boss.after = (boss.after || 0) + 1;
  const tale = pick === 0 && !seen.has(a.outro);
  if (boss.after === 50 && !tale) G.audio.play('win');
  if (boss.after < (tale && a.fists ? 30 : a.next ? 80 : 130)) return;
  const b = boss;
  b.hp = 0;
  if (a.fists && !tale) G.fx('fall', { x: b.x, y: b.y, vx: b.dir * -1.5, vy2: -2.6, look: b.look, dir: b.dir, pose: b.pose, life: 90 });
  endArena(a);
  if (a.final) story(a.outro, () => { G.audio.music('slut'); clearSave(); go('win'); });
  else if (a.next) story(a.outro, nextLevel);
  else story(a.outro, () => { p.hp = p.who.hp; p.vx = 0; setState(p, 'free'); levelMusic(); });
}

function updatePlay() {
  const p = G.player;
  if (G.pressed.pause || G.pressed.start) { go('pause'); return; }
  if (G.stop > 0) { G.stop--; return; }
  G.time++; levelT++;
  if (G.slow > 0) G.slow--;
  G.punch = (G.punch || 0) * 0.88;
  if (!radio && queue.length) { radio = queue.shift(); G.audio.play('radio'); }
  if (radio && ++radio.t > radio.len) radio = null;
  if (boss && boss.talking) { // bossen venter, til replikkerne er sagt
    if (radio || queue.length || boss.wait-- > 0) { boss.mode = 'walk'; boss.mt = 0; } else boss.talking = false;
  } else if (boss && ++fightT === 1 && G.fists) G.audio.play('start');
  G.updatePlayer(p);
  for (const e of G.enemies) if (e.hp > 0 && Math.abs(e.x - p.x) < 420) {
    if (e.talking) { e.dir = p.x < e.x ? -1 : 1; animate(e, POSE.idle(G.time), 0.2); } else e.update();
  }
  G.updateShots();
  G.updatePickups();
  G.enemies = G.enemies.filter(e => e.hp > 0);
  G.updateFx();
  for (const e of G.effects) if (e.type === 'fall') { e.x += e.vx; e.vy2 += 0.24; e.y += e.vy2; if (e.vy2 > 0 && G.solidAt(e.x, e.y, true)) { e.y -= e.vy2; e.vy2 = 0; e.vx *= 0.7; } }

  for (const k of G.level.checkpoints) if (!k.on && Math.abs(p.x - k.x) < 16 && Math.abs(p.y - k.y) < 60) {
    k.on = true;
    checkpoint = { lv, x: k.x, y: k.y };
    saveGame();
    p.hp = Math.min(p.who.hp, p.hp + 50);
    G.audio.play('pickup');
    G.fx('label', { x: k.x, y: k.y - 46, vy: -0.3, s: 'Checkpoint', c: '#6fe08a', life: 70 });
  }
  const m = G.level.radio[0];
  if (m && p.x > m.x) { G.level.radio.shift(); if (pick === 0) { queue = []; radio = null; say([[m.who, m.s]]); } }
  if (!G.arena && levelT % 30 === 0 && p.state !== 'dead') levelMusic();
  updateArena(p);
  if (scene !== 'play' || G.cut) return;

  // I bosskampe holder kameraet både spiller og boss i billedet
  const a = G.arena, mid = a && boss && !boss.beaten ? p.x + clamp((boss.x - p.x) / 2, -90, 90) : p.x + p.dir * 34;
  const tx = clamp(mid - G.VW / 2, a ? a.x0 - 14 : 0, (a ? a.x1 + 14 : G.level.w) - G.VW);
  const ty = clamp(p.y - 122, 0, 121);
  G.cam.x = lerp(G.cam.x, tx, 0.07);
  G.cam.y = lerp(G.cam.y, ty, 0.07);
  if (p.state === 'dead' && p.t > 90) { G.audio.music(null); go('over'); }
}

// ---------- Menuer: mus, tastatur og controller ----------
const MENUS = {
  title: { x: 30, y: 111, k: 1.5, get step() { return readSave() ? 14.9 : 16.6; }, t: { x: 24, y: 112, step: 26, cols: 2, dx: 100 }, get items() {
    return [...(readSave() ? [['Fortsæt', continueGame], ['Nyt spil', () => go('select')]] : [['Start spillet', () => go('select')]]),
      ['Figurer', () => go('chars')], ['Styring', () => { showPad(G.touch.on ? 3 : G.pad.on ? 1 : 0); back = 'title'; go('controls'); }], ['Indstillinger', () => openSettings('title')], ['Rulletekster', () => go('roll')], ['Om spillet', () => go('credits')]];
  } },
  credits: { x: 192, y: 188, mid: true, items: [['Tilbage', () => go('title')]], esc: () => go('title') },
  chars: { x: 22, y: 42, k: 1.3, t: { y: 36, step: 21.5 }, items: [...BIOS.map(([id]) => [LOOKS[id].name, () => {}]), ['Tilbage', () => go('title')]], esc: () => go('title') },
  settings: { x: 100, y: 70, t: { y: 62, step: 23 }, get items() { return [['Musik', 'music'], ['Effekter', 'sfx'], ['Vibration', 'rumble'], ...(canFull() ? [['Fuld skærm: ' + (document.fullscreenElement ? 'til' : 'fra'), toggleFull]] : []), ['Tilbage', () => go(back)]]; }, esc: () => go(back) },
  controls: { x: 192, y: 184, mid: true, t: { x: 122, y: 194, cols: 2, dx: 140 }, items: [['Tilbage', () => go(back)], ['Vis controller', () => showPad(G.touch.on ? (padPage === 3 ? 2 : 3) : (padPage + 1) % 3)]], esc: () => go(back) },
  pause: { x: 192, y: 84, mid: true, t: { y: 76, step: 27 }, items: [['Fortsæt', () => go('play')], ['Indstillinger', () => openSettings('pause')], ['Nævekamp', () => { showPad(2); back = 'pause'; go('controls'); }], ['Prøv igen fra checkpoint', () => startLevel(checkpoint)], ['Til forsiden', () => go('title')]], esc: () => go('play') },
  over: { x: 192, y: 110, mid: true, t: { y: 116, step: 34 }, items: [['Prøv igen', () => startLevel(checkpoint)], ['Til forsiden', () => go('title')]], esc: () => go('title') },
  win: { x: 192, y: 146, mid: true, items: [['Videre', () => story('efter', () => go('roll'))]], esc: () => story('efter', () => go('roll')) },
};
let padPage = 0; // 0: tastatur, 1: controller, 2: nævekampen, 3: mobil
const showPad = v => { padPage = v; MENUS.controls.items[1][0] = G.touch.on ? ['', '', 'Vis styring', 'Vis nævekamp'][v] : ['Vis controller', 'Vis nævekamp', 'Vis tastatur og mus'][v]; };
const openSettings = from => { back = from; go('settings'); };
const BAR = { x: 170, w: 110 };
const rowAt = (M, i) => { // t: pladser på mobil, hvor der skal være luft til fingrene
  const v = n => (G.touch.on && M.t && M.t[n] !== undefined ? M.t[n] : M[n]), w = G.textW(M.items[i][0], M.k || 1.5), cols = v('cols') || 1, step = v('step') || 17;
  const x = v('x') + (i % cols) * (v('dx') || 0), y = v('y') + (i / cols | 0) * step;
  return { x: M.mid ? x - w / 2 : x, y, w: typeof M.items[i][1] === 'string' ? 200 : w, pad: G.touch.on ? 14 : 10, y0: G.touch.on ? y + 4 - Math.max(step, 24) / 2 : y - 4, y1: G.touch.on ? y + 4 + Math.max(step, 24) / 2 : y + 12 };
};
function updateMenu(M) {
  const P = G.pressed, m = G.mouse, n = M.items.length;
  if ((P.pause || P.roll) && M.esc) return M.esc();
  const old = sel;
  if (P.up) sel = (sel + n - 1) % n;
  if (P.down) sel = (sel + 1) % n;
  let over = -1;
  M.items.forEach((_, i) => { const r = rowAt(M, i); if (m.x > r.x - r.pad && m.x < r.x + r.w + r.pad && m.y > r.y0 && m.y < r.y1) over = i; });
  if (over >= 0 && (m.moved || m.click)) sel = over;
  if (sel !== old) G.audio.play('select');
  const [, act] = M.items[sel];
  if (typeof act === 'string') {
    const dx = (P.right ? 1 : 0) - (P.left ? 1 : 0);
    if (dx) { G.audio.set(act, G.settings[act] + dx); G.audio.play('select'); if (act === 'rumble') G.rumble(250, 1); }
    else if (over === sel && (m.click || G.held.special || m.drag) && m.x > BAR.x - 6) {
      const v = Math.round((m.x - BAR.x) / BAR.w * 10);
      if (clamp(v, 0, 10) !== G.settings[act]) { G.audio.set(act, v); G.audio.play('select'); }
    }
  } else if (sceneT > 12 && (P.start || (P.jump && !P.up) || (m.click && over >= 0))) { G.audio.play('start'); act(); }
}
function drawMenu(c, M) {
  M.items.forEach(([s, act], i) => {
    const r = rowAt(M, i), on = i === sel;
    if (G.touch.on && !on && typeof act !== 'string') poly(c, '#0b0a1299', [[r.x - 9, r.y - 5], [r.x + r.w + 9, r.y - 5], [r.x + r.w + 5, r.y + 13], [r.x - 13, r.y + 13]]);
    if (on) poly(c, '#d8343f', [[r.x - 9, r.y - 3.4], [r.x + (typeof act === 'string' ? 64 : r.w) + 9, r.y - 3.4], [r.x + (typeof act === 'string' ? 64 : r.w) + 5, r.y + 11.4], [r.x - 13, r.y + 11.4]]);
    G.text(c, s, r.x, r.y, on ? '#fff' : '#d5d9ea', M.k || 1.5);
    if (typeof act !== 'string') return;
    const v = G.settings[act];
    for (let k = 0; k < 10; k++) box(c, k < v ? (on ? '#ffd36b' : '#b9a066') : '#34384a', BAR.x + k * 11, r.y - 1, 9, 10);
    G.text(c, v ? v * 10 + '%' : 'Fra', BAR.x + 116, r.y + 1.4, '#fff', 1);
  });
}

const card = i => ({ x: 8 + i * 124, y: 30, w: 120, h: 156 });
function updateSelect() {
  const P = G.pressed, m = G.mouse, n = PLAYABLE.length, over = PLAYABLE.findIndex((_, i) => { const r = card(i); return m.x > r.x && m.x < r.x + r.w && m.y > r.y && m.y < r.y + r.h; });
  if (P.left || P.right) { pick = (pick + (P.right ? 1 : n - 1)) % n; G.audio.play('select'); }
  if ((m.moved || m.click) && over >= 0 && over !== pick) { pick = over; G.audio.play('select'); }
  if (P.pause || P.roll) return go('title');
  if (sceneT > 12 && (P.start || (P.jump && !P.up) || (m.click && over >= 0))) {
    G.audio.play('start');
    newGame();
    story('aabning', levelMusic);
  }
}

function update() {
  if (G.player) G.remember();
  G.pollPad(); G.pollTouch();
  sceneT++;
  // Menu-knappen på controlleren: pause under spillet, ellers start
  if (G.pressed.duck && (G.cut || scene !== 'play')) G.pressed.roll = true; // B er også tilbage
  if (G.pressed.menu) G.pressed[!G.cut && ['play', 'pause'].includes(scene) ? 'pause' : 'start'] = true;
  const frozen = scene === 'play' && !G.cut && G.stop > 0;
  if (G.cut) G.updateScene();
  else if (scene === 'play') updatePlay();
  else {
    if (scene === 'boot') updateBoot(); else if (scene === 'intro') updateIntro(); else if (scene === 'roll') updateRoll(); else {
    if (scene === 'title') G.audio.music('title');
    if (!['pause', 'settings', 'over', 'win'].includes(scene)) G.time++;
    if (scene === 'select') updateSelect(); else updateMenu(MENUS[scene]);
    }
  }
  if (!frozen || scene !== 'play') G.pressed = {}; // tryk under et slags frys går ikke tabt
  G.mouse.click = G.mouse.moved = anyKey = false;
  screen_.canvas.classList.toggle('aiming', G.pad.on || (scene === 'play' && !G.cut));
}

// ---------- Tegning ----------
function drawFx(c) {
  for (const e of G.effects) {
    const k = e.t / e.life;
    if (e.type === 'boom') {
      const r = e.r * (0.35 + 0.65 * Math.sqrt(k));
      G.glow(c, e.x, e.y, r * 1.8, '#ff7a3a', 0.8 * (1 - k));
      const star = (R, col) => poly(c, col, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, q = i % 2 ? R : R * 0.62; return [e.x + Math.cos(a) * q, e.y + Math.sin(a) * q]; }));
      c.globalAlpha = 1 - k; star(r, '#ff7a3a'); star(r * 0.72, '#ffd36b'); star(r * 0.42, '#fff'); c.globalAlpha = 1;
    } else if (e.type === 'wave') {
      c.globalAlpha = 1 - k; c.strokeStyle = e.c; c.lineWidth = 2;
      c.beginPath(); c.ellipse(e.x, e.y, e.r * Math.sqrt(k), 5 * Math.sqrt(k), 0, Math.PI, 0); c.stroke(); c.globalAlpha = 1;
    } else if (e.type === 'arc') {
      const from = e.up ? 1.2 : -1.1, to = e.up ? -2.2 : 0.7, a = lerp(from, to, Math.min(1, k * 1.8)), b = lerp(from, to, Math.max(0, k * 1.8 - 0.7));
      c.save(); c.translate(e.x, e.y); c.scale(e.dir, 1); c.globalAlpha = 0.75 * (1 - k); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 2.2;
      c.beginPath(); c.arc(0, 0, e.r, Math.min(a, b), Math.max(a, b)); c.stroke(); c.restore();
    } else if (e.type === 'flash') {
      G.glow(c, e.x, e.y, 24, '#ffd36b', 0.9);
      poly(c, '#fff3c4', Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, q = i % 2 ? 6 : 2.2; return [e.x + Math.cos(a) * q, e.y + Math.sin(a) * q]; }));
    } else if (e.type === 'ghost') { // efterbillede ved hurtige angreb
      c.globalAlpha = 0.4 * (1 - k); G.sprite(c, e.x, e.y, e.dir, false, b => G.drawMan(b, e.look, e.pose)); c.globalAlpha = 1;
    } else if (e.type === 'spark') { // gnist, når slag mødes
      const R = e.r * (0.5 + 0.5 * k); c.globalAlpha = 1 - k;
      G.glow(c, e.x, e.y, R * 2.2, '#ffd36b', 0.7 * (1 - k));
      poly(c, '#fff', Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2 + e.x, q = i % 2 ? R * 0.28 : i % 4 ? R * 0.7 : R; return [e.x + Math.cos(a) * q, e.y + Math.sin(a) * q]; })); c.globalAlpha = 1;
    } else if (e.type === 'label') G.text(c, e.s, e.x, e.y, e.c, e.k || 1.1, 0.5);
    else if (e.type === 'fall') { // slås omkuld, lander på ryggen og toner ud
      const u = clamp(e.t / 24, 0, 1), k = u * u * (3 - 2 * u), bounce = e.t > 24 && e.t < 36 ? Math.sin((e.t - 24) / 12 * Math.PI) * 2.5 : 0;
      const pose = e.t < 9 ? mix(e.pose, POSE.headHit(), e.t / 9) : mix(POSE.headHit(), POSE.limp(), clamp((e.t - 9) / 18, 0, 1));
      c.globalAlpha = clamp((e.life - e.t) / 18, 0, 1);
      G.sprite(c, e.x, e.y + 14 * k - bounce, e.dir, e.t < 3, b => G.drawMan(b, e.look, pose, { spin: -1.52 * k }));
      c.globalAlpha = 1;
    } else if (e.type === 'kneel') G.sprite(c, e.x, e.y, e.dir, e.t < 4, b => G.drawMan(b, e.look, e.t < 10 ? mix(POSE.guard(0), POSE.gutHit(), e.t / 10) : mix(POSE.gutHit(), POSE.kneel(), smooth(clamp((e.t - 10) / 22, 0, 1)))));
  }
  for (const p of G.particles) box(c, p.c, p.x, p.y, p.s, p.s);
}

function bar(c, x, y, w, h, v, col) {
  box(c, INK, x - 1, y - 1, w + 2, h + 2);
  box(c, '#343748', x, y, w, h);
  box(c, col, x, y, w * clamp(v, 0, 1), h);
  box(c, '#ffffff45', x, y, w * clamp(v, 0, 1), h * 0.35);
}

// Nævekampens knapper: 1-4 er de fire slag og spark
const fightBtn = b => (G.touch.on ? { 1: '1', 2: '2', 3: '3', 4: '4' } : G.pad.on ? { 1: 'X', 2: 'Y', 3: 'A', 4: 'B' } : { 1: 'U', 2: 'I', 3: 'J', 4: 'K' })[b];
function drawCombo(c, s, x, y) { // tegner fx 'f2' som pil og knap. align fra venstre, returnerer x bagefter
  for (const ch of s) {
    if (ch === '+') { G.text(c, ch, x, y, '#ffd36b', 1.05); x += 8; }
    else if ('fdF'.includes(ch)) for (let i = 0; i < (ch === 'F' ? 2 : 1); i++, x += 10) { // pil
      c.save(); c.translate(x + 4, y + 3); if (ch === 'd') c.rotate(Math.PI / 2);
      poly(c, INK, [[-5, -2.2], [0, -2.2], [0, -5], [5.6, 0], [0, 5], [0, 2.2], [-5, 2.2]]); poly(c, '#ffd36b', [[-4, -1.2], [1, -1.2], [1, -3.2], [4.4, 0], [1, 3.2], [1, 1.2], [-4, 1.2]]); c.restore();
    }
    else { const b = fightBtn(ch); G.btn(c, b, x, y); x += G.btnW(b) + 3; }
  }
  return x;
}
function drawFightHud(c, p) {
  const h = p.who, full = p.spark >= 100, W = 146, foe = boss && !boss.beaten ? boss : null;
  const life = (x, v, was, right, col) => { // bjælkerne tømmes ind mod midten, og det tabte hænger kort i gult
    box(c, INK, x - 1.6, 11.4, W + 3.2, 11.2); box(c, '#ffffff', x - 0.7, 12.3, W + 1.4, 9.4); box(c, '#2a2c38', x, 13, W, 8);
    for (const [k, q] of [[was, '#ffd36b'], [v, col]]) { const w = W * clamp(k, 0, 1); box(c, q, right ? x : x + W - w, 13, w, 8); }
    const w = W * clamp(v, 0, 1); box(c, '#ffffff50', right ? x : x + W - w, 13, w, 2.6);
  };
  const v = p.hp / h.hp, e = foe ? (foe.hp / foe.max - 0.1) / 0.9 : 0;
  p.wasHp = Math.max(v, lerp(p.wasHp === undefined ? v : p.wasHp, v, 0.04)); if (foe) foe.wasHp = Math.max(e, lerp(foe.wasHp === undefined ? e : foe.wasHp, e, 0.04));
  life(36, v, p.wasHp, false, v < 0.3 ? '#ff4a4a' : '#5fc95a');
  G.portrait(c, h.id, 7, 8, 24); G.text(c, p.look.name, 36, 3.4, p.look.color, 0.95);
  bar(c, 36, 26, 92, 3, p.spark / 100, full && G.time % 20 < 10 ? '#fff' : '#ffd36b');
  if (full) { if (G.pad.on) G.btn(c, 'RT', 133, 24.6); G.text(c, (G.pad.on || G.touch.on ? '' : 'Q: ') + 'Næveregn', G.pad.on ? 151 : 133, 24.6, '#ffd36b', 0.95); }
  if (foe) { life(G.W - 36 - W, e, foe.wasHp, true, '#d8343f'); G.portrait(c, foe.id, G.W - 31, 8, 24); G.text(c, foe.look.name, G.W - 36, 3.4, foe.look.color, 0.95, 1); }
  G.text(c, 'VS', G.W / 2, 13, '#fff', 1.2, 0.5);
  if (p.combo > 1) { G.text(c, p.combo, 14, 50, p.look.color, 3.2); G.text(c, 'slag i træk', 15, 73, '#fff', 1); }
  if (p.trickT > 0) { c.globalAlpha = Math.min(1, p.trickT / 15); G.text(c, p.trick, 14, 84, '#ffd36b', 1.5); c.globalAlpha = 1; }
  if (!foe || foe.mode === 'last') return;
  if (p.state === 'clash') {
    G.text(c, 'Hamr løs!', G.W / 2, 46, '#ffd36b', 3 * (1 + Math.sin(G.time * 0.6) * 0.08), 0.5);
    bar(c, G.W / 2 - 50, 74, 100, 6, (p.mash || 0) / 8, '#ffd36b');
  } else if (foe.talking) { // styringen vises, mens de taler
    box(c, '#0b0a12d0', 74, 38, 236, 62);
    [['1', 'Venstre slag'], ['2', 'Højre slag'], ['3', 'Venstre spark'], ['4', 'Højre spark']].forEach(([b, s], i) => { const x = 84 + (i % 2) * 116, y = 45 + (i / 2 | 0) * 13; G.text(c, s, drawCombo(c, b, x, y) + 1, y, '#fff', 1); });
    G.text(c, G.touch.on ? 'Parer, eller hold væk fra ham' : G.pad.on ? 'LT eller væk fra ham: parer' : 'Shift eller væk fra ham: parer', 84, 73, '#ffd36b', 0.95);
    G.text(c, G.touch.on ? 'Joystick op: hop    Joystick ned: duk' : G.pad.on ? 'RB: rul    Stick op: hop    Stick ned: duk' : 'Mellemrum: rul    W: hop    S: duk    Mus: slå og spark', 84, 85, '#ffd36b', 0.95);
  } else {
    if (fightT < 60) G.text(c, 'Kæmp!', G.W / 2, 66, '#fff', 5 * (1 + 0.5 * Math.max(0, 1 - fightT / 9)), 0.5, '#c9281e');
    const list = COMBOS[(fightT / 420 | 0) % COMBOS.length], w = G.textW(list[1], 0.95); // et nyt trick ad gangen
    const x = G.W / 2 - w / 2 - 30, y = G.touch.on ? 38 : G.H - 13, x2 = drawCombo(c, list[0], x, y); // på mobil sidder knapperne nederst
    G.text(c, list[1], x2 + 4, y, '#fff', 0.95);
  }
}
function drawHud(c) {
  const p = G.player, h = p.who, full = p.spark >= 100;
  if (G.fists) { drawFightHud(c, p); return drawTalk(c); }
  G.portrait(c, h.id, 7, 7, 26);
  G.text(c, p.look.name, 38, 7, p.look.color, 1);
  bar(c, 38, 16, 92, 6, p.hp / h.hp, p.hp < h.hp * 0.3 ? '#ff4a4a' : '#5fc95a');
  bar(c, 38, 25.5, 92, 3, p.spark / 100, full && G.time % 20 < 10 ? '#fff' : '#ffd36b');
  if (full) { if (G.pad.on) G.btn(c, 'Y', 136, 22); G.text(c, (G.pad.on || G.touch.on ? '' : 'Q: ') + h.special, G.pad.on ? 149 : 136, 23, '#ffd36b', 1); }
  const g = h.gun, step = Math.min(4, 92 / g.mag);
  for (let i = 0; i < g.mag; i++) box(c, i < p.ammo ? '#ffd36b' : '#343748', 38 + i * step, 31.5, step * 0.55, 4);
  if (p.reload) G.text(c, 'Lader', 136, 31, '#c5cce0', 0.8);
  if (boss && !boss.beaten && !boss.talking) {
    G.text(c, boss.look.name, G.W / 2 + 40, 7, boss.look.color, 1, 0.5);
    bar(c, G.W / 2 - 30, 16, 140, 5, boss.hp / boss.max, '#d8343f');
  }
  drawTalk(c);
  if (levelT < 170) {
    c.globalAlpha = Math.min(1, (170 - levelT) / 30);
    G.text(c, 'Del ' + (lv + 1), G.W / 2, 58, '#ffd36b', 1.1, 0.5);
    G.text(c, G.level.def.name, G.W / 2, 70, '#fff', 2.6, 0.5);
    c.globalAlpha = 1;
  }
}
function drawTalk(c) { // replikker under spillet
  if (radio) {
    const T = G.touch.on, z = T ? 1.15 : 1, L = LOOKS[radio.who], lines = G.wrap(G.keyText(radio.s), 262, z), bh = T ? Math.max(34, 19 + lines.length * 10.4) : 34, y = T ? 42 : G.H - bh - 6; // på mobil sidder knapperne nederst
    c.globalAlpha = 0.92; box(c, INK, 34, y, 316, bh); c.globalAlpha = 1; box(c, L.color, 34, y, 2, bh);
    G.portrait(c, radio.who, 41, y + 4, 26);
    G.text(c, L.name, 74, y + 5, L.color, 0.95, 0, null);
    let left = radio.t * 1.4;
    lines.forEach((l, i) => { if (left > 0) G.text(c, l.slice(0, left), 74, y + 14.5 + i * 9 * z, '#fff', z, 0, null); left -= l.length; });
  }
}

function drawPlay(c) {
  const j = () => G.shake > 0.5 ? rnd(-G.shake, G.shake) * 0.4 : 0, real = { ...G.cam }, snap = v => Math.round(v * G.S * G.Z) / (G.S * G.Z);
  G.shake *= 0.86;
  G.cam.x = snap(clamp(real.x + j(), 0, G.level.w - G.VW));
  G.cam.y = snap(clamp(real.y + j(), 0, G.level.h - G.VH));
  c.save();
  if (G.punch > 0.02) { const z = 1 + 0.07 * G.punch; c.translate(G.W / 2, G.H * 0.6); c.scale(z, z); c.translate(-G.W / 2, -G.H * 0.6); } // kort zoom ved hårde slag
  G.drawBackground(c, G.cam.x, G.cam.y);
  c.scale(G.Z, G.Z);
  c.translate(-G.cam.x, -G.cam.y);
  G.drawLevel(c);
  G.drawPickups(c);
  for (const e of G.enemies) if (e.hp > 0 && Math.abs(e.x - G.cam.x - G.VW / 2) < 240) e.draw(c);
  G.drawPlayer(c, G.player);
  G.drawBushes(c);
  G.drawShots(c);
  drawFx(c);
  c.restore();
  const hack = G.effects.find(e => e.type === 'hack');
  if (hack) for (let y = 0; y < G.H; y += 3) if (Math.random() < 0.5 - hack.t / 70) box(c, Math.random() < 0.5 ? '#5cc8ff60' : '#6fe08a50', rnd(-40, G.W), y, rnd(40, 200), 1.4);
  const fast = G.effects.find(e => e.type === 'speed');
  if (fast) { // fartstreger ind mod midten
    c.globalAlpha = 0.5 * (1 - fast.t / fast.life);
    for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2 + (fast.t | 0) * 0.7 + (i * 7 % 5) * 0.05, q = 120 + (i * 37 % 50), x = G.W / 2 + Math.cos(a) * q * 1.4, y = G.H / 2 + Math.sin(a) * q * 0.8, d = 0.012 + (i % 3) * 0.006; poly(c, '#fff', [[x, y], [G.W / 2 + Math.cos(a - d) * 420, G.H / 2 + Math.sin(a - d) * 300], [G.W / 2 + Math.cos(a + d) * 420, G.H / 2 + Math.sin(a + d) * 300]]); }
    c.globalAlpha = 1;
  }
  G.cam.x = real.x; G.cam.y = real.y;
  drawHud(c);
  if (scene === 'play' && G.mouse.on && !G.pad.on && !G.fists) { // sigtekorn til musen
    const { x, y } = G.mouse;
    for (const [col, w] of [[INK, 2], ['#fff', 0.9]]) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.arc(x, y, 4.4, 0, 7); c.stroke();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, col, w, [[x + a * 3, y + b * 3], [x + a * 6.4, y + b * 6.4]]);
    }
  }
}

function shade(c, a) { c.globalAlpha = a; box(c, '#0b0a12', 0, 0, G.W, G.H); c.globalAlpha = 1; }
function logo(c, x, y, k) {
  c.save();
  c.translate(x, y); c.transform(1, -0.03, -0.16, 1, 0, 0);
  c.font = `900 ${k}px Impact, "Arial Black", sans-serif`; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.lineJoin = 'round';
  c.lineWidth = k * 0.2; c.strokeStyle = INK; c.strokeText('P-RUNNERS', k * 0.05, k * 0.06);
  c.fillStyle = '#d8343f'; c.fillText('P-RUNNERS', k * 0.05, k * 0.06);
  c.fillStyle = '#fff'; c.fillText('P-RUNNERS', 0, 0);
  c.restore();
}

function drawTitle(c) {
  G.cover(c, 'cover', 0, 0, G.W, G.H, 0.5 + Math.sin(G.time * 0.004) * 0.4, 0.5, 1.05);
  const g = c.createLinearGradient(0, 0, 210, 0);
  g.addColorStop(0, '#0b0a12e8'); g.addColorStop(1, '#0b0a1200');
  c.fillStyle = g; c.fillRect(0, 0, 210, G.H);
  G.text(c, 'Haase Arts præsenterer', 24, 20, '#ffd36b', 1);
  logo(c, 22, 68, 38);
  c.save(); // STORIES på et rødt bånd under navnet
  c.translate(24, 74); c.transform(1, -0.03, -0.16, 1, 0, 0);
  box(c, INK, 1, 2, 154, 20); box(c, '#d8343f', 0, 0, 154, 20);
  c.font = '900 15px Impact, "Arial Black", sans-serif'; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#fff';
  [...'STORIES'].forEach((ch, i) => c.fillText(ch, 12 + i * 20, 15.6));
  c.restore();
  drawMenu(c, MENUS.title);
  const s = sel === 0 && readSave();
  if (s) G.text(c, LOOKS[s.who].name + ', del ' + (s.lv + 1), G.touch.on ? 24 : 30 + G.textW('Fortsæt', 1.5) + 15, G.touch.on ? 126 : 113, '#ffd36b', G.touch.on ? 0.8 : 0.95);
  if (fromIntro) { const k = 1 - sceneT / 26; if (k > 0) { c.globalAlpha = k; box(c, INK, 0, 0, G.W, G.H); c.globalAlpha = 1; } else fromIntro = false; }
  if (G.pad.on && !G.audio.running) G.text(c, 'Ingen lyd? Klik én gang med musen', G.W / 2, 206, '#ffd36b', 0.9, 0.5);
}

function drawCredits(c) {
  G.cover(c, 'bg-plaene', 0, 0, G.W, G.H);
  shade(c, 0.78);
  drawLogo(c, 'rund', 34, 38, 120);
  let y = 30;
  for (const [a, ...b] of CREDITS) { G.text(c, a, 180, y, '#ffd36b', 0.95); y += 10; for (const q of b) { G.text(c, q, 180, y, '#fff', 1.2); y += 11.5; } y += 7; }
  drawMenu(c, MENUS.credits);
}

// Rulletekster. Musikken fra scenen med Pablo spiller videre
let rollY = 0;
const rollH = q => (q === '' ? 9 : typeof q === 'string' && q[0] === '#' ? (q[1] === '#' ? 18 : 26) : 11.5);
const ROLL_H = ROLLTEXT.reduce((s, q) => s + rollH(q), 0), ROLL_END = G.H + ROLL_H + 10; // til sidst bliver logoet stående på midten
function updateRoll() {
  const P = G.pressed, H = G.held;
  if (sceneT === 1) { rollY = 0; G.audio.music('pablo'); }
  rollY += H.jump || H.special || G.mouse.drag ? 2.6 : 0.42;
  if (P.pause || P.roll || rollY > ROLL_END + 150 || (rollY >= ROLL_END && (P.start || P.jump || G.mouse.click))) { G.audio.play('select'); go('title'); }
}
function drawRoll(c) {
  box(c, '#08070d', 0, 0, G.W, G.H);
  const at = Math.min(rollY, ROLL_END), span = (ROLL_H + 30) / ROLL_PICS.length, i = Math.floor((at - 30) / span), k = (at - 30) / span - i;
  if (i >= 0 && i < ROLL_PICS.length) { // et tegnet billede ad gangen
    c.globalAlpha = 0.9 * smooth(clamp(Math.min(k, 1 - k) * 6, 0, 1));
    c.save(); c.beginPath(); c.rect(14, 62, 148, 92); c.clip(); G.cover(c, 'scener/' + ROLL_PICS[i], 14, 62, 148, 92, 0.5, 0.4, 1.02 + 0.08 * k); c.restore();
    c.globalAlpha = 1;
  }
  let y = G.H - at;
  const X = 263;
  for (const q of ROLLTEXT) {
    if (q !== '' && y > -26 && y < G.H + 4) {
      c.globalAlpha = clamp(Math.min(y / 22, (G.H - y) / 22), 0, 1);
      if (Array.isArray(q)) { G.text(c, q[0], X - 6, y, '#a9afc4', 1, 1); G.text(c, q[1], X, y, '#fff', 1); }
      else if (q.startsWith('## ')) G.text(c, q.slice(3), X, y, '#ffd36b', 1.4, 0.5);
      else if (q[0] === '#') G.text(c, q.slice(2), X, y, '#e23a3a', 2.6, 0.5);
      else G.text(c, q, X, y, '#fff', 1, 0.5);
      c.globalAlpha = 1;
    }
    y += rollH(q);
  }
  y += 62; // logoet ruller op og bliver stående
  if (y < G.H) { drawLogo(c, 'rund', G.W / 2 - 50, y - 6, 100); G.text(c, 'Et spil fra Haase Arts', G.W / 2, y + 104, '#ffd36b', 1.2, 0.5); }
  if (sceneT < 40) { c.globalAlpha = 1 - sceneT / 40; box(c, '#08070d', 0, 0, G.W, G.H); c.globalAlpha = 1; }
  const u = rollY - ROLL_END - 100; if (u > 0) { c.globalAlpha = Math.min(1, u / 50); box(c, '#08070d', 0, 0, G.W, G.H); c.globalAlpha = 1; }
}

// Figurernes historie
function drawChars(c) {
  G.cover(c, 'bg-gang', 0, 0, G.W, G.H);
  shade(c, 0.72);
  G.text(c, 'Figurer', 22, 14, '#fff', 2.2);
  const [id, tag, paras] = BIOS[Math.min(sel, BIOS.length - 1)], L = LOOKS[id], img = G.img.figurer, x = 134, w = 82;
  box(c, L.color, x - 1.5, 26.5, w + 3, 163); box(c, '#cfcfd2', x, 28, w, 160);
  if (ready(img)) { const sw = img.naturalWidth * 0.108, sh = sw * 160 / w; c.drawImage(img, SHEET[id][0] * img.naturalWidth - sw / 2, clamp(SHEET[id][1] * img.naturalHeight - sh * 0.24, 0, img.naturalHeight - sh), sw, sh, x, 28, w, 160); }
  G.text(c, L.name, 228, 30, L.color, 2);
  G.text(c, tag, 228, 48, '#a9afc4', 1);
  let y = 64;
  for (const q of paras) { for (const l of G.wrap(q, 146, 1)) { G.text(c, l, 228, y, '#fff', 1); y += 9.6; } y += 6; }
  drawMenu(c, MENUS.chars);
}

function drawSelect(c) {
  G.cover(c, 'bg-scene', 0, 0, G.W, G.H);
  shade(c, 0.6);
  G.text(c, 'Vælg figur', G.W / 2, 11, '#fff', 2, 0.5);
  PLAYABLE.forEach((h, i) => {
    const on = i === pick, r = card(i), L = LOOKS[h.id], img = G.img.figurer;
    box(c, on ? L.color : '#34384a', r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3); box(c, '#14151f', r.x, r.y, r.w, r.h);
    if (ready(img)) { // udsnit af figurarket
      const w = img.naturalWidth * 0.118, sh = w * 96 / r.w;
      c.drawImage(img, clamp(SHEET[h.id][0] * img.naturalWidth - w / 2, 0, img.naturalWidth - w), SHEET[h.id][1] * img.naturalHeight - sh * 0.45, w, sh, r.x, r.y, r.w, 96);
    }
    if (!on) { c.globalAlpha = 0.5; box(c, '#14151f', r.x, r.y, r.w, 96); c.globalAlpha = 1; }
    G.text(c, L.name, r.x + 7, r.y + 101, on ? L.color : '#8f94a8', 1.6);
    G.text(c, h.tag, r.x + 7, r.y + 115, '#a9afc4', 0.85);
    G.wrap(h.blurb, r.w - 12, 0.85).forEach((l, k) => G.text(c, l, r.x + 7, r.y + 125 + k * 7.6, on ? '#fff' : '#7a7f94', 0.85));
    if (G.pad.on) G.btn(c, 'Y', r.x + 7, r.y + 145.5);
    G.text(c, (G.pad.on || G.touch.on ? '' : 'Q: ') + h.special, r.x + (G.pad.on ? 20 : 7), r.y + 147, on ? '#ffd36b' : '#7a7f94', 0.85);
  });
  if (G.pad.on) G.hints(c, [['A', pick ? 'Start uden historie' : 'Start med historie'], ['B', 'Tilbage']], G.W / 2, 197, 0.5);
  else if (G.touch.on) G.text(c, 'Tryk på en figur for at starte', G.W / 2, 197, '#fff', 1.1, 0.5);
  else G.text(c, pick ? 'Klik eller Enter: start uden historie' : 'Klik eller Enter: start med historie', G.W / 2, 197, '#fff', 1.1, 0.5);
}

const CONTROLS = [
  ['A og D', 'Løb'], ['Shift', 'Sprint'], ['Mellemrum eller W', 'Hop, og hop igen for en salto'], ['Løb ind i kanter', 'Parkour over forhindringer'], ['S, mens du bevæger dig', 'Rul, også når du er dukket'],
  ['C', 'Duk dig og snig. C igen: rejs dig'], ['Mus', 'Sigt'], ['Venstre museknap', 'Skyd'], ['Højre museknap eller F', 'Slå. Bagfra på en vagt: slå ham ud'],
  ['W + slå / S + slå', 'Spark op / fejespark'], ['Sprint + slå', 'Springende slag'], ['R / Q', 'Lad pistolen / special'],
];
// Xbox-knapper. { t } er almindelig tekst mellem knapperne
const PAD_CONTROLS = [
  [['LS'], 'Løb. Vip let for at gå'], [['L3'], 'Sprint'], [['A'], 'Hop, og hop igen for en salto'], [[{ t: 'Løb ind i kanter' }], 'Parkour over forhindringer'], [['LS', { t: '+' }, 'B'], 'Rul, også når du er dukket'],
  [['B'], 'Duk dig og snig. B igen: rejs dig'], [['LT', { t: '+' }, 'RT'], 'Sigt og skyd. Våbnet finder selv målet'], [['RT', { t: 'eller' }, 'RB'], 'Slå. Bagfra på en vagt: slå ham ud'],
  [['LS', { t: 'op / ned +' }, 'RT'], 'Spark op / fejespark'], [['L3', { t: '+' }, 'RT'], 'Springende slag'], [['X'], 'Lad pistolen'], [['Y'], 'Special, når den gule måler er fuld'],
];
const TOUCH_CONTROLS = [
  ['Venstre tommel', 'Løb. Træk kun lidt for at gå'], ['Træk langt', 'Sprint'], ['Hop', 'Hop, og hop igen for en salto'], ['Skyd', 'Hold nede. Våbnet sigter selv'], ['Slå', 'Slå. Bagfra på en vagt: slå ham ud'],
  ['Duk', 'Duk dig og snig. Igen: rejs dig'], ['Duk i løb', 'Rul under skud'], ['Op + slå', 'Spark op'], ['Special', 'Lyser, når den gule måler er fuld'],
];
function drawControls(c) {
  G.cover(c, 'bg-plaene', 0, 0, G.W, G.H);
  shade(c, 0.74);
  G.text(c, padPage === 2 ? 'Nævekamp' : 'Styring', G.W / 2, 12, '#fff', 2.2, 0.5);
  if (padPage === 2) {
    [['1', 'Venstre slag'], ['2', 'Højre slag'], ['3', 'Venstre spark'], ['4', 'Højre spark']].forEach(([b, s], i) => G.text(c, s, drawCombo(c, b, 24, 38 + i * 12) + 2, 38 + i * 12, '#fff', 1.05));
    (G.touch.on ? [['Parer', 'Eller hold væk fra ham'], ['Rul', 'Kom uden om et angreb'], ['Næveregn', 'Når måleren er fuld'], ['Joystick', 'Op: hop. Ned: duk. To hurtige: spring']] : G.pad.on ? [['LT', 'Parer. Eller hold væk fra ham'], ['RB', 'Rul'], ['RT', 'Næveregn, når måleren er fuld'], ['LS', 'Op: hop. Ned: duk. To hurtige: spring']]
      : [['Shift', 'Parer. Eller hold væk fra ham'], ['Mellemrum', 'Rul'], ['Q', 'Næveregn, når måleren er fuld'], ['W / S', 'Hop / duk'], ['Mus', 'Højre slår, venstre sparker']])
      .forEach(([b, s], i) => { G.btn(c, b, 24, 92 + i * 12); G.text(c, s, 24 + G.btnW(b) + 5, 92 + i * 12, '#fff', 0.92); });
    G.text(c, 'Parer i sidste øjeblik: perfekt parade', 24, 156, '#ffd36b', 0.92);
    COMBOS.forEach(([s, t], i) => G.text(c, t, Math.max(262, drawCombo(c, s, 206, 38 + i * 12) + 4), 38 + i * 12, '#fff', 0.92));
  } else if (padPage === 3) TOUCH_CONTROLS.forEach(([a, b], i) => { G.text(c, a, 150, 38 + i * 16, '#ffd36b', 1.25, 1); G.text(c, b, 162, 38 + i * 16, '#fff', 1.15); });
  else if (padPage) PAD_CONTROLS.forEach(([keys, b], i) => {
    const y = 32 + i * 11.4, w = k => k.t ? G.textW(k.t, 1.05) : G.btnW(k);
    let x = 178 - keys.reduce((s, k) => s + w(k) + 4, -4);
    for (const k of keys) { if (k.t) G.text(c, k.t, x, y, '#ffd36b', 1.05); else G.btn(c, k, x, y); x += w(k) + 4; }
    G.text(c, b, 190, y, '#fff', 1.05);
  });
  else CONTROLS.forEach(([a, b], i) => { G.text(c, a, 178, 32 + i * 11.4, '#ffd36b', 1.05, 1); G.text(c, b, 190, 32 + i * 11.4, '#fff', 1.05); });
  drawMenu(c, MENUS.controls);
}

function draw(a = 1) {
  if (G.player && !G.cut && scene === 'play') G.between(a, drawScreen); else drawScreen();
  if (G.pad.on && !G.cut && !['play', 'select', 'boot', 'intro', 'roll'].includes(scene)) G.hints(screen_, MENUS[scene].esc ? [['A', 'Vælg'], ['B', 'Tilbage']] : [['A', 'Vælg']], G.W - 8, 204, 1);
}
function drawScreen() {
  const c = screen_;
  c.setTransform(G.S, 0, 0, G.S, 0, 0);
  if (G.cut) return G.drawScene(c);
  if (scene === 'boot') return drawBoot(c);
  if (scene === 'intro') return drawIntro(c);
  if (scene === 'title') return drawTitle(c);
  if (scene === 'credits') return drawCredits(c);
  if (scene === 'roll') return drawRoll(c);
  if (scene === 'select') return drawSelect(c);
  if (scene === 'controls') return drawControls(c);
  if (scene === 'chars') return drawChars(c);
  if (scene === 'settings') {
    G.cover(c, 'cover', 0, 0, G.W, G.H);
    shade(c, 0.78);
    G.text(c, 'Indstillinger', G.W / 2, 34, '#fff', 2.6, 0.5);
    G.text(c, G.touch.on ? 'Træk i bjælken' : G.pad.on ? 'Skru op og ned med venstre stick' : 'Klik på bjælken, eller brug A og D', G.W / 2, 164, '#a9afc4', 1, 0.5);
    return drawMenu(c, MENUS.settings);
  }
  drawPlay(c);
  if (scene === 'play') return;
  shade(c, 0.72);
  const T = { pause: ['Pause', '#fff'], over: ['Fanget', '#ff5a5a'], win: ['Esmeralda er fri', '#6fe08a'] }[scene];
  G.text(c, T[0], G.W / 2, 40, T[1], 3.4, 0.5);
  if (scene === 'over') G.text(c, checkpoint ? 'Du fortsætter fra sidste checkpoint' : 'Du starter forfra på banen', G.W / 2, 82, '#d5d9ea', 1.1, 0.5);
  if (scene === 'win') {
    G.text(c, 'Organisationen er sprængt i luften', G.W / 2, 86, '#ffd36b', 1.4, 0.5);
    G.text(c, 'Tak fordi du spillede P-Runners Stories fra Haase Arts', G.W / 2, 108, '#d5d9ea', 1.1, 0.5);
  }
  drawMenu(c, MENUS[scene]);
}

function resize() {
  G.layout();
  const cv = screen_.canvas, { k } = G.view;
  cv.style.width = G.W * k + 'px';
  cv.style.height = G.H * k + 'px';
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
addEventListener('gamepaddisconnected', e => { if (G.pad.on && G.pad.dev && e.gamepad.index === G.pad.dev.index && scene === 'play' && !G.cut) go('pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'play' && !G.cut) go('pause'); });

// Fast opdatering på 60 Hz uanset skærmens frekvens
let last = performance.now(), acc = 0;
function frame(now) {
  acc = Math.min(acc + (now - last) * (G.slow > 0 && scene === 'play' && !G.cut ? 0.35 : 1), 100); // langsom gengivelse ved hårde slag
  last = now;
  while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
  draw(acc / (1000 / 60)); // tegn mellem to opdateringer, så alt glider på alle skærme
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Til test i konsollen, se tools/bot.js
window.PR_DEBUG = {
  G, step(n = 1, show = true) { while (n--) update(); if (show) draw(); }, go,
  start(i = 0, from) { saving = false; G.cut = null; pick = i; newGame(); if (from) { checkpoint = from; startLevel(from); } },
  retry() { startLevel(checkpoint); },
  get lv() { return lv; }, get scene() { return scene; }, get boss() { return boss; },
};
