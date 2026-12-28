// Spilbare figurer og alt, hvad spilleren kan: parkour, slag, skud og special.
const PLAYABLE = [
  { id: 'anders', tag: 'Helten', blurb: 'Den bedste, de nogensinde har haft. Så gik han.', special: 'Martin hacker', hp: 140, speed: 2.15, jump: 4.7,
    gun: { mag: 12, rate: 11, dmg: 3, reload: 45, spread: 0 } },
  { id: 'bob', tag: 'Lejemorderen', blurb: 'Den eneste, der nogensinde har ramt Anders.', special: 'Kugleregn', hp: 170, speed: 1.95, jump: 4.6,
    gun: { mag: 10, rate: 15, dmg: 4, reload: 45, spread: 0.02 } },
  { id: 'pablo', tag: 'Direktørens højre hånd', blurb: 'Ingen chip. Han gør det, fordi han vil.', special: 'Granater', hp: 140, speed: 2.05, jump: 4.75,
    gun: { mag: 30, rate: 5, dmg: 1.5, reload: 65, spread: 0.07 } },
];
const SPRINT = 1.42; // hvor meget hurtigere sprint er end almindeligt løb
// dur: længde, hit: hvornår slaget rammer (opdateringer), box: rækkevidde, k: skub, clip: bevægelsen i js/anim.js
const HIT = [2, -30, 30, 26];
const MOVES = {
  // Fire slag i træk. Hvert trin vælger tilfældigt mellem flere bevægelser
  combo: [
    [{ clip: 'jab', dur: 20, hit: [6, 9], box: HIT, dmg: 3, k: [1, -0.5] }],
    [{ clip: 'cross', dur: 23, hit: [7, 11], box: HIT, dmg: 3, k: [1, -0.5] }],
    [{ clip: 'hook', dur: 24, hit: [8, 11], box: HIT, dmg: 4, k: [1.2, -0.6] }, { clip: 'elbow', dur: 24, hit: [8, 11], box: HIT, dmg: 4, k: [1.2, -0.6] }, { clip: 'bodyblow', dur: 23, hit: [8, 11], box: HIT, dmg: 4, k: [1, -0.4] }, { clip: 'knee', dur: 24, hit: [8, 12], box: HIT, dmg: 4, k: [1, -0.9] }],
    [{ clip: 'roundhouse', dur: 32, hit: [12, 16], box: [0, -38, 38, 30], dmg: 7, k: [4, -2.4], big: true },
      { clip: 'spinkick', dur: 36, hit: [16, 20], box: [0, -36, 38, 28], dmg: 7, k: [4.4, -2.2], big: true },
      { clip: 'backfist', dur: 32, hit: [14, 18], box: [0, -36, 34, 28], dmg: 7, k: [4.2, -2], big: true },
      { clip: 'uppercut', dur: 28, hit: [9, 13], box: [0, -44, 30, 38], dmg: 7, k: [1.4, -4], big: true }],
  ],
  dash: { clip: 'superman', dur: 32, hit: [10, 18], box: [0, -34, 36, 28], dmg: 8, k: [4.6, -2.8], big: true, lunge: 4.2 },
  sweep: { clip: 'sweep', dur: 27, hit: [8, 14], box: [-12, -14, 44, 14], dmg: 4, k: [0.8, -3], low: true },
  sneak: { clip: 'choke', dur: 44, hit: [30, 31], box: [-6, -34, 34, 32], dmg: 99, k: [0.4, -0.4], quiet: true },
  up: { clip: 'upkick', dur: 26, hit: [6, 13], box: [-10, -52, 38, 44], dmg: 3, k: [0.4, -4.4], rise: -3.4, big: true, up: true },
  air: { clip: 'airkick', dur: 18, hit: [5, 13], box: [-2, -30, 34, 28], dmg: 3, k: [2, -1.5] },
};

