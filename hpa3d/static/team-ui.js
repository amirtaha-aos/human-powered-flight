import {report,members,tasks,reportDays,placement,selectTasks,totals,statusNames,toCSV} from './team-data.mjs';
const $=s=>document.querySelector(s);
const copy={
 skip:['رفتن به محتوا','Skip to content'],back:['بازگشت به پنل','Back to studio'],eyebrow:['تیم پروژه / مرور فعالیت‌ها','PROJECT TEAM / ACTIVITY REVIEW'],title:['مدیریت تیم','Team management'],intro:['یک تیم، یک مسیر مشترک؛ از طراحی پنل تا جزئیات پرنده.','One team. One shared direction. From the panel to the aircraft.'],gantt:['گانت‌چارت','Gantt chart'],timeline:['تایم‌لاین اعضا','Member timelines'],register:['جدول فعالیت‌ها','Activity register'],period:['بازهٔ گزارش','REPORTING PERIOD'],snapshot:['گزارش فعالیت‌های تیم','Team activity snapshot'],newMember:['عضو جدید','New member'],newMemberNote:['عضو جدید تیم؛ مشارکت فعلی فقط نقد و بررسی طرح است و مأموریت مستقلی تعریف نشده است.','New team member; the current contribution is limited to design critique and review, with no separate assignment.'],draftTitle:['پیش‌نویس فعالیت‌ها · در انتظار تأیید تیم','Activity draft · awaiting team confirmation'],draftNote:['زمان‌بندی و درصد پیشرفت، پیش‌نویس پیشنهادی تقسیم کار هستند و برای تأیید اعضای تیم آماده شده‌اند.','The schedule and progress figures form a proposed work-allocation draft awaiting team confirmation.'],peopleEyebrow:['مسئولیت‌ها و اعضا','PEOPLE & RESPONSIBILITIES'],membersTitle:['تیم طراحی','The design team'],all:['همهٔ اعضا','All members'],memberHint:['برای دیدن پروفایل و فعالیت‌های هر عضو، کارت او را انتخاب کنید.','Select a member to open their profile and focus the chart, timeline and register.'],searchLabel:['جست‌وجوی فعالیت','Search activities'],statusLabel:['وضعیت پیشنهادی','Proposed status'],reset:['پاک‌کردن فیلترها','Clear filters'],export:['دریافت جدول CSV ↓','Download table CSV ↓'],scheduleEyebrow:['۰۱ / برنامهٔ زمانی','01 / THE SCHEDULE'],ganttTitle:['همهٔ فعالیت‌ها، روی یک خط زمان','Every activity. One shared timeline.'],ganttHint:['محور زمان از چپ به راست است. برای جزئیات روی نوار فعالیت کلیک کنید؛ در موبایل جدول را افقی بکشید.','Time runs from left to right. Select a bar for details; swipe horizontally on mobile.'],timelineEyebrow:['۰۲ / مسیر هر عضو','02 / INDIVIDUAL WORKSTREAMS'],timelineTitle:['از اولین کار تا خروجی نهایی','From first steps to deliverables'],registerEyebrow:['۰۳ / جزئیات قابل مرور','03 / THE DETAIL'],draftShort:['پیش‌نویس فعالیت‌ها','ACTIVITY DRAFT'],tableCaption:['فعالیت‌های پیشنهادی تیم در بازهٔ گزارش','Proposed team activities during the reporting period'],footer:['پیش‌نویس تقسیم کار تیم برای بازبینی و تأیید اعضا؛ ساعت‌ها تخمینی هستند.','Work-allocation draft for team review and confirmation; hours are estimates.'],empty:['هیچ فعالیتی با این فیلترها پیدا نشد. فیلترها را پاک کنید.','No activities match these filters. Clear the filters to see all tasks.'],hours:['ساعت تخمینی','estimated hours'],activity:['فعالیت','activities'],allStatus:['همهٔ وضعیت‌ها','All statuses'],searchPlaceholder:['عنوان، نام عضو یا شناسه…','Title, member or task ID…'],close:['بستن جزئیات','Close details'],owner:['مسئول فعالیت','Owner'],output:['خروجی پیشنهادی','Proposed deliverable'],next:['گام بعدی برای بازبینی','Next review step'],progress:['پیشرفت نمونه','Illustrative progress'],taskLabel:['فعالیت / شناسه','ACTIVITY / ID'],range:['بازهٔ فعالیت','Activity dates'],sectionLabel:['بخش‌های مدیریت تیم','Team management sections'],workLabel:['فعالیت‌های تیم','Team activities']
};
let language='fa';
try{language=localStorage.getItem('hpa-language')==='en'?'en':'fa';}catch{}
const requested=new URLSearchParams(location.search).get('lang');
if(['en','fa'].includes(requested))language=requested;
let filters={owner:'all',status:'all',query:''};
const c=k=>copy[k][language==='fa'?0:1],l=value=>value[language];
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const n=value=>Number(value).toLocaleString(language==='fa'?'fa-IR':'en-GB');
const d=(iso,options={day:'numeric',month:'short'})=>new Intl.DateTimeFormat(language==='fa'?'fa-IR':'en-GB',{timeZone:'UTC',...options}).format(new Date(iso+'T00:00:00Z'));
const range=(start,end)=>`${d(start)} – ${d(end)}`;
const badge=status=>`<span class="status-badge"><i class="status-dot ${status}" aria-hidden="true"></i>${esc(l(statusNames[status]))}</span>`;
const stats=totals();
const memberTag=m=>m.newMember?`<span class="member-tag">${c('newMember')}</span>`:'';
const avatar=(m,className='avatar')=>m.photo?
 `<span class="${className} has-photo"><img src="${esc(m.photo)}" alt="${className==='profile-portrait'?esc(l(m.name)):''}" width="150" height="200" decoding="async"></span>`:
 `<span class="${className}" aria-hidden="true">${esc(l(m.initials))}</span>`;

