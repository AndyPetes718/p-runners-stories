// Vagterne ude i banerne, kugler og førstehjælp. Bosserne ligger i js/fight.js.
class Agent {
  constructor(id, x, y, o) {
    Object.assign(this, {
      id, fig: id, look: LOOKS[id] || HENCH, x, y, w: 14, h: TALL, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, home: x, stun: 0, flash: 0, zapped: 0,
      t: Math.random() * 60 | 0, mode: 'walk', mt: 0, weight: 1, unaware: true, beat: Math.random() * 6, hp: 9, speed: 0.5, cool: 0, wits: 0.4, wind: 13, blows: ['1', '4', '3'],
    }, o);
    this.max = this.hp;
  }
  set(m) { this.mode = m; this.mt = 0; }
  wake() {
    if (!this.unaware) return;
    this.unaware = false;
    this.mt = 0;
    G.audio.play('alert');
    G.fx('label', { x: this.x, y: this.y - 56, vy: -0.2, s: '!', c: '#ff5e57', life: 40, k: 2 });
  }
  // lv: slagets højde. Skud har ingen og kan ikke pareres
  hurt(dmg, kx, ky, big, lv) {
    if (this.hp <= 0) return false;
    if (lv && this.mode === 'guard' && !this.stun) {
      const wrong = this.low ? lv === 'over' : lv === 'low';
      if (!wrong) { // pareret
        this.vx = Math.sign(kx) * 0.9; this.mt = Math.min(this.mt, 12); this.stops = (this.stops || 0) + 1;
        if (this.stops > 5) { this.stops = 0; this.set('walk'); this.cool = 40; }
        G.audio.play('block'); G.burst(this.x + this.dir * 9, this.y - (this.low ? 20 : 34), 7, ['#fff', '#9db4dc'], 2, 12);
        return false;
      }
    }
    this.hp -= dmg;
    this.flash = 3;
    this.hitT = 0; this.gut = lv === 'mid' || lv === 'low';
    this.vx = kx / this.weight;
    if (big) this.vy = ky / this.weight;
    if (this.weight < 2 || big) { this.stun = Math.max(this.stun, dmg >= 2 ? 22 : 8); this.set('walk'); }
    this.unaware = false;
    if (this.hp <= 0) this.die(kx);
    return true;
  }
  die(kx) {
    G.fx('fall', { x: this.x, y: this.y, vx: clamp(kx, -3, 3), vy2: -2.6, fig: this.fig, pose: this.pose, dir: -Math.sign(kx) || this.dir, life: 90 });
    G.burst(this.x - this.dir * 4, this.y - 40, 10, ['#4fc3ff', '#fff'], 2, 24); // chippen kortslutter
    G.audio.play('zap');
    if (Math.random() < grad().kasse) G.pickups.push({ x: this.x, y: this.y - 10, vy: -2.5, t: 0 });
  }
  sees(p, range = 165) {
    range *= grad().syn;
    const dx = p.x - this.x;
    if (this.unaware && p.hidden) return false;
    if (p.crouch && this.unaware) range *= 0.45;
    if (Math.abs(dx) > range || Math.abs(p.y - this.y) > 56 || p.state === 'dead') return false;
    if (this.unaware && Math.sign(dx) !== this.dir) return false;
    for (let k = 0.1; k < 1; k += 0.08) if (G.solidAt(lerp(this.x, p.x, k), lerp(this.y - 34, p.y - 24, k))) return false;
    return true;
  }
  update() {
    this.t++; this.mt++;
    for (const k of ['flash', 'zapped', 'cool']) if (this[k] > 0) this[k]--;
    const p = G.player;
    if (this.held > 0) { this.held--; this.vx = 0; }
    else if (this.stun > 0) { this.stun--; this.vx *= 0.9; }
    else if (this.mode === 'hit') this.swing(p);
    else if (this.mode === 'guard') { this.vx *= 0.7; this.dir = Math.sign(p.x - this.x) || this.dir; if (this.mt > 62) { this.set('walk'); this.cool = Math.min(this.cool, 10); } }
    else {
      if (!this.unaware && this.ground && ['attack', 'dive'].includes(p.state) && p.t === 2 && Math.abs(p.x - this.x) < 58 && Math.abs(p.y - this.y) < 40 && Math.random() < this.wits * grad().klog) { this.low = Math.random() < (p.move && p.move.lv === 'low' ? 0.7 : 0.35); this.stops = 0; this.set('guard'); }
      else this.think(p);
    }
    this.vy = Math.min(this.vy + 0.24, 6);
    G.move(this);
    const v = Math.abs(this.vx);
    let n = 'idle', o = { t: this.t }; const ready = this.armed && !this.unaware && this.gunAt(), gun = BODY_OF[this.fig].gun;
    if (this.held > 0) n = 'held';
    else if (this.stun) { this.hitT++; n = this.zapped ? 'shocked' : this.gut ? 'gh' : 'hh'; o.t = this.hitT; o.blend = 3; }
    else if (this.mode === 'hit') { n = 'hit'; o.m = this.m; o.t = this.mt < this.wind ? this.mt / this.wind * this.m.hit[0] * 0.55 : lerp(this.m.hit[0] * 0.55, this.m.hit[0], Math.min(1, (this.mt - this.wind) / this.m.hit[0])) + Math.max(0, this.mt - this.wind - this.m.hit[0]); }
    else if (this.mode === 'guard') n = this.low ? 'lowblock' : 'block';
    else if (!this.ground) n = 'jump';
    else if (ready) { n = 'aim'; o.gun = gun; o.a = this.aimAt = lerp(this.aimAt === undefined ? 0.9 : this.aimAt, ready[0], 0.16); o.v = v; }
    else if (v > 0.15) { n = this.unaware || v > 1.1 || Math.abs(p.x - this.x) > 80 ? 'walk' : 'shuffle'; o.v = v; }
    else if (!this.unaware) n = 'guard';
    this.h = (this.mode === 'guard' && this.low) ? LOW : TALL;
    animate(this, n, o);
  }
  gunAt() { return [0.85]; } // vinklen på våbnet: sænket, når han ikke sigter
  ledge(d = this.dir) { return this.ground && !G.solidAt(this.x + d * (this.w / 2 + 4), this.y + 3, true); }
  patrol() {
    if (this.post) { // står på post med ryggen til og kigger sig tilbage en gang imellem
      this.vx = 0;
      const k = this.t % 420;
      if (k === 330) G.fx('label', { x: this.x, y: this.y - 56, vy: -0.1, s: '?', c: '#ffd36b', life: 40, k: 1.6 });
      this.dir = k > 360 ? -this.post : this.post;
      return;
    }
    if (this.wall === this.dir || this.ledge() || (this.x - this.home) * this.dir > 44) { this.dir *= -1; this.pause = 60; }
    if (this.pause > 0) { this.pause--; this.vx = 0; } else this.vx = this.dir * this.speed;
  }
  walkTo(d, v) { this.vx = this.ledge(d) ? 0 : d * v; }
  // Slag og spark efter samme regler som i kampene. Han løfter armen først, så du kan nå at reagere
  attack() { this.m = MV[this.blows[Math.random() * this.blows.length | 0]]; this.landed = false; this.set('hit'); }
  swing(p) {
    const m = this.m, t = this.mt - this.wind;
    this.vx = t > 0 && t <= m.hit[0] ? this.dir * 1.9 : this.vx * 0.7;
    if (whoosh(m, t)) G.audio.play('swing', this.x);
    if (t >= m.hit[0] && t <= m.hit[1] && !this.landed) {
      const b = { x: this.dir > 0 ? this.x + m.box[0] : this.x - m.box[0] - m.box[2], y: this.y + m.box[1], w: m.box[2], h: m.box[3] };
      if (G.hits(b, G.box(p)) && G.hitPlayer(7, this, m.lv)) this.landed = true;
    }
    if (t > m.dur + 4) { this.set('walk'); this.cool = 55 * grad().tid | 0; }
  }
  fire(ang, speed, dmg, quiet) {
    const [x, y] = G.muzzle(this);
    G.shots.push({ kind: 'bullet', x, y, vx: Math.cos(ang) * speed * this.dir, vy: Math.sin(ang) * speed, dmg, t: 0 });
    this.rec = 1;
    G.fx('flash', { who: this, x, y, a: ang, dir: this.dir, life: 4 });
    if (!quiet) { G.audio.play(gunSound(this.fig), this.x); G.shell(this, x, y); }
  }
  laser() { return null; }
  draw(c) {
    const l = this.laser();
    if (l) {
      const a = l.a || 0, [x, y] = G.muzzle(this);
      c.fillStyle = l.col;
      for (let d = 0; d < 250; d += 2.5) {
        const px = x + Math.cos(a) * d * this.dir, py = y + Math.sin(a) * d;
        if (G.solidAt(px, py)) break;
        c.fillRect(px, py, 1.6, 0.6);
      }
    }
    const x = this.x; if (this.zapped) this.x += Math.sin(this.t * 2);
    G.figure(c, this, { flash: this.flash > 1, shadow: G.floorUnder(x, this.y) });
    this.x = x;
    if (this.zapped && this.t % 4 < 2) G.burst(this.x, this.y - 36, 1, ['#4fc3ff', '#fff'], 1.5, 10);
    if (this.hp < this.max) { box(c, INK, this.x - 11, this.y - 52, 22, 3); box(c, '#ff5e57', this.x - 10, this.y - 51, 20 * Math.max(0, this.hp / this.max), 1); }
  }
}
const GUN = 36; // hvor højt våbnet holdes

