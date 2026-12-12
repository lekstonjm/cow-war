/*
 * COW WAR — la chorale du pré.
 * Tous les sons sont synthétisés (Web Audio) : pas de fichier à charger.
 */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};

  let ctx = null, master = null, noiseBuf = null;
  let enabled = true;
  let volume = 0.7;
  const lastPlay = {};

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  // Formants approximatifs (F1, F2) des voyelles d'une vache
  const VOWELS = {
    m: [250, 700], e: [420, 1600], eu: [400, 1100], u: [300, 800], o: [430, 850],
    ou: [320, 700], a: [700, 1200], i: [300, 2100], r: [350, 1000],
  };

  /**
   * Un meuglement générique.
   *  pitch  fréquence de base (Hz)
   *  dur    durée (s)
   *  shape  suite de voyelles parcourues ['m','eu','u']
   *  bend   facteur de hauteur à la fin (0.8 = descend)
   *  gain   volume
   *  at     délai avant de jouer (s)
   */
  function moo(opts) {
    const c = ensure(); if (!c || !enabled) return;
    const t0 = c.currentTime + (opts.at || 0.005);
    const dur = opts.dur || 0.5;
    const pitch = opts.pitch || 110;
    const bend = opts.bend != null ? opts.bend : 0.8;
    const shape = opts.shape || ['m', 'eu', 'u'];
    const g = opts.gain != null ? opts.gain : 0.35;

    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(pitch * 0.92, t0);
    osc.frequency.linearRampToValueAtTime(pitch * 1.05, t0 + dur * 0.25);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, pitch * bend), t0 + dur);
    // un peu de vibrato, une vache n'est pas une machine (quoique)
    const lfo = c.createOscillator(); lfo.frequency.value = 5 + Math.random() * 2;
    const lfoG = c.createGain(); lfoG.gain.value = pitch * 0.025;
    lfo.connect(lfoG); lfoG.connect(osc.frequency);

    // un second oscillateur légèrement désaccordé pour l'épaisseur
    const osc2 = c.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(pitch * 0.5 * 0.92, t0);
    osc2.frequency.exponentialRampToValueAtTime(Math.max(20, pitch * 0.5 * bend), t0 + dur);
    const o2g = c.createGain(); o2g.gain.value = 0.25;
    osc2.connect(o2g);

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(g, t0 + Math.min(0.08, dur * 0.2));
    env.gain.setValueAtTime(g, t0 + dur * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 6;
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 8;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1;
    const steps = shape.length;
    shape.forEach((v, i) => {
      const [a, b] = VOWELS[v] || VOWELS.eu;
      const t = t0 + (dur * i) / Math.max(1, steps - 1) * 0.9;
      if (i === 0) { f1.frequency.setValueAtTime(a, t); f2.frequency.setValueAtTime(b, t); }
      else { f1.frequency.linearRampToValueAtTime(a, t); f2.frequency.linearRampToValueAtTime(b, t); }
    });
    // le « M » : bouche fermée au début, puis elle s'ouvre
    lp.frequency.setValueAtTime(shape[0] === 'm' ? 300 : 2500, t0);
    lp.frequency.linearRampToValueAtTime(2800, t0 + Math.min(0.12, dur * 0.3));
    lp.frequency.linearRampToValueAtTime(900, t0 + dur);

    const mix = c.createGain(); mix.gain.value = 1;
    const g1 = c.createGain(); g1.gain.value = 1.4;
    const g2 = c.createGain(); g2.gain.value = 0.7;
    const dry = c.createGain(); dry.gain.value = 0.12;
    [osc, o2g].forEach(s => { s.connect(f1); s.connect(f2); s.connect(dry); });
    f1.connect(g1); f2.connect(g2);
    g1.connect(lp); g2.connect(lp); dry.connect(lp);
    lp.connect(env); env.connect(mix); mix.connect(opts.dest || master);

    [osc, osc2, lfo].forEach(o => { o.start(t0); o.stop(t0 + dur + 0.05); });
  }

  function noise(opts) {
    const c = ensure(); if (!c || !enabled) return;
    const t0 = c.currentTime + (opts.at || 0.005);
    const dur = opts.dur || 0.2;
    const src = c.createBufferSource(); src.buffer = noiseBuf;
    const f = c.createBiquadFilter(); f.type = opts.type || 'lowpass';
    f.frequency.setValueAtTime(opts.freq || 400, t0);
    if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + dur);
    f.Q.value = opts.q || 1;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(opts.gain || 0.3, t0 + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(env); env.connect(master);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.02);
  }

  function tone(opts) {
    const c = ensure(); if (!c || !enabled) return;
    const t0 = c.currentTime + (opts.at || 0.005);
    const dur = opts.dur || 0.15;
    const o = c.createOscillator(); o.type = opts.type || 'sine';
    o.frequency.setValueAtTime(opts.freq || 880, t0);
    if (opts.freqEnd) o.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + dur);
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(opts.gain || 0.2, t0 + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(env); env.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  // Une voix par joueur : hauteurs différentes
  const VOICES = [105, 138, 88, 165, 122, 76, 150, 96];

  /** Le son associé à une instruction exécutée. */
  function playOp(op, player, opts) {
    opts = opts || {};
    const base = VOICES[player % VOICES.length] * (opts.calf ? 1.7 : 1);
    const k = op;
    switch (k) {
      case 0: noise({ freq: 2500, type: 'bandpass', q: 3, dur: 0.06, gain: 0.05 }); break; // scrountch
      case 1: // Prout
        noise({ freq: 180, freqEnd: 70, type: 'lowpass', q: 8, dur: 0.35, gain: 0.5 });
        tone({ type: 'sawtooth', freq: 70, freqEnd: 45, dur: 0.3, gain: 0.12 });
        break;
      case 2: // Miam
        moo({ pitch: base * 1.3, dur: 0.22, shape: ['m', 'i', 'a', 'm'], bend: 1.1, gain: 0.3 });
        tone({ freq: 1320, dur: 0.12, gain: 0.12, at: 0.18 });
        tone({ freq: 1760, dur: 0.2, gain: 0.12, at: 0.27 });
        break;
      case 3: moo({ pitch: base, dur: 0.32, shape: ['m', 'eu', 'eu'], bend: 0.8 }); break; // m
      case 4: // M : copier
        moo({ pitch: base, dur: 0.22, shape: ['m', 'eu'], bend: 0.9 });
        moo({ pitch: base * 1.1, dur: 0.26, shape: ['m', 'eu'], bend: 0.8, at: 0.22 });
        break;
      case 5: case 6: case 7: case 8: case 9: // Mm, mm, Mmm… : grognement grave
        moo({ pitch: base * 0.55 * (1 + (k - 5) * 0.06), dur: 0.18 + (k - 5) * 0.03, shape: ['r', 'o', 'm'], bend: 0.85, gain: 0.4 });
        noise({ freq: 300, dur: 0.12, gain: 0.08 });
        break;
      case 10: // MM : on s'installe, petit meuglement satisfait
        moo({ pitch: base * 1.1, dur: 0.18, shape: ['m', 'm'], bend: 1.0, gain: 0.25 });
        moo({ pitch: base * 0.9, dur: 0.3, shape: ['m', 'eu', 'u'], bend: 0.85, gain: 0.3, at: 0.17 });
        break;
      case 11: case 12: case 13: case 14: // mmmm… : saut
        moo({ pitch: base * 0.9, dur: 0.4, shape: ['m', 'o', 'ou', 'u'], bend: 1.6, gain: 0.32 });
        tone({ type: 'triangle', freq: 300, freqEnd: 900, dur: 0.18, gain: 0.08, at: 0.1 });
        break;
      case 15: case 16: case 17: // mmmmm… : comparaison
        moo({ pitch: base * 0.7, dur: 0.16, shape: ['r', 'u', 'm'], bend: 0.9, gain: 0.3 });
        break;
      case 18: // mM : un veau !
        moo({ pitch: base * 2, dur: 0.45, shape: ['e', 'eu', 'u'], bend: 0.9, gain: 0.3 });
        break;
      // ---- le Meuh : des petits bruits de museau ----
      case 19: case 20: // m M : le museau flaire
        noise({ freq: k === 20 ? 1400 : 900, type: 'bandpass', q: 6, dur: 0.07, gain: 0.08 });
        break;
      case 21: case 22: // e E : moins / plus
        moo({ pitch: base * (k === 22 ? 1.25 : 0.8), dur: 0.12, shape: ['e'], bend: k === 22 ? 1.2 : 0.8, gain: 0.22 });
        break;
      case 23: case 24: // u U : la boucle
        moo({ pitch: base * (k === 23 ? 1 : 0.85), dur: 0.14, shape: ['u'], bend: 1, gain: 0.2 });
        break;
      case 25: // h : on avale (glup)
        tone({ type: 'sine', freq: 420, freqEnd: 160, dur: 0.12, gain: 0.18 });
        break;
      case 26: // H : on recrache (ptou)
        noise({ freq: 1800, freqEnd: 600, type: 'bandpass', q: 2, dur: 0.1, gain: 0.12 });
        break;
      default: break; // incompréhensible : la vache avance en silence
    }
  }

  /**
   * Joue le son d'un événement de la machine, en limitant la cadence
   * (à grande vitesse on ne meugle pas à chaque instruction).
   */
  function playEvent(ev, minGap) {
    if (!enabled || !ev) return;
    const now = performance.now();
    const key = ev.player;
    const important = ev.died || ev.ate || ev.spawned;
    if (!important && lastPlay[key] && now - lastPlay[key] < (minGap || 0)) return;
    lastPlay[key] = now;
    if (ev.died) { death(ev.player); return; }
    playOp(ev.op, ev.player, { calf: ev.calf });
  }

  function death(player) {
    const base = VOICES[player % VOICES.length];
    noise({ freq: 160, freqEnd: 60, q: 6, dur: 0.5, gain: 0.5 });
    moo({ pitch: base * 1.2, dur: 1.4, shape: ['m', 'eu', 'u', 'u'], bend: 0.45, gain: 0.4, at: 0.1 });
  }

  function victory() {
    [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, gain: 0.15, at: i * 0.14 }));
    moo({ pitch: 120, dur: 1.0, shape: ['m', 'eu', 'eu', 'u'], bend: 0.9, gain: 0.35, at: 0.6 });
    moo({ pitch: 160, dur: 0.9, shape: ['m', 'eu', 'u'], bend: 0.85, gain: 0.3, at: 0.75 });
  }

  /** Joue une suite d'opcodes (bouton « Écouter » de l'étable). */
  function sing(ops, player, interval) {
    interval = interval || 0.42;
    const c = ensure(); if (!c) return 0;
    ops.forEach((op, i) => setTimeout(() => playOp(op, player || 0), i * interval * 1000));
    return ops.length * interval;
  }

  CW.audio = {
    unlock: ensure,
    moo, playOp, playEvent, death, victory, sing,
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; if (v) ensure(); },
    setVolume(v) { volume = v; if (master) master.gain.value = v; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