function renderProfile(){
 const host=$('#member-profile'),m=members.find(m=>m.id===filters.owner);
 host.hidden=!m;
 if(!m){host.innerHTML='';return;}
 const ownTasks=tasks.filter(t=>t.owner===m.id),s=totals(ownTasks);
 const starts=ownTasks.map(t=>t.start).sort(),ends=ownTasks.map(t=>t.end).sort();
 const activeRange=ownTasks.length?range(starts[0],ends.at(-1)):'';
 host.style.setProperty('--member',m.color);
 host.innerHTML=`${avatar(m,'profile-portrait')}<div class="profile-info"><p class="eyebrow">${language==='fa'?'پروفایل عضو تیم':'TEAM MEMBER PROFILE'} ${memberTag(m)}</p><h3 id="profile-name">${esc(l(m.name))}</h3><p class="profile-role">${esc(l(m.role))}</p><div class="profile-facts"><span><b>${n(s.count)}</b> ${c('activity')}</span><span><b>${n(s.hours)}</b> ${c('hours')}</span><span>${activeRange}</span></div><p class="caption">${m.newMember?c('newMemberNote'):language==='fa'?'فعالیت‌های این عضو در گانت‌چارت و تایم‌لاین پایین صفحه نمایش داده می‌شوند.':'This member’s activities appear in the chart and timeline below.'}</p></div>`;
}

