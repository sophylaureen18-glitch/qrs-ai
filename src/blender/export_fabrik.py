import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
exec(open('/tmp/blender/fabrik.py').read())
# Kurven (Rohre) in Netze umwandeln, Modifikatoren anwenden
dg = bpy.context.evaluated_depsgraph_get()
coll = bpy.data.collections['QRS_Fabrik']
for o in list(coll.objects):
    if o.type == 'CURVE':
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        nm = o.name; mats = list(o.data.materials)
        bpy.data.objects.remove(o, do_unlink=True)
        n = bpy.data.objects.new(nm, me); coll.objects.link(n)
bpy.ops.export_scene.gltf(filepath='/tmp/blender/fabrik_raw.glb', export_format='GLB', export_apply=True,
    export_yup=True, export_cameras=False, export_lights=False, export_draco_mesh_compression_enable=False)
import os; print('size', os.path.getsize('/tmp/blender/fabrik_raw.glb'))
