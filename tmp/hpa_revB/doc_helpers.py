from model import *
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION_START,WD_ORIENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from copy import deepcopy
import re,zipfile,uuid
from lxml import etree
FNAME='B Nazanin'
doc=Document();sec=doc.sections[0]
sec.page_width=Cm(21);sec.page_height=Cm(29.7);sec.top_margin=Cm(1.9);sec.bottom_margin=Cm(1.8);sec.left_margin=Cm(2);sec.right_margin=Cm(2)
sec.header_distance=Cm(.8);sec.footer_distance=Cm(.8)
for st in doc.styles:
    for el in list(st.element.iter(qn('w:pBdr'))):el.getparent().remove(el)
for nam,size in [('Normal',13),('Title',26),('Subtitle',16),('Heading 1',18),('Heading 2',14),('Caption',11)]:
    st=doc.styles[nam];st.font.name=FNAME;st.font.size=Pt(size);st.font.color.rgb=RGBColor(0,0,0)
    rp=st.element.get_or_add_rPr();rp.rFonts.set(qn('w:cs'),FNAME)
    st.paragraph_format.space_after=Pt(6);st.paragraph_format.line_spacing=1.08
    st.paragraph_format.keep_with_next=nam in ['Heading 1','Heading 2','Title','Subtitle']
    if nam.startswith('Heading'):st.font.bold=True
def bidi(pp,rtl=True):
    pr=pp._p.get_or_add_pPr();el=OxmlElement('w:bidi');el.set(qn('w:val'),'1' if rtl else '0');pr.append(el)
    pp.alignment=WD_ALIGN_PARAGRAPH.RIGHT if rtl else WD_ALIGN_PARAGRAPH.LEFT
    if rtl:pr.find(qn('w:jc')).set(qn('w:val'),'start')
def runfont(rr,size=13,rtl=True,bold=False):
    rr.font.name=FNAME if rtl else 'Cambria';rr.font.size=Pt(size);rr.font.bold=bold
    rp=rr._element.get_or_add_rPr();rp.rFonts.set(qn('w:cs'),FNAME)
    sc=OxmlElement('w:szCs');sc.set(qn('w:val'),str(size*2));rp.append(sc)
    if rtl:rp.append(OxmlElement('w:rtl'))
    if bold:rp.append(OxmlElement('w:bCs'))
def p(text='',style=None,size=None,rtl=True,bold=False):
    pp=doc.add_paragraph(style=style);bidi(pp,rtl)
    # Split Latin islands to prevent bidirectional unit and sign corruption.
    segments=re.split(r'([A-Za-z][A-Za-z0-9 _./:+−–%()=\-]*[A-Za-z0-9%)]|[A-Za-z])',text) if rtl else [text]
    for tx in segments:
        if not tx:continue
        latin=bool(re.match(r'^[A-Za-z]',tx));rr=pp.add_run(tx)
        sz=size or (26 if style=='Title' else 18 if style=='Heading 1' else 14 if style in ['Heading 2','Subtitle'] else 11 if style=='Caption' else 13)
        runfont(rr,sz if not latin else sz*.88,rtl and not latin,bold or style in ['Heading 1','Heading 2'])
    return pp
chapters=[]
def page(t):
    pp=p(t,'Heading 1');pp.paragraph_format.page_break_before=True;chapters.append(t)
def sub(t):return p(t,'Heading 2')
def table(head,rows,widths=None,size=11.5):
    t=doc.add_table(rows=1,cols=len(head));t.autofit=False
    pr=t._tbl.tblPr;pr.append(OxmlElement('w:bidiVisual'))
    bs=OxmlElement('w:tblBorders')
    for ed in ['top','left','bottom','right','insideH','insideV']:
        el=OxmlElement('w:'+ed);el.set(qn('w:val'),'single');el.set(qn('w:sz'),'4');el.set(qn('w:color'),'D9D9D9');bs.append(el)
    pr.append(bs);widths=widths or [17/len(head)]*len(head)
    for col,w in zip(t.columns,widths):col.width=Cm(w)
    for j,h in enumerate(head):t.rows[0].cells[j].text=str(h)
    for row in rows:
        for cell,tx in zip(t.add_row().cells,row):cell.text=str(tx)
    for i,row in enumerate(t.rows):
        trpr=row._tr.get_or_add_trPr();trpr.append(OxmlElement('w:cantSplit'))
        if i==0:trpr.append(OxmlElement('w:tblHeader'))
        for j,cell in enumerate(row.cells):
            cell.width=Cm(widths[j]);cell.vertical_alignment=1
            cp=cell._tc.get_or_add_tcPr();mar=OxmlElement('w:tcMar')
            for ed in ['top','bottom','left','right']:
                el=OxmlElement('w:'+ed);el.set(qn('w:w'),'45');el.set(qn('w:type'),'dxa');mar.append(el)
            cp.append(mar);sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'262B2D' if i==0 else 'F4F2ED' if i%2==0 else 'FFFFFF');cp.append(sh)
            for pp in cell.paragraphs:
                rtl=bool(re.search('[\u0621-\u063a\u0641-\u064a\u067e\u0686\u0698\u06af\u06a9\u06cc]',pp.text));bidi(pp,rtl)
                if not rtl:pp.alignment=WD_ALIGN_PARAGRAPH.CENTER
                pp.paragraph_format.space_after=Pt(1);pp.paragraph_format.space_before=Pt(1);pp.paragraph_format.line_spacing=1.03
                for rr in pp.runs:
                    runfont(rr,size if rtl else size*.87,rtl,i==0)
                    if i==0:rr.font.color.rgb=RGBColor(255,255,255)
    gap=doc.add_paragraph();gap.paragraph_format.space_after=Pt(0);gap.paragraph_format.space_before=Pt(0);gap.paragraph_format.line_spacing=Pt(3);gap.add_run(' ').font.size=Pt(1)
    return t