// Vagt med pistol. pellets > 1 = haglgevær
class Vagt extends Agent {
  constructor(id, x, y, o) { super(id, x, y, { hp: 8, range: 150, aim: 48, wait: 95, pellets: 1, wits: 0.35, blows: ['4', 'f4', '1'], armed: true, ...o }); }
  think(p) {
    if (this.unaware) { this.patrol(); if (this.sees(p, this.range * 0.8)) this.wake(); return; }
    const dx = p.x - this.x, dist = Math.abs(dx);
    if (this.mode === 'walk') {
      this.dir = Math.sign(dx) || 1;
      if (dist < 34 && Math.abs(p.y - this.y) < 26 && !this.cool && p.state !== 'dead' && this.mt > 12) return this.attack();
      if (dist > 130 && dist < 260) this.walkTo(this.dir, this.speed * 1.8);
      else if (dist < 46 && this.pellets === 1) this.walkTo(-this.dir, 0.8);
      else this.vx *= 0.8;
      if (this.mt > this.wait && this.sees(p, this.range + 20)) this.set('aim');
    } else {
      this.vx *= 0.7;
      if (this.mt === this.aim) for (let i = 0; i < this.pellets; i++) this.fire((i - (this.pellets - 1) / 2) * 0.16, 2.6, 7, i > 0);
      if (this.mt > this.aim + 16) this.set('walk');
    }
  }
  gunAt() { return [this.mode === 'aim' ? 0 : 0.85]; }
  laser() { return this.mode === 'aim' && !this.stun && this.mt < this.aim && this.mt % 6 < 4 ? { col: '#ff5e5790' } : null; }
}

