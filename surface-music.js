// The surface instrument (Ken, 2026-11-19): the saddle z = x * y played as an instrument.
//
// A point (x, y) on the surface is a note:
//   pitch  = the height z. High on the surface is a high note, low is low, snapped to the scale.
//   timbre = where the point sits, in two ways.
//            Colour: near the x axis the tone is round and soft (odd harmonics, like a flute); near the y axis it is
//            bright and edgy (every harmonic, like a saw or a reed). Distance from the centre opens the brightness.
//            Family (Ken, 2026-11-21, "tones and timbres based on position on the shape"): the surface has four
//            quadrants, two ridges and two valleys, and each quadrant is a different instrument family:
//              x > 0, y > 0  the rising ridge      bell   (FM, overtone at phi)
//              x < 0, y > 0  the falling valley    brass  (two detuned bright oscillators, slow attack, filter sweep up)
//              x < 0, y < 0  the far ridge         pluck  (fast attack, filter closing as it decays)
//              x > 0, y < 0  the near valley       flute  (round, breathy attack)
//            So the same melody changes instrument as its path crosses an axis, and harmonies played from the
//            perpendicular point always come from a different family than the note they harmonise.
//
// Each instrument walks its own path on the surface, so each has its own range and colour:
//   bass        the low valley, the diagonal x = -y (z = -x^2): always low, warm.
//   lead        a circle round the saddle, stepping by the golden angle. A circle over the saddle rises and
//               falls twice per lap, z = (r^2 / 2) sin 2theta, which gives each phrase its rise and fall.
//   harmony     the lead's perpendicular point (-y, x), a diatonic third or sixth below, on the strong beats.
//   counter     in the B section, the A phrase an octave down on a rotated rhythm, so the two lines answer each other.
//   high notes  the ridge, the diagonal x = y (z = x^2): always high; a bell made with a phi overtone ratio.
//   chords      a soft pad (the treble bed), its colour read from the surface at the chord's place.
//   percussion  a steady 4/4: kick, clap on 2 and 4, hats on the off-beats, accents from the Fibonacci word,
//               and a fill into every fourth bar.
//
// Four counts that resolve (Ken, 2026-11-21): every phrase is four bars. Bar 4 of a phrase is always the V chord and
// the lead's last note is a V-chord tone; bar 1 of the next phrase is always I and the lead's first note is the root.
// So every phrase closes V to I with the melody landing on the tonic, whatever the seed.
//
// Variety (Ken, 2026-11-21, "mix it up, don't just repeat"): each pass through the song's loop rotates the lead's
// starting point by the golden angle (a related but new phrase), moves to the next chord progression, rotates the
// rhythm, swaps the harmony interval between a third and a sixth, and reverses the 80s arpeggio. A A B A still holds
// inside a pass, so each pass is coherent and no two passes are the same.
//
// Golden ratio: sections are Fibonacci lengths in bars (2, 8, 5, 8, 3, 8), the lead's rhythm is the Fibonacci
// word (about 0.618 of the eighth notes sound), and the bell's overtone sits at phi times its pitch.
// Custom: a seed text (a video's title) sets the key, tempo, progression and starting point on the surface.
//
//   const m = SurfaceMusic('TestThisPuppy', '80s');   m.bpm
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
  const INTRO_BARS = SECTIONS.slice(0, LOOP_FROM).reduce((a, s) => a + s.bars, 0);
  const LOOP_BARS = SECTIONS.slice(LOOP_FROM).reduce((a, s) => a + s.bars, 0);
  // Middle bars of each four-bar phrase come from these; bar 1 is always I and bar 4 always V (see "resolve").
  const PROGRESSIONS = [[0, 4, 5, 4], [0, 5, 3, 4], [0, 3, 5, 4], [0, 1, 3, 4], [0, 5, 1, 4]];
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];

  function hashText(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // The Fibonacci word as a rhythm: step n sounds when floor((n+1)/phi) - floor(n/phi) is 1. About 0.618 of steps sound.
  function fibonacciRhythm(steps, shift) { const out = []; for (let n = 0; n < steps; n++) { const m = n + shift; out.push(Math.floor((m + 1) / PHI) - Math.floor(m / PHI)); } return out; }

  // Section, bar-within-section and pass (how many times the loop has gone round) for a running bar count.
  function sectionAt(bar) {
    let b = bar;
    for (let i = 0; i < SECTIONS.length; i++) { if (b < SECTIONS[i].bars) return { s: SECTIONS[i], barIn: b, pass: 0 }; b -= SECTIONS[i].bars; }
    const pass = 1 + Math.floor((bar - INTRO_BARS) / LOOP_BARS);
    b = (bar - INTRO_BARS) % LOOP_BARS;
    for (let i = LOOP_FROM; i < SECTIONS.length; i++) { if (b < SECTIONS[i].bars) return { s: SECTIONS[i], barIn: b, pass }; b -= SECTIONS[i].bars; }
    return { s: SECTIONS[LOOP_FROM], barIn: 0, pass };
  }

  // style: '' (the default band) or '80s' (Ken, 2026-11-19, for TestThisPuppy: "a techy 80s sound"): driving octave
  // bass in eighths, a sixteenth-note arpeggio, a big roomy snare on 2 and 4, brighter synth colours. The notes and
  // colours still come from the surface; the style only changes how the instruments play them.
  window.SurfaceMusic = function (seedText, style) {
    const eighties = String(style || '').toLowerCase() === '80s';
    const rnd = random(hashText(String(seedText || 'surface')));
    const root = 55 + Math.floor(rnd() * 8);                  // key: G3 up to D4
    const bpm = eighties ? 108 + Math.floor(rnd() * 11) : 100 + Math.floor(rnd() * 24);   // 80s: 108 to 118
    const progStart = Math.floor(rnd() * PROGRESSIONS.length);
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
    // Position to instrument family: one per quadrant of the surface.
    function familyOf(x, y) { return x >= 0 ? (y >= 0 ? 'bell' : 'flute') : (y >= 0 ? 'brass' : 'pluck'); }
    // Position to timbre: weight of round (x) vs bright (y) harmonics, how open (radius), and the family.
    function timbreOf(x, y) { const ax = Math.abs(x), ay = Math.abs(y), sum = ax + ay || 1; return { round: ax / sum, bright: ay / sum, open: Math.min(1, Math.hypot(x, y)), family: familyOf(x, y) }; }
    function waveFor(ac, tim) {
      const bin = Math.round(tim.bright * 8);
      if (waves.has(bin)) return waves.get(bin);
      const N = 16, re = new Float32Array(N + 1), im = new Float32Array(N + 1), b = bin / 8;
      for (let k = 1; k <= N; k++) { const roundPart = (k % 2 ? 1 / (k * k) : 0), brightPart = 1 / k; im[k] = (1 - b) * roundPart + b * brightPart; }
      const w = ac.createPeriodicWave(re, im); waves.set(bin, w); return w;
    }
    // Scale helpers: a midi note's index in the major scale over `root`, and back. Used for diatonic harmony.
    function scaleIndex(m) { const rel = m - root, oct = Math.floor(rel / 12), pc = ((rel % 12) + 12) % 12; let best = 0, d = 99; MAJOR.forEach((s, i) => { const dd = Math.abs(s - pc); if (dd < d) { d = dd; best = i; } }); return oct * 7 + best; }
    function scaleNote(i) { return root + 12 * Math.floor(i / 7) + MAJOR[((i % 7) + 7) % 7]; }
    function chordOf(deg) { const out = []; for (const k of [0, 2, 4]) out.push(scaleNote(deg + k)); return out; }
    function nearestChordTone(m, chord) { let best = m, d = 99; for (const c of chord) for (let o = -24; o <= 36; o += 12) { const dd = Math.abs(c + o - m); if (dd < d) { d = dd; best = c + o; } } return best; }
    function nearestOctaveOf(m, pitch) { let best = pitch, d = 99; for (let o = -24; o <= 36; o += 12) { const dd = Math.abs(pitch + o - m); if (dd < d) { d = dd; best = pitch + o; } } return best; }

    // ── Instruments ─────────────────────────────────────────────────────────────────────────────
    let role = '';                                            // which line is playing: lead, harmony, counter, high; for tests
    function tagged(ac, node, family) { node._family = family; node._role = role; return node; }
    function tone(ac, out, freq, t, dur, gain, tim, attack, family) {
      const o = tagged(ac, ac.createOscillator(), family || 'tone'); o.setPeriodicWave(waveFor(ac, tim)); o.frequency.value = freq;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, freq * (2 + 6 * tim.open)); lp.Q.value = 0.7;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + (attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
      return lp;
    }
    function bell(ac, out, freq, t, dur, gain) {               // FM bell: a modulator at phi times the pitch
      const car = tagged(ac, ac.createOscillator(), 'bell'), mod = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
      car.frequency.value = freq; mod.frequency.value = freq * PHI;
      mg.gain.setValueAtTime(freq * 1.4, t); mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(out);
      car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
    }
    function brass(ac, out, freq, t, dur, gain, tim) {         // two detuned bright oscillators, slow attack, filter opening
      const bright = { round: 0.1, bright: 0.9, open: tim.open, family: 'brass' };
      [-6, 6].forEach((cents) => {
        const lp = tone(ac, out, freq * Math.pow(2, cents / 1200), t, dur, gain * 0.55, bright, 0.06, 'brass');
        lp.frequency.setValueAtTime(Math.min(9000, freq * 2), t); lp.frequency.linearRampToValueAtTime(Math.min(9000, freq * 7), t + Math.min(0.18, dur * 0.5));
      });
    }
    function pluck(ac, out, freq, t, dur, gain, tim) {         // fast attack, the filter closes as it decays
      const lp = tone(ac, out, freq, t, dur * 0.7, gain, { round: tim.round, bright: Math.max(0.5, tim.bright), open: 1, family: 'pluck' }, 0.002, 'pluck');
      lp.frequency.setValueAtTime(Math.min(9000, freq * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 1.5), t + dur * 0.6);
    }
    function flute(ac, out, freq, t, dur, gain, tim) {         // round, with a breath of noise at the start
      tone(ac, out, freq, t, dur, gain, { round: 0.9, bright: 0.1, open: tim.open, family: 'flute' }, 0.03, 'flute');
      noise(ac, out, t, 0.05, gain * 0.25, 'bandpass', freq * 2);
    }
    // One entry point: the family is read from the timbre, which is read from the surface.
    function play(ac, out, tim, freq, t, dur, gain, line) {
      role = line || '';
      if (tim.family === 'bell') bell(ac, out, freq, t, dur, gain);
      else if (tim.family === 'brass') brass(ac, out, freq, t, dur, gain, tim);
      else if (tim.family === 'pluck') pluck(ac, out, freq, t, dur, gain, tim);
      else flute(ac, out, freq, t, dur, gain, tim);
      role = '';
    }
    function noise(ac, out, t, dur, gain, type, freq) {
      const n = ac.createBufferSource(), buf = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * dur)), ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = buf; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
      const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t + dur + 0.01);
    }
    function kick(ac, out, t, gain) {
      const o = tagged(ac, ac.createOscillator(), 'kick'); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
      const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.22);
    }
    function snare(ac, out, t, gain) {
      if (eighties) { noise(ac, out, t, 0.32, gain, 'bandpass', 1900); noise(ac, out, t, 0.09, gain * 0.6, 'highpass', 3000); }   // big roomy snare
      else noise(ac, out, t, 0.14, gain, 'bandpass', 1600);                                                                  // clap
    }

    // ── The lead's phrases: points on a circle round the saddle, golden-angle steps ───────────────
    // Phrase A starts at the pass's angle; phrase B starts a quarter turn on (perpendicular). Each is 16 eighth notes.
    function phrase(start) {
      const r = 0.92, notes = [];
      for (let k = 0; k < 16; k++) {
        const th = start + k * GOLDEN_ANGLE, x = r * Math.cos(th), y = r * Math.sin(th);
        notes.push({ x, y, z: surface(x, y) / (r * r / 2), tim: timbreOf(x, y), perp: timbreOf(-y, x) });   // normalised height, -1 to 1
      }
      return notes;
    }
    // Per pass: a rotated starting point, the next progression, a rotated rhythm, the other harmony interval.
    const passes = new Map();
    function passSetup(pass) {
      if (passes.has(pass)) return passes.get(pass);
      const start = theta0 + pass * GOLDEN_ANGLE;
      const p = {
        A: phrase(start), B: phrase(start + Math.PI / 2),
        prog: PROGRESSIONS[(progStart + pass) % PROGRESSIONS.length],
        lead: fibonacciRhythm(8, rhythmShift + pass),
        counter: fibonacciRhythm(8, rhythmShift + pass + 2),
        high: fibonacciRhythm(16, rhythmShift + 3 + pass),
        harmony: pass % 2 ? -5 : -2,                           // a sixth below or a third below, in the scale
        arpDir: pass % 2 ? -1 : 1,
      };
      passes.set(pass, p); return p;
    }
    // The chord for a bar: I on bar 1 of every four-bar phrase, V on bar 4, the progression's middle in between.
    function chordDegree(p, s, barIn) {
      if (s.name === 'intro') return 0;
      const i = barIn % 4;
      return i === 0 ? 0 : i === 3 ? 4 : p.prog[i];
    }

    function beat(ac, out, t, spb, bar, beatInBar) {
      const { s, barIn, pass } = sectionAt(bar), p = passSetup(pass), s16 = spb / 4;
      const deg = chordDegree(p, s, barIn), chord = chordOf(deg);
      const phraseEnd = barIn % 4 === 3, phraseStart = barIn % 4 === 0;

      // Percussion: always four beats to the bar.
      if (s.drums >= 1) { kick(ac, out, t, beatInBar % 2 === 0 ? 0.30 : (s.drums >= 3 ? 0.24 : 0)); }
      if (s.drums >= 2 && beatInBar % 2 === 1) snare(ac, out, t, 0.16);
      if (s.drums >= 1) {
        noise(ac, out, t + s16 * 2, 0.04, 0.05, 'highpass', 7500);                                       // off-beat hat
        if (s.drums >= 2 && p.high[(beatInBar * 4 + 1) % 16]) noise(ac, out, t + s16, 0.025, 0.025, 'highpass', 9500);
        if (s.drums >= 2 && phraseEnd && beatInBar === 3) {                                                // fill into the next phrase
          [1, 2, 3].forEach((q) => snare(ac, out, t + s16 * q, 0.05 + 0.03 * q));
          noise(ac, out, t + s16 * 2, 0.22, 0.05, 'highpass', 6000);                                       // open hat
        }
      }

      // Bass: the low valley x = -y. Root on the beat, a step from the valley on the off-beat.
      if (s.bass) {
        const v = Math.sin((bar * 4 + beatInBar) * GOLDEN_ANGLE), z = surface(v, -v);                      // z = -v^2, 0 to -1
        const step = [0, 7, 12, 7][Math.min(3, Math.floor(-z * 4))];
        if (eighties) {                                                                                  // octave bass, eighth notes
          const tim = timbreOf(0.45, 1);
          tone(ac, out, hz(chord[0] - 24), t, s16 * 1.7, 0.13, tim, 0.004, 'bass');
          tone(ac, out, hz(chord[0] - 12 + (beatInBar === 3 ? step % 12 : 0)), t + s16 * 2, s16 * 1.7, 0.11, tim, 0.004, 'bass');
        } else {
          tone(ac, out, hz(chord[0] - 24), t, spb * 0.85, 0.16, timbreOf(1, 0.35), 0.006, 'bass');
          if (beatInBar % 2 === 1) tone(ac, out, hz(chord[0] - 24 + step), t + s16 * 2, spb * 0.4, 0.11, timbreOf(1, 0.35), 0.006, 'bass');
        }
      }

      // 80s arpeggio: sixteenth notes over the chord, two octaves; the order walks the ridge, forward or back by pass.
      if (eighties && s.name !== 'intro') {
        const tones = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12];
        for (let q = 0; q < 4; q++) {
          const n = (bar * 16 + beatInBar * 4 + q) * p.arpDir, v = Math.cos(n * GOLDEN_ANGLE), z = surface(v, v);   // 0 to 1
          tone(ac, out, hz(tones[Math.floor(z * 5.999)] + 12), t + q * s16, s16 * 0.8, s.drums === 0 ? 0.035 : 0.026, timbreOf(0.3, 1), 0.003, 'arp');
        }
      }

      // Chords (the treble bed): once a bar, coloured by the surface at (chord degree, bar in the section).
      if (beatInBar === 0 && s.name !== 'intro') {
        const x = Math.cos(deg), y = Math.sin(barIn + 1), tim = timbreOf(x * 0.6, y * 0.4);
        chord.forEach((m) => tone(ac, out, hz(m), t, spb * 3.8, 0.035, tim, 0.25, 'pad'));
      } else if (beatInBar === 0) {
        chord.forEach((m) => tone(ac, out, hz(m), t, spb * 3.8, 0.03, timbreOf(1, 0.1), 0.4, 'pad'));
      }

      // Lead: A A B A, two bars per phrase; the Fibonacci-word rhythm; strong beats on chord tones; phrases resolve.
      if (s.lead) {
        const which = s.lead === 2 ? p.B : (Math.floor(barIn / 2) % 4 === 2 ? p.B : p.A);
        const firstStep = p.lead.indexOf(1), lastStep = p.lead.lastIndexOf(1);
        for (let e = 0; e < 2; e++) {
          const step = beatInBar * 2 + e;
          if (!p.lead[step]) continue;
          const note = which[(barIn % 2) * 8 + step];
          let m = pitchOf(note.z, root + 12, 2);
          if (e === 0 && beatInBar % 2 === 0) m = nearestChordTone(m, chord);          // beats 1 and 3: a chord tone
          if (phraseStart && step === firstStep) m = nearestOctaveOf(m, root);         // a phrase opens on the tonic
          if (phraseEnd && step === lastStep) m = nearestChordTone(m, chord);          // and closes on the V chord
          let len = 1; while (step + len < 8 && !p.lead[step + len]) len++;             // hold until the next note
          const dur = Math.min(spb * 1.6, len * s16 * 2 * 0.95), at = t + e * s16 * 2;
          const tim = eighties ? { round: note.tim.round * 0.4, bright: 0.6 + note.tim.bright * 0.4, open: note.tim.open, family: note.tim.family } : note.tim;
          play(ac, out, tim, hz(m), at, dur, 0.07, 'lead');
          // Harmony from the perpendicular point, a third or sixth below, on the strong beats, once the song is under way.
          const harmonyOn = s.lead === 1 && (pass >= 1 || s.drums === 3);
          if (harmonyOn && e === 0 && beatInBar % 2 === 0) play(ac, out, note.perp, hz(scaleNote(scaleIndex(m) + p.harmony)), at, dur, 0.045, 'harmony');
        }
        // Counter line in B: the A phrase an octave down on the rotated rhythm, answering the lead.
        if (s.lead === 2) {
          for (let e = 0; e < 2; e++) {
            const step = beatInBar * 2 + e;
            if (!p.counter[step] || p.lead[step]) continue;                              // only where the lead is silent
            const note = p.A[(barIn % 2) * 8 + step];
            const m = nearestChordTone(pitchOf(note.z, root, 2), chord);
            play(ac, out, note.perp, hz(m), t + e * s16 * 2, s16 * 1.8, 0.04, 'counter');
          }
        }
      }

      // High notes: the ridge x = y, sparse golden-rhythm bells on chord tones two octaves up.
      if (s.high) {
        for (let q = 0; q < 4; q++) {
          const n = beatInBar * 4 + q;
          if (!p.high[n] || (n + bar) % 3) continue;
          const v = Math.cos((bar * 16 + n) * GOLDEN_ANGLE), z = surface(v, v);       // z = v^2, 0 to 1: always high
          const m = chord[Math.floor(z * 2.999)] + 24;
          role = 'high'; bell(ac, out, hz(m), t + q * s16, spb * 1.2, 0.03); role = '';
        }
      }
    }

    // The ending (Ken, 2026-11-21: "the music should come to some conclusion at the end, with the credits"): one bar
    // of V that slows down, with the lead walking down the ridge to the tonic, then the I chord held with a bell on
    // the tonic and the fifth, a last kick, and a long fade. Returns how long it lasts, in seconds.
    function finale(ac, out, t, spb) {
      const V = chordOf(4), I = chordOf(0), stretch = [1, 1.12, 1.3, 1.55];        // ritardando over the last bar
      let at = t;
      for (let b = 0; b < 4; b++) {
        const len = spb * stretch[b];
        kick(ac, out, at, 0.26);
        if (b % 2 === 1) snare(ac, out, at, 0.12);
        tone(ac, out, hz(V[0] - 24), at, len * 0.9, 0.15, timbreOf(1, 0.35), 0.006, 'bass');
        if (b === 0) V.forEach((m) => tone(ac, out, hz(m), at, spb * stretch.reduce((a, s) => a + s, 0), 0.04, timbreOf(0.6, 0.4), 0.2, 'pad'));
        const v = Math.cos((3 - b) * GOLDEN_ANGLE), z = surface(v, v);               // down the ridge toward the tonic
        const m = nearestChordTone(pitchOf(z, root + 12, 2) - b * 2, V);
        play(ac, out, timbreOf(v, v), hz(m), at, len * 0.9, 0.07, 'lead');
        at += len;
      }
      const hold = spb * 7;                                                          // the I chord, held and fading
      kick(ac, out, at, 0.24); noise(ac, out, at, 1.2, 0.035, 'highpass', 5000);      // last kick and a cymbal wash (measured: the louder mix clipped 3 samples)
      tone(ac, out, hz(I[0] - 24), at, hold, 0.13, timbreOf(1, 0.35), 0.01, 'bass');
      I.forEach((m) => tone(ac, out, hz(m), at, hold, 0.04, timbreOf(0.7, 0.3), 0.3, 'pad'));
      play(ac, out, timbreOf(0.9, 0.2), hz(root + 12), at, hold * 0.9, 0.08, 'lead');  // the melody lands on the tonic
      role = 'high'; bell(ac, out, hz(root + 36), at + spb * 0.5, hold * 0.8, 0.035); bell(ac, out, hz(root + 31), at + spb * 1.5, hold * 0.7, 0.025); role = '';
      return at - t + hold;
    }

    return { bpm, root, prog: PROGRESSIONS[progStart], beat, finale, sectionAt, style: eighties ? '80s' : '' };
  };
})();
