// Drawn figures for "The Shape That Holds Data" (z = xy, episode 11, 2026-11-23). Each is SVG drawn from the real
// numbers, so what is on screen is the geometry and the measured results, not a picture of them. Content area of a
// 1920 x 1080 slide: x 120 to 1340 (hosts sit at the right), y 400 to 880; make-slides.cjs puts the heading above.
'use strict';
const INK = '#ffffff', DIM = '#cfd8ff', ACCENT = '#ffb74d', TEAL = '#4dd0e1', MAG = '#c850c8', LINE = '#2b3a6b';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (x, y, s, size = 40, color = DIM, anchor = 'start', weight = 400) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${esc(s)}</text>`;
function wrapT(t, chars) { const out = []; let line = ''; for (const w of String(t).split(/\s+/)) { if ((line + ' ' + w).trim().length > chars && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
const caption = (s, y = 838) => wrapT(s, 66).map((l, i) => text(730, y + i * 42, l, 36, INK, 'middle')).join('');
const bar = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${color}"/>`;
const panel = (x, w, label, y = 420, h = 360) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="#0f1a3c" stroke="${LINE}" stroke-width="3"/>` + text(x + w / 2, y + 48, label, 34, ACCENT, 'middle', 700);

// Grey is the rock, not paint on it: left a rock painted grey on top (a peeling layer), right a rock grey all through.
function rock() {
  const blob = (cx, cy, fill, stroke) => `<path d="M${cx - 150} ${cy} q-20 -110 110 -130 q150 -25 180 70 q40 120 -90 150 q-170 40 -200 -90 Z" fill="${fill}" stroke="${stroke}" stroke-width="4"/>`;
  let g = panel(140, 540, 'paint on top (stored)');
  g += blob(410, 620, '#555b66', ACCENT);
  g += `<path d="M300 560 q110 -40 220 10" fill="none" stroke="${ACCENT}" stroke-width="10" stroke-dasharray="4 14" stroke-linecap="round"/>`;
  g += text(410, 760, 'a layer laid over it; scrape it and it is gone', 28, DIM, 'middle');
  g += panel(760, 540, 'grey is the rock (derived)');
  g += blob(1030, 620, '#6a7280', TEAL);
  for (let i = 0; i < 5; i++) g += `<circle cx="${960 + i * 30}" cy="${600 + (i % 2) * 40}" r="7" fill="#8a929e"/>`;
  g += text(1030, 760, 'grey all the way through; break it and it is still grey', 28, DIM, 'middle');
  return g + caption('Geometry as data is the second one: the information is the material, not a layer stored on top.');
}

// Top view fills the square; side view is a bow tie of half, pinched at the centre; the pinch climbs with tilt.
function views() {
  // Left: top view, a filled grid square.
  let g = panel(140, 360, 'through the top', 420, 320);
  const x0 = 180, y0 = 500, s = 280;
  g += `<rect x="${x0}" y="${y0}" width="${s}" height="${s * 0.8}" fill="${MAG}" fill-opacity="0.5" stroke="${MAG}" stroke-width="3"/>`;
  for (let i = 1; i < 5; i++) { g += `<line x1="${x0 + i * s / 5}" y1="${y0}" x2="${x0 + i * s / 5}" y2="${y0 + s * 0.8}" stroke="${MAG}" stroke-width="1.5" stroke-opacity="0.6"/>`; g += `<line x1="${x0}" y1="${y0 + i * s * 0.8 / 5}" x2="${x0 + s}" y2="${y0 + i * s * 0.8 / 5}" stroke="${MAG}" stroke-width="1.5" stroke-opacity="0.6"/>`; }
  g += text(x0 + s / 2, y0 + s * 0.8 + 44, '100% of the face', 30, INK, 'middle', 700);
  // Middle: side view, a bow tie pinched at the centre.
  g += panel(540, 360, 'through the side', 420, 320);
  const cx = 720, cy = 580;
  g += `<path d="M${cx - 130} ${cy - 110} L${cx} ${cy} L${cx - 130} ${cy + 110} Z" fill="${MAG}" fill-opacity="0.5" stroke="${MAG}" stroke-width="3"/>`;
  g += `<path d="M${cx + 130} ${cy - 110} L${cx} ${cy} L${cx + 130} ${cy + 110} Z" fill="${MAG}" fill-opacity="0.5" stroke="${MAG}" stroke-width="3"/>`;
  g += `<circle cx="${cx}" cy="${cy}" r="7" fill="${ACCENT}"/>` + text(cx, cy + 190, '50%, pinched to a point', 30, INK, 'middle', 700);
  // Right: the pinch climbs with tilt.
  g += panel(940, 360, 'tilt it', 420, 320);
  const tx = 1000, ty0 = 740, th = 240;
  g += `<rect x="${tx}" y="${ty0 - th}" width="240" height="${th}" rx="8" fill="none" stroke="${LINE}" stroke-width="3"/>`;
  [['15', 0.27], ['30', 0.58], ['45', 1.0]].forEach(([d, t]) => { const y = ty0 - th * t; g += `<circle cx="${tx + 120}" cy="${y}" r="8" fill="${TEAL}"/>` + text(tx + 135, y + 10, `${d}° → ${t}`, 28, DIM); });
  g += text(tx + 120, ty0 + 36, 'pinch = tan(tilt); gone at 45', 26, DIM, 'middle');
  return g + caption('Same object, three readings. No single face shows the whole; the whole is what the views agree on.');
}

// Seed and bloom: paint by numbers (flat fill free, only the edges cost), and the measured sizes.
function seed() {
  let g = panel(140, 560, 'paint by numbers: store the edges', 420, 330);
  const x0 = 180, y0 = 500, w = 480, h = 230;
  const regions = [[0, 0, 0.45, 0.6, '#1f3470'], [0.45, 0, 0.55, 0.45, '#2a4a86'], [0, 0.6, 0.45, 0.4, '#24306a'], [0.45, 0.45, 0.55, 0.55, '#1b2a5a']];
  for (const [rx, ry, rw, rh, c] of regions) g += `<rect x="${x0 + rx * w}" y="${y0 + ry * h}" width="${rw * w}" height="${rh * h}" fill="${c}" stroke="${ACCENT}" stroke-width="3"/>`;
  g += text(x0 + w / 2, y0 + h + 50, 'the fill is free; only the outlines are kept', 28, DIM, 'middle');
  // Bars: 20x, 79x, 5.5x smaller than the best existing lossless method.
  g += panel(760, 540, 'smaller than the best existing method', 420, 330);
  const bx = 820, by = 700, bw = 120, scale = 2.4;
  [['20×', 20], ['79×', 79], ['5.5×', 5.5]].forEach(([lab, v], i) => { const hh = Math.min(200, v * scale); g += bar(bx + i * 150, by - hh, bw, hh, TEAL) + text(bx + i * 150 + bw / 2, by - hh - 14, lab, 34, INK, 'middle', 700) + text(bx + i * 150 + bw / 2, by + 36, ['patterned A', 'patterned B', 'patterned C'][i], 24, DIM, 'middle'); });
  return g + caption('Store the rule plus the residual, rebuild the field exactly, and on patterned data it is far smaller.');
}

// Ask the shape: three columns, a saddle means a product; the measured reading and the sum that does not fool it.
function product() {
  let g = panel(140, 520, 'three columns in, a verdict out', 420, 340);
  const cols = ['price', 'qty', 'total'];
  cols.forEach((c, i) => { const x = 200 + i * 150; g += `<rect x="${x}" y="540" width="110" height="180" rx="8" fill="#162452" stroke="${i === 2 ? ACCENT : LINE}" stroke-width="3"/>` + text(x + 55, 520, c, 30, i === 2 ? ACCENT : DIM, 'middle', 700); for (let r = 0; r < 4; r++) g += text(x + 55, 575 + r * 42, '•', 40, DIM, 'middle'); });
  g += text(400, 775, 'total = price × qty shows as the saddle', 28, DIM, 'middle');
  g += panel(700, 600, 'what the detector read', 420, 340);
  g += text(1000, 510, 'within ~2%', 56, INK, 'middle', 700);
  g += text(1000, 570, 'median 1.7% over 200 tables', 34, DIM, 'middle');
  g += text(1000, 660, 'a sum (price + qty) is a', 32, TEAL, 'middle');
  g += text(1000, 702, 'different shape: not flagged', 32, TEAL, 'middle');
  g += text(1000, 760, 'one blind spot: at the very edge', 28, DIM, 'middle');
  return g + caption('Because the shape has a rule, you ask it a question instead of hunting through the numbers.');
}

// The honest other side: no pattern no win; a photo is better as PNG; speed is both halves.
function limits() {
  let g = panel(140, 520, 'where it wins nothing, honestly', 420, 340);
  g += text(400, 520, 'random data', 34, DIM, 'middle', 700) + bar(250, 560, 300, 40, '#555b66') + text(400, 625, '1.0×: no shape to find, falls back to raw', 26, DIM, 'middle');
  g += text(400, 690, 'a photograph', 34, DIM, 'middle', 700) + text(400, 735, 'an ordinary image format was smaller', 26, DIM, 'middle');
  g += panel(700, 600, 'speed: say both halves', 420, 340);
  g += text(1000, 530, 'vs a local read', 32, DIM, 'middle') + text(1000, 580, '~4.5× slower', 46, ACCENT, 'middle', 700);
  g += text(1000, 660, 'vs a remote fetch', 32, DIM, 'middle') + text(1000, 710, '~114× faster', 46, TEAL, 'middle', 700);
  return g + caption('It is less to store and less to send, not magic speed. The win is exactly the geometry present.');
}

// One rule, many kinds of data: the same saddle z = x*y read through three rubrics (colour, tone, text). Every value
// on screen is computed here from z = x*y, so it is derived, not drawn by hand.
function rubric() {
  const xs = [-2, -1, 0, 1, 2], ys = [2, 1, 0, -1, -2], Z = (x, y) => x * y;
  // Top: the coordinate grid, the shared source (compact cells so it fits above the three rubric panels).
  let g = panel(730, 460, 'the shape: z = x × y (numbers at coordinates)', 398, 172);
  const gx = 800, gy = 448, c = 30;
  for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) { const z = Z(xs[k], ys[r]); g += `<rect x="${gx + k * c}" y="${gy + r * c}" width="${c - 3}" height="${c - 3}" rx="3" fill="#162452" stroke="${LINE}" stroke-width="1"/>` + text(gx + k * c + c / 2 - 1, gy + r * c + c / 2 + 6, String(z), 18, z > 0 ? MAG : z < 0 ? TEAL : DIM, 'middle'); }
  g += text(1130, 470, 'one rule.', 30, DIM, 'start', 700) + text(1130, 510, 'three filters.', 30, DIM, 'start', 700) + text(1130, 555, 'nothing stored.', 26, DIM, 'start');
  const py = 600, ph = 250;
  // Colour rubric: a heatmap from z.
  const colOf = (z) => z === 0 ? '#2a3566' : (z > 0 ? `rgba(200,80,200,${Math.min(1, Math.abs(z) / 4)})` : `rgba(77,208,225,${Math.min(1, Math.abs(z) / 4)})`);
  let p1 = panel(140, 340, 'colour → image', py, ph);
  const cx = 205, cy = 650, cc = 36;
  for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) p1 += `<rect x="${cx + k * cc}" y="${cy + r * cc}" width="${cc - 2}" height="${cc - 2}" fill="${colOf(Z(xs[k], ys[r]))}"/>`;
  // Tone rubric: the row y=2 becomes pitches.
  const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'];
  let p2 = panel(510, 360, 'tone → melody', py, ph);
  const tx = 560, tby = 820, tbh = 120;
  xs.forEach((x, i) => { const z = Z(x, 2), idx = Math.round((z + 4) / 8 * (notes.length - 1)), h = 24 + idx / (notes.length - 1) * tbh; p2 += bar(tx + i * 64, tby - h, 48, h, ACCENT) + text(tx + i * 64 + 24, tby - h - 10, notes[idx], 26, INK, 'middle', 700); });
  // Text rubric: the ASCII ramp, the saddle drawn in characters.
  const ramp = ' .:-=+*#@', mono = 'font-family="Consolas, monospace"';
  let p3 = panel(900, 420, 'text → ASCII', py, ph);
  for (let r = 0; r < 5; r++) { let line = ''; for (let k = 0; k < 5; k++) { const z = Z(xs[k], ys[r]); line += ramp[Math.round((z + 4) / 8 * (ramp.length - 1))] + ' '; } p3 += `<text x="1110" y="${668 + r * 32}" ${mono} font-size="34" fill="${MAG}" text-anchor="middle" xml:space="preserve">${esc(line)}</text>`; }
  return g + p1 + p2 + p3 + caption('One rule, three filters: a picture, a tune, a text block. Nothing stored.', 866);
}

// The transport consequence: the rule lives in the program on the client; the server stores and sends only the
// residual; the client blooms the full field from rule + residual.
function transport() {
  const arrow2 = (x1, y1, x2, y2, color) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 24; const p = (t) => `${x2 - h * Math.cos(a - t)} ${y2 - h * Math.sin(a - t)}`; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="7" stroke-linecap="round"/><path d="M${x2} ${y2} L${p(0.5)} L${p(-0.5)} Z" fill="${color}"/>`; };
  // Server: holds and sends only the residual (small).
  let g = `<rect x="150" y="470" width="300" height="220" rx="18" fill="#0f1a3c" stroke="${TEAL}" stroke-width="3"/>` + text(300, 520, 'the server', 36, TEAL, 'middle', 700);
  g += `<rect x="210" y="560" width="180" height="70" rx="10" fill="#162452" stroke="${ACCENT}" stroke-width="2"/>` + text(300, 605, 'residual only', 30, ACCENT, 'middle', 700);
  g += text(300, 675, 'small: the part the rule missed', 24, DIM, 'middle');
  // The wire: send the residual.
  g += arrow2(470, 600, 760, 600, ACCENT) + text(615, 575, 'send the residual', 28, ACCENT, 'middle', 700) + text(615, 640, 'less to send', 24, DIM, 'middle');
  // Client: already holds the rule, blooms the field.
  g += `<rect x="780" y="455" width="420" height="250" rx="18" fill="#0f1a3c" stroke="${MAG}" stroke-width="3"/>` + text(990, 505, 'your computer or phone', 34, MAG, 'middle', 700);
  g += `<rect x="820" y="540" width="170" height="64" rx="10" fill="#162452" stroke="${TEAL}" stroke-width="2"/>` + text(905, 580, 'the rule', 28, TEAL, 'middle', 700) + text(905, 632, 'ships in the app', 22, DIM, 'middle');
  g += text(1010, 575, '+', 44, INK, 'middle', 700);
  g += `<rect x="1030" y="540" width="150" height="64" rx="10" fill="#162452" stroke="${ACCENT}" stroke-width="2"/>` + text(1105, 580, 'residual', 28, ACCENT, 'middle', 700) + text(1105, 632, 'just arrived', 22, DIM, 'middle');
  g += text(990, 690, '→ blooms the full field, exact', 28, INK, 'middle', 700);
  return g + caption('The rule is a program, already on your device. The server keeps and sends only the residual. As far as the data has a shape.');
}

