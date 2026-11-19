# Q.R.S AI – Hero der Seite „Leistungen“: „Vier Fachleute in einem System“.
# In der Mitte der Q.R.S AI-Sensor auf einem Sockel, darum vier Stationen auf Sechseck-Sockeln:
#   Analytiker (Diagramm), Informatiker (Bildschirm mit Ampel), Diagnostiker (Motor mit Lupe), Sicherheitsexperte (Schild).
# Lichtleitungen am Boden verbinden alles; Lichtpunkte laufen vom Sensor zu den Stationen. Nichts dreht sich.
# Koordinaten wie in qrs_lib: three.js (X rechts, Y oben, Z zum Betrachter).
# Rendern: python3 leistungen.py <ausgabeordner> [start ende]  (Python-Modul bpy, Eevee)
import bpy, math, sys, os
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].endswith('.py') else '/tmp/le'
F0, F1 = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1, 96)
N = 96  # Schleife: 4 s bei 24 B/s

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- Sensor aus dem vorhandenen Modell ----------
exec(open(os.path.join(HERE, 'sensor.py')).read())
coll = new_collection("Leistungen")

# ---------- Materialien ----------
mat("L_Boden", 0x050c18, .5, .3)
mat("L_Sockel", 0x0c1a2e, .45, .5)
mat("L_Metall", 0x1d2f4d, .38, .55, coat=.4)
mat("L_Dunkel", 0x0a1424, .5, .4)
mat("L_Screen", 0x040a14, .25, .1, 0x0a1a2e, .6)
mat("L_Rand", 0x0d3b38, .3, .1, 0x3ee0d2, 3.0)
mat("L_RandHell", 0x0d3b38, .3, .1, 0x3ee0d2, 6.0)
mat("L_Leitung", 0x0d3b38, .3, .1, 0x3ee0d2, 1.6)
mat("L_Punkt", 0x9ffff6, .2, .0, 0x9ffff6, 14.0)
mat("L_Weiss", 0x0b1626, .3, .1, 0xe6fffb, 3.0)
mat("L_Gruen", 0x0b2a18, .3, .0, 0x34e07a, 6.0)
mat("L_Gelb", 0x2a2208, .3, .0, 0xffcc33, 1.2)
mat("L_Rot", 0x2a0b0e, .3, .0, 0xff4d5e, 1.0)
mat("L_Blau", 0x0b1830, .3, .0, 0x4d93ff, 4.0)
mat("L_Glas", 0x9fd8ff, .05, .0, 0x3ee0d2, .25)
mat("L_Kupfer", 0xb87333, .3, .9)

# Glas der Lupe durchsichtig
g = MATS["L_Glas"].node_tree.nodes["Principled BSDF"]
g.inputs["Alpha"].default_value = .22
try: MATS["L_Glas"].surface_render_method = 'BLENDED'
except Exception: pass

# Bodenraster (wie auf den anderen Hero-Bildern): dunkler, glänzender Boden mit feinen Linien
m = MATS["L_Boden"]; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]
tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(tc.outputs["Object"], sep.inputs[0])
def line_of(sock):
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 1.25
    nt.links.new(sock, mul.inputs[0])
    fr = nt.nodes.new("ShaderNodeMath"); fr.operation = 'FRACT'; nt.links.new(mul.outputs[0], fr.inputs[0])
    sub = nt.nodes.new("ShaderNodeMath"); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = .5; nt.links.new(fr.outputs[0], sub.inputs[0])
    ab = nt.nodes.new("ShaderNodeMath"); ab.operation = 'ABSOLUTE'; nt.links.new(sub.outputs[0], ab.inputs[0])
    gt = nt.nodes.new("ShaderNodeMath"); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .485; nt.links.new(ab.outputs[0], gt.inputs[0])
    return gt.outputs[0]
