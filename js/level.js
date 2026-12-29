// Banerne. Alle mål er i felter à 16 enheder; jorden ligger i række 16. Der er ingen huller i jorden.
const LEVELS = [
  { // ---------- Del 1: ude på plænen ----------
    name: 'Græsplænen', width: 206, height: 20, start: [3, 16], music: 'lawn', floor: 'grass',
    bg: [[0, 'bg-plaene'], [102, 'bg-gaard']], fade: true, // x, billede: glider over i hinanden
    blocks: [                                              // x, y, bredde, højde, type
      [12, 14, 1, 2, 'fence'], [19, 15, 3, 1, 'hedge'], [28, 13, 6, 3, 'skip'], [39, 13, 5, 3, 'shed'],
      [51, 15, 3, 1, 'hedge'], [58, 15, 3, 1, 'table'], [66, 14, 1, 2, 'fence'], [73, 14, 5, 2, 'logs'], [87, 13, 5, 3, 'shed'], [98, 15, 3, 1, 'hedge'],
      [110, 13, 6, 3, 'skip'], [122, 14, 1, 2, 'plank'], [128, 14, 5, 2, 'logs'], [138, 13, 5, 3, 'shed'], [148, 15, 3, 1, 'table'], [155, 14, 1, 2, 'plank'],
      [162, 13, 6, 3, 'skip'], [174, 14, 5, 2, 'logs'],
    ],
    decor: [[181, 12.4, 9, 3.6, 'stakit'], [194, 6, 12, 10, 'base']], // kun til pynt, man kan ikke støde ind i det
    tall: 196.6,                                             // her står håndlangeren foran døren, indtil kampen begynder
    decks: [[46, 12, 4], [67, 12, 5], [80, 11, 4], [93, 12, 4], [116, 11, 5], [133, 11, 4], [144, 12, 3], [157, 11, 4], [169, 11, 4]],
    bushes: [[23, 3], [48, 3], [79, 3], [104, 3], [118, 3], [151.5, 3]], // x, bredde: duk dig her for at gemme dig
    enemies: [                                               // type, x, y (fødder), 'ryg' = står med ryggen til
      ['vagt', 17, 16, 'ryg'], ['vagt', 26.5, 16], ['slagsbror', 36, 16], ['skytte', 42.5, 13], ['vagt', 56, 16], ['slagsbror', 63, 16], ['vagt', 69, 12], ['vagt', 71, 16],
      ['kleppert', 84, 16], ['skytte', 90.5, 13], ['slagsbror', 95, 16], ['vagt', 107, 16, 'ryg'],
      ['vagt', 114, 13], ['slagsbror', 119, 16], ['vagt', 126, 16], ['skytte', 135, 11], ['kleppert', 136, 16], ['slagsbror', 146, 16], ['vagt', 153, 16],
      ['skytte', 166.5, 13], ['slagsbror', 160, 16], ['vagt', 170, 11], ['kleppert', 172, 16], ['vagt', 179.6, 16], ['slagsbror', 183, 16],
    ],
    health: [[31, 13], [69.5, 12], [82, 11], [95, 12], [118, 11], [140, 13], [159, 11], [177, 14]],
    checkpoints: [[45, 16], [85, 16], [121, 16], [157, 16], [180, 16]],
    radio: [                                                 // x, figur, replik
      [4, 'martin', 'Kan du høre mig, Anders? Gå med {move}, og sprint med {sprint}. Hop med {jump}, og hop igen for en salto.'],
      [13.5, 'martin', 'Vagt forude, og han kigger væk. {crouch}, snig dig helt hen til ham, og tag ham med {hit}.'],
      [21, 'martin', 'Dukker du dig i en busk, kan de ikke se dig. Ellers {aimshoot}.'],
      [34, 'martin', 'Skytte på taget! {roll} ruller dig under skuddet, også når du er dukket.'],
      [48.5, 'martin', 'Parerer de højt, så ram lavt med {low}. Dukker de sig bag paraden, så slå oppefra med {over}.'],
      [60, 'martin', 'Når den gule måler er fuld, trykker du {super}. Så kortslutter jeg deres chips.'],
      [104, 'martin', 'Så skal du bare gennem gården. Der er flere vagter, så brug taget og platformene.'],
    ],
    arenas: [ // from/to: felter, stage: kampens scene, next: gå videre til næste bane bagefter
      { from: 186, to: 206, boss: 'hoej', stage: 'stage-gaard', intro: 'indgang', next: true, outro: 'noegle' },
    ],
  },
  { // ---------- Del 2: inde i organisationen ----------
    name: 'Organisationen', width: 148, height: 20, start: [3, 16], music: 'base', floor: 'floor',
    bg: [[0, 'bg-gang'], [56, 'bg-scene'], [88, 'bg-gang'], [116, 'bg-scene']],
    blocks: [
      [0, -10, 148, 14, 'wall'], [56, 4, 1, 8, 'post'], [88, 4, 1, 8, 'post'], [116, 4, 1, 8, 'post'],
      [8, 14, 2, 2, 'case'], [19, 15, 2, 1, 'case'], [28, 14, 2, 2, 'case'], [30, 15, 2, 1, 'case'], [38, 14, 3, 2, 'case'], [47, 15, 2, 1, 'case'],
      [63, 14, 2, 2, 'case'], [71, 14, 2, 2, 'case'], [79, 15, 2, 1, 'case'],
    ],
    decor: [[0.4, 12, 2, 4, 'door']],
    decks: [[33, 12, 4], [66, 11, 4], [74, 11, 4], [126, 12, 4], [137, 12, 4]],
    bushes: [[11, 3], [23, 3], [33.5, 3], [43, 3]], hide: 'cloth',
    enemies: [['vagt', 16, 16, 'ryg'], ['slagsbror', 26.5, 16, 'ryg'], ['vagt', 35.5, 12, 'ryg'], ['kleppert', 37, 16, 'ryg'], ['vagt', 45, 16], ['slagsbror', 51, 16, 'ryg']],
    health: [[29, 14], [53, 16], [68, 11], [119, 16]],
    checkpoints: [[54, 16], [86, 16], [118, 16]],
    radio: [
      [3.5, 'martin', 'De ved ikke, du er her. {crouch}, og snig dig. Kom bag på dem, og slå dem ud med {hit}.'],
      [18, 'martin', 'De vender sig en gang imellem. Gem dig bag stoffet, når de kigger.'],
      [48, 'martin', 'Scenerummet er lige foran dig. Jeg kan se Esmeralda på kameraet!'],
      [85, 'martin', 'Pas på, Anders. Pablo er derinde.'],
    ],
    arenas: [
      { from: 57, to: 85, intro: 'afsloeret', waves: [[['slagsbror', 79, 14.9], ['vagt', 76, 11], ['vagt', 83, 16]], [['kleppert', 83, 16], ['slagsbror', 77.5, 16], ['vagt', 68, 11], ['slagsbror', 82, 16]]] },
      { from: 90, to: 114, boss: 'pablo', stage: 'stage-bag', outro: 'reddet' },
      { from: 121, to: 146, boss: 'direktor', stage: 'stage-scene', final: true, intro: 'direktoer', outro: 'slut' },
    ],
  },
];

