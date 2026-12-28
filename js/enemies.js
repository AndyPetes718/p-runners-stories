// Organisationens folk, bosserne, kugler og førstehjælp.
let henchN = 0;
class Agent {
  constructor(id, x, y, o) {
    Object.assign(this, {
      id, look: LOOKS[id] || HENCH[(henchN++) % HENCH.length], x, y, w: 14, h: 32, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, home: x, stun: 0, flash: 0, zapped: 0,
      t: Math.random() * 60 | 0, mode: 'walk', mt: 0, weight: 1, unaware: true, pose: POSE.stand(), runT: 0, hp: 9, speed: 0.5,
    }, o);
    this.max = this.hp;
  }
  set(m) { this.mode = m; this.mt = 0; }
  wake() {
    if (!this.unaware) return;
    this.unaware = false;
    this.mt = 0;
    G.audio.play('alert');
    G.fx('label', { x: this.x, y: this.y - 48, vy: -0.2, s: '!', c: '#ff5e57', life: 40, k: 2 });
  }
  hurt(dmg, kx, ky) {
    if (this.hp <= 0) return false;
    this.hp -= dmg;
    this.flash = 3;
    this.hitT = 0; this.gut = Math.random() < 0.4 && dmg < 6;
    this.vx = kx / this.weight;
    if (dmg >= 3) this.vy = ky / this.weight;
    if (this.weight < 2) { this.stun = Math.max(this.stun, dmg >= 2 ? 22 : 8); this.set('walk'); }
    this.unaware = false;
    if (this.hp <= 0) this.die(kx);
    return true;
  }
  die(kx) {
    G.fx('fall', { x: this.x, y: this.y, vx: clamp(kx, -3, 3), vy2: -2.6, look: this.look, dir: this.dir, pose: this.pose, limp: this.gut, life: 80 });
    G.burst(this.x - this.dir * 4, this.y - 36, 10, ['#4fc3ff', '#fff'], 2, 24); // chippen kortslutter
    G.audio.play('zap');
    if (Math.random() < 0.3) G.pickups.push({ x: this.x, y: this.y - 10, vy: -2.5, t: 0 });
  }
  sees(p, range = 165) {
    const dx = p.x - this.x;
    if (this.unaware && p.hidden) return false;
    if (p.crouch && this.unaware) range *= 0.45;
    if (Math.abs(dx) > range || Math.abs(p.y - this.y) > 56 || p.state === 'dead') return false;
    if (this.unaware && Math.sign(dx) !== this.dir) return false;
    for (let k = 0.1; k < 1; k += 0.08) if (G.solidAt(lerp(this.x, p.x, k), lerp(this.y - 28, p.y - 24, k))) return false;
    return true;
  }
  update() {
    this.t++; this.mt++;
    if (this.flash) this.flash--;
    if (this.zapped) this.zapped--;
    if (this.held > 0) { this.held--; this.vx = 0; }
    else if (this.stun > 0) { this.stun--; this.vx *= 0.9; } else this.think(G.player);
    this.vy = Math.min(this.vy + 0.24, 6);
    G.move(this);
    const fast = this.stun || this.mode === 'hit' || this.mode === 'dash' || this.mode === 'nade', act = !this.stun && this.posture();
    let target = act || (!this.ground ? POSE.air(this.vy) : Math.abs(this.vx) > 0.2 ? POSE.move(this.runT, Math.abs(this.vx)) : this.unaware ? POSE.idle(this.t) : POSE.guard(this.t));
    if (this.stun) { // hovedet eller kroppen slås tilbage og finder balancen igen
      const k = clamp((++this.hitT - 5) / 18, 0, 1);
      target = this.zapped ? mix(POSE.tired(this.t), POSE.headHit(), 0.25 + Math.sin(this.t * 1.7) * 0.2) : mix(this.gut ? POSE.gutHit() : POSE.headHit(), POSE.guard(this.t), k * k * (3 - 2 * k));
    }
    if (this.held > 0) target = POSE.held(this.t);
    animate(this, target, this.ease ? this.ease() : fast ? 0.6 : act ? 0.3 : 0.22);
  }
  posture() { return null; }
  ledge(d = this.dir) { return this.ground && !G.solidAt(this.x + d * (this.w / 2 + 4), this.y + 3, true); }
  patrol() {
    if (this.post) { // står på post med ryggen til og kigger sig tilbage en gang imellem
      this.vx = 0;
      const k = this.t % 420;
      if (k === 330) G.fx('label', { x: this.x, y: this.y - 48, vy: -0.1, s: '?', c: '#ffd36b', life: 40, k: 1.6 });
      this.dir = k > 360 ? -this.post : this.post;
      return;
    }
    if (this.wall === this.dir || this.ledge() || (this.x - this.home) * this.dir > 44) { this.dir *= -1; this.pause = 60; }
    if (this.pause > 0) { this.pause--; this.vx = 0; } else this.vx = this.dir * this.speed;
  }
  walkTo(d, v) { this.vx = this.ledge(d) ? 0 : d * v; }
  fire(ang, speed, dmg) {
    const x = this.x + this.dir * 13, y = this.y - (this.gunH || 27);
    G.shots.push({ kind: 'bullet', x, y, vx: Math.cos(ang) * speed * this.dir, vy: Math.sin(ang) * speed, dmg, t: 0 });
    this.rec = 1;
    G.fx('flash', { x, y, life: 4 });
    G.audio.play('enemygun');
  }
  draw(c) {
    const o = this.gear ? this.gear() : {};
    if (o.laser) {
      const a = o.angle || 0, x = this.x + this.dir * 14, y = this.y - (this.gunH || 27);
      c.fillStyle = o.laser;
      for (let d = 0; d < 250; d += 2.5) {
        const px = x + Math.cos(a) * d * this.dir, py = y + Math.sin(a) * d;
        if (G.solidAt(px, py)) break;
        c.fillRect(px, py, 1.6, 0.6);
      }
    }
    G.sprite(c, this.x + (this.zapped ? Math.sin(this.t * 2) : 0), this.y, facing(this), this.flash, b => G.drawMan(b, this.look, this.pose, { air: !this.ground, sway: this.sway, ...o }));
    if (this.zapped && this.t % 4 < 2) G.burst(this.x, this.y - 34, 1, ['#4fc3ff', '#fff'], 1.5, 10);
    if (!this.boss && this.hp < this.max) { box(c, INK, this.x - 11, this.y - 46, 22, 3); box(c, '#ff5e57', this.x - 10, this.y - 45, 20 * Math.max(0, this.hp / this.max), 1); }
  }
}