mx = nt.nodes.new("ShaderNodeMath"); mx.operation = 'MAXIMUM'
nt.links.new(line_of(sep.outputs[0]), mx.inputs[0]); nt.links.new(line_of(sep.outputs[1]), mx.inputs[1])
# nach außen ausblenden
ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = 'LENGTH'; nt.links.new(tc.outputs["Object"], ln.inputs[0])
fade = nt.nodes.new("ShaderNodeMapRange"); fade.inputs[1].default_value = 4; fade.inputs[2].default_value = 16
fade.inputs[3].default_value = 1; fade.inputs[4].default_value = 0; nt.links.new(ln.outputs["Value"], fade.inputs[0])
k = nt.nodes.new("ShaderNodeMath"); k.operation = 'MULTIPLY'; nt.links.new(mx.outputs[0], k.inputs[0]); nt.links.new(fade.outputs[0], k.inputs[1])
k2 = nt.nodes.new("ShaderNodeMath"); k2.operation = 'MULTIPLY'; k2.inputs[1].default_value = .55; nt.links.new(k.outputs[0], k2.inputs[0])
bs.inputs["Emission Color"].default_value = (*lin(0x2a6fd0), 1)
nt.links.new(k2.outputs[0], bs.inputs["Emission Strength"])

# ---------- Boden ----------
K = Kit(coll, None, "B_")
K.bt("Boden", "L_Boden").quad((0, 0, 0), 60, 60, 'y')
K.finish()

def hexagon(r, rot0=math.pi / 6):
    return [(r * math.cos(rot0 + k * math.pi / 3), r * math.sin(rot0 + k * math.pi / 3)) for k in range(6)]

def sockel(K, c, r, h=.16, hell=False):
    x, y, z = c
    # Sechseck liegend: prism baut entlang Z; daher Punkte in (x, z) selbst setzen
    b = K.bt("Sockel", "L_Sockel", .02)
    pts = hexagon(r)
    top = [b.bm.verts.new(B(x + px, h, z + pz)) for px, pz in pts]
    bot = [b.bm.verts.new(B(x + px, 0, z + pz)) for px, pz in pts]
    b.bm.faces.new(top); b.bm.faces.new(list(reversed(bot)))
    for i in range(6):
        j = (i + 1) % 6; b.bm.faces.new([top[i], bot[i], bot[j], top[j]])
    # leuchtende Kante oben
    e = K.bt("Rand" + ("H" if hell else ""), "L_RandHell" if hell else "L_Rand")
    for i in range(6):
        a, bb = pts[i], pts[(i + 1) % 6]
        e.beam((x + a[0] * 1.0, h + .012, z + a[1]), (x + bb[0], h + .012, z + bb[1]), .035)
    # zweiter Ring am Boden, etwas größer
    for i in range(6):
        a, bb = pts[i], pts[(i + 1) % 6]
        K.bt("Rand", "L_Rand").beam((x + a[0] * 1.12, .01, z + a[1] * 1.12), (x + bb[0] * 1.12, .01, z + bb[1] * 1.12), .02)

# ---------- Positionen ----------
C = (0.0, 0.0, -0.4)
ST = {"ana": (-6.2, 0.0, -3.0), "inf": (-3.2, 0.0, 1.9), "dia": (3.2, 0.0, 1.9), "sic": (5.3, 0.0, -2.6)}

# ---------- Mitte: Sensor auf Sockel ----------
K = Kit(coll, "Mitte", "M_")
sockel(K, C, 1.35, .22, hell=True)
cx, _, cz = C
K.finish()
# Kabelstück auf zwei Stützen, der Sensor umschließt es; schräg gestellt, damit man den Ring von vorn sieht
Km = Kit(coll, "Kern", "K_")
Km.bt("Kabel", "Q_Kabel", smooth=True).cyl((0, 0, 0), .42, .42, 2.3, 32, 'x')
Km.bt("Kupfer", "L_Kupfer", smooth=True).cyl((0, 0, 0), .34, .34, 2.42, 32, 'x')
for sx in (-.95, .95):
    Km.bt("Metall", "L_Metall", .02).box((sx, -.63, 0), (.16, .8, .5))
Km.finish()
kern = bpy.data.objects["Kern"]
S = bpy.data.collections["QRS_Sensor"]
root = bpy.data.objects.new("Sensor_Root", None); coll.objects.link(root)
for o in S.objects:
    if o.parent is None: o.parent = root
root.scale = (.62, .62, .62); root.parent = kern
kern.location = B(cx, 1.25, cz); kern.rotation_euler = (0, 0, math.radians(38))

