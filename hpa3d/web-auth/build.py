"""Build the private Pages release; never package the credential handoff file."""
from pathlib import Path
import json, hashlib, secrets, shutil, zipfile, os

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
OUT = ROOT / 'output/hpa_private_site'
OUT.mkdir(parents=True, exist_ok=True)
credentials = OUT / 'accounts-private.json'
if not credentials.exists():
    names = [('admin','Maple-River'),('professor','Silver-Cloud'),('dr-banazadeh','Cobalt-Glide'),('ta','Cedar-Lake'),('teammate','Coral-Wind')]
    records = []
    for name, words in names:
        password = words + '-' + str(secrets.randbelow(9000)+1000)
        salt = secrets.token_bytes(16)
        records.append(dict(username=name, role=('professor' if name=='dr-banazadeh' else name), password=password, salt=salt.hex(),
                            iterations=100000, hash=hashlib.pbkdf2_hmac('sha256',password.encode(),salt,100000).hex()))
    fd = os.open(credentials, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(fd,'w') as f: json.dump(records,f,indent=2)
accounts = json.loads(credentials.read_text())
dist = OUT / 'dist'
if dist.exists(): shutil.rmtree(dist)
shutil.copytree(ROOT / 'output/hpa_free_site/dist',dist)
public_records = [{k:v for k,v in u.items() if k!='password'} for u in accounts]
worker = (HERE/'worker.mjs').read_text().replace('/* ACTIVITY_SERVER */',(HERE/'activity-server.inc.js').read_text()).replace('/* FEEDBACK_SERVER */',(HERE/'feedback-server.inc.js').read_text()).replace('/* ACCOUNT_RECORDS */ []',json.dumps(public_records,separators=(',',':')))
(dist/'_worker.js').write_text(worker)
(dist/'_routes.json').write_text(json.dumps({'version':1,'include':['/*'],'exclude':[]}))
for name in ['auth-ui.js','guide-ui.js','guide-ui.css','activity-client.js','activity-core.mjs','feedback-ui.js','feedback-ui.css']:
    shutil.copyfile(HERE/name,dist/name)
for p in dist.glob('*.html'):
    html=p.read_text()
    assert '</body>' in html
    p.write_text(html.replace('</body>','<link rel="stylesheet" href="/guide-ui.css"><link rel="stylesheet" href="/feedback-ui.css"><script type="module" src="/auth-ui.js"></script></body>'))
archive=OUT/'HumanPowerFlight_Private.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in sorted(dist.rglob('*')):
        if p.is_file():
            assert not any(u['password'].encode() in p.read_bytes() for u in accounts)
            z.write(p,p.relative_to(dist))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert '_worker.js' in z.namelist() and 'accounts-private.json' not in z.namelist()
print(json.dumps({'archive':str(archive),'files':len(z.namelist()),'bytes':archive.stat().st_size,'accounts':[u['username'] for u in accounts]}))