// Vagt med pistol. pellets > 1 = haglgevær
class Vagt extends Agent {
  constructor(id, x, y, o) { super(id, x, y, { hp: 6, range: 150, aim: 48, wait: 95, pellets: 1, ...o }); }
  think(p) {
    if (this.unaware) { this.patrol(); if (this.sees(p, this.range * 0.8)) this.wake(); return; }
    const dx = p.x - this.x, dist = Math.abs(dx);
    if (this.mode === 'walk') {
      this.dir = Math.sign(dx) || 1;
      if (dist > 130 && dist < 260) this.walkTo(this.dir, this.speed * 1.8);
      else if (dist < 46 && this.pellets === 1) this.walkTo(-this.dir, 0.8);
      else this.vx *= 0.8;
      if (this.mt > this.wait && this.sees(p, this.range + 20)) this.set('aim');
    } else {
      this.vx *= 0.7;
      if (this.mt === this.aim) {
        for (let i = 0; i < this.pellets; i++) this.fire((i - (this.pellets - 1) / 2) * 0.16, 2.6, 7);
        this.kick = 6;
      }
      if (this.mt > this.aim + 16) this.set('walk');
    }
  }
  posture() { return this.mode === 'aim' && POSE.withGun(POSE.stance(), 0, this.rec, this.pellets > 1); }
  gear() { return { gun: true, long: this.pellets > 1 && 'shotgun', laser: this.mode === 'aim' && this.mt < this.aim && this.mt % 6 < 4 ? '#ff5e5790' : null }; }
}

// Skytte på taget: laseren følger dig, låser, og så falder skuddet
class Skytte extends Agent {
  constructor(id, x, y) { super(id, x, y, { hp: 5, dir: -1, a: 0 }); }
  think(p) {
    this.vx = 0;
    const dx = p.x - this.x, d = Math.hypot(dx, p.y - this.y);
    if (d > 240 || p.state === 'dead') { this.set('walk'); return; }
    this.unaware = this.unaware && dx * this.dir < 0;
    if (this.mode === 'walk') { if (!this.unaware) this.dir = Math.sign(dx) || 1; if (this.mt > 90 && !this.unaware) this.set('aim'); return; }
    if (this.mt < 55) { this.dir = Math.sign(dx) || 1; this.a = clamp(Math.atan2(p.y - 18 - (this.y - 27), Math.abs(dx)), -1.1, 1.1); }
    if (this.mt === 85) this.fire(this.a, 5, 10);
    if (this.mt > 105) this.set('walk');
  }
  posture() { return this.mode === 'aim' && POSE.withGun(K({ lean: 0.16, h: 10, f: [6, 0], b: [-6, 0] }), this.a, this.rec, true); }
  gear() { return { gun: true, long: 'rifle', angle: this.a, laser: this.mode === 'aim' && this.mt < 85 ? (this.mt > 55 ? '#ff3b3b' : '#ff5e5770') : null }; }
}

