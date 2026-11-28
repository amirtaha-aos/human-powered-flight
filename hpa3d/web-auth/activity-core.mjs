// Timing is an estimate of active foreground use, not proof of reading.
export class ActiveClock {
 constructor(now,{idleMs=60000,maxGapMs=5000}={}){this.last=now;this.input=now;this.total=0;this.visible=true;this.focused=true;this.idleMs=idleMs;this.maxGapMs=maxGapMs;}
 step(now){const gap=now-this.last;if(this.visible&&this.focused&&gap>=0&&gap<=this.maxGapMs)this.total+=Math.max(0,Math.min(now,this.input+this.idleMs)-this.last);this.last=now;return Math.round(this.total);}
 interact(now){this.step(now);this.input=now;}
 state(now,visible,focused){this.step(now);this.visible=visible;this.focused=focused;}
}
export const pageKey=path=>({'/':'studio','/index':'studio','/aerodynamics':'aerodynamics','/flight-sizing':'flight-sizing','/refinement':'refinement','/airframe-guide':'airframe-guide','/endurance':'endurance','/business':'business','/team':'team'}[path.replace(/\.html$/,'').replace(/\/$/,'')||'/']||null);
