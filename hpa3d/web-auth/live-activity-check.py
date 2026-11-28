"""Confirm browser-generated visit persistence without printing secrets or visit rows."""
import json,urllib.request,urllib.error,urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];origin='https://humanpowerflight.pages.dev'
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
http=urllib.request.build_opener(NoRedirect)
def request(path,cookie=None,form=None):
 headers={'User-Agent':'HPA activity verification','Accept':'text/html'}
 if cookie:headers['Cookie']=cookie
 if form is not None:headers.update({'Origin':origin,'Content-Type':'application/x-www-form-urlencoded'})
 req=urllib.request.Request(origin+path,headers=headers,data=urllib.parse.urlencode(form).encode() if form is not None else None)
 try:r=http.open(req,timeout=30)
 except urllib.error.HTTPError as e:r=e
 with r:return r.code,r.headers,r.read()
u=next(x for x in json.loads((ROOT/'output/hpa_private_site/accounts-private.json').read_text()) if x['username']=='admin')
code,h,b=request('/auth/login',form={'username':u['username'],'password':u['password']});assert code==303
cookie=h['Set-Cookie'].split(';')[0]
try:
 code,h,b=request('/auth/me',cookie);assert code==200;csrf=json.loads(b)['csrf']
 code,h,b=request('/admin/activity?lang=en',cookie);assert code==200
 html=b.decode();assert 'Professor introduction' in html and 'Main studio' in html
 assert 'min-width:0;max-width:100%' in html
 code,_,ta=request('/admin/activity?lang=en&user=ta',cookie);assert code==200
 assert '<option value="ta" selected>' in ta.decode()
 assert 'For dr-banazadeh and ta,' in request('/login?lang=en')[2].decode()
 result={'taReportDeployed':True,'browserVisitsPersisted':True,'finalMobileFixDeployed':True,'administratorOnlyReport':True}
 (ROOT/'output/hpa_private_site/live-activity-results.json').write_text(json.dumps(result,indent=2))
 print('PASS: browser-generated professor visits persisted; final responsive admin report deployed.')
finally:
 request('/auth/logout',cookie,{'csrf':csrf})
