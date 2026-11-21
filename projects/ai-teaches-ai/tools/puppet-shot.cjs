// Saves frames of the 2D talking panel (puppet/panel.html) so its look can be judged without the desktop app.
//   node puppet-shot.cjs <out.png> [manifest path] [seconds...]
// With no manifest it plays the demo panel. The page is served from the podcaster root on port 8899; the desktop
// app's /abs?path= route is mimicked so a manifest and its audio files can be loaded from anywhere on disk.
const NM = 'C:/projects/podcaster/projects/walkthrough-episode/video/node_modules/';
const puppeteer = require(NM + 'puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = 'C:/projects/podcaster';
const [OUT, MANIFEST, ...TIMES] = process.argv.slice(2);
const times = TIMES.length ? TIMES.map(Number) : [1.5, 4, 7];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  const f = u.pathname === '/abs' ? u.searchParams.get('path') : path.join(ROOT, decodeURIComponent(u.pathname));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' }); r.end(d); } });
}).listen(8899);

(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); await p.setViewport({ width: 1920, height: 1080 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.goto('http://127.0.0.1:8899/puppet/panel.html' + (MANIFEST ? '?manifest=' + encodeURIComponent(path.resolve(MANIFEST)) : ''), { waitUntil: 'networkidle0' });
  await p.click('#play').catch(() => {});
  const shots = [];
  let last = 0;
  for (const t of times) {
    await new Promise((r) => setTimeout(r, (t - last) * 1000)); last = t;
    shots.push(await p.$eval('#stage', (c) => c.toDataURL('image/png').split(',')[1]));
  }
  // Side by side, scaled to 640 wide each.
  const strip = await p.evaluate(async (shots) => {
    const w = 640, h = 360, c = document.createElement('canvas'); c.width = w * shots.length; c.height = h; const g = c.getContext('2d');
    for (let i = 0; i < shots.length; i++) { const im = new Image(); im.src = 'data:image/png;base64,' + shots[i]; await im.decode(); g.drawImage(im, i * w, 0, w, h); }
    return c.toDataURL('image/png').split(',')[1];
  }, shots);
  fs.writeFileSync(OUT, Buffer.from(strip, 'base64'));
  await b.close(); server.close();
  console.log('wrote', OUT, 'page errors:', errs.length ? errs : 'none');
})();
