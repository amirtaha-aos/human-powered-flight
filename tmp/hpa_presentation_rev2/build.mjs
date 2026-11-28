import fs from 'node:fs/promises';
import path from 'node:path';
import { Presentation, PresentationFile } from '@oai/artifact-tool';
import {Canvas,FontLibrary} from '/Users/amirtaha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@oai/artifact-tool/node_modules/skia-canvas/lib/index.mjs';
import { resolvePresentationFont, applyPresentationChartFont, finalizePresentation } from '/Users/amirtaha/.codex/plugins/cache/openai-primary-runtime/presentations/26.1013.11914/skills/presentations/container_tools/artifact_tool_utils.mjs';

const ROOT='/Users/amirtaha/Documents/New project';
const TMP=path.join(ROOT,'tmp/hpa_presentation_rev2');
const OUT=path.join(ROOT,'output/hpa_presentation');
const SKILL='/Users/amirtaha/.codex/plugins/cache/openai-primary-runtime/presentations/26.1013.11914/skills/presentations';
const PY='/Users/amirtaha/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3';
const assets=path.join(ROOT,'tmp/hpa_report/assets');
const eng=path.join(ROOT,'tmp/hpa_report_engineering');
const FONT=resolvePresentationFont({fontFamily:'Helvetica Neue'});
const FA='B Nazanin';
FontLibrary.use(FA,['/Users/amirtaha/Library/Fonts/B-NAZANIN.TTF']);
const metrics=new Canvas(1,1).getContext('2d');metrics.font='31px "B Nazanin"';metrics.direction='rtl';
const C={ink:'#262B2D',cream:'#F4F2ED',blue:'#527485',teal:'#347C80',gold:'#B9975B',muted:'#677174',grid:'#D8DAD7',red:'#A6574C',white:'#FFFFFF'};
const P=Presentation.create({slideSize:{width:1280,height:720}});
P.theme.defaultFont=FONT;
P.theme.colorScheme={name:'HPA charcoal and slate',themeColors:{accent1:C.teal,accent2:C.gold,accent3:C.blue,accent4:C.red,accent5:C.muted,accent6:C.grid,bg1:C.white,bg2:C.cream,tx1:C.ink,tx2:C.muted,dk1:'#000000',dk2:C.ink,lt1:C.white,lt2:C.cream,hlink:C.blue,folHlink:C.teal}};

function text(s,value,x,y,w,h,size=26,color=C.ink,bold=false,align='left'){
 const sh=s.shapes.add({geometry:'textbox',name:value.slice(0,60),position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});
 sh.text=value;sh.text.style={typeface:FONT,fontSize:size,color,bold,alignment:align,verticalAlignment:'top',autoFit:'none',insets:0,wrap:'square'};return sh;
}
function slide(title,n,{dark=false,sub=''}={}){
 const s=P.slides.add();s.background.fill=dark?C.ink:C.white;
 text(s,title,56,42,1168,64,43,dark?C.cream:C.ink,true);
 if(sub)text(s,sub,58,112,1155,46,23,dark?'#C6CDCA':C.muted);
 text(s,'HPA DESIGN  /  CONCEPT STUDY',58,693,650,18,12,dark?'#829497':'#8E999A');
 text(s,String(n).padStart(2,'0'),1174,674,50,25,17,dark?'#A9B4B4':C.muted,false,'right');
 return s;
}
function note(s,v){s.speakerNotes.text=v;}
function foot(s,v,dark=false){text(s,v,58,657,1080,44,16,dark?'#C6CDCA':C.muted);}
async function picture(s,file,x,y,w,h,crop){
 const b=await fs.readFile(file);
 return s.images.add({blob:b,contentType:'image/png',alt:path.basename(file),fit:'contain',position:{left:x,top:y,width:w,height:h},...(crop?{crop}:{} )});
}
function table(s,values,x,y,w,h,widths){
 const t=s.tables.add({rows:values.length,columns:values[0].length,left:x,top:y,width:w,height:h,columnWidths:widths,values});
 t.borders.assign({fill:C.grid,width:.7});
 for(let r=0;r<values.length;r++)for(let c=0;c<values[0].length;c++){
  const cell=t.getCell(r,c);cell.fill=r===0?C.ink:(r%2?C.cream:C.white);
  cell.text.style={typeface:FONT,fontSize:r===0?21:23,color:r===0?C.white:C.ink,bold:r===0,alignment:c===0?'left':'right',verticalAlignment:'middle',insets:10};
 }
 return t;
}
function chart(s,type,config){
 // Presentation precision stays within Excel's numeric storage while the source CSV retains the full model output.
 config={...config,series:config.series?.map(series=>({...series,...(series.values?{values:series.values.map(v=>v===null?v:Number(v.toPrecision(8)))}:{}),...(series.xValues?{xValues:series.xValues.map(v=>v===null?v:Number(v.toPrecision(8)))}:{})}))};
 const ch=s.charts.add(type,{chartFill:'none',chartLine:{fill:'none',width:0},plotAreaFill:'none',plotAreaLine:{fill:'none',width:0},...config});
 applyPresentationChartFont(ch,{fontFamily:FONT});return ch;
}
const axis={textStyle:{fontSize:20,fill:C.muted},line:{fill:C.grid,width:1},numberFormatCode:'0'};
const grid={fill:C.grid,width:.7};
const source='Source: HPA Comprehensive Report L2, English edition, 14 October 2026. Local engineering model and supporting CSV data. Values are conceptual model outputs or stated design assumptions.';

