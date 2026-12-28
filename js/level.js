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
      [21, 'martin', 'Dukker du dig i en busk, kan de ikke se dig. Ellers sigter du med {aim} og skyder med {shoot}.'],
      [34, 'martin', 'Skytte på taget! {roll} ruller dig under skuddet, også når du er dukket.'],
      [60, 'martin', 'Når den gule måler er fuld, trykker du {super}. Så kortslutter jeg deres chips.'],
      [104, 'martin', 'Så skal du bare gennem gården. Der er flere vagter, så brug taget og platformene.'],
    ],
    arenas: [ // from/to: felter, at: her står bossen, next: gå videre til næste bane bagefter
      { from: 186, to: 206, at: 196.6, boss: 'hoej', intro: 'indgang', next: true, talk: [], outro: 'noegle' },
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
      { from: 90, to: 114, boss: 'pablo', fists: true, wait: 270, talk: [], outro: 'reddet' },
      { from: 121, to: 146, boss: 'direktor', final: true, intro: 'direktoer', talk: [], outro: 'slut' },
    ],
  },
];

const planks = (c, s, dark, light, step = 5) => { for (let x = 0; x < s.w; x += step) { line(c, dark, 0.6, [[s.x + x, s.y + 2], [s.x + x, s.y + s.h]]); line(c, light, 0.5, [[s.x + x + 1.2, s.y + 3], [s.x + x + 1.2, s.y + s.h - 1]]); } };
const PAINT = {
  hedge(R, s, r, c) {
    R('#1d3a24', s.x, s.y + 1, s.w, s.h - 1);
    for (let i = 0; i < s.w * s.h / 9; i++) oval(c, ['#2a5230', '#35663a', '#234529'][r() * 3 | 0], s.x + 2 + r() * (s.w - 4), s.y + 2 + r() * (s.h - 4), 2.6, 1.8);
    for (let x = 1; x < s.w; x += 3) oval(c, '#56894c', s.x + x, s.y + 1 + r(), 2.2, 1.5);
  },
  fence(R, s, r, c, col = ['#6b4a34', '#8f6848', '#4a3224']) {
    for (let x = 0; x < s.w; x += 8) { poly(c, col[0], [[s.x + x, s.y + 3], [s.x + x + 3.5, s.y], [s.x + x + 7, s.y + 3], [s.x + x + 7, s.y + s.h], [s.x + x, s.y + s.h]]); line(c, col[1], 0.7, [[s.x + x + 1.4, s.y + 4], [s.x + x + 1.4, s.y + s.h - 1]]); }
    R(col[2], s.x - 1, s.y + 8, s.w + 2, 3); R(col[2], s.x - 1, s.y + 22, s.w + 2, 3);
  },
  plank(R, s, r, c) { PAINT.fence(R, s, r, c, ['#7c2c27', '#a5463a', '#54201d']); },
  skip(R, s, r, c) { // container
    poly(c, '#33485e', [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w - 6, s.y + s.h - 4], [s.x + 6, s.y + s.h - 4]]);
    for (let x = 12; x < s.w - 8; x += 12) line(c, '#48637e', 1.6, [[s.x + x, s.y + 5], [s.x + x, s.y + s.h - 6]]);
    R('#5f7f9e', s.x, s.y, s.w, 2.4); R('#24344a', s.x, s.y + 2.4, s.w, 1.4);
    for (let i = 0; i < 14; i++) { c.globalAlpha = 0.5; oval(c, '#8a5236', s.x + 8 + r() * (s.w - 16), s.y + 8 + r() * 30, 1 + r() * 2.4, 0.8 + r()); }
    c.globalAlpha = 1; R('#1a2230', s.x + 10, s.y + s.h - 4, 8, 4); R('#1a2230', s.x + s.w - 18, s.y + s.h - 4, 8, 4);
  },
  shed(R, s, r, c) { // rødt træskur som i filmen
    R('#6e2622', s.x, s.y, s.w, s.h); planks(c, s, '#4f1a19', '#8f3a30');
    R('#e4dccb', s.x + 26, s.y + 11, 24, 19); R('#ffc766', s.x + 28, s.y + 13, 20, 15); R('#e4dccb', s.x + 37.4, s.y + 13, 1.4, 15); R('#e4dccb', s.x + 28, s.y + 20, 20, 1.2);
    R('#23222e', s.x - 3, s.y, s.w + 6, 4); R('#5b5a6e', s.x - 3, s.y, s.w + 6, 1);
  },
  logs(R, s, r, c) { // brændestabel
    for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
      const x = s.x + 5.6 + i * 11.4 + (row % 2) * 0.6, y = s.y + s.h - 5.4 - row * 10.6;
      oval(c, '#3a271c', x, y, 6, 5.6); oval(c, '#a47a52', x, y, 4.8, 4.4); oval(c, '#7d5838', x, y, 3, 2.7); oval(c, '#b98d61', x, y, 1.6, 1.4);
    }
    R('#4a3224', s.x, s.y, s.w, 1.6);
  },
  table(R, s, r, c) { // bord og bænke
    for (const x of [8, s.w - 11]) { line(c, '#4a3224', 2.6, [[s.x + x, s.y + 2], [s.x + x - 4, s.y + s.h]]); line(c, '#4a3224', 2.6, [[s.x + x + 2, s.y + 2], [s.x + x + 6, s.y + s.h]]); }
    R('#7d583d', s.x, s.y + 8.5, s.w, 2.4); R('#8f6848', s.x, s.y, s.w, 3); R('#b98d61', s.x, s.y, s.w, 0.8);
  },
  stakit(R, s, r, c) { // det høje røde stakit, Anders går langs med
    R('#6a221f', s.x, s.y, s.w, s.h); planks(c, s, '#431514', '#8a342c', 7);
    R('#34100f', s.x, s.y + 8, s.w, 3); R('#34100f', s.x, s.y + s.h - 14, s.w, 3); R('#2a2a34', s.x - 2, s.y - 2, s.w + 4, 3.4); R('#5b5a6e', s.x - 2, s.y - 2, s.w + 4, 0.8);
    R('#43161a', s.x + s.w - 5, s.y, 5, s.h); line(c, '#9c4137', 0.8, [[s.x + s.w - 5, s.y + 1], [s.x + s.w - 5, s.y + s.h]]);
  },
  base(R, s, r, c) { // indgangen til organisationen
    R('#6e2622', s.x, s.y, s.w, s.h); planks(c, s, '#4f1a19', '#8f3a30');
    R('#23222e', s.x - 6, s.y - 4, s.w + 6, 7); R('#e4dccb', s.x - 6, s.y + 3, s.w + 6, 2);
    for (const wx of [8, 100, 140]) { R('#e4dccb', s.x + wx, s.y + 76, 28, 40); R('#ffc766', s.x + wx + 3, s.y + 79, 22, 34); R('#e4dccb', s.x + wx + 13, s.y + 79, 2, 34); R('#e4dccb', s.x + wx + 3, s.y + 95, 22, 2); }
    PAINT.door(R, { x: s.x + 54, y: s.y + 100, w: 32, h: 60 }, r, c);
  },
  door(R, s, r, c) {
    R('#c9c4b6', s.x - 2, s.y - 2, s.w + 4, s.h + 2); R('#5d6472', s.x, s.y, s.w, s.h); R('#7a8292', s.x + 1.5, s.y + 1.5, s.w - 3, 1); R('#3d424e', s.x + s.w - 7, s.y + s.h * 0.52, 4, 2);
    R('#1a1c24', s.x + s.w + 5, s.y + s.h * 0.44, 5, 8); oval(c, '#ff3b3b', s.x + s.w + 7.5, s.y + s.h * 0.44 + 2.4, 1, 1);
  },
  wall(R, s) { R('#0d0f17', s.x, s.y, s.w, s.h); },
  post(R, s, r, c) { // væg med åbning til næste rum
    R('#171a24', s.x, s.y, s.w, s.h); R('#2d3240', s.x + 1, s.y, 1.2, s.h); R('#8d96ab', s.x - 2, s.y + s.h - 3, s.w + 4, 3);
    R('#c9281e', s.x + 3, s.y + s.h - 12, 10, 5); oval(c, '#fff', s.x + 8, s.y + s.h - 9.5, 1.2, 1.2);
  },
  case(R, s, r, c) { // flightcases fra scenen
    R('#20232e', s.x, s.y, s.w, s.h);
    for (let y = 0; y < s.h; y += 16) {
      R('#2d3240', s.x + 2, s.y + y + 2, s.w - 4, 12); line(c, '#8d96ab', 1.1, [[s.x + 1, s.y + y + 1], [s.x + s.w - 1, s.y + y + 1]]); line(c, '#5c6478', 0.8, [[s.x + 1, s.y + y + 15], [s.x + s.w - 1, s.y + y + 15]]);
      R('#11131a', s.x + s.w / 2 - 4, s.y + y + 5, 8, 5); line(c, '#8d96ab', 0.9, [[s.x + s.w / 2 - 2.4, s.y + y + 7.5], [s.x + s.w / 2 + 2.4, s.y + y + 7.5]]);
    }
    for (const x of [s.x, s.x + s.w - 1.6]) R('#8d96ab', x, s.y, 1.6, s.h);
    for (const x of [s.x, s.x + s.w - 4]) for (const y of [s.y, s.y + s.h - 4]) R('#c3cad8', x, y, 4, 4);
  },
};

