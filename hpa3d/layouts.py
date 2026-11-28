"""Alternative front propeller packaging; engineering targets, not manufacturing CAD."""
from copy import deepcopy
from math import pi
from model import build_model,pos,rod,ring,curve
from mass_properties import summarize,CFRP_DENSITY

def build_base_layout(layout='pusher'):
    model=build_model();model.update(revision='G',layout='pusher',nose_x=0,prop_x=7.65)
    model['layout_note']='ملخ عقب؛ مدل مرجع'
    if layout!='tractor':return model
    p={v['id']:v for v in model['parts']};reserve=model['mass_properties']['reserve_unallocated']
    removed={f'shaft-{i}' for i in range(1,4)}|{f'coupling-{i}' for i in range(1,3)}|{f'bearing-{i}' for i in range(1,7)}
    model['parts']=[v for v in model['parts'] if v['id'] not in removed]
    a,b=-.4,1.835 # forward-facing bevel output, 65 mm ahead of apex
    shaft=deepcopy(p['shaft-1']);shaft.update(id='shaft-front',name='شفت کوتاه ملخ جلو',en='FORWARD TORQUE TUBE',mass=CFRP_DENSITY*pi/4*(.03**2-.027**2)*(b-a),cg=[(a+b)/2,0,1.85],pivot=pos(b,0,1.85),rotation_rate=-2.3,explode=[.7,.8,1.2],dimension='طول ۲۲۳۵ mm · قطر بیرونی/داخلی ۳۰/۲۷ mm',items=[rod(pos(a,0,1.85),pos(b,0,1.85),.015,'carbon'),rod(pos(a,0,1.865),pos(b,0,1.865),.002,'gold')])
    shaft['description']='لولهٔ کوتاه از خروجی جلویی گیربکس تا ملخ؛ تعداد تکیه‌گاه‌ها، پیچش و سرعت بحرانی هنوز تأیید نشده‌اند.'
    model['parts'].append(shaft)
    def translate(part,dx):
        # Report x increases aft; viewer z has the opposite sign.
        if 'pivot' in part:part['pivot']=[*part['pivot'][:2],part['pivot'][2]-dx]
        for item in part['items']:
            for key in ['center','a','b']:
                # Rings may share the same center list. Replace each field instead
                # of mutating that shared list and translating later rings twice.
                if key in item:item[key]=[*item[key][:2],item[key][2]-dx]
            if 'points' in item:item['points']=[[*point[:2],point[2]-dx] for point in item['points']]
        part['cg'][0]+=dx
    for i,x in enumerate([-.3,.8,1.75],1):
        part=deepcopy(p[f'bearing-{i}']);translate(part,x-part['cg'][0]);part.update(id=f'bearing-front-{i}',name=f'یاتاقان جلویی {i}',en=f'FORWARD BEARING {i}',explode=[(-1)**i*.7,-.4,1+i*.3]);model['parts'].append(part)
    coupling=deepcopy(p['coupling-1']);translate(coupling,.8-coupling['cg'][0]);coupling.update(id='coupling-front',name='کوپلینگ شفت جلو',en='FORWARD SHAFT COUPLING',explode=[-.7,.7,1.7]);model['parts'].append(coupling)
    prop=p['propeller'];prop.update(name='پروانهٔ کشنده Clark Y',en='TRACTOR / CLARK Y',pivot=pos(a,0,1.85),cg=[a,0,1.85],explode=[0,.6,3],description='ملخ دوپره با قطر مرجع ۲٫۷۲ متر در جلوی دماغه؛ همان هندسهٔ اولیه و راندمان فرضی مرجع حفظ شده است. عملکرد نصب‌شده و فاصله‌های دینامیکی تأیید نشده‌اند.')
    # Face the bevel output forward; retain the shaft rotation sense and blade handedness.
    gear=p['bevel-output'];apex=pos(1.9,0,1.85)
    for item in gear['items']:
        for key in ['a','b']:item[key][2]=2*apex[2]-item[key][2]
    gear['description']='خروجی گیربکس به سمت دماغه جانمایی شده؛ هندسهٔ دندانه و جهت دوران نیازمند طراحی تفصیلی است.'
    p['boom']['description']='تیر دم باربر و قاب جانبی کابین باقی می‌مانند؛ در آرایش جلو، شفت انتقال توان از داخل تیر دم حذف شده است.'
    support=[]
    for side in [-1,1]:
        support.extend([rod(pos(.25,side*.25,.55),pos(-.28,side*.08,1.755),.018,'carbon'),rod(pos(1.0,side*.30,.65),pos(-.28,side*.08,1.755),.016,'carbon')])
        support.append(rod(pos(.65,side*.25,.65),pos(.8,side*.08,1.755),.016,'carbon'))
    support.append(rod(pos(-.28,-.12,1.755),pos(-.28,.12,1.755),.016,'metal'))
    model['parts'].append(dict(id='front-support',name='پایه و تقویت ملخ جلو',en='FORWARD PROP SUPPORT',category='body',mass=.5,cg=[.1,0,1.2],material='لولهٔ کربن/اپوکسی و اتصال آلومینیومی پیشنهادی',mass_basis='فرض حساسیت ۵۰۰ g؛ جرم حاصل از طراحی یا وزن‌کشی نیست',mass_status='فرض مرجع',cg_basis='جانمایی اولیه؛ تحلیل سازه و تداخل باز است',description='مسیرهای پیشنهادی انتقال بار به شاسی؛ وزن، قطر لوله‌ها و محل اتصال فقط فرض جانمایی‌اند. فاصلهٔ ساکن ملخ تا زمین ۴۹۰ mm است.',dimension='محور ملخ z=۱٫۸۵ m؛ پایهٔ مفهومی',explode=[-1,.6,2],items=support,budget=''))
    model['mass_properties']=summarize(model['parts'],reserve_override=reserve)
    mass=model['mass_properties']['total_target'];model.update(layout='tractor',nose_x=-.4,prop_x=a,flight_mass=mass,empty_mass=mass-62,length=8.15,layout_note='ملخ جلو؛ پایهٔ ۵۰۰ گرمی و تکیه‌گاه‌ها فرض طراحی‌اند')
    model['drivetrain'].update(layout='tractor',status='forward concept; not validated',shaft_length=b-a)
    return model


def build_layout(layout="pusher", design="baseline"):
    from revision_h import revise
    from revision_j import revise as revise_j
    from elevator_controls import revise as revise_m
    model=revise_m(revise_j(revise(build_base_layout(layout))))
    if design=="refined":
        from refinement import refine
        return refine(model)
    return model
