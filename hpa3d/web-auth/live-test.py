"""Verify the deployed gate using only this app's generated test credentials.

Never log passwords, cookies or CSRF tokens. Does not use browser credentials.
"""
import json
import http.client
import time
import subprocess
import urllib.request
import urllib.error
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/hpa_private_site'
ORIGIN = 'https://humanpowerflight.pages.dev'

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

http = urllib.request.build_opener(NoRedirect)
checks = []

def request(path, cookie=None, form=None, accept='*/*'):
    headers = {'Accept': accept, 'User-Agent': 'HPA deployment verification'}
    if cookie:
        headers['Cookie'] = cookie
    data = None
    if form is not None:
        headers.update({'Origin': ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded'})
        data = urllib.parse.urlencode(form).encode()
    req = urllib.request.Request(ORIGIN + path, data=data, headers=headers)
    for attempt in range(3 if form is None else 1):
        try:
            res = http.open(req, timeout=30)
            break
        except urllib.error.HTTPError as error:
            res = error
            break
        except (urllib.error.URLError, http.client.RemoteDisconnected, TimeoutError):
            if form is not None or attempt == 2:
                raise
            time.sleep(attempt + 1)
    with res:
        return res.code, res.headers, res.read()

def verify(condition, label):
    if not condition:
        raise AssertionError(label)
    checks.append(label)
    print('PASS:', label, flush=True)

code, headers, body = request('/')
verify(code == 303 and headers.get('Location', '').startswith('/login'), 'anonymous homepage redirects to sign in')
for path in ['/auth/me', '/app.js', '/models/pusher.json', '/models/tractor.json', '/flight-sizing', '/aero-worker.mjs', '/endurance', '/endurance-ui.js', '/endurance-scene.js', '/endurance.mjs', '/endurance-data.json', '/guide-ui.js', '/guide-ui.css', '/activity-client.js', '/activity-core.mjs', '/guides/HPA_Professor_Guide_FA.pdf', '/guides/HPA_Professor_Guide_EN.pdf', '/admin/activity']:
    code, headers, body = request(path)
    verify(code == 401 and b'authentication_required' in body, 'anonymous access denied: ' + path)
for path in ['/_worker.js', '/_routes.json', '/.env']:
    code, _, _ = request(path)
    verify(code == 404, 'server configuration hidden: ' + path)

users = json.loads((OUT / 'accounts-private.json').read_text())
for user in users:
    name = user['username']
    code, headers, _ = request('/auth/login', form={'username': name, 'password': user['password'], 'next': '/account'})
    verify(code == 303 and headers.get('Location') == '/account', name + ': correct password accepted')
    set_cookie = headers.get('Set-Cookie', '')
    verify(all(flag in set_cookie for flag in ['__Host-hpa_session=', 'Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/']), name + ': secure session cookie')
    cookie = set_cookie.split(';')[0]
    code, headers, body = request('/auth/me', cookie)
    me = json.loads(body)
    verify(code == 200 and me['username'] == name and me['role'] == user['role'], name + ': correct identity and role')
    if name != 'admin':
        verify(request('/admin/activity',cookie)[0] == 403, name + ': activity report denied')
    code, headers, body = request('/account', cookie)
    verify(code == 200 and ((b'/auth/revoke' in body) == (name == 'admin')), name + ': correct account permissions')
    code, headers, body = request('/', cookie)
    verify(code == 200 and b'auth-ui.js' in body and 'no-store' in headers.get('Cache-Control', ''), name + ': protected studio served without caching')
    if name == 'admin':
        for path in ['/models/pusher.json', '/models/tractor.json', '/flight-sizing', '/flight-sizing-worker.mjs', '/aerodynamics', '/airframe-guide', '/endurance', '/endurance-ui.js', '/endurance-scene.js', '/endurance.mjs', '/endurance-data.json']:
            code, headers, body = request(path, cookie)
            verify(code == 200 and len(body) > 100, 'signed-in resource served: ' + path)
            if path.startswith('/endurance'):
                local = OUT / 'dist' / ('endurance.html' if path == '/endurance' else path.lstrip('/'))
                verify(body == local.read_bytes(), 'live optional asset matches verified build: ' + path)
        for path in ['/guides/HPA_Professor_Guide_FA.pdf', '/guides/HPA_Professor_Guide_EN.pdf', '/guide-ui.js', '/guide-ui.css', '/activity-client.js', '/activity-core.mjs']:
            code, headers, body = request(path,cookie)
            verify(code == 200 and body == (OUT/'dist'/path.lstrip('/')).read_bytes(), 'guide/activity asset matches build: '+path)
            if path.endswith('.pdf'):
                verify(body.startswith(b'%PDF-') and 'attachment' in headers.get('Content-Disposition',''), 'downloadable PDF: '+path)
        for lang in ['fa','en']:
            code, headers, body = request('/admin/activity?lang='+lang,cookie)
            verify(code == 200 and b'dr-banazadeh' in body and b'no-store' in headers.get('Cache-Control','').encode(), 'admin activity report: '+lang)
    else:
        code, _, _ = request('/auth/revoke', cookie, form={'csrf': me['csrf'], 'username': 'admin'})
        verify(code == 403, name + ': admin operation denied')
    code, _, _ = request('/auth/logout', cookie, form={'csrf': 'invalid'})
    verify(code == 403, name + ': invalid CSRF rejected')
    code, headers, _ = request('/auth/logout', cookie, form={'csrf': me['csrf']})
    verify(code == 303 and 'Max-Age=0' in headers.get('Set-Cookie', ''), name + ': logout clears cookie')
    code, _, _ = request('/auth/me', cookie)
    verify(code == 401, name + ': logged-out session revoked on server')

code, _, _ = request('/auth/login', form={'username': 'professor', 'password': 'invalid-test-password'})
verify(code == 401, 'incorrect password rejected')

preview = 'https://bc5e08ae.humanpowerflight.pages.dev/'
# Cloudflare Access rejects Python's default user agent with 403. Use a normal
# HTTP client to inspect its redirect, without printing the Access challenge.
raw = subprocess.check_output(['curl', '-sS', '--max-time', '30', '-o', '/dev/null',
                               '-w', '%{http_code} %{redirect_url}', preview], text=True)
code, location = raw.split(' ', 1)
host = urllib.parse.urlsplit(location).hostname or ''
verify(int(code) in (302, 303, 307) and host.endswith('.cloudflareaccess.com'), 'historical deployment requires Cloudflare Access')

result = {'url': ORIGIN, 'tested_at_utc': datetime.now(timezone.utc).isoformat(), 'status': 'passed', 'checks': checks}
(OUT / 'live-test-results.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))
print('All live checks passed.', flush=True)