// Hver ting tegnes med et billede fra arkene. s: { x, y, w, h } i banens enheder
const tile = (c, sheet, n, s, w) => { for (let x = 0; x < s.w - 1; x += w) G.prop(c, sheet, n, s.x + x, s.y, Math.min(w, s.w - x) + 0.4, s.h); };
const under = (c, s) => { c.save(); c.globalAlpha = 0.5; c.translate(s.x + s.w / 2, s.y + s.h + 0.5); c.scale(1, 0.1); const w = s.w * 0.62, g = c.createRadialGradient(0, 0, w * 0.5, 0, 0, w); g.addColorStop(0, '#000'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); };
const roof = (c, s, over) => { box(c, '#15161d', s.x - over, s.y - 7, s.w + over * 2, 9); box(c, '#3a3c48', s.x - over, s.y - 7, s.w + over * 2, 1.2); box(c, '#00000070', s.x, s.y + 2, s.w, 5); };
const PAINT = {
  hedge(c, s) { under(c, s); G.solid3(c, 'ting', 'hedge', s.x - 2, s.y - 3, s.w + 4, s.h + 5, 13, ['#7ea04a', 0.3, 2, 1]); G.roundOff(c, s, 0.1); },
  fence(c, s) { under(c, s); G.solid3(c, 'ting', 'fence', s.x - 1, s.y - 1, s.w + 2, s.h + 2, 15, ['#e0a869', 0.5]); G.roundOff(c, s); },
  plank(c, s) { under(c, s); G.solid3(c, 'ting', 'plank', s.x - 1, s.y - 1, s.w + 2, s.h + 2, 15, ['#e0a869', 0.5]); G.roundOff(c, s); },
  skip(c, s) { under(c, s); G.solid3(c, 'ting', 'skip', s.x - 2, s.y - 2, s.w + 4, s.h + 4, 26); G.roundOff(c, s, 0.1); },
  shed(c, s) { under(c, s); G.solid3(c, 'ting', 'shed', s.x - 4, s.y - 8, s.w + 8, s.h + 10, 26); G.glow(c, s.x + 22, s.y + 18, 26, '#ffb04a', 0.35); },
  logs(c, s) { under(c, s); G.solid3(c, 'ting', 'logs', s.x - 1, s.y - 2, s.w + 2, s.h + 4, 24); G.roundOff(c, s, 0.08); },
  table(c, s) { under(c, s); G.solid3(c, 'ting', 'table', s.x - 3, s.y - 3, s.w + 6, s.h + 5, 14); },
  stakit(c, s) { tile(c, 'ting', 'plank', s, 26); box(c, '#00000045', s.x, s.y, s.w, s.h); roof(c, { ...s, y: s.y + 4 }, 2); },
  base(c, s) { // indgangen til organisationen
    tile(c, 'ting', 'plank', { x: s.x, y: s.y, w: s.w, h: 82 }, 40); tile(c, 'ting', 'plank', { x: s.x, y: s.y + 80, w: s.w, h: 82 }, 40);
    box(c, '#0b0a1255', s.x, s.y, s.w, s.h); roof(c, s, 8);
    G.prop(c, 'ting', 'door', s.x + 52, s.y + 97, 46, 64);
    G.prop(c, 'natur', 'lampe', s.x + 55, s.y + 66, 30, 20); G.glow(c, s.x + 78, s.y + 86, 56, '#ffb04a', 0.55); G.glow(c, s.x + 96, s.y + 126, 8, '#ff3b3b', 0.9);
  },
  door(c, s) { G.prop(c, 'ting', 'door', s.x - 4, s.y - 3, s.w + 14, s.h + 4); },
  wall(c, s) { const g = c.createLinearGradient(0, s.y + s.h - 40, 0, s.y + s.h); g.addColorStop(0, '#07080c'); g.addColorStop(1, '#15171d'); c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h); box(c, '#2b2e37', s.x, s.y + s.h - 2.4, s.w, 2.4); },
  post(c, s) { // væg med åbning til næste rum
    const g = c.createLinearGradient(s.x, 0, s.x + s.w, 0); g.addColorStop(0, '#3a3d46'); g.addColorStop(0.4, '#1b1d24'); g.addColorStop(1, '#0c0d12');
    c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h); box(c, '#7f8796', s.x - 2, s.y + s.h - 3, s.w + 4, 3);
    box(c, '#0d3b22', s.x + 1.5, s.y + s.h - 14, 13, 7); G.glow(c, s.x + 8, s.y + s.h - 10, 18, '#58e08a', 0.6); G.text(c, 'Ud', s.x + 8, s.y + s.h - 12.4, '#d9ffe6', 0.55, 0.5, null);
  },
  case(c, s) { under(c, s); if (s.h > 20) G.solid3(c, 'ting', 'case', s.x - 3.6, s.y - 2, s.w + 7, s.h + 3, 24, ['#8d94a6', 0.35, 4, 1]); else G.solid3(c, 'ting', 'case2', s.x - 1, s.y - 2, s.w + 2, s.h + 3, 20, ['#8d94a6', 0.35, 1, 1]); G.roundOff(c, s, 0.12); },
};
const paintDeck = (c, grass, s) => {
  if (grass) { // træplatform
    for (const x of [s.x + 5, s.x + s.w - 9]) { G.prop(c, 'ting', 'fence', x, s.y + 4, 4, 252 - s.y); box(c, '#00000050', x + 2.6, s.y + 4, 1.4, 252 - s.y); }
    G.solid3(c, 'ting', 'deck', s.x - 4, s.y - 5, s.w + 8, 13, 16);
  } else { // lystrusse på stativer
    for (const x of [s.x + 3, s.x + s.w - 6]) { box(c, '#22242c', x, s.y + 6, 3, 250 - s.y); box(c, '#6d7484', x, s.y + 6, 0.8, 250 - s.y); }
    G.solid3(c, 'ting', 'truss', s.x - 2, s.y - 1, s.w + 4, 11, 13);
  }
};

