'use strict';
// ButterflyFx Podcast Creator desktop shell. A thin local-only Electron wrapper around studio.html.
// It serves the app from a tiny loopback HTTP server (127.0.0.1) rather than file://, because the
// on-device segmentation model loads its wasm/model via fetch(), which the browser blocks on file://
// but allows on http://localhost. Nothing is exposed off this machine: the server binds to 127.0.0.1
// only. Camera/mic are auto-granted to our own content.
const { app, BrowserWindow, session, powerSaveBlocker, dialog, shell, safeStorage } = require('electron');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { randomUUID } = require('crypto');
const { voiceCast } = require('./voicecast');

const ROOT = path.join(__dirname, '..');           // the app folder (studio.html, vendor/, assets/)
const RECDIR = path.join(ROOT, 'recordings');      // recorded scenes land here: recordings/<episode>/scene-NN/take-M.webm
const TTSDIR = path.join(ROOT, 'tts');             // local open-source voiceover: tts/piper/piper(.exe) + tts/voices/*.onnx
const AIVID_DIR = path.join(ROOT, 'exports', 'ai-video');
const aiVideoJobs = new Map();
const RUNWAY_MODELS = { 'gen4.5': 0.12, 'kling_4_flash': 0.094 };
function _runwayKeyPath() { return path.join(app.getPath('userData'), 'runway-api-key.bin'); }
function _runwayKey() {
  if (process.env.RUNWAYML_API_SECRET) return process.env.RUNWAYML_API_SECRET;
  try { if (safeStorage.isEncryptionAvailable()) return safeStorage.decryptString(fs.readFileSync(_runwayKeyPath())); } catch (_) {}
  return '';
}
function _slugify(s) { return String(s || 'episode').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'episode'; }
function _piperBin() { for (const p of [path.join(TTSDIR, 'piper', 'piper.exe'), path.join(TTSDIR, 'piper', 'piper')]) { try { if (fs.existsSync(p)) return p; } catch (e) {} } return null; }
function _piperVoice() { try { const vd = path.join(TTSDIR, 'voices'); const f = fs.readdirSync(vd).find((n) => /\.onnx$/i.test(n)); return f ? path.join(vd, f) : null; } catch (e) { return null; } }
function _piperVoicePath(name) { try { const vd = path.join(TTSDIR, 'voices'); if (name) { const p = path.join(vd, path.basename(name)); if (fs.existsSync(p) && /\.onnx$/i.test(p)) return p; } const f = fs.readdirSync(vd).find((n) => /\.onnx$/i.test(n)); return f ? path.join(vd, f) : null; } catch (e) { return null; } }
// Proxy to a LOCAL Stable Diffusion HTTP API (Automatic1111 / Forge on 127.0.0.1:7860). Free, open source,
// on-device; nothing leaves the machine. Returns {ok:false,error} cleanly when it is not running.
function _sdReq(pathname, method, payload, res, transform) {
  const data = payload ? JSON.stringify(payload) : null;
  const r = http.request({ hostname: '127.0.0.1', port: 7860, path: pathname, method, headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} }, (o) => {
    let b = ''; o.on('data', (c) => (b += c)); o.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); try { res.end(JSON.stringify(transform ? transform(JSON.parse(b)) : JSON.parse(b))); } catch (e) { res.end(JSON.stringify({ ok: false, error: 'bad response' })); } });
  });
  r.on('error', (e) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: e.code })); });
  if (data) r.write(data); r.end();
}
// Is a local video backend (ComfyUI, the de-facto runner for LTX-Video / CogVideoX / SVD) up on 8188?
function _comfyProbe(res) { const r = http.request({ hostname: '127.0.0.1', port: 8188, path: '/system_stats', method: 'GET' }, (o) => { let b = ''; o.on('data', (c) => (b += c)); o.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: o.statusCode === 200 })); }); }); r.on('error', (e) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: e.code })); }); r.end(); }
function _blenderExe() {
  const candidates = [process.env.BLENDER_PATH].filter(Boolean);
  if (process.platform === 'win32') for (const version of ['5.0', '4.5', '4.4', '4.3', '4.2']) candidates.push(path.join('C:\\Program Files\\Blender Foundation', 'Blender ' + version, 'blender.exe'));
  else if (process.platform === 'darwin') candidates.push('/Applications/Blender.app/Contents/MacOS/Blender');
  else candidates.push('/usr/bin/blender', '/usr/local/bin/blender');
  return candidates.find((p) => { try { return fs.statSync(p).isFile(); } catch (_) { return false; } }) || null;
}
function _sendJson(res, status, body) { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); }
function _readJson(req, limit) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0, tooLarge = false;
    req.on('data', (part) => { size += part.length; if (size > limit) { tooLarge = true; return; } parts.push(part); });
    req.on('error', reject);
    req.on('end', () => {
      if (tooLarge) return reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
      try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); }
      catch (_) { reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 })); }
    });
  });
}
function _runwayApi(method, route, payload) {
  const key = _runwayKey();
  if (!key) return Promise.reject(Object.assign(new Error('Runway API key is not configured on this computer.'), { status: 503 }));
  const data = payload == null ? '' : JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const request = https.request({ hostname: 'api.dev.runwayml.com', path: route, method,
      headers: { Authorization: 'Bearer ' + key, 'X-Runway-Version': '2024-11-06', ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}) } }, (response) => {
      const chunks = []; let size = 0;
      response.on('data', (chunk) => { size += chunk.length; if (size <= 3_000_000) chunks.push(chunk); });
      response.on('end', () => {
        let result = {}; try { result = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (_) {}
        if (size > 3_000_000) return reject(new Error('Runway response was unexpectedly large.'));
        if (response.statusCode < 200 || response.statusCode >= 300) return reject(Object.assign(new Error(result.error || result.message || ('Runway returned HTTP ' + response.statusCode)), { status: response.statusCode || 502 }));
        resolve(result);
      });
    });
    request.on('error', reject); request.setTimeout(45000, () => request.destroy(new Error('Runway request timed out.')));
    if (data) request.write(data); request.end();
  });
}
async function _saveRunwayOutput(url, taskId) {
  const output = new URL(url);
  if (output.protocol !== 'https:') throw new Error('Runway returned an invalid output URL.');
  const response = await fetch(output);
  if (!response.ok) throw new Error('Could not download the completed Runway clip.');
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 300_000_000) throw new Error('The generated clip is empty or too large to import.');
  await fs.promises.mkdir(AIVID_DIR, { recursive: true });
  const filename = 'runway-' + taskId + '.mp4';
  await fs.promises.writeFile(path.join(AIVID_DIR, filename), bytes);
  return filename;
}
const BASE_PORT = 8123;
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.bmp': 'image/bmp', '.svg': 'image/svg+xml',
  '.webm': 'video/webm', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v', '.ogv': 'video/ogg',
  '.txt': 'text/plain', '.md': 'text/markdown',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.aac': 'audio/aac', '.flac': 'audio/flac',
  '.wasm': 'application/wasm', '.data': 'application/octet-stream',
  '.tflite': 'application/octet-stream', '.binarypb': 'application/octet-stream', '.blend': 'application/octet-stream',
};
const MEDIA_RE = /\.(png|jpe?g|gif|webp|bmp|svg|webm|mp4|mov|m4v|ogv)$/i;

