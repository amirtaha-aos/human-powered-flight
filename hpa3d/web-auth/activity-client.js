import {ActiveClock,pageKey} from './activity-core.mjs';
export function startActivity(user){
 const page=pageKey(location.pathname);if(!user.activityTracked||!page)return;
 let visit=null,timer=null,lastMove=0,stopped=false,clock=new ActiveClock(performance.now());
 clock.state(performance.now(),!document.hidden,document.hasFocus());
 function context(){const q=new URLSearchParams(location.search),design=page==='endurance'?'endurance30':page==='refinement'?'refined':page==='flight-sizing'?'baseline':q.get('design')==='baseline'?'baseline':'refined';return {layout:page==='endurance'?'pusher':q.get('layout')==='tractor'?'tractor':'pusher',design,language:document.documentElement.lang==='en'?'en':'fa',variant:page==='endurance'?(document.querySelector('#case')?.value||'endurance30'):''};}
 function section(){if(document.querySelector('#professor-guide[open]'))return 'guide';if(page!=='studio')return 'page';if(document.querySelector('#study-dialog[open]'))return 'study';if(document.querySelector('#balance-dialog[open]'))return 'balance';if(document.querySelector('#help[open]'))return 'help';if(document.body.dataset.cockpit==='true')return 'cockpit';return ['assembly','drive','flight'].includes(document.body.dataset.workspace)?document.body.dataset.workspace:'assembly';}
 function send(kind,beacon=false){if(!visit||stopped)return;clock.step(performance.now());const total=Math.max(0,Math.round(clock.total-visit.base));if(kind==='tick'&&total===visit.sent)return;const body=new URLSearchParams({csrf:user.csrf,id:visit.id,page,section:visit.section,context:JSON.stringify(visit.context),kind,seq:String(visit.seq++),total:String(total)});visit.sent=total;
  const done=r=>{if(r?.status===401||r?.status===403){stopped=true;clearInterval(timer);}};
  if(beacon&&navigator.sendBeacon?.('/auth/activity',body))return;
  fetch('/auth/activity',{method:'POST',body,keepalive:true,cache:'no-store'}).then(done).catch(()=>{});
 }
 function update(){clock.step(performance.now());const s=section(),c=context(),key=s+JSON.stringify(c);if(!visit||visit.key!==key){if(visit)send('close');visit={id:crypto.randomUUID(),section:s,context:c,key,base:clock.total,seq:0,sent:-1};send('open');}}
 const interact=()=>{clock.interact(performance.now());};
 for(const type of ['pointerdown','keydown','scroll','touchstart'])addEventListener(type,interact,{passive:true,capture:true});
 addEventListener('pointermove',()=>{const now=performance.now();if(now-lastMove>1000){lastMove=now;clock.interact(now);}},{passive:true});
 document.addEventListener('visibilitychange',()=>{clock.state(performance.now(),!document.hidden,document.hasFocus());if(document.hidden)send('tick',true);else{clock.interact(performance.now());update();}});
 addEventListener('blur',()=>{clock.state(performance.now(),!document.hidden,false);send('tick',true);});
 addEventListener('focus',()=>{clock.state(performance.now(),!document.hidden,true);clock.interact(performance.now());update();});
 addEventListener('pagehide',()=>{send('close',true);visit=null;clearInterval(timer);});
 addEventListener('pageshow',e=>{if(e.persisted){clock=new ActiveClock(performance.now());clock.state(performance.now(),!document.hidden,document.hasFocus());update();start();}});
 document.addEventListener('change',()=>queueMicrotask(update));
 new MutationObserver(()=>update()).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['data-workspace','data-cockpit','open','lang']});
 let ticks=0;function start(){clearInterval(timer);timer=setInterval(()=>{update();if(++ticks%15===0)send('tick');},1000);}update();start();
}