// Skytte på taget: laseren følger dig, låser, og så falder skuddet
class Skytte extends Agent {
  constructor(id, x, y) { super(id, x, y, { fig: 'slagsbror', hp: 6, wait: 90, dir: -1, a: 0, wits: 0.2, armed: true }); }
  think(p) {
    this.vx = 0;
    const dx = p.x - this.x, d = Math.hypot(dx, p.y - this.y);
    if (d > 240 || p.state === 'dead') { this.set('walk'); return; }
    this.unaware = this.unaware && dx * this.dir < 0;
    if (this.mode === 'walk') { if (!this.unaware) this.dir = Math.sign(dx) || 1; if (this.mt > this.wait && !this.unaware) this.set('aim'); return; }
    if (this.mt < 55) { this.dir = Math.sign(dx) || 1; this.a = clamp(Math.atan2(p.y - 22 - (this.y - GUN), Math.abs(dx)), -1.1, 1.1); }
    if (this.mt === 85) this.fire(this.a, 5, 10);
    if (this.mt > 105) this.set('walk');
  }
  gunAt() { return [this.mode === 'aim' ? this.a : 0.85]; }
  laser() { return this.mode === 'aim' && !this.stun && this.mt < 85 ? { a: this.a, col: this.mt > 55 ? '#ff3b3b' : '#ff5e5770' } : null; }
}

// Løber efter dig, springer over forhindringer og slår i alle højder
class Slagsbror extends Agent {
  constructor(id, x, y) { super(id, x, y, { hp: 12, wits: 0.55, blows: ['1', '2', '4', 'f2', 'b1', 'b4'] }); }
  think(p) {
    if (this.unaware) { this.patrol(); if (this.sees(p)) this.wake(); return; }
    const dx = p.x - this.x, dist = Math.abs(dx);
    this.dir = Math.sign(dx) || 1;
    if (dist > 28 && dist < 300) this.walkTo(this.dir, 1.35); else this.vx *= 0.7;
    if (this.wall === this.dir && this.ground) this.vy = -5;
    if (!this.ground) this.vx = this.dir * 1.4;
    if (dist < 34 && Math.abs(p.y - this.y) < 26 && !this.cool && p.state !== 'dead') this.attack();
  }
}

