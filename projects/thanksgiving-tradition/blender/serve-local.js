const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const PROJECT = path.join(ROOT, 'projects', 'thanksgiving-tradition');
const PORT = 8123;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
};
const MEDIA = /\.(png|jpe?g|webp|svg|mp4|webm|wav)$/i;

function inside(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function listProject(dir) {
  let script = null;
  let scriptName = null;
  const assets = [];
  function walk(folder) {
    for (const ent of fs.readdirSync(folder, { withFileTypes: true })) {
      const full = path.join(folder, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (/\.cuescript\.txt$/i.test(ent.name) && !/\.prev\./i.test(ent.name)) {
        if (!script) {
          script = fs.readFileSync(full, 'utf8');
          scriptName = ent.name;
        }
      } else if (MEDIA.test(ent.name)) {
        assets.push({ name: ent.name, path: full });
      }
    }
  }
  walk(dir);
  return { folder: dir, scriptName, script, assets };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (req.method === 'POST' && url.pathname === '/save-score') {
    const chunks = [];
    let length = 0;
    req.on('data', chunk => {
      length += chunk.length;
      if (length > 30000000) req.destroy();
      else chunks.push(chunk);
    });
    req.on('end', () => {
      const data = Buffer.concat(chunks);
      if (data.length < 44 || data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WAVE') {
        res.writeHead(400);
        return res.end('Expected a WAV soundtrack');
      }
      const output = path.join(PROJECT, 'assets', 'thanksgiving-score.wav');
      fs.writeFileSync(output, data);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ path: output, bytes: data.length }));
    });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/readproject') {
    const dir = path.resolve(ROOT, url.searchParams.get('path') || '');
    if (!inside(ROOT, dir) || !fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      res.writeHead(403);
      return res.end('Project folder is outside this local workspace.');
    }
    try {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(listProject(dir)));
    } catch (error) {
      res.writeHead(500);
      return res.end(error.message);
    }
  }
  if (req.method === 'GET' && url.pathname === '/projectfile') {
    const file = path.resolve(url.searchParams.get('path') || '');
    if (!inside(ROOT, file) || !MEDIA.test(file)) {
      res.writeHead(403);
      return res.end('forbidden');
    }
    if (!fs.existsSync(file)) {
      res.writeHead(404);
      return res.end('not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
    return;
  }
  const relative = decodeURIComponent(url.pathname === '/' ? '/studio.html' : url.pathname);
  const file = path.resolve(ROOT, '.' + relative);
  if (!inside(ROOT, file)) {
    res.writeHead(403);
    return res.end('forbidden');
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404);
      return res.end('not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Podcaster local preview at http://127.0.0.1:' + PORT + '/studio.html');
});
