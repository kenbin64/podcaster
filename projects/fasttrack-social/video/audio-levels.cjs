// Measures the finished ad's sound: the music alone (the lead-in before the first word) against the voice with
// the music, so the voice sits clearly on top. Also reports the loudest peak (clipping check).
//   node audio-levels.cjs <video.webm>
const puppeteer = require('C:/projects/podcaster/projects/walkthrough-episode/video/node_modules/puppeteer-core');
const fs = require('fs');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await b.newPage();
  const r = await p.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const ac = new OfflineAudioContext(1, 48000, 48000);
    const buf = await ac.decodeAudioData(bytes.buffer), d = buf.getChannelData(0), sr = buf.sampleRate;
    const rms = (a, z) => { let s = 0, n = 0; for (let i = Math.floor(a * sr); i < Math.min(d.length, Math.floor(z * sr)); i++) { s += d[i] * d[i]; n++; } return Math.sqrt(s / Math.max(1, n)); };
    let peak = 0, at = 0, hot = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > 0.98) hot++; if (a > peak) { peak = a; at = i / sr; } }
    return { peakAt: +at.toFixed(2), samplesOver98: hot, seconds: +(d.length / sr).toFixed(1), musicOnly: +rms(0.1, 0.55).toFixed(4), voiceAndMusic: +rms(1, 30).toFixed(4), tail: +rms(32, 33.5).toFixed(4), peak: +peak.toFixed(3) };
  }, fs.readFileSync(process.argv[2]).toString('base64'));
  r.voiceOverMusicDb = +(20 * Math.log10(r.voiceAndMusic / r.musicOnly)).toFixed(1);
  console.log(JSON.stringify(r));
  await b.close();
})();