// The measured transport benchmark (transport-benchmark.py, 2026-11-23): server-held bytes, savings, quality, cost.
function transportbench() {
  const rows = [
    ['pure shape (z = x×y)', '84 B', '96.7×', 'lossless', '$0.01'],
    ['shape + detail', '660 B', '30.9×', 'lossless', '$0.06'],
    ['random (no shape)', '65,562 B', '1.0×', 'lossless', '$5.50'],
  ];
  const cols = ['field', 'server holds', 'vs raw', 'quality', 'egress / 1M'];
  const cx = [150, 540, 760, 920, 1120], ty = 470, rh = 78;
  let g = cols.map((c, i) => text(cx[i], ty, c, 30, ACCENT, 'start', 700)).join('');
  g += `<line x1="150" y1="${ty + 16}" x2="1300" y2="${ty + 16}" stroke="${LINE}" stroke-width="2"/>`;
  rows.forEach((r, ri) => { const y = ty + 44 + ri * rh; const win = ri < 2; r.forEach((v, i) => { const col = i === 2 ? (win ? TEAL : DIM) : i === 4 ? (win ? TEAL : ACCENT) : i === 3 ? TEAL : INK; g += text(cx[i], y, v, i === 0 ? 30 : 32, col, 'start', i === 0 ? 400 : 700); }); });
  g += text(150, ty + 44 + 3 * rh + 16, 'The database holds only the residual; the rule is zero bytes on the server, it is in the client program.', 27, DIM);
  g += text(150, ty + 44 + 3 * rh + 52, 'The client stitches in about 6 ms, the honest other half. Lossless every time, SHA-256 identical.', 27, DIM);
  return g + text(730, 862, 'Measured run: 256 by 256 field, 50 Mbps link, list cloud rates. Random saves nothing, as it should.', 30, INK, 'middle');
}

module.exports = { rock, views, seed, product, limits, rubric, transport, transportbench };
