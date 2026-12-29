// Alle slag og spark, og skærmen "Angrebsliste", hvor de vises.
//
// Højden afgør, hvad der kan stoppe et angreb:
//   high (højt)   rammer hovedet. Stoppes af en stående parade, og går over hovedet på den, der dukker sig
//   mid  (midt)   rammer kroppen. Stoppes af begge parader
//   low  (lavt)   rammer benene. Stoppes kun af en lav parade
//   over (oppefra) hugges ned i hovedet. Stoppes kun af en stående parade
//
// clip: bevægelsen i js/anim.js, dur: længde, hit: hvornår det rammer, box: rækkevidde [frem, op, bredde, højde], k: skub [væk, op]
// big: slår omkuld, lunge: springer frem, name: vises på skærmen, når det rammer
const mv = (clip, dur, hit, box, dmg, lv, k, o) => ({ clip, dur, hit, box, dmg, lv, k, ...o });
// Lyden, når et angreb rammer
const hitSound = m => m.big ? 'heavy' : ['high', 'side', 'lowk', 'sweep', 'spin', 'knee', 'fly', 'flyk', 'slide'].includes(m.clip) ? 'kick' : 'hit';
const whoosh = (m, t) => t === Math.max(1, m.hit[0] - 3); // suset kommer lige før slaget
const FIST = [0, -43, 30, 16], BODY = [0, -34, 32, 18], LEG = [2, -45, 39, 22], SHIN = [0, -17, 36, 17];
// Knapper: 1 = højt slag, 2 = højt spark, 3 = lavt slag, 4 = lavt spark. d = ned, f = frem, b = tilbage. '113' = 1, 1, 3 i træk
const MV = {
  1: mv('jab', 14, [4, 8], FIST, 4, 'high', [1.3, 0]), 2: mv('high', 22, [7, 11], LEG, 8, 'high', [2.4, 0]), 3: mv('body', 17, [5, 9], BODY, 4, 'mid', [1.2, 0]), 4: mv('lowk', 17, [5, 9], SHIN, 5, 'low', [1.2, 0]),
  d1: mv('upper', 31, [8, 13], [0, -58, 30, 52], 13, 'mid', [1.5, -6.2], { big: true, up: true, name: 'Uppercut' }), d2: mv('side', 21, [6, 11], [2, -36, 39, 18], 7, 'mid', [2.6, 0]), d3: mv('body', 17, [5, 9], BODY, 4, 'mid', [1.2, 0]), d4: mv('sweep', 27, [7, 13], [-4, -14, 46, 14], 7, 'low', [1.2, -2.6], { big: true, low: true, name: 'Fejespark' }),
  f1: mv('hook', 20, [6, 11], FIST, 6, 'high', [1.8, 0]), f2: mv('side', 21, [6, 11], [2, -36, 39, 18], 8, 'mid', [3.4, 0], { name: 'Sidespark' }), f3: mv('elbow', 20, [7, 12], [0, -40, 27, 20], 6, 'mid', [1.6, 0], { name: 'Albue' }), f4: mv('knee', 19, [5, 10], [0, -36, 26, 22], 6, 'mid', [1.4, 0], { name: 'Knæ' }),
  b1: mv('hammer', 29, [14, 19], [0, -48, 33, 44], 9, 'over', [1.4, 0], { name: 'Hammerslag' }), b2: mv('spin', 30, [10, 15], [2, -46, 41, 24], 11, 'high', [4.2, -3.4], { big: true, name: 'Rundspark' }), b4: mv('sweep', 27, [7, 13], [-4, -14, 46, 14], 7, 'low', [1.2, -2.6], { big: true, low: true, name: 'Fejespark' }),
  a: mv('fly', 99, [4, 40], [0, -26, 35, 28], 8, 'over', [2.4, 0], { air: true, name: 'Flyvespark' }),
  g: mv('toss', 34, [6, 9], [0, -40, 26, 30], 12, 'grab', [-4.4, -4.2], { big: true, grab: true, name: 'Kast' }),
  11: mv('cross', 18, [6, 10], FIST, 4, 'high', [1.3, 0]), 113: mv('body', 17, [5, 9], BODY, 4, 'mid', [1.2, 0]), 1132: mv('spin', 30, [10, 15], [2, -46, 41, 24], 9, 'high', [4.6, -3.6], { big: true, name: 'Gadekampen' }),
  13: mv('body', 17, [5, 9], BODY, 4, 'mid', [1, 0]), 131: mv('upper', 31, [8, 13], [0, -58, 30, 52], 10, 'mid', [1.4, -6], { big: true, up: true, name: 'Krop og uppercut' }),
  33: mv('elbow', 20, [7, 12], [0, -40, 27, 20], 4, 'mid', [1, 0]), 334: mv('sweep', 27, [7, 13], [-4, -14, 46, 14], 7, 'low', [1.2, -2.6], { big: true, low: true, name: 'Ned med nakken' }),
  34: mv('lowk', 17, [5, 9], SHIN, 4, 'low', [0.9, 0]), 341: mv('hammer', 29, [14, 19], [0, -48, 33, 44], 9, 'over', [2, -2.6], { big: true, name: 'Lav og høj' }),
  22: mv('side', 21, [6, 11], [2, -36, 39, 18], 6, 'mid', [1.2, 0]), 224: mv('lowk', 17, [5, 9], SHIN, 4, 'low', [1, 0]), 2242: mv('spin', 30, [10, 15], [2, -46, 41, 24], 9, 'high', [4.8, -3.6], { big: true, name: 'Sparkestorm' }),
  s1: mv('dash', 29, [9, 16], [0, -46, 34, 26], 10, 'mid', [4.2, -3], { big: true, lunge: 5, name: 'Springende slag' }), s2: mv('flyk', 38, [10, 26], [0, -34, 36, 30], 11, 'over', [4.2, -3], { big: true, lunge: 4.2, rise: true, name: 'Kometspark' }), s4: mv('slide', 31, [5, 20], [0, -16, 36, 16], 8, 'low', [2, -3], { big: true, lunge: 4.4, low: true, name: 'Glidespark' }),
};

