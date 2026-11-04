import bpy, sys, os, time
SCRIPT, CNAME, OUT = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
t = time.time()
exec(open(SCRIPT).read())
dg = bpy.context.evaluated_depsgraph_get(); tris = 0
for o in bpy.data.collections[CNAME].objects:
    oe = o.evaluated_get(dg)
    try:
        me = oe.to_mesh(); me.calc_loop_triangles(); tris += len(me.loop_triangles); oe.to_mesh_clear()
    except Exception as e: print('skip', o.name, e)
print('tris', tris, 'objects', len(bpy.data.collections[CNAME].objects), 'time', round(time.time() - t, 2))
sys.path.insert(0, '/tmp/blender'); from qrs_lib import export_glb
export_glb(CNAME, OUT); print("size", os.path.getsize(OUT))
