// Records short TALL (9:16) gameplay clips of FastTrack from the LIVE site, so the video shows exactly what players
// get. Each clip stages its moment (a cut, a bullseye, the phone controls) so it is sure to happen on camera.
// Chrome records its own tab (tab capture), on the GPU.
//   node capture-clips.cjs <out folder> [clip names...]
const puppeteer = require('C:/projects/podcaster/projects/demo-episode/video/node_modules/puppeteer-core');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2], ONLY = process.argv.slice(3);
const URL_ = 'https://playbutterflyfx.com/fasttrack/3d.html?mode=solo&players=4';
const VW = 405, VH = 720, DPR = 1080 / 405;                   // 9:16 page, captured at 1080 x 1920
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Board staging, run inside the page ───────────────────────────────────────────────────────
const STAGE = `
  window.__clear = () => {
    const core = window.FastTrackCore, s = core.state, list = s.players.get('list');
    for (const h of core.CLOCKWISE_TRACK) s.board.set(h, null);
    s.board.set('bullseye', null);
    for (const pl of list) for (const pg of pl.pegs) Object.assign(pg, { holeId: 'holding', holeType: 'holding', onFasttrack: false, eligibleForSafeZone: false, mustExitFasttrack: false, fasttrackEntryHole: null });
    list.forEach((pl, i) => { pl.isBot = i !== 0; });
    return { core, s, list };
  };
  window.__place = (seat, peg, hole, extra) => {
    const { core, s, list } = { core: window.FastTrackCore, s: window.FastTrackCore.state, list: window.FastTrackCore.state.players.get('list') };
    const pg = list[seat].pegs[peg];
    Object.assign(pg, { holeId: hole, holeType: core.getHoleType(hole) }, extra || {});
    s.board.set(hole, { playerIdx: seat, pegId: pg.id });
  };
  // ── Cinematic camera (for the video only): unlock the player's fixed view and give the game's own camera,
  // which glides smoothly toward its target every frame, a new target each frame from a camera plan.
  // A plan is a function of seconds since the clip started that returns { pos: [x,y,z], look: [x,y,z] }.
  window.__T = 90;                                                  // table height (the board sits on it)
  window.__pegPos = (seat, peg) => { const id = FastTrackCore.state.players.get('list')[seat].pegs[peg].id, m = window.pegRegistry.get(id); return m && m.mesh ? m.mesh.position : null; };
  window.__holePos = (hole) => { const h = window.holeRegistry.get(hole); return h ? h.position : null; };
  window.__homeAng = () => { const a = CameraDirector._humanHomeAngle(); return a == null ? Math.PI / 2 : a; };
  window.__cine = (plan, damping) => {
    const CD = CameraDirector, t0 = performance.now();
    CD._setAtPlayerView(false);
    (function frame() {
      const t = (performance.now() - t0) / 1000, s = plan(t);
      if (s) { CD.mode = 'angle'; CD._followMode = null; CD._damping = damping || 0.05;
        CD._tPos.set(s.pos[0], s.pos[1], s.pos[2]); CD._tLook.set(s.look[0], s.look[1], s.look[2]); }
      window.__cineRAF = requestAnimationFrame(frame);
    })();
  };
  // Building blocks: an orbit around the board, and a camera placed "outward" from a point on the board.
  window.__orbit = (r, h, a0, speed) => (t) => { const a = a0 + speed * t; return { pos: [Math.cos(a) * r, __T + h, Math.sin(a) * r], look: [0, __T + 10, 0] }; };
  window.__near = (p, dist, h, spin, t) => { const a = (Math.hypot(p.x, p.z) > 1 ? Math.atan2(p.z, p.x) : __homeAng()) + (spin || 0) * t;
    return { pos: [p.x + Math.cos(a) * dist, p.y + h, p.z + Math.sin(a) * dist], look: [p.x, p.y + 6, p.z] }; };
  window.__mix = (a, b, k) => { k = Math.max(0, Math.min(1, k)); k = k * k * (3 - 2 * k);
    return { pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k), look: a.look.map((v, i) => v + (b.look[i] - v) * k) }; };
  window.__draw = (card) => { const core = window.FastTrackCore; core.state.players.set('current', 0); core.state.turn.set('phase', 'draw');
    core._drawCardCommit(Object.assign({}, core.CARDS[card], { value: card, display: card + 'S', suit: 'S' })); };
`;

