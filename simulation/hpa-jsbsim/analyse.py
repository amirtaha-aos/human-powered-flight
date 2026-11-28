"""Summarise stored JSBSim trajectories and check numerical/model invariants."""
from pathlib import Path
import json, sys, math, hashlib
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from runner import config, trim, forces, HERE

TITLES={
 'current-self':('طرح فعلی · بدون کمک','جرم ۱۱۷٫۶۳ کیلوگرم؛ بازده فرضی ملخ ۸۶٪. توان حرکت زمینی ۳۵۰ وات، صعود ۴۵۰ وات و کروز حداکثر ۳۰۱ وات.'),
 'current-assist':('طرح فعلی · کمک زمینی','طرح فعلی با کمک ۶۰ نیوتنی در تماس با زمین؛ توان زمینی خلبان ۳۰۰ وات. کمک پس از قطع تماس چرخ‌ها صفر است.'),
 'ideas80-self':('اصلاحات اولیه · بدون کمک','فرض کاهش ۴ کیلوگرم جرم، ۱۰٪ کاهش CD₀ و ۵۰٪ کاهش سطح معادل پسای سیم‌ها؛ بازده ملخ ۸۰٪. این کاهش‌ها هنوز در ساخت تحقق نیافته‌اند.'),
 'ideas80-assist':('اصلاحات اولیه · کمک زمینی','همان اصلاحات اولیه با کمک زمینی ۶۰ نیوتنی. هندسهٔ نمایشی ثابت است؛ وزن و پسا به‌صورت فرض سناریو تغییر کرده‌اند.'),
 'ideas75-assist':('حساسیت به ملخ · بازده ۷۵٪','اصلاحات اولیه و کمک زمینی، با کاهش بازده ملخ از ۸۰٪ به ۷۵٪؛ برای بررسی حساسیت نتیجه به بازده نصب‌شده.'),
 'target80-self':('هدف کم‌پساتر · بدون کمک','فرض کاهش ۴ کیلوگرم جرم، ۳۰٪ کاهش CD₀ و ۵۰٪ کاهش پسای سیم‌ها؛ بازده ملخ ۸۰٪. این یک هدف طراحی محقق‌نشده است.'),
 'target80-assist':('هدف کم‌پساتر · کمک زمینی · ۳۰ دقیقه','همان هدف کم‌پساتر با کمک زمینی ۶۰ نیوتنی. آزمون محاسباتی ۳۰ دقیقه‌ای، بدون خستگی بلندمدت زیر CP و بدون باد.'),
}