fignum=0
def pic(name,caption='',width=17):
    global fignum
    pp=doc.add_paragraph();pp.alignment=WD_ALIGN_PARAGRAPH.CENTER;pp.paragraph_format.space_after=Pt(3);pp.paragraph_format.line_spacing=1;pp.paragraph_format.keep_with_next=bool(caption)
    pp.add_run().add_picture(str(A/(name+'.png')),width=Cm(width))
    if caption:
        fignum+=1;cp=p(f'شکل {fa(fignum)}  {caption}','Caption');cp.paragraph_format.space_after=Pt(7)
def fa(x):return str(x).translate(str.maketrans('0123456789.','۰۱۲۳۴۵۶۷۸۹٫'))

# Small tested native-OMML parser for the subset of LaTeX used by this report.
symbols={'rho':'ρ','eta':'η','pi':'π','lambda':'λ','alpha':'α','mu':'μ','sigma':'σ','phi':'φ','Delta':'Δ','theta':'θ','epsilon':'ε','circ':'°','sum':'∑','int':'∫','infty':'∞','cdot':'⋅','times':'×','approx':'≈','ge':'≥','le':'≤'}
def mr(tx):
    rr=OxmlElement('m:r');rp=OxmlElement('w:rPr');fonts=OxmlElement('w:rFonts');fonts.set(qn('w:ascii'),'Cambria Math');fonts.set(qn('w:hAnsi'),'Cambria Math');rp.append(fonts)
    sz=OxmlElement('w:sz');sz.set(qn('w:val'),'24');rp.append(sz);rr.append(rp)
    tt=OxmlElement('m:t');tt.set(qn('xml:space'),'preserve');tt.text=tx;rr.append(tt);return rr
def container(tag,nodes):
    el=OxmlElement('m:'+tag)
    for nd in nodes:el.append(nd)
    return el
def mathparse(text):
    i=0
    def group():
        nonlocal i
        if i<len(text) and text[i]=='{':i+=1;return parse('}')
        return [atom()]
    def atom():
        nonlocal i
        if text[i]=='\\':
            i+=1;start=i
            while i<len(text) and text[i].isalpha():i+=1
            cmd=text[start:i]
            if cmd in ['quad','qquad']:return mr('   ')
            if cmd in ['left','right']:return mr('')
            if cmd in ['bar','dot']:
                ac=OxmlElement('m:acc');pr=OxmlElement('m:accPr');ch=OxmlElement('m:chr');ch.set(qn('m:val'),'̅' if cmd=='bar' else '̇');pr.append(ch);ac.append(pr);ac.append(container('e',group()));return ac
            if cmd=='frac':return container('f',[container('num',group()),container('den',group())])
            if cmd=='sqrt':
                rad=OxmlElement('m:rad');pr=OxmlElement('m:radPr');hide=OxmlElement('m:degHide');hide.set(qn('m:val'),'1');pr.append(hide);rad.append(pr);rad.append(OxmlElement('m:deg'));rad.append(container('e',group()));return rad
            if cmd in ['mathrm','text']:return container('box',[container('e',group())])
            return mr(symbols.get(cmd,cmd))
        if text[i]=='{':return container('box',[container('e',group())])
        ch=text[i];i+=1;return mr(ch)
    def parse(stop=None):
        nonlocal i
        result=[]
        while i<len(text):
            if text[i]==stop:i+=1;break
            node=atom();su=None;sb=None
            while i<len(text) and text[i] in '_^':
                op=text[i];i+=1;arg=group()
                if op=='_':sb=arg
                else:su=arg
            if su is not None and sb is not None:node=container('sSubSup',[container('e',[node]),container('sub',sb),container('sup',su)])
            elif su is not None:node=container('sSup',[container('e',[node]),container('sup',su)])
            elif sb is not None:node=container('sSub',[container('e',[node]),container('sub',sb)])
            result.append(node)
        return result
    return parse()
eqnum=0
def eq(tex):
    global eqnum
    eqnum+=1
    pp=doc.add_paragraph();bidi(pp,False);pp.alignment=WD_ALIGN_PARAGRAPH.CENTER;pp.paragraph_format.space_before=Pt(3);pp.paragraph_format.space_after=Pt(7)
    math=OxmlElement('m:oMath')
    for el in mathparse(tex):math.append(el)
    pp._p.append(math);rr=pp.add_run('    ('+str(eqnum)+')');runfont(rr,9,False)
    return pp
