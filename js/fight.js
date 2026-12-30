// Kampene mod håndlangeren, Pablo og direktøren. Én runde og ingen ur. Direktøren har tre liv: bliver hans bjælke tømt, rejser han sig og fylder den igen.
// Begge kæmpere følger præcis de samme regler. Spilleren styres af knapperne, modstanderen af brain().
const STAGE_W = 322, FZ = 2.05, FVW = 384 / FZ, FVH = 216 / FZ;
const STAGES = { // glows: [x, y, størrelse, farve] som andel af billedet
  'stage-gaard': { glows: [[0.617, 0.47, 60, '#ffb04a'], [0.688, 0.66, 9, '#ff3b3b'], [0.5, 0.59, 26, '#ff9a3a']], dust: '#cfc3ff' },
  'stage-bag': { glows: [], dust: '#ffd9a0' }, 'stage-scene': { glows: [], dust: '#9fd0ff' },
};
// Hvordan modstanderne kæmper. hp: hvor meget de kan tage, lives: hvor mange gange bjælken skal tømmes, air: hvor ofte de slår dig ned, når du hopper ind, guard: hvor ofte de parerer, wise: hvor ofte paraden er den rigtige, rest: pause mellem angreb, back: hvor ofte de slår igen lige efter en parade, et slag eller et fald, dmg: styrke
const POWER = 0.72; // al skade i kampene. Lavere = længere kampe
const STYLES = {
  hoej: { hp: 1.4, air: 0.4, guard: 0.62, wise: 0.62, rest: 24, back: 0.6, dmg: 1.22, near: ['1', '4', '2', '13', 'b4', 'f2', '11'], mid: ['f2', 'gun', 'gunlow', '4'], far: ['gun', 'gunlow', 'walk', 'gun'] },
  pablo: { hp: 1.45, air: 0.6, guard: 0.64, wise: 0.74, rest: 16, back: 0.66, dmg: 1.15, near: ['1132', '334', 'b1', 'g', '131', '341', '2242', 'f4'], mid: ['s1', 'f2', 'b4', 'walk', 'jump'], far: ['s2', 'run', 's1', 'run'] },
  bob: { hp: 1.45, air: 0.6, guard: 0.64, wise: 0.74, rest: 16, back: 0.66, dmg: 1.2, near: ['1132', '334', 'b1', 'g', '131', '341', 'f4'], mid: ['s1', 'f2', 'b4', 'walk', 'jump'], far: ['s2', 'run', 'gun', 'run'] },
  direktor: { hp: 0.78, lives: 3, air: 0.7, guard: 0.66, wise: 0.8, rest: 14, back: 0.7, dmg: 1.15, near: ['341', '113', 'b1', 'd1', 'g', '224', 'b4'], mid: ['f2', 'pulse', 's1', 'zone', '4'], far: ['gun', 'pulse', 'zone', 'gunlow', 'run'] },
};
const WIN_NAMES = { d1: 'Slutuppercut', b2: 'Farvelsparket', x: 'Sidste regn' };

G.bout = null;
const newFighter = (id, x, dir) => ({
  id, fig: id, look: LOOKS[id], x, y: 256, vx: 0, vy: 0, dir, face: dir, ground: true, hp: 100, was: 100, meter: 0, stam: 100, lives: 1, state: 'st', t: 0, hist: [], string: '', chain: 0, beat: 0,
  combo: 0, comboDmg: 0, juggle: 0, inv: 0, flash: 0, plan: { t: 0 }, blocked: 0,
});
const fset = (f, s) => { f.state = s; f.t = 0; };

function startBout(foeId, stage, o = {}) {
  G.load(stage); G.load('krop-' + foeId); G.load('krop-' + PLAYABLE[pick].id);
  G.particles = []; G.effects = []; G.shots = [];
  G.bout = { stage, foeId, ...o, phase: 'intro', t: 0, rage: 0, seen: {}, shots: [], me: newFighter(PLAYABLE[pick].id, 110, 1), foe: newFighter(foeId, 212, -1), cam: { x: (STAGE_W - FVW) / 2, y: 268 - FVH }, hint: '', hintT: 0, tries: G.lastFoe === foeId ? G.foeTries || 0 : 0 };
  G.lastFoe = foeId; G.fists = true;
  G.bout.foe.lives = G.bout.most = Math.min(STYLES[foeId].lives || 1, grad().liv);
}
// Bjælken er tom, men han har flere liv: han rejser sig, fylder den igen og bliver vildere. Du får også vejret
function lifeStep(B) {
  const { me, foe } = B, t = B.t;
  if (t < 50) foe.hp = 0; else if (t <= 110) { foe.hp = foe.was = (t - 50) / 60 * 100; me.hp = Math.min(100, me.hp + 0.8); }
  if (t < 48 && foe.state === 'down') foe.t = Math.min(foe.t, 20);
  if (t === 84) {
    G.audio.play('super'); G.shake = 9; G.punch = 1; G.rumble(400, 0.8); G.fx('speed', { life: 24 }); G.fx('wave', { x: foe.x, y: 256, r: 70, c: '#ff6a5a', life: 26 });
    const dir = Math.sign(me.x - foe.x) || 1; me.vx = dir * 5; if (me.ground && me.state === 'st') { fset(me, 'bstun'); me.low = false; }
  }
  if (t > 118) { B.phase = 'fight'; B.t = 0; B.shots = []; foe.rest = 10; }
}

// ---------- Spillerens knapper ----------
function fightInput(f) {
  const K = G.held, P = G.pressed, pad = G.pad.on;
  let btn = P.hp ? '1' : P.hk ? '2' : P.lp ? '3' : P.lk ? '4' : P.grab ? 'g' : '';
  if (pad) btn = P.reload ? '1' : P.super ? '2' : P.jump ? '3' : P.duck ? '4' : P.roll ? 'g' : '';
  else if (!btn && P.attack) btn = K.down ? '1' : '1'; else if (!btn && P.special) btn = '2'; // musen: højre slår, venstre sparker
  return { left: K.left, right: K.right, up: K.up, down: K.down, block: pad ? K.aim : K.sprint || K.block, run: pad ? K.attack && !K.fire : K.jump && !K.up, btn, super: pad ? P.fire : P.super };
}
// Retningerne huskes et øjeblik, så ned, frem + slag kan give et specialangreb
function remember(f, I) {
  const d = I.down ? 'd' : (f.dir > 0 ? I.right : I.left) ? 'f' : (f.dir > 0 ? I.left : I.right) ? 'b' : '';
  if (d !== f.lastD) { f.lastD = d; if (d) f.hist.push([d, G.time]); if (f.hist.length > 6) f.hist.shift(); }
}
const didSeq = (f, a, b) => { const h = f.hist, n = h.length; return n > 1 && h[n - 1][0] === b && h[n - 2][0] === a && G.time - h[n - 1][1] < 16 && G.time - h[n - 2][1] < 34; };