// ---------- Nævekampen ----------
// 1 = venstre slag, 2 = højre slag, 3 = venstre spark, 4 = højre spark. d = duk, f = frem, b = tilbage, F = to gange frem.
// '122' er altså venstre, højre, højre. Findes en kombination ikke, starter en ny med den sidste knap.
const F = (clip, dur, hit, box, dmg, k, o) => ({ clip, dur, hit, box, dmg, k, ...o });
const BIG = { big: true }, low_ = [0, -22, 34, 22], leg_ = [0, -38, 38, 30], up_ = [0, -44, 30, 38], axe_ = [0, -46, 36, 46];
const FIGHT = {
  1: F('jab', 17, [5, 8], HIT, 3, [1, -0.5]), 2: F('cross', 21, [7, 11], HIT, 4, [1.2, -0.5]),
  3: F('sidekick', 27, [9, 13], [0, -34, 37, 24], 4, [1.8, -0.6]), 4: F('roundhouse', 30, [12, 16], leg_, 5, [1.6, -0.8]),
  11: F('bodyblow', 22, [8, 11], HIT, 3, [0.8, -0.4]), 112: F('uppercut', 28, [9, 13], up_, 8, [1.4, -4.6], { ...BIG, name: 'Krop og opercut' }),
  12: F('cross', 21, [7, 11], HIT, 3, [1, -0.5]), 121: F('hook', 23, [8, 11], HIT, 4, [1.1, -0.5]), 1212: F('backfist', 32, [14, 18], [0, -36, 34, 28], 10, [4.4, -2.4], { ...BIG, name: 'Drejeslag' }),
  122: F('uppercut', 28, [9, 13], up_, 8, [1.2, -5], { ...BIG, name: 'Opercut' }),
  123: F('knee', 24, [8, 12], HIT, 4, [0.8, -0.6]), 1234: F('spinkick', 36, [16, 20], leg_, 13, [5.4, -3], { ...BIG, name: 'Snurrespark' }),
  124: F('roundhouse', 32, [12, 16], leg_, 9, [4.4, -2.6], { ...BIG, name: 'Rundspark' }),
  13: F('lowkick', 21, [8, 11], low_, 3, [0.6, -0.3]), 14: F('spinkick', 36, [16, 20], leg_, 8, [4.4, -2.4], BIG),
  21: F('elbow', 23, [8, 11], HIT, 4, [1, -0.5]), 212: F('uppercut', 28, [9, 13], up_, 8, [1.4, -4.6], BIG), 24: F('spinkick', 36, [16, 20], leg_, 8, [4.4, -2.4], BIG),
  33: F('roundhouse', 28, [12, 16], leg_, 4, [1, -0.5]), 334: F('axekick', 34, [15, 20], axe_, 11, [1.6, -5], { ...BIG, name: 'Øksespark' }),
  34: F('roundhouse', 29, [12, 16], leg_, 4, [1, -0.5]), 343: F('sidekick', 26, [9, 13], [0, -34, 37, 24], 4, [1.2, -0.5]), 3434: F('spinkick', 36, [16, 20], leg_, 12, [5.4, -3], { ...BIG, name: 'Sparkestorm' }),
  43: F('sidekick', 27, [9, 13], [0, -34, 37, 24], 4, [1.6, -0.5]), 44: F('spinkick', 36, [16, 20], leg_, 8, [4.4, -2.4], BIG),
  d1: F('bodyblow', 23, [8, 11], HIT, 4, [1, -0.4]), d2: F('uppercut', 28, [9, 13], up_, 7, [1.2, -5], { ...BIG, name: 'Opercut' }), d3: F('lowkick', 22, [8, 11], low_, 4, [0.6, -0.3]), d4: { ...MOVES.sweep, dmg: 6, big: true, name: 'Fejespark' },
  f1: F('elbow', 24, [8, 11], HIT, 5, [1.6, -0.6]), f2: F('hook', 27, [10, 13], HIT, 8, [4, -2.4], { ...BIG, name: 'Svinger' }), f3: F('knee', 24, [8, 12], HIT, 5, [1, -0.8]), f4: F('axekick', 34, [15, 20], axe_, 9, [2, -4.6], { ...BIG, name: 'Øksespark' }),
  b1: F('backfist', 32, [14, 18], [0, -36, 34, 28], 8, [4, -2], BIG), b4: F('spinkick', 36, [16, 20], leg_, 9, [4.8, -2.6], BIG),
  F1: { ...MOVES.dash, dmg: 9, name: 'Springende slag' }, F3: F('airkick', 26, [5, 18], [-2, -32, 36, 32], 9, [4.4, -2.8], { ...BIG, rise: -2.4, name: 'Flyvespark' }),
  kast: F('toss', 40, [21, 23], [-4, -40, 44, 40], 14, [4.8, -3.6], { ...BIG, grab: true, name: 'Kast' }),
};
// Vises under pausemenuen og Styring
const COMBOS = [['122', 'Opercut: slå ham op i luften'], ['1212', 'Drejeslag'], ['1234', 'Snurrespark'], ['124', 'Rundspark'], ['334', 'Øksespark'], ['3434', 'Sparkestorm'],
  ['f2', 'Svinger: bryder paraden'], ['d4', 'Fejespark'], ['F1', 'Springende slag'], ['F3', 'Flyvespark'], ['1+3', 'Kast: kan ikke pareres']];

// Oversætter knapperne, mens der slås på næver
function fightKeys(p, K, P, ix) {
  const pad = G.pad.on, last = p.chain > 0 || p.state === 'attack' ? String(p.string || '').slice(-1) : '';
  let b = '';
  if (pad) b = P.reload ? '1' : P.super ? '2' : P.jump ? '3' : P.duck ? '4' : '';
  else b = P.lp ? '1' : P.rp ? '2' : P.lk ? '3' : P.rk ? '4' : P.attack ? (last === '1' || last === '3' ? '2' : '1') : P.special ? (last === '1' || last === '3' ? '4' : '3') : ''; // musen skifter selv mellem venstre og højre
  const sup = pad ? P.fire : P.super, roll = P.roll || (pad ? P.attack && !P.fire : P.jump && !P.up), both = pad ? P.reload && P.jump : P.lp && P.lk;
  P.super = sup; P.roll = roll; P.jump = P.up;
  P.attack = P.special = P.reload = P.duck = P.sneak = P.sprint = false;
  p.btn = b;
  p.pressT = p.pressT || {};
  if (b) p.pressT[b] = G.time;
  if (both || b && '13'.includes(b) && G.time - (p.pressT[b === '1' ? '3' : '1'] || -99) < 7) p.btn = 'kast';
  // To hurtige tryk samme vej: spring frem eller tilbage
  if (p.dashT > 0) p.dashT--;
  const d = P.right ? 1 : P.left ? -1 : 0;
  if (d) {
    if (p.tapDir === d && G.time - p.tapT < 17 && p.ground && p.state === 'free') { p.dashT = 13; p.dashD = d; p.tapT = -99; if (d !== p.dir) p.inv = Math.max(p.inv, 9); G.audio.play('roll'); G.burst(p.x, p.y, 4, ['#8d8577'], 1.2, 12); }
    else p.tapT = G.time;
    p.tapDir = d;
  }
}
// Finder slaget ud fra knappen, retningen og det, der er slået lige før
function fightMove(p, b, ix, foe) {
  const chain = p.chain > 0 ? p.string || '' : '', rel = !ix ? '' : ix === p.dir ? 'f' : 'b', kick = b === '3' || b === '4';
  let key = chain + b;
  if (b === 'kast') key = 'kast';
  else if (!p.ground) key = '';
  else if (p.dashT > 0 && p.dashD === p.dir) key = kick ? 'F3' : 'F1';
  else if (G.held.down) key = 'd' + b;
  else if (!chain && FIGHT[rel + b]) key = rel + b;
  else if (!FIGHT[key]) key = b;
  const m = key ? FIGHT[key] : MOVES.air, dist = foe ? Math.abs(foe.x - p.x) : 99;
  p.move = m; p.string = /^\d+$/.test(key) ? key : '';
  if (m.rise) { p.vy = m.rise; p.ground = false; p.vx = p.dir * 4.4; }
  if (m.grab && !(dist < 40 && foe.ground && !['air', 'down', 'up', 'clash', 'last'].includes(foe.mode))) { p.move = FIGHT[1]; p.string = '1'; }
  else if (m.grab) { foe.set('hurt'); foe.vx = 0; p.grab = foe; }
  p.step2 = m.lunge || (foe && dist < 90 ? clamp((dist - 21) / p.move.hit[0], 0, 4.4) : 0.9);
  if (p.step2 > 3) G.fx('ghost', { x: p.x, y: p.y, look: p.look, pose: p.pose, dir: p.dir, life: 14 });
  p.dashT = 0; p.stay2 = false;
  setState(p, 'attack');
}

