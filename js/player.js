// Spilbare figurer og alt, hvad spilleren kan ude i banerne: parkour, slag, skud og special.
// Kampene mod håndlangeren, Pablo og direktøren ligger i js/fight.js, og alle slag og spark i js/moves.js.
const PLAYABLE = [
  { id: 'anders', tag: 'Helten', blurb: 'Den bedste, de nogensinde har haft. Så gik han.', special: 'Martin hacker', hp: 140, speed: 2.15, jump: 4.7,
    gun: { mag: 12, rate: 11, dmg: 3, reload: 45, spread: 0 } },
  { id: 'bob', tag: 'Lejemorderen', blurb: 'Den eneste, der nogensinde har ramt Anders.', special: 'Kugleregn', hp: 170, speed: 1.95, jump: 4.6,
    gun: { mag: 10, rate: 15, dmg: 4, reload: 45, spread: 0.02 } },
  { id: 'pablo', tag: 'Direktørens højre hånd', blurb: 'Ingen chip. Han gør det, fordi han vil.', special: 'Granater', hp: 140, speed: 2.05, jump: 4.75,
    gun: { mag: 30, rate: 5, dmg: 1.5, reload: 65, spread: 0.07 } },
];
const SPRINT = 1.42; // hvor meget hurtigere sprint er end almindeligt løb
const TALL = 40, LOW = 26, ROLL = 26; // højde stående og dukket, og hvor længe en rulning varer
// Slåknappen giver fire slag i træk. Hvert trin vælger tilfældigt mellem flere bevægelser
const MOVES = {
  combo: [['1'], ['11'], ['13', '33', 'f4'], ['b2', 'd1', 'f2']].map(l => l.map(k => MV[k])),
  dash: MV.s1, low: MV.d4, over: MV.b1, air: MV.a,
  sneak: { clip: 'choke', dur: 44, hit: [30, 31], box: [-6, -34, 34, 32], dmg: 99, k: [0.4, -0.4], quiet: true },
};

G.makePlayer = (who, x, y) => ({
  who, fig: who.id, look: LOOKS[who.id], x, y, w: 14, h: TALL, vx: 0, vy: 0, dir: 1, ground: false, ride: null, drop: 0,
  hp: who.hp, ammo: who.gun.mag, reload: 0, rate: 0, aimT: 0, aimA: 0, spark: 0, crouch: false, hidden: false, calm: 0, state: 'free', t: 0, step: 0, chain: 0, string: '',
  jumps: 0, coyote: 0, buffer: 0, rollB: 0, inv: 0, dodgeCd: 0, spin: 0, spinDir: 1, vault: 0, beat: 0,
  stay: false, lock: null, hitSet: new Set(), combo: 0, comboT: 0, sprint: false, block: null, blockHit: 0,
});
const setState = (p, s) => { p.state = s; p.t = 0; p.hitSet.clear(); };

G.hurtPlayer = (dmg, fromX) => {
  const p = G.player;
  if (p.inv > 0 || ['dead', 'win', 'super'].includes(p.state)) return false;
  p.hp -= dmg;
  p.calm = 0; p.inv = 80; p.combo = 0; p.spin = 0;
  p.vx = (p.x < fromX ? -1 : 1) * 2.2; p.vy = -2.2;
  p.h = TALL; p.crouch = p.stay = p.sprint = false;
  setState(p, p.hp <= 0 ? 'dead' : 'hurt');
  G.shake = 6; G.stop = 3;
  G.audio.play('hurt');
  G.rumble(260, 0.9);
  G.burst(p.x, p.y - 26, 10, ['#fff', '#ff5e57'], 2);
  return true;
};
// En vagt slår. lv: højden, se js/moves.js
G.hitPlayer = (dmg, e, lv) => {
  const p = G.player;
  if ((lv === 'high' && p.crouch) || (lv === 'low' && !p.ground)) return false;
  if (p.block && Math.sign(e.x - p.x) === p.dir && !(p.block === 'low' ? lv === 'over' : lv === 'low')) {
    p.hp = Math.max(1, p.hp - dmg * 0.15); p.vx = -p.dir * 1.8; p.blockHit = 12;
    G.audio.play('block'); G.stop = 2; G.rumble(80, 0.35); G.burst(p.x + p.dir * 9, p.y - (p.block === 'low' ? 18 : 32), 8, ['#fff', '#9db4dc'], 2.2, 12);
    return true;
  }
  return G.hurtPlayer(dmg, e.x);
};

