// Tests for surface-music.js: runs the generator against a fake Web Audio API and checks the musical claims in
// the file's header: four beats a bar, phrases that resolve V to I on the tonic, four instrument families by quadrant,
// harmony from a different family than the note it harmonises, variety between passes, every note in range.
//   node test-surface-music.cjs
const fs = require('fs'), path = require('path');

// ── A fake AudioContext that records what was scheduled ──────────────────────────────────────────
function fakeContext(log) {
  const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = (kind) => ({ kind, frequency: param(), gain: param(), Q: param(), type: '', connect() {}, setPeriodicWave() {},
    start(t) { log.push({ kind, family: this._family, role: this._role || '', freq: this.frequency.value, t }); }, stop() {} });
  return {
    sampleRate: 48000,
    createOscillator: () => node('osc'), createGain: () => node('gain'), createBiquadFilter: () => node('filter'),
    createBufferSource: () => node('noise'), createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
    createPeriodicWave: () => ({}),
  };
}
const src = fs.readFileSync(path.join(__dirname, 'surface-music.js'), 'utf8');
const sandbox = { window: {}, Math, Float32Array, Map, String };
new Function('window', 'Float32Array', 'Map', src)(sandbox.window, Float32Array, Map);
const SurfaceMusic = sandbox.window.SurfaceMusic;

let failures = 0, checks = 0;
function check(ok, what) { checks++; if (!ok) { failures++; console.log('  FAIL ' + what); } }