const CHUNK = 64 * 16; // banen males i stykker, så billederne ikke bliver for store til telefoner
function paintLevel(def, c, L) {
  const T = G.T, r = seeded(4), R = (...a) => box(c, ...a);
  if (def.floor === 'grass') {
    R('#2c2230', 0, 256, L.w, 64);
    for (let i = 0; i < L.w / 4; i++) oval(c, r() < 0.5 ? '#3a2d3c' : '#211924', r() * L.w, 270 + r() * 46, 1 + r() * 3, 0.8 + r() * 1.4);
    R('#28472c', 0, 256, L.w, 9);
    for (let x = 0; x < L.w; x += 1.6) { const h = 3 + r() * 4; line(c, ['#3a6638', '#4d7f44', '#2c5230'][r() * 3 | 0], 0.8, [[x, 261], [x + r() * 2 - 1, 258 - h]]); }
    for (let x = 0; x < L.w; x += 2.4) line(c, '#1d3522', 0.8, [[x, 264], [x + r() * 2 - 1, 266 + r() * 4]]);
  } else {
    R('#12141c', 0, 256, L.w, 64); R('#3b4152', 0, 256, L.w, 1.2); R('#232734', 0, 257.2, L.w, 6);
    for (let x = 0; x < L.w; x += 24) line(c, '#0a0b10', 0.6, [[x, 257], [x - 5, 264]]);
  }
  for (const [x, y, w, h, kind] of [...(def.decor || []), ...def.blocks]) PAINT[kind](R, { x: x * T, y: y * T, w: w * T, h: h * T }, r, c);
  for (const [dx, dy, dw] of def.decks) {
    const s = { x: dx * T, y: dy * T, w: dw * T };
    if (def.floor === 'grass') { // træplatform
      for (const lx of [s.x + 4, s.x + s.w - 7]) { R('#4a3224', lx, s.y + 5, 3, 251 - s.y); line(c, '#6b4a34', 0.6, [[lx + 0.8, s.y + 6], [lx + 0.8, 254]]); }
      R('#7d583d', s.x, s.y, s.w, 3); R('#a67c58', s.x, s.y, s.w, 0.8); R('#4a3224', s.x, s.y + 3, s.w, 2.4);
    } else { // lystrusse
      line(c, '#5c6478', 1, [[s.x, s.y + 1], [s.x + s.w, s.y + 1]]); line(c, '#5c6478', 1, [[s.x, s.y + 7], [s.x + s.w, s.y + 7]]);
      for (let i = 0; i < s.w; i += 8) line(c, '#454c5e', 0.8, [[s.x + i, s.y + 1], [s.x + i + 4, s.y + 7], [s.x + i + 8, s.y + 1]]);
      R('#98a1b6', s.x, s.y, s.w, 1);
      for (const lx of [s.x + 3, s.x + s.w - 5]) R('#2d3240', lx, s.y + 7, 2, 249 - s.y);
    }
  }
}