// ---------- Angrebslisten ----------
// [navn, knapper, angreb, forklaring]. I knapper er '+' samtidig og ',' efter hinanden
const MOVE_TABS = [
  ['Grundslag', [
    ['Højt slag', '1', '1'], ['Højt spark', '2', '2'], ['Lavt slag', '3', '3'], ['Lavt spark', '4', '4'],
    ['Hammerslag', 'b+1', 'b1'], ['Uppercut', 'd+1', 'd1'], ['Rundspark', 'b+2', 'b2'], ['Sidespark', 'f+2', 'f2'],
    ['Fejespark', 'b+4', 'b4'], ['Albue', 'f+3', 'f3'], ['Knæ', 'f+4', 'f4'], ['Flyvespark', 'u,2', 'a'], ['Kast', 'g', 'g'],
  ]],
  ['Kombinationer', [['Gadekampen', '1,1,3,2', '1132'], ['Krop og uppercut', '1,3,1', '131'], ['Ned med nakken', '3,3,4', '334'], ['Lav og høj', '3,4,1', '341'], ['Sparkestorm', '2,2,4,2', '2242']]],
  ['Special', [['Springende slag', 'd,f+1', 's1'], ['Kometspark', 'd,f+2', 's2'], ['Glidespark', 'd,b+4', 's4'], ['Næveregn', 's', 'x']]],
  ['Afslutning', [['Slutuppercut', 'd+1', 'd1'], ['Farvelsparket', 'b+2', 'b2'], ['Sidste regn', 's', 'x']]],
];
const HEIGHTS = {
  high: ['Højt', '#ffd36b', 'Parér stående, eller duk dig'], mid: ['Midt', '#ff9d4a', 'Parér stående eller lavt'], low: ['Lavt', '#5cc8ff', 'Parér lavt, eller hop over'],
  over: ['Oppefra', '#ff5a5a', 'Parér stående. Går gennem lav parade'], grab: ['Greb', '#c58bff', 'Kan ikke pareres. Duk dig'],
};
const SUPER_MOVE = { clip: 'flurry', dur: 60, dmg: 22, lv: 'mid', hit: [6, 50], box: BODY };
const moveOf = k => k === 'x' ? SUPER_MOVE : MV[k];
// Hvor hårdt angrebet er i en kamp (se damage i js/fight.js)
const totalDmg = (keys, k) => { let s = 0; const l = /^\d{3,}$/.test(k) ? [...k].map((_, i) => k.slice(0, i + 1)) : [k]; l.forEach((q, i) => { s += moveOf(q).dmg * POWER * (1 - 0.05 * i); }); return s; };

