from pathlib import Path
p=Path('tmp/hpa_presentation_rev2/build.mjs')
s=p.read_text()
s=s.replace("tmp/hpa_presentation'", "tmp/hpa_presentation_rev2'")
s=s.replace("const FONT=resolvePresentationFont();", "const FONT=resolvePresentationFont({fontFamily:'Helvetica Neue'});\nconst FA='B Nazanin';")
s=s.replace("text(s,title,56,40,1168,64,43", "text(s,title,56,42,1168,64,43")
s=s.replace("text(s,String(n).padStart(2,'0')", "text(s,'HPA DESIGN  /  CONCEPT STUDY',58,693,650,18,12,dark?'#829497':'#8E999A');\n text(s,String(n).padStart(2,'0')")
start=s.index('// 1. A real')
end=s.index('// 3. Layout trade')
s=s[:start]+'''// 1. Revised cover with the exact author names and their English transliterations.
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
   const a=text(s,fa,x,y,370,41,31,C.cream,false,'right');a.text.style.typeface=FA;
   text(s,en,x,y+43,370,30,21,'#BECAC8',false,'right');
 }
 text(s,'Sharif University of Technology     Aircraft Design I',60,684,850,22,16,'#AEBABB');
 text(s,'October 2026',1010,684,210,22,16,'#AEBABB',false,'right');
 note(s,`${source}\\nAuthors exactly as supplied: امیرطاها کاظم خانی، امیر مهدی دهقان زاده، طاها طبیبیان، امیر محمد شهبازی، اسما یعقوبی. English transliterations follow the report. The image is the real application model, not a photograph of a built aircraft. The pusher is the selected concept, subject to power, structure and drivetrain redesign.`);
}
// 2. Geometry has its own uncluttered slide.
{
 const s=slide('Airframe geometry',2,{sub:'A long-span wing with rounded planar tips and a lightweight enclosed pod'});
 await picture(s,path.join(eng,'figures/11_pusher_geometry.png'),36,175,790,438,{left:.025,top:.09,right:.015,bottom:.10});
 text(s,'24.0 m',872,181,350,68,53,C.teal,true);
 text(s,'Wing span',875,251,345,34,24,C.muted);
 text(s,'19.07 m²',872,330,350,68,53,C.ink,true);
 text(s,'Wing area',875,400,345,34,24,C.muted);
 text(s,'30.2',872,478,350,68,53,C.gold,true);
 text(s,'Aspect ratio',875,548,345,34,24,C.muted);
 foot(s,'Carbon / epoxy structure, foam ribs and PET covering. Concept schematic, subject to structural redesign.');
 note(s,`${source}\\nExact wing area 19.07043997854 m², span 24 m, MAC 0.81583456342 m, aspect ratio 30.204. Rounded final 0.5 m planar tips, without winglets. Diagram from report page 11. Material system describes the design intent, not a qualified laminate or manufacturing release.`);
}
// 3. Explicit mass basis and editable component budget.
{
 const s=slide('Mass budget and sizing basis',3,{sub:'The performance study uses a 72.7 kg research pilot'});
 chart(s,'bar',{position:{left:50,top:188,width:735,height:407},categories:['Wing','Body','Drive','Tail','Other','Reserve'],series:[{name:'Pusher aircraft mass',values:[12,5.1946683,5.17116,2.8,5.198432,4.683379],fill:C.teal,points:[{idx:5,fill:C.gold}]}],barOptions:{direction:'column',grouping:'clustered',gapWidth:70},hasLegend:false,dataLabels:{showValue:true,position:'outEnd',numberFormatCode:'0.0',textStyle:{fontSize:22,fill:C.ink}},xAxis:{...axis,textStyle:{fontSize:23,fill:C.ink},majorGridlines:null},yAxis:{...axis,min:0,max:14,majorUnit:4,title:{text:'Estimated mass (kg)',textStyle:{fontSize:20,fill:C.muted}},majorGridlines:grid}});
 table(s,[['Pusher sizing','kg'],['Aircraft and allowances','35.05'],['Research pilot','72.70'],['Total','107.75']],831,197,391,246,[280,111]);
 text(s,'CG: 1.751 m',834,490,380,50,33,C.teal,true);
 text(s,'Longitudinal position in the\\nproject reference frame',836,549,380,66,24,C.muted);
 foot(s,'Masses are estimates. Reserve includes 2.68 kg contingency and 2.00 kg of unlocated equipment.');
 note(s,`${source}\\nMass source: mass-groups.json. Pusher aircraft plus allowances = 35.047639 kg after 0.075714 kg bracing correction. Other = propeller 1.3 + landing gear 1.82 + controls/instruments 1.202718 + wing wire 0.875714 = 5.198432 kg. Reserve = 2.683379 unallocated + 2 equipment. The assumed equipment position is x=1.6 m, z=0.8 m. Sizing CG x=1.75073 m. These are design budgets, not measured component weights. The 60 kg pilot reference case totals 94.97 kg and is not the performance case on later slides.`);
}
''' + s[end:]
# Renumber original remaining slides.
for a,b in [(3,4),(4,5),(5,6),(6,7),(7,8),(8,9),(9,10),(10,14)]:
 s=s.replace(f",{a},{{",f",RENUM{b},{{")
for n in [4,5,6,7,8,9,10,14]:s=s.replace(f',RENUM{n},{{',f',{n},{{')
# Correct the intentionally inserted mass slide number which was part of the replacement.
s=s.replace("slide('Mass budget and sizing basis',4", "slide('Mass budget and sizing basis',3")
s=s.replace("slide('Sustained flight power remains too high'", "slide('The sustained power gap'")
s=s.replace("slide('Ground acceleration and takeoff feasibility'", "slide('Ground acceleration and takeoff'")
s=s.replace("slide('Wing stiffness controls the next redesign'", "slide('Wing stiffness and structural limits'")
s=s.replace("slide('A dedicated aircraft design application'", "slide('The aircraft design application'")
s=s.replace("slide('The pusher adds about 8% to the cash budget'", "slide('Cash budget by aircraft layout'")
s=s.replace("sub:'Planning estimate in USD, using October 2026 reference prices'", "sub:'The pusher adds $1,683, approximately 8%, to the base cash estimate'")
s=s.replace("foot(s,'Includes a 25% contingency. Labour, tax, import costs and flight testing are excluded.');", "foot(s,'USD, October 2026 planning allowances. Includes 25% contingency. Team labour and flight testing excluded.');")
s=s.replace("// 10. Clear ending", "// 14. Clear ending")
# Paths and verification declarations.
s=s.replace("HPA_Design_Presentation_EN.draft.pptx", "HPA_Design_Presentation_EN_Rev2.draft.pptx")
s=s.replace("'HPA_Design_Presentation_EN.pptx'", "'HPA_Design_Presentation_EN_Rev2.pptx'")
s=s.replace("[2,4,7,9]", "[3,5,8,10,12,13]")
s=s.replace("explicitTotalSlideCount:10", "explicitTotalSlideCount:14")
s=s.replace("requiredNativeChartOwnerSlides:[5,6,7,9]", "requiredNativeChartOwnerSlides:[3,6,7,8,10,11,12,13]")
s=s.replace("{slide:2,table:1", "{slide:3,table:1")
s=s.replace("fontPolicy:{basis:'design',families:[FONT]}", "fontPolicy:{basis:'design',families:[FONT,FA],scriptFonts:{Arab:FA}}")
p.write_text(s)
