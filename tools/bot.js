// Testbot: indlæs i konsollen på spillets side med
//   await import('/tools/bot.js'); bot(0, 30000, true)
// Argumenter: figur (0-2), antal frames, udødelig, start ({ lv, x, y }). Fortæller hvor langt den kom.
window.bot = (who, maxF, god, from) => {
  const D = PR_DEBUG, G = D.G, log = [], cuts = [], modes = {};
  G.mouse.on = false;
  D.start(who, from);
  const b_ = () => ['lp', 'rp', 'lk', 'rk'][Math.random() * 4 | 0], tricks = {};
  let lastX = 0, stuck = 0, hurt = 0, prevHp = G.player.hp, f = 0, deaths = 0;
  for (; f < maxF && ['play', 'over'].includes(D.scene); f++) {
    if (D.scene === 'over') { deaths++; if (deaths > 12) break; D.retry(); prevHp = G.player.hp; continue; }
    const p = G.player, b = D.boss;
    if (G.cut) { if (cuts[cuts.length - 1] !== G.cut.name) cuts.push(G.cut.name); G.pressed.start = f % 16 === 0; D.step(1, false); continue; }
    const set = (a, v) => { if (v && !G.held[a]) G.pressed[a] = true; G.held[a] = v; };
    const tap = (a, v) => { G.held[a] = false; set(a, v); };
    if (p.hp < prevHp) hurt += prevHp - p.hp;
    if (god) p.hp = p.who.hp;
    prevHp = p.hp;
    if (p.trick && p.trickT === 79) tricks[p.trick] = (tricks[p.trick] || 0) + 1;
    if (b) modes[b.mode] = (modes[b.mode] || 0) + 1;
    modes['p:' + p.state] = (modes['p:' + p.state] || 0) + 1;
    const near = G.enemies.find(e => e.hp > 0 && Math.abs(e.x - p.x) < 40 && Math.abs(e.y - p.y) < 36);
    const far = G.enemies.find(e => (e.x - p.x) * p.dir > 0 && Math.abs(e.x - p.x) < 170 && Math.abs(e.y - p.y) < 24);
    const goal = b || (G.arena && G.enemies[0]), dir = goal ? Math.sign(goal.x - p.x) : 1, close = goal && Math.abs(goal.x - p.x) < 34;
    const high = goal && !b && goal.y < p.y - 40, gap = high ? Math.abs(goal.x - p.x) : 0; // skyd skråt op på dem, der står højt
    if (high) p.dir = dir;
    set('right', high ? (dir > 0 ? gap > 62 : gap < 46) : dir > 0 && !close);
    set('left', high ? (dir < 0 ? gap > 62 : gap < 46) : dir < 0 && !close);
    set('up', !!high && gap > 40 && gap < 70);
    set('sprint', G.fists ? !!(b && b.mode === 'attack' && f % 90 < 60) : f % 400 < 200);
    tap('attack', !G.fists && !!near && f % 6 === 0);
    if (G.fists) { G.held.down = f % 300 > 280; const b = f % 7 === 0 && near && b_() ; for (const k of ['lp', 'rp', 'lk', 'rk']) tap(k, k === b); }
    if (!G.fists) set('special', (!!far && !near) || G.held.up);
    tap('super', p.spark >= 100);
    const bullet = G.shots.find(s => !s.own && Math.abs(s.x - p.x) < 40);
    if (!G.fists) tap('down', !!bullet && p.ground && f % 40 === 0);
    tap('sneak', !G.arena && f % 500 === 0);
    const need = p.wall && p.wall === dir || (!p.ground && p.vy > 1.2 && p.jumps < 2 && p.wall);
    if (need && f % 3 === 0) tap('jump', true); else if (p.vy > 0) set('jump', false);
    if (Math.abs(p.x - lastX) > 40) { lastX = p.x; stuck = 0; }
    else if (++stuck === 1500 && !G.arena) { log.push(`sidder fast x=${p.x / 16 | 0} y=${p.y / 16 | 0} ${p.state}`); break; }
    if ([p.x, p.y, p.vx, p.vy, ...p.pose].some(v => !isFinite(v)) || G.enemies.some(e => [e.x, e.y, ...e.pose].some(v => !isFinite(v)))) { log.push('NaN i ' + p.state); break; }
    D.step(1, false);
  }
  G.releaseAll();
  return { who, sek: f / 60 | 0, scene: D.scene, lv: D.lv, x: G.player.x / 16 | 0, hp: G.player.hp | 0, hurt: hurt | 0, deaths, bossHp: D.boss && D.boss.hp | 0, cuts, modes, tricks, log };
};
