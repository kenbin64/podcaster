// Saves still frames from a clip at the given seconds, side by side in one PNG, to check what it shows.
//   node frames.cjs <clip.webm> <out.png> 1 3 5 ...
const puppeteer = require('C:/projects/podcaster/projects/demo-episode/video/node_modules/puppeteer-core');
const fs = require('fs'), path = require('path');
const [CLIP, OUT, ...times] = process.argv.slice(2);
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await b.newPage();
  const data = fs.readFileSync(CLIP).toString('base64');
  const png = await p.evaluate(async (data, times) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([bytes], { type: '' }));
    await new Promise((r) => { v.onloadeddata = r; });
    const w = 270, h = Math.round(w * v.videoHeight / v.videoWidth), c = document.createElement('canvas');
    c.width = w * times.length; c.height = h + 24; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < times.length; i++) {
      v.currentTime = Number(times[i]); await new Promise((r) => { v.onseeked = r; });
      g.drawImage(v, i * w, 24, w, h); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(times[i] + ' s', i * w + 6, 18);
    }
    return c.toDataURL('image/png').split(',')[1];
  }, data, times);
  fs.writeFileSync(OUT, Buffer.from(png, 'base64'));
  await b.close();
})();

