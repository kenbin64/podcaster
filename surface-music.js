// The surface instrument (Ken, 2026-11-19): the saddle z = x * y played as an instrument.
//
// A point (x, y) on the surface is a note:
//   pitch  = the height z. High on the surface is a high note, low is low, snapped to the scale.
//   timbre = where the point sits. Near the x axis the tone is round and soft (odd harmonics, like a flute or
//            a triangle wave); near the y axis it is bright and edgy (every harmonic, like a saw or a reed).
//            Distance from the centre opens the brightness.
//
// Each instrument walks its own path on the surface, so each has its own range and colour:
//   bass        the low valley, the diagonal x = -y (z = -x^2): always low, warm.
//   lead        a circle round the saddle, stepping by the golden angle. A circle over the saddle rises and
//               falls twice per lap, z = (r^2 / 2) sin 2theta, which gives each phrase its rise and fall.
//   high notes  the ridge, the diagonal x = y (z = x^2): always high; a bell made with a phi overtone ratio.
//   chords      a soft pad, its colour read from the surface at the chord's place.
//   percussion  a steady 4/4: kick, clap on 2 and 4, hats on the off-beats, accents from the Fibonacci word.
//
// Golden ratio: sections are Fibonacci lengths in bars (2, 8, 5, 8, 3, 8), the lead's rhythm is the Fibonacci
// word (about 0.618 of the eighth notes sound), and the bell's overtone sits at phi times its pitch.
// Coherence: always four beats to the bar; the lead's phrase repeats A A B A so it sticks (B starts a quarter
// turn round the circle, perpendicular to A, so it contrasts); strong beats land on chord tones.
// Custom: a seed text (a video's title) sets the key, tempo, progression and starting point on the surface.
//
//   const m = SurfaceMusic('TestThisPuppy');   m.bpm
//   m.beat(audioContext, outputNode, timeOfBeat, secondsPerBeat, barNumber, beatInBar)   (call once per beat)
(function () {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const GOLDEN_ANGLE = 2 * Math.PI * (1 - 1 / PHI);          // about 137.5 degrees
  const SECTIONS = [                                          // Fibonacci bar lengths, then it loops from 'A'
    { bars: 2, name: 'intro', drums: 1, bass: 0, lead: 0, high: 0 },
    { bars: 8, name: 'A', drums: 2, bass: 1, lead: 1, high: 0 },
    { bars: 5, name: 'B', drums: 2, bass: 1, lead: 2, high: 1 },
    { bars: 8, name: 'A', drums: 2, bass: 1, lead: 1, high: 1 },
    { bars: 3, name: 'break', drums: 0, bass: 1, lead: 2, high: 1 },
    { bars: 8, name: 'A', drums: 3, bass: 1, lead: 1, high: 1 },
  ];
  const LOOP_FROM = 1;
  const PROGRESSIONS = [[0, 4, 5, 3], [5, 3, 0, 4], [0, 5, 3, 4], [0, 3, 4, 4]];   // I-V-vi-IV and friends
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];

  function hashText(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // The Fibonacci word as a rhythm: step n sounds when floor((n+1)/phi) - floor(n/phi) is 1. About 0.618 of steps sound.
  function fibonacciRhythm(steps, shift) { const out = []; for (let n = 0; n < steps; n++) { const m = n + shift; out.push(Math.floor((m + 1) / PHI) - Math.floor(m / PHI)); } return out; }

  // Section and bar-within-section for a running bar count (intro once, then loop).
  function sectionAt(bar) {
    let b = bar;
    for (let i = 0; i < SECTIONS.length; i++) { if (b < SECTIONS[i].bars) return { s: SECTIONS[i], barIn: b }; b -= SECTIONS[i].bars; }
    const loopLen = SECTIONS.slice(LOOP_FROM).reduce((a, s) => a + s.bars, 0);
    b = b % loopLen;
    for (let i = LOOP_FROM; i < SECTIONS.length; i++) { if (b < SECTIONS[i].bars) return { s: SECTIONS[i], barIn: b }; b -= SECTIONS[i].bars; }
    return { s: SECTIONS[LOOP_FROM], barIn: 0 };
  }

  // style: '' (the default band) or '80s' (Ken, 2026-11-19, for TestThisPuppy: "a techy 80s sound"): driving octave
  // bass in eighths, a sixteenth-note arpeggio, a big roomy snare on 2 and 4, brighter synth colours. The notes and
  // colours still come from the surface; the style only changes how the instruments play them.
  window.SurfaceMusic = function (seedText, style) {
    const eighties = String(style || '').toLowerCase() === '80s';
    const rnd = random(hashText(String(seedText || 'surface')));
    const root = 55 + Math.floor(rnd() * 8);                  // key: G3 up to D4
    const bpm = eighties ? 108 + Math.floor(rnd() * 11) : 100 + Math.floor(rnd() * 24);   // 80s: 108 to 118
    const prog = PROGRESSIONS[Math.floor(rnd() * PROGRESSIONS.length)];
    const theta0 = rnd() * 2 * Math.PI;                       // where the lead starts on its circle
    const rhythmShift = 1 + Math.floor(rnd() * 5);            // which rotation of the Fibonacci word
    const waves = new Map();                                  // timbre cache: periodic waves by colour bin

    // ── The surface ───────────────────────────────────────────────────────────────────────────
    const surface = (x, y) => x * y;
    // Height to pitch: z in [-1, 1] across `octaves` of the scale above `base`.
    function pitchOf(z, base, octaves) {
      const span = MAJOR.length * octaves, i = Math.max(0, Math.min(span - 1, Math.round(((z + 1) / 2) * (span - 1))));
      return base + 12 * Math.floor(i / MAJOR.length) + MAJOR[i % MAJOR.length];
    }
    // Position to timbre: weight of round (x) vs bright (y) harmonics, and how open (radius).
    function timbreOf(x, y) { const ax = Math.abs(x), ay = Math.abs(y), sum = ax + ay || 1; return { round: ax / sum, bright: ay / sum, open: Math.min(1, Math.hypot(x, y)) }; }
    function waveFor(ac, tim) {
      const bin = Math.round(tim.bright * 8);
      if (waves.has(bin)) return waves.get(bin);
      const N = 16, re = new Float32Array(N + 1), im = new Float32Array(N + 1), b = bin / 8;
      for (let k = 1; k <= N; k++) { const roundPart = (k % 2 ? 1 / (k * k) : 0), brightPart = 1 / k; im[k] = (1 - b) * roundPart + b * brightPart; }
      const w = ac.createPeriodicWave(re, im); waves.set(bin, w); return w;
    }
    function chordOf(deg) { const out = []; for (const k of [0, 2, 4]) { const idx = deg + k; out.push(root + MAJOR[((idx % 7) + 7) % 7] + 12 * Math.floor(idx / 7)); } return out; }
    function nearestChordTone(m, chord) { let best = m, d = 99; for (const c of chord) for (let o = -24; o <= 36; o += 12) { const dd = Math.abs(c + o - m); if (dd < d) { d = dd; best = c + o; } } return best; }

    // ── Instruments ─────────────────────────────────────────────────────────────────────────────
    function tone(ac, out, freq, t, dur, gain, tim, attack) {
      const o = ac.createOscillator(); o.setPeriodicWave(waveFor(ac, tim)); o.frequency.value = freq;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, freq * (2 + 6 * tim.open)); lp.Q.value = 0.7;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + (attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
    function bell(ac, out, freq, t, dur, gain) {               // FM bell: a modulator at phi times the pitch
      const car = ac.createOscillator(), mod = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
      car.frequency.value = freq; mod.frequency.value = freq * PHI;
      mg.gain.setValueAtTime(freq * 1.4, t); mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(out);
      car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
    }
    function noise(ac, out, t, dur, gain, type, freq) {
      const n = ac.createBufferSource(), buf = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * dur)), ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = buf; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
      const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t + dur + 0.01);
    }
    function kick(ac, out, t, gain) {
      const o = ac.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
      const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.22);
    }

    // ── The lead's phrases: points on a circle round the saddle, golden-angle steps ───────────────
    // Phrase A starts at theta0; phrase B starts a quarter turn on (perpendicular). Each is 16 eighth notes (2 bars).
    function phrase(start) {
      const r = 0.92, notes = [];
      for (let k = 0; k < 16; k++) {
        const th = start + k * GOLDEN_ANGLE, x = r * Math.cos(th), y = r * Math.sin(th);
        notes.push({ z: surface(x, y) / (r * r / 2), tim: timbreOf(x, y) });   // normalised height, -1 to 1
      }
      return notes;
    }
    const PHRASE_A = phrase(theta0), PHRASE_B = phrase(theta0 + Math.PI / 2);
    const LEAD_RHYTHM = fibonacciRhythm(8, rhythmShift);     // per bar of eighth notes
    const HIGH_RHYTHM = fibonacciRhythm(16, rhythmShift + 3);

    function beat(ac, out, t, spb, bar, beatInBar) {
      const { s, barIn } = sectionAt(bar), s16 = spb / 4, chord = chordOf(prog[bar % prog.length]);

      // Percussion: always four beats to the bar.
      if (s.drums >= 1) { kick(ac, out, t, beatInBar % 2 === 0 ? 0.30 : (s.drums >= 3 ? 0.24 : 0)); }
      if (s.drums >= 2 && beatInBar % 2 === 1) {
        if (eighties) { noise(ac, out, t, 0.32, 0.16, 'bandpass', 1900); noise(ac, out, t, 0.09, 0.10, 'highpass', 3000); }   // big roomy snare
        else noise(ac, out, t, 0.14, 0.15, 'bandpass', 1600);                                            // clap on 2 and 4
      }
      if (s.drums >= 1) {
        noise(ac, out, t + s16 * 2, 0.04, 0.05, 'highpass', 7500);                                       // off-beat hat
        if (s.drums >= 2 && HIGH_RHYTHM[(beatInBar * 4 + 1) % 16]) noise(ac, out, t + s16, 0.025, 0.025, 'highpass', 9500);
        if (s.drums >= 2 && barIn % 4 === 3 && beatInBar === 3) noise(ac, out, t + s16 * 2, 0.22, 0.05, 'highpass', 6000);   // open hat into the next phrase
      }

      // Bass: the low valley x = -y. Root on the beat, a step from the valley on the off-beat.
      if (s.bass) {
        const v = Math.sin((bar * 4 + beatInBar) * GOLDEN_ANGLE), x = v, y = -v, z = surface(x, y);          // z = -v^2, 0 to -1
        const step = [0, 7, 12, 7][Math.min(3, Math.floor(-z * 4))];
        if (eighties) {                                                                                  // octave bass, eighth notes
          const tim = timbreOf(0.45, 1);
          tone(ac, out, hz(chord[0] - 24), t, s16 * 1.7, 0.13, tim, 0.004);
          tone(ac, out, hz(chord[0] - 12 + (beatInBar === 3 ? step % 12 : 0)), t + s16 * 2, s16 * 1.7, 0.11, tim, 0.004);
        } else {
          tone(ac, out, hz(chord[0] - 24), t, spb * 0.85, 0.16, timbreOf(1, 0.35), 0.006);
          if (beatInBar % 2 === 1) tone(ac, out, hz(chord[0] - 24 + step), t + s16 * 2, spb * 0.4, 0.11, timbreOf(1, 0.35), 0.006);
        }
      }

      // 80s arpeggio: sixteenth notes over the chord, two octaves; the order walks the ridge, colour from the surface.
      if (eighties && s.name !== 'intro') {
        const tones = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12];
        for (let q = 0; q < 4; q++) {
          const n = bar * 16 + beatInBar * 4 + q, v = Math.cos(n * GOLDEN_ANGLE), z = surface(v, v);           // 0 to 1
          tone(ac, out, hz(tones[Math.floor(z * 5.999)] + 12), t + q * s16, s16 * 0.8, s.drums === 0 ? 0.035 : 0.026, timbreOf(0.3, 1), 0.003);
        }
      }

      // Chords (treble pad): once a bar, coloured by the surface at (chord degree, bar in the section).
      if (beatInBar === 0 && s.name !== 'intro') {
        const x = Math.cos(prog[bar % prog.length]), y = Math.sin(barIn + 1), tim = timbreOf(x * 0.6, y * 0.4);
        chord.forEach((m) => tone(ac, out, hz(m), t, spb * 3.8, 0.035, tim, 0.25));
      } else if (beatInBar === 0) {
        chord.forEach((m) => tone(ac, out, hz(m), t, spb * 3.8, 0.03, timbreOf(1, 0.1), 0.4));
      }

      // Lead: A A B A, two bars per phrase; the Fibonacci-word rhythm; strong beats on chord tones.
      if (s.lead) {
        const which = s.lead === 2 ? PHRASE_B : (Math.floor(barIn / 2) % 4 === 2 ? PHRASE_B : PHRASE_A);
        for (let e = 0; e < 2; e++) {
          const step = beatInBar * 2 + e;
          if (!LEAD_RHYTHM[step]) continue;
          const note = which[(barIn % 2) * 8 + step];
          let m = pitchOf(note.z, root + 12, 2);
          if (e === 0 && beatInBar % 2 === 0) m = nearestChordTone(m, chord);          // beats 1 and 3: a chord tone
          let len = 1; while (step + len < 8 && !LEAD_RHYTHM[step + len]) len++;          // hold until the next note
          const tim = eighties ? { round: note.tim.round * 0.4, bright: 0.6 + note.tim.bright * 0.4, open: note.tim.open } : note.tim;   // 80s: brighter lead
          tone(ac, out, hz(m), t + e * s16 * 2, Math.min(spb * 1.6, len * s16 * 2 * 0.95), 0.07, tim, 0.012);
        }
      }

      // High notes: the ridge x = y, sparse golden-rhythm bells on chord tones two octaves up.
      if (s.high) {
        for (let q = 0; q < 4; q++) {
          const n = beatInBar * 4 + q;
          if (!HIGH_RHYTHM[n] || (n + bar) % 3) continue;
          const v = Math.cos((bar * 16 + n) * GOLDEN_ANGLE), z = surface(v, v);       // z = v^2, 0 to 1: always high
          const m = chord[Math.floor(z * 2.999)] + 24;
          bell(ac, out, hz(m), t + q * s16, spb * 1.2, 0.03);
        }
      }
    }

    return { bpm, root, prog, beat, sectionAt, style: eighties ? '80s' : '' };
  };
})();