// ── The clips ────────────────────────────────────────────────────────────────────────────────
const CLIPS = {
  // Bots play a real game: every seat a bot, recorded from the start.
  gameplay: { ms: 9000, async before(p) { await p.evaluate(() => { const l = FastTrackCore.state.players.get('list'); l.forEach((pl) => { pl.isBot = true; });
      __cine(__orbit(520, 330, __homeAng() - 0.5, 0.11), 0.04); }); },   // a slow orbit while the bots play
    async during(p) {} },

  // Your peg lands on a bot's peg: it is cut, flies home, and the cut scene plays.
  cut: { ms: 9500, async before(p) {
      await p.evaluate(() => { __clear(); const t = FastTrackCore.CLOCKWISE_TRACK, v = 'side-left-2-1', a = t[t.indexOf(v) - 3];
        __place(0, 0, a); __place(1, 0, v); __place(1, 1, 'side-left-4-2'); window.renderBoard3D(); window.__victim = v;
        // follow the attacking peg in, medium close
        __cine((t) => { const p = __pegPos(0, 0); return p ? __near(p, 260, 210, 0.06, t) : null; }, 0.06); });
      await sleep(1200);
    },
    async during(p) {
      await sleep(900);
      await p.evaluate(() => { __draw('3'); const i = (FastTrackCore.state.turn.get('validMoves') || []).findIndex((m) => m.dest === window.__victim); if (i >= 0) window.executeMove(i); });
    } },

  // The phone controls: tap the peg, the buttons appear, tap the bullseye, the check mark and the ring, tap it, BULLSEYE.
  controls: { ms: 11000, async before(p) {
      await p.evaluate(() => { __clear(); __place(0, 0, 'ft-3', { onFasttrack: true, fasttrackEntryHole: 'ft-3' }); window.renderBoard3D();
        // a slow orbit while the buttons are used, then a push into the bullseye as the peg jumps (about 6 s in)
        const wide = __orbit(560, 360, __homeAng() - 0.25, 0.05), bull = { pos: [0, 0, 0], look: [0, 0, 0] };
        __cine((t) => { const w = wide(t), a = __homeAng() - 0.25 + 0.05 * t, b = { pos: [Math.cos(a) * 230, __T + 190, Math.sin(a) * 230], look: [0, __T + 8, 0] };
          return __mix(w, b, (t - 6) / 2.5); }, 0.05); });
      await sleep(1200);
    },
    async during(p) {
      await sleep(600); await p.evaluate(() => __draw('A'));
      await sleep(1600); await p.evaluate(() => { const b = document.getElementById('peg-btn-0'); if (b) b.click(); });
      await sleep(1800); await p.evaluate(() => { const b = [...document.querySelectorAll('#ft-peg-buttons .peg-btn')].find((x) => !x.disabled && /🎯/.test(x.textContent)); if (b) b.click(); });
      await sleep(2200); await p.evaluate(() => { const b = [...document.querySelectorAll('#ft-peg-buttons .peg-btn')].find((x) => !x.disabled && /✓/.test(x.textContent)); if (b) b.click(); });
    } },

  // Landing on a fast-track hole: the peg enters the fast track and the FASTTRACK banner plays.
  fasttrack: { ms: 8000, async before(p) {
      await p.evaluate(() => { __clear(); const t = FastTrackCore.CLOCKWISE_TRACK, ft = 'ft-2'; __place(0, 0, t[t.indexOf(ft) - 3]); window.renderBoard3D(); window.__ft = ft;
        // start wide, then push in to the fast-track hole as the peg lands on it
        const h = __holePos(ft), wide = __orbit(580, 380, __homeAng() - 0.2, 0.03);
        __cine((t) => __mix(wide(t), __near(h, 230, 200, 0.05, t), (t - 0.8) / 2.6), 0.05); });
      await sleep(1200);
    },
    async during(p) {
      await sleep(900);
      await p.evaluate(() => { __draw('3'); const mv = FastTrackCore.state.turn.get('validMoves') || [];
        const i = mv.findIndex((m) => m.dest === window.__ft); if (i >= 0) window.executeMove(i); });
    } },

  // Traversing the fast track: a peg riding the ring hops around the centre (the move that stays on the ring longest).
  traverse: { ms: 8500, async before(p) {
      await p.evaluate(() => { __clear(); __place(0, 0, 'ft-2', { onFasttrack: true, fasttrackEntryHole: 'ft-2' }); window.renderBoard3D();
        // ride along with the peg as it hops around the ring
        __cine((t) => { const p = __pegPos(0, 0); return p ? __near(p, 240, 200, 0.12, t) : null; }, 0.07); });
      await sleep(1200);
    },
    async during(p) {
      await sleep(900);
      await p.evaluate(() => { __draw('5'); const mv = FastTrackCore.state.turn.get('validMoves') || [];
        const ring = (m) => (m.path || []).filter((h) => /^ft-/.test(h)).length;
        let best = -1; mv.forEach((m, i) => { if (m.dest !== 'bullseye' && (best < 0 || ring(m) > ring(mv[best]))) best = i; });
        if (best >= 0) window.executeMove(best); });
    } },

  // Close-up of the victory dance: a cut, with the camera brought in tight on the winning peg as it dances.
  // (For this clip only, the camera is unlocked from the player's view and pulled in close.)
  closeup: { ms: 9000, async before(p) {
      await p.evaluate(() => { __clear(); const t = FastTrackCore.CLOCKWISE_TRACK, v = 'side-left-2-1', a = t[t.indexOf(v) - 3];
        __place(0, 0, a); __place(1, 0, v); __place(1, 1, 'side-left-4-2'); window.renderBoard3D(); window.__victim = v;
        // tight and low on the winning peg: it hops in, lands, and dances; the camera circles it slowly
        __cine((t) => { const p = __pegPos(0, 0); return p ? __near(p, 115, 62, 0.22, t) : null; }, 0.08); });
      await sleep(1000);
    },
    async during(p) {
      await sleep(600);
      await p.evaluate(() => { __draw('3'); const i = (FastTrackCore.state.turn.get('validMoves') || []).findIndex((m) => m.dest === window.__victim); if (i >= 0) window.executeMove(i); });
      await sleep(3200);                                            // once it has landed, make sure the dance is on camera
      await p.evaluate(() => { const id = FastTrackCore.state.players.get('list')[0].pegs[0].id; if (window.triggerPegPose) window.triggerPegPose(id, 'jig'); });
    } },

  // Emoji reactions: open the tray and send a few.
  emoji: { ms: 7000, async before(p) { await p.evaluate(() => { __clear(); __place(0, 0, 'side-left-2-2'); __place(1, 0, 'outer-3-1'); window.renderBoard3D(); }); await sleep(800); },
    async during(p) {
      await sleep(500); await p.evaluate(() => { renderEmojiPanel(); toggleEmojiPanel(true); });
      for (const id of ['laugh', 'heart', 'facepalm']) {
        await sleep(1300);
        await p.evaluate((id) => { const r = EMOJI_REACTIONS.find((x) => x.id === id) || EMOJI_REACTIONS[0]; toggleEmojiPanel(false); showEmojiReactionToast({ emoji: r.emoji, label: r.label, sender: 'You' }); setTimeout(() => toggleEmojiPanel(true), 900); }, id);
      }
    } },
};

