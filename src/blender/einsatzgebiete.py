# Q.R.S AI – Bilder der Seite „Einsatzgebiete“ aus den Dioramen von einsatzorte.py (Station 07).
# Modus: hero (Zentrale mit sechs Orten im Halbkreis), ver (Festival + TV), ind (Industrie + Rechenzentrum), anf (Baustelle + Bohrinsel)
# Rendern: python3 einsatzgebiete.py <modus> <datei.png>   (Python-Modul bpy, Eevee)
import bpy, math, sys, os
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
MODE, OUT = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
exec(open(os.path.join(HERE, 'einsatzorte.py')).read())

ORTE = {"fest": "Ort_Festival", "tv": "Ort_TV", "rz": "Ort_RZ", "bau": "Ort_Bau", "off": "Ort_Offshore",
        "messe": "Ort_Messe", "ind": "Ort_Industrie", "mil": "Ort_Mil", "ship": "Ort_Schiff", "zen": "Zentrale"}
def hide_tree(o, h):
    o.hide_render = h
    for c in o.children: hide_tree(c, h)
for n in ORTE.values(): hide_tree(bpy.data.objects[n], True)
def show(key, x, z, ry=0.0, s=1.0):
    o = bpy.data.objects[ORTE[key]]; hide_tree(o, False)
    o.matrix_basis = Matrix.Translation(B(x, 0, z)) @ rot(0, ry, 0) @ Matrix.Diagonal((s, s, s, 1))

# Boden mit feinem Raster (wie Leistungen)
coll2 = new_collection("EG_Boden")
mat("L_Boden", 0x050c18, .5, .3)
m = MATS["L_Boden"]; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]
tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sep.inputs[0])
def line_of(sock):
    a = nt.nodes.new("ShaderNodeMath"); a.operation = 'MULTIPLY'; a.inputs[1].default_value = .8; nt.links.new(sock, a.inputs[0])
    b = nt.nodes.new("ShaderNodeMath"); b.operation = 'FRACT'; nt.links.new(a.outputs[0], b.inputs[0])
    c = nt.nodes.new("ShaderNodeMath"); c.operation = 'SUBTRACT'; c.inputs[1].default_value = .5; nt.links.new(b.outputs[0], c.inputs[0])
    d = nt.nodes.new("ShaderNodeMath"); d.operation = 'ABSOLUTE'; nt.links.new(c.outputs[0], d.inputs[0])
    e = nt.nodes.new("ShaderNodeMath"); e.operation = 'GREATER_THAN'; e.inputs[1].default_value = .485; nt.links.new(d.outputs[0], e.inputs[0])
    return e.outputs[0]
mx = nt.nodes.new("ShaderNodeMath"); mx.operation = 'MAXIMUM'
nt.links.new(line_of(sep.outputs[0]), mx.inputs[0]); nt.links.new(line_of(sep.outputs[1]), mx.inputs[1])
ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = 'LENGTH'; nt.links.new(tc.outputs["Object"], ln.inputs[0])
fd = nt.nodes.new("ShaderNodeMapRange"); fd.inputs[1].default_value = 6; fd.inputs[2].default_value = 24; fd.inputs[3].default_value = 1; fd.inputs[4].default_value = 0
nt.links.new(ln.outputs["Value"], fd.inputs[0])
k = nt.nodes.new("ShaderNodeMath"); k.operation = 'MULTIPLY'; nt.links.new(mx.outputs[0], k.inputs[0]); nt.links.new(fd.outputs[0], k.inputs[1])
k2 = nt.nodes.new("ShaderNodeMath"); k2.operation = 'MULTIPLY'; k2.inputs[1].default_value = .5; nt.links.new(k.outputs[0], k2.inputs[0])
bs.inputs["Emission Color"].default_value = (*lin(0x2a6fd0), 1); nt.links.new(k2.outputs[0], bs.inputs["Emission Strength"])
mat("L_Leitung", 0x0d3b38, .3, .1, 0x3ee0d2, 2.0)
mat("L_Punkt", 0x9ffff6, .2, .0, 0x9ffff6, 14.0)
KB = Kit(coll2, None, "EG_"); KB.bt("Boden", "L_Boden").quad((0, -.01, 0), 90, 90, 'y'); KB.finish()