# ---------- Analytiker: schwebende Tafel mit Diagramm ----------
x, _, z = ST["ana"]
K = Kit(coll, "Analytiker", "A_")
sockel(K, ST["ana"], 1.05)
K.bt("Metall", "L_Metall", .03).box((x, .36, z), (.9, .4, .6))           # kleiner Rechner am Boden
K.bt("Rand", "L_Rand").box((x, .45, z + .305), (.5, .04, .01))
K.bt("Rand", "L_Rand").beam((x, .56, z), (x, 1.7, z), .03)               # Leuchtstab zur Tafel
PW, PH, PY = 2.3, 1.45, 2.45
K.bt("Screen", "L_Screen").box((x, PY, z), (PW, PH, .05))
for (a, b2) in (((-PW/2, -PH/2), (PW/2, -PH/2)), ((PW/2, -PH/2), (PW/2, PH/2)), ((PW/2, PH/2), (-PW/2, PH/2)), ((-PW/2, PH/2), (-PW/2, -PH/2))):
    K.bt("RandH", "L_RandHell").beam((x + a[0], PY + a[1], z + .03), (x + b2[0], PY + b2[1], z + .03), .03)
K.bt("RandH", "L_RandHell").box((x - PW/2 + .4, PY + PH/2 - .16, z + .035), (.5, .04, .01))
# Achsen
K.bt("Weiss", "L_Weiss").box((x - .02, PY - .52, z + .04), (1.85, .012, .01))
K.finish()
# Balken (animiert) und Linie
bars = []
bx0 = x - .78
for i, h0 in enumerate((.35, .55, .45, .7, .62)):
    Kb = Kit(coll, None, "A_Balken%d_" % i)
    Kb.bt("B", "L_Blau").box((0, .5, 0), (.2, 1.0, .02))
    Kb.finish()
    ob = bpy.data.objects["A_Balken%d_B" % i]
    ob.location = B(bx0 + i * .36, PY - .51, z + .045)
    bars.append((ob, h0, i))
pts = []
for i in range(41):
    t = i / 40
    pts.append((x - .9 + 1.8 * t, PY - .1 + .28 * math.sin(t * 5.2 + .4) * (1 - .3 * t) + .18 * t, z + .06))
Kl = Kit(coll, None, "A_")
Kl.bt("Linie", "L_RandHell").tube(pts, .018, 8)
Kl.finish()

# ---------- Informatiker: Bildschirm mit Ampel ----------
x, _, z = ST["inf"]
K = Kit(coll, "Informatiker", "I_")
sockel(K, ST["inf"], 1.05)
K.bt("Metall", "L_Metall", .02).box((x, .2, z - .15), (.9, .08, .55))     # Fuß
K.bt("Metall", "L_Metall", .02).box((x, .7, z - .2), (.12, 1.0, .08))     # Ständer
MW, MH, MY = 1.95, 1.2, 1.78
K.bt("Metall", "L_Metall", .03).box((x, MY, z - .12), (MW + .14, MH + .14, .1))
K.bt("Screen", "L_Screen").box((x, MY, z - .065), (MW, MH, .01))
K.bt("RandH", "L_RandHell").box((x - MW/2 + .32, MY + MH/2 - .13, z - .055), (.4, .035, .01))
# Ampel links
amp = {}
for k, (nm, yy) in enumerate((("Rot", .38), ("Gelb", 0.0), ("Gruen", -.38))):
    Ka = Kit(coll, None, "I_Ampel_")
    Ka.bt(nm, "L_" + nm, smooth=True).cyl((x - .55, MY - .02 + yy * .85, z - .05), .12, .12, .02, 28, 'z')
    Ka.finish()
K.bt("Dunkel", "L_Dunkel", .01).box((x - .55, MY - .02, z - .058), (.36, 1.0, .01))
# Kacheln rechts: kleine Verteiler-Übersicht
tiles = []
for r in range(3):
    for c in range(3):
        nm = "I_Kachel_%d%d" % (r, c)
        Kt = Kit(coll, None, nm + "_")
        Kt.bt("K", "L_Rand").box((x + .05 + c * .36, MY + .27 - r * .3, z - .05), (.27, .18, .01))
        Kt.finish()
K.finish()

