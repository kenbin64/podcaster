// Takes the screenshots for help.html from the REAL studio, in the states a person meets: the simple-mode
// screen, the script with cues and picture buttons, a scene with two takes, effects/record/save, the phone
// layout, and a finished frame with a picture and captions. Re-run after the studio's look changes.
//   node help-screenshots.cjs            (writes ../../../help-img/*.png)
const puppeteer = require('C:/projects/podcaster/projects/walkthrough-episode/video/node_modules/puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.join(ROOT, 'help-img');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8916);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SCRIPT = '{music | custom | my first video} {pop top | Welcome!} Hi, and welcome to my first video. [pause 1]\n{transition | fade} {full | beach.png | beach} This is where I spent the summer.\n{clear} {text ll | See you next week} Thanks for watching!';

async function open(b, viewport, query) {
  const p = await b.newPage(); await p.setViewport(viewport);
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('bfx_setup_done', '1'); } catch (_) {} });
  await p.goto('http://127.0.0.1:8916/studio.html?' + query, { waitUntil: 'load' }); await wait(2800);
  return p;
}
// Two stand-in pictures, drawn in the page and handed to "+ Add pictures or videos" as files.
const addPictures = (p) => p.evaluate(async () => {
  const make = (name, a, b2, label) => new Promise((res) => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, a); gr.addColorStop(1, b2); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(1040, 170, 80, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.font = '700 64px system-ui'; g.fillText(label, 60, 650);
    c.toBlob((bl) => res(new File([bl], name, { type: 'image/png' })), 'image/png'); });
  const dt = new DataTransfer(); dt.items.add(await make('beach.png', '#4fc3f7', '#ffe0a3', 'beach')); dt.items.add(await make('chart.png', '#1b2a4a', '#2dd4bf', 'chart'));
  const i = document.getElementById('mediaFiles'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
});
const setScript = (p, s) => p.evaluate((s) => { const t = document.getElementById('spScript'); t.value = s; t.dispatchEvent(new Event('input', { bubbles: true })); }, s);
// A box round several elements, as a screenshot clip.
const boxOf = (p, sels, pad = 8) => p.evaluate((sels, pad) => { const rs = sels.map((s) => document.querySelector(s).getBoundingClientRect()); const l = Math.min(...rs.map((r) => r.left)) - pad, t = Math.min(...rs.map((r) => r.top)) - pad, r = Math.max(...rs.map((r) => r.right)) + pad, b = Math.max(...rs.map((r) => r.bottom)) + pad; return { x: Math.max(0, l + scrollX), y: Math.max(0, t + scrollY), width: r - l, height: b - t }; }, sels, pad);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
  const shot = async (p, name, clip) => { await p.screenshot({ path: path.join(OUT, name), clip, captureBeyondViewport: true }); console.log(name, Math.round(clip.width) + 'x' + Math.round(clip.height)); };

  const p = await open(b, { width: 820, height: 1000, deviceScaleFactor: 2 }, 'web=1');
  await setScript(p, SCRIPT); await addPictures(p); await wait(900);
  await p.evaluate(() => { pIndex = 3; renderWord(); layoutMarquee(true); });
  await shot(p, 'screen.png', await boxOf(p, ['#stage', '#spSave', '#spMore'], 10));
  await shot(p, 'script.png', await boxOf(p, ['#spScriptCard']));
  await shot(p, 'pictures.png', await boxOf(p, ['#spAddPics', '#spPics'], 10));
  await shot(p, 'record-save.png', await boxOf(p, ['#spFx', '#spRec', '#spSave'], 12));
  // A scene with two takes, and a second scene not yet recorded.
  await p.evaluate(() => { window.simpleSceneRecorded(new Blob([new Uint8Array(4000)], { type: 'video/webm' })); window.simpleSceneRecorded(new Blob([new Uint8Array(4000)], { type: 'video/webm' })); document.getElementById('spNewScene').click(); });
  await wait(500);
  await p.evaluate(() => { const v = document.getElementById('spPlayer'); if (v) v.style.display = 'none'; });
  await p.evaluate(() => { document.getElementById('spScenes').parentElement.id = 'spScenesCard'; });
  await shot(p, 'scenes.png', await boxOf(p, ['#spScenesCard'], 6));
  // What the video looks like: the picture full screen with the fun caption, then the lower caption.
  await p.evaluate(() => document.querySelector('#spScenes .sp-scene').click()); await wait(400);
  await p.evaluate(() => { for (const id of ['optBadge', 'optAir', 'optMic']) { const c = document.getElementById(id); if (c && c.checked) c.click(); } });   // a plain frame, no show badge or props
  await p.evaluate(() => { resetOverlays(); applyScriptCue({ type: 'full', asset: 'beach.png', label: 'beach' }); applyScriptCue({ type: 'pop', pos: 'top', text: 'Welcome!' }); applyScriptCue({ type: 'text', pos: 'll', text: 'See you next week' }); });
  await wait(1500);
  fs.writeFileSync(path.join(OUT, 'result.png'), Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(cv, 0, 0, 960, 540); return c.toDataURL('image/png'); })).split(',')[1], 'base64'));
  console.log('result.png 960x540');
  await p.close();

  const m = await open(b, { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 'web=1&phone=1');
  await setScript(m, SCRIPT); await wait(900);
  await m.evaluate(() => { window.scrollTo(0, 0); pIndex = 2; renderWord(); layoutMarquee(true); }); await wait(400);
  await m.screenshot({ path: path.join(OUT, 'phone.png') }); console.log('phone.png 390x844');
  await m.close();
  await b.close(); server.close();
})();