G.loadLevel = def => {
  const T = G.T, L = { def, solids: [], w: def.width * T, h: def.height * T }, r = seeded(9);
  const add = (x, y, w, h, extra) => L.solids.push({ x: x * T, y: y * T, w: w * T, h: h * T, ...extra });
  L.solids.push({ x: -16, y: -400, w: 16, h: 900 }, { x: L.w, y: -400, w: 16, h: 900 });
  add(0, 16, def.width, 4);
  for (const b of def.blocks) add(b[0], b[1], b[2], b[3]);
  for (const [x, y, w] of def.decks) add(x, y, w, 0.4, { oneway: true });
  if (!def.art) { // males én gang og genbruges, når man prøver igen
    def.art = [];
    for (let x = 0; x < L.w; x += CHUNK) {
      const c = G.canvas(Math.min(CHUNK, L.w - x), L.h);
      c.translate(-x, 0);
      paintLevel(def, c, L);
      def.art.push(c);
    }
    // Skjulesteder tegnes foran figurerne
    def.hides = def.bushes.map(([, w]) => {
      const b = G.canvas(w * T + 12, 34), W = w * T;
      if (def.hide === 'cloth') { // sort scenestof over en stang
        for (let i = 0; i < W; i += 4) { const y = 6 + Math.sin(i * 0.4) * 0.8; poly(b, i / 4 % 2 ? '#1a1c27' : '#242836', [[6 + i, y], [10 + i, y], [10.4 + i, 34], [5.6 + i, 34]]); }
        box(b, '#5c6478', 3, 4, W + 6, 1.8); box(b, '#8d96ab', 3, 4, W + 6, 0.6);
      } else for (let i = 0; i < W * 1.5; i++) {
        const u = r(), X = 6 + u * W, top = 28 - 23 * Math.sqrt(Math.sin(u * Math.PI));
        oval(b, ['#1c3a25', '#28502f', '#346539', '#234529'][r() * 4 | 0], X, top + r() * (34 - top), 3.4, 2.3);
      }
      return b;
    });
  }
  L.bushes = def.bushes.map(([x, w], i) => ({ x: x * T, w: w * T, art: def.hides[i] }));
  L.checkpoints = def.checkpoints.map(([x, y]) => ({ x: x * T, y: y * T, on: false }));
  L.radio = def.radio.map(([x, who, s]) => ({ x: x * T, who, s }));
  L.arenas = def.arenas.map(a => ({ ...a, x0: a.from * T, x1: a.to * T }));
  return L;
};

