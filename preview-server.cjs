'use strict';

// Local-only read-only preview server for the Podcaster web app.
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PODCASTER_PREVIEW_PORT || 8123);
const MIME = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.wav': 'audio/wav', '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
};

const server = http.createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch (_) { response.writeHead(400); response.end(); return; }
  if (pathname === '/') {
    response.writeHead(302, { Location: '/studio.html', 'Cache-Control': 'no-store' }); response.end(); return;
  }
  const file = path.resolve(ROOT, '.' + pathname);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { response.writeHead(403); response.end(); return; }
  fs.stat(file, (statError, stat) => {
    if (statError || !stat.isFile()) { response.writeHead(404); response.end(); return; }
    const headers = {
      'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store',
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    };
    const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
    let start = 0, end = stat.size - 1, status = 200;
    if (match) {
      if (!match[1] && !match[2]) { response.writeHead(416); response.end(); return; }
      if (!match[1]) { const suffix = Number(match[2]); start = Math.max(0, stat.size - suffix); }
      else { start = Number(match[1]); if (match[2]) end = Math.min(Number(match[2]), end); }
      if (start >= stat.size || end < start) { response.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); response.end(); return; }
      status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    }
    headers['Content-Length'] = end - start + 1;
    response.writeHead(status, headers);
    if (request.method === 'HEAD') { response.end(); return; }
    fs.createReadStream(file, { start, end }).pipe(response);
  });
});

server.listen(PORT, '127.0.0.1', () => console.log(`Podcaster preview: http://127.0.0.1:${PORT}/`));
