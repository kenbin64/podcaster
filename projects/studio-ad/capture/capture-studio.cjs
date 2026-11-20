// Records short TALL (9:16) clips of the studio itself (simple mode on a phone-sized page), for the studio ad.
// Chrome records its own tab (tab capture) at 1080 x 1920. The studio is the real one from this repo.
//   node capture-studio.cjs <out folder> [clip names...]
const puppeteer = require('C:/projects/podcaster/projects/demo-episode/video/node_modules/puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');
const [OUT, ...ONLY] = process.argv.slice(2);
const ROOT = path.resolve(__dirname, '../../..');
const VW = 405, VH = 720, DPR = 1080 / 405;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8908);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAP = `window.__tap = (el) => { const r = el.getBoundingClientRect(), d = document.createElement('div');
  d.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;width:46px;height:46px;border-radius:50%;border:4px solid #ffd166;box-shadow:0 0 18px #ffd166;left:' + (r.left + r.width / 2 - 23) + 'px;top:' + (r.top + r.height / 2 - 23) + 'px;transition:transform .45s,opacity .45s';
  document.body.appendChild(d); requestAnimationFrame(() => { d.style.transform = 'scale(1.7)'; d.style.opacity = '0'; }); setTimeout(() => d.remove(), 600); };
  window.__type = async (s, ms) => { const t = document.getElementById('spScript'); for (const ch of s) { const at = t.selectionStart; t.value = t.value.slice(0, at) + ch + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = at + 1; t.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, ms)); } };`;

const READ_SCRIPT = '{pop top | Read it} Read your script, and every cue fires right on its word. {music | custom | studio demo} {pop bot | Music on cue} The music comes in. {cleartext} {pop mid | Done!} And when you stop talking, the video is done.';

const CLIPS = {
  write: { ms: 12500, async before(p) {
    await p.evaluate(() => { const c = document.getElementById('spScriptCard'); c.scrollIntoView({ block: 'start' }); window.scrollBy(0, -10); });
  }, async during(p) {
    await sleep(500);
    await p.evaluate(() => { const t = document.getElementById('spScript'); __tap(t); t.focus(); t.selectionStart = t.selectionEnd = t.value.length; });
    await p.evaluate(() => __type('Play FastTrack and ', 45));
    await sleep(300);
    await p.evaluate(() => { const b = document.getElementById('spPop'); __tap(b); b.click(); });   // asks for the words (accepted below)
    await sleep(500);
    await p.evaluate(() => { const t = document.getElementById('spScript'); t.focus(); t.selectionStart = t.selectionEnd = t.value.length; });
    await p.evaluate(() => __type('send them home! ', 45));
    await sleep(300);
    await p.evaluate(() => { const b = [...document.querySelectorAll('#spScriptCard [data-music]')].find((x) => x.dataset.music === 'custom'); __tap(b); b.click(); });
    await sleep(500);
    await p.evaluate(() => { const t = document.getElementById('spScript'); t.focus(); t.selectionStart = t.selectionEnd = t.value.length; });
    await p.evaluate(() => __type('Fun for everyone.', 45));
  } },
  read: { ms: 10500, async before(p) {
    await p.evaluate((s) => { const t = document.getElementById('spScript'); t.value = s; t.dispatchEvent(new Event('input', { bubbles: true })); }, READ_SCRIPT);
    await sleep(800);
    await p.evaluate((s) => { if (document.getElementById('script').value !== s) { document.getElementById('script').value = s; buildPrompter(); } window.scrollTo(0, 0); pIndex = 0; cueFired = 0; resetOverlays(); renderWord(); layoutMarquee(true); }, READ_SCRIPT);
  }, async during(p) {
    await sleep(700);
    const n = await p.evaluate(() => pWords.length);
    for (let k = 0; k < n; k++) { await p.evaluate((k) => { pIndex = k; renderWord(); fireCuesUpTo(k); layoutMarquee(false); }, k); await sleep(400); }
  } },
  // The studio really recording someone: Record is tapped, the camera comes on (a clip stands in for the webcam:
  // WEBCAM_FILE, made by make-webcam-file.cjs), the teleprompter rolls over her and every cue fires on its word.
  // Recording stops by itself at the last word; then the scene shows "recorded ✓" and Save to video is tapped.
  record: { ms: 0, fakeCam: true, async before(p) {
    await p.evaluate((s) => { const t = document.getElementById('spScript'); t.value = s; t.dispatchEvent(new Event('input', { bubbles: true })); }, RECORD_SCRIPT);
    await sleep(900);
    await p.evaluate(() => document.getElementById('spRec').scrollIntoView({ block: 'center' }));
  }, async during(p) {
    await sleep(900);
    await p.evaluate(() => { const b = document.getElementById('spRec'); __tap(b); b.click(); });
    await sleep(700);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await p.waitForFunction(() => typeof recording !== 'undefined' && recording, { timeout: 30000, polling: 200 });
    await p.waitForFunction(() => !recording, { timeout: 60000, polling: 200 });
    await sleep(1200);
    await p.evaluate(() => document.getElementById('spScenes').scrollIntoView({ behavior: 'smooth', block: 'center' }));
    await sleep(1800);
    await p.evaluate(() => document.getElementById('spSave').scrollIntoView({ behavior: 'smooth', block: 'center' }));
    await sleep(1000);
    await p.evaluate(() => { const b = document.getElementById('spSave'); __tap(b); b.click(); });
    await sleep(2200);
  } },
};
const RECORD_SCRIPT = '{music | custom | my first video} {pop top | Hey everyone!} Hey everyone, welcome to my channel. {text ll | New video every week} Today I am showing you how easy this is. {pop bot | So easy!} Seriously. It is this easy.';

