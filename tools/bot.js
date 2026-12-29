// Testbot: indlæs i konsollen på spillets side med
//   await import('/tools/bot.js'); bot(0, 30000, true)
// Argumenter: figur (0-2), antal frames, udødelig, start ({ lv, x, y }). Fortæller hvor langt den kom.
window.bot = (who, maxF, god, from) => {
  const D = PR_DEBUG, G = D.G, log = [], cuts = [], modes = {}, bouts = [];
  G.mouse.on = false;
  D.start(who, from);
  let lastX = 0, stuck = 0, hurt = 0, prevHp = G.player.hp, f = 0, deaths = 0, was = null, lost = 0;
  const btns = ['hp', 'hk', 'lp', 'lk'];
  const set = (a, v) => { if (v && !G.held[a]) G.pressed[a] = true; G.held[a] = v; }, tap = (a, v) => { G.held[a] = false; set(a, v); };
  const bad = l => l.some(e => [e.x, e.y, e.vx, e.vy].some(v => !isFinite(v)) || (e.pose && e.pose.some(v => !isFinite(v))));
  for (; f < maxF && ['play', 'over'].includes(D.scene); f++) {
    if (D.scene === 'over') { deaths++; if (G.bout) lost++; if (deaths > 12) break; D.retry(); prevHp = G.player.hp; continue; }
    if (G.cut) { if (cuts[cuts.length - 1] !== G.cut.name) cuts.push(G.cut.name); G.pressed.start = f % 16 === 0; D.step(1, false); continue; }
    const B = G.bout;
    if (B) {
      const { me, foe } = B, d = Math.abs(foe.x - me.x), to = foe.x > me.x;
      if (B !== was) { was = B; G.held = {}; bouts.push({ foe: foe.id, t: 0, me: {}, foeS: {} }); }
      const b = bouts[bouts.length - 1]; b.t++; b.phase = B.phase; b.lives = foe.lives;
      const k = foe.state === 'atk' ? 'atk ' + foe.key : foe.state; if (foe.t === 1) b.foeS[k] = (b.foeS[k] || 0) + 1;
      if (me.t === 1 && me.state === 'atk') b.me[me.key] = (b.me[me.key] || 0) + 1;
      if (god) me.hp = Math.max(me.hp, 40);
      set('right', to && d > 30); set('left', !to && d > 30);
      set('sprint', foe.state === 'atk' && f % 90 < 60); G.held.down = f % 260 > 215 || (foe.state === 'atk' && foe.m.lv === 'low');
      const n = f % 9 === 0 && d < 60 ? btns[Math.random() * 4 | 0] : ''; for (const q of btns) tap(q, q === n);
      tap('grab', f % 170 === 0); tap('super', me.meter >= 100);
      if (bad([me, foe])) { log.push('fejl i kamp: ' + me.fr + ' / ' + foe.fr); break; }
      D.step(1, false);
      continue;
    }
    if (was) { was = null; G.held = {}; }
    const p = G.player;
    if (p.hp < prevHp) hurt += prevHp - p.hp;
    if (god) p.hp = p.who.hp;
    prevHp = p.hp;
    modes[p.state] = (modes[p.state] || 0) + 1;
    const near = G.enemies.find(e => e.hp > 0 && Math.abs(e.x - p.x) < 40 && Math.abs(e.y - p.y) < 36);
    const far = G.enemies.find(e => (e.x - p.x) * p.dir > 0 && Math.abs(e.x - p.x) < 170 && Math.abs(e.y - p.y) < 24);
    const goal = G.arena && G.enemies[0], dir = goal ? Math.sign(goal.x - p.x) : 1, close = goal && Math.abs(goal.x - p.x) < 34;
    const high = goal && goal.y < p.y - 40, gap = high ? Math.abs(goal.x - p.x) : 0; // skyd skråt op på dem, der står højt
    if (high) p.dir = dir;
    set('right', high ? (dir > 0 ? gap > 62 : gap < 46) : dir > 0 && !close);
    set('left', high ? (dir < 0 ? gap > 62 : gap < 46) : dir < 0 && !close);
    set('up', !!high && gap > 40 && gap < 70);
    set('sprint', f % 400 < 200);
    tap('attack', !!near && f % 6 === 0);
    G.held.down = !!near && f % 80 > 60;
    set('special', (!!far && !near) || G.held.up);
    tap('super', p.spark >= 100);
    const bullet = G.shots.find(s => !s.own && Math.abs(s.x - p.x) < 40);
    if (bullet && p.ground && f % 40 === 0) tap('down', true);
    tap('sneak', !G.arena && f % 500 === 0);
    const need = p.wall && p.wall === dir || (!p.ground && p.vy > 1.2 && p.jumps < 2 && p.wall);
    if (need && f % 3 === 0 && p.y > 150) tap('jump', true); else if (p.vy > 0) set('jump', false);
    if (Math.abs(p.x - lastX) > 40) { lastX = p.x; stuck = 0; }
    else if (++stuck === 1500 && !G.arena) { log.push(`sidder fast x=${p.x / 16 | 0} y=${p.y / 16 | 0} ${p.state}`); break; }
    if (bad([p, ...G.enemies])) { log.push('fejl: ' + p.fr + ' ' + G.enemies.map(e => e.fr)); break; }
    D.step(1, false);
  }
  G.releaseAll();
  return { who, sek: f / 60 | 0, scene: D.scene, lv: D.lv, x: G.player.x / 16 | 0, hurt: hurt | 0, deaths, lost, cuts, bouts, modes, log };
};