function renderMembers(){
 $('#all-members').setAttribute('aria-pressed',String(filters.owner==='all'));
 $('#members').innerHTML=members.map(m=>{
  const t=totals(tasks.filter(t=>t.owner===m.id));
  return `<button type="button" class="member-card" data-member="${m.id}" style="--member:${m.color}" aria-pressed="${filters.owner===m.id}" aria-controls="member-profile"><span class="member-card-top">${avatar(m)}${memberTag(m)}</span><strong>${esc(l(m.name))}</strong><span class="role">${esc(l(m.role))}</span><span class="member-meta"><span>${n(t.count)} ${c('activity')}</span><span>${n(t.hours)} ${c('hours')}</span></span><span class="member-track" aria-hidden="true"><span style="width:${t.progress}%"></span></span><span class="sr-only">${c('progress')}: ${n(t.progress)}%</span></button>`;
 }).join('');
 renderProfile();
}
function renderGantt(list){
 if(!list.length){$('#gantt').innerHTML=`<p class="empty">${c('empty')}</p>`;return;}
 const days=reportDays();
 const head=`<div class="gantt-header"><div class="gantt-label">${c('taskLabel')}</div>${days.map((day,i)=>`<div class="gantt-day ${i>0&&i%7===0?'week-two':''}"><time datetime="${day}">${d(day,{day:'numeric'})}</time><small>${d(day,{weekday:'short'})}</small></div>`).join('')}</div>`;
 const groups=members.map(m=>{
  const selected=list.filter(t=>t.owner===m.id);
  if(!selected.length)return '';
  return `<div style="--member:${m.color}"><div class="gantt-group"><span aria-hidden="true"></span>${esc(l(m.name))} · ${esc(l(m.role))}</div>${selected.map(t=>{
   const p=placement(t),label=`${l(t.title)} · ${range(t.start,t.end)} · ${l(statusNames[t.status])} · ${n(t.progress)}%`;
   return `<div class="gantt-row"><div class="gantt-label"><bdi class="task-id">${t.id}</bdi><span title="${esc(l(t.title))}">${esc(l(t.title))}</span></div><div class="gantt-track"><button type="button" class="gantt-bar" data-task="${t.id}" style="grid-column:${p.offset+1}/span ${p.span};--progress:${t.progress}%" title="${esc(label)}" aria-label="${esc(label)}">${t.id} · ${n(t.progress)}%</button></div></div>`;
  }).join('')}</div>`;
 }).join('');
 $('#gantt').innerHTML=`<div class="gantt-grid" style="--days:${days.length}">${head}${groups}</div>`;
}
function renderTimelines(list){
 $('#timelines').innerHTML=members.map(m=>{
  const selected=list.filter(t=>t.owner===m.id);
  if(!selected.length)return '';
  return `<article class="timeline-card" style="--member:${m.color}"><header class="timeline-person"><div class="timeline-identity">${avatar(m,'timeline-avatar')}<div><h3>${esc(l(m.name))} ${memberTag(m)}</h3><p>${esc(l(m.role))}</p></div></div><span class="count">${n(selected.length)} ${c('activity')}</span></header><ol class="timeline-list">${selected.map(t=>`<li><div class="timeline-date"><span>${range(t.start,t.end)}</span>${badge(t.status)}</div><button type="button" class="timeline-task" data-task="${t.id}">${esc(l(t.title))}</button><p>${esc(l(t.output))}</p></li>`).join('')}</ol></article>`;
 }).join('')||`<p class="empty">${c('empty')}</p>`;
}
function renderTable(list){
 const columns=language==='fa'?['عضو تیم','فعالیت','بازهٔ زمانی','ساعت تخمینی','پیشرفت نمونه','وضعیت نمونه','خروجی پیشنهادی']:['Team member','Activity','Dates','Est. hours','Sample progress','Sample status','Proposed deliverable'];
 $('#table-head').innerHTML=`<tr>${columns.map(s=>`<th scope="col">${s}</th>`).join('')}</tr>`;
 $('#table-body').innerHTML=list.map(t=>{
  const m=members.find(m=>m.id===t.owner);
  return `<tr><td><strong>${esc(l(m.name))}</strong><small>${esc(l(m.role))}</small></td><td><button type="button" class="table-task" data-task="${t.id}">${esc(l(t.title))}</button><small><bdi>${t.id}</bdi></small></td><td class="date-cell">${range(t.start,t.end)}</td><td>${n(t.hours)}</td><td>${n(t.progress)}%</td><td>${badge(t.status)}</td><td class="output-cell">${esc(l(t.output))}</td></tr>`;
 }).join('')||`<tr><td colspan="7" class="empty">${c('empty')}</td></tr>`;
}
function renderResults(){
 const list=selectTasks(filters),s=totals(list);
 const owner=filters.owner==='all'?c('all'):l(members.find(m=>m.id===filters.owner).name);
 $('#result-count').textContent=language==='fa'?`${owner} · ${n(s.count)} از ${n(stats.count)} فعالیت · ${n(s.hours)} ساعت تخمینی در این نما`:`${owner} · ${n(s.count)} of ${n(stats.count)} activities · ${n(s.hours)} estimated hours in this view`;
 $('#export-csv').disabled=!list.length;
 renderGantt(list);renderTimelines(list);renderTable(list);
}
function applyLanguage(){
 document.documentElement.lang=language;document.documentElement.dir=language==='fa'?'rtl':'ltr';
 document.title=`${c('title')} | Human Power Flight`;
 try{localStorage.setItem('hpa-language',language);}catch{}
 const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);
 document.querySelectorAll('[data-copy]').forEach(el=>el.textContent=c(el.dataset.copy));
 document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===language)));
 $('#task-search').placeholder=c('searchPlaceholder');
 $('#dialog-close').setAttribute('aria-label',c('close'));
 $('#section-nav').setAttribute('aria-label',c('sectionLabel'));
 $('#work-section').setAttribute('aria-label',c('workLabel'));
 const days=reportDays().length;
 $('#period-days').textContent=n(days);
 $('#period-days-label').textContent=language==='fa'?'روز':'DAYS';
 $('#period-label').textContent=`${range(report.start,report.end)} ${d(report.end,{year:'numeric'})}`;
 $('#period-secondary').textContent=language==='fa'?`${n(days)} روز تقویمی · به‌روزرسانی ${d(report.asOf)}`:`${n(days)} calendar days · as of ${d(report.asOf)}`;
 $('#period-secondary').dir=language==='fa'?'auto':'ltr';
 $('#status-filter').options[0].textContent=c('allStatus');
 for(const option of [...$('#status-filter').options].slice(1))option.textContent=l(statusNames[option.value]);
 const labels=language==='fa'?
 [['اعضای تیم',n(members.length),'مسیرهای طراحی و نقد و بررسی'],['فعالیت‌های پیشنهادی',n(stats.count),'فعالیت‌های ثبت‌شده در این بازه'],['حجم کار تخمینی',n(stats.hours)+' ساعت','جمع کل در این پیش‌نویس'],['پیشرفت نمونه',n(stats.progress)+'٪','میانگین وزنی بر اساس ساعت تخمینی']]:
 [['TEAM MEMBERS',n(members.length),'Design workstreams and design review'],['PROPOSED ACTIVITIES',n(stats.count),'Activities recorded in this period'],['ESTIMATED EFFORT',n(stats.hours)+' h','Total for this illustrative draft'],['ILLUSTRATIVE PROGRESS',n(stats.progress)+'%','Weighted by estimated task hours']];
 $('#summary').innerHTML=labels.map(([label,value,note])=>`<div class="stat"><label>${label}</label><div class="stat-value">${value}</div><small>${note}</small></div>`).join('');
 $('#legend').innerHTML=Object.keys(statusNames).map(s=>badge(s)).join('');
 renderMembers();renderResults();
}
function openTask(id){
 const t=tasks.find(t=>t.id===id);if(!t)return;
 const m=members.find(m=>m.id===t.owner);
 $('#task-detail').innerHTML=`<div style="--member:${m.color}"><span class="draft-pill">${c('draftShort')} · <bdi>${t.id}</bdi></span><h2 class="detail-heading" id="task-title">${esc(l(t.title))}</h2><p class="detail-owner">${esc(l(m.name))} · ${esc(l(m.role))}</p>${badge(t.status)}<div class="detail-metrics"><div><small>${c('range')}</small><strong>${range(t.start,t.end)}</strong></div><div><small>${c('hours')}</small><strong>${n(t.hours)}</strong></div><div><small>${c('progress')}</small><strong>${n(t.progress)}%</strong></div><div><small>${c('period')}</small><strong>${range(report.start,report.end)}</strong></div></div><div class="detail-body"><h3>${c('output')}</h3><p>${esc(l(t.output))}</p><h3>${c('next')}</h3><p>${esc(l(t.next))}</p></div><p class="detail-note">${c('draftNote')}</p></div>`;
 $('#task-dialog').showModal();
}
document.addEventListener('click',event=>{
 const member=event.target.closest('[data-member]');
 if(member){filters.owner=filters.owner===member.dataset.member?'all':member.dataset.member;renderMembers();renderResults();$(`[data-member="${member.dataset.member}"]`).focus({preventScroll:true});}
 const task=event.target.closest('[data-task]');if(task)openTask(task.dataset.task);
 const lang=event.target.closest('[data-lang]');if(lang){language=lang.dataset.lang;applyLanguage();}
});
$('#all-members').addEventListener('click',()=>{filters.owner='all';renderMembers();renderResults();});
$('#task-search').addEventListener('input',event=>{filters.query=event.target.value;renderResults();});
$('#status-filter').addEventListener('change',event=>{filters.status=event.target.value;renderResults();});
$('#reset-filters').addEventListener('click',()=>{filters={owner:'all',status:'all',query:''};$('#task-search').value='';$('#status-filter').value='all';renderMembers();renderResults();});
$('#dialog-close').addEventListener('click',()=>$('#task-dialog').close());
$('#task-dialog').addEventListener('click',event=>{if(event.target===$('#task-dialog')){const rect=event.target.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)event.target.close();}});
$('#export-csv').addEventListener('click',()=>{
 const url=URL.createObjectURL(new Blob([toCSV(selectTasks(filters),language)],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=`HPA_Team_Draft_${report.start}_${report.end}_${language.toUpperCase()}.csv`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
});
applyLanguage();