const SIT = () => pad14([0.02, 0.35, 1.1, 0.5, 1.2, 1.42, 0.02, 1.3, 0.1]);
G.drawLevel = c => {
  const L = G.level, S = G.S, x0 = G.cam.x, x1 = x0 + G.VW;
  L.def.art.forEach((a, i) => { // kun det udsnit, der ses
    const left = Math.max(x0, i * CHUNK), right = Math.min(x1, i * CHUNK + a.canvas.width / S);
    if (right > left) c.drawImage(a.canvas, (left - i * CHUNK) * S, G.cam.y * S, (right - left) * S, G.VH * S, left, G.cam.y, right - left, G.VH);
  });
  for (const k of L.checkpoints) {
    box(c, '#2b2e39', k.x - 1, k.y - 24, 2, 24); box(c, INK, k.x - 5.5, k.y - 34, 11, 11);
    box(c, k.on ? '#6fe08a' : '#5a3038', k.x - 4.5, k.y - 33, 9, 9);
    if (k.on) G.glow(c, k.x, k.y - 28, 20, '#6fe08a', 0.4);
  }
  if (L.def.tall && L.arenas.every(a => !a.on && !a.done)) G.sprite(c, L.def.tall * 16, 256, -1, false, b => G.drawMan(b, LOOKS.hoej, POSE.idle(G.time)));
  if (L.arenas.some(a => a.final && !a.done)) { // Esmeralda på stolen bag direktøren
    const x = 144 * 16;
    G.glow(c, x, 226, 50, '#8fb4ff', 0.28);
    box(c, '#5a3f2b', x + 3, 226, 3, 20); box(c, '#5a3f2b', x - 7, 244, 13, 2.6); box(c, '#3f2b1d', x - 7, 246, 2, 10); box(c, '#3f2b1d', x + 4, 246, 2, 10);
    G.sprite(c, x, 256, -1, false, b => G.drawMan(b, LOOKS.esmeralda, SIT()));
  }
};
G.drawBushes = c => { for (const b of G.level.bushes) G.put(c, b.art, b.x - 6, 256 - 32); };
