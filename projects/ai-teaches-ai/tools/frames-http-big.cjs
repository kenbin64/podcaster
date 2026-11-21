// Saves still frames from a video at the given seconds, side by side in one PNG. Like fasttrack-social/capture/frames.cjs
// but the video is served over HTTP instead of being pushed into the page as base64, so a long 1080p file works.
//   node frames-http.cjs <video.mp4> <out.png> 10 60 120 ...
const NM = 'C:/projects/podcaster/projects/walkthrough-episode/video/node_modules/';
const puppeteer = require(NM + 'puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');
const [CLIP, OUT, ...times] = process.argv.slice(2);
const file = path.resolve(CLIP), size = fs.statSync(file).size;
const server = http.createServer((q, r) => {
  if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><title>frames</title>'); }   // same origin as the video, so the canvas is not tainted
  const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
  const start = m ? Number(m[1]) : 0, end = m && m[2] ? Number(m[2]) : size - 1;
  r.writeHead(m ? 206 : 200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}` });
  fs.createReadStream(file, { start, end }).pipe(r);
}).listen(8897);
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 600000 });
  const p = await b.newPage(); await p.goto('http://127.0.0.1:8897/');
  const png = await p.evaluate(async (times) => {
    const v = document.createElement('video'); v.muted = true; v.src = '/v.mp4';
    await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('video failed to load')); });
    const w = 960, h = Math.round(w * v.videoHeight / v.videoWidth), c = document.createElement('canvas');
    c.width = w * times.length; c.height = h + 24; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < times.length; i++) {
      v.currentTime = Number(times[i]); await new Promise((r) => { v.onseeked = r; });
      g.drawImage(v, i * w, 24, w, h); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(times[i] + ' s', i * w + 6, 18);
    }
    return c.toDataURL('image/png').split(',')[1];
  }, times);
  fs.writeFileSync(OUT, Buffer.from(png, 'base64'));
  await b.close(); server.close();
  console.log('wrote', OUT);
})();