# ---------- Diagnostiker: Motor mit Lupe ----------
x, _, z = ST["dia"]
K = Kit(coll, "Diagnostiker", "D_")
sockel(K, ST["dia"], 1.05)
my = .82
K.bt("Metall", "L_Metall", .02).box((x, .26, z), (1.5, .14, .7))                       # Grundplatte
K.bt("Metall", "L_Metall", .02).box((x - .45, .42, z), (.14, .25, .55)); K.bt("Metall", "L_Metall", .02).box((x + .45, .42, z), (.14, .25, .55))
K.bt("Motor", "L_Metall", smooth=True).cyl((x, my, z), .5, .5, 1.3, 40, 'x')
for i in range(13):                                                                        # Kühlrippen
    a = 2 * math.pi * i / 13
    K.bt("Rippen", "L_Dunkel").box((x - .05, my + .52 * math.cos(a), z + .52 * math.sin(a)), (1.05, .05, .05), rx=-a)
K.bt("Motor", "L_Metall", smooth=True).cyl((x - .72, my, z), .44, .38, .16, 40, 'x')     # Lüfterhaube
K.bt("Stahl", "Q_Stahl", smooth=True).cyl((x + .78, my, z), .07, .07, .5, 20, 'x')       # Welle
K.bt("Dunkel", "L_Dunkel", .02).box((x + .1, my + .58, z), (.4, .18, .36))               # Klemmkasten
K.bt("Rand", "L_Rand").box((x + .1, my + .6, z + .185), (.24, .05, .01))
K.finish()
# Lupe (schwebt auf und ab, dreht sich nicht)
Kl = Kit(coll, "Lupe", "L_")
LX, LY, LZ = x - .55, 1.85, z + .7
Kl.bt("Ring", "L_RandHell", smooth=True).torus((0, 0, 0), .34, .04, 'z', 48, 10)
Kl.bt("Glas", "L_Glas", smooth=True).cyl((0, 0, 0), .32, .32, .02, 40, 'z')
Kl.bt("Griff", "L_Metall", .01, smooth=True).beam((.25, -.25, 0), (.6, -.6, 0), .09)
Kl.finish()
lupe = bpy.data.objects["Lupe"]; lupe.location = B(LX, LY, LZ)
# Auffälligkeit am Motor: gelber Punkt, den die Lupe zeigt
Kw = Kit(coll, None, "D_")
Kw.bt("Warn", "L_Gelb", smooth=True).cyl((x - .25, my + .2, z + .5), .07, .07, .02, 20, 'z')
Kw.finish()

# ---------- Sicherheitsexperte: Schild ----------
x, _, z = ST["sic"]
K = Kit(coll, "Sicherheit", "S_")
sockel(K, ST["sic"], 1.05)
def shield(s):
    p = []
    for i in range(13):        # obere Kante leicht gewölbt, von rechts nach links
        t = i / 12; p.append(((.75 - 1.5 * t) * s, (1.0 + .07 * math.sin(math.pi * t)) * s))
    left = []
    for i in range(1, 20):     # linke Seite nach unten bis zur Spitze
        t = i / 19; y = 1.0 - 2.1 * t
        x = -.75 if t < .38 else -.75 * math.sqrt(max(0.0, 1 - ((t - .38) / .62) ** 2))
        left.append((x * s, y * s))
    right = [(-px, py) for px, py in reversed(left[:-1])]
    return p + left + right
SY = 2.05
K.bt("Schild", "L_Metall", .03).prism(shield(1.0), z - .09, z + .09, x, SY)
K.bt("SchildRand", "L_RandHell").prism(shield(1.07), z - .03, z + .03, x, SY)
K.bt("Innen", "L_Screen").prism(shield(.84), z + .09, z + .11, x, SY + .02)
K.bt("Haken", "L_Gruen").tube([(x - .32, SY + .02, z + .12), (x - .08, SY - .24, z + .12), (x + .36, SY + .3, z + .12)], .07, 10)
K.bt("Metall", "L_Metall", .02).box((x, .55, z), (.18, .7, .18))
K.finish()
# Wellenring am Boden (wird größer und blasser)
Kr = Kit(coll, None, "S_")
Kr.bt("Welle", "L_Rand", smooth=True).torus((0, 0, 0), 1.0, .015, 'y', 64, 6)
Kr.finish()
welle = bpy.data.objects["S_Welle"]; welle.location = B(x, .02, z)