// Løber efter dig, springer over forhindringer og slår
class Slagsbror extends Agent {
  constructor(id, x, y) { super(id, x, y, { hp: 8, cool: 0 }); }
  think(p) {
    if (this.unaware) { this.patrol(); if (this.sees(p)) this.wake(); return; }
    const dx = p.x - this.x, dist = Math.abs(dx);
    if (this.cool) this.cool--;
    if (this.mode === 'walk') {
      this.dir = Math.sign(dx) || 1;
      if (dist > 26 && dist < 300) this.walkTo(this.dir, 1.35); else this.vx *= 0.7;
      if (this.wall === this.dir && this.ground) this.vy = -5;
      if (!this.ground) this.vx = this.dir * 1.4;
      if (dist < 32 && Math.abs(p.y - this.y) < 26 && !this.cool) { this.set('hit'); this.clip = Math.random() < 0.55 ? 'enemyPunch' : 'enemyKick'; }
    } else {
      this.vx = this.mt > 20 && this.mt < 26 ? this.dir * 2.4 : this.vx * 0.7;
      if (this.mt > 20 && this.mt < 27 && G.hits({ x: this.dir > 0 ? this.x : this.x - 28, y: this.y - 32, w: 28, h: 24 }, G.box(p))) G.hurtPlayer(7, this.x);
      if (this.mt > 40) { this.set('walk'); this.cool = 60; }
    }
  }
  posture() { return this.mode === 'hit' && track(CLIP[this.clip], this.mt); }
}

// Håndlangeren foran døren: en kort boss-kamp med pistol. Duk dig for de høje skud, hop over de lave
class Lang extends Agent {
  constructor(id, x, y) { super(id, x, y, { hp: 90, h: 40, weight: 4, boss: true, unaware: false, dir: -1, n: 0, a: 0 }); }
  hurt(...a) { return !this.talking && super.hurt(...a); }
  die(kx) { G.fx('fall', { x: this.x, y: this.y, vx: clamp(kx, -1.4, 1.4), vy2: -2, look: this.look, dir: this.dir, pose: this.pose, life: 300 }); G.slow = 24; G.bossDown(this); }
  think(p) {
    const dx = p.x - this.x, dist = Math.abs(dx), mad = this.hp < this.max / 2, t = this.mt;
    if (this.mode === 'walk') {
      this.dir = Math.sign(dx) || 1;
      this.gunH = 33;
      this.vx = dist > 150 ? this.dir * 1.1 : dist < 74 ? -this.dir * 0.9 : Math.sin(this.t * 0.05) * 0.5;
      if (dist < 46 && t > 14 && p.state !== 'dead') return this.set('kick');
      if (t > (mad ? 38 : 62) && p.state !== 'dead') this.set(['shoot', 'low', 'shoot', 'low', 'low'][this.n++ % 5]);
      return;
    }
    this.vx *= 0.75;
    if (this.mode === 'kick') {
      if (t > 19 && t < 27 && G.hits({ x: this.dir > 0 ? this.x : this.x - 46, y: this.y - 40, w: 46, h: 28 }, G.box(p)) && G.hurtPlayer(9, this.x)) p.vx = this.dir * 3.6;
      if (t > 42) this.set('walk');
      return;
    }
    const low = this.mode === 'low', lock = mad ? 30 : 38;
    this.gunH = low ? 24 : 33;
    if (t < lock) { this.dir = Math.sign(dx) || 1; this.a = clamp(Math.atan2(low ? 17 : 5, Math.max(40, dist)), 0, 0.5); }
    const u = t - lock;
    if (u >= 0 && u % 9 === 0 && u < (mad ? 36 : 27)) this.fire(this.a, 4, 7);
    if (u > (mad ? 50 : 46)) this.set('walk');
  }
  posture() {
    if (this.mode === 'kick') return track(CLIP.enemyKick, this.mt);
    if (this.mode === 'low') return POSE.withGun(K({ lean: 0.16, h: 9.6, f: [7, 0], b: [-7, 0] }), this.a, this.rec);
    return this.mode === 'shoot' ? POSE.withGun(POSE.stance(), this.a, this.rec) : null;
  }
  gear() { const aim = this.mode === 'shoot' || this.mode === 'low'; return { gun: this.mode !== 'kick', angle: this.a, laser: aim && this.mt < 38 && this.mt % 6 < 4 ? '#ff5e5790' : null }; }
}