G.spawnEnemy = (type, x, y, opt) => {
  const e = type === 'kleppert' ? new Vagt(type, x, y, { hp: 18, w: 16, weight: 2.2, pellets: 3, aim: 60, wait: 110, speed: 0.35, wits: 0.45, blows: ['b1', 'f2', '4'] })
    : type === 'skytte' ? new Skytte(type, x, y) : type === 'slagsbror' ? new Slagsbror(type, x, y) : new Vagt(type, x, y);
  const g = grad(); e.hp = e.max = e.hp * g.vagtHp;
  for (const k of ['wind', 'aim', 'wait']) if (e[k]) e[k] = Math.round(e[k] * g.tid);
  if (opt === 'ryg') { e.post = e.dir = 1; e.t = Math.random() * 200 | 0; }
  G.enemies.push(e);
  return e;
};

// ---------- Kugler og granater ----------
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
          if (e) { G.strike(e, s.dmg, Math.sign(s.vx) * 0.9, -1); G.audio.play('hit', e.x); G.spray(s.x, s.y, s.vx > 0 ? Math.PI : 0, 0.8, 5, ['#fff', '#ffd98a', '#8d8577'], 2.2, 12); s.dead = true; }
        } else if (p.state !== 'dead' && G.hits(b, G.box(p)) && G.hurtPlayer(s.dmg, s.x - s.vx * 6)) s.dead = true;
        if (!s.dead && G.solidAt(s.x, s.y)) { s.dead = true; G.bulletHit(s); }
      }
      if (s.t > (s.own ? 40 : 130)) s.dead = true;
    } else {
      s.vy += 0.18; if (s.t % 3 === 0) G.smoke(s.x, s.y, 3, { life: 18, a: 0.3 });
      if (G.solidAt(s.x + s.vx, s.y)) s.vx *= -0.5;
      s.x += s.vx; s.y += s.vy;
      if (s.vy > 0 && G.solidAt(s.x, s.y + 3, true)) { s.y -= s.vy; s.vy *= -0.4; s.vx *= 0.6; }
      const hit = s.own && G.enemies.some(e => e.hp > 0 && G.hits({ x: s.x - 3, y: s.y - 3, w: 6, h: 6 }, G.box(e)));
      if (s.t > s.fuse || hit) { s.dead = true; G.explode(s.x, s.y, 40, s.own ? 12 : 10, s.own); }
    }
  }
  G.shots = G.shots.filter(s => !s.dead);
};
G.drawShots = c => {
  for (const s of G.shots) {
    const x = s.x, y = s.y;
    if (s.kind === 'bullet') {
      const n = Math.min(s.own ? 3.4 : 5.5, s.t + 0.5); drawTracer(c, x, y, s.vx, s.vy, s.own, n);
    } else { oval(c, INK, x, y, 3.4, 3.4); oval(c, '#4a5236', x, y, 2.7, 2.7); oval(c, '#8d9670', x - 0.8, y - 0.9, 0.9, 0.7); if (s.t % 10 < 5) G.glow(c, x, y, 6, '#ff3b3b', 0.9); }
  }
};

// ---------- Førstehjælp ----------
G.updatePickups = () => {
  const p = G.player;
  for (const k of G.pickups) {
    k.t++;
    if (k.vy !== undefined) { k.vy += 0.15; k.y += k.vy; if (k.vy > 0 && G.solidAt(k.x, k.y + 6, true)) k.vy = undefined; }
    if (Math.abs(k.x - p.x) < 14 && k.y > p.y - 46 && k.y < p.y + 6 && p.hp > 0) {
      k.dead = true;
      p.hp = Math.min(p.who.hp, p.hp + 25);
      G.audio.play('pickup');
      G.burst(k.x, k.y, 10, ['#ff8fa8', '#fff'], 1.8);
    }
    if (k.y > 320) k.dead = true;
  }
  G.pickups = G.pickups.filter(k => !k.dead);
};
G.drawPickups = c => { for (const k of G.pickups) { const y = k.y - 4 + Math.sin(k.t * 0.08) * 1.6; G.glow(c, k.x, y, 14, '#ffffff', 0.25); G.prop(c, 'natur', 'kasse', k.x - 8, y - 6, 16, 11.6); } };
