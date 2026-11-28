// Included in the private Worker. Guest browsing is explicit; inbox is admin-only.
const feedbackPages=new Set(['/', '/index.html',...['team','business','aerodynamics','flight-sizing','refinement','airframe-guide','endurance'].flatMap(p=>['/'+p,'/'+p+'.html','/'+p+'/'])]);
const feedbackKinds={criticism:['انتقاد','Criticism'],suggestion:['پیشنهاد','Suggestion'],question:['سؤال','Question']};
async function consumeBucket(db,bucket,max,seconds){
 const now=Math.floor(Date.now()/1000);
 const row=await db.prepare('INSERT INTO hpa_limits(bucket,hits,until) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN hpa_limits.until<=? THEN 1 ELSE hpa_limits.hits+1 END, until=CASE WHEN hpa_limits.until<=? THEN excluded.until ELSE hpa_limits.until END RETURNING hits,until').bind(bucket,now+seconds,now,now).first();
 return {limited:row.hits>max,retry:Math.max(1,row.until-now)};
}
function limitedFeedback(retry){const r=json({error:'feedback_rate_limited'},429);r.headers.set('Retry-After',String(retry));return r;}
async function guestLogin(request,url,db,session){
 if(request.headers.get('Origin')!==url.origin)return response('Forbidden',403);
 let f;try{f=await formData(request);}catch{return response('Invalid request',400);}
 const destination=nextPath(f.get('next'));
 if(session)return redirect(destination);
 const ipHash=await sha(request.headers.get('CF-Connecting-IP')||'local');
 const limit=await consumeBucket(db,'guest-ip:'+ipHash,120,900);
 if(limit.limited){const u=new URL('/login',url);u.searchParams.set('lang',f.get('lang')==='en'?'en':'fa');u.searchParams.set('next',destination);const r=login(u,f.get('lang')==='en'?'Too many guest entries. Please try again later.':'تعداد ورودهای مهمان زیاد است؛ کمی بعد دوباره امتحان کنید.',429);r.headers.set('Retry-After',String(limit.retry));return r;}
 const guest=await db.prepare("SELECT enabled FROM hpa_users WHERE username='guest' AND role='guest'").first();
 if(!guest?.enabled)return response('Guest access unavailable',403);
 const token=random(),digest=await sha(token),now=Math.floor(Date.now()/1000);
 await db.batch([
  db.prepare('INSERT INTO hpa_sessions(digest,username,csrf,expires) VALUES(?,?,?,?)').bind(digest,'guest',random(),now+HOURS*3600),
  db.prepare('DELETE FROM hpa_sessions WHERE expires<=?').bind(now),
  db.prepare('DELETE FROM hpa_limits WHERE until<=?').bind(now),
 ]);
 return redirect(destination,sessionCookie(token));
}
async function submitFeedback(request,url,db,session){
 if(request.headers.get('Origin')!==url.origin)return response('Forbidden',403);
 let f;try{f=await formData(request,32768);}catch{return json({error:'validation_error'},400);}
 if(f.get('csrf')!==session.csrf)return response('Forbidden',403);
 const id=f.get('submissionId')||'',messenger=f.get('messenger'),category=f.get('category'),message=(f.get('message')||'').replace(/\r\n?/g,'\n').trim(),pagePath=f.get('page')||'';
 const handle=(f.get('contact')||'').trim().replace(/^@/,'');
 const invalid=field=>json({error:'validation_error',field},400);
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))return invalid('submissionId');
 if(!['telegram','bale'].includes(messenger))return invalid('messenger');
 if(!/^[A-Za-z][A-Za-z0-9_]{2,31}$/.test(handle))return invalid('contact');
 if(!Object.hasOwn(feedbackKinds,category))return invalid('category');
 if(message.length<5||message.length>3000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(message))return invalid('message');
 if(!feedbackPages.has(pagePath))return invalid('page');
 const contact='@'+handle;
 const fields={messenger,contact,category,message,page:pagePath};
 const existing=await db.prepare('SELECT * FROM hpa_feedback WHERE id=?').bind(id).first();
 const same=row=>row.session_digest===session.digest&&Object.entries(fields).every(([k,v])=>row[k]===v);
 if(existing)return same(existing)?json({ok:true,id},200):json({error:'submission_conflict'},409);
 const limit=await consumeBucket(db,'feedback-session:'+session.digest,5,600);
 if(limit.limited)return limitedFeedback(limit.retry);
 const ipHash=await sha(request.headers.get('CF-Connecting-IP')||'local');
 const ipLimit=await consumeBucket(db,'feedback-ip:'+ipHash,120,600);
 if(ipLimit.limited)return limitedFeedback(ipLimit.retry);
 const insert=await db.prepare('INSERT OR IGNORE INTO hpa_feedback(id,session_digest,username,messenger,contact,category,message,page,created,status) VALUES(?,?,?,?,?,?,?,?,?,\'new\')').bind(id,session.digest,session.username,messenger,contact,category,message,pagePath,Date.now()).run();
 const saved=await db.prepare('SELECT * FROM hpa_feedback WHERE id=?').bind(id).first();
 if(!saved||!same(saved))return json({error:'submission_conflict'},409);
 return json({ok:true,id},insert.meta?.changes===0?200:201);
}
async function feedbackStatus(request,url,db,session){
 if(session.role!=='admin'||request.headers.get('Origin')!==url.origin)return response('Forbidden',403);
 let f;try{f=await formData(request);}catch{return response('Invalid request',400);}
 if(f.get('csrf')!==session.csrf)return response('Forbidden',403);
 const id=f.get('id'),status=f.get('status');
 if(!id||!['new','reviewed'].includes(status))return response('Invalid status',400);
 const old=await db.prepare('SELECT id FROM hpa_feedback WHERE id=?').bind(id).first();
 if(!old)return response('Not found',404);
 await db.prepare('UPDATE hpa_feedback SET status=? WHERE id=?').bind(status,id).run();
 return redirect('/admin/feedback?lang='+(f.get('lang')==='en'?'en':'fa')+'&updated=1');
}
async function feedbackReport(url,db,session){
 const en=url.searchParams.get('lang')==='en',t=(fa,eng)=>en?eng:fa;
 const status=['new','reviewed'].includes(url.searchParams.get('status'))?url.searchParams.get('status'):'all';
 const raw=Number(url.searchParams.get('offset')||0),offset=Number.isFinite(raw)?Math.max(0,Math.min(100000,Math.floor(raw))):0;
 const counts=(await db.prepare('SELECT status,COUNT(*) AS n FROM hpa_feedback GROUP BY status').all()).results;
 const total=counts.reduce((n,r)=>n+r.n,0),newCount=counts.find(r=>r.status==='new')?.n||0,selected=status==='all'?total:counts.find(r=>r.status===status)?.n||0;
 const where=status==='all'?'':'WHERE status=?';const args=status==='all'?[50,offset]:[status,50,offset];
 const rows=(await db.prepare(`SELECT id,username,messenger,contact,category,message,page,created,status FROM hpa_feedback ${where} ORDER BY created DESC,id DESC LIMIT ? OFFSET ?`).bind(...args).all()).results;
 const date=stamp=>new Intl.DateTimeFormat(en?'en-GB':'fa-IR',{timeZone:'Asia/Tehran',dateStyle:'medium',timeStyle:'short'}).format(new Date(stamp));
 const link=(at=0,language=en?'en':'fa')=>'/admin/feedback?lang='+language+'&status='+status+'&offset='+at;
 const body=`<main class="activity-main"><style>.feedback-top{display:flex;gap:14px;justify-content:space-between;flex-wrap:wrap}.feedback-inbox{display:grid;gap:16px}.feedback-item{border:1px solid #43545b;border-radius:16px;background:#1b2933;padding:20px;min-width:0}.feedback-item header{display:flex;gap:12px;justify-content:space-between;align-items:start;flex-wrap:wrap}.feedback-item h2{font-size:19px;margin:0}.feedback-status{border:1px solid #ba9d65;color:#e9d2a5;padding:3px 10px;border-radius:20px;font-size:12px}.feedback-status.done{border-color:#628d80;color:#b0d4c8}.feedback-meta{display:flex;gap:8px 22px;flex-wrap:wrap;margin:12px 0;color:#b7c7cf;font-size:13px}.feedback-message{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.95;color:#f0eadc;margin:16px 0}.feedback-item form{display:flex;justify-content:end}.feedback-item button{width:auto;margin:0;padding:7px 14px}.feedback-empty{text-align:center;padding:42px 20px;border:1px dashed #52636c;border-radius:16px}.feedback-ref{font:11px system-ui;color:#b7c7cf;overflow-wrap:anywhere}.feedback-filter{display:flex;gap:14px;align-items:end;flex-wrap:wrap;margin-bottom:24px}.feedback-filter label{margin:0}.feedback-filter button{width:auto;margin:0}.feedback-notice{color:#bddcca;border:1px solid #5d8579;padding:10px 16px;border-radius:10px}.feedback-contact{user-select:all}@media(max-width:650px){.feedback-item{padding:16px}.feedback-item form button{width:100%}.feedback-meta{display:grid;gap:5px}}</style><div class="feedback-top"><a href="/account">${t('حساب و مدیریت','Account & administration')}</a><a href="${link(offset,en?'fa':'en')}">${en?'فارسی':'English'}</a></div><div class="brand">SKY THETA TEAM / FEEDBACK</div><h1>${t('صندوق نظرات و پرسش‌ها','Feedback inbox')}</h1><p>${t('انتقادها، پیشنهادها و سؤال‌های بازدیدکنندگان؛ فقط مدیر این پیام‌ها و شناسه‌های تماس را می‌بیند.','Visitor criticism, suggestions and questions. Messages and contact handles are visible only to the administrator.')}</p>${url.searchParams.get('updated')==='1'?`<p class="feedback-notice" role="status">${t('وضعیت پیام به‌روزرسانی شد.','Message status updated.')}</p>`:''}<div class="report-grid"><div class="report-card"><small>${t('همهٔ پیام‌ها','All messages')}</small><b>${total}</b></div><div class="report-card"><small>${t('پیام جدید','New')}</small><b>${newCount}</b></div><div class="report-card"><small>${t('بررسی‌شده','Reviewed')}</small><b>${total-newCount}</b></div></div><form class="feedback-filter" method="get" action="/admin/feedback"><input type="hidden" name="lang" value="${en?'en':'fa'}"><label>${t('نمایش','Show')}<select name="status">${[['all','همه','All'],['new','جدید','New'],['reviewed','بررسی‌شده','Reviewed']].map(([v,fa,eng])=>`<option value="${v}" ${v===status?'selected':''}>${en?eng:fa}</option>`).join('')}</select></label><button type="submit">${t('نمایش پیام‌ها','Show messages')}</button></form><div class="feedback-inbox">${rows.map(r=>`<article class="feedback-item"><header><h2>${feedbackKinds[r.category]?.[en?1:0]||esc(r.category)}</h2><span class="feedback-status ${r.status==='reviewed'?'done':''}">${r.status==='reviewed'?t('بررسی‌شده','Reviewed'):t('جدید','New')}</span></header><div class="feedback-meta"><span>${r.messenger==='telegram'?t('تلگرام','Telegram'):t('بله','Bale')}: <bdi class="feedback-contact" dir="ltr">${esc(r.contact)}</bdi></span><span>${t('فرستنده','Sender')}: ${r.username==='guest'?t('مهمان','Guest'):esc(r.username)}</span><time>${esc(date(r.created))} · ${t('تهران','Tehran')}</time><span>${t('صفحه','Page')}: <bdi dir="ltr">${esc(r.page)}</bdi></span></div><div class="feedback-message" dir="auto">${esc(r.message)}</div><p class="feedback-ref" dir="ltr">${esc(r.id)}</p><form action="/admin/feedback/status" method="post"><input type="hidden" name="csrf" value="${esc(session.csrf)}"><input type="hidden" name="id" value="${esc(r.id)}"><input type="hidden" name="lang" value="${en?'en':'fa'}"><input type="hidden" name="status" value="${r.status==='reviewed'?'new':'reviewed'}"><button class="secondary" type="submit">${r.status==='reviewed'?t('بازگرداندن به جدید','Mark as new'):t('علامت‌گذاری به‌عنوان بررسی‌شده','Mark as reviewed')}</button></form></article>`).join('')||`<div class="feedback-empty">${t('هنوز پیامی در این بخش ثبت نشده است.','No messages in this view yet.')}</div>`}</div><p class="report-links">${offset?`<a href="${link(Math.max(0,offset-50))}">${t('پیام‌های جدیدتر','Newer messages')}</a>`:'<span></span>'}${offset+50<selected?`<a href="${link(offset+50)}">${t('پیام‌های قدیمی‌تر','Older messages')}</a>`:''}</p></main>`;
 return page(t('نظرات بازدیدکنندگان','Visitor feedback'),body,en);
}
