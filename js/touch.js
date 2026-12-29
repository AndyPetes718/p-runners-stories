// Mobil og tablet: joystick under venstre tommel og knapper til højre. Knapperne skifter mellem løb, nævekamp og cutscenes.
{
  const app = document.getElementById('app'), layer = document.getElementById('touch');
  // [handling, tekst, x, y, størrelse, farve]. x og y måles fra nederste højre hjørne i knapbredder (--b)
  const SETS = {
    play: [['jump', 'Hop', 0, 0.05, 1.12, '#4f9e3c'], ['attack', 'Slå', 1.22, 0, 1.06, '#cf2f3a'], ['special', 'Skyd', 0.04, 1.26, 1.06, '#2a74c4'], ['duck', 'Duk', 1.24, 1.16, 0.94, '#5b6278'], ['super', 'Special', 2.4, 0.05, 0.9, '#d99a12']],
    fight: [['hp', 'Slag', 1.16, 1.18, 1.04, '#cf2f3a', 1], ['hk', 'Spark', 0, 1.18, 1.04, '#2a74c4', 2], ['lp', 'Slag', 1.16, 0, 1.04, '#8f2430', 3], ['lk', 'Spark', 0, 0, 1.04, '#1c4f86', 4], ['block', 'Parér', 2.34, 0, 0.94, '#5b6278'], ['jump', 'Løb', 2.34, 1.02, 0.8, '#5b6278'], ['grab', 'Kast', 2.34, 1.9, 0.8, '#6a4a86'], ['super', 'Næve-regn', 0.6, 2.36, 0.9, '#d99a12']],
    cut: [], back: [],
  };
  const el = (cls, html = '', parent = layer) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; parent.append(d); return d; };
  const stick = el('stick'), knob = el('knob', '', stick), corner = el('corner');
  const btns = [];
  for (const [set, list] of Object.entries(SETS)) for (const [act, s, x, y, size, col, n] of list) {
    const d = el('tb ' + set + ' ' + act, (n ? `<b>${n}</b>` : '') + `<span>${s}</span>`);
    d.style.cssText = `right:calc(var(--sr) + var(--b) * ${x});bottom:calc(var(--sb) + var(--b) * ${y});width:calc(var(--b) * ${size});height:calc(var(--b) * ${size});--c:${col}`;
    btns.push({ d, act, set });
  }

  let mode = null, move = null, base = [0, 0], full = false, moving = false, wasOn = G.touch.on;
  const fingers = new Map(), on = new Set(); // finger -> knap, og de handlinger der holdes nede
  const press = a => { on.add(a); G.press('touch', a); }, drop = a => { on.delete(a); G.release('touch', a); };
  const set = (a, v) => { if (v !== on.has(a)) (v ? press : drop)(a); };
  const size = () => G.view.b * 0.78; // joystickkets radius
  const place = () => { stick.style.transform = move === null ? '' : `translate(${base[0]}px, ${base[1]}px)`; stick.classList.toggle('free', move !== null); };

  function steer(x, y) {
    const R = size();
    let dx = x - base[0], dy = y - base[1], d = Math.hypot(dx, dy);
    if (d > R * 1.65) { const k = 1 - R * 1.65 / d; base[0] += dx * k; base[1] += dy * k; dx = x - base[0]; dy = y - base[1]; d = R * 1.65; place(); } // joysticket følger med, så man hurtigt kan vende om
    const tall = Math.abs(dy) > Math.abs(dx) * 0.8;
    set('left', dx < -R * 0.28); set('right', dx > R * 0.28);
    set('up', dy < -R * 0.5 && tall); set('down', dy > R * 0.5 && tall);
    set('sprint', mode === 'play' && d > R * (on.has('sprint') ? 1.05 : 1.35) && !tall);
    G.touch.slow = d < R * 0.62;
    const k = Math.min(1, R / (d || 1));
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }
  function center() {
    move = null; G.touch.slow = false; knob.style.transform = ''; place();
    for (const a of ['left', 'right', 'up', 'down']) set(a, false);
    if (mode === 'play') set('sprint', false);
  }
  // Nærmeste knap under fingeren. Fingeren må gerne ramme lidt ved siden af
  const hit = (x, y) => {
    let best = null, score = 1.3;
    for (const b of btns) if (b.set === mode && !b.off) { const w = b.d.offsetWidth / 2, k = Math.hypot(x - b.d.offsetLeft - w, y - b.d.offsetTop - w) / w; if (k < score) { score = k; best = b; } }
    return best;
  };
  const hold = (id, b) => {
    const old = fingers.get(id);
    if (old === b) return;
    fingers.set(id, b);
    if (old && ![...fingers.values()].includes(old)) { drop(old.act); old.d.classList.remove('on'); }
    if (b) { press(b.act); b.d.classList.add('on'); if (G.settings.rumble && navigator.vibrate) navigator.vibrate(8); }
  };
  const clear = () => { for (const id of [...fingers.keys()]) hold(id, null); fingers.clear(); center(); for (const a of [...on]) drop(a); };

  layer.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (e.pointerType === 'mouse') return;
    if (e.target === corner) { G.audio.play('select'); G.press('touch', 'pause'); G.release('touch', 'pause'); return; }
    const [x, y] = G.point(e);
    if (x < G.view.w * 0.45) { if (move === null) { move = e.pointerId; base = [x, y]; place(); steer(x, y); } } else hold(e.pointerId, hit(x, y));
  });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') return;
    if (e.pointerId === move) steer(...G.point(e));
    else if (fingers.has(e.pointerId)) { const b = hit(...G.point(e)); if (b) hold(e.pointerId, b); } // glid fra knap til knap
  });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => {
    if (e.pointerId === move) center();
    else if (fingers.has(e.pointerId)) { hold(e.pointerId, null); fingers.delete(e.pointerId); }
  });
  addEventListener('blur', clear);

  G.pollTouch = () => {
    if (G.touch.on !== wasOn) { wasOn = G.touch.on; resize(); } // skiftet mellem fingre og mus
    const T = G.touch.on, want = !T ? '' : G.cut || scene === 'roll' ? 'cut' : scene === 'play' ? (G.fists ? 'fight' : 'play') : scene === 'select' ? 'back' : '';
    if (want !== mode) {
      clear(); mode = want; layer.className = mode;
      corner.textContent = { cut: 'Spring over', back: 'Tilbage' }[mode] || 'II';
      corner.classList.toggle('wide', mode === 'cut' || mode === 'back');
    }
    if (!mode) return;
    for (const a of on) G.keep('touch', a); // holdes stadig efter en cutscene
    if (mode !== 'play' && mode !== 'fight') return;
    const f = (G.bout ? G.bout.me.meter : G.player.spark) >= 100, m = on.has('left') || on.has('right');
    if (f !== full) { full = f; layer.classList.toggle('full', f); }
    if (!layer.classList.contains('full') && full) layer.classList.add('full');
    for (const b of btns) if (b.act === 'super') b.off = !full;
    if (m !== moving) { moving = m; btns.find(b => b.act === 'duck').d.lastChild.textContent = m ? 'Rul' : 'Duk'; }
  };

  // Størrelser. Holdes telefonen lodret, drejes spillet, så det også virker, når rotationen er låst
  G.layout = () => {
    const W = innerWidth, H = innerHeight, rot = G.touch.on && H > W, w = rot ? H : W, h = rot ? W : H, k = Math.min(w / G.W, h / G.H);
    G.view = { w, h, k, rot, x: (w - G.W * k) / 2, y: (h - G.H * k) / 2, b: clamp(h * 0.172, 50, 92) };
    app.classList.toggle('rot', rot);
    app.style.cssText = `width:${w}px;height:${h}px;--b:${G.view.b}px;--u:${k}px` + (rot ? `;transform:translateX(${W}px) rotate(90deg)` : '');
    clear();
  };
  addEventListener('contextmenu', e => e.preventDefault());
  for (const ev of ['gesturestart', 'touchmove']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });

  // Første tryk: fuld skærm på tværs, hvor telefonen kan det
  let first = true;
  addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse') return;
    G.audio.unlock(); // på telefoner må lyden først starte, når fingeren slippes
    if (!first) return;
    first = false;
    if (!document.fullscreenEnabled || document.fullscreenElement || G.noFull) return;
    Promise.resolve(document.documentElement.requestFullscreen({ navigationUI: 'hide' })).then(() => screen.orientation.lock('landscape')).catch(() => {});
  });
  document.addEventListener('visibilitychange', () => { if (G.touch.on) G.audio.sleep(document.hidden); }); // ingen musik, når telefonen er låst

  // Kan lægges på hjemmeskærmen som en app. Virker kun fra en hjemmeside, ikke ved dobbeltklik på filen
  if (location.protocol.startsWith('http')) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.json'; document.head.append(l); }
}
