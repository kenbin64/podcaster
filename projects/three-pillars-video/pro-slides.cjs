// Clean, professional slides for the Three Pillars video. No characters, no series branding: just typographic
// slides on a dark panel, the same palette as the product's own report. Writes slide-*.svg into this folder.
'use strict';
const fs = require('fs'), path = require('path');
const W = 1920, H = 1080;
const NAVY = '#0b1020', PANEL = '#121a33', LINE = '#2b3a6b', INK = '#ffffff', DIM = '#cfd8ff', ACCENT = '#ffb74d', TEAL = '#4dd0e1';
const SEV = { show: '#c0392b', critical: '#e74c3c', major: '#e67e22', minor: '#f4d03f', info: '#5dade2', ok: '#58d68d' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function wrap(text, chars) {
  const out = []; let line = '';
  for (const w of String(text).split(/\s+/)) { if ((line + ' ' + w).trim().length > chars && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) out.push(line); return out;
}
function tspans(lines, x, y, lh, anchor = 'start') { return lines.map((l, i) => `<tspan x="${x}" y="${y + i * lh}" text-anchor="${anchor}">${esc(l)}</tspan>`).join(''); }
function frame(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial, sans-serif">
<defs><radialGradient id="bg" cx="28%" cy="35%" r="80%"><stop offset="0" stop-color="#17213f"/><stop offset="1" stop-color="${NAVY}"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>${body}</svg>`;
}
const dot = (x, y, color, r = 15) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

function title(t, sub) {
  return frame(`<text x="160" y="470" font-size="96" font-weight="800" fill="${INK}">${tspans(wrap(t, 24), 160, 470, 112)}</text>
<rect x="166" y="${470 + wrap(t, 24).length * 112 - 70}" width="90" height="8" rx="4" fill="${ACCENT}"/>
<text x="160" y="${470 + wrap(t, 24).length * 112 + 30}" font-size="42" fill="${DIM}">${tspans(wrap(sub, 60), 160, 470 + wrap(t, 24).length * 112 + 30, 56)}</text>`);
}
function statement(big, small) {
  const L = wrap(big, 26);
  return frame(`<text x="160" y="440" font-size="78" font-weight="700" fill="${INK}">${tspans(L, 160, 440, 94)}</text>
${small ? `<text x="160" y="${440 + L.length * 94 + 40}" font-size="40" fill="${DIM}">${tspans(wrap(small, 64), 160, 440 + L.length * 94 + 40, 54)}</text>` : ''}`);
}
function heading(t) {
  return `<text x="160" y="220" font-size="64" font-weight="800" fill="${ACCENT}">${esc(t)}</text><line x1="160" y1="250" x2="1760" y2="250" stroke="${LINE}" stroke-width="3"/>`;
}
// Two failed approaches, side by side, each struck through in spirit.
function twoWrong(t, a, b) {
  const col = (x, label, body) => `<rect x="${x}" y="340" width="700" height="460" rx="20" fill="${PANEL}" stroke="${LINE}" stroke-width="3"/>
<text x="${x + 40}" y="420" font-size="40" font-weight="700" fill="${SEV.critical}">${esc(label)}</text>
<text x="${x + 40}" y="490" font-size="34" fill="${DIM}">${tspans(wrap(body, 34), x + 40, 490, 48)}</text>`;
  return frame(heading(t) + col(160, a.label, a.body) + col(900, b.label, b.body));
}
// The three pillars, three columns.
function pillars(items) {
  const w = 500, gap = 30, x0 = 160;
  let g = heading('Three pillars');
  items.forEach((it, i) => {
    const x = x0 + i * (w + gap);
    g += `<rect x="${x}" y="340" width="${w}" height="520" rx="20" fill="${PANEL}" stroke="${it.color}" stroke-width="3"/>
<text x="${x + 36}" y="420" font-size="34" font-weight="800" fill="${it.color}">${esc(it.name)}</text>
<text x="${x + 36}" y="474" font-size="26" fill="${TEAL}">${esc(it.role)}</text>
<text x="${x + 36}" y="540" font-size="30" fill="${INK}">${tspans(wrap(it.does, 26), x + 36, 540, 44)}</text>`;
  });
  return frame(g);
}
// A checklist with severity dots.
function checks(t, rows) {
  let g = heading(t);
  let y = 340;
  for (const [color, label, detail] of rows) {
    g += dot(200, y - 10, color) + `<text x="240" y="${y}" font-size="34" font-weight="700" fill="${INK}">${esc(label)}</text>
<text x="240" y="${y + 40}" font-size="26" fill="${DIM}">${esc(detail)}</text>`;
    y += 96;
  }
  return frame(g);
}
// The measured results.
function results(t, rows) {
  let g = heading(t);
  let y = 380;
  for (const [big, small] of rows) {
    g += `<text x="200" y="${y}" font-size="60" font-weight="800" fill="${TEAL}">${esc(big)}</text>
<text x="200" y="${y + 44}" font-size="30" fill="${DIM}">${esc(small)}</text>`;
    y += 150;
  }
  return frame(g);
}
function outro(t, url) {
  return frame(`<text x="160" y="430" font-size="72" font-weight="700" fill="${INK}">${tspans(wrap(t, 30), 160, 430, 88)}</text>
<rect x="160" y="620" width="1180" height="100" rx="16" fill="${PANEL}" stroke="${ACCENT}" stroke-width="3"/>
<text x="200" y="685" font-size="44" font-weight="700" fill="${ACCENT}">${esc(url)}</text>`);
}

const DECK = {
  '01-title': title('Three Pillars', 'Deterministic verification for AI-assisted development'),
  '02-problem': statement("You can't trust AI code on sight.", 'It is written fast, and looking at it does not tell you it is right.'),
  '03-twowrong': twoWrong('Two ways people try, and both fail',
    { label: 'Another AI', body: 'A confident wrong review reads exactly like a right one. The checker is the same kind of thing that made the mistake.' },
    { label: 'Your own eyes', body: 'Manual review does not scale, gets tired, and slides past the one edge case that ships the bug.' }),
  '04-thirdway': statement('The third way: top-down deterministic software.', 'Not judgment, not opinion. It checks the code against the spec, exactly, the same every time.'),
  '05-pillars': pillars([
    { name: 'Human', role: 'the architect', does: 'Directs the work, sets the rules, gives the final word.', color: ACCENT },
    { name: 'AI', role: 'the builder', does: 'Writes the code and the tests, following the human.', color: TEAL },
    { name: 'Software', role: 'the proof', does: 'Runs every check, deterministically, for zero tokens.', color: SEV.ok },
  ]),
  '06-checks': checks('What the gate checks', [
    [SEV.show, 'Tests pass, 100 percent', 'no skips counted as passes'],
    [SEV.critical, 'The tests are tested (mutation)', 'weak tests that catch nothing are blocked'],
    [SEV.critical, 'Security', 'vulnerabilities, brittle code, exploitable patterns'],
    [SEV.major, 'Your direction', 'the code is what you asked for, not just runnable'],
    [SEV.minor, 'Style, modularity, bloat', 'spaghetti and hard-to-test functions flagged'],
    [SEV.info, 'Libraries', 'vulnerabilities reported; block only if you flag it'],
  ]),
  '07-report': checks('Reported with severity, color-coded', [
    [SEV.show, 'Show-stopper', 'the ship stops here'],
    [SEV.critical, 'Critical', 'must be fixed'],
    [SEV.major, 'Major', 'breaks your direction'],
    [SEV.minor, 'Minor', 'style and cleanliness'],
    [SEV.info, 'Info', 'reported, not blocking'],
    [SEV.ok, 'Pass', 'green, and the human signs'],
  ]),
  '08-results': results('Measured, on real code', [
    ['0 tokens', 'the software gate verified a module for nothing; one AI review pass spent about 1,500'],
    ['41 / 41', 'planted bugs caught on a real Java project, deterministically, in seconds'],
    ['same verdict', 'every time, on AI-written or human-written code, any scope'],
  ]),
  '09-outro': outro('The code is public. No login, no server, no AI needed to run it.', 'github.com/kenbin64/three-pillars-gate'),
};

const dir = __dirname;
for (const [name, svg] of Object.entries(DECK)) fs.writeFileSync(path.join(dir, 'slide-' + name + '.svg'), svg);
console.log('wrote', Object.keys(DECK).length, 'slides to', dir);
