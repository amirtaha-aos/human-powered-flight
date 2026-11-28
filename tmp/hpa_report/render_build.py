exec(open('/Users/amirtaha/Documents/New project/tmp/hpa_report/build_report.py').read())
exec(open(TMP/'content.py').read())
exec(open(TMP/'revision_m.py').read())
# Captured screenshots may be cropped for legibility, never re-created or altered.
from PIL import Image
im=Image.open(TMP/'assets/app_flow_full_fa.png')
a=im.crop((14,525,356,797)); b=im.crop((14,807,356,1078));pair=Image.new('RGB',(704,272),'#101820');pair.paste(a,(0,0));pair.paste(b,(362,0));pair.save(TMP/'assets/app_flow_fa.png')
# Keep the template cover ornament, with a cleaner unbordered body adapted for a technical report.
base=PAGES[:];abstract=base.pop(0);nom=next(p for p in base if p['en']=='Nomenclature and principal units');base.remove(nom)
seq=[abstract,{'index':'contents1'},{'index':'contents2'},{'index':'figures'},{'index':'tables'},nom]+base
for i,p in enumerate(seq):p['page']=i+2
for lang in ['fa','en']:
 r=Report(lang);choose=lambda v:v.get(lang,'') if isinstance(v,dict) else str(v)
 r.cover()
 # Split cover section from body with cloned template geometry and no cover border.
 from docx.enum.section import WD_SECTION_START
 sec=r.d.add_section(WD_SECTION_START.NEW_PAGE)
 # Avoid the automatic blank paragraph making a separate cover page; following content begins here.
 for e in sec._sectPr.findall(qn('w:pgBorders')):sec._sectPr.remove(e)
 sec.different_first_page_header_footer=False
 sec.header.is_linked_to_previous=True
 for e in sec._sectPr.findall(qn('w:pgNumType')):sec._sectPr.remove(e)
 # New section already creates the break for abstract.
 figitems=[];tableitems=[];nf=nt=0
 for p in seq:
  if p.get('fig'):nf+=1;figitems.append((nf,p[lang],p['page']))
  if p.get('table'):nt+=1;tableitems.append((nt,p[lang],p['page']))
 titles=[(p[lang],p['page']) for p in seq if 'index' not in p]
 for i,p in enumerate(seq):
  if 'index' in p:
   key=p['index']; title={'contents1':('فهرست مطالب','Contents'),'contents2':('ادامهٔ فهرست مطالب','Contents continued'),'figures':('فهرست شکل‌ها','List of figures'),'tables':('فهرست جدول‌ها','List of tables')}[key][0 if lang=='fa' else 1]
   r.new(title)
   if key.startswith('contents'):
    rows=titles[:27] if key=='contents1' else titles[27:]
   else:rows=[(str(n)+'  '+t,pg) for n,t,pg in (figitems if key=='figures' else tableitems)]
   it=r.d.add_table(rows=0,cols=2);it.autofit=False
   it.columns[0].width=Mm(136);it.columns[1].width=Mm(18)
   if lang=='fa':it._tbl.tblPr.append(el('bidiVisual'))
   br=el('tblBorders')
   for edge in ['top','bottom','left','right','insideH','insideV']:br.append(el(edge,val='nil'))
   it._tbl.tblPr.append(br)
   for title,num in rows:
    cc=it.add_row().cells;cc[0].width=Mm(136);cc[1].width=Mm(18)
    for j,value in enumerate([title,str(num)]):
     pp=cc[j].paragraphs[0];r.style_p(pp,space=0,align=WD_ALIGN_PARAGRAPH.RIGHT if lang=='fa' and j==0 else WD_ALIGN_PARAGRAPH.LEFT if j==0 else WD_ALIGN_PARAGRAPH.CENTER)
     pp.paragraph_format.line_spacing=Pt(18)
     if lang=='fa' and j==0:value=value.translate(str.maketrans('0123456789','۰۱۲۳۴۵۶۷۸۹'))
     r.text(pp,value,12 if lang=='fa' else 11)
     pp._p.get_or_add_pPr().find(qn('w:bidi')).set(qn('w:val'),'1' if lang=='fa' and j==0 else '0')
     link=el('hyperlink',anchor='HPA_p'+str(num))
     for run in list(pp._p):
      if run.tag==qn('w:r'):pp._p.remove(run);link.append(run)
     pp._p.append(link)
     if lang=='fa' and j==0:pp._p.get_or_add_pPr().find(qn('w:jc')).set(qn('w:val'),'start')
   continue
  title=p[lang]
  if i==0:
   r.page+=1;r.para(title,20,True,space=18,style='Heading 1',keep=True)
  else:r.new(title,p['chapter'])
  # Stable bookmark per report page for a future Word field update.
  h=r.d.paragraphs[-1]._p;bid=str(p['page']);st=el('bookmarkStart',id=bid,name='HPA_p'+bid);ed=el('bookmarkEnd',id=bid);h.insert(0,st);h.append(ed)
  for para in p['paras']:
   value=choose(para)
   if '\n' in value:
    for j,line in enumerate(value.split('\n')):
     latin=not re.search('[\u0600-\u06ff]',line)
     r.para(line,size=9.5 if line.startswith('http') else (11 if latin else 12),align=WD_ALIGN_PARAGRAPH.LEFT if latin else WD_ALIGN_PARAGRAPH.RIGHT,space=8 if j==0 else 1)
   else:r.para(value,size=(12 if lang=='fa' else 11) if p['small'] else None)
  for eq in p['eq']:r.equation(eq)
  if p['fig']:
   f=p['fig'];cap=choose(p['cap']) if p['cap'] else CAPS[f][lang]
   if f.startswith('app_'):
    path=TMP/'assets'/f'{f}_{lang}.png'
    if not path.exists():path=TMP/'assets'/f'{f}_fa.png'
    maxh=132 if f!='app_sizing' else 135
   else:
    path=ENG/'figures'/f'{f}.png';maxh=115 if not p['table'] else 78
    if f.startswith('11_'):maxh=150
   r.image(path,cap,maxh=maxh)
  if p['table']:
   t=p['table'];r.tbl([choose(h) for h in t['headers']],[[choose(v) for v in row] for row in t['rows']],title,small=p['small'])
 filename='HPA_Report_RevM_FA.docx' if lang=='fa' else 'HPA_Report_RevM_EN.docx'
 path=OUT/filename;r.save(path)
 print(lang,'expected pages',r.page,'figures',r.figure,'tables',r.table,'words',sum(len(choose(q).split()) for p in seq if 'index' not in p for q in p['paras']))
 with open(TMP/f'manifest_{lang}.json','w') as f:json.dump({'titles':titles,'figures':figitems,'tables':tableitems},f,ensure_ascii=False,indent=2)