def leitung(a, b, dots=2):
    a, b = Vector(a), Vector(b); u = (b - a).normalized()
    p0, p3 = a + u * 1.3, b - u * 3.0
    pts = [p0.lerp(p3, i / 30) for i in range(31)]
    K = Kit(coll2, None, "EGL_%d_" % len(coll2.objects)); K.bt("L", "L_Leitung", smooth=True).tube([tuple(p) for p in pts], .045, 10)
    for d in range(dots):
        K.bt("P", "L_Punkt", smooth=True).cyl(tuple(p0.lerp(p3, (d + 1) / (dots + 1)) + Vector((0, .06, 0))), .12, .12, .12, 16, 'y')
    K.finish()

# ---------- Szenen ----------
if MODE == "hero":
    show("zen", 0, 0, 0, 1.6)
    R = 8.2
    ring = [("bau", -160), ("fest", -125), ("rz", -90), ("ind", -55), ("off", -20)]
    for key, ang in ring:
        a = math.radians(ang); x, z = R * math.cos(a), R * math.sin(a)
        show(key, x, z)
        leitung((0, .05, 0), (x, .05, z))
    CAM, TGT, LENS, RES = (0, 9.5, 12.5), (0, 1.0, -5.0), 30, (960, 540)
else:
    pair = {"ver": ("fest", "tv"), "ind": ("ind", "rz"), "anf": ("bau", "off")}[MODE]
    show(pair[0], -3.2, 0, math.radians(18)); show(pair[1], 3.2, 0, math.radians(-18))
    CAM, TGT, LENS, RES = (0, 6.2, 11.5), (0, 1.3, 0), 34, (960, 600)
    for i, x in enumerate((-3.2, 3.2)):   # etwas Licht von vorn auf jedes Diorama
        ld = bpy.data.lights.new("Vorn%d" % i, 'POINT'); ld.energy = 900; ld.color = lin(0xcfe6ff); ld.shadow_soft_size = 1.0
        o = bpy.data.objects.new("Vorn%d" % i, ld); sc.collection.objects.link(o); o.location = B(x, 4.0, 3.6)

# Orte zeigen ihre Vorderseite (+Z) zur Kamera bzw. zur Mitte: im Hero nach vorn drehen
if MODE == "hero":
    for key, ang in ring:
        o = bpy.data.objects[ORTE[key]]; loc = o.matrix_basis.to_translation()
        o.matrix_basis = Matrix.Translation(loc) @ rot(0, math.atan2(-loc.x * .35, 1.0), 0)

# ---------- Licht, Welt, Kamera ----------
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (*lin(0x050d1a), 1); bg.inputs[1].default_value = .4
orig = bpy.data.objects.new("Licht_Ziel", None); sc.collection.objects.link(orig); orig.location = B(*TGT)
def area(name, loc, size, energy, col):
    ld = bpy.data.lights.new(name, 'AREA'); ld.size = size; ld.energy = energy; ld.color = lin(col)
    o = bpy.data.objects.new(name, ld); sc.collection.objects.link(o); o.location = B(*loc)
    c = o.constraints.new('TRACK_TO'); c.target = orig; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
area("Key", (-8, 11, 9), 10, 2600, 0xbcd6ff)
area("Rim", (5, 10, -14), 8, 2600, 0x3ee0d2)
area("Fill", (9, 4, 9), 10, 800, 0x4d93ff)
cam = bpy.data.objects.new("Kamera", bpy.data.cameras.new("Kamera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = LENS; cam.location = B(*CAM)
tgt = bpy.data.objects.new("Ziel", None); sc.collection.objects.link(tgt); tgt.location = B(*TGT)
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'

sc.render.engine = 'BLENDER_EEVEE'
for a, v in (("taa_render_samples", 32), ("use_raytracing", True), ("use_shadows", True)):
    try: setattr(sc.eevee, a, v)
    except Exception as e: print("eevee", a, e)
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = RES
ng = bpy.data.node_groups.new("Glow", 'CompositorNodeTree'); sc.compositing_node_group = ng
rl = ng.nodes.new("CompositorNodeRLayers"); gl = ng.nodes.new("CompositorNodeGlare"); out = ng.nodes.new("NodeGroupOutput")
ng.interface.new_socket("Image", in_out='OUTPUT', socket_type='NodeSocketColor')
for nm, v in (("Type", 'Bloom'), ("Quality", 'High'), ("Threshold", .9), ("Strength", .5), ("Size", .6)):
    try: gl.inputs[nm].default_value = v
    except Exception as e: print("glare", nm, e)
ng.links.new(rl.outputs["Image"], gl.inputs["Image"]); ng.links.new(gl.outputs["Image"], out.inputs[0])
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
