// CUTSCENES. Ret replikkerne her.
//
// Hver linje er ét kameraskud: S('billede', [replikker], { valg })
// Billedet ligger i assets/scener. Et klik viser næste replik og klipper derefter til næste skud. Skud uden replikker klipper selv videre.
// Replik: [figur, tekst, talerens plads 0-1 (fra venstre mod højre), true hvis stemmen kommer fra telefon eller headset]
// Valg:   cap: fortællertekst, bang: lydord, boom: true = eksplosion, zoom/fx/fy: tættere på (1 = hele billedet, fx/fy = hvor 0-1), hold: hvor længe et skud uden replikker bliver stående, end: true = sidste skud klipper selv videre, music: skift musik (navn fra PARTS i audio.js)
const S = (img, say, o) => ({ img: 'scener/' + img, say, ...o });
const SCENES = { // Replikkerne følger manuskriptet til Breaking Free. Skud uden replik fortæller med billedet alene
  aabning: [
    // Direktørens kontor
    S('a1', [['pablo', 'Lejemorderen, du sendte ud, har fejlet.', 0.67]], { cap: 'Organisationens hovedkvarter' }),
    S('a3', [['pablo', 'Sebastian er erklæret død.', 0.72]]),
    S('a4', null, { zoom: 2.7, fx: 0.78, fy: 0.42, hold: 110 }),
    S('a2', [['direktor', 'Har vi slet ikke noget spor af ham?', 0.5], ['pablo', 'Desværre ikke.', 0.8, true]]),
    S('a4', null, { hold: 150 }),
    S('a5', null, { hold: 100 }),
    S('a2', [['direktor', 'Hvad venter du på?', 0.5], ['direktor', 'Du ved, hvad du skal gøre.', 0.5]], { zoom: 1.7, fy: 0.1 }),
    S('a6', null, { hold: 130 }),
    // Middagen
    S('d1', [['esmeralda', 'Hvor var det sødt af dig at invitere mig.', 0.72]], { cap: 'Fredag aften ...', zoom: 1.12, fy: 0.9 }),
    S('d2', [['esmeralda', 'Det plejer ikke ligefrem at være dig, der inviterer mig.', 0.68]]),
    S('d3', [
      ['anders', 'Det var da så lidt.', 0.64],
      ['esmeralda', 'Du har da klædt dig godt på i dag.', 0.15],
      ['anders', 'Nå, det her? Det er bare det, jeg lige kunne finde.', 0.64],
    ]),
    S('d4', [['esmeralda', 'Anders, jeg må sige, at jeg nyder dit selskab.', 0.85]]),
    S('d2', [
      ['esmeralda', 'Jeg har tænkt på, om vi ikke skal prøve at komme videre.', 0.6],
      ['esmeralda', 'Altså, det her er vores syvende date, og jeg synes, det er det samme hver gang.', 0.6],
    ], { zoom: 1.7, fx: 0.9, fy: 0.25 }),
    S('d5', null, { hold: 110 }),
    S('d5', null, { zoom: 2.4, fx: 0.72, fy: 0.22, hold: 90 }),
    S('d6', [
      ['esmeralda', 'Hører du overhovedet efter?', 0.7],
      ['esmeralda', 'Årgh! Jeg går ud og pudser næsen, og så kan vi gå!', 0.7],
    ]),
    S('d7', [['tjener', 'Deres regning.', 0.68]]),
    S('d8', [['esmeralda', 'Nå, men så tak for i aften.', 0.5], ['anders', 'Selv tak.', 0.4]]),
    S('d9', null, { hold: 140 }),
    // Bortførelsen
    S('k2', null, { cap: 'Senere samme aften', hold: 160 }),
    S('k3', null, { hold: 90 }),
    S('k4', null, { hold: 100 }),
    S('k5', null, { hold: 130 }),
    // Regningen
    S('r1', null, { cap: 'Hjemme hos Anders', hold: 140 }),
    S('r2', null, { hold: 90 }),
    S('r3b', null, { hold: 170 }),
    S('r3b', null, { zoom: 2.3, fx: 0.66, fy: 0.62, hold: 200 }),
    S('m2', [['anders', 'Martin, pak dit grej.', 0.5]]),
    S('m1', null, { hold: 130 }),
    S('r4', null, { hold: 130 }),
    S('r5', null, { hold: 160 }),
  ],
  indgang: [ // Anders ved hjørnet. Bagefter kommer kampen mod håndlangeren
    S('i1', null, { hold: 150 }), // det ikoniske skud fra filmen: Anders bag stakittet
    S('i1', [['martin', 'Her til højre om hjørnet står der en vagt.', 0.2, true]], { zoom: 1.5, fx: 0.55, fy: 0.68 }),
    S('i2', [['martin', 'Det må være herinde, de har hende.', 0.2, true]]),
    S('i2', [['martin', 'Du må hellere lige tage dig af vagten.', 0.5, true]], { zoom: 2.3, fx: 0.12, fy: 0.75 }),
    S('i3', [['anders', 'Forstået.', 0.5]]),
  ],
  noegle: [
    S('n1', null, { hold: 150 }),
    S('n2', [['anders', 'Så er det dig.', 0.42]]),
    S('n3', [['martin', 'Er på sagen.', 0.5]]),
    S('n4', null, { hold: 100 }),
    S('n3', [['martin', 'Bare lidt endnu ...', 0.5]], { zoom: 1.8, fy: 0.12 }),
    S('n4', [['anders', 'Skynd dig!', 0.33]], { zoom: 1.9, fx: 0.2, fy: 0.2 }),
    S('n5', null, { hold: 170 }),
  ],
  afsloeret: [
    S('f1', null, { hold: 130 }),
    S('f2', [['esmeralda', 'Anders!', 0.6]]),
    S('f3', [
      ['pablo', 'Før hende ind til direktøren.', 0.5],
      ['pablo', 'Vi tager os af forræderen.', 0.5],
    ]),
    S('f4', null, { bang: 'RATATATA!' }),
  ],
  reddet: [ // Pablo har fået Anders ned at ligge
    S('g2', null, { hold: 130 }),
    S('g1', [['pablo', 'Din usle forræder!', 0.38]]), // samme skæve vinkel som i filmen
    S('g3', null, { bang: 'BANG!', hold: 100 }),
    S('g4', null, { hold: 120 }),
    S('g5', null, { hold: 130 }),
    S('g6', [['martin', 'Brug for en hånd?', 0.45]]),
    S('g7', [['anders', 'Tak, du.', 0.72]]),
    S('g7', [
      ['martin', 'Du må hellere skynde dig. Jeg skal nok tage mig af ham her.', 0.45],
      ['anders', 'Selvfølgelig.', 0.72],
    ], { zoom: 1.6, fx: 0.45, fy: 0.1 }),
  ],
  direktoer: [
    S('h1', [['direktor', 'Ah, hvilken overraskelse at se dig her.', 0.52]]),
    S('h2', null, { hold: 90 }),
    S('h2', [['direktor', 'Nå ja, undskyld. Men det er ret uhøfligt at pege med sådan en.', 0.3, true]], { zoom: 1.6, fx: 0.4, fy: 0.05 }),
    S('h4', [['esmeralda', 'Hvorfor gør I det her?', 0.4]]),
    S('h5', null, { hold: 130 }), // blikket: det må Anders selv fortælle
    S('h6', [
      ['direktor', 'Anders er ikke den, du tror, han er. Han er i virkeligheden lejemorder.', 0.15],
      ['direktor', 'Han er faktisk den bedste lejemorder, denne organisation har haft.', 0.15],
    ]),
    S('h7', [['direktor', 'Men en dag opstod der en fejl i hans chip, og da han vågnede, mistede vi kontrollen over ham. Han slap væk.', 0.5, true]]),
    S('h8', [
      ['direktor', 'Jeg sendte mine bedste agenter, og ikke engang de kunne fange ham.', 0.55],
      ['direktor', 'Og så endte han hos dig.', 0.55],
    ]),
    S('h9', [['esmeralda', 'Det passer ikke!', 0.5]]),
    S('h2', null, { zoom: 2, fx: 0.36, fy: 0.05, hold: 100 }),
    S('h10', null, { bang: 'BANG!' }),
  ],
  slut: [
    S('e1', null, { hold: 130 }),
    S('e1b', [['anders', 'Du skulle virkelig have dræbt mig, da du havde chancen.', 0.54]]), // set over direktørens skulder som i filmen
    S('e2', null, { bang: 'BANG!', hold: 150 }),
    S('e3', [['esmeralda', 'Så det passer altså.', 0.34], ['anders', 'Esmeralda, jeg ...', 0.74]], { music: 'slut' }), // Main Theme begynder stille her og spiller filmen ud
    S('e4', [['esmeralda', 'Slip mig!', 0.68]]),
    S('e5', [['anders', 'Esmeralda, det er fortid nu. Jeg er ikke den, de siger, jeg er. I hvert fald ikke længere.', 0.4]]),
    S('e5', [['anders', 'Tror du mig nu?', 0.35]], { zoom: 1.6, fx: 0.5, fy: 0.1 }),
    S('e6', null, { hold: 200 }),
    S('e7', [['martin', 'Øh ... jeg har sat selvdestruktionen i gang, så stedet springer i luften om lidt.', 0.6]]),
    S('e7', [['martin', 'Så vi burde nok se at komme væk ...?', 0.55]], { zoom: 2.1, fx: 0.66, fy: 0.4 }),
    S('e8', null, { bang: 'BOOOM!', boom: true, hold: 170 }),
    // Næste morgen
    S('e9', [
      ['martin', 'Er det så slut nu?', 0.35],
      ['anders', 'Altså, organisationens netværk er nede, og vi har gjort det af med direktøren, så ja.', 0.45],
    ], { cap: 'Næste morgen' }),
    S('e10', [['anders', 'Av!', 0.2], ['martin', 'Undskyld ... Og så er den ude.', 0.7]]),
    S('e11', [
      ['anders', 'Nå, skal vi så ud på vores syvende date?', 0.42],
      ['esmeralda', 'Vi var da på vores syvende date i går.', 0.57],
      ['anders', 'Synes du selv, den talte med?', 0.42],
    ]),
    S('e12', [['martin', 'Hey guys ...', 0.38]]),
    S('e13', [['martin', 'Hallo? Hvad med mig?', 0.5]]),
    S('e13', [['martin', 'Nå. Fuck det så.', 0.5]], { zoom: 1.3, fx: 0.55, fy: 0.6 }),
    S('e14', null, { hold: 999 }),
  ],
  efter: [ // efter slutskærmen. Musikken fortsætter ind i rulleteksterne
    S('x1', null, { hold: 200 }),
    S('x2', null, { hold: 300, end: true }),
  ],
};
// Scenernes billeder hentes, når menuen er klar, så spillet starter hurtigt
addEventListener('load', () => { for (const q of Object.values(SCENES).flat()) G.load(q.img); });