G.strike = (e, dmg, kx, ky, big, lv) => {
  const p = G.player;
  if (!e.hurt(dmg, kx, Math.max(ky, -4.4), big, lv)) return false;
  p.combo++; p.comboT = 100;
  p.spark = Math.min(100, p.spark + dmg * 1.1);
  G.burst(e.x, e.y - e.h * 0.65, big ? 12 : 5, ['#fff', '#ffd56b', '#ff9d4a'], big ? 3 : 2, 18);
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
  if (!a.quiet && whoosh(a, p.t)) G.audio.play('swing', p.x);
  if (p.t < a.hit[0] || p.t > a.hit[1]) return;
  
  const b = { x: p.dir > 0 ? p.x + a.box[0] : p.x - a.box[0] - a.box[2], y: p.y + a.box[1], w: a.box[2], h: a.box[3] };
  for (const e of G.enemies) {
    if (e.hp <= 0 || p.hitSet.has(e) || !G.hits(b, G.box(e)) || (a.quiet && !e.held)) continue;
    p.hitSet.add(e);
    const sneak = e.unaware;
    if (sneak) G.fx('label', { x: e.x, y: e.y - 54, vy: -0.4, s: 'Slået ud', c: '#6fe08a', life: 60 });
    if (!G.strike(e, sneak ? 99 : a.dmg, a.k[0] * p.dir, a.k[1], a.big || sneak, a.lv)) { G.stop = 2; G.rumble(60, 0.3); p.vx = -p.dir * 1.2; continue; }
    G.stop = a.big || sneak ? 4 : 2;
    if (a.big) { G.shake = Math.max(G.shake, 4); G.punch = 0.7; }
    impact(e.x - p.dir * 6, e.y - (a.lv === 'low' ? 10 : a.lv === 'mid' ? 26 : 38), a.big ? 13 : 9);
    G.audio.play(sneak ? 'greb' : hitSound(a), e.x);
    G.rumble(a.big || sneak ? 170 : 80, a.big || sneak ? 0.7 : 0.35);
    if (!p.ground && p.vy > -1) p.vy = -1.6;
  }
}

// Retningen fra skulderen mod musen. Uden mus skydes der lige frem, eller skråt med op.
// Controller: LT løfter våbnet og låser på den nærmeste fjende. Højre stick kan sigte frit imens.
function padAim(p) {
  const { ax, ay, aiming } = G.pad, ix = (G.held.right ? 1 : 0) - (G.held.left ? 1 : 0);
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
const shoulder = p => p.y - (p.crouch ? 25 : 35);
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
  p.rate = g.rate; p.rec = 1;
  const a = p.aimA + rnd(-g.spread, g.spread), x = p.x + Math.cos(a) * 22 * p.dir, y = shoulder(p) + Math.sin(a) * 22;
  G.shots.push({ kind: 'bullet', own: true, x: p.x + Math.cos(a) * 8 * p.dir, y: shoulder(p) + Math.sin(a) * 8, vx: Math.cos(a) * 8 * p.dir, vy: Math.sin(a) * 8, dmg: g.dmg, t: 0 });
  G.fx('flash', { who: p, x, y, a, dir: p.dir, life: 4 });
  G.smoke(x, y, 5, { a: 0.15, life: 28 });
  G.audio.play(gunSound(p.fig), p.x); G.shell(p, x, y);
  G.noise(p.x);
  G.rumble(60, 0.25);
  if (!p.ammo) p.reload = g.reload;
}
G.noise = x => { for (const e of G.enemies) if (Math.abs(e.x - x) < 190) e.wake(); };

// En vagt lige foran dig, som ikke har set dig
const victim = (p, ix) => G.enemies.find(e => e.hp > 0 && e.unaware && Math.abs(e.y - p.y) < 20 && Math.abs(e.x - p.x) < 34 && (e.x - p.x) * (ix || p.dir) > -6 && (e.x - p.x) * e.dir > -4);

function doSuper(p) {
  p.vx = 0;
  p.vy = 0;
  if (p.t === 1) { G.audio.play('super'); G.rumble(700, 0.5); }
  if (p.who.id === 'anders') {
    if (p.t === 30) {
      G.audio.play('zap'); G.shake = 8;
      G.fx('hack', { life: 30 });
      for (const e of G.enemies) if (Math.abs(e.x - p.x) < 230) {
        G.strike(e, 10, 0, -1, true);
        if (e.hp > 0) e.stun = e.zapped = 170;
      }
    }
  } else if (p.who.id === 'bob') {
    if (p.t > 14 && p.t % 3 === 0) {
      const a = p.t * 0.55;
      G.shots.push({ kind: 'bullet', own: true, x: p.x, y: p.y - 28, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, dmg: 3, t: 0 });
      G.shots.push({ kind: 'bullet', own: true, x: p.x, y: p.y - 36, vx: p.dir * 8, vy: rnd(-0.8, 0.8), dmg: 3, t: 0 });
      G.audio.play('pistol');
    }
  } else if (p.t > 10 && p.t % 10 === 0) {
    G.shots.push({ kind: 'grenade', own: true, x: p.x, y: p.y - 34, vx: p.dir * (p.t / 16), vy: -3.4, t: 0, fuse: 45 });
  }
  if (p.t > 62) setState(p, 'free');
}

