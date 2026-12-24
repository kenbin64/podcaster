'use strict';

// Local-only preview server. Only explicit captured takes may be written to a separate recordings folder.
const fs = require('fs');
const http = require('http');
const path = require('path');
const os = require('os');
const {randomUUID} = require('crypto');

const ROOT = __dirname;
const PORT = Number(process.env.PODCASTER_PREVIEW_PORT || 8123);
const RECORDINGS = path.resolve(process.env.PODCASTER_RECORDINGS_DIR || path.join(os.homedir(),'Documents','Podcaster Recordings'));
const MIME = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.wav': 'audio/wav', '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
};

const server = http.createServer((request, response) => {
  // Do not accept remote origins or arbitrary paths. File names are generated here and never overwritten.
  const url = new URL(request.url, 'http://localhost');
  if (request.method === 'POST' && url.pathname === '/savescene') {
    const origin = request.headers.origin;
    if (origin !== 'http://127.0.0.1:'+PORT && origin !== 'http://localhost:'+PORT) {response.writeHead(403);response.end();return;}
    if (!/^(video|audio)\/(webm|mp4)(;|$)/i.test(request.headers['content-type']||'')) {response.writeHead(415);response.end();return;}
    const length=Number(request.headers['content-length']);
    if(!Number.isInteger(length)||length<2000||length>512*1024*1024){response.writeHead(413);response.end();return;}
    const safe=v=>String(v||'take').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,70);
    const name=safe(url.searchParams.get('slug'))+'-scene-'+safe(url.searchParams.get('scene'))+'-take-'+safe(url.searchParams.get('take'))+'-'+randomUUID()+(/mp4/i.test(request.headers['content-type'])?'.mp4':'.webm');
    const target=path.join(RECORDINGS,name);
    fs.mkdir(RECORDINGS,{recursive:true},err=>{
      if(err){response.writeHead(500);response.end();return;}
      const file=fs.createWriteStream(target,{flags:'wx'});
      let bytes=0,failed=false;
      request.on('data',chunk=>{bytes+=chunk.length;if(bytes>length){failed=true;file.destroy();request.destroy();}});
      request.on('aborted',()=>{failed=true;file.destroy();});
      file.on('error',()=>{failed=true;if(!response.headersSent){response.writeHead(500);response.end();}});
      file.on('close',()=>{if(failed||bytes!==length){fs.unlink(target,()=>{});return;}response.writeHead(201,{'Content-Type':'application/json','Cache-Control':'no-store'});response.end(JSON.stringify({path:target,bytes}));});
      request.pipe(file);
    });return;
  }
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