async function recordClip(b, name, clip) {
  const p = await b.newPage(); await p.setViewport({ width: VW, height: VH, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  p.on('dialog', (d) => d.accept('Send them home!'));
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('bfx_setup_done', '1'); indexedDB.deleteDatabase('bfx-studio'); } catch (_) {} });
  const file = path.join(OUT, name + '.webm'); fs.writeFileSync(file, Buffer.alloc(0));
  await p.exposeFunction('saveChunk', (b64) => fs.appendFileSync(file, Buffer.from(b64, 'base64')));
  await p.goto('http://127.0.0.1:8908/studio.html?phone=1&web=1', { waitUntil: 'load' }); await sleep(3000);
  await p.addScriptTag({ path: require.resolve('C:/projects/podcaster/projects/demo-episode/video/node_modules/fix-webm-duration') });
  await p.addScriptTag({ content: TAP });
  await clip.before(p); await sleep(600);
  await p.evaluate(async (W, H) => {
    const screen = await navigator.mediaDevices.getDisplayMedia({ video: { width: W, height: H, frameRate: 30 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
    const rec = new MediaRecorder(screen, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 6000000 });
    window.__chunks = []; rec.ondataavailable = (e) => { if (e.data.size) window.__chunks.push(e.data); };
    window.__rec = rec; window.__screen = screen; window.__t0 = performance.now(); rec.start(1000);
  }, VW * DPR, VH * DPR);
  const started = Date.now();
  await clip.during(p);
  await sleep(Math.max(0, clip.ms - (Date.now() - started)));
  const res = await p.evaluate(async () => {
    window.__rec.stop(); await new Promise((r) => window.__rec.addEventListener('stop', r, { once: true })); window.__screen.getTracks().forEach((t) => t.stop());
    try { Score.stop(); } catch (_) {}
    const ms = Math.round(performance.now() - window.__t0);
    const fixed = await ysFixWebmDuration(new Blob(window.__chunks, { type: 'video/webm' }), ms, { logger: false });
    const bytes = new Uint8Array(await fixed.arrayBuffer());
    for (let i = 0; i < bytes.length; i += 0x100000) { let s = ''; const part = bytes.subarray(i, i + 0x100000); for (let j = 0; j < part.length; j += 0x8000) s += String.fromCharCode.apply(null, part.subarray(j, j + 0x8000)); await window.saveChunk(btoa(s)); }
    return { ms, mb: bytes.length / 1048576, script: document.getElementById('spScript').value };
  });
  console.log(`${name}: ${(res.ms / 1000).toFixed(1)} s, ${res.mb.toFixed(1)} MB  script: ${res.script.slice(0, 120)}`, errs.length ? 'page errors: ' + errs.slice(0, 2).join(' | ') : '');
  await p.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ARGS = ['--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', `--window-size=${VW},${VH}`];
  // A clip that needs a camera gets its own browser, with a video file standing in for the webcam and the
  // camera prompt answered "Allow".
  const CAM = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-video-capture=' + (process.env.WEBCAM_FILE || '')];
  for (const [name, clip] of Object.entries(CLIPS)) {
    if (ONLY.length && !ONLY.includes(name)) continue;
    if (clip.fakeCam && !process.env.WEBCAM_FILE) { console.log(`${name}: skipped (set WEBCAM_FILE to a .y4m made by make-webcam-file.cjs)`); continue; }
    const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: clip.fakeCam ? ARGS.concat(CAM) : ARGS });
    await recordClip(b, name, clip);
    await b.close();
  }
  server.close();
})();