// Read an episode folder (or any folder): walk it, pick the cue script (a *.cuescript.txt that is not a
// .prev backup, else any non-readme .txt/.md), and list every image/clip in it (including an assets/
// subfolder). Returns paths so the page can load each asset by its absolute path via /projectfile.
function listProject(dir) {
  let script = null, scriptName = null; const assets = [];
  function walk(d) {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const ent of entries) {
      const full = path.join(d, ent.name);
      if (ent.isDirectory()) { walk(full); continue; }
      if (/\.cuescript\.txt$/i.test(ent.name) && !/\.prev\./i.test(ent.name)) {
        if (!script) { try { script = fs.readFileSync(full, 'utf8'); scriptName = ent.name; } catch (e) {} }
      } else if (MEDIA_RE.test(ent.name)) {
        assets.push({ name: ent.name, path: full });
      }
    }
  }
  walk(dir);
  if (!script) {                                   // fallback: a plain .txt/.md script that is not a doc
    try {
      const flat = fs.readdirSync(dir);
      const cand = flat.find((n) => /\.(txt|md)$/i.test(n) && !/readme|assets/i.test(n) && !/\.prev\./i.test(n));
      if (cand) { script = fs.readFileSync(path.join(dir, cand), 'utf8'); scriptName = cand; }
    } catch (e) {}
  }
  return { folder: dir, scriptName, script, assets };
}