function drawShot(c, q, t, n) {
  const x = 6, y = 6, w = 372, h = 204;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const hit = q.bang && t < 14 ? 14 - t : 0; // billedet ryster, når der skydes
  const slow = Math.min(1, t / 420), wide = !q.zoom;
  G.cover(c, q.img, x + (hit ? rnd(-hit, hit) * 0.25 : 0), y + (hit ? rnd(-hit, hit) * 0.2 : 0), w, h, q.fx === undefined ? 0.5 : q.fx, q.fy === undefined ? 0.4 : q.fy, (q.zoom || 1) * (wide ? 1.1 - 0.08 * slow : 1.02 + 0.07 * slow)); // totalbilleder glider ud, nærbilleder ind
  if (q.bang) {
    if (t < 5) { c.globalAlpha = 1 - t / 5; box(c, '#fff', x, y, w, h); c.globalAlpha = 1; }
    const k = 1 + 0.5 * Math.max(0, 1 - t / 9);
    c.save();
    c.translate(x + w * 0.5, y + h * 0.76); c.rotate(-0.1); c.scale(k, k);
    G.text(c, q.bang, 0, -14, '#fff', 5.4, 0.5, '#c9281e');
    c.restore();
  }
  if (q.cap) {
    const z = G.touch.on ? 1.25 : 1, lines = G.wrap(q.cap, w * 0.7, z), cw = Math.max(...lines.map(l => G.textW(l, z))) + 12, ch = lines.length * 9.5 * z + 6;
    box(c, INK, x + 5, y + 5, cw + 2, ch); box(c, '#ffe39a', x + 6, y + 6, cw, ch - 2);
    lines.forEach((l, i) => G.text(c, l, x + 12, y + 10 + i * 9.5 * z, INK, z, 0, null));
  }
  if (q.say) {
    const [who, s, at, far] = q.say[n], big = G.touch.on ? 1.42 : 1.15, lh = 9.5 * big; // større skrift på små skærme
    const L = LOOKS[who], lines = G.wrap(s, Math.min(w - 34, G.touch.on ? 310 : 250), big);
    const bw = Math.max(G.textW(L.name, 0.9) + 34, ...lines.map(l => G.textW(l, big))) + 20, bh = lines.length * lh + 11;
    const tx = x + w * at, bx = clamp(tx - bw / 2, x + 6, x + w - bw - 6), by = y + h - bh - 8;
    const r = 7, px = clamp(tx, bx + G.textW(L.name, 0.9) + 26, bx + bw - 14);
    c.lineWidth = 1.4; c.strokeStyle = INK; c.fillStyle = '#fff'; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(bx + r, by); if (!far) { c.lineTo(px - 5, by); c.lineTo(px + 1, by - 9); c.lineTo(px + 5, by); } c.lineTo(bx + bw - r, by);
    c.quadraticCurveTo(bx + bw, by, bx + bw, by + r); c.lineTo(bx + bw, by + bh - r); c.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
    c.lineTo(bx + r, by + bh); c.quadraticCurveTo(bx, by + bh, bx, by + bh - r); c.lineTo(bx, by + r); c.quadraticCurveTo(bx, by, bx + r, by);
    c.fill(); c.stroke();
    const nw = G.textW(L.name, 0.9) + 10; // navneskilt på kanten af boblen
    box(c, INK, bx + 5, by - 7.5, nw, 11.5); G.text(c, L.name, bx + 10, by - 5.6, L.color, 0.9, 0, null);
    lines.forEach((l, i) => G.text(c, l, bx + 10, by + 7 + i * lh, INK, big, 0, null));
  }
  c.restore();
}