// Jorden: et stykke, der kan gentages, med en blød overkant
const soil = {};
const groundTile = name => {
  const i = G.load(name);
  if (!soil[name] && ready(i)) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = i.naturalWidth; c.height = i.naturalHeight; x.drawImage(i, 0, 0);
    x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#00000000'); g.addColorStop(0.16, '#000'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    soil[name] = c;
  }
  return soil[name];
};

G.loadLevel = def => {
  const T = G.T, L = { def, solids: [], w: def.width * T, h: def.height * T };
  const add = (x, y, w, h, extra) => L.solids.push({ x: x * T, y: y * T, w: w * T, h: h * T, ...extra });
  L.solids.push({ x: -16, y: -400, w: 16, h: 900 }, { x: L.w, y: -400, w: 16, h: 900 });
  add(0, 16, def.width, 4);
  for (const b of def.blocks) add(b[0], b[1], b[2], b[3], { kind: b[4] });
  for (const [x, y, w] of def.decks) add(x, y, w, 0.4, { oneway: true });
  L.art = [...(def.decor || []), ...def.blocks].map(([x, y, w, h, kind]) => ({ kind, x: x * T, y: y * T, w: w * T, h: h * T })).concat(def.decks.map(([x, y, w]) => ({ kind: 'deck', x: x * T, y: y * T, w: w * T, h: 8 })));
  for (const [, n] of def.bg) G.load(n);
  for (const a of def.arenas) { if (a.stage) G.load(a.stage); if (a.boss) G.load('krop-' + a.boss); }
  for (const [t] of def.enemies) G.load('krop-' + (t === 'skytte' ? 'slagsbror' : t));
  L.bushes = def.bushes.map(([x, w], i) => ({ x: x * T, w: w * T, n: i }));
  L.checkpoints = def.checkpoints.map(([x, y]) => ({ x: x * T, y: y * T, on: false }));
  L.radio = def.radio.map(([x, who, s]) => ({ x: x * T, who, s }));
  L.arenas = def.arenas.map(a => ({ ...a, x0: a.from * T, x1: a.to * T }));
  return L;
};