function pickKey(f, b, I) {
  if (!f.ground) return 'a';
  if (b === 'g') return 'g';
  if (didSeq(f, 'd', 'f') && MV['s' + b] && b !== '4') return 's' + b;
  if (didSeq(f, 'd', 'b') && b === '4') return 's4';
  const fw = f.dir > 0 ? I.right : I.left, bw = f.dir > 0 ? I.left : I.right, pre = I.down ? 'd' : bw ? 'b' : fw ? 'f' : '';
  if (f.chain > 0 && f.string && MV[f.string + b] && pre !== 'd' && pre !== 'b') return f.string + b;
  return MV[pre + b] ? pre + b : b;
}
function attack(f, o, key) {
  const m = MV[key], d = Math.abs(o.x - f.x);
  f.m = m; f.key = key; f.string = /^\d+$/.test(key) ? key : ''; f.done = f.stuck = false; f.queued = null; f.hist = [];
  f.step = m.lunge ? 0 : clamp((d - 24) / m.hit[0], 0, 2.1);
  if (!m.air) fset(f, 'atk'); else { f.airAtk = true; f.t = 0; }
}

// ---------- Modstanderens hjerne ----------
function brain(f, o, B) {
  const S = STYLES[f.id], I = {}, d = Math.abs(o.x - f.x), p = f.plan, to = f.dir > 0 ? 'right' : 'left', away = f.dir > 0 ? 'left' : 'right';
  const g = grad(), hard = clamp(1 + B.rage * 0.1 - B.tries * 0.07, 0.75, 1.25) * g.klog;
  if (p.t > 0) p.t--;
  // Så du slaget komme? Så parér, højt eller lavt
  const threat = o.state === 'atk' && o.t === 2 && d < (o.m.lunge ? 110 : 62) || (o.airAtk && o.t === 2 && d < 70);
  const same = o.state === 'atk' ? B.seen[o.key] || 0 : 0; // bruger du det samme hele tiden, lærer han det
  if (o.state === 'atk' && o.t === 2) { for (const k in B.seen) B.seen[k] *= 0.8; B.seen[o.key] = same + 1; }
  if (threat && f.state === 'st' && Math.random() < S.guard * hard + ((f.combo > 2 ? 0.3 : 0) + Math.min(0.24, same * 0.08)) * g.klog) {
    const lv = o.airAtk ? 'over' : o.m.lv, right = Math.random() < S.wise * hard + same * 0.05 * g.klog, low = right ? lv === 'low' || (lv === 'high' && Math.random() < 0.3) : Math.random() < 0.6 ? lv !== 'low' : lv === 'low';
    p.act = 'guard'; p.low = low; p.t = 26;
  }
  if (p.back) { p.back = false; if (Math.random() < S.back * hard && d < 60) { p.t = 0; p.act = ''; p.keys = [...[['3', '33'], ['f4'], ['4'], ['1', '11']][Math.random() * 4 | 0]]; f.rest = Math.min(f.rest || 0, 20); } }
  // Hopper du ind over ham, slår han dig ned. Rammer du ved siden af, straffer han det
  if (o.ground) p.air = false; else if (!p.air && o.vy > -2.5 && d < 60 && f.state === 'st') { p.air = true; if (Math.random() < S.air * hard) { p.t = 0; p.act = ''; p.keys = ['d1']; } }
  if (o.state === 'atk' && !o.done && o.t === o.m.hit[1] + 2 && d < 56 && f.state === 'st' && Math.random() < S.back * hard) { p.t = 0; p.act = ''; f.rest = 0; p.keys = Math.random() < 0.5 ? ['1', '11', '113'] : ['3', '33', '334']; }
  if (p.act === 'guard' && p.t > 0) { I.block = true; I.down = p.low; return I; }
  if (o.state === 'super' && o.t === 2 && Math.random() < S.guard * hard) { p.act = 'guard'; p.low = false; p.t = 20; }
  const shot = B.shots.find(s => s.own !== f && Math.abs(s.x - f.x) < 60);
  if (shot && f.ground) { I.block = true; return I; }
  if (p.keys && p.keys.length) { // midt i en kombination
    if (f.state === 'atk' && f.done && f.t > f.m.hit[0] + 1 || f.state === 'st') { const k = p.keys.shift(); if (k) I.key = k; }
    return I;
  }
  if (p.t > 0) { if (p.act === 'walk') I[to] = d > 34; else if (p.act === 'run') { I[to] = d > 40; I.run = true; } else if (p.act === 'back') I[away] = true; else if (p.act === 'jump' && p.t > 20) { I.up = true; I[to] = true; } if (p.act === 'jump' && p.t === 8 && !f.ground) I.key = 'a'; if (p.act === 'run' && d < 42) p.t = 0; return I; }
  if (f.state !== 'st' || ['down', 'up', 'fly'].includes(o.state)) { I[to] = f.state === 'st' && d > 70; return I; }
  if (f.rest > 0) { f.rest--; if (d < 40 && f.rest % 40 < 16) I[away] = true; else if (d > 90) I[to] = true; if (f.rest % 50 > 40) I.down = true; return I; }
  let pool = d < 46 ? S.near : d < 96 ? S.mid : S.far, act = pool[Math.random() * pool.length | 0];
  if (d < 46 && o.guard === 'low' && Math.random() < 0.6 * g.klog) act = 'b1'; // står du og dukker dig bag paraden, kommer det oppefra
  if (d < 46 && o.guard === 'high' && Math.random() < 0.5 * g.klog) act = Math.random() < 0.6 ? 'b4' : 'g';
  if (f.meter >= 100 && d < 60) { I.super = true; f.rest = 50; return I; }
  if (['walk', 'run', 'back', 'jump'].includes(act)) { p.act = act; p.t = act === 'jump' ? 26 : 34; return I; }
  if (['gun', 'gunlow', 'pulse', 'zone'].includes(act)) { fset(f, act); f.vx = 0; }
  else p.keys = /^\d+$/.test(act) ? [...act].map((_, i) => act.slice(0, i + 1)) : [act];
  if (p.keys) p.keys = p.keys.slice(0, g.kombi);
  f.rest = S.rest * rnd(0.6, 1.25) * g.ro * g.klog / hard; // klog tæller kun med i ro
  return I;
}