G.makePlayer = (who, x, y) => ({
  who, look: LOOKS[who.id], x, y, w: 14, h: 32, vx: 0, vy: 0, dir: 1, ground: false, ride: null, drop: 0,
  hp: who.hp, ammo: who.gun.mag, reload: 0, rate: 0, aimT: 0, aimA: 0, spark: 0, crouch: false, hidden: false, calm: 0, hack: 0, state: 'free', t: 0, step: 0, chain: 0,
  jumps: 0, coyote: 0, buffer: 0, rollB: 0, inv: 0, dodgeCd: 0, spin: 0, spinDir: 1, vault: 0, runT: 0,
  pose: POSE.idle(0), stay: false, guardT: 0, lock: null, hitSet: new Set(), combo: 0, comboT: 0, sway: 0, sprint: false, block: false, blockT: 0,
});
const setState = (p, s) => { p.state = s; p.t = 0; p.hitSet.clear(); };

G.hurtPlayer = (dmg, fromX, light) => { // light: et almindeligt slag i nævekampen, så flere kan ramme i træk
  const p = G.player;
  if (p.inv > 0 || ['dead', 'win', 'super', 'watch', 'floored'].includes(p.state)) return false;
  p.hp -= dmg;
  p.calm = 0;
  p.inv = light ? 9 : 80;
  p.combo = 0;
  p.vx = (p.x < fromX ? -1 : 1) * (light ? 1 : 2.2);
  p.vy = light ? 0 : -2.2;
  p.spin = 0;
  p.h = 32; p.crouch = p.stay = p.sprint = false; p.guardT = 150;
  setState(p, p.hp <= 0 ? 'dead' : 'hurt');
  G.shake = 6; G.stop = 3;
  G.audio.play('hurt');
  G.rumble(260, 0.9);
  G.burst(p.x, p.y - 18, 10, ['#fff', '#ff5e57'], 2);
  return true;
};

G.strike = (e, dmg, kx, ky, big) => {
  const p = G.player;
  if (!e.hurt(dmg, kx, ky, big)) return false;
  p.combo++; p.comboT = 100;
  p.spark = Math.min(100, p.spark + dmg * 1.1);
  G.burst(e.x, e.y - e.h / 2, big ? 12 : 5, ['#fff', p.look.color, '#ffd56b'], big ? 3 : 2, 18);
  if (G.fists && big) { G.slow = 16; G.punch = 1; G.fx('speed', { life: 14 }); }
  return true;
};

// own: spillerens eksplosion rammer fjender, ellers rammer den spilleren
G.explode = (x, y, r, dmg, own) => {
  G.fx('boom', { x, y, r, life: 18 });
  G.burst(x, y, 22, ['#fff2c0', '#ffb347', '#ff5e3a', '#5b3a4a'], 3.4, 30);
  G.audio.play('boom');
  G.rumble(320, 0.8);
  G.shake = Math.max(G.shake, 5);
  const near = e => Math.hypot(clamp(x, e.x - e.w / 2, e.x + e.w / 2) - x, clamp(y, e.y - e.h, e.y) - y) < r;
  if (own) { for (const e of G.enemies) if (e.hp > 0 && near(e)) G.strike(e, dmg, e.x < x ? -3 : 3, -3, true); }
  else if (near(G.player)) G.hurtPlayer(dmg, x);
};

function melee(p, a) {
  if (p.t < a.hit[0] || p.t > a.hit[1]) return;
  if (p.t === a.hit[0] && !a.quiet) {
    G.audio.play('swing');
    G.fx('arc', { x: p.x, y: p.y - 18, dir: p.dir, r: a.box[2] - 4, c: p.look.color, up: a.up, life: 10 });
  }
  const b = { x: p.dir > 0 ? p.x + a.box[0] : p.x - a.box[0] - a.box[2], y: p.y + a.box[1], w: a.box[2], h: a.box[3] };
  for (const e of G.enemies) {
    if (e.hp <= 0 || p.hitSet.has(e) || !G.hits(b, G.box(e)) || (a.quiet && !e.held)) continue;
    p.hitSet.add(e);
    const sneak = e.unaware && !e.boss;
    if (a.grab && e.mode === 'block') e.set('walk');
    if (sneak) { G.fx('label', { x: e.x, y: e.y - 46, vy: -0.4, s: 'SLÅET UD', c: '#6fe08a', life: 60 }); }
    if (!G.strike(e, sneak ? 99 : a.dmg, a.k[0] * p.dir, a.k[1], a.big || sneak)) { G.stop = 2; G.rumble(60, 0.3); continue; }
    G.stop = a.big || sneak ? 4 : 2;
    if (a.name) { p.trick = a.name; p.trickT = 80; }
    if (a.big) G.shake = Math.max(G.shake, 4);
    G.audio.play(a.big || sneak ? 'heavy' : 'hit');
    G.rumble(a.big || sneak ? 170 : 80, a.big || sneak ? 0.7 : 0.35);
    if (!p.ground && p.vy > -1 && !a.up) p.vy = -1.6;
  }
}