const tallMan = { fig: 'hoej', vx: 0, x: 0, y: 256, dir: -1, face: -1, beat: 0 };
G.drawLevel = c => {
  const L = G.level, x0 = G.cam.x, x1 = x0 + G.VW, grass = L.def.floor === 'grass';
  const seen = s => s.x < x1 + 40 && s.x + s.w > x0 - 40;
  const ground = groundTile(grass ? 'jord-graes' : 'jord-gulv'), W = 230, H = 64;
  if (!grass) box(c, '#0e0d0c', x0, 254, G.VW, 70);
  if (ground) for (let x = Math.floor(x0 / W) * W; x < x1; x += W) c.drawImage(ground, x, 247, W + 0.5, H);
  for (const s of L.art) if (seen(s)) { if (s.kind === 'deck') paintDeck(c, grass, s); else PAINT[s.kind](c, s); }
  for (const k of L.checkpoints) if (k.x > x0 - 30 && k.x < x1 + 30) { // lygtepæl: rød, til man har nået den
    const col = k.on ? '#58ff9a' : '#ff5a4a';
    oval(c, k.on ? '#8dffba' : '#7d2b26', k.x, k.y - 31.6, 5.2, 5.2); if (k.on) oval(c, '#eafff2', k.x - 1, k.y - 33, 2.2, 2);
    G.prop(c, 'ting', 'lamp', k.x - 6.4, k.y - 39, 12.8, 41); G.glow(c, k.x, k.y - 31.6, k.on ? 30 : 13, col, k.on ? 0.75 : 0.4);
  }
  if (L.def.tall && L.arenas.every(a => !a.on && !a.done)) { tallMan.x = L.def.tall * 16; animate(tallMan, 'aim', { gun: 'g36', a: 0.95, breath: 0.03 }); G.figure(c, tallMan, { shadow: 256 }); }
  if (L.arenas.some(a => a.final && !a.done)) G.esmeralda(c, 144 * 16, 256);
};
// Esmeralda på stolen. Løfter hovedet, når der sker noget
G.esmeralda = (c, x, y, free) => {
  const n = free ? 'esm4' : ['esm2', 'esm1', 'esm2', 'esm3'][(G.time / 110 | 0) % 4], f = FRAMES.ting.f[n], u = 12.2;
  G.glow(c, x, y - 24, 50, '#8fb4ff', 0.25);
  G.prop(c, 'ting', n, x - f[2] / u / 2, y - f[3] / u + 1, f[2] / u, f[3] / u);
};
G.drawBushes = c => { // skjulesteder tegnes foran figurerne
  for (const b of G.level.bushes) {
    if (b.x > G.cam.x + G.VW + 30 || b.x + b.w < G.cam.x - 30) continue;
    if (G.level.def.hide === 'cloth') G.prop(c, 'ting', 'cloth', b.x - 7, 256 - 40, b.w + 14, 43);
    else G.prop(c, 'natur', b.n % 2 ? 'busk2' : 'busk', b.x - 9, 256 - 38, b.w + 18, 44);
  }
  if (G.level.def.floor === 'grass') for (let i = Math.floor(G.cam.x / 170) - 1; i < (G.cam.x + G.VW) / 170 + 1; i++) { const x = i * 170 + (i * 73 % 60); G.prop(c, 'natur', 'graes', x, 262 - 13, 26, 22); } // græstotter helt fremme
};
