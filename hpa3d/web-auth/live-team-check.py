"""Verify the team release with the admin account only. Never prints secrets."""
import json
import sys
from http.client import RemoteDisconnected
import urllib.request
import urllib.error
import urllib.parse
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'output/hpa_private_site'
ORIGIN='https://humanpowerflight.pages.dev'
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        return None
http=urllib.request.build_opener(NoRedirect)
def request(path,cookie=None,form=None):
    headers={'User-Agent':'HPA team release verification','Accept':'*/*'}
    if cookie: headers['Cookie']=cookie
    data=None
    if form is not None:
        headers.update({'Origin':ORIGIN,'Content-Type':'application/x-www-form-urlencoded'})
        data=urllib.parse.urlencode(form).encode()
    for attempt in range(3 if form is None else 1):
        try:
            try: res=http.open(urllib.request.Request(ORIGIN+path,data=data,headers=headers),timeout=20)
            except urllib.error.HTTPError as error: res=error
            with res: return res.code,res.headers,res.read()
        except (urllib.error.URLError,RemoteDisconnected,TimeoutError):
            if form is not None or attempt==2: raise

paths={'/team':'team.html','/team-ui.js':'team-ui.js','/team-data.mjs':'team-data.mjs','/team.css':'team.css','/activity-core.mjs':'activity-core.mjs'}
for portrait in ['amir-taha-sky-theta-v1.png','amir-dehghan-zadeh-sky-theta-v1.png','amir-mohammad-shahbazi-sky-theta-v1.png','taha-tabibian-sky-theta-v1.png','seyed-mehdi-tabatabaei-sky-theta-v1.png']:
    paths['/team-images/'+portrait]='team-images/'+portrait
if '--dehghan' in sys.argv: paths={k:v for k,v in paths.items() if k in ['/team-data.mjs','/team-images/amir-dehghan-zadeh-sky-theta-v1.png']}
if '--shahbazi' in sys.argv: paths={k:v for k,v in paths.items() if k in ['/team-data.mjs','/team-images/amir-mohammad-shahbazi-sky-theta-v1.png']}
if '--portraits' in sys.argv: paths={k:v for k,v in paths.items() if k=='/team-data.mjs' or k.startswith('/team-images/')}
if '--remaining' in sys.argv: paths={'/activity-core.mjs':'activity-core.mjs'}
for path in paths:
    code,_,_=request(path)
    assert code==401,(path,code)
print('PASS: new page and all team assets require authentication.',flush=True)
users=json.loads((OUT/'accounts-private.json').read_text())
admin=next(u for u in users if u['username']=='admin')
code,headers,_=request('/auth/login',form={'username':admin['username'],'password':admin['password']})
assert code==303
cookie=headers['Set-Cookie'].split(';')[0]
csrf=None
try:
    code,_,body=request('/auth/me',cookie)
    me=json.loads(body);assert code==200 and me['role']=='admin'
    csrf=me['csrf']
    for path,file in paths.items():
        code,headers,body=request(path,cookie)
        assert code==200,(path,code)
        assert body==(OUT/'dist'/file).read_bytes(),path+' differs from build'
        assert 'no-store' in headers.get('Cache-Control',''),path
        print('PASS: protected live asset matches tested release:',path,flush=True)
    code,_,body=request('/',cookie)
    assert code==200 and 'class="team-nav" href="team.html">مدیریت تیم'.encode() in body
    print('PASS: main studio links to Team management.',flush=True)
finally:
    if csrf:
        # A lost logout response may still mean the server revoked the session.
        # Check the session before retrying this idempotent cleanup operation.
        for attempt in range(2):
            try: request('/auth/logout',cookie,{'csrf':csrf})
            except (urllib.error.URLError,RemoteDisconnected,TimeoutError): pass
            if request('/auth/me',cookie)[0]==401: break
        else: raise AssertionError('Verification session did not close')
        print('PASS: verification admin session closed; professor and TA accounts were not used.',flush=True)