// Kampknapperne på tastatur, controller og mobil
const fightBtn = b => ({ 1: 'U X 1', 2: 'I Y 2', 3: 'J A 3', 4: 'K B 4', g: 'H LB Kast', s: 'Q RT Næveregn' }[b].split(' ')[G.touch.on ? 2 : G.pad.on ? 1 : 0]);
const ARROW = { f: 0, d: 1, b: 2, u: 3 };
// Tegner fx 'd,f+1' som pile og knapper. Returnerer x bagefter
function drawKeys(c, s, x, y, k = 1) {
  for (const ch of s) {
    if (ch === ',') x += 2.5 * k;
    else if (ch === '+') { G.text(c, '+', x, y, '#8f94a8', 0.95 * k); x += 7 * k; }
    else if (ch in ARROW) {
      c.save(); c.translate(x + 5 * k, y + 2.8); c.scale(k, k); box(c, '#2b2f3f', -5, -5, 10, 10); c.strokeStyle = '#8f94a8'; c.lineWidth = 0.6; c.strokeRect(-5, -5, 10, 10);
      c.rotate(ARROW[ch] * Math.PI / 2); poly(c, '#fff', [[-3.4, -1.1], [0, -1.1], [0, -3.2], [3.6, 0], [0, 3.2], [0, 1.1], [-3.4, 1.1]]); c.restore(); x += 11.5 * k;
    } else { const b = fightBtn(ch); G.btn(c, b, x, y); x += G.btnW(b) + 2; }
  }
  return x;
}

