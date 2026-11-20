// Turns a video clip into a .y4m file Chrome can use as a pretend webcam
// (--use-file-for-fake-video-capture), so the studio can be filmed recording "someone" with no real camera.
// The clip is played in a browser, each frame is shrunk and converted from RGB to the raw YUV 4:2:0 a .y4m holds.
//   node make-webcam-file.cjs <clip.webm> <out.y4m> [width] [height] [seconds]
const puppeteer = require('C:/projects/podcaster/projects/walkthrough-episode/video/node_modules/puppeteer-core');
const fs = require('fs');
const [CLIP, OUT, W = '360', H = '640', SECS = '9'] = process.argv.slice(2);
(async () => {
  const w = Number(W), h = Number(H), fps = 30, want = Math.round(Number(SECS) * fps);
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  const out = fs.openSync(OUT, 'w');
  fs.writeSync(out, `YUV4MPEG2 W${w} H${h} F${fps}:1 Ip A1:1 C420jpeg\n`);
  let frames = 0;
  await p.exposeFunction('saveFrame', (b64) => { fs.writeSync(out, 'FRAME\n'); fs.writeSync(out, Buffer.from(b64, 'base64')); frames++; });
  await p.evaluate(async (data, w, h, want, fps) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([bytes]));
    await new Promise((r) => { v.onloadeddata = r; });
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    const s = Math.max(w / v.videoWidth, h / v.videoHeight), dw = v.videoWidth * s, dh = v.videoHeight * s;   // cover
    const yuv = new Uint8Array(w * h * 3 / 2), uOff = w * h, vOff = uOff + (w / 2) * (h / 2);
    for (let n = 0; n < want; n++) {                       // one frame every 1/30 s, by seeking: exact timing, no dropped frames
      v.currentTime = Math.min(v.duration - 0.05, n / fps); await new Promise((r) => { v.onseeked = r; });
      g.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
      const px = g.getImageData(0, 0, w, h).data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, R = px[i], G = px[i + 1], B = px[i + 2];
        yuv[y * w + x] = Math.max(0, Math.min(255, Math.round(0.299 * R + 0.587 * G + 0.114 * B)));
        if (!(y & 1) && !(x & 1)) { const k = (y >> 1) * (w >> 1) + (x >> 1);
          yuv[uOff + k] = Math.max(0, Math.min(255, Math.round(-0.169 * R - 0.331 * G + 0.5 * B + 128)));
          yuv[vOff + k] = Math.max(0, Math.min(255, Math.round(0.5 * R - 0.419 * G - 0.081 * B + 128))); }
      }
      let str = ''; for (let j = 0; j < yuv.length; j += 0x8000) str += String.fromCharCode.apply(null, yuv.subarray(j, j + 0x8000));
      await window.saveFrame(btoa(str));
    }
  }, fs.readFileSync(CLIP).toString('base64'), w, h, want, fps);
  fs.closeSync(out);
  await b.close();
  console.log(`${frames} frames, ${w}x${h}, ${(fs.statSync(OUT).size / 1048576).toFixed(0)} MB -> ${OUT}`);
})();