# ---------- Lichtleitungen vom Sensor zu den Stationen ----------
paths = {}
for key, (sx, _, sz) in ST.items():
    a = Vector((cx, .03, cz)); b = Vector((sx, .03, sz))
    d = (b - a); u = d.normalized()
    p0 = a + u * 1.5; p3 = b - u * 1.2
    side = Vector((-u.z, 0, u.x)) * (.35 if sx < 0 else -.35)
    pts = catmull([tuple(p0), tuple(p0.lerp(p3, .35) + side), tuple(p0.lerp(p3, .7) + side * .5), tuple(p3)], 60)
    paths[key] = [Vector(p) for p in pts]
    Kp = Kit(coll, None, "P_" + key + "_")
    Kp.bt("Leitung", "L_Leitung", smooth=True).tube([tuple(p) for p in pts], .03, 10)
    Kp.finish()

def along(pl, t):
    L = [0.0]
    for i in range(1, len(pl)): L.append(L[-1] + (pl[i] - pl[i - 1]).length)
    s = t * L[-1]
    for i in range(1, len(pl)):
        if L[i] >= s:
            w = (s - L[i - 1]) / max(1e-6, L[i] - L[i - 1]); return pl[i - 1].lerp(pl[i], w)
    return pl[-1]

dots = []
for key, pl in paths.items():
    for k in range(3):
        bm_ = bmesh.new(); bmesh.ops.create_uvsphere(bm_, u_segments=16, v_segments=10, radius=.08)
        me = bpy.data.meshes.new("Dot_%s_%d" % (key, k)); bm_.to_mesh(me); bm_.free(); me.materials.append(MATS["L_Punkt"])
        for p in me.polygons: p.use_smooth = True
        ob = bpy.data.objects.new("Dot_%s_%d" % (key, k), me); coll.objects.link(ob)
        dots.append((ob, pl, k / 3.0))

# ---------- Animation (alle Bewegungen schließen nach N Bildern nahtlos) ----------
sc.frame_start, sc.frame_end = 1, N
def kf(ob, path, val, f):
    setattr(ob, path, val); ob.keyframe_insert(path, frame=f)
for f in range(1, N + 1):
    ph = 2 * math.pi * (f - 1) / N
    for ob, pl, off in dots:
        t = ((f - 1) / N + off) % 1.0
        p = along(pl, t)
        kf(ob, "location", B(p.x, p.y + .06, p.z), f)
        s = min(1.0, t / .08, (1 - t) / .08)
        kf(ob, "scale", (s, s, s), f)
    for ob, h0, i in bars:
        h = h0 + .14 * math.sin(ph + i * 1.3)
        kf(ob, "scale", (1, 1, h), f)
    kf(lupe, "location", B(LX, LY + .1 * math.sin(ph), LZ), f)
    tw = ((f - 1) / N * 2) % 1.0
    r = .9 + 1.0 * tw
    kf(welle, "scale", (r, r, 1), f)
    kf(welle, "location", B(ST["sic"][0], .02 + .0 * tw, ST["sic"][2]), f)
for ob in bpy.data.objects:
    ad = ob.animation_data
    if ad and ad.action:
        try:
            for fc in ad.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        except Exception:
            pass

# Leuchtstärke über die Objektfarbe (Alpha) steuern: Material-Werte zu animieren hieße, Eevee kompiliert jedes Bild neu
def alpha_emission(m):
    nt = m.node_tree; bsdf = nt.nodes["Principled BSDF"]; base = bsdf.inputs["Emission Strength"].default_value
    oi = nt.nodes.new("ShaderNodeObjectInfo"); mu = nt.nodes.new("ShaderNodeMath"); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = base
    nt.links.new(oi.outputs["Alpha"], mu.inputs[0]); nt.links.new(mu.outputs[0], bsdf.inputs["Emission Strength"])
