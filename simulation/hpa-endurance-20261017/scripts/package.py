from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from html.parser import HTMLParser
import json,hashlib,base64
R=Path(__file__).resolve().parents[1];root=R.parents[1]
class Audit(HTMLParser):
 def __init__(self):super().__init__();self.images=[];self.scripts=0;self.rtl=False;self.links=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='img':self.images.append(a.get('src',''))
  if tag=='script':self.scripts+=1
  if tag=='html':self.rtl=a.get('dir')=='rtl' and a.get('lang')=='fa'
  if tag=='a':self.links.append(a.get('href',''))
doc=(R/'HPA_Endurance_Assessment_FA.html').read_text();a=Audit();a.feed(doc)
assert a.rtl and a.scripts==0 and len(a.images)==8
for x in a.images:assert base64.b64decode(x.split(',',1)[1]).find(b'<svg')>=0
assert all(x.startswith('https://') for x in a.links)
assert 'font-family:Nazanin' in doc and 'font-family:Vazir' in doc and 'data:font/ttf;base64' in doc
json.loads((R/'results/verification.json').read_text())
manifest={str(p.relative_to(R)):hashlib.sha256(p.read_bytes()).hexdigest() for p in R.rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.name!='manifest-sha256.json'}
(R/'manifest-sha256.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
out=root/'output/HPA_Endurance_Assessment_20261017.zip'
prior=root/'output/HPA_Independent_Research_20261017.zip'
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for p in R.rglob('*'):
  if p.is_file() and '__pycache__' not in p.parts:z.write(p,'HPA_Flight_Study/simulation/'+R.name+'/'+str(p.relative_to(R)))
 with ZipFile(prior) as q:
  for old in q.infolist():
   if old.is_dir():continue
   name='HPA_Flight_Study/simulation/hpa-measurements-20261016/'+old.filename.split('/',1)[1]
   content=q.read(old.filename);old.filename=name;z.writestr(old,content)
with ZipFile(out) as z:assert z.testzip() is None;count=len(z.namelist())
print(json.dumps(dict(reportImages=len(a.images),rtl=a.rtl,embeddedFonts=True,reportScripts=a.scripts,archive=str(out),archiveMB=out.stat().st_size/1e6,files=count,sha256=hashlib.sha256(out.read_bytes()).hexdigest()),indent=2))
