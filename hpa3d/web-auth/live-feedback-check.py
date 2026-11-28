"""Verify only this project's guest and feedback release. Never print credentials.

Creates one explicitly labelled technical-test message, marks it reviewed, and
closes its own guest/admin sessions. Does not sign in as professor or TA.
"""
from pathlib import Path
import json, uuid, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone

ROOT=Path(__file__).resolve().parents[2]
BASE='https://humanpowerflight.pages.dev'
OUT=ROOT/'hpa3d/reviews/guest-feedback-20261024'
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
http=urllib.request.build_opener(NoRedirect)
checks=[]
def request(path,cookie=None,form=None):
    headers={'User-Agent':'HPA guest-feedback release verification'}
    if cookie: headers['Cookie']=cookie
    if form is not None: headers.update({'Origin':BASE,'Content-Type':'application/x-www-form-urlencoded'})
    req=urllib.request.Request(BASE+path,headers=headers,data=None if form is None else urllib.parse.urlencode(form).encode())
    try: r=http.open(req,timeout=30)
    except urllib.error.HTTPError as error: r=error
    with r: return r.code,r.headers,r.read()
def check(ok,label):
    assert ok,label
    checks.append(label);print('PASS:',label,flush=True)

for lang,button in [('fa','ورود به عنوان مهمان'),('en','Continue as guest')]:
    s,h,b=request('/login?lang='+lang)
    check(s==200 and button in b.decode() and '/auth/guest' in b.decode(),'guest button: '+lang)
check(request('/admin/feedback')[0]==401,'anonymous inbox blocked')
s,h,b=request('/auth/guest',form={'next':'/?lang=fa','lang':'fa'})
check(s==303 and h.get('Location')=='/?lang=fa','guest entry accepted without password')
guest=h['Set-Cookie'].split(';')[0];guest_me=None;admin=None;admin_me=None
try:
    s,h,b=request('/auth/me',guest);guest_me=json.loads(b)
    check(s==200 and guest_me['role']=='guest' and not guest_me['activityTracked'],'guest role isolated and not activity-tracked')
    for path in ['/','/team?lang=fa','/business?lang=en','/flight-sizing','/models/pusher-refined.json']:
        s,h,b=request(path,guest);check(s==200 and len(b)>100,'guest reads '+path)
    for asset in ['auth-ui.js','feedback-ui.js','feedback-ui.css']:
        s,h,b=request('/'+asset,guest)
        check(s==200 and b==(ROOT/'output/hpa_private_site/dist'/asset).read_bytes(),'published bytes match '+asset)
    check(request('/admin/feedback',guest)[0]==403,'guest inbox access blocked')
    check(request('/admin/activity',guest)[0]==403,'guest activity access blocked')
    message='آزمون فنی انتشار ورود مهمان و صندوق نظرات — این پیام نظر یک بازدیدکننده نیست. ثبت، دریافت در پنل ادمین و تغییر وضعیت بررسی شد. شناسهٔ تماس این پیام صرفاً آزمایشی است. Release verification only.'
    form={'csrf':guest_me['csrf'],'submissionId':str(uuid.uuid4()),'messenger':'bale','contact':'@hpa_release_test','category':'question','message':message,'page':'/'}
    s,h,b=request('/auth/feedback',guest,form);receipt=json.loads(b)
    check(s==201 and receipt.get('ok') and receipt.get('id')==form['submissionId'],'guest feedback persisted')
    s,h,b=request('/auth/feedback',guest,form)
    check(s==200 and json.loads(b).get('id')==receipt['id'],'retry returns same receipt without duplicate')
    accounts=json.loads((ROOT/'output/hpa_private_site/accounts-private.json').read_text())
    u=next(u for u in accounts if u['username']=='admin')
    s,h,b=request('/auth/login',form={'username':'admin','password':u['password'],'next':'/admin/feedback'})
    check(s==303,'existing admin login accepted')
    admin=h['Set-Cookie'].split(';')[0]
    s,h,b=request('/auth/me',admin);admin_me=json.loads(b)
    check(admin_me['role']=='admin','admin identity verified')
    for lang in ['fa','en']:
        s,h,b=request('/admin/feedback?lang='+lang,admin);html=b.decode()
        check(s==200 and receipt['id'] in html and message in html and '@hpa_release_test' in html,'admin receives real stored test message: '+lang)
        check('no-store' in h.get('Cache-Control',''),'private inbox cache policy: '+lang)
    s,h,b=request('/admin/feedback/status',admin,{'csrf':admin_me['csrf'],'id':receipt['id'],'status':'reviewed','lang':'fa'})
    check(s==303,'test message marked reviewed')
    s,h,b=request('/admin/feedback?status=reviewed',admin)
    check(s==200 and receipt['id'] in b.decode(),'reviewed state persisted')
    s,h,b=request('/admin/feedback?status=new',admin)
    check(s==200 and receipt['id'] not in b.decode(),'test message removed from new inbox')
finally:
    if guest_me:
        check(request('/auth/logout',guest,{'csrf':guest_me['csrf']})[0]==303,'verification guest session closed')
        check(request('/auth/me',guest)[0]==401,'guest session revoked')
    if admin and admin_me:
        check(request('/auth/logout',admin,{'csrf':admin_me['csrf']})[0]==303,'verification admin session closed')

OUT.mkdir(parents=True,exist_ok=True)
(OUT/'live-release.json').write_text(json.dumps({'url':BASE,'tested_at_utc':datetime.now(timezone.utc).isoformat(),'checks':checks,'test_feedback_id':receipt['id'],'test_feedback_status':'reviewed','browser_visual_verification':'Unavailable: local browser disabled in Work settings.','professor_ta_logs':'Not touched'},ensure_ascii=False,indent=2))
print('Live feedback flow verified. One labelled release-test message remains in Reviewed.',flush=True)