def main():
 results={n:json.loads((HERE/'results'/f'{n}.json').read_text()) for n in TITLES}
 manifest=[]
 for name,r in results.items():
  c=config(r['variant']);held=r['outcome']['holdsHeightForThisRun']
  result='حفظ ارتفاع در این آزمون محدود' if held else 'حفظ پرواز پایدار تأیید نشد'
  if r['stop']=='ground-contact':result='افت ارتفاع و تماس دوباره با زمین'
  if not r['liftoff']:result='برخاست پایدار ثبت نشد'
  summary=f"مدت اجرا {r['time']/60:.1f} دقیقه؛ ارتفاع پایان {r['outcome']['finalHeightM']:.2f} متر."
  if r.get('groundHops'):summary+=' جهش کوتاه اولیهٔ چرخ‌ها نیز ثبت شده است.'
  summary+=' تأیید پرواز واقعی نیست.'
  manifest.append({'id':name,'title':TITLES[name][0],'description':TITLES[name][1],'result':result,'summary':summary,'file':name+'.json','mass':c['mass'],'cg':c['cgVector']})
 (HERE/'viewer/manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
 fine=json.loads((HERE/'results/target80-fine.json').read_text());coarse=results['target80-assist']
 def value(r,key,t):return float(np.interp(t,[x['t'] for x in r['records']],[x[key] for x in r['records']]))
 delta={k:abs(value(fine,k,120)-value(coarse,k,120)) for k in ['h','v','theta','north']}
 delta['liftoff_s']=abs(fine['liftoff']['t']-coarse['liftoff']['t'])
 current=config('current');tr=trim(current,8.046539622259942)
 v=[tr['speed']*math.cos(tr['alpha']),0,tr['speed']*math.sin(tr['alpha'])];u=[tr['elevator'],tr['aileron'],0]
 _,_,f=forces(current,v,[0,0,0],u,tr['power']);derivatives=[]
 for i in range(3):
  uu=u.copy();uu[i]+=.001;_,_,ff=forces(current,v,[0,0,0],uu,tr['power']);derivatives.append(((ff['moment']-f['moment'])/.001).tolist())
 sourceHashes=json.loads((HERE/'source-hashes.json').read_text());root=HERE.parents[1]
 unchanged=all((root/p).is_file() and hashlib.sha256((root/p).read_bytes()).hexdigest()==h for p,h in sourceHashes.items())
 runnerHash=hashlib.sha256((HERE/'runner.py').read_bytes()).hexdigest()
 revisionMatch=all(r['runnerSHA256']==runnerHash for r in [*results.values(),fine])
 checks={'trimForceMomentBalance':tr['valid'] and tr['residualNorm']<1e-8,
 'controlSigns':derivatives[0][1]<0 and derivatives[1][0]>0 and derivatives[2][2]>0,
 'noHelperAfterLiftoff':all(r['checks']['maxHelperAfterLiftoffN']==0 for r in results.values()),
 'reserveLedger':all(r['checks']['reserveLedgerErrorJ']<1e-5 and r['remainingWprime']>=0 for r in results.values()),
 'allControlsBounded':all(all(a<=b+1e-8 for a,b in zip(r['checks']['maxControlsRad'],[current['elevatorLimit'],current['aileronLimit'],current['rudderLimit']])) for r in results.values()),
 'stepConvergence':delta['h']<.1 and delta['v']<.05 and delta['liftoff_s']<.2,
 'productionFilesUnchanged':unchanged,'resultsMatchRunnerRevision':revisionMatch}
 sensitivity=[]
 for label,changes in [('target',{}),('prop75',{'etaP':.75}),('CD0_plus20pct',{'cd0':config('target80')['cd0']*1.2}),('density1.06',{'rho':1.06})]:
  c={**config('target80'),**changes};speed=7.906239546242315*math.sqrt(1.225/c['rho']);r=trim(c,speed);sensitivity.append({'case':label,'powerW':r['power'],'speedMps':speed,'trimValid':r['valid']})
 report={'checks':checks,'dtConvergenceAt120s':delta,'momentDerivativesNmPerRad':derivatives,'sensitivity':sensitivity,'sourceFilesChecked':len(sourceHashes),'physicalValidation':False}
 (HERE/'results/validation.json').write_text(json.dumps(report,indent=2))
 plt.rcParams.update({'font.size':10,'axes.spines.top':False,'axes.spines.right':False,'figure.facecolor':'#f7f5ee','axes.facecolor':'#f7f5ee'})
 fig,axs=plt.subplots(2,2,figsize=(12,8),layout='constrained')
 colors=['#a74738','#d48145','#376c9a','#448d89','#936194','#8c9f4e','#1a624d']
 labels=['Current / self','Current / assisted','Ideas / eta 0.80 / self','Ideas / eta 0.80 / assisted','Ideas / eta 0.75 / assisted','Target / self','Target / assisted']
 for (name,r),color,label in zip(results.items(),colors,labels):
  records=r['records'];times=np.array([x['t'] for x in records])/60
  axs[0,0].plot(times,[x['h'] for x in records],c=color,label=label,lw=1.5)
  axs[0,1].plot(times,np.array([x['reserve'] for x in records])/1000,c=color,lw=1.5)
  axs[1,0].plot([x['t'] for x in records if x['t']<120],[x['v'] for x in records if x['t']<120],c=color,lw=1.5)
 for ax,title,x,y in [(axs[0,0],'Body-reference height','Time (min)','Height AGL (m)'),(axs[0,1],"Pilot W-prime balance (assumed model)",'Time (min)','Remaining W-prime (kJ)'),(axs[1,0],'Initial acceleration and climb','Time (s)','Airspeed (m/s)')]:ax.set(title=title,xlabel=x,ylabel=y);ax.grid(alpha=.15)
 groups=['Current','Ideas eta80','Ideas eta75','Target eta80'];powers=[results[n]['trim']['power'] for n in ['current-self','ideas80-self','ideas75-assist','target80-self']]
 axs[1,1].bar(groups,powers,color=['#a74738','#448d89','#936194','#1a624d']);axs[1,1].axhline(301,c='#a74738',ls='--',label='Assumed CP = 301 W');axs[1,1].axhline(.9*301,c='#666',ls=':',label='10% power margin');axs[1,1].set(title='Level-flight pedal power at study speed',ylabel='Power (W)',ylim=(0,365));axs[1,1].legend(fontsize=8)
 for i,p in enumerate(powers):axs[1,1].text(i,p+5,f'{p:.1f}',ha='center')
 axs[0,0].legend(fontsize=7,loc='upper right');fig.suptitle('JSBSim 6DoF · Unvalidated rigid-body feasibility study',fontsize=16)
 fig.savefig(HERE/'results/flight-comparison.png',dpi=180);plt.close(fig)
 lines=['# آزمون مستقل پرواز با JSBSim','',
 'موتور JSBSim 1.3.3 روی این دستگاه نصب و واقعاً اجرا شد. این بسته فایل قابل اجرای X-Plane نیست. XMLهای هواپیما به runner.py وابسته‌اند؛ نیروهای آیرودینامیکی را پایتون به موتور می‌دهد و JSBSim حرکت شش‌درجه‌آزادی، گرانش و تماس چرخ‌ها را حل می‌کند. پس استقلال حل حرکت، به معنی اعتبارسنجی مستقل فرض‌های آیرودینامیکی نیست.','',
 '**نتیجه:** طرح فعلی در شرایط فرضی از زمین جدا می‌شود، اما توان پایدار فرضی برای حفظ پرواز در سرعت مرجع کافی نیست. اصلاحات اولیه با بازده ملخ ۸۰٪ حاشیهٔ توان کمی دارند و با افت بازده به ۷۵٪ دوباره ناکافی می‌شوند. هدف کاهش بیشتر پسا در آزمون محدود نتیجهٔ بهتری دارد؛ این کاهش‌ها هنوز در یک طرح سازه‌ای و آزمون واقعی اثبات نشده‌اند.','',
 '## ورودی‌های مشترک','',
 '- طرح ملخ عقب، بال ۳۲ متر، سطح ۲۸ مترمربع، ملخ ۲٫۷۲ متر و دور فرضی ۲۳۰ rpm. جرم فعلی ۱۱۷٫۶۲۶ کیلوگرم؛ خلبان نمونه ۷۲٫۷ کیلوگرم.','- مرکز جرم و ممان‌های اینرسی از بودجهٔ اجزا تخمین زده شده‌اند؛ وزن‌کشی نشده‌اند. Ixx = 1515.34، Iyy = 200.57 و Izz = 1643.86 kg·m².','- توان پایدار CP = 301 W و W′ = 12.7 kJ؛ دادهٔ خلبان تیم نیست. توان زمینی بدون کمک ۳۵۰ وات و با کمک ۳۰۰ وات؛ پس از جدا شدن، صعود با ۴۵۰ وات تا حدود ۵ متر، سپس توان کروز min(CP, Ptrim + 3 W). مدل خستگی زیر CP و بازیابی ذخیره وجود ندارد.','- سرعت مرجع حدود ۸٫۰۵ متر بر ثانیه برای فعلی و ۷٫۹۱ برای سبک‌شده؛ از مطالعهٔ قبلی با نسبت هدف ۱٫۲ سرعت استال آمده است. این نسبت یک انتخاب مطالعه است، نه اثبات کفایت یا الزام عمومی تأییدشده. جدا شدن در شبیه‌ساز با تماس واقعی چرخ‌ها تعیین می‌شود، نه رسیدن به این سرعت.','- چگالی ثابت ۱٫۲۲۵ kg/m³، باد صفر، زمین صاف. بال صلب؛ اثر زمین، شکست، فلاتر و تغییرشکل لحاظ نشده‌اند.','- شیب برا از نظریهٔ بال محدود؛ زاویهٔ برا صفر −۹٫۲۳ درجه و Cm = −۰٫۲۴۳ از محاسبهٔ نازک‌بال روی مختصات ایرفویل پروژه. این‌ها قطبی کم‌رینولدزِ آزمایش‌شده نیستند. CLmax = 1.5 فرضی است؛ وارد شدن به محدودهٔ واماندگی به‌عنوان خروج از اعتبار ثبت می‌شود.','- راندمان، استال، مشتقات کنترل، میرایی و اصطکاک چرخ‌ها فرضی‌اند. کنترل‌کنندهٔ کمکی، کنترل انسان یا آزمون بدون کنترل نیست؛ فرمان‌ها واقعاً با گشتاور اثر می‌کنند و وضعیت به مسیر دلخواه چسبانده نمی‌شود.','',
 '## نتیجهٔ اجراها','',
 '| سناریو | توان افقی (W) | جدا شدن: زمان / مسافت | ذخیره پس از صعود (kJ) | ارتفاع پایان (m) | مدت (min) | نتیجه |','|---|---:|---|---:|---:|---:|---|']
 for m in manifest:
  r=results[m['id']];lift=r['liftoff'];rise=r['reached5'];lf=f"{lift['t']:.1f} s / {lift['distance']:.1f} m" if lift else 'ثبت نشد';res=f"{rise['reserve']/1000:.2f}" if rise else '—'
  lines.append(f"| {m['title']} | {r['trim']['power']:.1f} | {lf} | {res} | {r['outcome']['finalHeightM']:.2f} | {r['time']/60:.2f} | {m['result']} |")
 lines+=['','ارتفاع جدول برابر ارتفاع CG از زمین منهای ارتفاع اولیهٔ هندسی CG است؛ با تغییر پیچ دقیقاً برابر فاصلهٔ نزدیک‌ترین چرخ از زمین نیست. برخورد با زمین، تماس فرودگاه مدل‌شده است و فرود ایمن را اثبات نمی‌کند.','',
 'اصلاحات اولیه: ۴ کیلوگرم کاهش جرم در CG، ۱۰٪ کاهش CD₀، نصف‌شدن سطح معادل پسای سیم‌ها. هدف کم‌پساتر: همان کاهش جرم و سیم‌ها، با ۳۰٪ کاهش CD₀. در هر دو، اینرسی ثابت نگه داشته شده و هندسهٔ نمایشی ثابت است؛ این سناریوها جای طراحی واقعی سازه یا اثبات کاهش پسا را نمی‌گیرند.','',
 '## کمک زمینی ماژولار','',
 'قطع تماس کوتاه چرخ‌ها هنگام شتاب‌گیری از پرواز تثبیت‌شده تفکیک شده است. در سناریوهای کمکی یک جهش کوتاه و تماس مجدد اولیه ثبت می‌شود؛ تماس و میرایی توسط JSBSim حل می‌شوند و وضعیت هواپیما دست‌کاری نمی‌شود. کمک پس از اولین قطع تماس تشخیص‌داده‌شده قطع می‌ماند و هنگام تماس مجدد فعال نمی‌شود. جدول، جدا شدن نهایی پس از این جهش را نشان می‌دهد. کنترل پیچ نزدیک زمین تا رسیدن به ارتفاع کافی به‌تدریج از فرمان برخاست به کنترل سرعت منتقل می‌شود. این رفتار هنوز به آزمون ارابهٔ فرود و کنترل خلبان نیاز دارد.','',
 'برای مقایسه، نیروی ۶۰ نیوتنی با افزایش تدریجی طی ۲ ثانیه فقط در تماس چرخ‌ها اعمال شد؛ پس از جدا شدن، نیروی کمکی صفر است. نیرو در CG اعمال شده است تا نتیجهٔ انرژی از گشتاور احتمالی اتصال جدا شود. محل اتصال واقعی، رهاسازی، واژگونی، بار ضربه‌ای و جرم/اصطکاک ماژول مدل نشده‌اند. بنابراین نتیجه، اثبات کارایی یک لانچر ساخته‌شده نیست. این کمک فقط مسئلهٔ شتاب اولیه را کاهش می‌دهد؛ کمبود توان کروز را رفع نمی‌کند.','',
 '## بررسی‌های عددی','',
 f"اختلاف گام زمانی ۱/۱۲۰ و ۱/۲۴۰ ثانیه در سناریوی هدف با کمک، در ثانیهٔ ۱۲۰: ارتفاع {delta['h']:.5f} متر، سرعت {delta['v']:.5f} متر بر ثانیه، زمان جدا شدن {delta['liftoff_s']:.5f} ثانیه. این آزمون همگرایی عددی است، نه صحت فیزیکی ضرایب.",'']
 for k,vv in checks.items():lines.append(f'- {k}: {"PASS" if vv else "FAIL"}')
 lines+=['','آزمون پالس یک‌درجه‌ای الویتور به مدت نیم ثانیه در پرواز تریم نیز اجرا شد؛ فقط پاسخ مدل خطی و صلب اطراف تریم را نشان می‌دهد. نتایج کامل در results/target-pitch-pulse.json هستند.','',
 '## حساسیت هدف کم‌پساتر','',
 '| تغییر منفرد | توان افقی (W) | سرعت (m/s) |','|---|---:|---:|']
 for s in sensitivity:lines.append(f"| {s['case']} | {s['powerW']:.1f} | {s['speedMps']:.2f} |")
 lines+=['','## چه چیزی هنوز مانع نتیجهٔ قطعی است؟','',
 'توان واقعی خلبان، قطبی CL/CD/Cm در رینولدز کاری، نقشهٔ تراست/گشتاور ملخ نصب‌شده، وزن و CG واقعی، سختی بال و اتصالات، اثر آیرواِلاستیک، کنترل و تریم در تمام محدودهٔ سرعت، تندباد و گردش و رفتار نزدیک استال هنوز اعتبارسنجی نشده‌اند. این آزمون‌ها، آمادگی پرواز سرنشین‌دار یا عمر خستگی و مدت پرواز واقعی را تأیید نمی‌کنند. ادعای «۳۰ دقیقه پرواز» در اینجا صرفاً زمان حل محاسباتی با فرض نبود خستگی زیر CP است.','',
 '## اجرا و فایل‌ها','',
 'برای بازپخش، Launch.command را اجرا کنید؛ یا از ریشهٔ پروژه:','',
 '```sh\n.venv/bin/python simulation/hpa-jsbsim/serve.py --open\n```','',
 'برای تکرار محاسبات با Python 3.12 و numpy/scipy/matplotlib و JSBSim 1.3.3:','',
 '```sh\nPYTHONDONTWRITEBYTECODE=1 .venv/bin/python simulation/hpa-jsbsim/run_suite.py\n.venv/bin/python simulation/hpa-jsbsim/analyse.py\n```','',
 'JSBSim نصب‌شده در .deps مخصوص همین مک است؛ روی دستگاه دیگر از pip install jsbsim==1.3.3 استفاده کنید. XMLهای aircraft همراه runner.py اجرا می‌شوند. مدل سه‌بعدی viewer/model.json خروجی هندسهٔ پروژه است. replay یک نمایش خروجی محاسبه‌شده است و شبیه‌ساز تعاملی با فرمان زنده نیست. هیچ فایل پنل یا سایت منتشرشده تغییر نکرده است.','',
 '## منابع موتور حل','',
 '- [راهنمای رسمی JSBSim](https://jsbsim-team.github.io/jsbsim-reference-manual/)','- [بستهٔ رسمی JSBSim و ارتباط با FlightGear](https://pypi.org/project/jsbsim/)','- [رابط نیرو و گشتاور خارجی JSBSim](https://jsbsim-team.github.io/jsbsim/classJSBSim_1_1FGExternalForce.html)','']
 (HERE/'README_FA.md').write_text('\n'.join(lines))
 print(json.dumps(report,indent=2))
 if not all(checks.values()):sys.exit(2)

if __name__=='__main__':main()
