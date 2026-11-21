// Records a tutorial with the studio itself, landscape 1920x1080, no editing afterwards. The wide twin of
// projects/fasttrack-social/video/record-ad.cjs (which records the phone-shaped ads).
// The studio loads the render folder (render.cuescript.txt plus clips/), and as the narration plays each spoken
// word's moment fires that word's cues: slides, screenshots, transitions, captions and the geometry music.
//   python narrate-cast.py <video folder>
//   node record-wide.cjs <video folder> [out.mp4]
//     writes <video folder>/<folder name>.mp4 by default (H.264 + AAC)
const NM = 'C:/projects/podcaster/projects/walkthrough-episode/video/node_modules/';
const puppeteer = require(NM + 'puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const VIDEO = path.resolve(process.argv[2]);
const RENDER = path.join(VIDEO, 'render');
const PROJ = '/' + path.relative(ROOT, RENDER).split(path.sep).join('/');
const OUT = path.resolve(process.argv[3] || path.join(VIDEO, path.basename(VIDEO) + '.mp4'));
const MUSIC_GAIN = Number(process.env.MUSIC_GAIN || 0.55);   // a tutorial's bed sits further under the voice than an ad's
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.wasm': 'application/wasm', '.txt': 'text/plain', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' }); r.end(d); } }); }).listen(Number(process.env.PORT || 8898));   // PORT: a second recorder (a probe) can run beside the chain
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // protocolTimeout: the whole recording is one page call that runs in real time, so a 7-minute video needs far more
  // than puppeteer's 3-minute default (the first full run died on that at the 3-minute mark).
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 3600000,
    args: ['--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('bfx_setup_done', '1'); } catch (_) {} });
  fs.writeFileSync(OUT, Buffer.alloc(0));
  await p.exposeFunction('saveChunk', (b64) => fs.appendFileSync(OUT, Buffer.from(b64, 'base64')));
  await p.goto(`http://127.0.0.1:${Number(process.env.PORT || 8898)}/studio.html?web=1`, { waitUntil: 'load' }); await sleep(2500);

  // Load the render folder exactly as "Open project folder" would: the cue script and every clip.
  const clips = fs.readdirSync(path.join(RENDER, 'clips')).filter((f) => /\.(webm|mp4|png|jpe?g|svg|json)$/i.test(f)).map((f) => PROJ + '/clips/' + f);   // json: the living picture's stage.json
  await p.evaluate(async (rels) => {
    const dt = new DataTransfer();
    for (const r of rels) { const blob = await (await fetch(r)).blob(); dt.items.add(new File([blob], r.split('/').pop(), { type: blob.type })); }
    const i = document.getElementById('projFolder'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
  }, [PROJ + '/render.cuescript.txt', ...clips]);
  await sleep(4000);

  // The series name for the studio's intro and end screens, and no corner badge: the slides carry the series tag,
  // and a running clock top-left is not a YouTube look. BADGE=1 keeps it.
  await p.evaluate((title, sub, badge) => {
    const set = (id, v) => { const el = document.getElementById(id); if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
    set('introTitle', title); set('introSub', sub);
    const b = document.getElementById('optBadge'); if (b) { b.checked = badge; b.dispatchEvent(new Event('change', { bubbles: true })); }
  }, process.env.SHOW_TITLE || 'AI Teaches AI', process.env.SHOW_SUB || 'Learn ButterflyFx', process.env.BADGE === '1');

  const timeline = JSON.parse(fs.readFileSync(path.join(RENDER, 'video', 'timeline.json'), 'utf8'));
  if (process.env.LIMIT_MS) timeline.totalMs = Math.min(timeline.totalMs, Number(process.env.LIMIT_MS));   // a short run, to check the pipeline
  const result = await p.evaluate(async (timeline, base, gain, videoBps) => {
    pIndex = 0; cueFired = 0; resetOverlays(); renderWord(); if (typeof layoutMarquee === 'function') layoutMarquee(true);
    const ctx = new AudioContext(), out = ctx.createMediaStreamDestination();
    const dest = ctx.createGain(), comp = ctx.createDynamicsCompressor(), makeup = ctx.createGain();
    comp.threshold.value = -20; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2; makeup.gain.value = 1.3;
    dest.connect(comp); comp.connect(makeup); makeup.connect(out);
    const bufs = await Promise.all(timeline.clips.map(async (c) => ({ start: c.start, buf: await ctx.decodeAudioData(await (await fetch(base + c.file)).arrayBuffer()) })));
    fireCuesUpTo(0);
    await new Promise((r) => setTimeout(r, 300));
    const ms = Score.stream(); let musicOk = false;
    if (ms) { const g = ctx.createGain(); g.gain.value = gain; ctx.createMediaStreamSource(ms).connect(g); g.connect(dest); musicOk = true; }
    const stream = cv.captureStream(30); stream.addTrack(out.stream.getAudioTracks()[0]);
    const rec = new MediaRecorder(stream, { mimeType: 'video/mp4;codecs=avc1.640028,mp4a.40.2', videoBitsPerSecond: videoBps, audioBitsPerSecond: 160000, videoKeyFrameIntervalDuration: 2000 });
    // Each chunk goes to disk as it arrives: a seven-minute 1080p recording is hundreds of megabytes, too much to
    // hold as one blob in the page and hand over at the end (that is how the first full run died).
    let pending = Promise.resolve();
    rec.ondataavailable = (e) => { if (!e.data.size) return; pending = pending.then(async () => {
      const bytes = new Uint8Array(await e.data.arrayBuffer()); let s = '';
      for (let j = 0; j < bytes.length; j += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(j, j + 0x8000));
      await window.saveChunk(btoa(s));
    }); };
    const ev = timeline.events.filter((e) => e.k > 0);
    let next = 0;
    rec.start(1000);
    const t0 = ctx.currentTime + 0.05;
    const src = ctx.createGain();
    for (const b of bufs) { const s = ctx.createBufferSource(); s.buffer = b.buf; s.connect(src); s.start(t0 + b.start / 1000); }
    src.connect(dest);
    await new Promise((done) => { (function frame() {
      const now = (ctx.currentTime - t0) * 1000;
      // Who is speaking right now, for the living picture (narrate-cast writes who/start/end on every clip).
      const cur = timeline.clips.find((c) => c.who && now >= c.start && now <= (c.end || c.start));
      window.pictureSpeaker = cur ? cur.who : null;
      while (next < ev.length && ev[next].word <= now) { const e = ev[next++]; pIndex = e.k; renderWord(); fireCuesUpTo(e.k); if (typeof layoutMarquee === 'function') layoutMarquee(false); }
      if (now < timeline.totalMs) requestAnimationFrame(frame); else done();
    })(); });
    rec.stop(); await new Promise((r) => rec.addEventListener('stop', r, { once: true }));
    Score.stop();
    const durationMs = Math.round((ctx.currentTime - t0) * 1000);
    await pending;
    return { stage: cv.width + 'x' + cv.height, words: next + 1, cuesFired: cueFired, cues: scriptCues.length, musicOk, clipsLoaded: Object.keys(mediaAssets).length, durationMs };
  }, timeline, PROJ + '/video/', MUSIC_GAIN, Number(process.env.VIDEO_BPS || 8000000));
  await b.close(); server.close();
  console.log(JSON.stringify(result), 'page errors:', errs.length ? errs.slice(0, 4) : 'none', 'size MB:', (fs.statSync(OUT).size / 1048576).toFixed(1));
})();