// Pablo (eller Bob, hvis du selv spiller Pablo): ren nævekamp
// clip: bevægelse, dur: længde, hit: hvornår det rammer, box: [bredde, top, bund], low: hop over, high: duk under, big: slår dig omkuld
const PUNCH = [32, 34, 14], BLOWS = {
  opener: { clip: 'enemyPunch', dur: 34, hit: [20, 26], box: PUNCH, dmg: 5, high: true }, kick: { clip: 'enemyKick', dur: 34, hit: [20, 26], box: [37, 34, 8], dmg: 6 },
  jab: { clip: 'jab', dur: 15, hit: [6, 9], box: PUNCH, dmg: 3 }, cross: { clip: 'cross', dur: 17, hit: [7, 11], box: PUNCH, dmg: 3 }, hook: { clip: 'hook', dur: 20, hit: [8, 12], box: PUNCH, dmg: 4 },
  elbow: { clip: 'elbow', dur: 20, hit: [8, 12], box: PUNCH, dmg: 4 }, body: { clip: 'bodyblow', dur: 20, hit: [8, 12], box: PUNCH, dmg: 4 },
  upper: { clip: 'uppercut', dur: 28, hit: [9, 14], box: [30, 46, 8], dmg: 8, big: true }, round: { clip: 'roundhouse', dur: 32, hit: [12, 17], box: [38, 38, 14], dmg: 8, big: true, high: true },
  spin: { clip: 'spinkick', dur: 36, hit: [16, 21], box: [38, 36, 10], dmg: 8, big: true }, axe: { clip: 'axekick', dur: 34, hit: [15, 20], box: [35, 46, 0], dmg: 8, big: true },
  sweep: { clip: 'sweep', dur: 30, hit: [13, 19], box: [35, 12, 0], dmg: 6, low: true, big: true, slow: 0.7 },
};
const STRINGS = [['opener', 'hook', 'round'], ['kick', 'spin'], ['sweep', 'upper'], ['opener', 'body', 'elbow', 'upper'], ['fly'], ['opener', 'cross', 'axe']];
const FURY = [['opener', 'jab', 'cross', 'jab', 'cross', 'upper'], ['fly'], ['sweep', 'elbow', 'spin'], ['kick', 'round', 'axe'], ['opener', 'hook', 'body', 'round']];
class Kaemper extends Agent {
  constructor(id, x, y) { super(id, x, y, { hp: 230, boss: true, unaware: false, dir: -1, n: 0, taken: 0, safe: 0, guard: 0, clashCd: 240, keep: 0 }); }
  hurt(dmg, kx, ky, big) {
    if (this.beaten || this.talking || this.safe > 0 || ['clash', 'last'].includes(this.mode)) return false;
    if (this.mode === 'block') { // han parerer. Hårde slag bryder paraden
      this.hp -= dmg * 0.1; this.vx = kx * 0.7; this.hitT = 0;
      G.audio.play('block'); G.burst(this.x + this.dir * 8, this.y - 28, 6, ['#fff', '#9db4dc'], 2, 12);
      if (big || --this.guard <= 0) { this.set('open'); G.fx('label', { x: this.x, y: this.y - 50, vy: -0.3, s: 'Åben!', c: '#ffd36b', life: 45 }); }
      return false;
    }
    if (this.mode === 'attack' && !big && this.armor-- > 0) { // midt i et angreb skal der mere til at stoppe ham
      this.hp = Math.max(this.max * 0.11, this.hp - dmg * 0.6); this.flash = 3;
      return true;
    }
    this.hp -= dmg; this.taken += dmg; this.flash = 3; this.hitT = 0; this.gut = Math.random() < 0.4;
    if (this.hp <= this.max * 0.1) { this.hp = this.max * 0.1; this.vx = kx * 0.5; if (this.tale) { this.landed = false; this.set('last'); } else { this.set('done'); G.bossDown(this); } return true; }
    if (this.mode === 'fly' && this.mt > 20 && !big) return true;
    const far = this.taken > 30;
    if (big || far || this.mode === 'air') {
      this.set('air'); this.keep = kx * (far ? 1.5 : 1); this.vy = Math.min(ky, -2.6); this.ground = false; this.bounced = false; this.y -= 1;
      if (far) this.taken = 0;
    } else { this.set('hurt'); this.vx = kx; }
    return true;
  }
  strike(p, m) {
    if (this.landed || this.mt * (m.slow || 1) < m.hit[0] || this.mt * (m.slow || 1) > m.hit[1]) return;
    const b = { x: this.dir > 0 ? this.x : this.x - m.box[0], y: this.y - m.box[1], w: m.box[0], h: m.box[1] - m.box[2] };
    if (!G.hits(b, G.box(p)) || (m.low && !p.ground) || (m.high && p.crouch)) return;
    this.landed = true;
    if (p.block && p.dir === -this.dir) {
      p.vx = this.dir * 2; p.blockHit = 10;
      if (p.blockT < 10) { // pareret i sidste øjeblik
        this.set('open'); this.long = true; p.spark = Math.min(100, p.spark + 15);
        G.audio.play('parry'); G.stop = 7; G.slow = 26; G.punch = 1;
        G.fx('spark', { x: (p.x + this.x) / 2, y: p.y - 28, r: 20, life: 12 }); G.fx('label', { x: p.x, y: p.y - 52, vy: -0.3, s: 'Perfekt parade!', c: '#5cc8ff', life: 60, k: 1.2 });
      } else {
        p.hp = Math.max(1, p.hp - m.dmg * 0.15);
        G.audio.play('block'); G.stop = 2; G.burst((p.x + this.x) / 2, p.y - 28, 7, ['#fff', '#9db4dc'], 2.2, 12);
      }
      G.rumble(90, 0.5);
    } else if (G.hurtPlayer(m.dmg, this.x, !m.big) && m.big) { p.vx = this.dir * 3.4; G.punch = 1; G.fx('speed', { life: 12 }); }
  }
  next() { const id = this.string[this.step++]; if (!id) return this.set('open'); if (id === 'fly') return this.set('fly'); this.m = BLOWS[id]; this.landed = false; this.set('attack'); }
  think(p) {
    const dx = p.x - this.x, dist = Math.abs(dx), mad = this.hp < this.max * 0.55, t = this.mt;
    if (this.safe) this.safe--;
    if (this.clashCd) this.clashCd--;
    if (!['hurt', 'air'].includes(this.mode)) this.taken = Math.max(0, this.taken - 0.2);
    if (this.mode === 'walk') {
      this.dir = Math.sign(dx) || 1;
      this.vx = dist > 70 ? this.dir * 1.7 : dist < 32 ? -this.dir * 1.1 : Math.sin(this.t * 0.06) * 0.6;
      if (p.state === 'attack' && p.t === 2 && dist < 60 && Math.random() < (mad ? 0.42 : 0.28)) { this.guard = 3; return this.set('block'); }
      if (t > (this.eager ? 2 : mad ? 16 : 28) && dist < 130 && p.state !== 'dead' && p.state !== 'super') { this.eager = false; const pool = mad ? FURY : STRINGS; this.string = pool[this.n++ % pool.length]; this.step = 0; this.armor = mad ? 4 : 3; this.next(); }
    } else if (this.mode === 'attack') {
      const m = this.m, u = t * (m.slow || 1);
      if (u < m.hit[0] - 6) this.dir = Math.sign(dx) || 1;
      this.vx = u < m.hit[0] ? this.dir * clamp((dist - 22) / Math.max(1, m.hit[0] - u), 0, u > m.hit[0] - 9 ? 3.4 : 1) : this.vx * 0.7;
      if (!this.clashCd && p.state === 'attack' && !p.move.quiet && p.ground && dist < 50 && p.dir === -this.dir && u > m.hit[0] - 8 && u < m.hit[1] && !this.landed) { this.clashCd = 700; return G.startClash(this); }
      this.strike(p, m);
      if (u >= m.dur) this.next();
    } else if (this.mode === 'fly') { // flyvespark fra afstand
      if (t < 26) { this.vx *= 0.7; this.dir = Math.sign(dx) || 1; this.landed = false; }
      else {
        this.vx = this.dir * 5;
        if (t % 4 === 0) G.fx('ghost', { x: this.x, y: this.y, look: this.look, pose: this.pose, dir: this.dir, life: 12 });
        this.mt = 20; this.strike(p, { hit: [0, 99], box: [22, 36, 6], dmg: 9, big: true }); if (this.mode === 'fly') this.mt = t;
        if (this.mode === 'fly' && (this.wall || t > 50 || (this.landed && t > 34))) this.set('open');
      }
    } else if (this.mode === 'last') { // historien: Anders tror, han har vundet, men Pablo får ham alligevel
      if (t === 1) { G.audio.music(null); G.slow = 40; G.punch = 1; }
      if (t > 14 && p.ground && !['watch', 'floored', 'dead'].includes(p.state)) { p.spin = 0; p.inv = 0; setState(p, 'watch'); }
      if (t < 78) { this.vx *= 0.8; this.dir = Math.sign(dx) || 1; }
      else if (!this.landed && p.state === 'watch') {
        if (!this.dash) { this.dash = t; G.audio.play('vault'); }
        if (dist > 24) { this.vx = this.dir * 5; this.dash = t; if (t % 3 === 0) G.fx('ghost', { x: this.x, y: this.y, look: this.look, pose: this.pose, dir: this.dir, life: 14 }); }
        else { this.vx = 0; if (t - this.dash > 9) { this.landed = true; this.since = t; this.drop = { x: p.x, y: p.y - 26, vx: -this.dir * 0.36, vy: -3, a: 0 }; setState(p, 'floored'); p.vx = this.dir * 2.6; p.vy = -3.6; p.ground = false; G.slow = 70; G.stop = 8; G.shake = 12; G.punch = 1; G.fx('speed', { life: 20 }); G.fx('spark', { x: p.x, y: p.y - 30, r: 22, life: 14 }); G.audio.play('heavy'); G.audio.play('hurt'); G.rumble(500, 1); } }
      } else {
        this.vx = 0;
        if (this.landed) { // Anders har tabt sin pistol. Pablo samler den op og sigter på ham
          const s = t - this.since, d = this.drop;
          if (d && !d.still) {
            d.x += d.vx; d.y += d.vy; d.vy += 0.2; d.a += 0.33;
            if (d.y >= this.y - 4) { d.y = this.y - 4; if (d.vy > 1.4) { d.vy *= -0.35; G.audio.play('block'); } else { d.still = true; d.a = 0; G.fx('spark', { x: d.x, y: d.y - 2, r: 7, life: 14 }); } }
          }
          if (d && s > 72) { this.drop = null; this.armed = true; G.audio.play('reload'); }
          if (this.armed) this.a = clamp(Math.atan2(p.y - 5 - (this.y - 27), Math.max(20, dist)), 0, 0.8);
          if (s === 135) G.bossDown(this);
        }
      }
    } else if (this.mode === 'block') { this.vx *= 0.8; if (t > 26) { if (Math.random() < 0.6) { this.string = ['cross', 'round']; this.step = 0; this.next(); } else this.set('walk'); } }
    else if (this.mode === 'open') { this.vx *= 0.75; if (t > (this.long ? 60 : mad ? 26 : 40)) { this.long = false; this.set('walk'); } }
    else if (this.mode === 'hurt') { this.vx *= 0.85; if (t > 21) { this.set('walk'); this.eager = this.taken > 12; } }
    else if (this.mode === 'air') {
      if (this.wall && !this.bounced && Math.abs(this.keep) > 2) { // slået ind i væggen
        this.bounced = true; this.keep *= -0.45; this.vy = -2.6;
        G.shake = 8; G.audio.play('heavy'); G.burst(this.x + this.wall * 6, this.y - 22, 14, ['#fff', '#8d8577'], 2.8);
      }
      this.vx = this.keep;
      if (this.ground && t > 3) { this.set('down'); G.shake = Math.max(G.shake, 5); G.audio.play('heavy'); G.fx('wave', { x: this.x, y: this.y, r: 28, c: '#fff', life: 12 }); G.burst(this.x, this.y, 8, ['#8d8577', '#5e584e'], 2); }
    } else if (this.mode === 'down') { this.vx *= 0.82; this.safe = 2; if (t > 30) { this.set('up'); this.safe = 30; } }
    else if (this.mode === 'up') { this.vx = 0; if (t > 20) { this.set('walk'); this.eager = true; } } // rejser sig og går direkte til angreb
    else this.vx *= 0.85;
  }
  posture() {
    const t = this.mt, m = this.mode;
    if (m === 'attack') return track(CLIP[this.m.clip], t * (this.m.slow || 1));
    if (m === 'last' && this.landed && t - this.since > 44) { // ned efter pistolen og op igen
      const s = t - this.since, k = q => smooth(clamp(q, 0, 1));
      return s < 76 ? mix(POSE.guard(t), POSE.crouch(0), k((s - 44) / 22)) : mix(POSE.crouch(0), POSE.withGun(POSE.stance(), this.a), k((s - 76) / 20));
    }
    if (m === 'last') return t < 78 ? mix(POSE.tired(t), POSE.guard(t), smooth(clamp((t - 56) / 20, 0, 1))) : this.landed ? track(CLIP.uppercut, 11 + (t - this.since) * 0.7) : this.dash && t - this.dash > 0 ? track(CLIP.uppercut, t - this.dash) : POSE.sprint(this.runT);
    if (m === 'fly') return track(CLIP.charge, t);
    if (m === 'block') return this.hitT < 8 && ++this.hitT ? POSE.blockHit() : POSE.block(t);
    if (m === 'open') return POSE.tired(t);
    if (m === 'clash') return track(CLIP.flurry, t * 1.5 + 8, 16);
    if (m === 'hurt') return mix(this.gut ? POSE.gutHit() : POSE.headHit(), POSE.guard(this.t), smooth(clamp((t - 7) / 14, 0, 1)));
    if (m === 'air') return POSE.fly();
    if (m === 'down') return POSE.limp();
    if (m === 'up') return mix(POSE.kneel(), POSE.guard(this.t), smooth(clamp(t / 20, 0, 1)));
    return m === 'done' ? POSE.tired(t) : null;
  }
  ease() { return ['attack', 'clash', 'fly', 'last'].includes(this.mode) ? 0.75 : ['hurt', 'air'].includes(this.mode) ? 0.55 : 0.3; }
  gear() {
    const t = this.mt, k = this.mode === 'air' ? clamp(t / 14, 0, 1) * 0.8 : this.mode === 'down' ? clamp(0.8 + t / 20, 0, 1) : this.mode === 'up' ? 1 - smooth(clamp(t / 14, 0, 1)) : 0;
    this.lie = k; // hvor meget han ligger ned
    return k ? { spin: -1.52 * k } : this.armed ? { gun: true, long: 'pistol' } : {};
  }
  draw(c) {
    this.gear(); const y = this.y; this.y += 14 * this.lie * (this.mode === 'air' ? 0.3 : 1); super.draw(c); this.y = y;
    const d = this.drop;
    if (d) { c.save(); c.translate(d.x, d.y); c.rotate(d.a); c.scale(this.dir * 1.35, 1.35); box(c, '#dfe6f7', -1.4, -2.7, 8.1, 3.2); box(c, '#dfe6f7', -1.8, -0.4, 4, 3.7); drawGun(c, 'pistol'); c.restore(); }
  }
}

