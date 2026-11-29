// Makes the presentation graphics for the AI Teaches AI videos as SVG files, one folder per video.
// Ken, 2026-11-21: "have nice graphics throughout that makes a good presentation; recap at the end for memory."
// The look matches the channel art (navy, orange accent, faint grid). Type is large so a slide stays readable
// in the studio's {news} panel (a third of the width) as well as full frame.
//
//   node make-slides.cjs            writes every deck
//   node make-slides.cjs memory-over-mcp   writes one
'use strict';
const fs = require('fs'), path = require('path');

const W = 1920, H = 1080, NAVY = '#0b1020', INK = '#ffffff', DIM = '#cfd8ff', ACCENT = '#ffb74d', LINE = '#2b3a6b';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Word-wrap at about `chars` characters, returning the lines.
function wrap(text, chars) {
  const out = []; let line = '';
  for (const w of String(text).split(/\s+/)) {
    if ((line + ' ' + w).trim().length > chars && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}
function tspans(lines, x, y, lh, extra = '') { return lines.map((l, i) => `<tspan x="${x}" y="${y + i * lh}" ${extra}>${esc(l)}</tspan>`).join(''); }

function frame(body, tag) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial, sans-serif">
<defs><radialGradient id="bg" cx="30%" cy="40%" r="70%"><stop offset="0" stop-color="#1b2a5a"/><stop offset="1" stop-color="${NAVY}"/></radialGradient>
<pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M64 0H0V64" fill="none" stroke="#ffffff" stroke-opacity="0.05"/></pattern></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" fill="url(#grid)"/>
${body}
<text x="${W - 60}" y="${H - 40}" text-anchor="end" font-size="30" fill="${DIM}" fill-opacity="0.8">${esc(tag || 'AI teaches AI')}</text>
</svg>`;
}
function butterfly(x, y, size, opacity) {
  return `<g transform="translate(${x} ${y}) scale(${size / 100})" opacity="${opacity}"><path d="M50 50 C20 10,0 30,20 55 C0 80,30 95,50 60 C70 95,100 80,80 55 C100 30,80 10,50 50Z" fill="${ACCENT}"/><rect x="48" y="30" width="4" height="40" rx="2" fill="${NAVY}"/></g>`;
}

// ── Slide kinds ──────────────────────────────────────────────────────────────────────────────
// The opening card every video starts on (Ken, 2026-11-21): the three hosts, Natasha, William and Puppy, at their
// desk, with "AI Teaches AI" across the empty desk front and the video's own title and subtitle beneath.
const HOSTS = path.join(__dirname, '..', 'art', 'hosts-natasha-william-puppy.png');
function title(s) {
  const t = wrap(s.title, 34), sub = wrap(s.subtitle || '', 64);
  const href = fs.existsSync(HOSTS) ? `data:image/png;base64,${fs.readFileSync(HOSTS).toString('base64')}` : '';
  const art = href ? `<image href="${href}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>` : butterfly(1480, 180, 300, 0.35);
  const band = 190 + t.length * 64 + sub.length * 44;
  return frame(`${art}
<rect x="0" y="${H - band}" width="${W}" height="${band}" fill="${NAVY}" fill-opacity="0.82"/>
<text x="${W / 2}" y="${H - band + 96}" text-anchor="middle" font-size="84" font-weight="700" fill="${ACCENT}">AI Teaches AI</text>
<text text-anchor="middle" font-size="56" font-weight="700" fill="${INK}">${tspans(t, W / 2, H - band + 170, 64)}</text>
<text text-anchor="middle" font-size="38" fill="${DIM}">${tspans(sub, W / 2, H - band + 170 + t.length * 64 - 10, 44)}</text>`, ' ');
}
// Layout: the top band (to about y = 240) stays empty, because the studio's {pop top} captions live there and must
// not land on a slide's title; the bottom band is kept for {pop bot}. Lists shrink their spacing to fit.
const TOP = 310, BOTTOM = 880;
// With the living picture, the hosts sit in a window at the middle right of every content slide (studio.html), so
// text stays in the left 70 percent of the frame: narrower wraps, a narrower flow, split columns moved left.
const LIVING = true, TEXT_RIGHT = LIVING ? 1340 : W - 120;
function heading(text) {
  return `<text x="120" y="${TOP}" font-size="72" font-weight="700" fill="${ACCENT}">${esc(text)}</text>
<line x1="120" y1="${TOP + 32}" x2="${W - 120}" y2="${TOP + 32}" stroke="${LINE}" stroke-width="3"/>`;
}
function points(s) {
  const wrapped = s.points.map((p) => wrap(p, LIVING ? 42 : 56)), totalLines = wrapped.reduce((a, l) => a + l.length, 0);
  const fs = totalLines > 8 ? 42 : totalLines > 6 ? 46 : 52, lh = fs * 1.15;
  const gap = Math.max(10, Math.min(36, (BOTTOM - TOP - 110 - totalLines * lh) / Math.max(1, s.points.length - 1)));
  let y = TOP + 110; const rows = [];
  wrapped.forEach((lines, i) => {
    rows.push(`<circle cx="150" cy="${y - fs * 0.33}" r="${fs * 0.48}" fill="${ACCENT}"/><text x="150" y="${y - fs * 0.07}" text-anchor="middle" font-size="${Math.round(fs * 0.66)}" font-weight="700" fill="${NAVY}">${i + 1}</text>
<text font-size="${fs}" fill="${INK}">${tspans(lines, 210, y, lh)}</text>`);
    y += lines.length * lh + gap;
  });
  return frame(heading(s.title) + rows.join(''));
}
function split(s) {
  const colW = LIVING ? 560 : W / 2 - 200, chars = LIVING ? 22 : 30, x2 = 120 + colW + 80, mid = 120 + colW + 40;
  const col = (x, label, lines, color) => {
    const total = lines.reduce((a, l) => a + wrap(l, chars).length, 0), fs = total > 9 ? 36 : total > 7 ? 40 : 44, lh = fs * 1.18;   // many lines: smaller, so the column fits
    const lfs = Math.min(60, Math.floor(colW / (label.length * 0.56)));                                                              // a long label shrinks to its column
    let y = TOP + 200; const rows = [];
    for (const l of lines) { const wl = wrap(l, chars); rows.push(`<text font-size="${fs}" fill="${INK}">${tspans(wl, x, y, lh)}</text>`); y += wl.length * lh + 24; }
    return `<text x="${x}" y="${TOP + 120}" font-size="${lfs}" font-weight="700" fill="${color}">${esc(label)}</text>${rows.join('')}`;
  };
  return frame(`${heading(s.title)}
<line x1="${mid}" y1="${TOP + 70}" x2="${mid}" y2="${BOTTOM}" stroke="${LINE}" stroke-width="3"/>
${col(120, s.left.label, s.left.lines, DIM)}${col(x2, s.right.label, s.right.lines, ACCENT)}`);
}
function flow(s) {
  // Up to five boxes on a row; more steps wrap onto a second row (seen in the Roadhouse loop: seven boxes on one
  // row squeezed the text to nothing). One font size for every box, never below 30.
  const n = s.steps.length, perRow = n > 5 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / perRow);
  const gap = LIVING ? 40 : 70, bw = Math.min(380, (TEXT_RIGHT - 120 - gap * (perRow - 1)) / perRow), bh = rows > 1 ? 150 : 200, y0 = TOP + (rows > 1 ? 110 : 160), rowGap = 70;
  const wrapped = s.steps.map((st) => wrap(st, 12));
  const longest = Math.max(...wrapped.flat().map((l) => l.length)), fs = Math.max(30, Math.min(54, Math.floor((bw - 40) / (longest * 0.56))));
  const boxes = s.steps.map((st, i) => {
    const r = Math.floor(i / perRow), c = i % perRow, x = 120 + c * (bw + gap), y = y0 + r * (bh + rowGap), lines = wrapped[i];
    const last = i === n - 1, endOfRow = c === perRow - 1;
    const arrow = last ? '' : endOfRow
      ? `<path d="M${x + bw / 2} ${y + bh + 8} v${rowGap - 24} m-18 -18 l18 18 l18 -18" fill="none" stroke="${ACCENT}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M${x + bw + 10} ${y + bh / 2} h${gap - 30} m-18 -18 l18 18 l-18 18" fill="none" stroke="${ACCENT}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="28" fill="#162452" stroke="${ACCENT}" stroke-width="4"/>
<text text-anchor="middle" font-size="${fs}" font-weight="700" fill="${INK}">${tspans(lines, x + bw / 2, y + bh / 2 + fs / 3 - (lines.length - 1) * fs * 0.55, fs * 1.1)}</text>${arrow}`;
  });
  const footY = y0 + rows * bh + (rows - 1) * rowGap + 110;
  const foot = s.foot ? `<text x="${(120 + TEXT_RIGHT) / 2}" y="${footY}" text-anchor="middle" font-size="${LIVING ? 40 : 46}" fill="${DIM}">${esc(s.foot)}</text>` : '';
  return frame(heading(s.title) + boxes.join('') + foot);
}
function recap(s) {
  const wrapped = s.points.map((p) => wrap(p, LIVING ? 38 : 46)), totalLines = wrapped.reduce((a, l) => a + l.length, 0);
  const fs = totalLines > 7 ? 44 : 52, lh = fs * 1.15, gap = Math.max(12, Math.min(34, (BOTTOM - TOP - 100 - totalLines * lh) / Math.max(1, s.points.length - 1)));
  let y = TOP + 100; const rows = [];
  for (const lines of wrapped) { rows.push(`<rect x="120" y="${y - fs * 0.85}" width="12" height="${lines.length * lh}" rx="6" fill="${ACCENT}"/><text font-size="${fs}" fill="${INK}">${tspans(lines, 165, y, lh)}</text>`); y += lines.length * lh + gap; }
  return frame(`${butterfly(1560, TOP - 110, 220, 0.3)}<text x="120" y="${TOP}" font-size="84" font-weight="700" fill="${ACCENT}">${esc(s.title || 'Remember')}</text>${rows.join('')}`, s.tag);
}
// The credits card every video ends on, under the music's finale (Ken, 2026-11-21).
function credits() {
  const rows = [
    ['Script', 'Ken Bingham, directing line by line from his own work and measurements, with an AI at the keyboard'],
    ['Hosts', 'Natasha, William, and Puppy (who did not trust this line either)'],
    ['Music', 'made by geometry, not by a person and not by an AI. No samples, nothing to license.'],
    ['Graphics', 'made under the same direction, checked by the same human'],
    ['Facts', 'checked against sources before they were spoken. Every episode, with its sources: butterflyfx.us/learn'],
    ['Find more', 'youtube.com/@kbingh   playbutterflyfx.com   github.com/kenbin64'],
  ];
  let y = TOP + 110;
  const body = rows.map(([k, v]) => { const lines = wrap(v, 60); const r = `<text x="120" y="${y}" font-size="40" font-weight="700" fill="${ACCENT}">${esc(k)}</text><text font-size="40" fill="${INK}">${tspans(lines, 420, y, 48)}</text>`; y += lines.length * 48 + 30; return r; }).join('');
  return frame(`${butterfly(1560, TOP - 110, 220, 0.3)}<text x="120" y="${TOP}" font-size="84" font-weight="700" fill="${ACCENT}">AI Teaches AI</text>${body}
<text x="120" y="${H - 110}" font-size="34" fill="${DIM}">Every number in this video was measured. Hold us to it.</text>`);
}
// A picture slide: an illustration (PNG or WEBP beside the script) filling the frame under the caption band, with a
// one-line caption. For the Pixar-style art once it exists; the file name is relative to the video folder.
function picture(s) {
  // The image is embedded as data, because the studio loads a slide as a blob and a relative href would not resolve.
  const file = path.join(__dirname, '..', 'art', s.image), ext = path.extname(file).slice(1).toLowerCase();
  const href = fs.existsSync(file) ? `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,${fs.readFileSync(file).toString('base64')}` : '';
  // The caption band sits at the top edge of the picture (y 230 on), under the {pop top} zone and clear of {pop bot},
  // which lands at the foot of the frame (seen in the first render: bottom captions covered a band at the foot).
  const lines = s.caption ? wrap(s.caption, 78) : [], band = lines.length * 50 + 40;
  // y 370: below the lowest a three-line top caption reaches (measured on the probe render), above the hosts window.
  const cap = lines.length ? `<rect x="0" y="370" width="${W}" height="${band}" fill="${NAVY}" fill-opacity="0.8"/><text text-anchor="middle" font-size="40" fill="${INK}">${tspans(lines, W / 2, 370 + 58, 50)}</text>` : '';
  const img = href ? `<image href="${href}" x="0" y="230" width="${W}" height="${H - 230}" preserveAspectRatio="xMidYMid slice"/>` : `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="48" fill="${DIM}">${esc(s.image)} (not made yet)</text>`;
  return frame(img + cap, ' ');                                   // no series tag: it would sit on the picture
}
// The series opener every video starts on: Ken's own picture of the three hosts with "AI Teaches AI, Podcast Series"
// baked in (art/aiteachesai-opener.png, 2026-11-21). Shown full frame, nothing added; the video's own title card follows.
function opener() {
  const file = path.join(__dirname, '..', 'art', 'aiteachesai-opener.png');
  const href = fs.existsSync(file) ? `data:image/png;base64,${fs.readFileSync(file).toString('base64')}` : '';
  return frame(href ? `<image href="${href}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>` : `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="84" font-weight="700" fill="${ACCENT}">AI Teaches AI</text>`, ' ');
}
// Ken's card (Ken, 2026-11-21: "show my image for just a few seconds"): his photo with his name and the one line the
// hosts say about him, shown while they introduce him, before the title card. Laid out below the caption band.
function kenCard() {
  const file = path.join(__dirname, '..', 'art', 'ken-bingham.jpg');
  const href = fs.existsSync(file) ? `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}` : '';
  const size = 620, x = 160, y = 300;
  const photo = href ? `<clipPath id="kc"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="36"/></clipPath><image href="${href}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#kc)"/><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="36" fill="none" stroke="${ACCENT}" stroke-width="5"/>` : '';
  const tx = x + size + 90;
  return frame(`${photo}
<text x="${tx}" y="${y + 150}" font-size="84" font-weight="700" fill="${INK}">Ken Bingham</text>
<text x="${tx}" y="${y + 240}" font-size="44" fill="${DIM}">Developer. Fifteen years shipping</text>
<text x="${tx}" y="${y + 296}" font-size="44" fill="${DIM}">enterprise software.</text>
<text x="${tx}" y="${y + 400}" font-size="44" fill="${ACCENT}">Directs every line of this series,</text>
<text x="${tx}" y="${y + 456}" font-size="44" fill="${ACCENT}">to help others get real work out of AI.</text>`, ' ');
}
// A drawn figure: the geometry itself as SVG, from tools/dimension-figures.cjs (the dimensions episode, 2026-11-22).
const figures = { ...require('./dimension-figures.cjs'), ...require('./shape-figures.cjs') };
function figure(s) { return frame(heading(s.title) + figures[s.figure]()); }
const KINDS = { title, points, split, flow, recap, picture, figure };