// Afspiller. G.cut er null, når der ikke vises en cutscene. t: tid siden sidste klik, age: tid siden klippet
G.cut = null;
const bangSound = q => {
  if (!q.bang) return;
  G.audio.play(q.boom ? 'boom' : 'gun'); G.rumble(q.boom ? 600 : 200, 0.8);
  if (q.bang.length > 6 && !q.boom) for (const d of [110, 220, 330, 440]) setTimeout(() => G.audio.play('gun'), d);
};
G.playScene = (name, done) => {
  G.cut = { name, shots: SCENES[name], i: 0, n: 0, t: 0, age: 0, done };
  G.audio.music({ aabning: 'aabning', efter: 'pablo', indgang: 'lawn', noegle: 'lawn' }[name] || 'story');
  bangSound(SCENES[name][0]);
};
G.updateScene = () => {
  const s = G.cut, P = G.pressed, q = s.shots[s.i];
  s.t++; s.age++;
  const finish = () => { G.cut = null; G.releaseAll(); s.done(); };
  if (P.pause || P.roll) return finish();
  const last = s.i === s.shots.length - 1, auto = !q.say && (!last || q.end) && s.age > (q.hold || 110);
  if (!auto && (s.t < 14 || !(P.start || P.jump || G.mouse.click))) return;
  s.t = 0;
  if (!auto) G.audio.play('select');
  if (q.say && s.n < q.say.length - 1) { s.n++; return; }
  if (last) return finish();
  s.n = s.age = 0;
  bangSound(s.shots[++s.i]);
  if (s.shots[s.i].music) G.audio.music(s.shots[s.i].music);
};
G.drawScene = c => {
  const s = G.cut;
  box(c, '#f1ebdc', 0, 0, G.W, G.H);
  box(c, INK, 4.4, 4.4, 375.2, 207.2);
  drawShot(c, s.shots[s.i], s.age, s.n);
  if (s.t > 70 && G.pad.on) {
    box(c, INK, G.W - 100, 0, 100, 13);
    G.hints(c, [['A', 'Videre'], ['B', 'Spring over']], G.W - 5, 3.4, 1);
  } else if (s.t > 70 && !G.touch.on) {
    const t = 'Klik eller mellemrum: videre    Esc: spring over', w = G.textW(t, 0.8) + 10;
    box(c, INK, G.W - w, 0, w, 10);
    G.text(c, t, G.W - w + 5, 2.4, '#ffe39a', 0.8, 0, null);
  }
};