// Slutboss: Direktøren med fjernbetjeningen til alle chips
class Direktor extends Agent {
  constructor(id, x, y) { super(id, x, y, { hp: 180, w: 16, weight: 5, boss: true, unaware: false, dir: -1, n: 0 }); }
  die() { for (const e of G.enemies) if (e !== this) e.hp = 0; G.fx('kneel', { x: this.x, y: this.y, dir: this.dir, look: this.look, life: 400 }); G.bossDown(this); }
  think(p) {
    const dx = p.x - this.x, dist = Math.abs(dx), mad = this.hp < this.max / 2, t = this.mt, a = G.arena;
    if (this.mode === 'walk') {
      this.dir = Math.sign(dx) || 1;
      this.vx = dist > 110 ? this.dir * 0.9 : dist < 60 ? -this.dir * 0.9 : 0;
      if (t > (mad ? 55 : 80)) this.set(['shoot', 'shock', 'pulse', 'call'][this.n++ % 4]);
      return;
    }
    this.vx *= 0.7;
    if (this.mode === 'shoot') {
      if (t < 28) this.dir = Math.sign(dx) || 1;
      if ([32, 48, 64].includes(t)) { this.fire(0, 3.2, 8); if (mad) this.fire(-0.35, 3.2, 8); }
      if (t > 84) this.set('walk');
    } else if (this.mode === 'shock') {
      if (t === 20) for (const k of mad ? [-90, 0, 90] : [0, 90])
        G.shots.push({ kind: 'zone', x: clamp(p.x + k, a.x0 + 20, a.x1 - 20), y: 256, vx: 0, vy: 0, t: 0 });
      if (t > 90) this.set('walk');
    } else if (this.mode === 'pulse') {
      if (t === 40) {
        G.audio.play('zap');
        for (const d of [-1, 1]) G.shots.push({ kind: 'pulse', x: this.x + d * 14, y: 256, vx: d * 2.9, vy: 0, t: 0 });
      }
      if (t > 70) this.set('walk');
    } else {
      if (t === 30 && G.enemies.filter(e => !e.boss && e.hp > 0).length < 1) {
        const e = G.spawnEnemy(mad ? 'vagt' : 'slagsbror', p.x < (a.x0 + a.x1) / 2 ? a.x1 - 60 : a.x0 + 24, 200);
        e.wake();
      }
      if (t > 60) this.set('walk');
    }
  }
  posture() { return this.mode === 'shoot' ? POSE.aim(0, this.rec) : this.mode === 'walk' ? null : POSE.remote(this.mt); }
  gear() {
    const shoot = this.mode === 'shoot';
    return { gun: shoot, item: shoot ? null : 'remote', laser: shoot && this.mt < 32 && this.mt % 6 < 4 ? '#ff5e5790' : null };
  }
  draw(c) {
    if (['pulse', 'shock', 'call'].includes(this.mode)) G.glow(c, this.x + this.dir * 8, this.y - 40, 34, '#ff3b3b', 0.7);
    super.draw(c);
  }
}

