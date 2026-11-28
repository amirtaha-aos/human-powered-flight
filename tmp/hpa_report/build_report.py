from pathlib import Path
import json, csv, re, zipfile, copy, math, hashlib
from docx import Document
from docx.shared import Pt, Mm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from lxml import etree
ROOT=Path('/Users/amirtaha/Documents/New project')
TMP=ROOT/'tmp/hpa_report'; OUT=ROOT/'output/hpa_report'; OUT.mkdir(exist_ok=True,parents=True)
TEMPLATE=TMP/'template_reference.docx'
ENG=ROOT/'tmp/hpa_report_engineering'; COST=json.load(open(ROOT/'tmp/hpa_report_cost/cost_sources_bilingual.json'))
DATA=json.load(open(ENG/'engineering-results.json'))
CAPS={x['id']:x for x in json.load(open(ENG/'figure-captions.json'))}
PAGES=[]
def pg(fa,en,paras=None,table=None,fig=None,cap=None,eq=None,chapter=False,small=False):
 PAGES.append(dict(fa=fa,en=en,paras=paras or [],table=table,fig=fig,cap=cap,eq=eq or [],chapter=chapter,small=small))
def tx(fa,en):return {'fa':fa,'en':en}
def tab(headers,rows):return {'headers':headers,'rows':rows}
def fnum(x,n=2):return f'{x:,.{n}f}'
def el(tag,**kw):
 e=OxmlElement('w:'+tag)
 for k,v in kw.items():e.set(qn('w:'+k),str(v))
 return e
