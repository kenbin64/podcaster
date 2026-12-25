'use strict';

// Local-only preview server. Only explicit captured takes may be written to a separate recordings folder.
const fs = require('fs');
const http = require('http');
const path = require('path');
const os = require('os');
const {ProjectLibrary}=require('./assistance/project-library.cjs');

const ROOT = __dirname;
const PORT = Number(process.env.PODCASTER_PREVIEW_PORT || 8123);
const RECORDINGS = path.resolve(process.env.PODCASTER_PROJECTS_DIR || process.env.PODCASTER_RECORDINGS_DIR || path.join(os.homedir(),'Documents','ButterflyFX Media Projects'));
const ffmpeg=process.env.PODCASTER_FFMPEG||path.join(os.homedir(),'AppData','Roaming','Python','Python314','site-packages','imageio_ffmpeg','binaries','ffmpeg-win-x86_64-v7.1.exe');
const library=new ProjectLibrary(RECORDINGS,fs.existsSync(ffmpeg)?ffmpeg:null);
const appRoots={'/music/':path.resolve(ROOT,'..','music-studio'),'/video-editor/':path.resolve(ROOT,'..','video-editor'),'/animation/':path.resolve(ROOT,'..','animation-studio')};
let score=null,scoreBusy=false;try{score=require(path.join(appRoots['/music/'],'agents','score-engine.cjs'));}catch{}
const sameOrigin=req=>["http://127.0.0.1:"+PORT,"http://localhost:"+PORT].includes(req.headers.origin);
let audioRoutes=null;try{const agents=path.join(appRoots['/music/'],'agents');const {createAudioRoutes}=require(path.join(agents,'audio-routes.cjs'));audioRoutes=createAudioRoutes({voice:require(path.join(agents,'voice-engine.cjs')),foley:require(path.join(agents,'foley-library.cjs')),sameOrigin});}catch{}
const sendJSON=(res,status,object)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(object));};
async function readJSON(req){let chunks=[],size=0;for await(const part of req){size+=part.length;if(size>65536)throw Error('Request too large');chunks.push(part);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
const MIME = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.glb':'model/gltf-binary', '.pdf':'application/pdf', '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.wav': 'audio/wav', '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
};

const server = http.createServer((request, response) => {
  // Do not accept remote origins or arbitrary paths. File names are generated here and never overwritten.
  const url = new URL(request.url, 'http://localhost');
  if (!['127.0.0.1:'+PORT,'localhost:'+PORT].includes(request.headers.host)) {response.writeHead(403);response.end();return;}
  if(audioRoutes&&audioRoutes(request,response,url.pathname))return;
  if(!audioRoutes&&(/^\/(voice|foley)\//).test(url.pathname)){sendJSON(response,503,{error:'Local Sound Studio service is not installed'});return;}
  if (request.method === 'POST' && url.pathname === '/savescene') {
    if(!sameOrigin(request)){response.writeHead(403);response.end();return;}
    const mime=request.headers['content-type']||'';const length=Number(request.headers['content-length']);
    if(!/^(video|audio)\/(webm|mp4|wav)(;|$)/i.test(mime)||!Number.isInteger(length)||length<2000||length>512*1024*1024){response.writeHead(413);response.end();return;}
    const ext=mime.match(/\/(webm|mp4|wav)/i)[1].toLowerCase();const category=url.searchParams.get('media')==='audio'?'audio':'video';
    library.saveTake(url.searchParams.get('slug'),category,ext,request,length).then(result=>sendJSON(response,201,result)).catch(e=>sendJSON(response,400,{error:e.message}));return;
  }
  if(url.pathname==='/score/health'&&request.method==='GET'){sendJSON(response,200,score?score.health():{ready:false});return;}
  if(url.pathname==='/score/convert'&&request.method==='POST'){
    if(!sameOrigin(request)||request.headers['x-bfx-score']!=='1'||request.headers['content-type']!=='application/octet-stream'){sendJSON(response,403,{error:'Use the local Music Studio page'});return;}
    if(!score){sendJSON(response,503,{error:'Local score reader not installed'});return;}
    const length=Number(request.headers['content-length']);if(!Number.isInteger(length)||length<1||length>score.max){sendJSON(response,413,{error:'Choose a score under 20 MiB'});return;}
    if(scoreBusy){sendJSON(response,409,{error:'A score is already being read'});return;}scoreBusy=true;
    (async()=>{try{let size=0,parts=[];for await(const chunk of request){size+=chunk.length;if(size>score.max)throw Error('Score too large');parts.push(chunk);}const xml=await score.convert(Buffer.concat(parts),request.headers['x-bfx-score-format']);response.writeHead(200,{'Content-Type':'application/vnd.recordare.musicxml+xml; charset=utf-8','Content-Length':xml.length,'Cache-Control':'no-store'});response.end(xml);}catch(e){sendJSON(response,422,{error:e.message});}finally{scoreBusy=false;}})();return;
  }
  if(url.pathname==='/project-library'&&request.method==='GET'){try{sendJSON(response,200,library.list(url.searchParams.get('project')));}catch(e){sendJSON(response,400,{error:e.message});}return;}
  if(url.pathname==='/project-library/promote'&&request.method==='POST'){if(!sameOrigin(request)){sendJSON(response,403,{error:'Local origin required'});return;}readJSON(request).then(data=>sendJSON(response,200,library.promote(data.project,data.names))).catch(e=>sendJSON(response,400,{error:e.message}));return;}
  if(url.pathname==='/project-library/import'&&request.method==='POST'){if(!sameOrigin(request)){sendJSON(response,403,{error:'Local origin required'});return;}const length=Number(request.headers['content-length']);if(!Number.isInteger(length)||length<1||length>512*1024*1024){sendJSON(response,413,{error:'Invalid file length'});return;}library.importAsset(url.searchParams.get('project'),url.searchParams.get('category'),url.searchParams.get('name'),request,length).then(result=>sendJSON(response,201,result)).catch(e=>sendJSON(response,400,{error:e.message}));return;}
  if(url.pathname==='/project-library/modulate'&&request.method==='POST'){if(!sameOrigin(request)){sendJSON(response,403,{error:'Local origin required'});return;}readJSON(request).then(data=>library.modulate(data.project,data.category,data.name,data.settings)).then(result=>sendJSON(response,201,result)).catch(e=>sendJSON(response,400,{error:e.message}));return;}
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch (_) { response.writeHead(400); response.end(); return; }
  if (pathname === '/') {
    response.writeHead(302, { Location: '/studio.html', 'Cache-Control': 'no-store' }); response.end(); return;
  }
  let file, base=ROOT;
  if(pathname==='/project-library/file'){try{file=library.file(url.searchParams.get('project'),url.searchParams.get('folder'),url.searchParams.get('category'),url.searchParams.get('name'));}catch(e){sendJSON(response,404,{error:'Project file not found'});return;}}
  else {const prefix=Object.keys(appRoots).find(k=>pathname.startsWith(k));if(prefix){base=path.resolve(appRoots[prefix]);pathname='/'+pathname.slice(prefix.length);if(pathname==='/')pathname='/index.html';}file=path.resolve(base,'.'+pathname);if(file!==base&&!file.startsWith(base+path.sep)){response.writeHead(403);response.end();return;}}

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
    if(Object.values(appRoots).some(root=>file===path.resolve(root,'index.html'))){let html=fs.readFileSync(file,'utf8');if(score&&file===path.resolve(appRoots['/music/'],'index.html'))html=html.replace('<head>','<head><script>window.MUSIC_STUDIO_CONFIG={omrMode:"native"};</script>');if(!html.includes('/project-library.js'))html=html.replace('</body>','<script defer src="/project-library.js?v=20261224"></script></body>');headers['Content-Length']=Buffer.byteLength(html);response.writeHead(200,headers);response.end(request.method==='HEAD'?undefined:html);return;}
    response.writeHead(status, headers);
    if (request.method === 'HEAD') { response.end(); return; }
    fs.createReadStream(file, { start, end }).pipe(response);
  });
});

server.listen(PORT, '127.0.0.1', () => console.log(`Podcaster preview: http://127.0.0.1:${PORT}/`));