// Retningen fra skulderen mod musen. Uden mus skydes der lige frem, eller skråt med op.
// Controller: LT løfter våbnet og låser på den nærmeste fjende. Højre stick kan sigte frit imens.
function padAim(p) {
  const { ax, ay, aiming } = G.pad, ix = ((G.held.right ? 1 : 0) - (G.held.left ? 1 : 0)) * (p.hack ? -1 : 1);
  if (aiming && Math.abs(ax) > 0.15) p.dir = Math.sign(ax);
  const want = aiming ? Math.atan2(ay, Math.max(Math.abs(ax), 0.02)) : 0;
  let best = null, score = 1e9, lock = null;
  for (const e of G.enemies) {
    const side = Math.sign(e.x - p.x) || 1, dx = Math.abs(e.x - p.x), dy = e.y - e.h * 0.6 - shoulder(p), a = Math.atan2(dy, dx), off = Math.abs(a - want), d = Math.hypot(dx, dy);
    if (e.hp <= 0 || dx < 6 || d > 230 || (aiming && side !== p.dir) || off > (aiming ? 0.2 : 0.8) || Math.abs(e.x - G.cam.x - G.VW / 2) > G.VW / 2) continue;
    const steps = Math.ceil(d / 8);
    let clear = true;
    for (let i = 1; i < steps && clear; i++) clear = !G.solidAt(p.x + dx * side * i / steps, shoulder(p) + dy * i / steps);
    const s = aiming ? off : e === p.lock ? 0 : d + (side === (ix || p.dir) ? 0 : 130); // bliv på målet, og foretræk dem foran
    if (clear && s < score) { score = s; best = a; lock = e; }
  }
  p.lock = lock;
  if (lock) { if (!aiming) p.dir = Math.sign(lock.x - p.x) || p.dir; return clamp(best, -1.45, 1.1); }
  if (!aiming && ix) p.dir = ix;
  return aiming ? clamp(want, -1.57, 1.1) : G.held.up ? -0.8 : 0;
}
const shoulder = p => p.y - (p.crouch ? 17 : 26);
function aimAngle(p) {
  if (G.pad.on || G.touch.on) return padAim(p); // på mobil finder våbnet selv målet
  if (!G.mouse.on) return G.held.up ? -0.8 : 0;
  const dx = G.mouse.x / G.Z + G.cam.x - p.x, dy = G.mouse.y / G.Z + G.cam.y - shoulder(p);
  if (Math.abs(dx) > 4) p.dir = Math.sign(dx);
  return clamp(Math.atan2(dy, Math.max(Math.abs(dx), 3)), -1.45, 1.1);
}
function shoot(p) {
  const g = p.who.gun;
  p.aimT = 40;
  p.aimA = aimAngle(p);
  if (p.rate || p.reload) return;
  if (p.ammo <= 0) { p.reload = g.reload; G.audio.play('empty'); return; }
  p.ammo--;
  p.rate = g.rate;
  p.rec = Math.min(1, (p.rec || 0) + (g.rate < 8 ? 0.45 : 0.9));
  const a = p.aimA + rnd(-g.spread, g.spread), len = p.look.weapon === 'smg' ? 23 : 18;
  const x = p.x + Math.cos(a) * len * p.dir, y = shoulder(p) + Math.sin(a) * len;
  G.shots.push({ kind: 'bullet', own: true, x: p.x + Math.cos(a) * 8 * p.dir, y: shoulder(p) + Math.sin(a) * 8, vx: Math.cos(a) * 8 * p.dir, vy: Math.sin(a) * 8, dmg: g.dmg, t: 0 });
  G.fx('flash', { x, y, life: 4 });
  G.audio.play('gun');
  G.noise(p.x);
  G.rumble(60, 0.25);
  if (!p.ammo) p.reload = g.reload;
}
G.noise = x => { for (const e of G.enemies) if (Math.abs(e.x - x) < 190) e.wake(); };

// En vagt lige foran dig, som ikke har set dig
const victim = (p, ix) => G.enemies.find(e => e.hp > 0 && e.unaware && !e.boss && Math.abs(e.y - p.y) < 20 && Math.abs(e.x - p.x) < 34 && (e.x - p.x) * (ix || p.dir) > -6 && (e.x - p.x) * e.dir > -4);

