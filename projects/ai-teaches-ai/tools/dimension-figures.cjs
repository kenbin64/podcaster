// The drawn figures for the dimensions episode (Ken, 2026-11-22: "we need more graphics: show a point, then a line,
// then a width, all linear and additive; then spatial, where the linear measurements do not go away but multiply;
// then the fourth as a line of volumes, one after another or one inside the other; then the view that adds one").
// Every figure is plain SVG drawn from numbers, so what is on screen is the geometry itself, not a picture of it.
// Each function returns an SVG fragment for the content area of a 1920 x 1080 slide: x 120 to 1340 (the hosts sit
// in a window at the right), y 400 to 880. make-slides.cjs puts the heading above it.
'use strict';

const INK = '#ffffff', DIM = '#cfd8ff', ACCENT = '#ffb74d', TEAL = '#4dd0e1', LINE = '#2b3a6b', NAVY = '#0b1020';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (x, y, s, size = 40, color = DIM, anchor = 'start', weight = 400) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${esc(s)}</text>`;
const dot = (x, y, r = 14, color = ACCENT) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
// A measured stick: a line with end ticks and its label beside it.
function stick(x1, y1, x2, y2, label, color = ACCENT, flip = false) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), f = flip ? -1 : 1, nx = -dy / len * 14 * f, ny = dx / len * 14 * f;
  const tick = (x, y) => `<line x1="${x - nx}" y1="${y - ny}" x2="${x + nx}" y2="${y + ny}" stroke="${color}" stroke-width="6"/>`;
  const vertical = Math.abs(dy) > Math.abs(dx), lx = (x1 + x2) / 2 + nx * (vertical ? 1.8 : 3.2), ly = (y1 + y2) / 2 + ny * 3.2 + 14;
  const anchor = !vertical ? 'middle' : nx < 0 ? 'end' : 'start';
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="8" stroke-linecap="round"/>${tick(x1, y1)}${tick(x2, y2)}${label ? text(lx, ly, label, 40, color, anchor, 700) : ''}`;
}
const arrow = (x1, y1, x2, y2, color = TEAL, w = 6) => {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 26;
  const p = (t) => `${x2 - h * Math.cos(a - t)} ${y2 - h * Math.sin(a - t)}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/><path d="M${x2} ${y2} L${p(0.5)} L${p(-0.5)} Z" fill="${color}"/>`;
};
// A caption under the figure, wrapped to the content area (a long caption spilled past the frame edge in the first shot).
function wrap(t, chars) {
  const out = []; let line = '';
  for (const w of String(t).split(/\s+/)) { if ((line + ' ' + w).trim().length > chars && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) out.push(line); return out;
}
const caption = (s, y = 838) => wrap(s, 64).map((l, i) => text(730, y + i * 42, l, 36, INK, 'middle')).join('');

// ── Linear: point, line, width. Each new direction is at right angles; measurements along them add. ──
function point() {
  return dot(730, 600, 22) + text(730, 680, 'a point: a place, no direction', 44, DIM, 'middle') + caption('Nothing to measure yet.');
}
function line() {
  return dot(330, 600, 22) + stick(330, 600, 1130, 600, 'length, L') + caption('One direction. Along it, lengths add: three metres and four metres is seven metres.');
}
function width() {
  // L along the floor, W at right angles to it, meeting at the corner. A fence along both: the sum.
  const x0 = 360, y0 = 740;
  return dot(x0, y0, 18) + stick(x0, y0, x0 + 700, y0, 'L: three metres') + stick(x0, y0, x0, y0 - 320, 'W: four metres', ACCENT, true)
    + `<path d="M${x0 + 60} ${y0 - 60} a60 60 0 0 1 60 60" fill="none" stroke="${TEAL}" stroke-width="5"/>` + text(x0 + 150, y0 - 90, 'ninety degrees', 34, TEAL)
    + text(900, 520, 'L + W = 7 m of fence', 54, INK, 'middle', 700)
    // Each sees the other as a point: look along L and the whole of W is one dot, and the other way round.
    + `<rect x="760" y="580" width="520" height="150" rx="16" fill="#0f1a3c" stroke="${LINE}" stroke-width="3"/>`
    + dot(840, 655, 12, TEAL) + text(880, 668, 'W, seen along L: a point', 32, DIM)
    + dot(840, 705, 12, ACCENT) + text(880, 718, 'L, seen along W: a point', 32, DIM)
    + caption('A second direction, at right angles. Each sees the other as a point. Lengths still add.');
}
// ── Spatial: the same L and W, now multiplied: a plane of tiles, then a volume of boxes. ──
function plane() {
  const cols = 4, rows = 3, s = 100, x0 = 360, y0 = 395;
  let tiles = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    tiles += `<rect x="${x0 + c * s}" y="${y0 + r * s}" width="${s - 6}" height="${s - 6}" rx="8" fill="#162452" stroke="${ACCENT}" stroke-width="3"/>`
      + text(x0 + c * s + s / 2 - 3, y0 + r * s + s / 2 + 12, String(r * cols + c + 1), 32, DIM, 'middle');
  return tiles + stick(x0, y0 + rows * s + 40, x0 + cols * s - 6, y0 + rows * s + 40, 'L = 4')
    + stick(x0 - 40, y0 + rows * s - 6, x0 - 40, y0, 'W = 3', ACCENT, true)
    + text(1060, 560, 'L × W = 12 tiles', 54, INK, 'middle', 700) + text(1060, 630, 'not 4 + 3', 40, DIM, 'middle')
    + caption('A plane: the same two sticks, multiplied. Every step along W carries the whole of L.');
}
// An isometric box drawn from its front-left-bottom corner: a unit cube in the figure's own projection.
function cube(x, y, s, fill = '#162452') {
  const k = s * 0.5, j = s * 0.28;   // the depth step: right and up
  const top = `M${x} ${y - s} l${k} -${j} h${s} l-${k} ${j} Z`, right = `M${x + s} ${y} l${k} -${j} v-${s} l-${k} ${j} Z`;
  return `<rect x="${x}" y="${y - s}" width="${s}" height="${s}" fill="${fill}" stroke="${ACCENT}" stroke-width="3"/>`
    + `<path d="${top}" fill="#1f3470" stroke="${ACCENT}" stroke-width="3"/><path d="${right}" fill="#0f1a3c" stroke="${ACCENT}" stroke-width="3"/>`;
}
// A stack of boxes cols wide, deep, high, drawn back to front and bottom to top so the fronts overlap correctly.
function stack(x0, y0, cols, deep, high, s) {
  let out = '';
  for (let h = 0; h < high; h++) for (let d = deep - 1; d >= 0; d--) for (let c = 0; c < cols; c++)
    out += cube(x0 + c * s + d * s * 0.5, y0 - h * s - d * s * 0.28, s);
  return out;
}
function volume() {
  const s = 80, x0 = 320, y0 = 700;
  return stack(x0, y0, 4, 3, 2, s)
    + stick(x0, y0 + 40, x0 + 4 * s, y0 + 40, 'L = 4') + stick(x0 - 50, y0, x0 - 50, y0 - 2 * s, 'H = 2', ACCENT, true)
    + stick(x0 + 4 * s + 60, y0 + 20, x0 + 4 * s + 60 + 3 * s * 0.5, y0 + 20 - 3 * s * 0.28, 'W = 3')
    + text(1120, 500, 'L × W × H', 54, INK, 'middle', 700) + text(1120, 570, '= 24 boxes', 54, INK, 'middle', 700)
    + text(1120, 640, 'a stack of planes', 40, DIM, 'middle')
    + caption('A volume: the plane repeated along a third direction. Still multiplied.');
}
// The fourth: Q volumes in a line, one after another (frames), or one inside the other (nested boxes).
function fourth() {
  const w = 380, xs = [140, 540, 940];
  // One after another: a row of whole volumes along an arrow. Each volume is one item in the line: a point of the fourth.
  let g = panel(xs[0], w, 'one after another');
  for (let q = 0; q < 3; q++) g += stack(xs[0] + 40 + q * 110, 690, 1, 1, 1, 56);
  g += arrow(xs[0] + 30, 740, xs[0] + w - 30, 740) + text(xs[0] + w / 2, 790, 'a row, or the frames of a film', 28, DIM, 'middle');
  // One inside the other: squares inside squares, the Russian doll.
  g += panel(xs[1], w, 'one inside the other');
  g += [260, 190, 120, 50].map((s, i) => `<rect x="${xs[1] + w / 2 - s / 2}" y="${640 - s / 2}" width="${s}" height="${s}" rx="10" fill="none" stroke="${i % 2 ? TEAL : ACCENT}" stroke-width="4"/>`).join('')
    + text(xs[1] + w / 2, 790, 'inward, like a Russian doll', 28, DIM, 'middle');
  // The tesseract drawing: a cube inside a cube with the matching corners joined. Every edge drawn is a real edge.
  g += panel(xs[2], w, 'corners joined');
  const cx = xs[2] + w / 2, cy = 640, o = 110, i = 55;
  const sq = (r) => [[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r], [cx - r, cy + r]];
  const outer = sq(o), inner = sq(i), poly = (p, c) => `<polygon points="${p.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="4"/>`;
  g += poly(outer, ACCENT) + poly(inner, TEAL) + outer.map((p, k) => `<line x1="${p[0]}" y1="${p[1]}" x2="${inner[k][0]}" y2="${inner[k][1]}" stroke="${DIM}" stroke-width="3"/>`).join('')
    + text(cx, 790, 'a tesseract: a cube of cubes', 28, DIM, 'middle');
  return g + caption('Q × L × W × H. The fourth is a line of whole volumes: each volume one point of it.');
}
// ── Observation: the same ground from three heights. Nothing on the ground changes; the view does. ──
function person(x, y, h = 60, color = INK) {
  return `<circle cx="${x}" cy="${y - h}" r="${h * 0.18}" fill="${color}"/><line x1="${x}" y1="${y - h * 0.82}" x2="${x}" y2="${y - h * 0.35}" stroke="${color}" stroke-width="5"/>`
    + `<line x1="${x - h * 0.25}" y1="${y - h * 0.65}" x2="${x + h * 0.25}" y2="${y - h * 0.65}" stroke="${color}" stroke-width="5"/>`
    + `<line x1="${x}" y1="${y - h * 0.35}" x2="${x - h * 0.2}" y2="${y}" stroke="${color}" stroke-width="5"/><line x1="${x}" y1="${y - h * 0.35}" x2="${x + h * 0.2}" y2="${y}" stroke="${color}" stroke-width="5"/>`;
}
function panel(x, w, label) {
  return `<rect x="${x}" y="420" width="${w}" height="380" rx="20" fill="#0f1a3c" stroke="${LINE}" stroke-width="3"/>` + text(x + w / 2, 470, label, 36, ACCENT, 'middle', 700);
}
function vantage() {
  const w = 380, xs = [140, 540, 940];
  // Ground: a flat line and a person on it; the horizon is the line.
  let g = panel(xs[0], w, 'on the ground') + `<line x1="${xs[0] + 20}" y1="720" x2="${xs[0] + w - 20}" y2="720" stroke="${TEAL}" stroke-width="5"/>` + person(xs[0] + w / 2, 720, 70)
    + text(xs[0] + w / 2, 770, 'horizon: about 5 km', 28, DIM, 'middle');
  // Hill: a hill with the person on top, and a wide, far horizon.
  g += panel(xs[1], w, 'a hundred metres up') + `<path d="M${xs[1] + 20} 760 Q${xs[1] + w / 2} 560 ${xs[1] + w - 20} 760" fill="#162452" stroke="${TEAL}" stroke-width="4"/>`
    + `<line x1="${xs[1] + 20}" y1="640" x2="${xs[1] + w - 20}" y2="640" stroke="${TEAL}" stroke-width="3" stroke-dasharray="10 8"/>` + person(xs[1] + w / 2, 660, 60)
    + text(xs[1] + w / 2, 790, 'horizon: about 36 km', 28, DIM, 'middle');
  // Orbit: the Earth as a ball, the viewer a dot above it.
  g += panel(xs[2], w, 'from orbit') + `<circle cx="${xs[2] + w / 2}" cy="690" r="120" fill="#1f3470" stroke="${TEAL}" stroke-width="5"/>`
    + `<path d="M${xs[2] + 120} 690 q60 -70 120 0 q40 50 100 10" fill="none" stroke="${ACCENT}" stroke-width="4"/>` + dot(xs[2] + w / 2, 520, 10, INK)
    + text(xs[2] + w / 2, 790, 'a sphere', 28, DIM, 'middle');
  return g + caption('Same ground. Each added height is a new direction to look along, and the view changes.');
}
// The car ladder (Ken, 2026-11-22): a bolt is a point of a part, a part a point of the car, the car one object; a row
// of cars is a length, a lot a plane, a multi-level car park a volume, and that structure one point of a city block.
// Every whole is one point of the level above; every point is a whole of the level below.
function car() {
  const w = 185, gap = 20, x0 = 140, names = ['a part', 'a car', 'a row', 'a lot', 'a car park', 'a block'];
  const px = (i) => x0 + i * (w + gap), cx = (i) => px(i) + w / 2;
  const small = (x, y, lit) => `<rect x="${x}" y="${y}" width="34" height="20" rx="6" fill="${lit ? ACCENT : '#2b3a6b'}"/>`;
  let g = names.map((n, i) => panel(px(i), w, n)).join('');
  // A part: a cluster of dots, one lit: the bolt.
  [[-40, -20], [20, -36], [40, 20], [-20, 30], [0, 0]].forEach(([dx, dy], k) => { g += dot(cx(0) + dx, 640 + dy, 10, k === 4 ? ACCENT : TEAL); });
  g += text(cx(0), 790, 'a bolt: a point of it', 24, DIM, 'middle');
  // A car: one rounded body with its parts as dots inside.
  g += `<rect x="${cx(1) - 60}" y="600" width="120" height="80" rx="24" fill="#162452" stroke="${ACCENT}" stroke-width="4"/>`;
  [[-30, -15], [30, -15], [-30, 15], [30, 15], [0, 0]].forEach(([dx, dy]) => { g += dot(cx(1) + dx, 640 + dy, 7, TEAL); });
  g += text(cx(1), 790, 'one object', 24, DIM, 'middle');
  // A row: a length of cars.
  for (let k = 0; k < 4; k++) g += small(cx(2) - 80 + k * 42, 630, k === 1);
  g += text(cx(2), 790, 'a length', 24, DIM, 'middle');
  // A lot: a grid of cars, a plane.
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) g += small(cx(3) - 80 + k * 42, 585 + r * 30, r === 1 && k === 1);
  g += text(cx(3), 790, 'a plane', 24, DIM, 'middle');
  // A multi-level car park: planes stacked, each a whole grid.
  for (let lvl = 2; lvl >= 0; lvl--) {
    const ox = lvl * 14, oy = -lvl * 38;
    g += `<rect x="${cx(4) - 70 + ox}" y="${640 + oy}" width="140" height="60" rx="8" fill="#162452" stroke="${TEAL}" stroke-width="3"/>`;
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) g += small(cx(4) - 58 + ox + k * 42, 648 + oy + r * 26, false);
  }
  g += text(cx(4), 790, 'a volume', 24, DIM, 'middle');
  // A block: the whole structure is one point again.
  g += dot(cx(5), 640, 16, ACCENT) + text(cx(5), 790, 'one point of a city', 24, DIM, 'middle');
  for (let i = 0; i < 5; i++) g += arrow(px(i) + w - 2, 640, px(i + 1) + 2, 640, DIM, 4);
  return g + caption('Every whole is one point of the level above; every point is a whole of the level below.');
}
// The corner: walking along a wall, you can only go forward or back. At the corner you pivot ninety degrees.
function corner() {
  const x0 = 300, y0 = 760, x1 = 1000, y1 = 440;
  let g = `<line x1="${x0 - 60}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>`
    + `<line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>`
    + text(650, y0 + 44, 'the wall', 30, DIM, 'middle');
  g += dot(x0 + 150, y0 - 50, 18) + arrow(x0 + 190, y0 - 50, x1 - 120, y0 - 50, ACCENT, 7) + text(650, y0 - 90, 'the only direction you know', 34, ACCENT, 'middle');
  g += `<path d="M${x1 - 60} ${y0 - 50} a60 60 0 0 0 -60 -60" fill="none" stroke="${TEAL}" stroke-width="6" stroke-dasharray="12 10"/>`
    + arrow(x1 - 120, y0 - 110, x1 - 120, y1 + 60, TEAL, 7) + text(x1 - 170, 500, 'pivot', 36, TEAL, 'end', 700) + text(x1 - 170, 545, 'ninety degrees', 36, TEAL, 'end');
  g += text(1180, 560, 'a direction', 40, INK, 'middle', 700) + text(1180, 610, 'that was there', 40, INK, 'middle') + text(1180, 660, 'all along', 40, INK, 'middle');
  return g + caption('Learning something new is a corner: the same one point, turned ninety degrees.');
}

module.exports = { point, line, width, plane, volume, fourth, vantage, car, corner };
