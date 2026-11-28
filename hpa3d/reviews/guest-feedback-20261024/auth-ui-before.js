import {installGuide} from './guide-ui.js';
import {startActivity} from './activity-client.js';
(async()=>{
 const r=await fetch('/auth/me',{cache:'no-store'});
 if(!r.ok){location.replace('/login?next='+encodeURIComponent(location.pathname+location.search));return;}
 const user=await r.json(),host=document.querySelector('.header-actions')||document.querySelector('header');
 if(host){const link=document.createElement('a');link.href='/account';link.textContent=user.username+' · حساب / Account';link.dir='ltr';link.setAttribute('data-no-translate','');link.style.cssText='font:12px system-ui;color:#dfc493;text-decoration:none;border:1px solid #dfc49355;border-radius:8px;padding:7px 10px;white-space:nowrap;display:inline-block;max-width:100%';host.append(link);}
 try{installGuide(user);startActivity(user);}catch(e){console.error('Project guide unavailable',e);}
 addEventListener('pageshow',async e=>{if(e.persisted){const check=await fetch('/auth/me',{cache:'no-store'});if(!check.ok)location.replace('/login');}});
})().catch(()=>location.replace('/login'));