head=sec.header.paragraphs[0];bidi(head);rr=head.add_run('طراحی هواپیمای انسان‌نیرو   |   HPA-24   |   مرحلهٔ اول');runfont(rr,10)
foot=sec.footer.paragraphs[0];foot.alignment=WD_ALIGN_PARAGRAPH.CENTER
rr=foot.add_run('ویرایش B  •  مهر ۱۴۰۵     |     ');runfont(rr,10)
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');foot._p.append(fld)
def drawing_pages():
    land=doc.add_section(WD_SECTION_START.NEW_PAGE);land.orientation=WD_ORIENT.LANDSCAPE;land.page_width=Cm(42);land.page_height=Cm(29.7)
    land.left_margin=land.right_margin=land.top_margin=land.bottom_margin=Cm(.5)
    land.header.is_linked_to_previous=False;land.footer.is_linked_to_previous=False
    for obj in [land.header,land.footer]:obj.paragraphs[0].text=''
    for idx,name in enumerate(['D01','D02','D03','D04']):
        if idx:doc.add_page_break()
        pp=doc.add_paragraph();pp.paragraph_format.space_after=Pt(0);pp.paragraph_format.line_spacing=Pt(1)
        run=pp.add_run();inline=run.add_picture(str(A/(name+'.png')),width=Cm(42),height=Cm(29.7))._inline
        anchor=OxmlElement('wp:anchor')
        for k,vv in {'distT':'0','distB':'0','distL':'0','distR':'0','simplePos':'0','relativeHeight':'1','behindDoc':'1','locked':'0','layoutInCell':'1','allowOverlap':'1'}.items():anchor.set(k,vv)
        simp=OxmlElement('wp:simplePos');simp.set('x','0');simp.set('y','0');anchor.append(simp)
        for tag in ['positionH','positionV']:
            pos=OxmlElement('wp:'+tag);pos.set('relativeFrom','page');off=OxmlElement('wp:posOffset');off.text='0';pos.append(off);anchor.append(pos)
        for child in list(inline):
            if child.tag==qn('wp:docPr'):anchor.append(OxmlElement('wp:wrapNone'))
            anchor.append(deepcopy(child))
        inline.getparent().replace(inline,anchor)
def save():
    doc.core_properties.title='گزارش طراحی مفهومی و ارزیابی عملکرد هواپیمای انسان‌نیرو HPA-24'
    doc.core_properties.author='گروه پروژهٔ طراحی هواپیما'
    doc.core_properties.subject='ویرایش B با محاسبات عملکرد و نقشه‌های مهندسی مرحله اول'
    path=OUT/'HPA24_Stage1_RevB_FA.docx';doc.save(path)
    # Embed the installed font (fsType=0) for portable Word display.
    with zipfile.ZipFile(path) as z:files={n:z.read(n) for n in z.namelist()}
    wns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';rns='http://schemas.openxmlformats.org/officeDocument/2006/relationships';pns='http://schemas.openxmlformats.org/package/2006/relationships'
    ft=etree.fromstring(files['word/fontTable.xml']);font=next((f for f in ft if f.get('{'+wns+'}name')==FNAME),None)
    if font is None:font=etree.SubElement(ft,'{'+wns+'}font');font.set('{'+wns+'}name',FNAME)
    key=uuid.UUID('6af678dc-6e3e-4b2f-9ed8-8b83d168b5b7');enc=bytearray(Path('/Users/amirtaha/Library/Fonts/B-NAZANIN.TTF').read_bytes());kb=key.bytes[::-1]
    for i in range(32):enc[i]^=kb[i%16]
    files['word/fonts/BNazanin.odttf']=bytes(enc)
    er=etree.SubElement(font,'{'+wns+'}embedRegular');er.set('{'+rns+'}id','rIdBNazanin');er.set('{'+wns+'}fontKey','{'+str(key).upper()+'}')
    relp='word/_rels/fontTable.xml.rels';rels=etree.fromstring(files[relp]) if relp in files else etree.Element('{'+pns+'}Relationships',nsmap={None:pns})
    re=etree.SubElement(rels,'{'+pns+'}Relationship');re.set('Id','rIdBNazanin');re.set('Type',rns+'/font');re.set('Target','fonts/BNazanin.odttf')
    ct=etree.fromstring(files['[Content_Types].xml']);etree.SubElement(ct,'{http://schemas.openxmlformats.org/package/2006/content-types}Default',Extension='odttf',ContentType='application/vnd.openxmlformats-officedocument.obfuscatedFont')
    files['word/fontTable.xml']=etree.tostring(ft,xml_declaration=True,encoding='UTF-8',standalone=True);files[relp]=etree.tostring(rels,xml_declaration=True,encoding='UTF-8',standalone=True);files['[Content_Types].xml']=etree.tostring(ct,xml_declaration=True,encoding='UTF-8',standalone=True)
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
        for n,bb in files.items():z.writestr(n,bb)
    print(path);print('Figures',fignum,'Equations',eqnum,'Chapters',len(chapters))