// Vælger angreb. U, I, J og K er de fire slag og spark fra kampene. Musen, F og RT slår fire i træk
function startAttack(p, K, ix, btn) {
  p.spin = 0; p.step2 = 0;
  const chain = p.chain > 0 ? p.string : '';
  p.string = '';
  if (K.down && !p.ground) { setState(p, 'dive'); p.vy = -1.5; return; }
  const prey = p.ground && victim(p, ix);
  if (prey) { // kom bagfra uden at blive set
    p.dir = Math.sign(prey.x - p.x) || p.dir; p.move = MOVES.sneak; p.stay2 = p.stay;
    p.step2 = clamp((Math.abs(prey.x - p.x) - 9) / 12, 0, 3);
    prey.held = 50; prey.vx = 0; prey.dir = p.dir;
    G.audio.play('vault');
  } else if (!p.ground) p.move = MOVES.air;
  else if (btn && btn !== 'g') { // fire knapper
    const key = K.up && btn === '1' ? 'b1' : K.down || p.crouch ? 'd' + btn : MV[chain + btn] ? chain + btn : btn;
    p.move = MV[key]; p.string = /^\d+$/.test(key) ? key : ''; p.stay2 = p.stay;
  } else if (K.up) p.move = MOVES.over;
  else if (K.down || p.crouch) { p.move = MOVES.low; p.stay2 = p.stay; }
  else if (p.sprint) p.move = MOVES.dash;
  else {
    p.step = p.chain > 0 ? (p.step + 1) % 4 : 0;
    const pool = MOVES.combo[p.step];
    p.move = pool[Math.random() * pool.length | 0];
  }
  const a = p.move;
  if (!a.quiet) {
    if (ix) p.dir = ix;
    // Er der kun en fjende bag dig, vender du dig om. Træd frem mod den nærmeste, så slaget når
    const at = d => G.enemies.filter(e => e.hp > 0 && Math.abs(e.y - p.y) < 30 && (e.x - p.x) * d > -6 && Math.abs(e.x - p.x) < 66 && !G.solidAt((e.x + p.x) / 2, p.y - 8)).sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[0];
    if (!at(p.dir) && at(-p.dir)) p.dir *= -1;
    const near = at(p.dir);
    p.step2 = a.lunge || (near ? clamp((Math.abs(near.x - p.x) - 24) / a.hit[0], 0, 3.4) : 0.7);
  }
  setState(p, 'attack');
}