// ---------- En kæmper, ét skridt frem ----------
function stepFighter(f, o, I, B) {
  f.t++;
  for (const k of ['chain', 'inv', 'flash', 'blocked']) if (f[k] > 0) f[k]--;
  f.was = Math.max(f.hp, f.was - 0.5); f.stam = Math.min(100, f.stam + 0.45);
  const live = B.phase === 'fight' || B.phase === 'finish', d = Math.abs(o.x - f.x), S = f.state;
  const fw = f.dir > 0 ? I.right : I.left, bw = f.dir > 0 ? I.left : I.right;
  f.guard = null; f.crouch = false;
  if (S === 'st') {
    if (d > 6 && f.ground) f.dir = Math.sign(o.x - f.x) || f.dir;
    const danger = (o.state === 'atk' && o.t < (o.m.hit[1] || 0) + 2 && d < 74) || B.shots.some(s => s.own !== f && Math.abs(s.x - f.x) < 50);
    if (f.ground) {
      f.crouch = !!I.down;
      if (I.block || (bw && danger && !I.btn && f === B.me)) f.guard = I.down ? 'low' : 'high'; // hold paraden, eller hold væk fra ham
      const run = I.run && fw && f.stam > 4;
      if (run) { f.stam -= 1.5; if (f.t % 7 === 0) G.burst(f.x, 255, 2, ['#8d8577'], 0.8, 12); }
      f.vx = lerp(f.vx, f.crouch || f.guard ? 0 : fw ? f.dir * (run ? 3.3 : 1.55) : bw ? -f.dir * 1.25 : 0, 0.4);
      if (I.up && !f.guard && live) { f.vy = -5.1; f.vx = fw ? f.dir * 2.1 : bw ? -f.dir * 1.9 : 0; f.ground = false; f.airAtk = false; G.audio.play('jump'); G.burst(f.x, 255, 5, ['#8d8577'], 1.2, 14); }
    }
    if (live) {
      if (I.super && f.meter >= 100 && f.ground) { f.meter = 0; fset(f, 'super'); f.done = false; G.audio.play('super'); G.fx('speed', { life: 20 }); G.punch = 1; }
      else if (I.key || I.btn) { if (f.ground || !f.airAtk) attack(f, o, I.key || pickKey(f, I.btn, I)); }
    }
  } else if (S === 'atk') {
    const m = f.m;
    if (m.lunge) f.vx = f.t < m.hit[1] && f.t > 3 ? f.dir * (f.done ? 1.2 : m.lunge) : f.vx * 0.75; else f.vx = f.t <= m.hit[0] ? f.dir * f.step : f.vx * 0.7;
    if (m.rise) f.y = 256 - Math.max(0, Math.sin(clamp((f.t - 5) / 24, 0, 1) * Math.PI)) * 15;
    if (whoosh(m, f.t)) G.audio.play('swing', f.x);
    if (I.key || I.btn) f.queued = I.key || I.btn;
    const next = f.queued && (f.queued.length > 1 ? f.queued : f.string + f.queued);
    if (next && f.done && !f.stuck && f.string && MV[next] && next.startsWith(f.string) && f.t > m.hit[0] + 3) attack(f, o, next);
    else if (f.t >= m.dur + (f.stuck ? 9 : 0)) { f.chain = 9; f.y = 256; const q = f.queued; fset(f, 'st'); if (q && live && f === B.me && q !== 'g') attack(f, o, pickKey(f, q, I)); }
  } else if (S === 'super') { // næveregn
    f.vx = f.t < 7 && d > 26 ? f.dir * 6 : 0;
    if (f.t < 8 && f.t % 2) G.fx('ghost', { fig: f.fig, pose: f.pose, p3: f.p3, yaw3: f.yaw3, x: f.x, y: f.y, dir: f.dir, life: 12 });
    if (f.t === 7) { f.done = d < 48 && o.state !== 'down' && !o.inv; if (f.done && o.guard) { f.done = false; parry(f, o, { dmg: 14 }, B); } else if (f.done) { fset(o, 'held'); o.vx = 0; o.jolt = 'hh'; o.joltT = 0; } else if (o.state !== 'bstun') G.audio.play('swing'); }
    if (f.done && f.t > 7 && f.t < 50 && f.t % 5 === 0) { o.x = lerp(o.x, f.x + f.dir * 24, 0.5); o.jolt = f.t % 10 ? 'hh' : 'gh'; o.joltT = 0; damage(f, o, 1.6, B); o.hp = Math.max(o.hp, 1); G.stop = 1; G.shake = Math.max(G.shake, 3); G.audio.play('hit'); G.rumble(60, 0.5); impact(o.x - f.dir * 5, o.y - rnd(20, 40), 8); }
    if (f.done && f.t === 53) land(f, o, { ...MV.d1, dmg: 8, name: 'Næveregn' }, B, 'x');
    if (f.t > (f.done ? 74 : 32)) fset(f, 'st');
  } else if (['gun', 'gunlow', 'pulse', 'zone'].includes(S)) shootStep(f, o, B, S);
  else if (S === 'hurt') { f.vx *= 0.84; if (f.t > f.stun) { fset(f, 'st'); f.plan.back = true; } }
  else if (S === 'bstun') { f.vx *= 0.8; f.guard = f.low ? 'low' : 'high'; f.crouch = f.low; if (f.t > 10) { fset(f, 'st'); f.plan.back = true; } }
  else if (S === 'fly') {
    if (f.ground && f.t > 3) { fset(f, 'down'); G.shake = Math.max(G.shake, 5); G.audio.play('fald', f.x); G.fx('wave', { x: f.x, y: 256, r: 30, c: '#fff', life: 12 }); G.burst(f.x, 255, 10, ['#8d8577', '#5e584e'], 2); }
  } else if (S === 'down') { f.vx *= 0.82; f.inv = 2; if (f.t > 26 && f.hp > 0 && B.phase !== 'ko') { fset(f, 'up'); f.juggle = 0; } }
  else if (S === 'up') { f.vx = 0; f.inv = 12; if (f.t > 22) { fset(f, 'st'); f.plan.keys = null; f.plan.back = true; } }
  else if (S === 'dizzy') { f.vx *= 0.8; if (B.phase === 'finish' && f.t > 230) { fset(f, 'fly'); f.vx = -f.dir; f.vy = -2; f.ground = false; } }
  else if (S === 'win' || S === 'held' || S === 'watch') { f.vx *= 0.7; if (S === 'held' && f.t > 60) fset(f, 'st'); }

  if (f.airAtk && f.state === 'st' && I.none) f.airAtk = false;
  f.x = clamp(f.x + f.vx, 14, STAGE_W - 14);
  if (['fly', 'down'].includes(f.state)) f.x += clamp(clamp(f.x, 42, STAGE_W - 42) - f.x, -1.2, 1.2); // falder ind i billedet, ikke ud af det
  if (!f.ground) {
    f.vy += 0.27; f.y += f.vy;
    if (f.y >= 256) { f.fall = f.vy; f.y = 256; f.vy = 0; f.ground = true; if (f.airAtk) f.airAtk = false; if (f.state === 'st') f.vx *= 0.3; }
  }
}
// Våben og fjernbetjening
function shootStep(f, o, B, S) {
  f.vx = 0; const low = S === 'gunlow', gun = low || S === 'gun', mad = B.rage > 0 || f.hp < 45;
  if (f.t < 20) f.dir = Math.sign(o.x - f.x) || f.dir;
  if (gun) for (const at of BODY_OF[f.id].gun === 'g36' ? [30, 36, 42] : mad ? [30, 42] : [30]) if (f.t === at) { // G36: salver på tre
    const [mx, y] = G.muzzle(f);
    B.shots.push({ kind: 'bullet', own: f, x: mx, y, vx: f.dir * 4.6, lv: low ? 'mid' : 'high', dmg: BODY_OF[f.id].gun === 'g36' ? 3 : 7, t: 0 });
    f.rec = 1; G.smoke(mx, y, 7); G.fx('flash', { who: f, x: mx, y, dir: f.dir, life: 4 }); G.audio.play(gunSound(f.id), f.x); G.shell(f, mx, y);
  }
  if (S === 'pulse' && f.t === 32) { G.audio.play('zap'); B.shots.push({ kind: 'pulse', own: f, x: f.x + f.dir * 16, y: 256, vx: f.dir * 3, lv: 'low', dmg: 7, t: 0 }); }
  if (S === 'zone' && f.t === 18) for (const k of mad ? [0, -58] : [0]) B.shots.push({ kind: 'zone', own: f, x: clamp(o.x + k * f.dir, 20, STAGE_W - 20), y: 256, vx: 0, dmg: 9, t: 0 });
  if (f.t > (gun ? 50 : 54)) fset(f, 'st');
}