wm = MATS["L_Rand"].copy(); wm.name = "L_Welle"; welle.data.materials[0] = wm
wm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 4.0; alpha_emission(wm)
alpha_emission(MATS["L_Gruen"])
gruen = bpy.data.objects["I_Ampel_Gruen"]
for f in range(1, N + 1):
    tw = ((f - 1) / N * 2) % 1.0
    welle.color = (1, 1, 1, (1 - tw) ** 1.5); welle.keyframe_insert("color", frame=f)
    gruen.color = (1, 1, 1, .75 + .3 * math.sin(2 * math.pi * 2 * (f - 1) / N)); gruen.keyframe_insert("color", frame=f)

# ---------- Licht, Welt, Kamera ----------
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (*lin(0x050d1a), 1); bg.inputs[1].default_value = .35
orig = bpy.data.objects.new("Licht_Ziel", None); sc.collection.objects.link(orig); orig.location = B(0, 1, 0)
def area(name, loc, size, energy, col):
    ld = bpy.data.lights.new(name, 'AREA'); ld.size = size; ld.energy = energy; ld.color = lin(col)
    o = bpy.data.objects.new(name, ld); sc.collection.objects.link(o); o.location = B(*loc)
    c = o.constraints.new('TRACK_TO'); c.target = orig; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
area("Key", (-7, 9, 7), 8, 1600, 0x9cc4ff)       # vorne links oben
area("Rim", (4, 9, -10), 6, 1500, 0x3ee0d2)      # hinten rechts (Kante in Türkis)
area("Fill", (8, 3, 8), 10, 500, 0x4d93ff)       # vorne rechts, schwach
pl_ = bpy.data.lights.new("Mitte_Licht", 'POINT'); pl_.energy = 120; pl_.color = lin(0x9ffff6); pl_.shadow_soft_size = .5
o_ = bpy.data.objects.new("Mitte_Licht", pl_); sc.collection.objects.link(o_); o_.location = B(0, 3.2, 1.8)

cam = bpy.data.objects.new("Kamera", bpy.data.cameras.new("Kamera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 31; cam.data.sensor_width = 36
tgt = bpy.data.objects.new("Ziel", None); sc.collection.objects.link(tgt); tgt.location = B(-.1, .8, -.4)
cst = cam.constraints.new('TRACK_TO'); cst.target = tgt; cst.track_axis = 'TRACK_NEGATIVE_Z'; cst.up_axis = 'UP_Y'
for f in range(1, N + 1):
    ph = 2 * math.pi * (f - 1) / N
    kf(cam, "location", B(.3 * math.sin(ph), 5.4 + .06 * math.cos(ph), 11.8), f)

# ---------- Render ----------
sc.render.engine = 'BLENDER_EEVEE'
ee = sc.eevee
for a, v in (("taa_render_samples", 20), ("use_raytracing", True), ("use_shadows", True)):
    try: setattr(ee, a, v)
    except Exception as e: print("eevee", a, e)
try:
    ee.ray_tracing_options.resolution_scale = '2'
except Exception as e: print(e)
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 960, 540
sc.render.image_settings.file_format = 'PNG'

# Leuchten (Bloom) im Compositor
try:
    ng = bpy.data.node_groups.new("Glow", 'CompositorNodeTree')
    sc.compositing_node_group = ng
    inp = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    out = ng.nodes.new("NodeGroupOutput")
    ng.interface.new_socket("Image", in_out='OUTPUT', socket_type='NodeSocketColor')
    for a, v in (("glare_type", 'BLOOM'), ("quality", 'HIGH')):
        try: setattr(gl, a, v)
        except Exception as e: print("glare attr", a, e)
    for nm, v in (("Type", 'Bloom'), ("Quality", 'High')):
        if nm in gl.inputs:
            try: gl.inputs[nm].default_value = v
            except Exception as e: print("glare", nm, e)
    for nm, v in (("Threshold", .9), ("Strength", .55), ("Size", .6)):
        if nm in gl.inputs: gl.inputs[nm].default_value = v
    ng.links.new(inp.outputs["Image"], gl.inputs["Image"])
    ng.links.new(gl.outputs["Image"], out.inputs[0])
    print("glare inputs", [s.name for s in gl.inputs])
except Exception as e:
    print("compositor", e)

os.makedirs(OUT, exist_ok=True)
sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = os.path.join(OUT, "f")
sc.render.use_file_extension = True
bpy.ops.render.render(animation=True)
print("fertig", F0, F1)