// Slag møder slag: hamr løs på knapperne for at vinde
G.startClash = e => {
  const p = G.player;
  setState(p, 'clash'); p.inv = 100; p.mash = 0; p.clashX = clamp((p.x + e.x) / 2, G.arena.x0 + 40, G.arena.x1 - 40);
  e.set('clash');
  G.audio.play('heavy'); G.fx('speed', { life: 20 }); G.punch = 1;
};
function clash(p, e) {
  if (!e || e.mode !== 'clash') return setState(p, 'free');
  const P = G.pressed;
  if (p.btn) p.mash++;
  p.buffer = 0;
  p.x = lerp(p.x, p.clashX - p.dir * 14, 0.3); e.x = lerp(e.x, p.clashX + p.dir * 14, 0.3);
  p.vx = e.vx = 0;
  if (p.t % 5 === 0) {
    const y = p.y - rnd(18, 34);
    G.audio.play(p.t % 10 ? 'hit' : 'block'); G.rumble(60, 0.4); G.shake = Math.max(G.shake, 3);
    G.burst(p.clashX + rnd(-5, 5), y, 6, ['#fff', '#ffd56b', '#ff7a3a'], 2.6, 14);
    G.fx('spark', { x: p.clashX + rnd(-6, 6), y, r: rnd(7, 13), life: 8 });
  }
  if (p.t < 85) return;
  setState(p, 'free');
  if (p.mash >= 8) { p.inv = 30; e.set('walk'); G.fx('label', { x: p.x, y: p.y - 52, vy: -0.4, s: 'Du vandt!', c: '#6fe08a', life: 60, k: 1.4 }); G.strike(e, 9, p.dir * 5, -3.4, true); G.audio.play('heavy'); }
  else { p.inv = 0; e.set('walk'); G.hurtPlayer(9, e.x); }
}

// Næveregn: den gule måler i nævekampen
function fistSuper(p) {
  const e = G.enemies.find(q => q.boss);
  if (!e || e.beaten) return setState(p, 'free');
  if (p.t < 8) { p.dir = Math.sign(e.x - p.x) || p.dir; if (p.t % 2) G.fx('ghost', { x: p.x, y: p.y, look: p.look, pose: p.pose, dir: p.dir, life: 14 }); p.x = lerp(p.x, e.x - p.dir * 22, 0.4); }
  if (p.t < 52) { e.set('hurt'); e.safe = 0; e.vx = 0; }
  if (p.t >= 8 && p.t < 50 && p.t % 5 === 0) {
    G.strike(e, 1.6, p.dir * 0.5, 0); e.taken = 0; G.stop = 1; G.shake = Math.max(G.shake, 3);
    G.audio.play('hit'); G.rumble(60, 0.5);
    G.fx('spark', { x: e.x - p.dir * 6, y: e.y - rnd(16, 34), r: rnd(6, 11), life: 8 });
  }
  if (p.t === 56) { G.strike(e, 9, p.dir * 3.4, -5.4, true); G.audio.play('heavy'); G.shake = 9; G.stop = 6; }
}

function doSuper(p) {
  p.vx = 0;
  p.vy = 0;
  if (p.t === 1) { G.audio.play('super'); G.rumble(700, 0.5); p.fistSuper = !!G.fists; }
  if (p.fistSuper) { fistSuper(p); if (p.t > 72) setState(p, 'free'); return; }
  if (p.who.id === 'anders') {
    if (p.t === 30) {
      G.audio.play('zap'); G.shake = 8;
      G.fx('hack', { life: 30 });
      for (const e of G.enemies) if (Math.abs(e.x - p.x) < 230) {
        G.strike(e, 8, 0, -1, true);
        if (e.hp > 0) { e.stun = e.boss ? 50 : 170; e.zapped = e.stun; }
      }
    }
  } else if (p.who.id === 'bob') {
    if (p.t > 14 && p.t % 3 === 0) {
      const a = p.t * 0.55;
      G.shots.push({ kind: 'bullet', own: true, x: p.x, y: p.y - 20, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, dmg: 3, t: 0 });
      G.shots.push({ kind: 'bullet', own: true, x: p.x, y: p.y - 22, vx: p.dir * 8, vy: rnd(-0.8, 0.8), dmg: 3, t: 0 });
      G.audio.play('gun');
    }
  } else if (p.t > 10 && p.t % 10 === 0) {
    G.shots.push({ kind: 'grenade', own: true, x: p.x, y: p.y - 28, vx: p.dir * (p.t / 16), vy: -3.4, t: 0, fuse: 45 });
  }
  if (p.t > 62) setState(p, 'free');
}