// ---------- Træffere ----------
const impact = (x, y, r = 11) => { G.fx('spark', { x, y, r, life: 9 }); G.burst(x, y, r | 0, ['#fff', '#ffd56b', '#ff9d4a'], 2.4, 16); };
const hurtBox = f => ({ x: f.x - 9, y: f.y - (f.crouch || f.state === 'down' ? 28 : 43), w: 18, h: f.crouch ? 28 : f.ground ? 43 : 34 });
function damage(a, d, n, B) {
  const dmg = n * (d === B.me ? STYLES[B.foeId].dmg * grad().skade : 1 / STYLES[B.foeId].hp / grad().bossHp) * POWER * Math.max(0.4, 1 - d.juggle * 0.1 - a.combo * 0.05); // lange kombinationer gør mindre skade pr. slag
  d.hp = Math.max(0, d.hp - dmg); d.flash = 3; a.combo++; a.comboDmg += dmg; a.comboT = 70;
  a.meter = Math.min(100, a.meter + dmg * 1.5); d.meter = Math.min(100, d.meter + dmg * 0.8);
}
// Et angreb, der går rent ind
function land(a, d, m, B, key) {
  const last = B.phase === 'finish', x = d.x - a.dir * 7, y = d.y + (m.lv === 'low' ? -10 : m.lv === 'mid' ? -28 : -39);
  damage(a, d, m.dmg, B);
  const big = m.big || !d.ground || a.combo > 4, ko = d.hp <= 0;
  G.stop = big ? 6 : 3; G.shake = Math.max(G.shake, big ? 7 : 3); G.audio.play(big ? 'heavy' : hitSound(m), d.x); if (big && d.hp > 0 && m.clip) G.audio.play(hitSound({ clip: m.clip }), d.x); G.rumble(big ? 200 : 80, big ? 0.8 : 0.4);
  impact(x, y, big ? 16 : 10);
  if (m.name && a === B.me) { a.trick = m.name; a.trickT = 80; }
  if (big) { G.punch = 1; G.slow = Math.max(G.slow, m.up || ko ? 22 : 10); }
  d.guard = null; d.airAtk = false; d.y = Math.min(256, d.y);
  if (ko && a === B.me && d.lives > 1) { d.lives--; B.rage++; B.phase = 'life'; B.t = 0; B.shots = []; G.slow = 50; G.stop = 10; G.shake = 10; }
  else if (ko && !last && B.finishing(a)) { fset(d, 'dizzy'); d.vx = a.dir * 1.4; B.phase = 'finish'; B.t = 0; G.slow = 40; return; } // han svajer, og du kan afslutte
  if (last) { G.slow = 90; G.stop = 12; G.shake = 14; G.fx('speed', { life: 30 }); B.finisher = WIN_NAMES[key] || ''; }
  if (big || ko) { fset(d, 'fly'); d.ground = false; d.y -= 1; d.vx = a.dir * (m.k[0] || 2) * (m.grab ? 1 : 1); d.vy = Math.min(m.k[1] || -3, -2.6) * (last ? 1.25 : d.juggle ? 0.8 : 1); d.juggle++; if (!m.grab) d.dir = -a.dir; }
  else { fset(d, 'hurt'); d.stun = 18; d.low = m.lv; d.vx = a.dir * m.k[0]; }
}
function clash(a, d, B) {
  const m = a.airAtk ? MV.a : a.state === 'atk' ? a.m : null;
  if (!m || a.done || a.t < m.hit[0] || a.t > m.hit[1] || d.inv > 0 || ['down', 'up', 'held'].includes(d.state) || (d.state === 'fly' && d.juggle > 3)) return;
  const b = { x: a.dir > 0 ? a.x + m.box[0] : a.x - m.box[0] - m.box[2], y: a.y + m.box[1], w: m.box[2], h: m.box[3] };
  if (!G.hits(b, hurtBox(d))) return;
  if (m.grab) {
    if (d.crouch || !d.ground || d.state === 'atk') return;
    a.done = true; fset(d, 'held'); d.vx = 0; d.jolt = null; a.grabT = 1; G.audio.play('greb', d.x); return;
  }
  if (m.lv === 'high' && d.crouch) return; // går over hovedet
  if (m.lv === 'low' && !d.ground) return;
  a.done = true;
  const wrong = d.guard === 'low' ? m.lv === 'over' : m.lv === 'low';
  if (d.guard && !wrong && Math.sign(a.x - d.x) === d.dir) return parry(a, d, m, B);
  land(a, d, m, B, a.key);
}
function parry(a, d, m, B) { // den, der parerer, får turen: angriberen kan ikke fortsætte sin kombination
  d.low = d.guard === 'low'; fset(d, 'bstun'); d.blocked = 14; d.vx = a.dir ? a.dir * 1.9 : 0; a.stuck = true; if (a.x !== undefined && a.ground) a.vx = -a.dir * 0.6;
  d.hp = Math.max(1, d.hp - m.dmg * 0.15 * (d === B.me ? 0.8 * grad().skade : 1)); d.meter = Math.min(100, d.meter + 3);
  G.audio.play('block'); G.stop = 2; G.rumble(80, 0.35); G.burst(d.x + d.dir * 9, d.y - (d.low ? 20 : 34), 8, ['#fff', '#9db4dc'], 2.2, 12);
  if (d === B.foe) { // hjælp: hvad kommer man igennem med?
    B.stops = (B.stops || 0) + 1;
    if (B.stops % 2 === 0) { B.hint = d.low ? ['Han parerer lavt. Slå oppefra:', 'b+1'] : ['Han parerer højt. Gå efter benene:', '4']; B.hintT = 130; }
  }
}
function shotsStep(B) {
  for (const s of B.shots) {
    const d = s.own === B.me ? B.foe : B.me; s.t++;
    if (s.kind === 'zone') {
      if (s.t === 46) { G.audio.play('zap'); G.shake = Math.max(G.shake, 4); }
      if (s.t > 46 && s.t < 60 && !s.hit && Math.abs(d.x - s.x) < 20 && d.y > 200 && !d.inv && !['down', 'up'].includes(d.state)) { s.hit = true; land({ ...s.own, dir: Math.sign(d.x - s.own.x) || 1 }, d, { dmg: s.dmg, lv: 'mid', k: [1, -3.4], big: true }, B); }
      if (s.t > 66) s.dead = true;
      continue;
    }
    s.x += s.vx;
    if (s.x < 0 || s.x > STAGE_W) s.dead = true;
    if (Math.abs(s.x - d.x) > 11 || d.inv || ['down', 'up', 'fly'].includes(d.state)) continue;
    if (s.lv === 'high' ? d.crouch || d.y < s.y - 4 : s.lv === 'low' ? d.y < 242 : d.y < 228) continue; // dukket under eller hoppet over
    s.dead = true;
    const dir = Math.sign(s.vx), m = { dmg: s.dmg, lv: s.lv, k: [2, 0] };
    if (d.guard && (d.guard === 'high' || s.lv !== 'over') && !(s.lv === 'low' && d.guard === 'high')) parry({ dir }, d, m, B); else { land(Object.assign(s.own, {}), d, m, B); d.vx = dir * 2; }
  }
  B.shots = B.shots.filter(s => !s.dead);
}