// 1. Revised cover with the exact author names and their English transliterations.
{
 const s=P.slides.add();s.background.fill='#151D24';
 text(s,'Human-Powered Aircraft',56,40,1168,90,62,C.cream,true);
 text(s,'Concept design, engineering assessment and cost comparison',60,133,1140,48,27,'#CCD6D4');
 await picture(s,path.join(assets,'app_assembly_fa.png'),62,195,1154,235,{left:55/736,top:260/859,right:25/736,bottom:312/859});
 text(s,'DESIGN TEAM',60,457,1120,31,18,C.gold,true);
 const authors=[
  ['امیرطاها کاظم خانی','Amirtaha Kazem Khani',60,499],
  ['امیر مهدی دهقان زاده','Amir Mehdi Dehghan Zadeh',451,499],
  ['طاها طبیبیان','Taha Tabibian',842,499],
  ['امیر محمد شهبازی','Amir Mohammad Shahbazi',60,583],
  ['اسما یعقوبی','Asma Yaghoubi',451,583]
 ];
 for(const [fa,en,x,y] of authors){
   // Keep the editable Persian words in explicit right-to-left order.
   let edge=x+370;
   for(const word of fa.split(' ')){
    const width=Math.ceil(metrics.measureText(word).width)+24;
    const a=text(s,word,edge-width,y,width,42,31,C.cream,false,'right');
    a.text.style={typeface:FA,fontSize:31,color:C.cream,alignment:'right',verticalAlignment:'top',autoFit:'none',insets:0,wrap:'none'};
    edge-=width+12;
   }
   text(s,en,x,y+43,370,30,21,'#BECAC8',false,'right');
 }
 text(s,'Sharif University of Technology     Aircraft Design I',60,684,850,22,16,'#AEBABB');
 text(s,'October 2026',1010,684,210,22,16,'#AEBABB',false,'right');
 note(s,`${source}\nAuthors exactly as supplied: امیرطاها کاظم خانی، امیر مهدی دهقان زاده، طاها طبیبیان، امیر محمد شهبازی، اسما یعقوبی. English transliterations follow the report. The image is the real application model, not a photograph of a built aircraft. The pusher is the selected concept, subject to power, structure and drivetrain redesign.`);
}
// 2. Geometry has its own uncluttered slide.
{
 const s=slide('Airframe geometry',2,{sub:'A long-span wing with rounded planar tips and a lightweight enclosed pod'});
 await picture(s,path.join(eng,'figures/11_pusher_geometry.png'),36,175,790,438,{left:.025,top:.09,right:.015,bottom:.055});
 text(s,'24.0 m',872,181,350,68,53,C.teal,true);
 text(s,'Wing span',875,251,345,34,24,C.muted);
 text(s,'19.07 m²',872,330,350,68,53,C.ink,true);
 text(s,'Wing area',875,400,345,34,24,C.muted);
 text(s,'30.2',872,478,350,68,53,C.gold,true);
 text(s,'Aspect ratio',875,548,345,34,24,C.muted);
 foot(s,'Carbon / epoxy structure, foam ribs and PET covering. Concept schematic, subject to structural redesign.');
 note(s,`${source}\nExact wing area 19.07043997854 m², span 24 m, MAC 0.81583456342 m, aspect ratio 30.204. Rounded final 0.5 m planar tips, without winglets. Diagram from report page 11. Material system describes the design intent, not a qualified laminate or manufacturing release.`);
}
// 3. Explicit mass basis and editable component budget.
{
 const s=slide('Mass budget and sizing basis',3,{sub:'The performance study uses a 72.7 kg research pilot'});
 chart(s,'bar',{position:{left:50,top:188,width:735,height:407},categories:['Wing','Body','Drive','Tail','Other','Reserve'],series:[{name:'Pusher aircraft mass',values:[12,5.1946683,5.17116,2.8,5.198432,4.683379],fill:C.teal,points:[{idx:5,fill:C.gold}]}],barOptions:{direction:'column',grouping:'clustered',gapWidth:70},hasLegend:false,dataLabels:{showValue:true,position:'outEnd',numberFormatCode:'0.0',textStyle:{fontSize:22,fill:C.ink}},xAxis:{...axis,textStyle:{fontSize:23,fill:C.ink},majorGridlines:null},yAxis:{...axis,min:0,max:14,majorUnit:4,title:{text:'Estimated mass (kg)',textStyle:{fontSize:20,fill:C.muted}},majorGridlines:grid}});
 table(s,[['Pusher sizing','kg'],['Aircraft and allowances','35.05'],['Research pilot','72.70'],['Total','107.75']],831,197,391,246,[280,111]);
 text(s,'CG: 1.751 m',834,490,380,50,33,C.teal,true);
 text(s,'Longitudinal position in the\nproject reference frame',836,549,380,66,24,C.muted);
 foot(s,'Masses are estimates. Reserve includes 2.68 kg contingency and 2.00 kg of unlocated equipment.');
 note(s,`${source}\nMass source: mass-groups.json. Pusher aircraft plus allowances = 35.047639 kg after 0.075714 kg bracing correction. Other = propeller 1.3 + landing gear 1.82 + controls/instruments 1.202718 + wing wire 0.875714 = 5.198432 kg. Reserve = 2.683379 unallocated + 2 equipment. The assumed equipment position is x=1.6 m, z=0.8 m. Sizing CG x=1.75073 m. These are design budgets, not measured component weights. The 60 kg pilot reference case totals 94.97 kg and is not the performance case on later slides.`);
}
// 3. Layout trade. Visible model crops show the sightline distinction.
{
 const s=slide('Tractor or pusher',4,{sub:'The rear propeller improves the forward view but adds transmission cost'});
 await picture(s,path.join(assets,'app_cockpit_tractor_en.png'),58,180,552,275,{left:55/736,top:155/859,right:20/736,bottom:325/859});
 await picture(s,path.join(assets,'app_cockpit_pusher_en.png'),669,180,552,275,{left:55/736,top:155/859,right:20/736,bottom:325/859});
 text(s,'TRACTOR',60,479,530,42,30,C.gold,true);
 text(s,'Shorter shaft and lower cash cost\nPropeller crosses the forward sightline',60,528,545,90,25);
 text(s,'PUSHER',672,479,530,42,30,C.teal,true);
 text(s,'Clearer forward view\nLonger shaft, more supports and testing',672,528,548,90,25);
 foot(s,'Concept choice: pusher. Installed propeller efficiency still needs measurement.');
 note(s,`${source}\nReport pages 10, 17, 19, 34, 39 and 55. Images are genuine application cockpit views, cropped to show the visible propeller and cockpit structure. They do not constitute a field-of-view certification. Longitudinal shaft length is 2.235 m for tractor and 5.685 m for pusher. Pusher cash budget is approximately 8% higher. The model assumes equal installed efficiencies, so it does not establish a general aerodynamic advantage for the pusher.`);
}
// 4. Powertrain.
{
 const s=slide('Pedals, shaft and propeller',5,{sub:'A shared pedal input drives the propeller and the wheels'});
 await picture(s,path.join(assets,'app_drive_close_fa.png'),54,181,752,320,{left:55/736,top:310/859,right:20/736,bottom:315/859});
 text(s,'Two belt stages and a 1:1 bevel drive',60,532,720,43,28,C.ink,true);
 text(s,'The clutch and freewheel manage ground drive.\nWheel assistance shares the same human power.',60,583,720,65,23,C.muted);
 table(s,[['Pusher specification','Value'],['Crank cadence','100 rpm'],['Overall speed ratio','2.30'],['Propeller diameter','2.72 m'],['Propeller speed','230 rpm'],['Longitudinal shaft','5.685 m']],841,184,381,322,[247,134]);
 text(s,'32° estimated shaft twist',842,541,380,48,29,C.red,true);
 text(s,'The shaft laminate and joints\nneed redesign and bench tests.',842,594,380,58,22,C.muted);
 note(s,`${source}\nReport pages 24–27 and 38. Inspired by Piotrowski et al., Applied Sciences 14(19), 8694 (2024), https://doi.org/10.3390/app14198694. Our dimensions and ratios are project assumptions, not that paper’s validated design. Ratios (40/20)×(46/40)=2.3, then 1:1 bevel. Crank 172.5 mm. Pusher torque tube OD/ID 30/27 mm, assumed G=5 GPa, total twist 32.080° at approximately 13.467 N·m and 350 W pedal input. Bearings do not remove accumulated torsion. Final catalogue belt lengths remain open. Propeller blade aerodynamic optimisation and thrust tests remain open. Cropped image shows the actual project powertrain visualisation.`);
}
// 5. Native editable power comparison.
{
 const s=slide('The sustained power gap',6,{sub:'Trimmed level flight with the 72.7 kg research pilot'});
 text(s,'355 W',58,200,335,98,76,C.teal,true);
 text(s,'Pusher pedal demand',61,297,328,47,27);
 text(s,'84 W',59,390,325,84,61,C.red,true);
 text(s,'Above the 271 W study target',61,481,330,78,26);
 chart(s,'bar',{position:{left:439,top:177,width:785,height:430},categories:['Study\ntarget','Research\nCP','Pusher','Tractor'],series:[{name:'Pedal power',values:[270.9,301,354.5251612233642,390.1618],fill:C.teal,points:[{idx:0,fill:C.blue},{idx:1,fill:C.muted},{idx:2,fill:C.teal},{idx:3,fill:C.gold}]}],barOptions:{direction:'column',grouping:'clustered',gapWidth:85},hasLegend:false,dataLabels:{showValue:true,position:'outEnd',numberFormatCode:'0" W"',textStyle:{fontSize:23,bold:true,fill:C.ink}},xAxis:{...axis,majorGridlines:null,textStyle:{fontSize:23,fill:C.ink}},yAxis:{...axis,min:0,max:450,majorUnit:100,majorGridlines:grid,title:{text:'Pedal power (W)',textStyle:{fontSize:20,fill:C.muted}}}});
 foot(s,'Research CP = 301 W. The study target uses 90% of CP. Team pilot power has not been measured.');
 note(s,`${source}\nReport pages 18–21. Pusher operating speed 9.32524 m/s, tractor 9.47546 m/s, both at 1.2 stall speed. Assumptions include CD0=0.014, mechanical efficiency 0.95, propeller efficiency 0.86. The lower pusher power mainly reflects the chosen CG and trim, not a demonstrated universal layout advantage. Trained research group n=9, mean mass 72.7 kg, CP=301 W, W′=12.7 kJ, from Chorley et al. (2020), https://doi.org/10.1007/s00421-020-04459-6. These group means are not an individual pilot qualification. Gap to target: 354.525−270.9=83.625 W.`);
}
// 6. Native ground-run evidence.
{
 const s=slide('Ground acceleration and takeoff',7,{sub:'Pusher ground-run calculation at 350 W, without external assistance'});
 const rows=(await fs.readFile(path.join(eng,'pusher_ground_run.csv'),'utf8')).trim().split(/\r?\n/).slice(1).map(r=>r.split(',').map(Number));
 const use=rows.filter((_,i)=>i%4===0||i===rows.length-1);
 chart(s,'scatter',{position:{left:57,top:183,width:746,height:419},series:[{name:'Pusher ground speed',xValues:use.map(r=>r[1]),values:use.map(r=>r[2]),line:{fill:C.teal,width:4},marker:{symbol:'none'}}],scatterOptions:{style:'line'},hasLegend:false,xAxis:{...axis,min:0,max:650,majorUnit:200,title:{text:'Ground distance (m)',textStyle:{fontSize:22,fill:C.muted}},majorGridlines:null},yAxis:{...axis,min:0,max:10,majorUnit:2,title:{text:'Speed (m/s)',textStyle:{fontSize:22,fill:C.muted}},majorGridlines:grid}});
 text(s,'609 m',861,193,350,81,62,C.teal,true);
 text(s,'To reach 9.33 m/s in 80 s',864,278,349,64,26);
 text(s,'8.78 kJ',861,383,350,70,53,C.ink,true);
 text(s,'Work reserve remaining\nfrom an initial 12.7 kJ',865,459,345,76,25,C.muted);
 text(s,'Climb at 0.1 m/s needs 485 W',60,602,1120,38,29,C.red,true);
 foot(s,'Rotation, liftoff and obstacle clearance remain unverified.');
 note(s,`${source}\nReport pages 21–23. Final ground result x=608.519 m, t=80.05 s, reserve=8.77755 kJ, target v=9.32524 m/s. This model solves ground acceleration to the target speed. It does not model a verified rotation or obstacle clearance. W′ consumption uses integral max(P−CP,0), without recovery. A model climb at 0.1 m/s needs 484.891 W. Climbing 5 m at that rate takes 50 s and consumes approximately 9.195 kJ above CP, greater than the remaining reserve. Launch assistance by itself would not fix the sustained-flight power shortfall.`);
}
// 7. Native structural evidence and material limits.
{
 const s=slide('Wing stiffness and structural limits',8,{sub:'A 2 g screening load exceeds the current stress and deflection targets'});
 const lines=(await fs.readFile(path.join(eng,'pusher_beam.csv'),'utf8')).trim().split(/\r?\n/);const rows=lines.slice(1).map(r=>r.split(',').map(Number)).filter((_,i)=>i%10===0);
 chart(s,'scatter',{position:{left:50,top:186,width:731,height:418},series:[{name:'Pusher deflection',xValues:rows.map(r=>r[0]),values:rows.map(r=>r[9]),line:{fill:C.teal,width:4},marker:{symbol:'none'}},{name:'Study limit',xValues:[0,12],values:[.6,.6],line:{fill:C.red,width:2,style:'dashed'},marker:{symbol:'none'}}],scatterOptions:{style:'line'},hasLegend:true,legend:{position:'bottom',overlay:false,textStyle:{fontSize:21,fill:C.ink}},xAxis:{...axis,min:0,max:12,majorUnit:4,title:{text:'Semispan station (m)',textStyle:{fontSize:20,fill:C.muted}},majorGridlines:null},yAxis:{...axis,min:0,max:2,majorUnit:.5,numberFormatCode:'0.0',title:{text:'Vertical deflection (m)',textStyle:{fontSize:20,fill:C.muted}},majorGridlines:grid}});
 table(s,[['Screen','Model / target'],['Peak stress','279 / 200 MPa'],['Tip deflection','1.80 / 0.60 m']],816,196,407,192,[178,229]);
 text(s,'Larger spar stiffness\nVerified laminate and joints\nProgressive static load tests',821,440,395,143,27,C.ink);
 foot(s,'Assumed equivalent material properties. Buckling, torsion and flutter still need assessment.');
 note(s,`${source}\nReport pages 28–30. Current pusher beam peak stress 278.827 MPa and tip deflection 1.80497 m under the 2 g screening case. Assumed allowable 200 MPa and deflection study limit 0.6 m. Equivalent E=70 GPa, cable E=100 GPa, spar wall 0.6 mm, cable diameter 2.5 mm. These are assumptions rather than tested laminate allowables. Large deflection limits the validity of the linear model. Estimated ultimate bracing force is 5.8 kN. Aerodynamic and structural interaction warrants further study: Vanderhoydonck et al. (2016), https://doi.org/10.3390/aerospace3030026.`);
}
// 8. Real application interface.
{
 const s=slide('The aircraft design application',9,{dark:true,sub:'An interactive workspace connects configuration choices to engineering calculations'});
 await picture(s,path.join(assets,'app_exploded_en.png'),55,183,717,421,{left:0,top:0,right:0,bottom:315/859});
 text(s,'Assembly and powertrain',822,188,400,42,28,C.cream,true);
 text(s,'Exploded views and component masses',823,237,398,62,23,'#C6CDCA');
 text(s,'Cockpit and airport',822,323,400,42,28,C.cream,true);
 text(s,'Camera controls and pilot fatigue model',823,372,398,63,23,'#C6CDCA');
 text(s,'Mass, flow and flight sizing',822,463,400,42,28,C.cream,true);
 text(s,'CG sensitivity and repeatable data export',823,514,398,65,23,'#C6CDCA');
 text(s,'This assembly screenshot shows an earlier 60 kg pilot reference case.',58,614,715,30,17,'#C6CDCA');
 foot(s,'Flow visualisation uses a reduced model. The airport animation does not validate flight capability.',true);
 note(s,`${source}\nReport pages 36–45. Image is the actual project application in its English assembly view. It retains its own legacy header readout of roughly 272 W with a 60 kg reference pilot. That value comes from an earlier simplified calculation and must not be combined with the final report’s trimmed K sizing result of 354.5 W at 72.7 kg pilot mass. The application has different visualisation and calculation modules. Flow uses lifting-line, a prescribed actuator-disk streamfunction and a potential body approximation. It is not validated viscous Navier–Stokes CFD. The latest sizing module is the source used for the report.`);
}
// 9. Native cost chart and editable arithmetic table.
{
 const s=slide('Cash budget by aircraft layout',10,{sub:'The pusher adds $1,683, approximately 8%, to the base cash estimate'});
 chart(s,'bar',{position:{left:51,top:177,width:700,height:416},categories:['Tractor','Pusher'],series:[{name:'Parts',values:[12184,12730],fill:C.teal},{name:'Tooling and ground tests',values:[4700,5500],fill:C.blue},{name:'Contingency',values:[4221,4558],fill:C.gold}],barOptions:{direction:'column',grouping:'stacked',overlap:100,gapWidth:100},hasLegend:true,legend:{position:'bottom',overlay:false,textStyle:{fontSize:18,fill:C.ink}},xAxis:{...axis,textStyle:{fontSize:25,fill:C.ink},majorGridlines:null},yAxis:{...axis,min:0,max:25000,majorUnit:5000,numberFormatCode:'$#,##0',majorGridlines:grid},dataLabels:{showValue:false}});
 table(s,[['Cash budget','USD'],['Tractor','$21,105'],['Pusher','$22,788'],['Pusher premium','$1,683']],790,202,431,246,[269,162]);
 text(s,'Longer shaft and extra supports\nMore tooling and verification',794,490,430,93,26);
 foot(s,'USD, October 2026 planning allowances. Includes 25% contingency. Team labour and flight testing excluded.');
 note(s,`${source}\nReport pages 33–34 and 58–59. Tractor parts 12,184 + tooling 2,200 + ground tests 2,500 = 16,884. Contingency 25%=4,221. Total 21,105. Pusher parts 12,730 + tooling 2,500 + ground tests 3,000 = 18,230. Contingency 25%=4,557.5, rounded to 4,558. Total 22,788. Premium=1,683 or 7.974%. Budget range: tractor 9,460–45,640 and pusher 10,230–49,420 USD. Prices are references, not purchase quotations. Labour estimate adds 21,250 / 23,250 USD respectively. Selected price references: Rock West tube https://www.rockwestcomposites.com/46707.html ; VXB bearing https://vxb.com/products/6006-2rs-bearing-30x55x13-sealed ; Aircraft Spruce resin https://www.aircraftspruce.com/catalog/cmpages/01-42150.php ; CST carbon https://www.cstsales.com/a-carbon-fiber-unidirectional-fabric.html . The report separates known prices from allowances.`);
}
// 11. Purchasing budget, grouped from the detailed component estimate.
{
 const s=slide('Where the parts budget goes',11,{sub:'Pusher component estimate, grouped by system, in USD'});
 chart(s,'bar',{position:{left:53,top:174,width:829,height:444},categories:['Small parts','Landing gear','Covering','Fuselage','Controls and instruments','Propeller','Powertrain','Wing structure'],series:[{name:'Pusher parts budget',values:[500,850,1000,1100,1150,1200,2898,4032],fill:C.teal,points:[{idx:7,fill:C.blue},{idx:6,fill:C.gold}]}],barOptions:{direction:'bar',grouping:'clustered',gapWidth:65},hasLegend:false,dataLabels:{showValue:true,position:'outEnd',numberFormatCode:'$#,##0',textStyle:{fontSize:21,fill:C.ink}},xAxis:{...axis,textStyle:{fontSize:23,fill:C.ink},majorGridlines:null},yAxis:{...axis,min:0,max:5000,majorUnit:1000,numberFormatCode:'$#,##0',majorGridlines:grid}});
 text(s,'$12,730',925,188,295,83,54,C.teal,true);
 text(s,'Base parts budget',928,275,290,67,26);
 text(s,'40%',925,394,295,81,62,C.gold,true);
 text(s,'Wing structure and\ncovering share',928,482,288,80,26,C.muted);
 foot(s,'Purchased materials include cutting waste and test coupons. Stock quantity is not installed mass.');
 note(s,`${source}\nSource: cost_comparison_usd.csv. Wing structure = reinforcement/resin 3282 + foam/adhesives 750 = 4032. Covering 1000. Fuselage 1100. Propeller 1200. Powertrain = crank/belts/pulleys/bevel 1300 + pusher shaft/couplings/bearings/mounts 1598 = 2898. Landing gear/ground drive 850. Controls/bracing 650 + instruments/seat/restraint 500 = 1150. Small parts 500. Sum=12730 USD. Wing structure plus covering share = 5032/12730 = 39.53%. The parts-only pusher premium is $546. Tooling, ground tests and contingency are on the previous slide. Supplier reference prices are estimating anchors, not aircraft-qualified selections. https://www.cstsales.com/a-carbon-fiber-unidirectional-fabric.html ; https://www.aircraftspruce.com/catalog/cmpages/divinycellfoam.php ; https://www.rockwestcomposites.com/46707.html .`);
}
// 12. Team labour is a separate economic cost, with no double counting of outsourced services.
{
 const s=slide('The economic value of team labour',12,{sub:'Cash budget plus team time at an assumed $25 per hour'});
 chart(s,'bar',{position:{left:52,top:181,width:685,height:428},categories:['Tractor','Pusher'],series:[{name:'Cash budget',values:[21105,22788],fill:C.teal},{name:'Team labour',values:[21250,23250],fill:C.gold}],barOptions:{direction:'column',grouping:'stacked',overlap:100,gapWidth:100},hasLegend:true,legend:{position:'bottom',overlay:false,textStyle:{fontSize:22,fill:C.ink}},xAxis:{...axis,textStyle:{fontSize:25,fill:C.ink},majorGridlines:null},yAxis:{...axis,min:0,max:50000,majorUnit:10000,numberFormatCode:'$#,##0',majorGridlines:grid}});
 table(s,[['Base estimate','Tractor','Pusher'],['Cash','$21,105','$22,788'],['Team labour','$21,250','$23,250'],['Combined','$42,355','$46,038']],761,199,461,248,[207,127,127]);
 text(s,'850 h / 930 h',766,488,450,48,34,C.ink,true);
 text(s,'Tractor / pusher team effort\nPusher total premium: $3,683',767,549,448,80,24,C.muted);
 foot(s,'Team labour is imputed, not a supplier invoice. Outsourced machining and balancing are already in parts.');
 note(s,`${source}\nCost notes: volunteer labour assumption for the cash budget. Tractor 850 h×25 USD/h=21250. Pusher 930 h×25 USD/h=23250. These are project assumptions, not Iranian market labour quotations. Cash + imputed labour = 42355 tractor and 46038 pusher. Difference 3683 or 8.70%. Team labour represents 50.16% and 50.50% of these combined totals respectively. Freight, customs, tax, facility rent, insurance, approvals, flight testing, airfield access and major redesign remain excluded. Outside machining/balancing services are included in component allowances, so the labour line values team work only.`);
}
// 13. Broad scenarios communicate conceptual-estimate uncertainty explicitly.
{
 const s=slide('Cost uncertainty and procurement priorities',13,{sub:'Low, base and high cash scenarios for one experimental prototype'});
 chart(s,'bar',{position:{left:51,top:180,width:713,height:425},categories:['Low','Base','High'],series:[{name:'Tractor',values:[9460,21105,45640],fill:C.blue},{name:'Pusher',values:[10230,22788,49420],fill:C.teal}],barOptions:{direction:'column',grouping:'clustered',gapWidth:65},hasLegend:true,legend:{position:'bottom',overlay:false,textStyle:{fontSize:22,fill:C.ink}},xAxis:{...axis,textStyle:{fontSize:24,fill:C.ink},majorGridlines:null},yAxis:{...axis,min:0,max:60000,majorUnit:20000,numberFormatCode:'$#,##0',majorGridlines:grid},dataLabels:{showValue:true,position:'outEnd',numberFormatCode:'$0.0,"k"',textStyle:{fontSize:19,fill:C.ink}}});
 table(s,[['Contingency','Rate'],['Low scenario','10%'],['Base scenario','25%'],['High scenario','40%']],805,189,416,204,[293,123]);
 text(s,'Quotes needed first',810,433,406,43,30,C.ink,true);
 text(s,'Spar materials and joints\nCompatible belts and pulleys\nPropeller fabrication and balance',812,486,403,126,25,C.muted);
 foot(s,'Planning scenarios, not confidence intervals. Freight, tax, facilities, flight testing and major redesign excluded.');
 note(s,`${source}\nCash scenarios from cost_notes_en.md: tractor low/base/high 9460/21105/45640 USD; pusher 10230/22788/49420 USD. Each scenario varies component costs, tooling, ground testing and contingency, so the range is not a statistical confidence interval. Supplier pages accessed 14 October 2026 without formal quotations. The current belt path lengths (about 3.383 and 3.133 m) do not match a final catalogue choice. Benchmarks must not be described as a compatible bill of materials. CFRP tube, bearing and foam proxies establish price anchors only. The cost estimate excludes international freight, customs, taxes, conversion, rent, insurance, approvals, flight tests, airfield access and major redesign. It does not price a flight-ready aircraft.`);
}
// 14. Clear ending with a conditional engineering decision.
{
 const s=slide('Pusher selected for further development',14,{dark:true,sub:'The architecture decision is clear. Flight readiness still requires evidence.'});
 text(s,'Clearer\nforward view',58,211,500,152,58,C.cream,true);
 text(s,'Accepted trade-off:\nhigher cost and a longer drivetrain',61,407,492,104,29,C.gold);
 text(s,'Next engineering gates',667,193,556,47,31,C.cream,true);
 const items=[['01','Measure the team pilot’s power'],['02','Reduce trimmed power below the target'],['03','Verify wing stiffness and joints'],['04','Test drivetrain losses and propeller thrust']];
 items.forEach(([n,v],i)=>{text(s,n,668,267+i*78,52,40,26,C.gold,true);text(s,v,739,267+i*78,480,65,27,C.cream);});
 text(s,'Current concept requires redesign before flight testing',61,604,1156,44,31,'#D2DBD7',true);
 note(s,`${source}\nReport pages 35, 49 and 55. The pusher is the selected conceptual architecture because of cockpit visibility and overall integration priorities, with explicit acceptance of its shaft and cost penalties. It is not a release for manufacture or flight. The next phase should measure pilot CP and W′, refine low-Reynolds-number aerodynamic polars and installed efficiency, close structural and aeroelastic requirements, then perform component and ground testing under an independently reviewed plan. Reference context: NASA flight-test report https://ntrs.nasa.gov/citations/19890001519 .`);
}