async function recordClip(b, name, clip) {
  const p = await b.newPage(); await p.setViewport({ width: VW, height: VH, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  const file = path.join(OUT, name + '.webm'); fs.writeFileSync(file, Buffer.alloc(0));
  await p.exposeFunction('saveChunk', (b64) => fs.appendFileSync(file, Buffer.from(b64, 'base64')));
  await p.goto(URL_, { waitUntil: 'load', timeout: 90000 });
  await p.waitForFunction(() => window.FastTrackCore && (window.FastTrackCore.state.players.get('list') || []).length > 0, { timeout: 90000 });
  await p.addScriptTag({ path: require.resolve('C:/projects/podcaster/projects/demo-episode/video/node_modules/fix-webm-duration') });
  await p.addScriptTag({ content: STAGE });
  await sleep(5000);                                                    // let the intro camera settle
  if (name !== 'gameplay') {                                           // stage on the person's own draw, with the table quiet
    await p.waitForFunction(() => { const s = FastTrackCore.state; return s.players.get('current') === 0 && s.turn.get('phase') === 'draw' && !(window.isTableBusy && window.isTableBusy()); }, { timeout: 120000 });
  }
  await p.evaluate(() => { const h = document.getElementById('ft-peg-help'); if (h) h.hidden = true; });   // the first-visit tip covers the board
  // In the video only (the site is unchanged): hide the portfolio banner and the install bar, which cover the controls.
  await p.addStyleTag({ content: '#pf-label, .ft-install { display: none !important; }' });
  await clip.before(p);
  await p.evaluate(async (W, H) => {
    const screen = await navigator.mediaDevices.getDisplayMedia({ video: { width: W, height: H, frameRate: 30 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
    const rec = new MediaRecorder(screen, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 6000000 });
    window.__chunks = []; rec.ondataavailable = (e) => { if (e.data.size) window.__chunks.push(e.data); };
    window.__rec = rec; window.__screen = screen; window.__t0 = performance.now(); rec.start(1000);
  }, VW * DPR, VH * DPR);
  const started = Date.now();
  await clip.during(p);
  await sleep(Math.max(0, clip.ms - (Date.now() - started)));     // the clip runs clip.ms in total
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
    args: ['--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', `--window-size=${VW},${VH}`] });
  for (const [name, clip] of Object.entries(CLIPS)) if (!ONLY.length || ONLY.includes(name)) await recordClip(b, name, clip);
  await b.close();
})();