// ---------- Hele kampen ----------
G.updateBout = () => {
  const B = G.bout, { me, foe } = B;
  if (G.pressed.pause || G.pressed.start) { go('pause'); return; }
  if (G.stop > 0) { G.stop--; return; }
  G.time++; B.t++;
  if (G.slow > 0) G.slow--;
  G.punch = (G.punch || 0) * 0.88;
  if (B.hintT > 0) B.hintT--;
  B.finishing = a => a === me && !B.tale;
  const live = B.phase === 'fight' || B.phase === 'finish', none = { none: true };
  let mine = fightInput(me);
  remember(me, mine);
  if (mine.btn || mine.super) me.buf = { btn: mine.btn, super: mine.super, t: 7 }; // et tryk lidt for tidligt går ikke tabt
  else if (me.buf && me.buf.t-- > 0 && me.state === 'st') { mine.btn = me.buf.btn; mine.super = me.buf.super; }
  if (me.buf && me.state === 'atk' && me.t < 2) me.buf = null;
  if (B.phase === 'life') lifeStep(B);
  if (B.phase === 'tale') taleStep(B);
  else {
    if (!live) mine = none;
    stepFighter(me, foe, mine, B); stepFighter(foe, me, live && B.phase !== 'finish' ? brain(foe, me, B) : none, B);
    if (live) { // hvem rammer hvem
      const both = Math.random() < 0.5; if (both) { clash(me, foe, B); clash(foe, me, B); } else { clash(foe, me, B); clash(me, foe, B); }
      for (const [a, d] of [[me, foe], [foe, me]]) if (a.grabT) { // kast: hold fast, og smid ham den anden vej
        a.grabT++; if (a.state !== 'atk') { a.grabT = 0; continue; }
        if (a.t < 20) { d.x = lerp(d.x, a.x + a.dir * 18, 0.4); fset(d, 'held'); d.vx = 0; } else { a.grabT = 0; land(a, d, a.m, B, 'g'); d.x = a.x; }
      }
      shotsStep(B);
    }
  }
  // De kan ikke gå igennem hinanden og kan ikke komme længere fra hinanden, end skærmen er bred
  const gap = foe.x - me.x, need = 19;
  if (Math.abs(gap) < need && Math.abs(me.y - foe.y) < 30 && !['down', 'fly', 'held'].includes(me.state) && !['down', 'fly', 'held'].includes(foe.state)) { const push = (need - Math.abs(gap)) / 2 * (Math.sign(gap) || 1); me.x = clamp(me.x - push, 14, STAGE_W - 14); foe.x = clamp(foe.x + push, 14, STAGE_W - 14); }
  if (Math.abs(gap) > FVW - 34) { const mid = (me.x + foe.x) / 2, h = (FVW - 34) / 2; me.x = mid - h * Math.sign(gap); foe.x = mid + h * Math.sign(gap); }
  for (const f of [me, foe]) { if (f.comboT > 0 && --f.comboT === 0) { f.combo = f.comboDmg = 0; } if (f.trickT > 0) f.trickT--; showPose(f, B); }
  for (const [a, d] of [[me, foe], [foe, me]]) if (a.combo && ['st', 'atk', 'bstun', 'up'].includes(d.state)) { if (a.combo > 1) Object.assign(a, { showN: a.combo, showD: a.comboDmg, showT: 80 }); a.combo = a.comboDmg = 0; d.juggle = 0; } else if (a.showT > 0) a.showT--;
  G.updateFx();

  // Kampens gang
  if (B.phase === 'intro') { if (B.t === 1) G.audio.play('alert'); if (B.t === 62) G.audio.play('start'); if (B.t > 84) { B.phase = 'fight'; B.t = 0; } }
  else if (B.phase === 'fight') {
    if (me.hp <= 0 || foe.hp <= 0) {
      B.winner = foe.hp <= 0 ? me : foe;
      B.phase = 'ko'; B.t = 0; G.slow = Math.max(G.slow, 50);
    }
  } else if (B.phase === 'finish') { if (['fly', 'down'].includes(foe.state)) { B.winner = me; B.phase = 'ko'; B.t = 0; } }
  else if (B.phase === 'ko') {
    const w = B.winner;
    if (B.t === 44) { G.audio.play(w === me ? 'win' : 'hurt'); if (w === me && B.tale) { B.phase = 'tale'; B.t = 0; return; } }
    if (B.t > 40 && w.ground && !['win', 'atk'].includes(w.state)) fset(w, 'win');
    if (B.t > 170) { const win = w === me; G.foeTries = win ? 0 : (B.tries || 0) + 1; B.done(win); return; }
  }
  const span = Math.abs(gap), tx = clamp((me.x + foe.x) / 2 - FVW / 2, 0, STAGE_W - FVW), ty = clamp(Math.min(me.y, foe.y) - 256, -40, 0) * 0.35 + 268 - FVH;
  B.cam.x = lerp(B.cam.x, tx, 0.12); B.cam.y = lerp(B.cam.y, ty, 0.14);
};