await fs.mkdir(path.join(TMP,'previews'),{recursive:true});
for(const [i,s] of P.slides.items.entries()){
 const png=await P.export({slide:s,format:'png',scale:1.5});await fs.writeFile(path.join(TMP,'previews',`slide-${i+1}.png`),new Uint8Array(await png.arrayBuffer()));
 const layout=await s.export({format:'layout'});await fs.writeFile(path.join(TMP,`slide-${i+1}.layout.json`),await layout.text());
 console.log('Rendered',i+1);
}
const draft=path.join(TMP,'HPA_Design_Presentation_EN_Rev2.draft.pptx');
await (await PresentationFile.exportPptx(P)).save(draft);
await fs.writeFile(path.join(TMP,'presentation.json'),JSON.stringify(P.toProto()));
const final=path.join(OUT,process.env.HPA_OUTPUT_NAME||'HPA_Design_Rev2.pptx');
const result=await finalizePresentation({workspaceDir:ROOT,candidatePath:draft,finalPath:final,pythonExecutable:PY,integrityValidatorPath:path.join(SKILL,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(SKILL,'container_tools/inspect_presentation_layout_geometry.py'),layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...[3,5,8,10,12,13].flatMap(n=>['--require-native-table-slide',String(n)])],explicitTotalSlideCount:14,requiredNativeTableOwnerSlides:[3,5,8,10,12,13],requiredNativeChartOwnerSlides:[3,6,7,8,10,11,12,13],tableArithmeticContracts:[{slide:3,table:1,label_column:0,total_row:3,value_columns:[1],component_rows:[1,2]},{slide:12,table:1,label_column:0,total_row:3,value_columns:[1,2],component_rows:[1,2]}],materializeLiteralChartWorkbooks:true,fontPolicy:{basis:'design',families:[FONT,FA],scriptFonts:{cs:FA}},verifyArtifactToolImport:true,receiptPath:path.join(TMP,'validation-reviewed.json')});
console.log(JSON.stringify(result));