G.updatePlayer = p => {
  const K = G.held, P = G.pressed, h = p.who, foe = G.fists && G.enemies.find(e => e.boss);
  p.t++;
  for (const k of ['inv', 'dodgeCd', 'buffer', 'rollB', 'coyote', 'drop', 'rate', 'aimT', 'hack', 'vault', 'chain']) if (p[k] > 0) p[k]--;
  if (p.comboT > 0 && --p.comboT === 0) p.combo = 0;
  if (p.trickT > 0) p.trickT--;
  if (G.fists) fightKeys(p, K, P); else p.btn = '';
  if (P.reload && !G.fists && !p.reload && p.ammo < h.gun.mag) p.reload = h.gun.reload;
  if (++p.calm > 240 && p.hp > 0 && p.hp < h.hp * 0.6) p.hp += 0.12; // får vejret igen, når der er ro
  if (p.reload > 0 && --p.reload === 0) { p.ammo = h.gun.mag; G.audio.play('reload'); }

  let ix = (K.right ? 1 : 0) - (K.left ? 1 : 0), grav = 0.24, control = true;
  if (p.hack) ix = -ix; // direktørens fjernbetjening bytter om på styringen
  if (P.jump) p.buffer = 7;
  if (P.roll) p.rollB = 8;
  // B: rul når du bevæger dig (også dukket), ellers duk dig eller rejs dig. C: duk dig eller rejs dig
  if (P.duck) { if (ix || !p.ground) p.rollB = 8; else p.stay = !p.crouch; }
  if (P.sneak) p.stay = !p.crouch;
  // L3 eller Shift: sprint, til du slipper retningen, dukker dig eller sigter
  if (P.sprint) p.sprintB = 14; else if (p.sprintB) p.sprintB--;
  if (!G.fists && ix && (p.sprintB || (!G.pad.on && K.sprint)) && !p.sprint) { p.sprint = true; p.sprintB = 0; p.stay = false; }
  if (p.sprint && (!ix || G.fists || (G.pad.on ? K.aim : !K.sprint) || p.aimT > 6 || p.stay)) p.sprint = false;
  if (P.jump) p.stay = false;
  if (p.guardT > 0) p.guardT--;
  if (!K.aim) p.lock = null;
  if (G.fists) p.aimT = 0;
  // Nævekamp: hold paraden oppe
  const back = foe && ix === -p.dir && ['attack', 'fly'].includes(foe.mode) && Math.abs(foe.x - p.x) < 110, guard = !!G.fists && (back || !!(G.pad.on ? K.aim : K.sprint));
  p.block = guard && p.state === 'free' && p.ground && !p.crouch && !p.dashT;
  p.blockT = G.fists && (ix === -p.dir || guard) ? p.blockT + 1 : 0; // hvor længe paraden har været holdt
  if (p.blockHit) p.blockHit--;

  const act = () => {
    if (P.super && p.spark >= 100) { p.spark = 0; p.spin = 0; setState(p, 'super'); return; }
    if ((p.rollB || (P.down && ix && !G.pad.on && !G.touch.on && !G.fists)) && p.ground && !p.dodgeCd) { // løb + S, eller B på controlleren
      p.rollB = 0; p.rollStay = p.crouch && p.stay; p.rollFast = p.sprint; p.stay = false;
      p.dodgeCd = 36; p.inv = Math.max(p.inv, 24);
      p.dir = ix || p.dir; p.spin = 0;
      G.audio.play('roll');
      G.burst(p.x, p.y, 5, ['#8d8577', '#5e584e'], 1.1, 16);
      setState(p, 'dodge');
      return;
    }
    if (G.fists) { if (p.btn) { p.spin = 0; p.guardT = 150; fightMove(p, p.btn, ix, foe); } return; }
    if (!P.attack) return;
    p.spin = 0; p.guardT = 150; p.step2 = 0;
    if (K.down && !p.ground) { setState(p, 'dive'); p.vy = -1.5; return; }
    if (K.up) { p.move = MOVES.up; p.vy = Math.min(p.vy, MOVES.up.rise); }
    else if (!p.ground) p.move = MOVES.air;
    else if (victim(p, ix)) { // kom bagfra uden at blive set
      const e = victim(p, ix);
      p.dir = Math.sign(e.x - p.x) || p.dir; p.move = MOVES.sneak; p.stay2 = p.stay;
      p.step2 = clamp((Math.abs(e.x - p.x) - 9) / 12, 0, 3);
      e.held = 50; e.vx = 0; e.dir = p.dir;
      G.audio.play('vault');
    } else if (p.crouch) { p.move = MOVES.sweep; p.stay2 = p.stay; p.step2 = 0.5; }
    else if (p.sprint) { p.move = MOVES.dash; p.step2 = MOVES.dash.lunge; if (ix) p.dir = ix; }
    else {
      p.step = p.chain > 0 ? (p.step + 1) % 4 : 0;
      const pool = MOVES.combo[p.step];
      p.move = pool[Math.random() * pool.length | 0];
      if (ix) p.dir = ix;
      // Er der kun en fjende bag dig, vender du dig om
      const at = d => G.enemies.some(e => e.hp > 0 && Math.abs(e.y - p.y) < 30 && (e.x - p.x) * d > -4 && Math.abs(e.x - p.x) < 44);
      if (!at(p.dir) && at(-p.dir)) p.dir *= -1;
      // Træd frem mod den nærmeste fjende, så slaget når
      const near = G.enemies.filter(e => e.hp > 0 && Math.abs(e.y - p.y) < 30 && (e.x - p.x) * p.dir > -8 && Math.abs(e.x - p.x) < 62).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      p.step2 = near ? clamp((Math.abs(near.x - p.x) - 21) / p.move.hit[0], 0, 3.4) : 0.9;
    }
    setState(p, 'attack');
  };

  if (p.state === 'free') {
    if (foe && Math.abs(foe.x - p.x) > 8 && p.ground) p.dir = Math.sign(foe.x - p.x);
    else if (ix && !p.aimT) p.dir = ix;
    act();
    if (p.state === 'free' && !G.fists && G.pad.on && K.aim) p.aimT = Math.max(p.aimT, 10);
    if (p.state === 'free' && !G.fists && K.special) shoot(p);
    if (G.pad.on && p.lock && p.lock.hp <= 0) p.lock = null;
  }
  if (p.state === 'attack') {
    const a = p.move;
    control = !p.ground;
    if (p.ground) p.vx = a.quiet ? (p.t <= 12 ? p.dir * p.step2 : 0) : p.t <= a.hit[0] + (a.lunge ? 4 : 0) ? p.dir * p.step2 : p.vx * 0.72;
    melee(p, a);
    if (a.grab && p.grab && p.t < 21) { p.grab.set('hurt'); p.grab.vx = 0; p.grab.x = lerp(p.grab.x, p.x + p.dir * 17, 0.3); }
    if (G.fists && p.btn === 'kast' && p.t < 8 && p.ground && a !== FIGHT.kast) return fightMove(p, 'kast', ix, foe);
    if (p.t > 3) { if (G.fists) { if (p.btn && p.btn !== 'kast') p.queued = p.btn; } else if (p.t > 4 && P.attack) p.queued = 'attack'; }
    if (a.quiet) { p.queued = false; if (p.t >= a.dur) { setState(p, 'free'); p.stay = p.stay2; } }
    else if (p.t > a.hit[1] && ((P.down && !G.fists) || p.rollB || P.jump)) { setState(p, 'free'); if (P.down || p.rollB) act(); }
    else if (p.t >= a.dur || (p.queued && p.t > a.hit[1] + 3 && p.ground)) {
      p.chain = 16;
      setState(p, 'free');
      if (a.low) p.stay = p.stay2;
      if (p.queued) { if (G.fists) p.btn = p.queued; else P[p.queued] = true; p.queued = false; act(); }
    }
  } else p.queued = false;
  if (p.state === 'dodge') {
    control = false;
    p.vx = p.dir * lerp(p.rollFast ? 4.5 : 3.7, p.rollFast ? 3 : 2.1, p.t / ROLL);
    if (p.t === 9 || p.t === 17) G.burst(p.x - p.dir * 4, p.y, 3, ['#8d8577', '#5e584e'], 0.9, 14);
    if (p.t >= ROLL) { setState(p, 'free'); if (K.duck || p.rollStay) p.stay = true; }
  }
  if (p.state === 'dive') {
    control = false;
    p.vx = p.dir * 1.8; p.h = 32;
    if (p.t > 8) p.vy = 6.5;
    if (p.t > 8 && p.ground) {
      G.shake = 6;
      G.audio.play('heavy');
      G.rumble(200, 0.8);
      G.fx('wave', { x: p.x, y: p.y, r: 34, c: '#fff', life: 14 });
      G.burst(p.x, p.y, 14, ['#fff', '#8d8577'], 2.8);
      for (const e of G.enemies) if (Math.abs(e.x - p.x) < 34 + e.w / 2 && Math.abs(e.y - p.y) < 34) G.strike(e, 5, e.x < p.x ? -1.5 : 1.5, -4, true);
      setState(p, 'land');
    }
  }
  if (p.state === 'land') { control = false; p.vx *= 0.6; if (p.t > 10) setState(p, 'free'); }
  if (p.state === 'hurt') { control = false; if (p.t > 20) setState(p, 'free'); }
  if (p.state === 'dead') { control = false; p.vx *= 0.95; }
  if (p.state === 'watch') { control = false; p.vx *= 0.8; if (foe) p.dir = Math.sign(foe.x - p.x) || p.dir; }
  if (p.state === 'floored') { control = false; p.vx *= p.ground ? 0.85 : 0.99; } // Pablo har slået ham omkuld
  if (p.state === 'win') { control = false; p.vx *= 0.8; }
  if (p.state === 'super') { control = false; grav = 0; doSuper(p); }
  if (p.state === 'clash') { control = false; clash(p, foe); }

  // Duk: C, eller hold S når du står stille. Rejs dig kun, hvis der er plads
  const low = p.ground && p.state === 'free' && (p.stay || (K.down && (p.crouch || !ix || G.fists)));
  const blocked = p.crouch && (G.solidAt(p.x - 5, p.y - 30) || G.solidAt(p.x + 5, p.y - 30));
  p.crouch = low || (blocked && p.ground && p.state === 'free');
  p.h = p.crouch || p.state === 'dodge' ? 23 : 32;
  p.hidden = p.crouch && !p.aimT && G.level.bushes.some(b => p.x > b.x && p.x < b.x + b.w);

  if (control) {
    p.vx = lerp(p.vx, ix * h.speed * (p.crouch ? 0.5 : p.block ? 0.3 : p.sprint ? SPRINT : (G.touch.on ? G.touch.slow : G.pad.on && (G.pad.slow || K.aim)) ? 0.5 : foe ? 0.85 : 1), p.ground ? 0.28 : 0.13);
    if (Math.abs(p.vx) < 0.04) p.vx = 0;
  }

  if (p.dashT > 0 && p.state === 'free' && p.ground) p.vx = p.dashD * (p.dashD === p.dir ? 3.9 : 3.3);

  if (p.state === 'free') {
    // Parkour: løb ind i en lav forhindring eller grib en kant, så svinger du dig over
    if (p.wall && ix === p.wall && !p.vault) {
      const front = p.x + p.wall * (p.w / 2 + 3), reach = p.ground ? 18 : 15;
      if (G.solidAt(front, p.y - 2) && !G.solidAt(front, p.y - reach) && !G.solidAt(front, p.y - reach - 26)) {
        p.vy = p.ground ? -3.1 : -2.7;
        p.vault = 20; p.spin = 0;
        p.vx = p.wall * 1.6;
        G.audio.play('vault');
        G.burst(p.x, p.y, 4, ['#8d8577'], 1.2, 14);
      }
    }
    if (p.vault > 6 && ix) p.vx = ix * h.speed * (p.sprint ? 1.2 : 1);
    p.sliding = !p.ground && p.wall && ix === p.wall && p.vy > 0;
    if (p.sliding) { p.vy = Math.min(p.vy, 0.9); p.spin = 0; }
    if (p.buffer > 0) {
      if ((K.down || p.stay) && p.ground && p.ride && p.ride.oneway) { p.drop = 10; p.buffer = 0; p.y += 1; }
      else if (p.ground || p.coyote > 0) {
        p.vy = -h.jump; p.buffer = p.coyote = 0; p.jumps = 1;
        G.audio.play('jump');
        G.burst(p.x, p.y, 5, ['#8d8577'], 1.2, 14);
      } else if (p.wall && ix === p.wall) {
        p.vy = -h.jump; p.vx = -p.wall * 3.2; p.dir = -p.wall; p.buffer = 0; p.jumps = 1;
        G.audio.play('jump');
      } else if (p.jumps < 2) {
        p.vy = -h.jump * 0.94; p.buffer = 0; p.jumps = 2;
        p.spin = 0.01; p.spinDir = ix && ix !== p.dir ? -1 : 1;
        G.audio.play('flip');
      }
    }
    if (!K.jump && !K.up && p.vy < -1.8 && p.jumps === 1 && !p.ground && !p.vault) p.vy *= 0.8; // kort tryk = lavt hop
  }
  if (p.spin && p.state === 'free') { p.spin += 0.23; if (p.spin > Math.PI * 2) p.spin = 0; }

  const wasGround = p.ground, fall = p.vy;
  p.vy = Math.min(p.vy + grav, p.state === 'dive' ? 7 : 5.5);
  G.move(p);
  if (p.ground) {
    p.jumps = 0; p.coyote = 7;
    if (p.state === 'free') p.spin = 0;
    if (!wasGround && fall > 3) G.burst(p.x, p.y, 6, ['#8d8577', '#8d7d6d'], 1.4, 16);
  } else if (p.jumps === 0 && p.coyote === 0) p.jumps = 1;

  // Positur glider mod målet, så bevægelserne bliver bløde
  let target, ease = 0.32;
  const s = p.state;
  if (s === 'attack') { target = track(CLIP[p.move.clip], p.t); ease = 0.7; }
  else if (s === 'dive') { target = track(CLIP.dive, p.t); ease = 0.6; }
  else if (s === 'dodge') { target = p.t < 5 ? POSE.reach() : p.t > ROLL - 5 ? POSE.crouch(0, false) : POSE.ball(); ease = 0.45; }
  else if (s === 'clash') { target = track(CLIP.flurry, p.t * 1.5, 16); ease = 0.8; }
  else if (p.spin) { target = POSE.tuck(); ease = 0.5; }
  else if (s === 'super' && p.fistSuper) { target = p.t < 8 ? POSE.sprint(2) : p.t < 52 ? track(CLIP.flurry, p.t * 1.7, 16) : track(CLIP.uppercut, p.t - 47); ease = 0.8; }
  else if (s === 'super') target = h.id === 'anders' ? POSE.radio() : POSE.aim(0, p.t % 6 / 6);
  else if (s === 'win') target = POSE.win(G.time);
  else if (s === 'hurt') { target = mix(POSE.headHit(), POSE.guard(G.time), smooth(clamp((p.t - 6) / 14, 0, 1))); ease = 0.5; }
  else if (s === 'dead') target = POSE.dead();
  else if (s === 'land') { target = POSE.land(); ease = 0.5; }
  else if (p.vault > 0) { target = track(CLIP.vault, 20 - p.vault); ease = 0.6; }
  else if (!p.ground) target = p.sliding ? POSE.wall(G.time) : POSE.air(p.vy);
  else if (p.crouch) { target = POSE.crouch(p.runT, Math.abs(p.vx) > 0.15); ease = 0.35; }
  else if (p.blockHit) { target = POSE.blockHit(); ease = 0.6; }
  else if (p.block) { target = Math.abs(p.vx) > 0.2 ? mix(POSE.move(p.runT, Math.abs(p.vx)), POSE.block(G.time), 0.55) : POSE.block(G.time); ease = 0.4; }
  else if (Math.abs(p.vx) > 1 && !foe && (!ix || ix !== Math.sign(p.vx))) { target = POSE.brake(); ease = 0.3; }
  else if (Math.abs(p.vx) > 0.4) { target = POSE.move(p.runT, Math.abs(p.vx)); ease = 0.5; }
  else {
    const near = G.enemies.some(e => e.hp > 0 && !e.unaware && Math.abs(e.x - p.x) < 100);
    target = p.aimT ? POSE.stance() : near || p.guardT ? POSE.guard(G.time) : POSE.idle(G.time);
    ease = 0.16;
  }
  if (s === 'free' && p.aimT && !p.spin) { // sigt med armene, mens benene løber videre
    p.aimA = aimAngle(p);
    target = POSE.withGun(target, p.aimA, p.rec);
    ease = 0.5;
  }
  if (s === 'watch') target = POSE.guard(G.time);
  if (s === 'dead' || s === 'floored') { target = p.t < 14 ? POSE.headHit() : POSE.limp(); ease = 0.2; }
  animate(p, target, ease);
};

