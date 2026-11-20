// A 1080 x 1920 still of TestThisPuppy's result screen for the newest check (reopened from Past checks).
//   node still-result.cjs <app url with #token> <out.png>
const puppeteer = require('C:/projects/podcaster/projects/demo-episode/video/node_modules/puppeteer-core');
(async () => {
  const [url, out] = process.argv.slice(2);
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 405, height: 720, deviceScaleFactor: 1080 / 405, isMobile: true, hasTouch: true });
  await p.goto(url, { waitUntil: 'load' }); await new Promise((r) => setTimeout(r, 1200));
  await p.evaluate(() => document.querySelector('#runs > div').click()); await new Promise((r) => setTimeout(r, 2500));
  await p.evaluate(() => document.getElementById('status').scrollIntoView({ block: 'start' })); await new Promise((r) => setTimeout(r, 400));
  await p.screenshot({ path: out });
  await b.close();
})();