// ---------- Rulletekster efter historien ----------
// '# ' er en stor overskrift, '## ' en lille, [venstre, højre] er rolle og navn, '' er luft
const ROLLTEXT = [
  '# Breaking Free', 'P-Runners Stories, episode 4', '',
  'Spillet er baseret på kortfilmen', 'Breaking Free fra Haase Arts', '', '',
  '## Medvirkende',
  ['Anders', 'Anders'], ['Esmeralda', 'Esmeralda'], ['Direktøren', 'Simon'], ['Martin', 'Tim'], ['Pablo', 'David'], ['Bob', 'Aske'],
  ['Håndlanger 1', 'Malthe'], ['Håndlanger 2', 'Andreas'], ['Håndlanger 3', 'Martin'], ['Håndlanger 4', 'Nicolai'], ['Håndlanger 5', 'Frederik'], ['Håndlanger 6', 'Bjarke'],
  ['Håndlanger 7', 'Mikkel'], ['Håndlanger 8', 'Theis'], ['Håndlanger 9', 'Jonathan'], ['Håndlanger 10', 'Rasmus'], ['Håndlanger 11', 'Rasmus'], '', '',
  '## Kortfilmen',
  ['Instruktør', 'Nicolai'], ['Producer', 'Asmund'], ['Idé', 'Nicolai'], ['', 'Anders'], ['Kamera og foto', 'Asmund'],
  ['Manuskript', 'Nicolai'], ['', 'Esmeralda'], ['', 'Asmund'], ['Lys', 'Tim'], ['Klip', 'Nicolai'], ['Visuelle effekter', 'Nicolai'],
  ['Lyd', 'Aske'], ['', 'Nicolai'], ['Casting', 'Nicolai'], ['Musik', 'Nicolai'], ['Location', 'Nicolai'], ['Props', 'Nicolai'], ['Make-up', 'Christiane'], ['Assistent/runner', 'Jeanette'], '', '',
  '## Spillet',
  ['Produktion', 'Haase Arts'], ['Idé og instruktion', 'Anders'], ['Kode', 'Claude'], ['Tegninger', 'Magnific'], '', '',
  '## Musik i spillet',
  'P-Runners Main Theme', 'P-Runners Mission Theme', '', '',
  '## Tak til', 'Alle, der var med i filmene,', 'og dig, der spillede med',
];
// Billeder, der toner forbi ved siden af teksten
const ROLL_PICS = ['a6', 'd1', 'k5', 'i1', 'f2', 'g1', 'g6', 'h1', 'e1b', 'e6', 'e8', 'e11', 'e14', 'x2'];