// Historien mod Pablo: Anders tror, han har vundet, men Pablo får ham alligevel og samler hans pistol op
function taleStep(B) {
  const { me, foe } = B, t = B.t, d = Math.abs(me.x - foe.x);
  for (const f of [me, foe]) { f.t++; f.flash = 0; }
  if (t === 1) { G.audio.music(null); if (!['down', 'fly'].includes(foe.state)) fset(foe, 'down'); fset(me, 'watch'); me.vx = 0; }
  if (!foe.ground) { foe.vy += 0.27; foe.y = Math.min(256, foe.y + foe.vy); foe.x += foe.vx; if (foe.y >= 256) foe.ground = true; }
  if (t === 40) fset(foe, 'up');
  if (t === 66) fset(foe, 'kneel');
  if (t > 96 && !B.hitAt) {
    foe.dir = Math.sign(me.x - foe.x) || 1; me.dir = -foe.dir;
    if (d > 27) { if (foe.state !== 'rush') { fset(foe, 'rush'); G.audio.play('vault'); } foe.vx = foe.dir * 4.6; foe.x += foe.vx; if (t % 3 === 0) G.fx('ghost', { fig: foe.fig, pose: foe.pose, p3: foe.p3, yaw3: foe.yaw3, x: foe.x, y: foe.y, dir: foe.dir, life: 14 }); }
    else if (foe.state !== 'blow') { fset(foe, 'blow'); foe.vx = 0; }
    else if (foe.t === 9) {
      B.hitAt = t; fset(me, 'fly'); me.ground = false; me.vy = -4.6; me.vx = foe.dir * 2.2;
      B.drop = { x: me.x, y: me.y - 26, vx: -foe.dir * 0.3, vy: -3, a: 0 };
      G.slow = 70; G.stop = 8; G.shake = 12; G.punch = 1; G.fx('speed', { life: 20 }); impact(me.x, me.y - 38, 22); G.audio.play('heavy'); G.audio.play('hurt'); G.rumble(500, 1);
    }
  }
  if (!B.hitAt) return;
  const s = t - B.hitAt, q = B.drop;
  if (!me.ground) { me.vy += 0.27; me.y += me.vy; me.x = clamp(me.x + me.vx, 14, STAGE_W - 14); me.x += clamp(clamp(me.x, 44, STAGE_W - 44) - me.x, -1.2, 1.2); if (me.y >= 256) { me.y = 256; me.ground = true; fset(me, 'down'); G.audio.play('fald'); G.fx('wave', { x: me.x, y: 256, r: 30, c: '#fff', life: 12 }); } }
  if (q && !q.still) { q.x += q.vx; q.y += q.vy; q.vy += 0.2; q.a += 0.3; if (q.y >= 253) { q.y = 253; if (q.vy > 1.4) { q.vy *= -0.35; G.audio.play('metal'); } else { q.still = true; q.a = 0; G.fx('spark', { x: q.x, y: q.y - 2, r: 7, life: 14 }); } } }
  if (s === 46) fset(foe, 'pick');
  if (s === 72) { B.drop = null; G.audio.play('reload'); }
  if (s === 80) fset(foe, 'point');
  if (s === 150) B.done(true);
}

// ---------- Hvilken bevægelse vises ----------
function showPose(f, B) {
  const t = f.t, v = Math.abs(f.vx), gun = BODY_OF[f.id].gun; let n = 'guard', o = { t };
  switch (f.state) {
    case 'st':
      if (f.airAtk && !f.ground) n = 'fly';
      else if (!f.ground) n = 'jump';
      else if (f.guard) n = f.guard === 'low' ? 'lowblock' : 'block';
      else if (f.crouch) n = 'crouch';
      else if (v > 2) { n = 'walk'; o.v = v; } else if (v > 0.2) n = 'shuffle'; else if (f.hp < 25 && B.phase === 'fight') n = 'tired';
      break;
    case 'atk': n = 'hit'; o.m = f.m; break;
    case 'super':
      if (t < 7) { n = 'walk'; o.v = 3; } else if (t < 52 && f.done) { n = 'flurry'; o.t = (t - 7) * 1.6 % 24; o.blend = 4; } else { n = 'hit'; o.m = f.done ? MV.d1 : MV[11]; o.t = f.done ? t - 45 : t - 2; }
      break;
    case 'gun': case 'gunlow': n = 'aim'; o.gun = gun; o.a = 0; o.low = f.state === 'gunlow'; break;
    case 'pulse': case 'zone': n = 'remote'; o.gun = 'remote'; break;
    case 'hurt': n = f.low === 'low' ? 'lh' : f.low === 'mid' ? 'gh' : 'hh'; o.t = t * 21 / f.stun; o.blend = 3; break;
    case 'bstun': n = f.low ? 'lowblock' : 'block'; o.blend = 3; break;
    case 'held': if (f.jolt) { n = f.jolt; o.t = f.joltT++; o.blend = 3; } else n = 'held'; break;
    case 'fly': n = 'fall'; if (f.juggle > 1) o.t += 9; o.blend = 5; break;
    case 'down': n = 'lie'; o.blend = 5; break;
    case 'up': n = 'up'; o.t = t * 24 / 22; o.blend = 5; break;
    case 'dizzy': n = t < 10 ? 'hh' : 'dizzy'; break;
    case 'win': n = 'win'; o.blend = 14; break;
    case 'kneel': n = 'kneel'; break; case 'rush': n = 'walk'; o.v = 3.05; break; case 'blow': n = 'hit'; o.m = MV.d1; break;
    case 'pick': n = 'pick'; break; case 'point': n = 'aim'; o.gun = 'pistol'; o.a = 0.5; o.blend = 16; break;
    case 'watch': n = 'idle'; o.blend = 16; break;
  }
  if (n === 'aim' && f.state !== 'point') o.blend = 12;
  animate(f, n, o);
}