G.updatePlayer = p => {
  const K = G.held, P = G.pressed, h = p.who;
  p.t++;
  for (const k of ['inv', 'dodgeCd', 'buffer', 'rollB', 'coyote', 'drop', 'rate', 'aimT', 'vault', 'chain', 'blockHit']) if (p[k] > 0) p[k]--;
  if (p.comboT > 0 && --p.comboT === 0) p.combo = 0;
  if (P.reload && !p.reload && p.ammo < h.gun.mag) p.reload = h.gun.reload;
  if (++p.calm > 240 && p.hp > 0 && p.hp < h.hp * 0.6) p.hp += 0.12; // får vejret igen, når der er ro
  if (p.reload > 0 && --p.reload === 0) { p.ammo = h.gun.mag; G.audio.play(BODY_OF[p.fig].gun === 'g36' ? 'reload2' : 'reload'); }
  const btn = P.hp ? '1' : P.hk ? '2' : P.lp ? '3' : P.lk ? '4' : P.attack ? 'g' : '';

  let ix = (K.right ? 1 : 0) - (K.left ? 1 : 0), grav = 0.24, control = true;
  if (P.jump) p.buffer = 7;
  if (P.roll) p.rollB = 8;
  // B: rul når du bevæger dig (også dukket), ellers duk dig eller rejs dig. C: duk dig eller rejs dig
  if (P.duck) { if (ix || !p.ground) p.rollB = 8; else p.stay = !p.crouch; }
  if (P.sneak) p.stay = !p.crouch;
  // L3 eller Shift: sprint, til du slipper retningen, dukker dig eller sigter
  if (P.sprint) p.sprintB = 14; else if (p.sprintB) p.sprintB--;
  if (ix && (p.sprintB || (!G.pad.on && K.sprint)) && !p.sprint) { p.sprint = true; p.sprintB = 0; p.stay = false; }
  if (p.sprint && (!ix || (G.pad.on ? K.aim : !K.sprint) || p.aimT > 6 || p.stay)) p.sprint = false;
  if (P.jump) p.stay = false;
  if (!K.aim) p.lock = null;

  // Parade: hold Shift, når du står stille, eller hold væk fra en, der slår. Med ned parerer du lavt
  const foe = G.enemies.find(e => e.hp > 0 && !e.unaware && Math.abs(e.x - p.x) < 60 && Math.abs(e.y - p.y) < 30), side = foe ? Math.sign(foe.x - p.x) || 1 : 0;
  p.block = null;
  if (p.ground && p.state === 'free' && !p.aimT && ((!ix && K.sprint && !G.pad.on) || (foe && foe.mode === 'hit' && ix === -side))) { p.block = K.down || p.stay ? 'low' : 'high'; if (foe) p.dir = side; ix = 0; }

  const act = b => {
    if (P.super && p.spark >= 100) { p.spark = 0; p.spin = 0; setState(p, 'super'); return; }
    if ((p.rollB || (P.down && ix && !G.pad.on && !G.touch.on)) && p.ground && !p.dodgeCd) { // løb + S, eller B på controlleren
      p.rollB = 0; p.rollStay = p.crouch && p.stay; p.rollFast = p.sprint; p.stay = false;
      p.dodgeCd = 36; p.inv = Math.max(p.inv, 24);
      p.dir = ix || p.dir; p.spin = 0;
      G.audio.play('roll');
      G.burst(p.x, p.y, 5, ['#8d8577', '#5e584e'], 1.1, 16);
      setState(p, 'dodge');
      return;
    }
    if (b) startAttack(p, K, ix, b);
  };

  if (p.state === 'free') {
    if (ix && !p.aimT) p.dir = ix;
    act(btn);
    if (p.state === 'free' && G.pad.on && K.aim) p.aimT = Math.max(p.aimT, 10);
    if (p.state === 'free' && K.special) shoot(p);
    if (G.pad.on && p.lock && p.lock.hp <= 0) p.lock = null;
  }
  if (p.state === 'attack') {
    const a = p.move;
    control = !p.ground;
    if (p.ground) p.vx = a.quiet ? (p.t <= 12 ? p.dir * p.step2 : 0) : p.t <= a.hit[0] + (a.lunge ? 4 : 0) ? p.dir * p.step2 : p.vx * 0.72;
    melee(p, a);
    if (p.t > 3 && btn) p.queued = btn;
    if (a.quiet) { p.queued = null; if (p.t >= a.dur) { setState(p, 'free'); p.stay = p.stay2; } }
    else if (a.air) { if (p.ground && p.t > 2) setState(p, 'free'); }
    else if (p.t > a.hit[1] && (p.rollB || P.jump)) { setState(p, 'free'); if (p.rollB) act(); }
    else if (p.t >= a.dur || (p.queued && p.t > a.hit[1] + 3 && p.ground)) {
      p.chain = 16;
      setState(p, 'free');
      if (a.low) p.stay = p.stay2;
      const q = p.queued; p.queued = null;
      if (q) act(q);
    }
  } else p.queued = null;
  if (p.state === 'dodge') {
    control = false;
    p.vx = p.dir * lerp(p.rollFast ? 4.5 : 3.7, p.rollFast ? 3 : 2.1, p.t / ROLL);
    if (p.t === 9 || p.t === 17) G.burst(p.x - p.dir * 4, p.y, 3, ['#8d8577', '#5e584e'], 0.9, 14);
    if (p.t >= ROLL) { setState(p, 'free'); if (K.duck || p.rollStay) p.stay = true; }
  }
  if (p.state === 'dive') {
    control = false;
    p.vx = p.dir * 1.8; p.h = TALL;
    if (p.t > 8) p.vy = 6.5;
    if (p.t > 8 && p.ground) {
      G.shake = 6;
      G.audio.play('heavy');
      G.rumble(200, 0.8);
      G.fx('wave', { x: p.x, y: p.y, r: 34, c: '#fff', life: 14 });
      G.burst(p.x, p.y, 14, ['#fff', '#8d8577'], 2.8);
      for (const e of G.enemies) if (Math.abs(e.x - p.x) < 34 + e.w / 2 && Math.abs(e.y - p.y) < 34) G.strike(e, 7, e.x < p.x ? -1.5 : 1.5, -4, true, 'over');
      setState(p, 'land');
    }
  }
  if (p.state === 'land') { control = false; p.vx *= 0.6; if (p.t > 10) setState(p, 'free'); }
  if (p.state === 'hurt') { control = false; if (p.t > 20) setState(p, 'free'); }
  if (p.state === 'dead') { control = false; p.vx *= p.ground ? 0.85 : 0.98; }
  if (p.state === 'super') { control = false; grav = 0; doSuper(p); }

  // Duk: C, eller hold S når du står stille. Rejs dig kun, hvis der er plads
  const low = p.ground && p.state === 'free' && (p.stay || (K.down && (p.crouch || !ix)));
  const blocked = p.crouch && (G.solidAt(p.x - 5, p.y - 38) || G.solidAt(p.x + 5, p.y - 38));
  p.crouch = low || (blocked && p.ground && p.state === 'free');
  p.h = p.crouch || p.state === 'dodge' ? LOW : TALL;
  p.hidden = p.crouch && !p.aimT && G.level.bushes.some(b => p.x > b.x && p.x < b.x + b.w);

  if (control) {
    p.vx = lerp(p.vx, ix * h.speed * (p.crouch ? 0.5 : p.sprint ? SPRINT : (G.touch.on ? G.touch.slow : G.pad.on && (G.pad.slow || K.aim)) ? 0.5 : 1), p.ground ? 0.28 : 0.13);
    if (Math.abs(p.vx) < 0.04) p.vx = 0;
  }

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

  // Hvilken bevægelse vises
  let n = 'idle'; const o = { t: p.t }, s = p.state, v = Math.abs(p.vx), gun = BODY_OF[p.fig].gun;
  if (s === 'attack') { n = 'hit'; o.m = p.move; }
  else if (s === 'dive') { n = 'stomp'; o.blend = 4; }
  else if (s === 'dodge') { n = 'roll'; o.n = ROLL; o.blend = 5; }
  else if (s === 'super') { if (h.id === 'anders') n = 'call'; else if (h.id === 'bob') { n = 'aim'; o.gun = gun; o.a = Math.sin(p.t * 0.4) * 1.1; } else { n = 'throwIt'; o.t = p.t % 10; } }
  else if (s === 'hurt') { n = 'hh'; o.blend = 3; }
  else if (s === 'dead') { n = p.ground && p.t > 8 ? 'lie' : 'fall'; o.blend = 5; }
  else if (s === 'land') { n = 'land'; o.blend = 3; }
  else if (p.spin) { n = 'flip'; o.r = p.spin * p.spinDir; o.blend = 5; }
  else if (p.vault > 0) { n = 'vault'; o.v = p.vault; o.blend = 5; }
  else if (p.aimT) { p.aimA = aimAngle(p); n = 'aim'; Object.assign(o, { gun, a: p.aimA, v, low: p.crouch, air: !p.ground, blend: 4 }); } // sigt med armene, mens benene løber videre
  else if (!p.ground) n = p.sliding ? 'wall' : 'leap';
  else if (p.block || p.blockHit) { n = p.crouch || p.block === 'low' ? 'lowblock' : 'block'; o.blend = 5; }
  else if (p.crouch) n = v > 0.15 ? 'sneak' : 'crouch';
  else if (v > 0.3) { n = 'walk'; o.v = v; }
  else if (p.comboT || p.chain) n = 'guard';
  animate(p, n, o);
};

G.drawPlayer = (c, p) => {
  if (p.state === 'super') G.glow(c, p.x, p.y - 24, 60, p.look.color, 0.6);
  c.globalAlpha = p.inv > 9 && ['free', 'hurt'].includes(p.state) ? 0.75 + 0.25 * Math.sin(p.inv * 0.7) : 1; // kan ikke rammes lige nu
  G.figure(c, p, { shadow: G.floorUnder(p.x, p.y) });
  c.globalAlpha = 1;
  if (p.hidden) G.text(c, 'Skjult', p.x, p.y - 44, '#9fe3a8', 0.9, 0.5);
  if (p.reload) { box(c, INK, p.x - 11, p.y - 53, 22, 4); box(c, '#ffd56b', p.x - 10, p.y - 52, 20 * (1 - p.reload / p.who.gun.reload), 2); }
};