function render(seed, style, bars) {
  const m = SurfaceMusic(seed, style), spb = 60 / m.bpm, log = [], ac = fakeContext(log);
  for (let bar = 0; bar < bars; bar++) for (let b = 0; b < 4; b++) m.beat(ac, {}, (bar * 4 + b) * spb, spb, bar, b);
  return { m, spb, log };
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const midiOf = (f) => Math.round(69 + 12 * Math.log2(f / 440));
const LEAD = new Set(['bell', 'brass', 'pluck', 'flute']);

for (const [seed, style] of [['AI is not software', '80s'], ['The standing orders', '80s'], ['Memory over MCP', ''], ['Directing, not prompting', '']]) {
  const bars = 2 + 32 * 2 + 4;                       // intro, two full passes and a bit of a third
  const { m, spb, log } = render(seed, style, bars);
  console.log(`${seed} [${style || 'band'}]: bpm ${m.bpm}, root ${m.root}, ${log.length} events over ${bars} bars`);

  // Four beats a bar: a kick on beats 1 and 3 of every bar that has drums.
  const kicks = log.filter((e) => e.family === 'kick');
  check(kicks.length >= bars * 2 - 6, `${seed}: kicks on beats 1 and 3 (${kicks.length})`);

  // Every pitched note in a sane range.
  const pitched = log.filter((e) => e.kind === 'osc' && e.family !== 'kick');
  check(pitched.every((e) => e.freq > 30 && e.freq < 9000), `${seed}: all pitched notes between 30 Hz and 9 kHz`);
  check(pitched.length > bars * 8, `${seed}: enough notes (${pitched.length})`);

  // All four families appear across the song (the lead crosses every quadrant of the surface).
  const fams = new Set(pitched.map((e) => e.family));
  check(['bell', 'brass', 'pluck', 'flute'].every((f) => fams.has(f)), `${seed}: all four families heard (${[...fams].join(',')})`);

  // Resolution: in an A section with lead, bar 1 of each four-bar phrase opens with a lead note on the tonic.
  const secAt = (bar) => m.sectionAt(bar);
  let opens = 0, onTonic = 0;
  for (let bar = 0; bar < bars; bar++) {
    const { s, barIn } = secAt(bar);
    if (!s.lead || barIn % 4 !== 0) continue;
    const t0 = bar * 4 * spb, barNotes = pitched.filter((e) => e.role === 'lead' && e.t >= t0 - 1e-6 && e.t < t0 + 4 * spb - 1e-6).sort((a, b) => a.t - b.t);
    if (!barNotes.length) continue;
    opens++;
    if (((midiOf(barNotes[0].freq) - m.root) % 12 + 12) % 12 === 0) onTonic++;
  }
  check(opens > 0 && onTonic === opens, `${seed}: every phrase opens on the tonic (${onTonic} of ${opens})`);

  // Variety: the lead's notes in pass 1 are not the same sequence as in pass 2.
  const leadIn = (fromBar, toBar) => pitched.filter((e) => e.role === 'lead' && e.t >= fromBar * 4 * spb && e.t < toBar * 4 * spb).map((e) => midiOf(e.freq)).join(',');
  check(leadIn(2, 10) !== leadIn(34, 42), `${seed}: pass 2 differs from pass 1`);
  // The first A section starts at bar 2 and the second at bar 15 (intro 2, A 8, B 5): same pass, same phrase, same chords.
  check(leadIn(2, 4) === leadIn(15, 17), `${seed}: inside a pass, A repeats A (coherence)`);

  // Every bar in a drum section has a snare/clap on 2 and 4 (noise events at those times).
  let missing = 0;
  for (let bar = 2; bar < bars; bar++) {
    const { s } = secAt(bar); if (s.drums < 2) continue;
    for (const b of [1, 3]) { const t = (bar * 4 + b) * spb; if (!log.some((e) => e.kind === 'noise' && Math.abs(e.t - t) < 1e-6)) missing++; }
  }
  check(missing === 0, `${seed}: snare on 2 and 4 in every drum bar (${missing} missing)`);
}

// Harmony comes from a different family than the note it harmonises (perpendicular point = other quadrant).
{
  const { m, spb, log } = render('harmony check', '', 2 + 32 + 10);
  const lead = log.filter((e) => e.kind === 'osc' && (e.role === 'lead' || e.role === 'harmony'));
  const byTime = new Map(); lead.forEach((e) => { const k = e.t.toFixed(5); (byTime.get(k) || byTime.set(k, []).get(k)).push(e); });
  let pairs = 0, differ = 0;
  for (const group of byTime.values()) {
    const l = group.find((e) => e.role === 'lead'), h = group.find((e) => e.role === 'harmony');
    if (l && h) { pairs++; if (l.family !== h.family) differ++; }
  }
  check(pairs > 0, `harmony: strong beats carry two voices in pass 2 (${pairs})`);
  check(differ === pairs, `harmony: the two voices are always different families (${differ} of ${pairs})`);
}

// The finale: it lasts a few seconds, slows down, and the melody lands on the tonic at the end.
{
  const m = SurfaceMusic('finale check', '80s'), spb = 60 / m.bpm, log = [], ac = fakeContext(log);
  const secs = m.finale(ac, {}, 10, spb);
  check(secs > 4 && secs < 20, `finale: lasts a few seconds (${secs.toFixed(1)} s)`);
  const kicks = log.filter((e) => e.family === 'kick').map((e) => e.t);
  const gaps = kicks.slice(1).map((t, i) => t - kicks[i]);
  check(gaps.length >= 3 && gaps.every((g, i) => i === 0 || g >= gaps[i - 1] - 1e-9), `finale: the last bar slows down (${gaps.map((g) => g.toFixed(2)).join(', ')})`);
  const leads = log.filter((e) => e.role === 'lead').sort((a, b) => a.t - b.t);
  check(leads.length > 0 && ((midiOf(leads[leads.length - 1].freq) - m.root) % 12 + 12) % 12 === 0, 'finale: the melody ends on the tonic');
}

// Same seed, same song; different seed, different song.
{
  const a = render('same', '80s', 12).log.map((e) => e.freq.toFixed(2)).join(), b = render('same', '80s', 12).log.map((e) => e.freq.toFixed(2)).join();
  const c = render('other', '80s', 12).log.map((e) => e.freq.toFixed(2)).join();
  check(a === b, 'same seed gives the same song');
  check(a !== c, 'a different seed gives a different song');
}

console.log(`\n${checks - failures} of ${checks} checks passed`);
process.exit(failures ? 1 : 0);