// ---------- Tegning ----------
const motes = Array.from({ length: 26 }, (_, i) => [i * 97 % 322, i * 53 % 110, 0.4 + (i * 31 % 10) / 14]);
G.drawBout = c => {
  const B = G.bout, { me, foe, cam } = B, st = STAGES[B.stage], img = G.load(B.stage), h = STAGE_W * 943 / 2200, top = 256 - h * 0.9;
  const j = () => G.shake > 0.5 ? rnd(-G.shake, G.shake) * 0.3 : 0; G.shake *= 0.86;
  const z = FZ * (1 + 0.05 * (G.punch || 0)) * (B.phase === 'intro' ? 1 + 0.12 * (1 - smooth(clamp(B.t / 60, 0, 1))) : 1);
  box(c, '#07070b', 0, 0, G.W, G.H);
  c.save(); c.translate(G.W / 2, G.H * 0.72); c.scale(z, z); c.translate(-FVW / 2 - clamp(cam.x + j(), 0, STAGE_W - FVW), -FVH * 0.72 - cam.y + j());
  if (ready(img)) c.drawImage(img, 0, top, STAGE_W, h);
  for (const [x, y, r, col] of st.glows) G.glow(c, x * STAGE_W, top + y * h, r * (1 + Math.sin(G.time * 0.21 + x * 9) * 0.03 + (Math.sin(G.time * 0.013 + x) > 0.985 ? -0.3 : 0)), col, 0.4);
  for (const [x, y, s] of motes) { c.globalAlpha = 0.16 + 0.12 * Math.sin(G.time * 0.03 + x); box(c, st.dust, (x + G.time * 0.05 * s) % STAGE_W, 150 + (y + G.time * 0.03 * s) % 104, s, s); } c.globalAlpha = 1;
  if (B.foeId === 'direktor') G.esmeralda(c, STAGE_W - 28, 249, B.phase === 'ko' && B.winner === me);
  const front = foe.state === 'atk' && me.state !== 'atk' ? [me, foe] : ['down', 'fly'].includes(me.state) ? [me, foe] : [foe, me];
  for (const f of front) {
    if (f.state === 'super' && f.t < 54) G.glow(c, f.x, f.y - 24, 46, f.look.color, 0.5);
    if (['pulse', 'zone'].includes(f.state)) G.glow(c, f.x + f.dir * 14, f.y - 38, 24, '#ff3b3b', 0.7);
    if (['gun', 'gunlow'].includes(f.state) && f.t < 30 && f.t % 6 < 4) { c.globalAlpha = 0.6; const [x, y] = G.muzzle(f); box(c, '#ff4d4d', f.dir > 0 ? x : 0, y, f.dir > 0 ? STAGE_W : x, 0.5); c.globalAlpha = 1; }
    c.globalAlpha = f.state === 'up' && f.t % 4 < 2 ? 0.75 : 1;
    G.figure(c, f, { shadow: 256, flash: f.flash > 1, size: 1 });
    c.globalAlpha = 1;
    if (f.state === 'dizzy') for (let i = 0; i < 3; i++) { const a = G.time * 0.12 + i * 2.1; oval(c, '#ffd36b', f.x + 6 * f.dir + Math.cos(a) * 9, f.y - 45 + Math.sin(a) * 2.4, 1.1, 1.1); }
  }
  if (B.drop) { const q = B.drop; c.save(); c.translate(q.x, q.y); c.rotate(q.a); G.prop(c, 'natur', 'pistol', -5, -4, 10, 6.4); c.restore(); }
  for (const s of B.shots) {
    if (s.kind === 'bullet') drawTracer(c, s.x, s.y, s.vx, 0, false, Math.min(5, s.t + 0.5));
    else if (s.kind === 'pulse') for (let i = 0; i < 6; i++) { G.glow(c, s.x, 250 - i * 2, 12, '#ff3b3b', 0.22); box(c, i % 2 ? '#fff' : '#ff3b3b', s.x + Math.sin(s.t + i) * 3 - 1.4, 253 - i * 3, 2.8, 2.2); }
    else if (s.t < 46) { if (s.t % 8 < 5) { c.globalAlpha = 0.8; oval(c, '#ff3b3b', s.x, 256, 20, 2.6); c.globalAlpha = 1; } }
    else { G.glow(c, s.x, 225, 48, '#4fc3ff', 0.8); for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i < 9; i++) pts.push([s.x + (k - 1) * 9 + rnd(-6, 6), 256 - i * 9]); line(c, k === 1 ? '#fff' : '#8fdcff', k === 1 ? 1.6 : 0.9, pts); } }
  }
  drawFx(c);
  c.restore();
  G.vignette(c, 0.75);
  drawSpeed(c);
  drawBoutHud(c, B);
};