const ML = { tab: 0, row: 0, t: 0, back: 'pause' };
const openMoves = from => { ML.back = from; ML.row = 0; ML.t = 0; go('moves'); };
const rowY = i => { const n = MOVE_TABS[ML.tab][1].length, step = n > 8 ? 11.4 : 16; return [48 + i * step, step]; };
function updateMoves() {
  const P = G.pressed, m = G.mouse, list = MOVE_TABS[ML.tab][1];
  ML.t++;
  if (P.pause || P.roll || (m.click && m.y > 194 && m.x < 90)) { G.audio.play('select'); return go(ML.back); }
  let tab = ML.tab, row = ML.row;
  if (P.left) tab += 3; if (P.right) tab++;
  if (m.click && m.y > 22 && m.y < 42) tab = clamp((m.x - 12) / 90 | 0, 0, 3);
  tab %= 4;
  if (P.up) row = (row + list.length - 1) % list.length;
  if (P.down) row = (row + 1) % list.length;
  if (m.x < 206 && (m.moved || m.click)) list.forEach((_, i) => { const [y, s] = rowY(i); if (m.y > y - 3 && m.y <= y - 3 + s) row = i; });
  if (tab !== ML.tab) { ML.tab = tab; row = 0; }
  if (tab !== ML.tabWas || row !== ML.row) { if (ML.tabWas !== undefined) G.audio.play('select'); ML.t = 0; }
  ML.tabWas = tab; ML.row = row;
  showMove();
}
// Figuren til højre laver den valgte bevægelse igen og igen
function showMove() {
  const key = MOVE_TABS[ML.tab][1][ML.row][2], m = moveOf(key), combo = ML.tab === 1; let t = ML.t % (m.dur + 34), k = key;
  if (combo) { let u = ML.t % (key.length * 17 + 60); for (let i = 1; i <= key.length; i++) { k = key.slice(0, i); t = u; if (u < 17 || i === key.length) break; u -= 17; } }
  const s = ML.step = moveOf(k); ML.at = t;
  if (s === SUPER_MOVE) animate(doll, t < 45 ? 'flurry' : t < 74 ? 'hit' : 'guard', t < 45 ? { t: t * 1.6 % 24 } : { t: t - 38, m: MV.d1 });
  else if (s.air) { doll.vy = t < 17 ? -3 : 3; animate(doll, t < 34 ? 'fly' : 'guard', { t }); }
  else animate(doll, t < s.dur ? 'hit' : 'guard', { t, m: s });
  animate(dummy, 'guard');
}
const doll = { fig: 'anders', x: 0, y: 0, vx: 0, dir: 1, face: 1 }, dummy = { fig: 'bob', x: 318, y: 121, vx: 0, dir: -1, face: -1 };
function drawMoves(c) {
  G.cover(c, 'stage-bag', 0, 0, G.W, G.H, 0.4, 0.6, 1.2); shade(c, 0.82);
  G.text(c, 'Angrebsliste', 12, 7, '#fff', 1.7);
  G.text(c, 'Alle retninger er vist, som når du ser mod højre', G.W - 12, 9.5, '#8f94a8', 0.75, 1);
  MOVE_TABS.forEach(([s], i) => { const on = i === ML.tab, x = 12 + i * 90; box(c, on ? '#c8932e' : '#1d2030', x, 24, 88, 14); if (on) box(c, '#ffe3a0', x, 24, 88, 1.2); G.text(c, s, x + 44, 28, on ? '#1a1206' : '#a9afc4', 1, 0.5, null); });
  const list = MOVE_TABS[ML.tab][1], [name, keys, key] = list[ML.row], m = moveOf(key), combo = ML.tab === 1;
  box(c, '#0b0a12c0', 12, 43, 194, 151); box(c, '#0b0a12c0', 212, 43, 160, 151);
  list.forEach(([s, k], i) => {
    const [y, h] = rowY(i), on = i === ML.row;
    if (on) { box(c, '#c8932e45', 12, y - 3, 194, h - 0.6); box(c, '#ffd36b', 12, y - 3, 2, h - 0.6); }
    G.text(c, s, 19, y + (h > 12 ? 1.6 : 0), on ? '#fff' : '#c5cce0', 0.98);
    drawKeys(c, k, 116, y + (h > 12 ? 1.6 : 0), 0.9);
  });
  // Til højre: bevægelsen, og hvor den rammer
  c.save(); c.beginPath(); c.rect(213, 44, 158, 86); c.clip();
  G.glow(c, 270, 100, 70, '#c8932e', 0.25); box(c, '#ffffff10', 213, 119, 158, 0.7);
  const step = ML.step || m, t = ML.at || 0, H = HEIGHTS[step.lv];
  doll.x = 252 + (step.lunge ? clamp(t - 5, 0, 14) * 1.6 : 0); doll.y = 121 - (step.air && t < 34 ? Math.sin(t / 34 * Math.PI) * 26 : 0);
  // Modstanderen som skygge med det ramte område lyst op
  const foe = dummy;
  G.figure(c, foe, { tint: '#3d4359', ta: 1, size: 1.3 });
  const [a, b] = { high: [-58, -42], mid: [-43, -24], low: [-18, 0], over: [-58, -42], grab: [-46, -20] }[step.lv];
  c.save(); c.beginPath(); c.rect(286, 121 + a, 60, b - a); c.clip(); G.figure(c, foe, { tint: H[1], ta: 0.6 + 0.4 * Math.sin(ML.t * 0.14), size: 1.3 }); c.restore();
  G.figure(c, doll, { shadow: 121, size: 1.3 });
  c.restore();
  G.text(c, name, 220, 134, '#fff', 1.25);
  const row = (s, v, y, col = '#fff') => { G.text(c, s, 220, y, '#a9afc4', 0.92); G.text(c, v, 364, y, col, 0.95, 1); };
  row('Styrke', Math.round(totalDmg(keys, key)), 148); row('Hvis han parerer', m.lv === 'grab' ? 'Kan ikke pareres' : (totalDmg(keys, key) * 0.15).toFixed(1).replace('.', ','), 158);
  row('Rammer', combo ? [...key].map((_, i) => HEIGHTS[MV[key.slice(0, i + 1)].lv][0]).join(', ') : HEIGHTS[m.lv][0], 168, combo ? '#fff' : HEIGHTS[m.lv][1]);
  G.wrap(ML.tab === 3 ? 'Når der står "Afslut ham!" på skærmen' : combo ? 'Tryk hurtigt efter hinanden, mens slagene rammer' : key === 'x' ? 'Når den gule måler er fuld' : 'Modtræk: ' + HEIGHTS[m.lv][2], 146, 0.85).forEach((l, i) => G.text(c, l, 220, 179 + i * 7.6, '#ffd36b', 0.85));
  if (G.pad.on) G.hints(c, [['LS', 'Vælg'], ['B', 'Tilbage']], 14, 201); else G.text(c, G.touch.on ? 'Tilbage' : 'Esc: tilbage    A og D: skift side    W og S: vælg', 14, 201, '#fff', G.touch.on ? 1.3 : 0.9);
}