const ROLL = 26, smooth = t => t * t * (3 - 2 * t);
G.drawPlayer = (c, p) => {
  const ghost = p.inv > 0 && p.inv > 9 && !['dodge', 'dead', 'floored', 'watch', 'attack', 'clash', 'super'].includes(p.state); // kan ikke rammes lige nu
  if (p.state === 'super') G.glow(c, p.x, p.y - 18, 60, p.look.color, 0.6);
  const dead = p.state === 'dead' || p.state === 'floored';
  const down = smooth(clamp(p.t / 24, 0, 1)), spin = dead ? -1.52 * down : p.spin * p.spinDir;
  c.globalAlpha = ghost ? 0.7 + 0.3 * Math.sin(p.t * 0.7) : 1;
  G.sprite(c, p.x, p.y + (dead ? 14 * down : 0), facing(p), false, b => G.drawMan(b, p.look, p.pose, {
    air: !p.ground && p.state !== 'dodge', spin, sway: p.sway,
    gun: false, roll: p.state === 'dodge' && p.t > 3 && p.t < ROLL - 2 ? smooth((p.t - 3) / (ROLL - 5)) : undefined, ...(p.aimT > 0 || (p.state === 'super' && !p.fistSuper && p.who.id !== 'anders') ? { gun: true } : {}),
  }));
  c.globalAlpha = 1;
  if (p.hidden) G.text(c, 'Skjult', p.x, p.y - 40, '#9fe3a8', 0.9, 0.5);
  if (p.hack) G.text(c, '? !', p.x, p.y - 52 + Math.sin(G.time * 0.3) * 2, '#ff5e57', 1, 0.5);
  if (p.reload && !G.fists) { box(c, INK, p.x - 11, p.y - 45, 22, 4); box(c, '#ffd56b', p.x - 10, p.y - 44, 20 * (1 - p.reload / p.who.gun.reload), 2); }
};