function lifeBar(c, f, x, w, right, name) {
  const y = 12, h = 11, k = clamp(f.hp / 100, 0, 1), q = clamp(f.was / 100, 0, 1), at = v => right ? x + w - w * v : x, danger = f.hp < 25 && G.time % 24 < 12;
  poly(c, '#000', [[x - 3, y - 3], [x + w + 3, y - 3], [x + w + 3, y + h + 3], [x - 3, y + h + 3]]);
  const g = c.createLinearGradient(0, y - 2, 0, y + h + 2); g.addColorStop(0, '#ffe9ad'); g.addColorStop(0.5, '#a87420'); g.addColorStop(1, '#f0c766');
  c.fillStyle = g; c.fillRect(x - 2, y - 2, w + 4, h + 4); box(c, '#6e0d0d', x, y, w, h);
  box(c, '#ffb02e', at(q), y, w * q, h);
  const l = c.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, danger ? '#ff8a6a' : '#7ff07a'); l.addColorStop(0.45, danger ? '#e02a1a' : '#23a02c'); l.addColorStop(1, danger ? '#8a0f08' : '#0d5c16');
  c.fillStyle = l; c.fillRect(at(k), y, w * k, h);
  G.text(c, name, right ? x + 4 : x + w - 4, y + 2.4, '#fff', 1.05, right ? 0 : 1);
}
function drawBoutHud(c, B) {
  const { me, foe } = B, W = 138, L = 34, R = G.W - 34 - W, mid = G.W / 2;
  G.portrait(c, me.id, 8, 9, 20); G.portrait(c, foe.id, G.W - 28, 9, 20);
  lifeBar(c, me, L, W, true, me.look.name); lifeBar(c, foe, R, W, false, foe.look.name);
  const most = B.most;
  if (most > 1) for (let i = 0; i < most; i++) { // hvor mange liv han har tilbage
    const X = G.W - 39 - i * 11, on = i < foe.lives - (foe.hp <= 0 && B.phase !== 'life' ? 1 : 0), pop = B.phase === 'life' && i === foe.lives ? Math.max(0, 1 - B.t / 30) : 0;
    oval(c, '#000', X, 32, 4.8 + pop * 5, 4.8 + pop * 5); oval(c, pop ? '#fff' : on ? '#d8343f' : '#23252f', X, 32, 4 + pop * 5, 4 + pop * 5); if (on) oval(c, '#ffb3a8', X - 1.2, 30.7, 1.4, 1.1);
  }
  // Løb og special. På mobil sidder knapperne nederst, så målerne ligger øverst
  for (const [f, x, right] of [[me, L + 28, false], [foe, R, true]]) {
    const w = 82, full = f.meter >= 100; box(c, '#000', x - 1, 28.6, w + 2, 6.6); box(c, '#2a2c38', x, 29.6, w, 3); box(c, full ? (G.time % 16 < 8 ? '#fff' : '#ffd36b') : '#c8932e', right ? x + w - w * f.meter / 100 : x, 29.6, w * f.meter / 100, 3);
    box(c, '#2f8fe0', right ? x + w - w * f.stam / 100 : x, 33.2, w * f.stam / 100, 1.2);
  }
  if (me.meter >= 100 && B.phase === 'fight') { const x = L + 28; if (!G.touch.on) G.btn(c, fightBtn('s'), x, 40); G.text(c, 'Næveregn', x + (G.touch.on ? 0 : 18), 40, '#ffd36b', 0.95); }
  for (const [f, x, a] of [[me, 14, 0], [foe, G.W - 14, 1]]) {
    const n = f.combo > 1 ? f.combo : f.showT > 0 ? f.showN : 0, dm = f.combo > 1 ? f.comboDmg : f.showD;
    if (n) { G.text(c, n + ' slag', x, 58, '#fff', 1.9, a, '#5a0f08'); G.text(c, Math.round(dm) + '% skade', x, 75, '#ffd36b', 1.15, a); }
  }
  if (me.trickT > 0 && B.phase === 'fight') { c.globalAlpha = Math.min(1, me.trickT / 15); G.text(c, me.trick, 14, 88, '#ffd36b', 1.2); c.globalAlpha = 1; }
  const big = (s, y, k, t, col = '#fff', edge = '#a3160c') => { const q = 1 + 0.6 * Math.max(0, 1 - t / 9); G.text(c, s, mid, y - 5 * (q - 1) * k, col, k * q, 0.5, edge); };
  if (B.phase === 'intro') { if (B.t < 58) big(foe.look.name, 80, 4.4, B.t, '#ffd36b'); else big('Kæmp!', 78, 5.4, B.t - 58); }
  if (B.phase === 'fight') {
    if (B.t < 22) { c.globalAlpha = 1 - B.t / 22; big('Kæmp!', 78, 5.4, 99); c.globalAlpha = 1; }
    if (B.hintT > 0) { const [s, k] = B.hint, w = G.textW(s, 1) + 40, x = mid - w / 2, y = G.touch.on ? 48 : 196; c.globalAlpha = Math.min(1, B.hintT / 15); box(c, '#0b0a12c0', x - 6, y - 4.5, w + 12, 15); G.text(c, s, x, y, '#fff', 1); drawKeys(c, k, x + G.textW(s, 1) + 5, y); c.globalAlpha = 1; }
    else if (!B.rage && B.t < 420 && B.t > 30) { // de fire knapper i starten af kampen
      const y = G.touch.on ? 48 : 196, list = G.touch.on ? [] : [['1', 'Højt slag'], ['2', 'Højt spark'], ['3', 'Lavt slag'], ['4', 'Lavt spark']]; let x = mid - 150; c.globalAlpha = Math.min(1, (420 - B.t) / 30);
      if (list.length) box(c, '#0b0a12a0', x - 8, y - 4.5, 316, 15);
      for (const [k, s] of list) { const q = drawKeys(c, k, x, y); G.text(c, s, q + 2, y, '#fff', 0.92); x += 60; }
      if (list.length) { G.btn(c, G.pad.on ? 'LT' : 'Shift', x, y); G.text(c, 'Parér', x + G.btnW(G.pad.on ? 'LT' : 'Shift') + 3, y, '#fff', 0.92); } c.globalAlpha = 1;
    }
  }
  if (B.phase === 'finish' && B.t > 20) { big('Afslut ham!', 60, 4, B.t - 20, G.time % 20 < 10 ? '#ffd36b' : '#ff5a4a'); let x = mid - 66; for (const k of ['d+1', 'b+2']) x = drawKeys(c, k, x, 96) + 22; if (me.meter >= 100) drawKeys(c, 's', x, 96); }
  if (B.phase === 'ko' && B.t > 30) {
    const w = B.winner;
    if (B.finisher && B.t < 86) big(B.finisher, 72, 3.4, B.t - 30, '#ffd36b');
    else { big(w.look.name + ' vinder', 72, 3.6, B.t - (B.finisher ? 86 : 30)); if (w.hp >= 99.9 && !B.rage) G.text(c, 'Fejlfrit', mid, 104, '#ffd36b', 1.8, 0.5); }
  }
}
