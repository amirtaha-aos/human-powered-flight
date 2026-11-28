"""Run with Blender --background --python create_blend.py. The OBJ8 file is exported separately."""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.wm.obj_import(filepath=str(root/'HPA24_wavefront.obj'),forward_axis='NEGATIVE_Z',up_axis='Y')
scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
model=json.loads((root/'model.json').read_text())
# The importer maps XP (x,y,z) to Blender (x,-z,y).
for p in model['parts']:
 o=bpy.data.objects.get(p['id'])
 if not o:continue
 o['name_fa']=p['name'];o['material_spec']=p['material'];o['design_status']=p['description']
 if p.get('rotation_rate') is not None or p['id']=='propeller':
  pv=p['pivot'];pivot=Vector((pv[0],pv[2]-3.875,pv[1]));scene.cursor.location=pivot
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
  axis=1 if p.get('rotation_axis')=='z' or p['id']=='propeller' else 0
  rate=-2.3 if p['id']=='propeller' else p['rotation_rate']
  sign=1 if axis==1 else -1
  o.rotation_mode='XYZ';o.rotation_euler[axis]=0;o.keyframe_insert(data_path='rotation_euler',frame=1,index=axis)
  o.rotation_euler[axis]=sign*2*math.pi*10*rate;o.keyframe_insert(data_path='rotation_euler',frame=181,index=axis)
  if o.animation_data and o.animation_data.action:
   try:
    for fc in o.animation_data.action.fcurves:
     for k in fc.keyframe_points:k.interpolation='LINEAR'
   except AttributeError:pass
scene.frame_end=181;scene.render.fps=30;scene.frame_set(1)
scene['design_stage']='CONCEPT / not manufacturing CAD';scene['source']='Piotrowski 2024 DOI 10.3390/app14198694; adapted HPA24 Rev C';scene['xplane11_validation']='Not run in X-Plane 11'
# Soft studio lighting and a named inspection camera.
bpy.ops.object.camera_add(location=(18,-13,12));cam=bpy.context.object;cam.name='Inspection Camera';cam.rotation_euler=(Vector((0,-3.8,1))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=29;scene.camera=cam
for loc,power,size in [((0,-3,14),2200,12),((8,0,8),1200,8),((-7,-8,7),1500,7)]:
 bpy.ops.object.light_add(type='AREA',location=loc);lamp=bpy.context.object;lamp.data.energy=power;lamp.data.shape='DISK';lamp.data.size=size;lamp.rotation_euler=(Vector((0,-3,1))-lamp.location).to_track_quat('-Z','Y').to_euler()
scene.world.color=(.12,.15,.19)
scene.render.engine='BLENDER_EEVEE_NEXT';scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'HPA24_RevC.blend'))