// ---------- "Om spillet" i menuen: [overskrift, linjer ...] ----------
const CREDITS = [
  ['Et spil fra', 'Haase Arts'],
  ['Baseret på kortfilmen', 'Breaking Free', 'P-Runners Stories, episode 4'],
  ['Musik', 'P-Runners Main Theme', 'P-Runners Mission Theme'],
  ['Tak til', 'Alle, der var med i filmene'],
];

// ---------- Figurernes baggrund, vises under "Figurer" i menuen ----------
const BIOS = [
  ['anders', 'Tidligere lejemorder', ['Anders blev trænet af organisationen, fra han var helt ung, og ingen har været bedre. En chip i nakken sørgede for, at han aldrig stillede spørgsmål.', 'En nat brændte chippen sammen midt i en opgave. Han lagde pistolen fra sig og gik. Siden har han prøvet at leve som alle andre, og det er sværere, end det ser ud.']],
  ['esmeralda', 'Anders\' date', ['Esmeralda mødte Anders på en café, hvor han sad med ryggen mod væggen og holdt øje med døren. Hun syntes, det var charmerende.', 'Syv dates senere ved hun stadig ikke, hvad han laver, og hun er træt af halve svar. Hun finder sig ikke i ret meget, heller ikke bundet til en stol.']],
  ['martin', 'Hacker og Anders\' bedste ven', ['Martin passede engang organisationens servere. Da Anders stak af, slettede Martin alle spor efter ham og sagde op samme nat.', 'Nu bor han på et loft med for mange skærme og for lidt søvn. Han kan komme ind i alle systemer, men helst uden selv at rejse sig fra stolen.']],
  ['bob', 'Lejemorder', ['Bob og Anders blev trænet side om side. Kun én mand har nogensinde ramt Anders med et skud, og det var Bob.', 'Han har stadig sin chip og gør, hvad den siger. Han taler næsten aldrig, og de fleste når kun at se hætten.']],
  ['pablo', 'Direktørens højre hånd', ['Pablo har ingen chip. Han gik selv ind ad døren og bad om et job, og det minder han gerne de andre om.', 'Han og Anders løste engang opgaverne sammen. Da Anders gik, kaldte alle andre det en teknisk fejl. Pablo kaldte det forræderi.']],
  ['direktor', 'Leder af organisationen', ['Han overtog organisationen som ganske ung og fik udviklet chippen, så ingen nogensinde kunne sige nej til ham igen.', 'Han hæver ikke stemmen, og han får aldrig selv snavs på hænderne. Kun én er sluppet fra ham, og det har han tænkt sig at rette op på.']],
  ['hoej', 'Vagt ved bygning K14', ['Han er over to meter høj og så tynd, at han kan gemme sig bag en halvåben dør. Det gjorde han hjemme hos Esmeralda.', 'Ingen i organisationen kan huske, hvad han hedder, og han har aldrig rettet nogen. Han skyder til gengæld bedre end de fleste.']],
];