let activePort = BASE_PORT;

// Proxy a Director request to a LOCAL model (Ollama on 127.0.0.1:11434) so dialog rewriting stays private,
// nothing leaves the machine, and the renderer dodges CORS. Returns { text } or a clear error if no model.
function callLocalModel(body, res) {
  let payload; try { payload = JSON.parse(body || '{}'); } catch (_) { payload = {}; }
  const data = JSON.stringify({ model: payload.model || 'llama3.2', prompt: payload.prompt || '', stream: false });
  const r = http.request({ hostname: '127.0.0.1', port: 11434, path: '/api/generate', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, (orsp) => {
    let buf = ''; orsp.on('data', (c) => (buf += c)); orsp.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      try { const j = JSON.parse(buf); res.end(JSON.stringify({ text: (j.response || '').trim() })); }
      catch (e) { res.end(JSON.stringify({ text: '', error: 'model returned an unexpected response' })); }
    });
  });
  r.on('error', (e) => { res.writeHead(503, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'no local model reachable (' + e.code + '). Start Ollama and pull a model.' })); });
  r.write(data); r.end();
}

function requestHandler(req, res) {
  const u = new URL(req.url || '/', 'http://127.0.0.1');
  const rel = decodeURIComponent(u.pathname);

  if (req.method === 'POST' && rel === '/director') {   // Director -> local model (private dialog rewrite)
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 300000) req.destroy(); });
    req.on('end', () => callLocalModel(body, res));
    return;
  }

  if (rel === '/ai-video/status') {
    const runwayKeySource = process.env.RUNWAYML_API_SECRET ? 'environment' : (_runwayKey() ? 'saved' : 'none');
    return _sendJson(res, 200, { blender: !!_blenderExe(), runway: runwayKeySource !== 'none', runwayKeySource });
  }
  if (rel === '/runway/key' && req.method === 'POST') {
    (async () => {
      try {
        if (process.env.RUNWAYML_API_SECRET) return _sendJson(res, 409, { error: 'The environment key takes priority. Remove RUNWAYML_API_SECRET before saving a different key here.' });
        if (!safeStorage.isEncryptionAvailable()) return _sendJson(res, 503, { error: 'Secure desktop storage is unavailable, so the key was not saved.' });
        const config = await _readJson(req, 8000), key = String(config.key || '').trim();
        if (key.length < 8 || key.length > 2048 || /[\r\n]/.test(key)) return _sendJson(res, 400, { error: 'Enter a valid Runway API key.' });
        await fs.promises.mkdir(app.getPath('userData'), { recursive: true });
        await fs.promises.writeFile(_runwayKeyPath(), safeStorage.encryptString(key));
        _sendJson(res, 200, { ok: true });
      } catch (error) { _sendJson(res, error.status || 500, { error: error.message || 'Could not save the Runway key securely.' }); }
    })();
    return;
  }
  if (rel === '/runway/key' && req.method === 'DELETE') {
    return fs.promises.unlink(_runwayKeyPath()).then(() => _sendJson(res, 200, { ok: true, activeEnvironmentKey: !!process.env.RUNWAYML_API_SECRET })).catch((error) => {
      if (error.code === 'ENOENT') return _sendJson(res, 200, { ok: true, activeEnvironmentKey: !!process.env.RUNWAYML_API_SECRET });
      return _sendJson(res, 500, { error: 'Could not remove the saved Runway key.' });
    });
  }
  if (rel === '/blender/render' && req.method === 'POST') {
    (async () => {
      let job;
      try {
        const config = await _readJson(req, 8_000_000), executable = _blenderExe();
        if (!executable) return _sendJson(res, 503, { error: 'Blender was not found. Set BLENDER_PATH to blender.exe, then restart Podcast Creator.' });
        if ([...aiVideoJobs.values()].some((j) => j.provider === 'blender' && (j.status === 'RUNNING' || j.status === 'QUEUED'))) return _sendJson(res, 409, { error: 'Blender is already rendering another clip. Wait for it to finish.' });
        const prompt = String(config.prompt || '').trim().slice(0, 1200);
        if (!prompt) return _sendJson(res, 400, { error: 'Describe the scene first.' });
        const id = randomUUID(), seconds = Math.max(3, Math.min(10, parseInt(config.seconds, 10) || 5));
        await fs.promises.mkdir(AIVID_DIR, { recursive: true });
        let imagePath = '';
        if (config.imageData) {
          const match = /^data:image\/(png|jpeg|webp);base64,([a-z0-9+/=]+)$/i.exec(String(config.imageData));
          if (!match) return _sendJson(res, 400, { error: 'Use a PNG, JPEG, or WebP still image.' });
          const imageBytes = Buffer.from(match[2], 'base64');
          if (imageBytes.length > 5_000_000) return _sendJson(res, 413, { error: 'The still image must be 5 MB or smaller.' });
          const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
          imagePath = path.join(AIVID_DIR, 'blender-' + id + '-source.' + ext);
          await fs.promises.writeFile(imagePath, imageBytes);
        }
        const videoName = 'blender-' + id + '.mp4', blendName = 'blender-' + id + '.blend';
        const configPath = path.join(AIVID_DIR, 'blender-' + id + '.json');
        const ratios = { '1280:720': [1280, 720], '720:1280': [720, 1280], '960:960': [960, 960] };
        const renderConfig = {
          prompt, title: String(config.title || '').trim().slice(0, 64), subtitle: String(config.subtitle || '').trim().slice(0, 72),
          seconds, palette: ['cinematic', 'warm', 'nature', 'mono', 'playful'].includes(config.palette) ? config.palette : 'cinematic',
          shape: ['sphere', 'cube', 'torus', 'cone'].includes(config.shape) ? config.shape : 'sphere',
          ratio: Object.hasOwn(ratios, config.ratio) ? config.ratio : '1280:720', imagePath,
          videoPath: path.join(AIVID_DIR, videoName), blendPath: path.join(AIVID_DIR, blendName),
        };
        await fs.promises.writeFile(configPath, JSON.stringify(renderConfig), 'utf8');
        const scriptPath = path.join(ROOT, 'tools', 'blender', 'ai_motion_graphic.py');
        if (!fs.existsSync(scriptPath)) throw new Error('The Blender animation script is missing.');
        job = { id, provider: 'blender', status: 'RUNNING', createdAt: Date.now(), progress: 'Rendering an editable Blender scene and MP4…', videoName, blendName, configPath, imagePath };
        aiVideoJobs.set(id, job);
        const child = spawn(executable, ['--background', '--python', scriptPath, '--', configPath], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
        job.child = child;
        let log = '';
        const collect = (chunk) => { log = (log + chunk.toString()).slice(-8000); };
        child.stdout.on('data', collect); child.stderr.on('data', collect);
        const timeout = setTimeout(() => { if (job.status === 'RUNNING') { job.progress = 'Stopping Blender after the 15 minute render limit.'; child.kill(); } }, 900_000);
        child.on('error', (error) => { clearTimeout(timeout); job.status = 'FAILED'; job.error = 'Could not start Blender: ' + error.message; });
        child.on('close', async (code) => {
          clearTimeout(timeout);
          try { await fs.promises.unlink(configPath); } catch (_) {}
          if (imagePath) { try { await fs.promises.unlink(imagePath); } catch (_) {} }
          if (job.status === 'FAILED') return;
          if (code === 0 && fs.existsSync(path.join(AIVID_DIR, videoName)) && fs.existsSync(path.join(AIVID_DIR, blendName))) {
            job.status = 'SUCCEEDED'; job.progress = 'Ready to add to the timeline.'; job.videoUrl = '/generated/' + videoName; job.blendUrl = '/generated/' + blendName;
          } else {
            job.status = 'FAILED'; job.error = (log.match(/(?:Error|Exception|failed).*/i) || [])[0] || ('Blender exited with code ' + code + '.');
          }
          delete job.child; delete job.configPath; delete job.imagePath;
        });
        _sendJson(res, 202, { id, status: job.status, progress: job.progress });
      } catch (error) {
        _sendJson(res, error.status || 500, { error: error.message || 'Could not start the Blender render.' });
      }
    })();
    return;
  }
  if (rel === '/blender/job' && req.method === 'GET') {
    const id = u.searchParams.get('id') || '', job = aiVideoJobs.get(id);
    if (!job || job.provider !== 'blender') return _sendJson(res, 404, { error: 'Blender render not found.' });
    return _sendJson(res, 200, { id, status: job.status, progress: job.progress, videoUrl: job.videoUrl, blendUrl: job.blendUrl, error: job.error });
  }
  if (rel === '/runway/generate' && req.method === 'POST') {
    (async () => {
      try {
        const config = await _readJson(req, 8_000_000);
        const prompt = String(config.prompt || '').trim().slice(0, 1000), model = String(config.model || 'gen4.5');
        if (!prompt) return _sendJson(res, 400, { error: 'Describe the scene first.' });
        if (!Object.hasOwn(RUNWAY_MODELS, model)) return _sendJson(res, 400, { error: 'Choose one of the supported Runway models.' });
        const duration = Math.max(5, Math.min(10, parseInt(config.seconds, 10) || 5));
        let ratio = ['1280:720', '720:1280', '960:960'].includes(config.ratio) ? config.ratio : '1280:720';
        const hasImage = !!config.imageData || config.hasImage === true;
        if (model === 'gen4.5' && ratio === '960:960' && !hasImage) return _sendJson(res, 400, { error: 'Runway Gen-4.5 needs an image to make a square clip. Choose a landscape or portrait frame, or use an image.' });
        if (model === 'kling_4_flash' && hasImage) ratio = 'auto_720p'; // Kling keeps the first-frame image's aspect ratio.
        const estimatedUsd = Math.round(RUNWAY_MODELS[model] * duration * 100) / 100;
        if (config.confirmedPaid !== true) return _sendJson(res, 402, { error: 'This generation uses paid Runway credits.', estimatedUsd, model, seconds: duration });
        const payload = { model, promptText: prompt, ratio, duration };
        let route = '/v1/text_to_video';
        if (config.imageData) {
          const dataUri = String(config.imageData);
          if (!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(dataUri) || dataUri.length > 5_100_000) return _sendJson(res, 400, { error: 'Use a PNG, JPEG, or WebP still image no larger than 3.7 MB for Runway.' });
          payload.promptImage = [{ uri: dataUri, position: 'first' }]; route = '/v1/image_to_video';
        }
        const task = await _runwayApi('POST', route, payload);
        if (!task.id) return _sendJson(res, 502, { error: 'Runway did not return a task ID.' });
        aiVideoJobs.set(task.id, { id: task.id, provider: 'runway', status: task.status || 'PENDING', createdAt: Date.now(), lastPoll: 0, estimatedCost: task.estimatedCost, model, estimatedUsd });
        return _sendJson(res, 202, { id: task.id, status: task.status || 'PENDING', estimatedCost: task.estimatedCost, estimatedUsd, model });
      } catch (error) {
        _sendJson(res, error.status || 502, { error: error.message || 'Runway generation could not start.' });
      }
    })();
    return;
  }
  if (rel === '/runway/job' && req.method === 'GET') {
    (async () => {
      const id = u.searchParams.get('id') || '', job = aiVideoJobs.get(id);
      if (!job || job.provider !== 'runway') return _sendJson(res, 404, { error: 'Runway task not found.' });
      if (job.status === 'SUCCEEDED' || job.status === 'FAILED' || Date.now() - job.lastPoll < 5000) return _sendJson(res, 200, { id, status: job.status, videoUrl: job.videoUrl, error: job.error, estimatedUsd: job.estimatedUsd });
      job.lastPoll = Date.now();
      try {
        const task = await _runwayApi('GET', '/v1/tasks/' + encodeURIComponent(id));
        job.status = task.status || job.status;
        if (job.status === 'SUCCEEDED' && Array.isArray(task.output) && task.output[0]) {
          job.progress = 'Downloading the generated clip to this computer…';
          job.videoName = await _saveRunwayOutput(task.output[0], id);
          job.videoUrl = '/generated/' + job.videoName;
        } else if (job.status === 'FAILED' || job.status === 'CANCELED') {
          job.error = task.failure || task.failureCode || ('Runway task ' + job.status.toLowerCase() + '.');
        }
        return _sendJson(res, 200, { id, status: job.status, progress: job.progress, videoUrl: job.videoUrl, error: job.error, estimatedUsd: job.estimatedUsd });
      } catch (error) {
        return _sendJson(res, error.status || 502, { id, status: job.status, error: error.message || 'Could not check the Runway task.' });
      }
    })();
    return;
  }

  if (req.method === 'POST' && rel === '/savescene') {  // write a recorded take to recordings/<slug>/scene-NN/take-M.webm
    const slug = _slugify(u.searchParams.get('slug'));
    const scene = String(parseInt(u.searchParams.get('scene'), 10) || 1).padStart(2, '0');
    const take = parseInt(u.searchParams.get('take'), 10) || 1;
    const dir = path.join(RECDIR, slug, 'scene-' + scene);
    const chunks = []; req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try { fs.mkdirSync(dir, { recursive: true }); const fp = path.join(dir, 'take-' + take + '.webm'); fs.writeFileSync(fp, Buffer.concat(chunks)); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ path: fp })); }
      catch (e) { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: e.message })); }
    });
    return;
  }
  if (req.method === 'POST' && rel === '/savevideo') {    // write the finished video to exports/ and reveal it in the file manager (no fragile dialog)
    const parts = []; req.on('data', (c) => parts.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(parts);
      if (!buf.length) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'empty' })); }
      const name = (u.searchParams.get('name') || 'episode.webm').replace(/[^a-z0-9._-]+/gi, '-');
      const outDir = path.join(ROOT, 'exports');
      try {
        fs.mkdirSync(outDir, { recursive: true });
        const fp = path.join(outDir, name);
        fs.writeFileSync(fp, buf);
        try { shell.showItemInFolder(fp); } catch (_) {}   // pop the folder open so the user can see the file
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ path: fp }));
      } catch (e) { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: e.message })); }
    });
    return;
  }
  if (req.method === 'POST' && rel === '/deletetake') {   // delete one take file from disk (only within RECDIR)
    const fp = path.normalize(u.searchParams.get('path') || '');
    if (fp.startsWith(RECDIR) && /\.webm$/i.test(fp)) { try { fs.unlinkSync(fp); } catch (e) {} res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: true })); }
    res.writeHead(403, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'forbidden' }));
  }
  if (rel === '/ttsstatus') {                           // is a local open-source voice (Piper) installed?
    const bin = _piperBin(), voice = _piperVoice(); let voices = [];
    try { voices = fs.readdirSync(path.join(TTSDIR, 'voices')).filter((n) => /\.onnx$/i.test(n)); } catch (e) {}
    res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: !!(bin && voice), engine: 'piper', bin: !!bin, voices }));
  }
  if (req.method === 'POST' && rel === '/tts') {        // text -> a private voiceover .wav, generated locally by Piper
    const bin = _piperBin();
    if (!bin || !_piperVoice()) { res.writeHead(503, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'No local voice yet. Run tts/get-voice.ps1 once (or put Piper in tts/piper/ and a voice .onnx in tts/voices/). Both free, open source.' })); }
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 200000) req.destroy(); });
    req.on('end', () => {
      let pj = {}; try { pj = JSON.parse(body || '{}'); } catch (e) {}
      const text = String(pj.text || ''), voice = _piperVoicePath(pj.voice);
      if (!text.trim() || !voice) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'no text or no voice installed' })); }
      const out = path.join(TTSDIR, 'vo-' + Date.now() + '.wav'); let err = '';
      let p; try { p = spawn(bin, ['--model', voice, '--output_file', out]); } catch (e) { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'could not start Piper' })); }
      p.stderr.on('data', (d) => { err += d; });
      p.on('error', (e) => { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'piper error: ' + e.code })); });
      p.on('close', () => {
        fs.readFile(out, (e, buf) => {
          try { fs.unlinkSync(out); } catch (_) {}
          if (e || !buf || !buf.length) { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'no audio produced. ' + err.slice(0, 200) })); }
          res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': buf.length }); res.end(buf);
        });
      });
      try { p.stdin.write(text); p.stdin.end(); } catch (e) {}
    });
    return;
  }
  if (req.method === 'POST' && rel === '/voicecast') {  // voice every character line of the script into <episode>/voices/
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 500000) req.destroy(); });
    req.on('end', async () => {
      let pj = {}; try { pj = JSON.parse(body || '{}'); } catch (e) {}
      res.setHeader('Content-Type', 'application/json');
      if (!pj.folder) { res.writeHead(400); return res.end(JSON.stringify({ error: 'Load the episode folder first, so the voices have somewhere to go.' })); }
      try {
        const folder = path.resolve(__dirname, '..', pj.folder);
        const manifest = await voiceCast(folder, pj.script, { ttsDir: TTSDIR, piperBin: _piperBin() });
        res.writeHead(200); res.end(JSON.stringify(manifest));
      } catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: e.message })); }
    });
    return;
  }
  if (rel === '/imgstatus') {                           // is a local image model (Stable Diffusion / A1111 / Forge) up?
    return _sdReq('/sdapi/v1/sd-models', 'GET', null, res, (j) => ({ ok: Array.isArray(j), models: (Array.isArray(j) ? j.map((m) => m.model_name || m.title) : []) }));
  }
  if (req.method === 'POST' && rel === '/txt2img') {    // prompt -> a PNG (base64), generated locally
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 20000) req.destroy(); });
    req.on('end', () => {
      let p = {}; try { p = JSON.parse(body || '{}'); } catch (e) {}
      const payload = { prompt: p.prompt || '', negative_prompt: p.negative || 'text, watermark, blurry, lowres', steps: p.steps || 22, width: p.width || 768, height: p.height || 432, cfg_scale: 6.5 };
      _sdReq('/sdapi/v1/txt2img', 'POST', payload, res, (j) => ({ image: (j.images && j.images[0]) || null, error: (j.images ? null : 'no image returned') }));
    });
    return;
  }
  if (rel === '/vidstatus') { return _comfyProbe(res); } // is a local video backend (ComfyUI) running?
  if (req.method === 'POST' && (rel === '/txt2vid' || rel === '/img2vid')) {   // scaffolded: drain body, return honest guidance
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 15000000) req.destroy(); });
    req.on('end', () => { res.writeHead(501, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'Local video generation needs ComfyUI + an LTX-Video workflow set up (see video/README.md). The studio is wired to call it once that is in place.' })); });
    return;
  }
  if (rel === '/modelstatus') {                         // is a local model (Ollama) up? which models are pulled?
    const r2 = http.request({ hostname: '127.0.0.1', port: 11434, path: '/api/tags', method: 'GET' }, (orsp) => {
      let buf = ''; orsp.on('data', (c) => (buf += c)); orsp.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        try { const j = JSON.parse(buf); res.end(JSON.stringify({ ok: true, models: (j.models || []).map((mm) => mm.name) })); }
        catch (e) { res.end(JSON.stringify({ ok: false, error: 'bad response' })); }
      });
    });
    r2.on('error', (e) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: e.code })); });
    r2.end(); return;
  }
  if (rel === '/listscenes') {                          // list the saved scene folders + their takes
    const slug = _slugify(u.searchParams.get('slug')), base = path.join(RECDIR, slug), out = { slug: slug, base: base, scenes: [] };
    try { fs.readdirSync(base).filter((n) => /^scene-\d+/.test(n)).sort().forEach((sd) => { const tk = fs.readdirSync(path.join(base, sd)).filter((n) => /\.webm$/i.test(n)).sort(); out.scenes.push({ scene: sd, takes: tk.map((t) => ({ name: t, path: path.join(base, sd, t) })) }); }); } catch (e) {}
    res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(out)); return;
  }

  // API: read a project folder by its typed path and return script text + asset list (desktop only).
  if (rel === '/readproject') {
    const dir = u.searchParams.get('path') || '';
    if (!dir) { res.writeHead(400); return res.end('no path'); }
    try {
      const data = listProject(path.resolve(__dirname, '..', dir));   // a relative folder is read from the app's own folder
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(data));
    } catch (e) { res.writeHead(500); return res.end('read error: ' + e.message); }
  }
  // API: serve a single asset file by its absolute path (media/text only), so a typed-path project can
  // load its graphics. Loopback-only server, and limited to media/text extensions.
  if (rel === '/projectfile') {
    const fp = path.normalize(u.searchParams.get('path') || '');
    if (!MEDIA_RE.test(fp) && !/\.(txt|md|json|wav|mp3|m4a|ogg|flac)$/i.test(fp)) { res.writeHead(403); return res.end('forbidden'); }
    return fs.readFile(fp, (err, buf) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
      res.end(buf);
    });
  }

  if (rel.startsWith('/generated/')) {
    const name = path.basename(rel.slice('/generated/'.length));
    if (!/^(?:blender|runway)-[0-9a-f-]+\.(?:mp4|blend)$/i.test(name)) { res.writeHead(403); return res.end('forbidden'); }
    const fp = path.join(AIVID_DIR, name);
    return fs.stat(fp, (error, stat) => {
      if (error || !stat.isFile()) { res.writeHead(404); return res.end('not found'); }
      const type = MIME[path.extname(name).toLowerCase()] || 'application/octet-stream';
      const range = /\.mp4$/i.test(name) && /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
      if (range) {
        const start = range[1] ? Number(range[1]) : Math.max(0, stat.size - Number(range[2] || 0));
        const end = range[2] ? Math.min(stat.size - 1, Number(range[2])) : stat.size - 1;
        if (start > end || start >= stat.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size }); return res.end(); }
        res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + start + '-' + end + '/' + stat.size, 'Content-Length': end - start + 1, 'Cache-Control': 'no-store' });
        return fs.createReadStream(fp, { start, end }).pipe(res);
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
      fs.createReadStream(fp).pipe(res);
    });
  }

  // Static: serve the app's own files from ROOT (no path escape).
  let staticRel = rel === '/' ? '/studio.html' : rel;
  const fp = path.normalize(path.join(ROOT, staticRel));
  if (!fp.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(fp, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    // NEVER let Chromium cache the app's own files, or it serves a stale studio.html across restarts and
    // edits silently never appear. Always read fresh from disk.
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store, no-cache, must-revalidate', 'Pragma': 'no-cache', 'Expires': '0' });
    res.end(buf);
  });
}

