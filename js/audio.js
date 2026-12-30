// Musik (P-Runners Main Theme fra js/main-theme.js og Mission Theme fra js/theme.js) og lydeffekter: optagede skud og slag fra js/lyde.js, resten genereres live med Web Audio.
G.settings = { music: 5, sfx: 6, rumble: 7, knapper: 0, grad: 1 }; // 0-10. grad: sværhedsgraden, se js/grader.js. knapper: 0 = find selv ud af det, 1 = PlayStation, 2 = Xbox
try {
  const s = JSON.parse(localStorage.getItem('prunners-lyd') || '{}');
  if (s.level !== 2) delete s.music; // musikken er skruet kraftigt ned, så gamle indstillinger passer ikke
  delete s.theme;
  Object.assign(G.settings, s, { level: 2 });
} catch { /* privat vindue */ }

const MUSIC_MAX = 0.13; // musikkens højeste lydstyrke (0-1)
G.audio = (() => {
  let ac, musicBus, sfxBus, noise, track = null, want = null, playing = null;
  const data = {}, tunes = {}, fetched = new Set(); // main og mission

  // Hvor i nummeret hver del af spillet starter, og hvilket stykke der kører i ring (sekunder). Uden tune: Mission Theme
  const SNEAK = { at: 8, loop: [16, 48.4] }, ACTION = [128, 148.102], MAIN = [65.3, 106.151];
  const PARTS = {
    title: { tune: 'main', at: 10, loop: MAIN }, aabning: { tune: 'main', at: 0, loop: MAIN }, slut: { tune: 'main', at: 0, loop: MAIN },
    lawn: SNEAK, base: SNEAK, story: { at: 160, loop: [164, 182.37] },
    hoej: { at: 128, loop: ACTION }, pablo: { at: 76, loop: ACTION }, direktor: { at: 99.5, loop: ACTION },
  };
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  function tone(type, f0, f1, t, dur, vol, bus = sfxBus, attack = 0.002, cut = 0) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    if (cut) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cut;
      o.connect(f).connect(g);
    } else o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function hiss(t, dur, vol, freq, type = 'highpass', bus = sfxBus) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 0.5, dur);
  }

  // Main Theme går fra meget stille til meget kraftigt. Her løftes det stille, og det kraftige dæmpes
  const LEVEL = 10 ** (-23 / 20), EVEN = 0.65; // lydstyrken, der trækkes mod, og hvor meget (0-1)
  function level(b) {
    const chs = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), n = b.sampleRate >> 1, pow = [];
    for (let i = 0; i < b.length; i += n) { let e = 0, m = 0; for (let j = i; j < Math.min(b.length, i + n); j += 4) for (const d of chs) { e += d[j] * d[j]; m++; } pow.push(e / m); }
    const gain = pow.map((_, i) => { const near = pow.slice(Math.max(0, i - 3), i + 4); return Math.min(4, (LEVEL / Math.sqrt(near.reduce((a, x) => a + x) / near.length + 1e-9)) ** EVEN); });
    for (const d of chs) for (let i = 0; i < d.length; i++) { const x = Math.max(0, i / n - 0.5), k = x | 0; d[i] *= lerp(gain[k], gain[Math.min(gain.length - 1, k + 1)], x - k); }
  }
  const busy = new Set(), small = matchMedia('(pointer: coarse)').matches; // telefoner har kun det nummer pakket ud, der spiller
  const decode = () => { if (!small) for (const name of Object.keys(data)) unpack(name); };
  const unpack = name => {
    if (!ac || !data[name] || busy.has(name)) return;
    busy.add(name);
    const raw = atob(data[name]), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    if (!small) delete data[name];
    ac.decodeAudioData(bytes.buffer, b => {
      if (name === 'main') level(b);
      // Slutningen af hvert loop glider over i begyndelsen, så skiftet ikke høres
      for (const [from, to] of new Set(Object.values(PARTS).filter(q => (q.tune || 'mission') === name).map(q => q.loop))) {
        const n = Math.round(b.sampleRate * (from === 164 ? 1.5 : name === 'main' ? 0.25 : 0.06)), s = Math.round(from * b.sampleRate) - n, e = Math.round(to * b.sampleRate) - n;
        for (let ch = 0; ch < b.numberOfChannels; ch++) {
          const d = b.getChannelData(ch);
          for (let i = 0; i < n; i++) d[e + i] = d[e + i] * Math.cos(i / n * Math.PI / 2) + d[s + i] * Math.sin(i / n * Math.PI / 2);
        }
      }
      if (small) for (const k of Object.keys(tunes)) delete tunes[k];
      tunes[name] = b; busy.delete(name);
    }, () => {});
  };

  setInterval(() => {
    if (!ac || ac.state !== 'running' || want === track) return;
    const t = ac.currentTime, part = PARTS[want], tune = part && tunes[part.tune || 'mission'], same = part && PARTS[track] === part;
    if (part && !tune) return unpack(part.tune || 'mission'); // nummeret er ikke hentet eller pakket ud endnu
    track = want;
    if (same) return;
    if (playing) { playing.g.gain.setTargetAtTime(0, t, 0.25); playing.s.stop(t + 1.5); playing = null; }
    if (!part) return;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = tune; s.loop = true;
    [s.loopStart, s.loopEnd] = part.loop;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.25);
    s.connect(g).connect(musicBus);
    s.start(t, part.at);
    playing = { s, g };
  }, 50);

  const SFX = {
    jump: t => hiss(t, 0.1, 0.12, 900, 'bandpass'),
    flip: t => hiss(t, 0.18, 0.14, 1500, 'bandpass'),
    vault: t => { hiss(t, 0.09, 0.16, 700, 'bandpass'); tone('sine', 120, 70, t, 0.08, 0.2); },
    roll: t => { hiss(t, 0.28, 0.14, 500, 'lowpass'); tone('sine', 90, 55, t + 0.05, 0.16, 0.2); },
    swing: t => hiss(t, 0.1, 0.16, 1700, 'bandpass'),
    hit: t => { hiss(t, 0.08, 0.35, 900, 'lowpass'); tone('sine', 170, 60, t, 0.1, 0.35); },
    heavy: t => { hiss(t, 0.2, 0.45, 600, 'lowpass'); tone('sine', 140, 35, t, 0.22, 0.5); },
    pistol: t => { hiss(t, 0.16, 0.45, 700, 'lowpass'); hiss(t, 0.05, 0.25, 2500); tone('sine', 190, 45, t, 0.1, 0.35); },
    vagtskud: t => { hiss(t, 0.13, 0.24, 600, 'lowpass'); hiss(t, 0.04, 0.1, 2500); },
    ric: t => { const f = 2600 + Math.random() * 1800, d = 0.22 + Math.random() * 0.2; tone('sine', f, f * 0.42, t, d, 0.075, sfxBus, 0.004); tone('triangle', f * 1.51, f * 0.6, t, d * 0.7, 0.025, sfxBus, 0.004); hiss(t, 0.035, 0.3, 3200); }, // kuglen hyler videre
    metal: t => { for (const [f, v, d] of [[1870, 0.07, 0.16], [2960, 0.06, 0.22], [4430, 0.05, 0.3], [6210, 0.03, 0.2]]) { const q = f * (0.94 + Math.random() * 0.12); tone('sine', q, q * 0.995, t, d, v, sfxBus, 0.001); } hiss(t, 0.03, 0.35, 2400); }, // plade eller stål
    wood: t => { hiss(t, 0.05, 0.4, 1100, 'bandpass'); tone('sine', 260, 120, t, 0.06, 0.25); },
    dirt: t => hiss(t, 0.09, 0.28, 600, 'lowpass'),
    shell: t => { for (const q of [0.28, 0.4]) { const f = 5200 + Math.random() * 1500; tone('sine', f, f, t + q, 0.05, 0.018); } }, // patronhylsteret rammer jorden
    block: t => { hiss(t, 0.07, 0.3, 1400, 'bandpass'); tone('sine', 230, 110, t, 0.08, 0.25); },
    parry: t => { tone('triangle', 1250, 1250, t, 0.25, 0.14); tone('triangle', 1870, 1870, t, 0.18, 0.08); hiss(t, 0.1, 0.3, 2600, 'bandpass'); },
    empty: t => hiss(t, 0.02, 0.15, 3000, 'bandpass'),
    reload: t => { hiss(t, 0.03, 0.2, 2200, 'bandpass'); hiss(t + 0.12, 0.04, 0.25, 1500, 'bandpass'); },
    boom: t => { hiss(t, 0.5, 0.6, 500, 'lowpass'); tone('sine', 110, 28, t, 0.45, 0.55); },
    hurt: t => { hiss(t, 0.1, 0.25, 500, 'lowpass'); tone('triangle', 200, 90, t, 0.18, 0.25); },
    alert: t => { tone('triangle', 620, 620, t, 0.07, 0.14); tone('triangle', 830, 830, t + 0.08, 0.12, 0.14); },
    zap: t => { tone('sawtooth', 1200, 90, t, 0.2, 0.06, sfxBus, 0.002, 1800); hiss(t, 0.15, 0.1, 3500); },
    pickup: t => { tone('sine', 660, 660, t, 0.1, 0.16); tone('sine', 990, 990, t + 0.08, 0.18, 0.14); },
    radio: t => { hiss(t, 0.07, 0.08, 2600, 'bandpass'); tone('sine', 740, 740, t + 0.06, 0.06, 0.06); },
    select: t => tone('sine', 520, 560, t, 0.06, 0.12),
    start: t => [57, 64, 69].forEach((m, i) => tone('triangle', hz(m), hz(m), t + i * 0.08, 0.3, 0.14)),
    super: t => { tone('sawtooth', 80, 700, t, 0.5, 0.08, sfxBus, 0.02, 1500); hiss(t + 0.35, 0.5, 0.2, 900, 'lowpass'); },
    win: t => [57, 61, 64, 69].forEach((m, i) => tone('triangle', hz(m), hz(m), t + i * 0.13, 0.6, 0.14)),
  };

  // Optagede klip fra js/lyde.js. Flere klip med samme navn skifter, så det samme slag aldrig lyder ens to gange i træk
  let clips = null, clipB64 = null, clipBuf = null; const lastClip = {};
  // navn: [klip, styrke, tempo]. Alt, der ikke står her, laves af SFX ovenfor
  const REC = {
    pistol: ['pistol', 0.5, 1], g36: ['g36', 0.42, 1], vagtskud: ['vagtskud', 0.42, 1], hagl: ['hagl', 0.55, 1], hit: ['hit', 0.62, 1], kick: ['kick', 0.66, 0.95], heavy: ['heavy', 0.8, 1], fald: ['fald', 0.7, 1],
    swing: ['swing', 0.3, 1], block: ['block', 0.4, 0.82], greb: ['greb', 0.55, 1], reload: ['reload', 0.42, 1], reload2: ['reload2', 0.42, 1], empty: ['empty', 0.3, 1.1], hurt: ['kick', 0.62, 0.85],
  };
  const unpackClips = () => {
    if (!ac || !clipB64) return;
    const raw = atob(clipB64), u = new Uint8Array(raw.length); clipB64 = null;
    for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
    ac.decodeAudioData(u.buffer, b => { clipBuf = b; }, () => {});
  };
  function clip([k, vol, rate], t, pan) {
    const list = clips[k]; let i = Math.random() * list.length | 0; if (i === lastClip[k] && list.length > 1) i = (i + 1) % list.length; lastClip[k] = i;
    const s = ac.createBufferSource(), g = ac.createGain(), P = pan && ac.createStereoPanner ? ac.createStereoPanner() : null;
    s.buffer = clipBuf; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = vol * (0.88 + Math.random() * 0.12) * (1 - Math.abs(pan) * 0.35);
    if (P) { P.pan.value = pan * 0.75; s.connect(g).connect(P).connect(sfxBus); } else s.connect(g).connect(sfxBus);
    s.start(t, list[i][0], list[i][1]);
  }

  const SPARE_SFX = { g36: 'vagtskud', hagl: 'pistol', kick: 'hit', fald: 'heavy', greb: 'vault', reload2: 'reload' }; // hvis klippene ikke er hentet endnu
  const apply = () => {
    if (!ac) return;
    musicBus.gain.value = (G.settings.music / 10) ** 1.4 * MUSIC_MAX;
    sfxBus.gain.value = (G.settings.sfx / 10) ** 1.5 * 0.9;
  };
  return {
    unlock() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        [musicBus, sfxBus] = [0, 0].map(() => { const g = ac.createGain(); g.connect(ac.destination); return g; });
        apply();
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') ac.resume();
      decode(); unpackClips();
    },
    sounds(map, b64) { clips = map; clipB64 = b64; unpackClips(); },
    sleep(v) { if (ac) v ? ac.suspend() : ac.resume(); },
    fetched: name => fetched.has(name),
    theme(b64, name) { fetched.add(name); data[name] = b64; decode(); },
    get state() { return { ready: Object.keys(tunes), track }; },
    get running() { return !!ac && ac.state === 'running'; },
    music(name) { want = name; },
    // x: hvor i banen lyden kommer fra. Uden x lyder den lige meget i begge sider
    play(name, x) {
      if (!ac || ac.state !== 'running' || !G.settings.sfx) return;
      const pan = x === undefined ? 0 : clamp((x - (G.bout ? G.bout.cam.x + FVW / 2 : G.cam.x + G.VW / 2)) / (G.bout ? FVW : G.VW), -1, 1);
      if (clipBuf && REC[name]) clip(REC[name], ac.currentTime, pan); else (SFX[name] || SFX[SPARE_SFX[name]] || SFX.hit)(ac.currentTime);
    },
    set(key, v) {
      G.settings[key] = clamp(Math.round(v), 0, 10);
      apply();
      try { localStorage.setItem('prunners-lyd', JSON.stringify(G.settings)); } catch { /* ignoreres */ }
    },
  };
})();
