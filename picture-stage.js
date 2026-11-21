// The living picture (Ken, 2026-11-21): one background, the characters as pose sprites, one foreground, drawn by
// software from one parameter per spoken line (who is speaking). The AI supplies nothing per frame.
//
// Layers come from stage.json: a plate (the background with nobody in it), each character with a pose sheet
// (tools/cut-sprites.py) or a single cut-out, and props such as the desk. Nothing moves (Ken: "the characters
// should not move, only the gestures change"); a character's picture is swapped for another pose when a point is
// made, a few seconds apart, with a straight cut. Nothing is random: the same time gives the same frame.
//
//   const stage = await PictureStage.load(stageJson, (file) => urlForFile(file));
//   stage.draw(ctx, W, H, tSeconds, { speaker: 'Natasha', energy: 0.8 });
(function () {
  const TAU = Math.PI * 2;
  const ease = (a, b, k) => a + (b - a) * k;

  function loadImage(url) {
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('could not load ' + url)); im.src = url; });
  }

  // Poses (sprite sheets, tools/cut-sprites.py): a character layer may carry "sprites": "<name>-sprites.json". Its
  // poses are PNGs on one canvas with a shared anchor, drawn in place of the single cut-out and swapped on the beats
  // of speech: the speaker cycles neutral / talk1 / talk2, listeners hold listen with an occasional nod, laugh on a
  // Puppy line. Swaps cross-fade over 140 ms; which pose comes next is a fixed pattern of the time, so a render is
  // the same every run.
  async function loadPoses(layer, urlFor) {
    const spec = await (await fetch(urlFor(layer.sprites))).json();
    const poses = {};
    for (const [pose, file] of Object.entries(spec.poses)) poses[pose] = await loadImage(urlFor(file));
    return { ...spec, poses };
  }

  async function load(stage, urlFor) {
    const plate = await loadImage(urlFor(stage.plate));
    const layers = [];
    for (const l of stage.layers) {
      const layer = { ...l, img: await loadImage(urlFor(l.file)), active: 0, phase: layers.length * 1.7, pose: 'neutral', prevPose: null, poseT: 0 };
      if (l.sprites) { try { layer.sheet = await loadPoses(l, urlFor); } catch (e) { console.warn('poses not loaded for ' + l.name + ': ' + e.message); } }
      layers.push(layer);
    }
    const s = { stage, plate, layers, lastT: 0 };
    s.draw = (ctx, W, H, t, state) => draw(s, ctx, W, H, t, state || {});
    return s;
  }

  function draw(s, ctx, W, H, t, state) {
    const dt = Math.max(0, Math.min(0.1, t - s.lastT)); s.lastT = t;
    const speaker = state.speaker || null, energy = state.energy == null ? 0.7 : state.energy;
    // Ken, 2026-11-21: "the characters should not move, only the gestures change." So there is no camera drift, no
    // sway, no lean, no bob: every layer is planted, and the only change is which pose a character shows.
    const driftX = 0, driftY = 0, zoom = 1;
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // The plate (depth 0): the smallest parallax.
    ctx.save(); ctx.translate(W / 2 + driftX * 0.3, H / 2 + driftY * 0.3); ctx.scale(zoom, zoom);
    ctx.drawImage(s.plate, -W / 2, -H / 2, W, H); ctx.restore();
    // The figures and props, far to near.
    const order = [...s.layers].sort((a, b) => a.depth - b.depth);
    const speakerLayer = order.find((l) => l.name === speaker);
    for (const l of order) {
      const isSpeaker = l.name === speaker, isChar = l.kind === 'character';
      l.active = ease(l.active, isSpeaker ? 1 : 0, 1 - Math.exp(-dt * 4));   // ease in over about a quarter second
      const px = (l.pivot ? l.pivot[0] : 0.5) * W, py = (l.pivot ? l.pivot[1] : 1) * H;
      const par = 0.3 + l.depth * 0.9;                                    // parallax strength by depth
      const rot = 0, sx = 1, sy = 1, dx = 0, dy = 0;                      // planted: no motion on any layer
      ctx.save(); ctx.translate(px + dx, py + dy); ctx.rotate(rot); ctx.scale(sx * zoom, sy * zoom); ctx.translate(-px, -py);
      if (l.sheet) drawPosed(ctx, l, t, dt, W, H, isSpeaker, !!speaker, state.laugh === l.name);
      else if (l.offsetY) ctx.drawImage(l.img, 0, l.offsetY * H, W, H);   // a prop drawn lower (a foreground desk lined up with the background's)
      else ctx.drawImage(l.img, 0, 0, W, H);
      ctx.restore();
      // a gentle eye glow while speaking (steady, not pulsing), so the viewer knows who is talking
      if (isChar && l.eyes && l.active > 0.02 && !l.sheet) {
        const ex = l.eyes[0] * W, ey = l.eyes[1] * H;
        ctx.save(); ctx.translate(px + dx, py + dy); ctx.rotate(rot); ctx.scale(sx * zoom, sy * zoom); ctx.translate(-px, -py);
        const r = H * 0.055, pulse = 0.5 + 0.5 * Math.sin(t * 7 * TAU / 2);
        const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r); g.addColorStop(0, `rgba(120,220,255,${0.28 * l.active * (0.6 + 0.4 * pulse)})`); g.addColorStop(1, 'rgba(120,220,255,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, r, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Which pose a figure wants now. Speaking: a beat pattern over neutral, talk1, talk2 (about 0.8 s a pose). Listening:
  // listen, with a nod for half a second every few seconds. Laugh when asked. All a function of t, so it repeats exactly.
  // Gestures change when a point is made, not on a clock (Ken, 2026-11-21: "when they are making a point change to a
  // gesture image, basically three different gestures each, no bouncing"). The speaker holds each gesture for a few
  // seconds (3.2, 2.6, 3.8 ... a fixed pattern of the time), stepping neutral, talk1, neutral, talk2. Listeners sit
  // neutral, with one head tilt or nod every eight seconds or so, held for two.
  const HOLDS = [3.2, 2.6, 3.8, 2.9, 3.4];
  function wantedPose(l, t, isSpeaker, anyoneSpeaking, laugh) {
    if (laugh) return 'laugh';
    if (isSpeaker) {
      let u = (t + l.phase) % HOLDS.reduce((a, b) => a + b, 0), i = 0;
      while (u >= HOLDS[i]) { u -= HOLDS[i]; i++; }
      return ['talk1', 'neutral', 'talk2', 'neutral', 'talk1'][i];
    }
    if (anyoneSpeaking) { const cyc = (t + l.phase * 3) % 8.5; return cyc < 2.0 ? (Math.floor((t + l.phase) / 8.5) % 2 ? 'nod' : 'listen') : 'neutral'; }
    return 'neutral';
  }
  function drawPosed(ctx, l, t, dt, W, H, isSpeaker, anyoneSpeaking, laugh) {
    const sheet = l.sheet, want = wantedPose(l, t, isSpeaker, anyoneSpeaking, laugh);
    const have = (p) => sheet.poses[p] ? p : (sheet.poses.neutral ? 'neutral' : Object.keys(sheet.poses)[0]);
    const target = have(want);
    if (target !== l.pose) { l.prevPose = l.pose; l.pose = target; l.poseT = t; }
    // The sprite canvas is placed so its anchor (the figure's base centre) sits on the layer's pivot, scaled so the
    // figure is the same height as the original cut-out (box height in frame fractions).
    const boxH = l.height ? l.height * H : l.box ? (l.box[3] - l.box[1]) * H : H * 0.6;   // "height": the figure's share of the frame
    const scale = boxH / (sheet.size[1] * 0.95);
    const px = l.pivot[0] * W, py = l.pivot[1] * H;
    const dw = sheet.size[0] * scale, dh = sheet.size[1] * scale, x = px - sheet.anchor[0] * scale, y = py - sheet.anchor[1] * scale;
    const k = Math.min(1, (t - l.poseT) / 0.25);           // a quarter-second cross-fade (Ken: smooth transitions); poses share one body anchor, so nothing jumps
    if (l.prevPose && k < 1) { ctx.globalAlpha = 1 - k; ctx.drawImage(sheet.poses[l.prevPose], x, y, dw, dh); }
    ctx.globalAlpha = l.prevPose && k < 1 ? k : 1; ctx.drawImage(sheet.poses[l.pose], x, y, dw, dh); ctx.globalAlpha = 1;
  }

  window.PictureStage = { load };
})();