G.spawnEnemy = (type, x, y, opt) => {
  const e = type === 'vagt' ? new Vagt(type, x, y)
    : type === 'kleppert' ? new Vagt(type, x, y, { hp: 15, w: 16, weight: 2.2, pellets: 3, aim: 60, wait: 110, speed: 0.35 })
    : type === 'skytte' ? new Skytte(type, x, y)
    : type === 'slagsbror' ? new Slagsbror(type, x, y)
    : type === 'hoej' ? new Lang(type, x, y)
    : type === 'direktor' ? new Direktor(type, x, y) : new Kaemper(type, x, y);
  if (opt === 'ryg') { e.post = e.dir = 1; e.t = Math.random() * 200 | 0; }
  G.enemies.push(e);
  return e;
};

// ---------- Kugler, granater og direktørens våben ----------
G.updateShots = () => {
  const p = G.player;
  for (const s of G.shots) {
    s.t++;
    if (s.kind === 'bullet') {
      for (let i = 0; i < 3 && !s.dead; i++) {
        s.x += s.vx / 3; s.y += s.vy / 3;
        const b = { x: s.x - 2, y: s.y - 2, w: 4, h: 4 };
        if (s.own) {
          const e = G.enemies.find(e => e.hp > 0 && G.hits(b, G.box(e)));
          if (e) { G.strike(e, s.dmg, Math.sign(s.vx) * 0.9, -1); G.audio.play('hit'); s.dead = true; }
        } else if (p.state !== 'dead' && G.hits(b, G.box(p)) && G.hurtPlayer(s.dmg, s.x - s.vx * 6)) s.dead = true;
        if (!s.dead && G.solidAt(s.x, s.y)) { s.dead = true; G.burst(s.x, s.y, 5, ['#ffd56b', '#fff'], 1.6, 10); }
      }
      if (s.t > (s.own ? 40 : 130)) s.dead = true;
    } else if (s.kind === 'grenade') {
      s.vy += 0.18;
      if (G.solidAt(s.x + s.vx, s.y)) s.vx *= -0.5;
      s.x += s.vx; s.y += s.vy;
      if (s.vy > 0 && G.solidAt(s.x, s.y + 3, true)) { s.y -= s.vy; s.vy *= -0.4; s.vx *= 0.6; }
      const hit = s.own && G.enemies.some(e => e.hp > 0 && G.hits({ x: s.x - 3, y: s.y - 3, w: 6, h: 6 }, G.box(e)));
      if (s.t > s.fuse || hit) { s.dead = true; G.explode(s.x, s.y, 40, s.own ? 12 : 10, s.own); }
    } else if (s.kind === 'zone') {
      if (s.t === 50) { G.audio.play('zap'); G.shake = Math.max(G.shake, 4); }
      if (s.t > 50 && Math.abs(p.x - s.x) < 22 && p.y > 186) G.hurtPlayer(9, s.x);
      if (s.t > 72) s.dead = true;
    } else if (s.kind === 'pulse') {
      s.x += s.vx;
      if (Math.abs(p.x - s.x) < 8 && p.y > 240 && !p.inv && p.state !== 'dodge' && p.state !== 'dead') {
        p.hack = 110; p.inv = 30; s.dead = true;
        G.audio.play('hurt');
        G.burst(p.x, p.y - 30, 12, ['#ff3b3b', '#fff'], 2);
      }
      if (s.t > 130 || G.solidAt(s.x, 240)) s.dead = true;
    }
  }
  G.shots = G.shots.filter(s => !s.dead);
};
G.drawShots = c => {
  for (const s of G.shots) {
    const x = s.x, y = s.y;
    if (s.kind === 'bullet') {
      G.glow(c, x, y, 9, s.own ? '#ffd56b' : '#ff4d5e', 0.7);
      line(c, s.own ? '#ffd56b' : '#ff4d5e', 1.6, [[x - s.vx * 1.2, y - s.vy * 1.2], [x, y]]); line(c, '#fff', 0.9, [[x - s.vx * 0.4, y - s.vy * 0.4], [x, y]]);
    } else if (s.kind === 'grenade') {
      oval(c, INK, x, y, 4, 4); oval(c, '#55603a', x, y, 3.2, 3.2); box(c, s.t % 10 < 5 ? '#ff3b3b' : '#fff', x - 1, y - 2, 2, 2);
    } else if (s.kind === 'zone') {
      if (s.t < 50) { if (s.t % 8 < 5) box(c, '#ff3b3b', x - 22, 253, 44, 3); }
      else {
        G.glow(c, x, 220, 50, '#4fc3ff', 0.7);
        for (let k = 0; k < 3; k++) for (let i = 0; i < 70; i += 4) box(c, k ? '#4fc3ff' : '#fff', x - 14 + k * 13 + rnd(-4, 4), 252 - i, 3, 5);
      }
    } else for (let i = 0; i < 5; i++) { G.glow(c, x, 250, 14, '#ff3b3b', 0.2); box(c, i % 2 ? '#fff' : '#ff3b3b', x + Math.sin(s.t + i) * 3, 253 - i * 4, 4, 3); }
  }
};

// ---------- Førstehjælp ----------
G.updatePickups = () => {
  const p = G.player;
  for (const k of G.pickups) {
    k.t++;
    if (k.vy !== undefined) { k.vy += 0.15; k.y += k.vy; if (k.vy > 0 && G.solidAt(k.x, k.y + 6, true)) k.vy = undefined; }
    if (Math.abs(k.x - p.x) < 14 && k.y > p.y - 42 && k.y < p.y + 6 && p.hp > 0) {
      k.dead = true;
      p.hp = Math.min(p.who.hp, p.hp + 25);
      G.audio.play('pickup');
      G.burst(k.x, k.y, 10, ['#ff8fa8', '#fff'], 1.8);
    }
    if (k.y > 320) k.dead = true;
  }
  G.pickups = G.pickups.filter(k => !k.dead);
};
G.drawPickups = c => {
  for (const k of G.pickups) {
    const x = k.x, y = k.y - 4 + Math.sin(k.t * 0.08) * 2;
    box(c, INK, x - 7, y - 5, 14, 11); box(c, '#f4f1ea', x - 6, y - 4, 12, 9); box(c, '#d8343f', x - 1, y - 3, 2, 7); box(c, '#d8343f', x - 3, y - 1, 6, 2);
  }
};