PALETTE={'ink':'262B2D','cream':'F4F2ED','blue':'527485'}
AUTH_FA=['امیرطاها کاظم خانی','امیر مهدی دهقان زاده','طاها طبیبیان','امیر محمد شهبازی','اسما یعقوبی']
AUTH_EN=['Amirtaha Kazem Khani','Amir Mehdi Dehghan Zadeh','Taha Tabibian','Amir Mohammad Shahbazi','Asma Yaghoubi']
class Report:
 def __init__(self,lang):
  self.lang=lang; self.fa=lang=='fa'; self.d=Document(TEMPLATE);
  from docx.enum.style import WD_STYLE_TYPE
  if 'Title' not in self.d.styles:
   st=self.d.styles.add_style('Title', WD_STYLE_TYPE.PARAGRAPH);st.base_style=self.d.styles['Title 24 C*']
   self.figure=0;self.table=0;self.eqno=0;self.page=1;self.toc=[];self.figlist=[];self.tablelist=[]
  b=self.d._element.body; self.logo=copy.deepcopy(b[14]);self.sect=copy.deepcopy(b[-1])
  for c in list(b): b.remove(c)
  b.append(self.sect)
  for name in ['headerReference','footerReference','pgNumType','titlePg']:
   for e in self.sect.findall(qn('w:'+name)):self.sect.remove(e)
  self.sect.append(el('pgNumType',fmt='decimal',start='1'))
  self.sect.append(el('titlePg'))
  if not self.fa:
   for name in ['bidi','rtlGutter']:
    for e in self.sect.findall(qn('w:'+name)):self.sect.remove(e)
  self.header()
  self.d.core_properties.title='Human Powered Aircraft Design — Comparative Concept Report'
  self.d.core_properties.author='; '.join(AUTH_FA if self.fa else AUTH_EN)
  self.d.core_properties.subject='HPA M / K — Pusher and tractor comparison'
  self.d.core_properties.comments=''
  up=self.d.settings.element.find(qn('w:updateFields'))
  if up is None:self.d.settings.element.append(el('updateFields',val='true'))
 def style_p(self,p,size=None,align=None,space=6,keep=False):
  p.paragraph_format.space_before=Pt(space);p.paragraph_format.space_after=Pt(0);p.paragraph_format.line_spacing=1.1;p.paragraph_format.keep_with_next=keep
  p.paragraph_format.widow_control=True;p.paragraph_format.left_indent=Pt(0);p.paragraph_format.first_line_indent=Pt(0)
  pp=p._p.get_or_add_pPr()
  for z in pp.findall(qn('w:numPr')):pp.remove(z)
  nn=el('numPr');nn.append(el('numId',val='0'));pp.append(nn)
  bi=pp.find(qn('w:bidi'))
  if bi is None:pp.append(el('bidi',val='1' if self.fa else '0'))
  else:bi.set(qn('w:val'),'1' if self.fa else '0')
  p.alignment=align if align is not None else WD_ALIGN_PARAGRAPH.JUSTIFY
  return p
 def text(self,p,text,size=None,bold=False,color=None):
  # Explicit script direction prevents reversed units in Persian paragraphs.
  size=size or (14 if self.fa else 13)
  if not re.search('[\u0600-\u06ff]',str(text)):
   bi=p._p.get_or_add_pPr().find(qn('w:bidi'))
   if bi is not None:bi.set(qn('w:val'),'0')
  chunks=re.split(r'(\[[A-Za-z][^\]]*\]|[۰-۹]+(?:[٫٬][۰-۹]+)*|[A-Za-z0-9][A-Za-z0-9 .,/′°%×²³⁴⁻−+−=()μ·ηρπΣ_–:;<>\[\]\\-]*)',str(text)) if self.fa else [str(text)]
  for c in chunks:
   if not c:continue
   r=p.add_run((c[:len(c)-len(c.lstrip())]+'\u200e'+c.strip()+'\u200e'+c[len(c.rstrip()):]) if self.fa and re.search('[A-Za-z0-9]',c) and not re.search('[\u0600-\u06ff]',c) else c);r.bold=bold;r.font.size=Pt(size);r.font.name='Times New Roman'
   rp=r._r.get_or_add_rPr();fonts=rp.find(qn('w:rFonts'))
   if fonts is None:fonts=el('rFonts');rp.append(fonts)
   fonts.set(qn('w:cs'),'B Nazanin');fonts.set(qn('w:ascii'),'Times New Roman');fonts.set(qn('w:hAnsi'),'Times New Roman')
   rtl=bool(re.search('[\u0600-\u06ff]',c)) and not bool(re.fullmatch('[۰-۹٫٬]+',c));rp.append(el('rtl',val='1' if rtl else '0'));rp.append(el('szCs',val=str(int(size*2))))
   if bold:rp.append(el('bCs'))
   if color:r.font.color.rgb=RGBColor.from_string(color)
   lang=el('lang',val='en-US',bidi='fa-IR');rp.append(lang)
  return p
 def para(self,text,size=None,bold=False,align=None,space=6,style=None,color=None,keep=False):
  p=self.d.add_paragraph(style=style or ('Normal' if self.fa else 'Normal L*'));self.style_p(p,size,align,space,keep);self.text(p,text,size,bold,color);return p
 def header(self):
  sec=self.d.sections[0];hdr=sec.header
  for child in list(hdr._element):hdr._element.remove(child)
  table=hdr.add_table(rows=1,cols=2,width=Mm(154.1));table.columns[0].width=Mm(135);table.columns[1].width=Mm(19.1)
  pp=table._tbl.tblPr;borders=el('tblBorders');borders.append(el('bottom',val='thinThickSmallGap',sz='12',color='527485'));pp.append(borders)
  a=table.cell(0,0).paragraphs[0];self.style_p(a,space=0,align=WD_ALIGN_PARAGRAPH.LEFT);self.text(a,'طراحی هواپیمای Human-Powered' if self.fa else 'Human-Powered Aircraft Design',10)
  p=table.cell(0,1).paragraphs[0];self.style_p(p,space=0,align=WD_ALIGN_PARAGRAPH.RIGHT)
  f=el('fldSimple',instr='PAGE');r=el('r');r.append(el('t'));r[-1].text='1';f.append(r);p._p.append(f)
  hdr.add_paragraph()
 def cover(self):
  # Logo and centred university cover are cloned from the supplied template.
  logo=copy.deepcopy(self.logo);self.d._element.body.insert(0,logo)
  self.para('دانشگاه صنعتی شریف' if self.fa else 'Sharif University of Technology',16,True,WD_ALIGN_PARAGRAPH.CENTER,space=0)
  self.para('دانشکدهٔ مهندسی هوافضا' if self.fa else 'Department of Aerospace Engineering',14,True,WD_ALIGN_PARAGRAPH.CENTER,space=0)
  self.para('طراحی هواپیما ۱' if self.fa else 'Aircraft Design I',14,False,WD_ALIGN_PARAGRAPH.CENTER,space=8)
  self.para('طراحی مفهومی و ارزیابی پرواز' if self.fa else 'Conceptual Design and Flight Feasibility',22,True,WD_ALIGN_PARAGRAPH.CENTER,space=14,style='Title')
  self.para('Human-Powered Aircraft',22,True,WD_ALIGN_PARAGRAPH.CENTER,space=0,style='Title')
  self.para('مقایسهٔ ملخ جلو و ملخ عقب' if self.fa else 'Tractor and Pusher Configurations',16,True,WD_ALIGN_PARAGRAPH.CENTER,space=8)
  self.para('گزارش جامع مرحلهٔ اول' if self.fa else 'Comprehensive Stage One Report',14,False,WD_ALIGN_PARAGRAPH.CENTER,space=0)
  self.para('نگارش' if self.fa else 'Authors',13,False,WD_ALIGN_PARAGRAPH.CENTER,space=16)
  names=AUTH_FA if self.fa else AUTH_EN
  for n in names:self.para(n,16 if self.fa else 14,True,WD_ALIGN_PARAGRAPH.CENTER,space=0)
  self.para('استاد درس دکتر افشین بنازاده' if self.fa else 'Course instructor Dr Afshin Banazadeh',14,False,WD_ALIGN_PARAGRAPH.CENTER,space=14)
  self.para('مهر ۱۴۰۵  |  ویرایش M' if self.fa else 'October 2026  |  Revision M',13,False,WD_ALIGN_PARAGRAPH.CENTER,space=10)
 def new(self,title,chapter=False):
  self.d.add_page_break();self.page+=1;self.toc.append((title,self.page,chapter))
  self.para(title,20 if chapter else 16,True,space=32 if chapter else 6,style='Heading 1' if chapter else 'Heading 2',keep=True)
 def image(self,path,caption,maxh=100,width=154):
  from PIL import Image
  path=Path(path)
  im=Image.open(path);w,h=im.size;actualw=min(width,maxh*w/h)
  p=self.para('',align=WD_ALIGN_PARAGRAPH.CENTER,space=8,keep=True,style='In Picture*')
  pic=p.add_run().add_picture(str(path),width=Mm(actualw));pic._inline.docPr.set('descr',caption)
  self.figure+=1;label=('شکل ' if self.fa else 'Figure ')+str(self.figure)+'  '+caption
  self.para(label,11 if self.fa else 10,False,WD_ALIGN_PARAGRAPH.CENTER,space=3,style='Pic Title*')
  self.figlist.append((self.figure,caption,self.page))
 def tbl(self,headers,rows,caption=None,small=False):
  if caption:
   self.table+=1;self.para(('جدول ' if self.fa else 'Table ')+str(self.table)+'  '+caption,12 if self.fa else 11,True,WD_ALIGN_PARAGRAPH.CENTER,space=9,keep=True);self.tablelist.append((self.table,caption,self.page))
  t=self.d.add_table(rows=1,cols=len(headers));t.autofit=False;t.style='Table Style*'
  widths=[154/len(headers)]*len(headers)
  if len(headers)==3:widths=[78,38,38]
  if len(headers)==4:widths=[58,32,32,32]
  if len(headers)==5:widths=[46,27,27,27,27]
  if headers[0] in ['نماد','Symbol']:widths=[24,94,36]
  if headers[0] in ['مرحله','Step']:widths=[18,136]
  if headers[0] in ['اولویت','Priority']:widths=[18,52,84]
  if self.fa:t._tbl.tblPr.append(el('bidiVisual'))
  for c,w in zip(t.columns,widths):c.width=Mm(w)
  for ri,values in enumerate([headers]+rows):
   cells=t.rows[0].cells if ri==0 else t.add_row().cells
   trpr=t.rows[ri]._tr.get_or_add_trPr();trpr.append(el('cantSplit'))
   if ri==0:trpr.append(el('tblHeader'))
   for ci,(c,value) in enumerate(zip(cells,values)):
    c.width=Mm(widths[ci]);tcpr=c._tc.get_or_add_tcPr();tcpr.append(el('shd',fill='262B2D' if ri==0 else 'F4F2ED' if ri%2 else 'FFFFFF'))
    mar=el('tcMar');mar.append(el('top',w='65',type='dxa'));mar.append(el('bottom',w='65',type='dxa'));tcpr.append(mar)
    p=c.paragraphs[0];self.style_p(p,space=0,align=WD_ALIGN_PARAGRAPH.RIGHT if self.fa and ci==0 else WD_ALIGN_PARAGRAPH.LEFT if ci==0 else WD_ALIGN_PARAGRAPH.CENTER)
    self.text(p,value,11 if self.fa or small else 10.5,ri==0,'FFFFFF' if ri==0 else '262B2D')
    if self.fa and ci==0 and re.search('[\u0600-\u06ff]',str(value)):p._p.get_or_add_pPr().find(qn('w:jc')).set(qn('w:val'),'start')
  return t
 def equation(self,text):
  self.eqno+=1
  p=self.para('',align=WD_ALIGN_PARAGRAPH.CENTER,space=5,keep=True)
  p._p.get_or_add_pPr().find(qn('w:bidi')).set(qn('w:val'),'0')
  path=json.load(open(TMP/'equations/map.json'))[text]
  pic=p.add_run().add_picture(path,width=Mm(154));pic._inline.docPr.set('descr',text)
 def save(self,path):
  tmp=path.with_suffix('.build.docx');self.d.save(tmp)
  # Restore opaque template parts byte-for-byte; new content stays editable.
  with zipfile.ZipFile(TEMPLATE) as z:old={n:z.read(n) for n in z.namelist()}
  with zipfile.ZipFile(tmp) as z:new={n:z.read(n) for n in z.namelist()}
  keep=['word/numbering.xml','word/theme/theme1.xml','word/fontTable.xml','word/webSettings.xml','_rels/.rels']
  for n,v in old.items():
   if n not in new or n in keep or n.startswith(('word/media/','word/embeddings/','customXml/')):new[n]=v
  origstyles=etree.fromstring(old['word/styles.xml']); genstyles=etree.fromstring(new['word/styles.xml'])
  origids={e.get(qn('w:styleId')) for e in origstyles}
  for e in genstyles:
   if e.tag==qn('w:style') and e.get(qn('w:styleId')) not in origids:origstyles.append(e)
  new['word/styles.xml']=etree.tostring(origstyles,xml_declaration=True,encoding='UTF-8',standalone=True)
  with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
   for n,v in new.items():z.writestr(n,v)
  tmp.unlink()
  return len(new)
