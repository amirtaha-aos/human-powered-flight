// Shared by the UI and regression checks. A frozen scene must never imply flight.
export function flightStatus(s,running,horizon=false,en=false){
 const say=(fa,eng)=>en?eng:fa;
 if(s.terminated)return say('محاسبه متوقف شد: ','Calculation stopped: ')+({
  'aero-envelope':say('خروج از دامنهٔ آیرودینامیکی','aerodynamic envelope exceeded'),
  'lateral-envelope':say('خروج از دامنهٔ مدل رادر','rudder-model envelope exceeded'),
  'ground-contact':say('تماس با زمین','ground contact'),runway:say('خروج از باند','runway excursion')
 }[s.stopReason]??s.stopReason);
 if(horizon)return say('پایان بازهٔ ۱۵ دقیقه‌ای؛ محاسبه متوقف است','15-minute horizon reached; calculation stopped');
 if(!running)return s.time>0?say('مکث؛ زمان و فیزیک متوقف‌اند','Paused; time and physics are frozen'):say('آمادهٔ آزمون','Ready for test');
 if(!s.airborne)return say('در حال محاسبه · حرکت روی باند','Running · ground roll');
 return say('در حال محاسبه · ','Running · ')+(s.vz>.005?say('صعود','climbing'):s.vz<-.005?say('نزول','descending'):say('تقریباً افقی','approximately level'));
}
export function energyMessage(s,en=false){
 if(!s.airborne)return en?'Pedal power is shared between the wheel and propeller; no external launch energy.':'توان رکاب میان چرخ و ملخ تقسیم می‌شود؛ انرژی کمکی خارجی نداریم.';
 if(s.vz>.005&&s.excessPower<0)return en?'Climbing while slowing down: stored speed is being converted to height; total energy is falling.':'صعود همراه با مصرف سرعت قبلی؛ انرژی جنبشی به ارتفاع تبدیل می‌شود و انرژی کل کاهش می‌یابد.';
 if(s.excessPower< -1)return en?'Power deficit: speed and/or height must decrease. A nose-up attitude does not mean climbing.':'کسری توان: سرعت و/یا ارتفاع باید کم شود. دماغهٔ رو به بالا به معنی صعود نیست.';
 return en?'Energy rate = thrust × airspeed − drag × airspeed. VS is the actual rate of height change.':'نرخ انرژی = تراست × سرعت هوا − پسا × سرعت هوا. VS نرخ واقعی تغییر ارتفاع است.';
}
