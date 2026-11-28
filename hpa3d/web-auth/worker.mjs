// Cloudflare Pages advanced-mode gate. Every asset request is authenticated.
const USERS = /* ACCOUNT_RECORDS */ [];
const COOKIE = '__Host-hpa_session';
const HOURS = 8;
const TRACKED_USERS = ['dr-banazadeh','ta'];
const enc = new TextEncoder();
const initialized = new WeakMap();
const headers = {'Cache-Control':'private, no-store, max-age=0', 'CDN-Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'same-origin', 'X-Frame-Options':'DENY', 'X-Robots-Tag':'noindex, nofollow'};
const hex = value => [...new Uint8Array(value)].map(x=>x.toString(16).padStart(2,'0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const sha = async text => hex(await crypto.subtle.digest('SHA-256',enc.encode(text)));
const esc = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels = {admin:'مدیر',professor:'استاد',ta:'دستیار آموزشی',teammate:'عضو تیم',guest:'مهمان'};
function response(body,status=200,extra={}) { return new Response(body,{status,headers:{...headers,...extra}}); }
function json(body,status=200) { return response(JSON.stringify(body),status,{'Content-Type':'application/json; charset=utf-8'}); }
function redirect(path,cookie) { return response(null,303,{Location:path,...(cookie?{'Set-Cookie':cookie}:{})}); }
function sessionCookie(token,age=HOURS*3600) { return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`; }
function nextPath(value) {
  if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||/[\\\r\n]/.test(value)||value.startsWith('/auth/')||value.startsWith('/login')) return '/';
  try {const u=new URL(value,'https://local.invalid'); return u.origin==='https://local.invalid'?u.pathname+u.search+u.hash:'/';} catch {return '/';}
}
async function init(db) {
  if(!db) throw new Error('Missing AUTH_DB binding');
  if(!initialized.has(db)) {
    const p=(async()=>{
      await db.batch([
        'CREATE TABLE IF NOT EXISTS hpa_users (username TEXT PRIMARY KEY, role TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, iterations INTEGER NOT NULL, enabled INTEGER NOT NULL DEFAULT 1)',
        'CREATE TABLE IF NOT EXISTS hpa_sessions (digest TEXT PRIMARY KEY, username TEXT NOT NULL, csrf TEXT NOT NULL, expires INTEGER NOT NULL)',
        'CREATE INDEX IF NOT EXISTS hpa_sessions_user ON hpa_sessions(username)',
        'CREATE TABLE IF NOT EXISTS hpa_limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, until INTEGER NOT NULL)',
        'CREATE TABLE IF NOT EXISTS hpa_visits (id TEXT PRIMARY KEY, username TEXT NOT NULL, session_digest TEXT NOT NULL, page TEXT NOT NULL, section TEXT NOT NULL, context TEXT NOT NULL, started INTEGER NOT NULL, last_seen INTEGER NOT NULL, active_ms INTEGER NOT NULL DEFAULT 0, seq INTEGER NOT NULL DEFAULT 0, closed INTEGER NOT NULL DEFAULT 0)',
        'CREATE INDEX IF NOT EXISTS hpa_visits_user_time ON hpa_visits(username,started)',
        'CREATE TABLE IF NOT EXISTS hpa_access_events (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL)',
        'CREATE INDEX IF NOT EXISTS hpa_access_events_user_time ON hpa_access_events(username,at)',
        "CREATE TABLE IF NOT EXISTS hpa_feedback (id TEXT PRIMARY KEY, session_digest TEXT NOT NULL, username TEXT NOT NULL, messenger TEXT NOT NULL, contact TEXT NOT NULL, category TEXT NOT NULL, message TEXT NOT NULL, page TEXT NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new')",
        'CREATE INDEX IF NOT EXISTS hpa_feedback_created ON hpa_feedback(created)',
        'CREATE INDEX IF NOT EXISTS hpa_feedback_status_created ON hpa_feedback(status,created)',
        "INSERT OR IGNORE INTO hpa_users(username,role,salt,hash,iterations) VALUES('guest','guest','','',100000)",
      ].map(sql=>db.prepare(sql)));
      if(USERS.length) await db.batch(USERS.map(u=>db.prepare('INSERT OR IGNORE INTO hpa_users(username,role,salt,hash,iterations) VALUES(?,?,?,?,?)').bind(u.username,u.role,u.salt,u.hash,u.iterations)));
    })().catch(e=>{initialized.delete(db);throw e;});
    initialized.set(db,p);
  }
  return initialized.get(db);
}
async function getSession(request,db) {
  const token=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if(!token||!/^[a-f0-9]{64}$/.test(token)) return null;
  const digest=await sha(token);
  return db.prepare('SELECT s.digest,s.username,s.csrf,s.expires,u.role FROM hpa_sessions s JOIN hpa_users u ON s.username=u.username WHERE s.digest=? AND s.expires>? AND u.enabled=1').bind(digest,Math.floor(Date.now()/1000)).first();
}
async function formData(request,maxBytes=4096) {
  if(!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) throw new Error('Unsupported form');
  const reader=request.body?.getReader();if(!reader) return new URLSearchParams();
  let size=0,parts=[];
  for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>maxBytes){await reader.cancel();throw new Error('Form too large');}parts.push(value);}
  const bytes=new Uint8Array(size);let pos=0;for(const p of parts){bytes.set(p,pos);pos+=p.length;}
  return new URLSearchParams(new TextDecoder().decode(bytes));
}
async function passwordOK(password,u) {
  const source=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
  const salt=Uint8Array.from(u.salt.match(/../g),x=>parseInt(x,16));
  const actual=hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:u.iterations},source,256));
  let difference=actual.length^u.hash.length;for(let i=0;i<actual.length;i++) difference|=actual.charCodeAt(i)^(u.hash.charCodeAt(i)||0);
  return difference===0;
}
async function rateLimit(request,db,username,now) {
  const ip=request.headers.get('CF-Connecting-IP')||'local';
  const ipHash=await sha(ip);
  const buckets=[['ip:'+ipHash,30],['user:'+username,8]];
  const q='INSERT INTO hpa_limits(bucket,hits,until) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN hpa_limits.until<=? THEN 1 ELSE hpa_limits.hits+1 END, until=CASE WHEN hpa_limits.until<=? THEN excluded.until ELSE hpa_limits.until END RETURNING hits,until';
  const results=await db.batch(buckets.map(([b])=>db.prepare(q).bind(b,now+900,now,now)));
  return results.some((r,i)=>r.results[0].hits>buckets[i][1]);
}
function page(title,body,english=false,status=200) {
  return response(`<!doctype html><html lang="${english?'en':'fa'}" dir="${english?'ltr':'rtl'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · Human Power Flight</title><style>
@font-face{font-family:Vazirmatn;src:url('/Vazirmatn.woff2')}*{box-sizing:border-box}body{margin:0;background:#10161d;color:#f0eadc;font:15px/1.8 Vazirmatn,system-ui,sans-serif;min-height:100svh;display:grid;place-items:center;padding:28px;background-image:radial-gradient(ellipse at 15% 20%,#34434866,transparent 60%)}main{width:min(100%,480px);padding:36px;border:1px solid #d4bb8633;border-radius:24px;background:#171f29;box-shadow:0 28px 90px #0005}.brand{font-size:11px;letter-spacing:.2em;color:#d9c291}h1{font-size:27px;margin:14px 0 8px}p{color:#abb4c0;margin:8px 0 24px}label{display:block;margin:18px 0 6px}input{width:100%;border:1px solid #475261;background:#111820;color:#fff;border-radius:10px;padding:12px 14px;font:16px system-ui;direction:ltr;text-align:left}input:focus{outline:2px solid #d9c291;outline-offset:2px}button,.primary{cursor:pointer;width:100%;border:0;border-radius:10px;padding:12px 15px;background:#d9c291;color:#17202a;font:600 15px Vazirmatn,system-ui;margin-top:24px}a{color:#d9c291}.secondary{background:#263340;color:#eee;border:1px solid #506070}.notice{background:#5b333344;border:1px solid #bb795c77;color:#f6d7c6;padding:12px;border-radius:10px;margin:18px 0}.meta{margin-top:24px;display:flex;justify-content:space-between;gap:16px;color:#9aa8b7;font-size:12px}.badge{color:#d9c291}table{width:100%;border-collapse:collapse;font-size:13px}td,th{text-align:start;padding:9px 3px;border-bottom:1px solid #ffffff18}td button{margin:0;padding:5px;font-size:12px}.tracking-notice{font-size:11px;margin-top:20px;color:#acbdc7}.account-main{width:min(100%,720px)}.activity-main{width:min(100%,1200px);min-width:0;max-width:100%}.report-scroll{min-width:0;max-width:100%}.activity-main h2{font-size:20px;margin-top:28px}.report-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}.report-card{padding:16px;background:#21313c;border:1px solid #40545b;border-radius:12px}.report-card b{display:block;font-size:25px;color:#dfc493}.report-scroll{overflow:auto}.activity-main table{min-width:650px}.activity-main td{vertical-align:top}.activity-main select{padding:9px;font:inherit;background:#17232c;color:#eee;border:1px solid #506070;border-radius:8px}.report-filter{display:flex;gap:10px;align-items:end;flex-wrap:wrap}.report-filter button{width:auto;margin:0}.report-filter label{margin:0}.report-links{display:flex;justify-content:space-between;gap:16px}.muted{font-size:12px;color:#a6b7c3}.context{font:11px/1.7 system-ui;color:#a6b7c3;direction:ltr}.report-grid small{font-size:12px}@media(max-width:650px){.report-grid{grid-template-columns:1fr}.activity-main{padding:20px}}form{margin:0}@media(max-width:480px){body{padding:16px}main{padding:24px}h1{font-size:23px}}
</style></head><body>${body}</body></html>`,status,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});
}
function login(url,error='',status=200) {
  const en=url.searchParams.get('lang')==='en';const next=nextPath(url.searchParams.get('next'));
  const t=(fa,enText)=>en?enText:fa;
  return page(t('ورود به فضای پروژه','Project sign in'),`<main><div class="brand" dir="ltr">HUMAN POWER FLIGHT</div><h1>${t('ورود به فضای پروژه','Enter the project')}</h1><p>${t('با حساب خود وارد شوید یا برای بازدید و ارسال نظر، ورود مهمان را انتخاب کنید.','Sign in with your account, or enter as a guest to explore the studio and send feedback.')}</p>${error?`<div class="notice" role="alert">${esc(error)}</div>`:''}<form action="/auth/login" method="post"><input type="hidden" name="next" value="${esc(next)}"><input type="hidden" name="lang" value="${en?'en':'fa'}"><label for="username">${t('نام کاربری','Username')}</label><input id="username" name="username" autocomplete="username" required maxlength="32" autocapitalize="none" spellcheck="false"><label for="password">${t('رمز عبور','Password')}</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="128"><button type="submit">${t('ورود به برنامه','Sign in')}</button></form><form action="/auth/guest" method="post"><input type="hidden" name="next" value="${esc(next)}"><input type="hidden" name="lang" value="${en?'en':'fa'}"><button type="submit" class="secondary">${t('ورود به عنوان مهمان','Continue as guest')}</button></form><p class="muted">${t('مهمان بدون رمز می‌تواند پنل را ببیند و از بخش نظرات، پیام خود را برای مدیر بفرستد.','Guests can explore the panel without a password and send a message through Feedback.')}</p><p class="tracking-notice">${t('برای حساب‌های dr-banazadeh و ta، زمان ورود، صفحات و بخش‌های بازشده، درخواست دانلود راهنما و زمان فعال تقریبی برای مدیر ثبت می‌شود. تب مخفی و زمان بی‌تعامل پس از ۶۰ ثانیه در زمان فعال محاسبه نمی‌شوند؛ بازهٔ نگهداری ۹۰ روز است؛ دادهٔ قدیمی در مراجعهٔ بعدی پاک می‌شود.','For dr-banazadeh and ta, sign-ins, opened pages and sections, guide-download requests and approximate active time are visible to the administrator. Hidden tabs and inactivity beyond 60 seconds are excluded from active time. The retention window is 90 days; old records are cleared on the next visit.')}</p><div class="meta"><span>${t('دسترسی ویژهٔ اعضای پروژه','Project members only')}</span><a href="/login?lang=${en?'fa':'en'}&next=${encodeURIComponent(next)}">${en?'فارسی':'English'}</a></div></main>`,en,status);
}
function accountPage(session,users=[]) {
 const form=(action,fields,label,cls='')=>`<form action="${action}" method="post"><input type="hidden" name="csrf" value="${esc(session.csrf)}">${fields}<button class="${cls}">${label}</button></form>`;
 return page('حساب کاربری',`<main class="account-main"><div class="brand" dir="ltr">HUMAN POWER FLIGHT</div><h1>حساب کاربری / Account</h1><p><b dir="ltr">${esc(session.username)}</b> · <span class="badge">${esc(labels[session.role]||session.role)}</span></p><a href="/">بازگشت به برنامه / Open studio</a>${session.role==='admin'?`<p><a class="primary" href="/admin/activity">گزارش بازدید استاد و TA / Professor & TA activity</a></p><p><a class="primary" href="/admin/feedback">نظرات، پیشنهادها و سؤال‌ها / Feedback inbox</a></p><h2>نشست‌های کاربران</h2><table><thead><tr><th>حساب</th><th>نقش</th><th>نشست فعال</th><th>مدیریت</th></tr></thead><tbody>${users.map(u=>`<tr><td dir="ltr">${esc(u.username)}</td><td>${esc(labels[u.role]||u.role)}</td><td>${Number(u.sessions)}</td><td>${u.username===session.username?'—':form('/auth/revoke',`<input type="hidden" name="username" value="${esc(u.username)}">`,'خروج از همهٔ دستگاه‌ها','secondary')}</td></tr>`).join('')}</tbody></table>`:''}${form('/auth/logout','','خروج از حساب / Sign out','secondary')}</main>`);
}
/* ACTIVITY_SERVER */
/* FEEDBACK_SERVER */
export default {
 async fetch(request,env,ctx) {
  const url=new URL(request.url);
  const path=url.pathname;
  try {
   if(path==='/robots.txt') return response('User-agent: *\nDisallow: /\n',200,{'Content-Type':'text/plain'});
   if(path==='/Vazirmatn.woff2'&&['GET','HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
   if(path==='/_worker.js'||path==='/_routes.json'||path.startsWith('/.')) return response('Not found',404);
   await init(env.AUTH_DB);
   const db=env.AUTH_DB;
   const session=await getSession(request,db);
   if(path==='/login'&&request.method==='GET') return session?redirect(nextPath(url.searchParams.get('next'))):login(url);
   if(path==='/auth/guest'&&request.method==='POST') return guestLogin(request,url,db,session);
   if(path==='/auth/login'&&request.method==='POST') {
    if(request.headers.get('Origin')!==url.origin) return response('Forbidden',403);
    let f;try{f=await formData(request);}catch{return response('Invalid request',400);}
    const username=(f.get('username')||'').trim().toLowerCase();const password=f.get('password')||'';
    const now=Math.floor(Date.now()/1000);
    const en=f.get('lang')==='en';const loginURL=new URL('/login',url);loginURL.searchParams.set('lang',en?'en':'fa');loginURL.searchParams.set('next',nextPath(f.get('next')));
    if(!/^[a-z][a-z0-9-]{1,31}$/.test(username)||!password||password.length>128) return login(loginURL,en?'Incorrect username or password.':'نام کاربری یا رمز عبور نادرست است.',401);
    if(await rateLimit(request,db,username,now)) {const r=login(loginURL,en?'Too many attempts. Please try again in 15 minutes.':'تعداد تلاش‌ها زیاد است. ۱۵ دقیقهٔ دیگر دوباره امتحان کنید.',429);r.headers.set('Retry-After','900');return r;}
    const u=await db.prepare('SELECT * FROM hpa_users WHERE username=?').bind(username).first();
    const dummy={salt:'00000000000000000000000000000000',hash:'0'.repeat(64),iterations:100000};
    const ok=await passwordOK(password,u?.role==='guest'?dummy:u||dummy);
    if(!u||u.role==='guest'||!u.enabled||!ok) return login(loginURL,en?'Incorrect username or password.':'نام کاربری یا رمز عبور نادرست است.',401);
    const token=random();const digest=await sha(token);
    const statements=[db.prepare('INSERT INTO hpa_sessions(digest,username,csrf,expires) VALUES(?,?,?,?)').bind(digest,username,random(),now+HOURS*3600),db.prepare('DELETE FROM hpa_sessions WHERE expires<=?').bind(now),db.prepare('DELETE FROM hpa_limits WHERE until<=? OR bucket=?').bind(now,'user:'+username)];
    if(session) statements.push(db.prepare('DELETE FROM hpa_sessions WHERE digest=?').bind(session.digest));
    if(TRACKED_USERS.includes(username)) statements.push(db.prepare('INSERT INTO hpa_access_events(username,kind,at) VALUES(?,?,?)').bind(username,'login',Date.now()),db.prepare('DELETE FROM hpa_visits WHERE started<?').bind(Date.now()-90*86400000),db.prepare('DELETE FROM hpa_access_events WHERE at<?').bind(Date.now()-90*86400000));
    await db.batch(statements);
    return redirect(nextPath(f.get('next')),sessionCookie(token));
   }
   if(!session) {
    if(request.method==='GET'&&(path==='/'||path==='/account'||request.headers.get('Accept')?.includes('text/html'))) return redirect('/login?next='+encodeURIComponent(path+url.search));
    return json({error:'authentication_required'},401);
   }
   if(path==='/auth/me'&&request.method==='GET') return json({username:session.username,role:session.role,csrf:session.csrf,expires:session.expires,activityTracked:TRACKED_USERS.includes(session.username)});
   if(path==='/auth/feedback'&&request.method==='POST') return submitFeedback(request,url,db,session);
   if(path==='/admin/feedback'&&request.method==='GET') {
    if(session.role!=='admin')return response('Forbidden',403);
    return feedbackReport(url,db,session);
   }
   if(path==='/admin/feedback/status'&&request.method==='POST')return feedbackStatus(request,url,db,session);
   if((path==='/auth/logout'||path==='/auth/revoke')&&request.method==='POST') {
    if(request.headers.get('Origin')!==url.origin) return response('Forbidden',403);
    let f;try{f=await formData(request);}catch{return response('Invalid request',400);}
    if(f.get('csrf')!==session.csrf) return response('Forbidden',403);
    if(path==='/auth/logout'){await db.prepare('DELETE FROM hpa_sessions WHERE digest=?').bind(session.digest).run();return redirect('/login',sessionCookie('',0));}
    if(session.role!=='admin') return response('Forbidden',403);
    const target=f.get('username');if(target===session.username) return response('Use sign out',400);
    await db.prepare('DELETE FROM hpa_sessions WHERE username=?').bind(target).run();return redirect('/account');
   }
   if(path==='/admin/activity/reset'&&request.method==='POST') {
    if(session.role!=='admin'||request.headers.get('Origin')!==url.origin)return response('Forbidden',403);
    let f;try{f=await formData(request);}catch{return response('Invalid request',400);}
    if(f.get('csrf')!==session.csrf)return response('Forbidden',403);
    const target=f.get('username');if(!TRACKED_USERS.includes(target)||f.get('confirm')!=='reset-activity')return response('Invalid reset',400);
    await db.batch([db.prepare('DELETE FROM hpa_visits WHERE username=?').bind(target),db.prepare('DELETE FROM hpa_access_events WHERE username=?').bind(target)]);
    return json({ok:true,username:target});
   }
   if(path==='/auth/activity'&&request.method==='POST') return recordActivity(request,url,db,session);
   if(path==='/admin/activity'&&request.method==='GET') {if(session.role!=='admin')return response('Forbidden',403);return activityReport(url,db);}
   if(path==='/account'&&request.method==='GET') {
    const users=session.role==='admin'?(await db.prepare('SELECT u.username,u.role,COUNT(s.digest) AS sessions FROM hpa_users u LEFT JOIN hpa_sessions s ON u.username=s.username AND s.expires>? GROUP BY u.username,u.role ORDER BY u.username').bind(Math.floor(Date.now()/1000)).all()).results:[];
    return accountPage(session,users);
   }
   if(!['GET','HEAD'].includes(request.method)) return response('Method not allowed',405,{'Allow':'GET, HEAD'});
   if(path.startsWith('/auth/')) return response('Not found',404);
   if(path.startsWith('/admin/'))return response('Not found',404);
   const asset=await env.ASSETS.fetch(request);
   const result=new Response(asset.body,asset);
   const guide=/^\/guides\/HPA_Professor_Guide_(FA|EN)\.pdf$/.exec(path);
   if(guide&&asset.status===200){result.headers.set('Content-Disposition',`attachment; filename="HPA_Professor_Guide_${guide[1]}.pdf"`);if(request.method==='GET'&&TRACKED_USERS.includes(session.username))await db.prepare('INSERT INTO hpa_access_events(username,kind,at) VALUES(?,?,?)').bind(session.username,'guide-'+guide[1].toLowerCase(),Date.now()).run();}
   for(const [k,v]of Object.entries(headers)) result.headers.set(k,v);
   return result;
  } catch(error) {
   // A binding or database failure must never fall through to public assets.
   console.error('HPA authentication unavailable:',error.message);
   return page('ورود موقتاً در دسترس نیست','<main><div class="brand">HUMAN POWER FLIGHT</div><h1>ورود موقتاً در دسترس نیست</h1><p>لطفاً کمی بعد دوباره امتحان کنید.</p></main>',false,503);
  }
 }
};