// ── The decks ─────────────────────────────────────────────────────────────────────────────────
const DECKS = {
  'ai-is-not-software': [
    { file: '01-title', kind: 'title', title: 'AI Is Not Software', subtitle: 'why treating it like a program is the first mistake' },
    { file: '02-recipe-vs-guesser', kind: 'picture', image: 'recipe-vs-guesser.png', caption: 'Software follows the recipe, same cake every time. AI guesses the most likely next word, and sounds sure either way.' },
    { file: '03-what-goes-wrong', kind: 'points', title: 'Two expensive patterns', points: ['Trust it like software: nobody reads the output', 'Overcorrect: six paid hops before one check', 'Missing in both: a gate on the result'] },
    // Ken's factory (2026-11-21): robots at the inputs, the human on the transform and the tests, a robot validating the output.
    { file: '04-factory', kind: 'picture', image: 'factory.png', caption: 'Robots draft. The human checks the transform and the tests. The output is validated. None of the three is skipped.' },
    { file: '04b-no-human', kind: 'picture', image: 'no-human.png', caption: 'No human: the sheet still prints, nobody reads it, and the stamp falls on everything.' },
    { file: '04c-fork', kind: 'picture', image: 'fork-guess.png', caption: 'A fork: two plausible readings, no error. The likelier one wins. A tie becomes a guess.' },
    { file: '05-two-games', kind: 'points', title: 'Two games, 529 decisions', points: ['FastTrack and Chomp, live at playbutterflyfx.com', '529 dated human decisions recorded in the code', '1,129 automated checks gate every release', 'AI could build a game. It could not build this one.'] },
    { file: '06-recap', kind: 'recap', title: 'Remember', points: ['AI is a guesser, not a recipe', 'Put the check on the result, not tolls on the road', 'The proof is in the code, with dates', 'Draft with AI. Check with software. Decide yourself.'] },
  ],
  'claude-in-vscode': [
    { file: '01-title', kind: 'title', title: 'Claude in VS Code', subtitle: 'a tool that runs, not just talks' },
    { file: '02-chat-vs-agent', kind: 'picture', image: 'phone-vs-desk.png', caption: 'A chat is a consultant on the phone. An agent is at your desk with your keyboard. Watch what it types.' },
    { file: '03b-the-map', kind: 'picture', image: 'the-map.png', caption: 'Hand over the map on day one: a readme, tidy folders, and the test command.' },
    { file: '03-install', kind: 'points', title: 'Install', points: ['Install Node, then: npm install -g @anthropic-ai/claude-code', 'VS Code: Extensions, search "Claude Code", Install', 'Open your project folder, open the terminal, type claude'] },
    { file: '04-first-session', kind: 'points', title: 'First session', points: ['Ask it to read the project and say what it sees', 'Fix the map before the code', 'Your folder layout is part of the prompt'] },
    { file: '05-first-change', kind: 'flow', title: 'The first change', steps: ['Small ask', 'Test first', 'Run', 'Read the diff'], foot: 'Especially when the tests pass.' },
    { file: '06-three-settings', kind: 'points', title: 'Three settings in the first hour', points: ['Keep the permission prompts on', 'Write CLAUDE.md (run /init to start one)', 'Commit before you start and after every passing step'] },
    { file: '07-recap', kind: 'recap', title: 'Remember', points: ['Install the agent, not just the chat', 'Give it the map', 'Small changes, read every diff', 'Trust the run, not the voice'] },
  ],
  'the-standing-orders': [
    { file: '01-title', kind: 'title', title: 'The Standing Orders', subtitle: 'CLAUDE.md, seven lines that set behaviour' },
    { file: '02-two-files', kind: 'split', title: 'Two files', left: { label: 'Home: ~/.claude/CLAUDE.md', lines: ['How to behave', 'Applies to every project', 'The seven orders live here'] }, right: { label: 'Project: ./CLAUDE.md', lines: ['Project facts', 'How to run the tests', 'What not to touch'] } },
    { file: '02b-edge', kind: 'picture', image: 'edge-of-knowing.png', caption: 'Do not fill in blanks. At the edge of what it knows, it stops and says so.' },
    { file: '05b-seven-art', kind: 'picture', image: 'seven-orders.png', caption: 'Twenty lines above the monitor, read at the start of every shift.' },
    { file: '03-seven-orders', kind: 'points', title: 'The seven orders', points: ['Follow the user\'s lead', 'Do not fill in blanks', 'Verify, test, then proceed', 'Say what you ran and what I must run', 'State the full path of every file you touch', 'Label your claims', 'Not a yes-man'] },
    { file: '04-before-after', kind: 'split', title: 'Same model, different orders', left: { label: 'Before', lines: ['"Yes, it returns an empty result."', 'Never opened the file.'] }, right: { label: 'After', lines: ['"No empty check. Line 40 throws."', '"Not run. Say the word and I add a test."'] } },
    { file: '05-keep-it-alive', kind: 'points', title: 'Keep it alive', points: ['Corrected twice? It becomes a line', 'Twenty lines beat two hundred', 'Point at documents, do not paste them', 'Clarity over cleverness'] },
    { file: '06-recap', kind: 'recap', title: 'Remember', points: ['Behaviour is set in words, not code', 'Home file for behaviour, project file for facts', 'Never fill in blanks; verify and test before proceeding', 'Twenty lines, read every session'] },
  ],
  'memory-over-mcp': [
    { file: '01-title', kind: 'title', title: 'Memory over MCP', subtitle: 'a gated notebook, with receipts' },
    { file: '01b-notebook', kind: 'picture', image: 'notebook.png', caption: 'A notebook it can search, not a brain it does not have.' },
    { file: '04b-gate-art', kind: 'picture', image: 'the-gate.png', caption: 'No source, no memory. The librarian checks the seal and the date before anything goes on the shelf.' },
    { file: '02-retrieval', kind: 'points', title: 'Memory is retrieval, not learning', points: ['The model does not change', 'It looks things up, like a note', 'A good notebook is worth a lot. Call it what it is.'] },
    { file: '03-how-it-flows', kind: 'flow', title: 'How a question flows', steps: ['You ask', 'Agent calls recall', 'Opens one note', 'Answers from it'], foot: 'One line registers it: claude mcp add <name> -- <command>' },
    { file: '04-five-tools', kind: 'points', title: 'Five tools (kravitz-mind, public on GitHub)', points: ['recall: the three most likely subjects', 'open: one subject\'s full note and its links', 'remember: store a new one, through the gate', 'check: the exact receipt, or "no evidence"', 'report: the token bill'] },
    { file: '05-the-gate', kind: 'points', title: 'The gate', points: ['No source, no memory', 'Near-duplicates refused', 'An update names the version it replaces', 'Today\'s guess must not become tomorrow\'s fact'] },
    { file: '06-measured', kind: 'points', title: 'Measured, both halves', points: ['116 real notes, 30 everyday questions', 'Right subject first: 87%. Top three: 100%', '7 to 34 times fewer tokens on short sessions', 'Long, note-heavy sessions cost MORE'] },
    { file: '07-recap', kind: 'recap', title: 'Remember', points: ['A notebook it can search, not a brain it does not have', 'Gate what goes in, keep receipts', 'Store decisions with dates; the code is in git', 'Measure both halves'] },
  ],
  'the-math-behind-ai': [
    { file: '01-title', kind: 'title', title: 'The Math Behind AI', subtitle: 'tokens, weights, and the next word, in plain terms' },
    { file: '01b-tokens-art', kind: 'picture', image: 'tokens.png', caption: 'A sentence as bricks. The model never sees letters, only the bricks, each with a number.' },
    { file: '02-tokens', kind: 'points', title: 'Step 1: tokens', points: ['Text is cut into pieces; each piece has a number', 'About a hundred thousand pieces on the list', 'About three quarters of a word each', 'It never sees letters, only the bricks'] },
    { file: '04b-knobs', kind: 'picture', image: 'knobs.png', caption: 'Billions of knobs, each turned a hair toward clearer, until the static becomes music.' },
    { file: '03-direction', kind: 'points', title: 'Step 2: numbers with direction', points: ['Each token becomes a list of thousands of numbers', 'Similar meaning points in a similar direction', 'king - man + woman = queen (check it yourself)', 'A map where distance is meaning'] },
    { file: '04-weights', kind: 'flow', title: 'Step 3: weights, by training', steps: ['Guess', 'Measure the error', 'Nudge', 'Repeat'], foot: 'Billions of knobs, tuned toward a better next guess. No facts typed in.' },
    { file: '05-next-token', kind: 'points', title: 'Step 4: the next token', points: ['A score for every possible token', 'Scores become probabilities; pick one', 'Add it to the text; run again', 'There is no solving step. Only the next token.'] },
    { file: '06-same-math', kind: 'split', title: 'Right and wrong, same math', left: { label: 'Inside the loop', lines: ['Likely next tokens', 'No check against the world', 'Confidence is just likelihood'] }, right: { label: 'Outside the loop', lines: ['Tests', 'Sources', 'You'] } },
    { file: '07-recap', kind: 'flow', title: 'Remember', steps: ['Tokens', 'Direction', 'Weights', 'Next token'], foot: 'Repeat. Everything else is wrapped around that loop.' },
  ],
  'automation-done-right': [
    { file: '01-title', kind: 'title', title: 'Automation Done Right', subtitle: 'why removing the human buys less than it looks' },
    { file: '02-the-instinct', kind: 'split', title: 'The instinct is sound', left: { label: 'What the maths says', lines: ['The human is the slowest step', 'A model writes in seconds', 'Remove the person, run 60x faster'] }, right: { label: 'What it leaves out', lines: ['Those minutes were not typing', 'They were deciding', 'Faster at producing the unchecked'] } },
    { file: '03-same-model', kind: 'split', title: 'Same model, same questions', left: { label: 'Fully automated pipeline', lines: ['30.8% right', 'No point where a guess is caught'] }, right: { label: 'With a gate, may abstain', lines: ['97.5% right', '0% wrong', '107 tokens per correct answer'] } },
    { file: '04-compounds', kind: 'picture', image: 'no-human.png', caption: 'No human: the sheet prints, nobody reads it, and the stamp falls on everything, red crosses included.' },
    { file: '05-fork', kind: 'picture', image: 'fork-guess.png', caption: 'A fork: two plausible readings, no error. The likelier one wins. Only the human can turn the guess back into a question.' },
    { file: '06-what-to-automate', kind: 'split', title: 'Point the automation at the right job', left: { label: 'Automate fully', lines: ['The drafting (AI)', 'The checking: tests, linters, gates, harnesses (software that does not guess)'] }, right: { label: 'Keep the human', lines: ['The specification: what done looks like', 'The call when the gate says no', '529 recorded calls on two games'] } },
    { file: '07-recap', kind: 'flow', title: 'Remember', steps: ['AI types', 'Software checks', 'Human decides'], foot: 'The review minute is the cheapest minute. Spend it.' },
  ],
  'what-a-data-centre-is': [
    { file: '01-title', kind: 'title', title: 'What a Data Centre Is, and Is Not', subtitle: 'the numbers behind the noise, with their sources' },
    { file: '02-what-it-is', kind: 'flow', title: 'A building that turns electricity into computation and heat', steps: ['Servers', 'Power', 'Cooling', 'Network'], foot: 'PUE = total power / computing power. Industry average 1.52 (Uptime Institute, 2026).' },
    { file: '03-what-it-is-not', kind: 'points', title: 'What it is not', points: ['Not a brain: thousands of machines, thousands of separate jobs', 'Not the AI: AI is the fastest-growing load, but the buildings carry everything else too', 'Not new: twenty years of growth; what changed is the rate', 'Not all measured: electricity counted, water modelled, most facilities unpublished'] },
    { file: '04-electricity', kind: 'split', title: 'Electricity, with sources', left: { label: 'World (IEA, 2025)', lines: ['2024: about 415 TWh, 1.5 percent', '2030 base case: about 945 TWh, under 3 percent'] }, right: { label: 'United States (Berkeley Lab, 2024)', lines: ['2023: 4.4 percent, 176 TWh', '2028: 6.7 to 12 percent', 'Driven mainly by AI hardware'] } },
    { file: '05-water', kind: 'split', title: 'Water: the cooling design decides', left: { label: 'Per 100 MW (UC Riverside, modelled)', lines: ['0.5 to 2.5 million gallons a day', 'by climate and cooling design'] }, right: { label: '150 MW, two designs (EPRI)', lines: ['Evaporative chillers: about 2.7 million gallons a day', 'Chip liquid cooling, dry coolers: about 190,000', 'Most facilities do not publish theirs'] } },
    { file: '06-three-piles', kind: 'flow', title: 'Ask which pile a number came from', steps: ['Measured', 'Modelled', 'Unpublished'], foot: 'Judge the building, not the headline: its PUE, cooling design, water source, grid connection.' },
    { file: '07-geometry', kind: 'points', title: 'Where the heat goes: geometry', points: ['Moving heat = surface between hot and cold, in little space, without blocking flow', 'Minimal surfaces (gyroid, Schwarz diamond): most surface for the least material, two connected halves', 'Already tested as 3D-printed heat exchangers; diamond beat gyroid at low flow (2025); alike at matched surface per volume (2024); mostly simulations', 'Not claimed: that it changes a data centre. A hunch, labelled as one.'] },
    { file: '08-recap', kind: 'flow', title: 'Remember', steps: ['Electricity in', 'Computation + heat out', 'Judge the building'], foot: 'Counted, modelled, unpublished: say which. A hunch is said as a hunch.' },
  ],
  'powering-a-data-centre': [
    { file: '01-title', kind: 'title', title: 'Powering a Data Centre: What Has Been Done', subtitle: 'signed with a date, or still a plan; sources on every number' },
    { file: '02-mix', kind: 'split', title: 'Where the power comes from (IEA, 2025)', left: { label: 'Today, what the buildings consume', lines: ['Coal about 30 percent', 'Renewables 27', 'Natural gas 26', 'Nuclear 15', 'United States: gas over 40'] }, right: { label: 'To 2030, base case', lines: ['Renewables: nearly half the growth', 'Gas and coal: over 40 percent of it', 'Nuclear: after 2030, when the first SMRs are expected'] } },
    { file: '03-use-less', kind: 'split', title: '1. Use less per unit of computing', left: { label: 'PUE, total power / computing power', lines: ['Industry average 1.52 (Uptime Institute, 2026)', 'Best fleets 1.09 (Google, 2025)', 'The gap is about a third of the bill'] }, right: { label: 'Public methods', lines: ['Outside air when the weather allows', 'Hot and cold aisles kept apart', 'Liquid to the chip: about 14x less water (EPRI)'] } },
    { file: '04-make-more', kind: 'points', title: '2. Make more: signed, with dates', points: ['Nuclear restart: Three Mile Island Unit 1 as Crane, 835 MW, Microsoft 20-year deal (Sept 2024), due 2028', 'Small modular reactors: Google + Kairos about 500 MW by 2030; Amazon + X-energy 5 GW by 2039, first 320 MW in Washington State; IEA: first SMRs after 2030', 'Geothermal: Google + Fervo 115 MW (Nevada); Meta + Sage 150 MW, first stage 2027', 'Fuel cells: AEP up to 1 GW of Bloom cells (Nov 2024), first 100 MW', 'On-site gas turbines: "bridge power", 5 to 7 years to a grid connection'] },
    { file: '05-grid', kind: 'split', title: '3. Use the grid smarter', left: { label: 'Headroom (Duke University, Feb 2025)', lines: ['76 GW of new load at 0.25 percent curtailment', '98 GW at 0.5; 126 GW at 1', 'Average event about two hours'] }, right: { label: 'Being done (Google, Aug 2025)', lines: ['Agreements with Indiana Michigan Power and TVA', 'Shift or reduce machine-learning work when the grid is strained', 'The flexible part is exactly the AI part'] } },
    { file: '06-heat', kind: 'points', title: '4. Use the heat', points: ['Every watt in comes out as heat', 'Odense: district heating water through the cooling, heat pumps lift it, more than 10,000 homes', 'Stockholm: the heating company buys data-centre heat; a tenth of the city by 2035', 'The limit: low-grade heat does not travel; it needs a district network next door'] },
    { file: '07-seed', kind: 'split', title: '5. Store less: the seed, not the bloom (measured)', left: { label: 'What it is', lines: ['The rule that generates the data, plus the exact residual', 'Lossless, hash-checked; regenerate on read', 'Published: butterflyfx.us/residual-method.html'] }, right: { label: 'Measured, with the limits', lines: ['14.7 to 79x smaller than Brotli + PNG filters on structured fields', 'No win on random data', 'Hand-chosen rules, best-case fields; about 4.5x slower than a local read', 'Not claimed at data-centre scale'] } },
    { file: '08-recap', kind: 'flow', title: 'Remember', steps: ['Use less', 'Make more', 'Grid smarter', 'Use the heat', 'Store less'], foot: 'The done ones have numbers. The planned ones have dates in the future. Keep the piles apart.' },
  ],
  'dimensions-beyond-three': [
    // Ken, 2026-11-22: "just on dimensions"; every step drawn (tools/dimension-figures.cjs): linear, spatial, the view.
    { file: '01-title', kind: 'title', title: 'Dimensions: linear, spatial, and the view that adds one', subtitle: 'point, line, plane, volume, and then the one you make by standing somewhere new' },
    // Ken's pictures (2026-11-22, art/dim-*.png: two 2x2 sheets cut into panels, plus two singles) set each scene;
    // the drawn figure follows on the sentence with the numbers (Ken: "lists are not as good as illustration").
    { file: '02-rule-art', kind: 'picture', image: 'dim-01-rule.png', caption: 'A dimension is a direction at right angles to every direction you already have. Look along one and the other is a point.' },
    { file: '03-point', kind: 'figure', figure: 'point', title: 'A point: a place, no direction' },
    { file: '03b-line', kind: 'figure', figure: 'line', title: 'A line: one direction, length' },
    { file: '03c-fence-art', kind: 'picture', image: 'dim-02-fence.png', caption: 'Three metres of fence, then four at right angles: seven metres of fence. Linear dimensions add.' },
    { file: '03c-width', kind: 'figure', figure: 'width', title: 'Width: a second direction, at right angles' },
    { file: '04-tiles-art', kind: 'picture', image: 'dim-03-tiles.png', caption: 'A plane: a line of widths laid along the length.' },
    { file: '04-plane', kind: 'figure', figure: 'plane', title: 'A plane: a line of widths, length times width' },
    { file: '04b-boxes-art', kind: 'picture', image: 'dim-04-boxes.png', caption: 'A volume: planes stacked, one layer at a time.' },
    { file: '04b-volume', kind: 'figure', figure: 'volume', title: 'A volume: a stack of planes' },
    { file: '04c-fourth-art', kind: 'picture', image: 'dim-05-fourth.png', caption: 'The fourth: a line of whole volumes. Inward like a Russian doll, reflected like facing mirrors, drawn as a tesseract.' },
    { file: '04c-fourth', kind: 'figure', figure: 'fourth', title: 'The fourth: a line of whole volumes' },
    { file: '04d-time-art', kind: 'picture', image: 'dim-05b-time.png', caption: 'Time: a sequence of events, each instant one whole scene. Along itself it adds; as the fourth it multiplies space.' },
    { file: '05-vantage-art', kind: 'picture', image: 'dim-06-vantage.png', caption: 'The same ground from the ground, from a hill, and from orbit. The ground never changed.' },
    { file: '05-vantage', kind: 'figure', figure: 'vantage', title: 'The same ground, from three heights' },
    { file: '05b-car-art', kind: 'picture', image: 'dim-07-car-ladder.png', caption: 'A bolt, a part, a car, a row, a lot, a car park, a block: every whole is one point of the level above.' },
    { file: '05b-car', kind: 'figure', figure: 'car', title: 'The car: every whole is one point of the level above' },
    { file: '06-corner-art', kind: 'picture', image: 'dim-08-corner.png', caption: 'Along the wall there is only forward and back. At the corner, a whole street at right angles.' },
    { file: '06-corner', kind: 'figure', figure: 'corner', title: 'The corner: a new direction at one point' },
    { file: '07-recap-art', kind: 'picture', image: 'dim-09-recap.png', caption: 'A stick, a tiled square, a stack of boxes, a planet: add, multiply, one point up, a view adds one.' },
    { file: '07-recap', kind: 'flow', title: 'Remember', steps: ['Linear: add', 'Spatial: multiply', 'Whole: one point up', 'A view adds one'], foot: 'Point, line, plane, volume, then a line of volumes. Three is not special; it is where most people stop walking.' },
  ],
  // Episode 11: z = xy as geometry-that-holds-data. Ken's four rendered saddle pictures (art/saddle-*.png/.webp)
  // carry the shape itself; drawn figures (tools/shape-figures.cjs) carry the measured results.
  'the-shape-that-holds-data': [
    { file: '01-title', kind: 'title', title: 'The Shape That Holds Data', subtitle: 'how the saddle z = x times y holds information in its shape, not stored on it' },
    { file: '02-saddle', kind: 'picture', image: 'saddle-single.png', caption: 'The multiplication table, lifted so each answer is a height, is a saddle: height equals one coordinate times the other.' },
    { file: '03-rockreal', kind: 'picture', image: 'rock-real.png', caption: 'A real rock: colour, texture, layers, ridges, shape, all data nobody stored. It is the rock.' },
    { file: '03-rock', kind: 'figure', figure: 'rock', title: 'The data is the shape, not stored on it' },
    { file: '03c-rubric', kind: 'figure', figure: 'rubric', title: 'One rule, many kinds of data' },
    { file: '04-cube', kind: 'picture', image: 'saddle-in-cube.webp', caption: 'The same saddle inside a cube. Each face of the cube reads it differently.' },
    { file: '04b-views', kind: 'figure', figure: 'views', title: 'Every face shows something else (measured)' },
    { file: '05-die', kind: 'picture', image: 'saddle-die-net.png', caption: 'The six faces of the die, unfolded: one filled, the rest bow ties pinched differently. Six readings of one shape.' },
    { file: '05-chain', kind: 'picture', image: 'saddle-lattice.png', caption: 'Joined edge to edge like blocks: a shape made of shapes, each one a unit of the one above. The holes are the bow-tie voids.' },
    { file: '06-seed', kind: 'figure', figure: 'seed', title: 'Store the seed, grow the bloom' },
    { file: '06-seedshape', kind: 'picture', image: 'saddle-in-cube.webp', caption: 'The seed: z = x times y gathers two numbers and collapses them to a point.' },
    { file: '06b-bloom', kind: 'picture', image: 'saddle-bloom.png', caption: 'The bloom: z = x divided by y, the same relation run backward, opening the one back into its parts.' },
    { file: '06c-transport', kind: 'figure', figure: 'transport', title: 'The server sends only the residual' },
    { file: '06d-bench', kind: 'figure', figure: 'transportbench', title: 'We built it and ran it (measured)' },
    { file: '07-product', kind: 'figure', figure: 'product', title: 'Ask the shape, do not search it' },
    { file: '08-limits', kind: 'figure', figure: 'limits', title: 'The honest other side' },
    { file: '09-recap', kind: 'flow', title: 'Remember', steps: ['The data is the shape', 'Store the rule', 'Ask, do not search', 'Only where there is geometry'], foot: 'The flat table of numbers is correct, expensive, and mute. The shape answers back.' },
  ],
  // PRIVATE decks (Ken's Handshake workflow tutorials, never published); the key is a path from this series folder.
  '../handshake-workflows/dynamo-task-workflow': [
    { file: '01-title', kind: 'title', title: 'Dynamo: idea to accepted task', subtitle: 'private workflow tutorial for Ken' },
    { file: '02-done', kind: 'points', title: 'What done looks like', points: ['One folder: instruction, task file, one Docker image, your solution, tests', 'Oracle scores 1.0; doing nothing scores under 1.0', 'Five green PR checks; two human reviews', 'Reference agent passes 2 of 5 or fewer (0 of 5 valid is best)'] },
    { file: '03-before-build', kind: 'points', title: 'Before you build', points: ['1. Your domain, a realistic scenario', '2. Three to five coupled decisions, written as a list', '3. A silent-wrong trap in the files; say what, never how', '4. Answer key rebuilt at check time; a global decisive check; deterministic'] },
    { file: '04-proposal', kind: 'points', title: '5. The proposal clears the gate first', points: ['Problem (two sentences)', 'Difficulty source: coupled decisions and the trap', 'Verification plan: files, key rebuilt at check time, global check', 'Novelty, plus the expert time estimate'] },
    { file: '05-build', kind: 'split', title: '6. The build', left: { label: 'Yours alone (scored rule)', lines: ['instruction.md: what, never how; absolute /app paths; under 1,500 tokens; ends with the exact timeout line', 'solve.sh'] }, right: { label: 'May be drafted, you verify', lines: ['environment/Dockerfile: test deps pinned in; no solve, no tests', 'tests/: one test per criterion on observable output; test.sh always writes the reward'] } },
    { file: '06-calibrate', kind: 'flow', title: '7. Calibrate before every PR', steps: ['oracle = 1.0', 'nop < 1.0', 'blank solve < 1.0', 'clean checkout', 'image clean'], foot: 'docker run --rm <image> find / -name solve.sh -o -name test.sh must print nothing' },
    { file: '07-map', kind: 'split', title: '8. The bidirectional map', left: { label: 'Instruction to verifier', lines: ['Every stated requirement points to the test that checks it', 'Stated but unchecked = a hole'] }, right: { label: 'Verifier to instruction', lines: ['Every assertion points to the sentence that stated it', 'Checked but unstated = the classic reject'] } },
    { file: '08-recap', kind: 'flow', title: 'Remember', steps: ['Idea', 'Decisions', 'Trap', 'Check', 'Proposal', 'Build', 'Calibrate', 'Map', 'PR'], foot: 'Next: one seed, its coupled decisions as a numbered list.' },
  ],
  '../handshake-workflows/roadhouse-round-workflow': [
    { file: '01-title', kind: 'title', title: 'Roadhouse: one round', subtitle: 'private workflow tutorial for Ken; no AI during the evaluation itself' },
    { file: '02-done', kind: 'points', title: 'What done looks like', points: ['Two runs: before zip, after zip, exported trajectory, numbered log with screenshots, triggers', 'Comparison: minus 3 to 3 with criteria, plus first-turn preference', 'Each model: summary, five scores with rationales, yes or no, harness score, failure boxes', 'Everything agrees with the uploaded trajectory, by turn number'] },
    { file: '03-run-loop', kind: 'flow', title: 'The run loop (A, then B)', steps: ['Before zip', 'Exact prompt', 'Log + shots', 'After zip', 'Export all', 'Triggers', 'Clean'], foot: 'Export before you clean.' },
    { file: '04-comparison', kind: 'points', title: 'The comparison', points: ['Side by side: minus 3 (favours A) to 3 (favours B); strong values only for clear, substantial differences', 'One rationale: the criteria weighed, how each did, direction and strength', 'First turn only: compare the responses to the first prompt, nothing else'] },
    { file: '05-each-model', kind: 'points', title: 'Each model alone', points: ['Summary across the whole trajectory', 'Correctness: final code and tests, not the harness', 'Behaviour: the intermediate steps', 'Communications; code style (slop?); performance yes or no', 'Harness score: the tool, not the model; failure boxes mild or severe'] },
    { file: '06-checklist', kind: 'points', title: 'Before you submit', points: ['Every statement matches the uploaded trajectory; cite turn numbers', 'Correctness is about code and tests; harness is about the tool', 'Own text per section; boxes agree with the narrative', 'Say where outside evidence lives; nothing addressed to "you"'] },
    { file: '07-recap', kind: 'flow', title: 'Remember', steps: ['Zip', 'Prompt', 'Log', 'Zip', 'Export', 'Clean', 'Write'], foot: 'Next: round folder, planned list, before-state zip. Then the words are yours.' },
  ],
  '../handshake-workflows/watchtower-task-workflow': [
    { file: '01-title', kind: 'title', title: 'Watchtower: one task', subtitle: 'private workflow tutorial for Ken' },
    { file: '02-done', kind: 'points', title: 'What done looks like', points: ['Five fields in Feather: preference (tie allowed), preference (no tie), rate A, rate B, justification', 'All five agree: equal ratings only with Tie; otherwise the preferred one rates higher', 'Justification 50 to 150 words: "I prefer ...", evidence from prompt, criteria and files, worst issue first, no rating labels', 'Submitted in Feather AND Handshake, timer accurate'] },
    { file: '03-claim', kind: 'points', title: 'Claim', points: ['1. Project Visual Agents, the Watchtower batch (check the name)', '2. Stage filter: Review only; approved application only; no unclaiming', '3. Open the matching Handshake task, start the timer, enter the Feather task ID (two different IDs); pause when away'] },
    { file: '04-inspect', kind: 'points', title: 'Inspect', points: ['4. Read the prompt AND the criteria, every element of both', '5. Download both completion files and open them in the real application; a thumbnail is not enough', 'Judge the request, not your taste'] },
    { file: '05-fields', kind: 'split', title: 'The five fields', left: { label: 'Select and rate', lines: ['Preference, tie allowed', 'Preference, no tie', 'Rating for A', 'Rating for B'] }, right: { label: 'Consistency', lines: ['Equal ratings only with Tie', 'Otherwise the preferred completion rates higher', 'The justification says the same thing'] } },
    { file: '06-justification', kind: 'split', title: 'The justification (50 to 150 words)', left: { label: 'Accepted', lines: ['Starts "I prefer Completion B"', 'What the prompt asked', 'How each met it, worst issue first', 'Evidence in the app\'s own terms'] }, right: { label: 'Rejected', lines: ['Repeats rating labels', '"Looks cleaner, more professional"', 'No evidence, no "I prefer"', 'Personal taste'] } },
    { file: '07-submit', kind: 'points', title: 'Submit', points: ['Four checks: files opened in the app; selections and ratings agree; justification explains all; edge-case wording and trackers done', 'Submit in Feather, then Handshake with its fields; confirm the time; stay inside the cap', 'HAI and Feather mismatch: do not recreate or edit; send both IDs to the team'] },
    { file: '08-edge-cases', kind: 'split', title: 'Edge cases: use the exact sentences', left: { label: 'Usable output: evaluate and flag', lines: ['Identical files: Tie, then A, equal ratings; opening sentence from the notes; Yes in column C', 'Screenshots, image app: judge the visible output; opening sentence from the notes; No in column D', 'Not in English: ChatGPT to translate only; Foreign Language tracker, column B'] }, right: { label: 'No viable output: escalate', lines: ['View comments, category Escalation, mark Escalated', 'Screenshots for video or music app', 'Files repeat the references', 'Vagon session recordings or logs', 'A task submitted in an earlier batch'] } },
    { file: '09-recap', kind: 'flow', title: 'Remember', steps: ['Batch', 'Review', 'HAI timer', 'Read both', 'Open both', 'Five fields', 'Submit twice'], foot: 'Next: check the batch, filter to Review, check the app, claim, start the timer with the Feather ID.' },
  ],
  'directing-not-prompting': [
    { file: '01-title', kind: 'title', title: 'Directing, Not Prompting', subtitle: 'specification, one step, verify, test, debug' },
    { file: '01b-director', kind: 'picture', image: 'director.png', caption: 'You direct, one step at a time. The AI types that step. The test says whether it worked.' },
    { file: '02-specification', kind: 'points', title: 'Specification first', points: ['Say what done looks like: input, output, the test', 'One step, then show me', 'Read every change. All of it.'] },
    { file: '03-follow-ups', kind: 'points', title: 'Three follow-ups, every day', points: ['Verify that', 'Run the tests and paste the output', 'What could be wrong with this?'] },
    { file: '04-confidence', kind: 'split', title: 'Confidence is not evidence', left: { label: 'The voice', lines: ['Sounds the same, right or wrong', '"Should work"', '"I have verified"'] }, right: { label: 'The run', lines: ['The only signal that tracks correctness', 'Output on the screen', '7 false failures, 3 wrong calls, 0 reached the code'] } },
    { file: '05-debugging', kind: 'flow', title: 'Debugging, in order', steps: ['Whole error', 'Cause', 'Failing test', 'Fix', 'Run again'], foot: 'A fix without a reproduction is a guess that compiled.' },
    { file: '06-four-habits', kind: 'points', title: 'Four habits', points: ['Commit small, so undo is one command', 'No secrets in prompts', 'New task, new session', 'Tokens per correct answer'] },
    { file: '07-recap', kind: 'flow', title: 'Remember', steps: ['Direct', 'Verify', 'Test', 'Proceed'], foot: 'Trust the run, not the voice.' },
  ],
};

const only = process.argv[2];
for (const [deck, slides] of Object.entries(DECKS)) {
  if (only && deck !== only) continue;
  // Slides sit beside the script (the studio matches cue files by name against the folder it loaded).
  const dir = path.join(__dirname, '..', deck); fs.mkdirSync(dir, { recursive: true });
  for (const s of slides) fs.writeFileSync(path.join(dir, 'slide-' + s.file + '.svg'), KINDS[s.kind](s));
  fs.writeFileSync(path.join(dir, 'slide-00-opener.svg'), opener());
  fs.writeFileSync(path.join(dir, 'slide-00b-ken.svg'), kenCard());
  fs.writeFileSync(path.join(dir, 'slide-99-credits.svg'), credits());
  console.log(`${deck}: ${slides.length} slides -> ${dir}`);
}
