import {installGuide} from './guide-ui.js';
import {startActivity} from './activity-client.js';
import {installFeedback} from './feedback-ui.js';
(async()=>{
 const r=await fetch('/auth/me',{cache:'no-store'});
 if(!r.ok){location.replace('/login?next='+encodeURIComponent(location.pathname+location.search));return;}
 const user=await r.json(),host=document.querySelector('.header-actions')||document.querySelector('header');
 if(host){const link=document.createElement('a');link.className='hpa-account-access';link.setAttribute('data-no-translate','');link.style.cssText='font:12px/1.7 Vazirmatn,system-ui,sans-serif;color:#dfc493;text-decoration:none;border:1px solid #dfc49355;border-radius:8px;padding:7px 10px;white-space:nowrap;display:inline-block;max-width:100%';const renderAccount=()=>{const en=document.documentElement.lang.toLowerCase().startsWith('en');link.href='/account?lang='+(en?'en':'fa');link.dir=en?'ltr':'rtl';link.lang=en?'en':'fa';const name=user.role==='guest'?(en?'Guest':'مهمان'):user.username;link.textContent=name+' · '+(en?'Account':'حساب');};renderAccount();host.append(link);new MutationObserver(renderAccount).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});}
 try{installGuide(user);}catch(e){console.error('Project guide unavailable',e);}
 try{startActivity(user);}catch(e){console.error('Activity unavailable',e);}
 try{installFeedback(user);}catch(e){console.error('Feedback unavailable',e);}
 addEventListener('pageshow',async e=>{if(e.persisted){const check=await fetch('/auth/me',{cache:'no-store'});if(!check.ok)location.replace('/login');}});
})().catch(()=>location.replace('/login'));
