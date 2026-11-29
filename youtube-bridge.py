# ButterflyFx Studio -> YouTube bridge.
# A tiny LOCAL server the editor's "Publish to YouTube" button hands the recorded video + metadata to.
# It uploads with your existing Google OAuth token (nothing leaves the machine except the upload itself).
#
# One-time: make sure C:\projects\claude-videos\secrets\{client_secret.json, token.json} exist
#   (the token is created by: python C:\projects\claude-videos\youtube-upload.py --auth).
# Run:  python C:\projects\podcaster\youtube-bridge.py      (leave it running, then Publish from the editor)
import json, os, base64, tempfile, traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BUNDLE = r'C:\projects\puzzle-maker\promo\win-ca.pem'      # AVG inspects TLS; trust the Windows ROOT bundle
os.environ['REQUESTS_CA_BUNDLE'] = BUNDLE; os.environ['SSL_CERT_FILE'] = BUNDLE
import httplib2; httplib2.CA_CERTS = BUNDLE
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube']
TOKEN = r'C:\projects\claude-videos\secrets\token.json'
PORT = 8765


def service():
    creds = Credentials.from_authorized_user_file(TOKEN, SCOPES)
    if creds and creds.expired and creds.refresh_token:
        creds.refresh(Request())
    return build('youtube', 'v3', credentials=creds)


class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')

    def _json(self, code, obj):
        self.send_response(code); self._cors(); self.send_header('Content-Type', 'application/json'); self.end_headers()
        self.wfile.write(json.dumps(obj).encode())

    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()

    def do_GET(self):
        self._json(200, {'ok': True, 'service': 'butterflyfx-youtube-bridge', 'token': os.path.exists(TOKEN)})

    def do_POST(self):
        try:
            n = int(self.headers.get('Content-Length', 0))
            data = json.loads(self.rfile.read(n))
            meta = data.get('meta', {}); b64 = data.get('video', '')
            raw = base64.b64decode(b64.split(',')[-1])
            ext = '.webm' if 'webm' in (meta.get('mime', '')) else '.mp4'
            tmp = os.path.join(tempfile.gettempdir(), 'bfx-upload' + ext)
            with open(tmp, 'wb') as f: f.write(raw)
            yt = service()
            body = {'snippet': {'title': meta.get('title', 'Untitled')[:100], 'description': meta.get('description', ''),
                                'tags': meta.get('tags', [])[:15], 'categoryId': str(meta.get('categoryId', '27'))},
                    'status': {'privacyStatus': meta.get('privacy', 'private'), 'selfDeclaredMadeForKids': False,
                               'containsSyntheticMedia': bool(meta.get('synthetic', True)), 'license': 'youtube', 'embeddable': True}}
            req = yt.videos().insert(part='snippet,status', body=body,
                                     media_body=MediaFileUpload(tmp, chunksize=8 * 1024 * 1024, resumable=True, mimetype='video/' + ext.strip('.')))
            resp = None
            while resp is None:
                _, resp = req.next_chunk()
            vid = resp['id']
            self._json(200, {'url': 'https://youtu.be/' + vid, 'id': vid})
        except Exception as e:
            traceback.print_exc()
            self._json(500, {'error': str(e)[:400]})


if __name__ == '__main__':
    print('ButterflyFx -> YouTube bridge on http://127.0.0.1:%d  (token: %s)' % (PORT, os.path.exists(TOKEN)))
    print('Leave this running, then use Publish to YouTube in the studio.')
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
