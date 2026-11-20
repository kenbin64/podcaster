// Records short TALL (9:16) clips of TestThisPuppy's browser app doing real checks, for the social ad.
// Chrome records its own tab (tab capture) at 1080 x 1920. Nothing is faked: the check really runs on the code
// pasted in, and the fix list shown is the one it wrote. For the video only, the fix list text is enlarged
// so it can be read on a phone.
//   start the app first:  web.cmd --no-open   (prints the address with its token)
//   node capture-ttp.cjs <app url with #token> <out folder> [clip names...]
const puppeteer = require('C:/projects/podcaster/projects/demo-episode/video/node_modules/puppeteer-core');
const fs = require('fs'), path = require('path');
const [APP, OUT, ...ONLY] = process.argv.slice(2);
const VW = 405, VH = 720, DPR = 1080 / 405;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A small class with three classic bugs: strings compared with ==, a file never closed, an empty catch.
const CODE = `public class Account {
    private double balance;

    public boolean sameOwner(String a, String b) {
        return a == b;
    }

    public void save(String path) {
        try {
            java.io.FileWriter w = new java.io.FileWriter(path);
            w.write("" + balance);
        } catch (Exception e) {
        }
    }
}`;

// A finger-tap ring where the person "taps", so viewers can follow the steps.
const TAP = `window.__tap = (el) => { const r = el.getBoundingClientRect(), d = document.createElement('div');
  d.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;width:46px;height:46px;border-radius:50%;border:4px solid #ffd166;box-shadow:0 0 18px #ffd166;left:' + (r.left + r.width / 2 - 23) + 'px;top:' + (r.top + r.height / 2 - 23) + 'px;transition:transform .45s,opacity .45s';
  document.body.appendChild(d); requestAnimationFrame(() => { d.style.transform = 'scale(1.7)'; d.style.opacity = '0'; }); setTimeout(() => d.remove(), 600); };`;

const CLIPS = {
  choose: { ms: 7000, url: () => APP, async during(p) {
    for (const label of ['A folder', 'A Git repo', 'A website', 'Paste code']) {
      await sleep(1500);
      await p.evaluate((label) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === label); __tap(b); b.click(); }, label);
    }
  } },
  run: { ms: 12000, url: () => APP, async during(p) {
    await sleep(600);
    await p.evaluate(() => { const t = document.getElementById('code'); __tap(t); t.focus(); });
    for (let i = 0; i < CODE.length; i += 12) {                       // types the class in about 3.5 seconds
      await p.evaluate((s) => { const t = document.getElementById('code'); t.value += s; t.scrollTop = t.scrollHeight; }, CODE.slice(i, i + 12));
      await sleep(110);
    }
    await sleep(500);
    await p.evaluate(() => { const r = document.getElementById('run'); r.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    await sleep(900);
    await p.evaluate(() => { const r = document.getElementById('run'); __tap(r); r.click(); });
    await p.waitForFunction(() => !/Running/i.test(document.getElementById('status').textContent), { timeout: 120000, polling: 200 });
    await sleep(300);
    await p.evaluate(() => document.getElementById('status').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  } },
  fixlist: { ms: 8000, async url(b) {                                // the newest check's fix list, opened from Past checks
    const q = await b.newPage(); await q.goto(APP, { waitUntil: 'load' }); await sleep(1200);
    await q.evaluate(() => document.querySelector('#runs > div').click()); await sleep(2500);
    const href = await q.evaluate(() => [...document.querySelectorAll('a')].find((x) => /fix list/i.test(x.textContent)).href);
    await q.close(); return href;
  }, style: 'body{background:#0b1220;margin:0} pre{white-space:pre-wrap;word-break:break-word;font:15px/1.45 Consolas,monospace;color:#e6edf6;padding:18px 16px}',
  async during(p) {
    await sleep(1500);
    for (let i = 0; i < 40; i++) { await p.evaluate(() => window.scrollBy(0, 9)); await sleep(130); }
  } },
};

async function recordClip(b, name, clip) {
  const url = await clip.url(b);
  const p = await b.newPage(); await p.setViewport({ width: VW, height: VH, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  const file = path.join(OUT, name + '.webm'); fs.writeFileSync(file, Buffer.alloc(0));
  await p.exposeFunction('saveChunk', (b64) => fs.appendFileSync(file, Buffer.from(b64, 'base64')));
  await p.goto(url, { waitUntil: 'load' }); await sleep(1200);
  await p.addScriptTag({ path: require.resolve('C:/projects/podcaster/projects/demo-episode/video/node_modules/fix-webm-duration') });
  await p.addScriptTag({ content: TAP });
  if (clip.style) await p.addStyleTag({ content: clip.style });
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
    const ms = Math.round(performance.now() - window.__t0);
    const fixed = await ysFixWebmDuration(new Blob(window.__chunks, { type: 'video/webm' }), ms, { logger: false });
    const bytes = new Uint8Array(await fixed.arrayBuffer());
    for (let i = 0; i < bytes.length; i += 0x100000) { let s = ''; const part = bytes.subarray(i, i + 0x100000); for (let j = 0; j < part.length; j += 0x8000) s += String.fromCharCode.apply(null, part.subarray(j, j + 0x8000)); await window.saveChunk(btoa(s)); }
    return { ms, mb: bytes.length / 1048576 };
  });
  console.log(`${name}: ${(res.ms / 1000).toFixed(1)} s, ${res.mb.toFixed(1)} MB`, errs.length ? 'page errors: ' + errs.slice(0, 2).join(' | ') : '');
  await p.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
    args: ['--auto-accept-this-tab-capture', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', `--window-size=${VW},${VH}`] });
  for (const [name, clip] of Object.entries(CLIPS)) if (!ONLY.length || ONLY.includes(name)) await recordClip(b, name, clip);
  await b.close();
})();