// Bind to BASE_PORT. If it is already taken (a stray or still-running copy), step up to the next free
// port instead of crashing with EADDRINUSE.
function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer(requestHandler);
    let port = BASE_PORT;
    srv.on('error', (e) => {
      if (e.code === 'EADDRINUSE' && port < BASE_PORT + 25) { port += 1; srv.listen(port, '127.0.0.1'); }
      else { resolve(BASE_PORT); }   // give up gracefully (no crash); the window load may just fail
    });
    srv.on('listening', () => { activePort = port; resolve(port); });
    srv.listen(port, '127.0.0.1');
  });
}

app.commandLine.appendSwitch('disable-background-timer-throttling');

let psbId = -1, mainWin = null;   // hold the display awake (no screen saver / display sleep) the whole time the studio is open
function createWindow() {
  const win = new BrowserWindow({
    width: 1500, height: 950, backgroundColor: '#0a0f17', title: 'ButterflyFx Podcast Creator',
    autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, backgroundThrottling: false },
  });
  mainWin = win;
  try { win.webContents.session.clearCache(); } catch (_) {}                                  // wipe any stale cached copy from before this fix
  win.loadURL('http://127.0.0.1:' + activePort + '/studio.html?v=' + Date.now());             // cache-bust the URL so a fresh studio.html always loads
  win.webContents.on('before-input-event', (e, input) => {                                    // F5 / Ctrl+R force a clean reload, never from cache
    if (input.type === 'keyDown' && (input.key === 'F5' || (input.control && (input.key === 'r' || input.key === 'R')))) { e.preventDefault(); win.webContents.session.clearCache().then(() => win.loadURL('http://127.0.0.1:' + activePort + '/studio.html?v=' + Date.now())); }
  });
  if (psbId < 0) { try { psbId = powerSaveBlocker.start('prevent-display-sleep'); } catch (_) {} }   // no screen saver mid-shoot
}

// Only one copy runs. A second launch focuses the open window instead of starting a second server.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); } else createWindow();
  });
  app.whenReady().then(async () => {
    const ses = session.defaultSession;
    const isMedia = (p) => ['media', 'audioCapture', 'videoCapture', 'display-capture'].includes(p);
    ses.setPermissionRequestHandler((_wc, perm, cb) => cb(isMedia(perm)));
    ses.setPermissionCheckHandler((_wc, perm) => isMedia(perm));
    await startServer();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
}

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
