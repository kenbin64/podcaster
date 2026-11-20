// Records the FastTrack ad with the studio itself, in tall (phone) mode: no editing afterwards.
// The studio loads the project folder (the cue script plus the game clips), and as the narration plays each
// spoken word's moment fires that word's cues: clips, transitions, fun captions and the game music.
// The stage canvas (1080x1920) is recorded with the narration and the studio's music mixed together.
//   python narrate.py [project folder] [voice]
//   node record-ad.cjs [out.mp4|out.webm] [project folder]
//     project folder: holds one *.cuescript.txt, clips/ (videos and pictures) and video/ (narration); default FastTrack
const NM = 'C:/projects/podcaster/projects/walkthrough-episode/video/node_modules/';
const puppeteer = require(NM + 'puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const PROJ_DIR = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const PROJ = '/' + path.relative(ROOT, PROJ_DIR).split(path.sep).join('/');
const SCRIPT = fs.readdirSync(PROJ_DIR).find((f) => f.endsWith('.cuescript.txt') && !f.includes('.prev.'));
const OUT = path.resolve(process.argv[2] || path.join(PROJ_DIR, SCRIPT.replace('.cuescript.txt', '.mp4')));
const MUSIC_GAIN = Number(process.env.MUSIC_GAIN || 1.1);   // measured: about 10 dB under the voice
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.wasm': 'application/wasm', '.txt': 'text/plain', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8897);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
    args: ['--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('bfx_setup_done', '1'); } catch (_) {} });
  fs.writeFileSync(OUT, Buffer.alloc(0));
  await p.exposeFunction('saveChunk', (b64) => fs.appendFileSync(OUT, Buffer.from(b64, 'base64')));
  await p.goto('http://127.0.0.1:8897/studio.html?phone=1', { waitUntil: 'load' }); await sleep(2500);
  await p.addScriptTag({ path: require.resolve(NM + 'fix-webm-duration') });

  // Load the project folder exactly as "Open project folder" would: the cue script and every clip.
  const clips = fs.readdirSync(path.join(PROJ_DIR, 'clips')).filter((f) => /\.(webm|mp4|png|jpe?g|svg)$/i.test(f) && !/-frames\.png$/i.test(f)).map((f) => PROJ + '/clips/' + f);
  await p.evaluate(async (rels) => {
    const dt = new DataTransfer();
    for (const r of rels) { const blob = await (await fetch(r)).blob(); dt.items.add(new File([blob], r.split('/').pop(), { type: blob.type })); }
    const i = document.getElementById('projFolder'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
  }, [PROJ + '/' + SCRIPT, ...clips]);
  await sleep(4000);   // let every clip load

  const timeline = JSON.parse(fs.readFileSync(path.join(PROJ_DIR, 'video', 'timeline.json'), 'utf8'));
  const result = await p.evaluate(async (timeline, base, gain, isMp4, voiceFx, videoBps) => {
    pIndex = 0; cueFired = 0; resetOverlays(); renderWord(); layoutMarquee(true);
    const ctx = new AudioContext(), out = ctx.createMediaStreamDestination();
    // Master bus: a gentle compressor and make-up gain so the ad is phone-loud without clipping.
    const dest = ctx.createGain(), comp = ctx.createDynamicsCompressor(), makeup = ctx.createGain();
    comp.threshold.value = -20; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2; makeup.gain.value = 1.35;
    dest.connect(comp); comp.connect(makeup); makeup.connect(out);
    // The narration: one file per paragraph at its start time (narrate.py), or one file for older timelines.
    const parts = timeline.clips || [{ file: 'audio/ad.mp3', start: timeline.audioStart || 0 }];
    const bufs = await Promise.all(parts.map(async (c) => ({ start: c.start, buf: await ctx.decodeAudioData(await (await fetch(base + c.file)).arrayBuffer()) })));
    fireCuesUpTo(0);                                   // the opening cues: game music on, first clip up
    await new Promise((r) => setTimeout(r, 300));
    const ms = Score.stream(); let musicOk = false;
    if (ms) { const g = ctx.createGain(); g.gain.value = gain; ctx.createMediaStreamSource(ms).connect(g); g.connect(dest); musicOk = true; }
    const stream = cv.captureStream(30); stream.addTrack(out.stream.getAudioTracks()[0]);
    // .mp4 out = H.264 High + AAC (what Facebook, Instagram and TikTok all take); .webm out = VP9 + Opus.
    const mime = isMp4 ? 'video/mp4;codecs=avc1.640028,mp4a.40.2' : 'video/webm;codecs=vp9,opus';
    // videoBps: 8 Mbps by default; a lower VIDEO_BPS keeps a video of mostly still screens small enough to host
    // (Cloudflare's static files stop at 25 MB each).
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: videoBps, audioBitsPerSecond: 160000, videoKeyFrameIntervalDuration: 2000 });
    const chunks = []; rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const ev = timeline.events.filter((e) => e.k > 0);
    let next = 0;
    rec.start(1000);
    const t0 = ctx.currentTime + 0.05;
    const src = ctx.createGain();                       // every paragraph's voice joins here
    for (const b of bufs) { const s = ctx.createBufferSource(); s.buffer = b.buf; s.connect(src); s.start(t0 + b.start / 1000); }
    if (voiceFx === 'robot') {
      // A generic retro computer voice (an 80s speech-synthesizer feel, not anyone's voice): a ring modulator for the
      // metallic buzz, a light bit-crush, and a narrowed band, mixed with some clean voice so every word stays clear.
      const ring = ctx.createGain(); ring.gain.value = 0; const lfo = ctx.createOscillator(); lfo.frequency.value = 55; lfo.connect(ring.gain); lfo.start(t0);
      const crush = ctx.createWaveShaper(), steps = 24, curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.round(x * steps) / steps; } crush.curve = curve;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200;
      const wet = ctx.createGain(); wet.gain.value = 0.75; const dry = ctx.createGain(); dry.gain.value = 0.3;    // measured: no clipping
      src.connect(ring); ring.connect(crush); crush.connect(hp); hp.connect(lp); lp.connect(wet); wet.connect(dest);
      src.connect(dry); dry.connect(dest);
    } else src.connect(dest);
    await new Promise((done) => { (function frame() {
      const now = (ctx.currentTime - t0) * 1000;
      while (next < ev.length && ev[next].word <= now) { const e = ev[next++]; pIndex = e.k; renderWord(); fireCuesUpTo(e.k); layoutMarquee(false); }
      if (now < timeline.totalMs) requestAnimationFrame(frame); else done();
    })(); });
    rec.stop(); await new Promise((r) => rec.addEventListener('stop', r, { once: true }));
    Score.stop();
    const durationMs = Math.round((ctx.currentTime - t0) * 1000);
    const raw = new Blob(chunks, { type: isMp4 ? 'video/mp4' : 'video/webm' });
    const fixed = isMp4 ? raw : await ysFixWebmDuration(raw, durationMs, { logger: false });   // the duration fix is for WebM only
    const bytes = new Uint8Array(await fixed.arrayBuffer());
    for (let i = 0; i < bytes.length; i += 0x100000) { let s = ''; const part = bytes.subarray(i, i + 0x100000); for (let j = 0; j < part.length; j += 0x8000) s += String.fromCharCode.apply(null, part.subarray(j, j + 0x8000)); await window.saveChunk(btoa(s)); }
    return { stage: cv.width + 'x' + cv.height, words: next + 1, cuesFired: cueFired, cues: scriptCues.length, musicOk, clipsLoaded: Object.keys(mediaAssets).length, durationMs };
  }, timeline, PROJ + '/video/', MUSIC_GAIN, OUT.toLowerCase().endsWith('.mp4'), process.env.VOICE_FX || '', Number(process.env.VIDEO_BPS || 8000000));
  await b.close(); server.close();
  console.log(JSON.stringify(result), 'page errors:', errs.length ? errs.slice(0, 4) : 'none', 'size MB:', (fs.statSync(OUT).size / 1048576).toFixed(1));
})();
