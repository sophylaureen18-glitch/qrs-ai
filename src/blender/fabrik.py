# QRS.AI – Station 01 „Unsichtbar“: Industrieanlage bei Nacht.
# Gebaut in three.js-Koordinaten (X rechts, Y oben, Z zum Betrachter) und für Blender umgerechnet:
# Blender = (X, -Z, Y). Der glTF-Export rechnet beim Speichern wieder in Y-oben um.
import bpy, bmesh, math
from mathutils import Matrix, Vector

COLL = "QRS_Fabrik"

def lin(h):
    def c(v):
        v /= 255.0
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (c((h >> 16) & 255), c((h >> 8) & 255), c(h & 255))

def B(x, y, z):  # three -> Blender
    return Vector((x, -z, y))

# ---------- Sammlung neu anlegen ----------
old = bpy.data.collections.get(COLL)
if old:
    for o in list(old.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(old)
coll = bpy.data.collections.new(COLL)
bpy.context.scene.collection.children.link(coll)

# ---------- Materialien ----------
MATS = {}
def mat(name, col, rough=.6, metal=.2, emit=None, strength=0.0, coat=0.0, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*lin(col), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*lin(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    else:
        b.inputs["Emission Strength"].default_value = 0.0
    MATS[name] = m
    return m

mat("M_Fassade", 0x172a47, .55, .45)
mat("M_FassadeRippe", 0x1f3558, .45, .6)
mat("M_Buero", 0x1b2c48, .7, .15)
mat("M_Band", 0x0f1c31, .6, .3)
mat("M_Dach", 0x101c30, .75, .25)
mat("M_Stahl", 0x34496b, .35, .85)
mat("M_StahlDunkel", 0x1a2840, .45, .7)
mat("M_Beton", 0x162133, .9, .0)
mat("M_Asphalt", 0x0b1220, .55, .1)
mat("M_Tor", 0x101d33, .5, .5)
mat("M_Gummi", 0x07090e, .8, .0)
mat("M_Gelb", 0x6b5410, .5, .1, 0xffcc33, .25)
mat("M_Markierung", 0x2a3446, .6, .0, 0x9fb3d1, .35)
mat("M_Silo", 0x1a3356, .35, .7)
mat("M_Kamin", 0x1c2c45, .7, .3)
mat("M_Rohr", 0x2c4a72, .3, .8)
mat("M_Schrank", 0x15305a, .4, .55)
mat("M_Akzent", 0x0a2a29, .4, .0, 0x3ee0d2, 2.0)
mat("M_Display", 0x05201f, .2, .0, 0x3ee0d2, 1.2)
mat("M_LED", 0x0a3a1a, .2, .0, 0x34e07a, 4.0)
mat("M_FensterHalle", 0x2a1a08, .25, .0, 0xffcf86, 2.2)
mat("M_Oberlicht", 0x0a2236, .15, .0, 0x8fd8ff, 1.1)
mat("M_BueroWarm", 0x2a1a08, .2, .0, 0xffcf86, 1.6)
mat("M_BueroKalt", 0x0a2236, .2, .0, 0x9fdcff, 1.4)
mat("M_BueroAus", 0x0a1424, .1, .6)
mat("M_Lobby", 0x2a1a08, .2, .0, 0xffd9a0, 2.4)
mat("M_Dockleuchte", 0x3a2004, .3, .0, 0xffb347, 5.0)
mat("M_Laterne", 0x3a2a10, .3, .0, 0xffcf86, 6.0)
mat("M_Warnlicht", 0x3a0508, .3, .0, 0xff4d5e, 6.0)
mat("M_Palette", 0x2a1c10, .9, .0)
mat("M_Karton", 0x3a2c1e, .9, .0)
mat("M_Fass", 0x16365e, .4, .6)
mat("M_Torfenster", 0x1a1208, .2, .0, 0xffcf86, .6)

# ---------- Bausteine ----------
class Batch:
    """Viele Teile mit gleichem Material in einem Objekt (wenig Zeichenaufrufe auf der Webseite)."""
    def __init__(self, name, m, bevel=0.0):
        self.name, self.m, self.bevel = name, m, bevel
        self.bm = bmesh.new()
    def box(self, c, s, ry=0.0):
        M = Matrix.Translation(B(*c)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Diagonal((s[0], s[2], s[1], 1))
        bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
    def cyl(self, c, r1, r2, h, seg=24, axis='y', caps=True):
        R = Matrix.Identity(4)
        if axis == 'x': R = Matrix.Rotation(math.pi / 2, 4, 'Y')
        if axis == 'z': R = Matrix.Rotation(math.pi / 2, 4, 'X')
        M = Matrix.Translation(B(*c)) @ R
        bmesh.ops.create_cone(self.bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h, matrix=M)
    def quad(self, c, w, h, facing='z'):
        x, y, z = c
        if facing == 'z':   pts = [(x - w/2, y - h/2, z), (x + w/2, y - h/2, z), (x + w/2, y + h/2, z), (x - w/2, y + h/2, z)]
        elif facing == '-x': pts = [(x, y - h/2, z - w/2), (x, y - h/2, z + w/2), (x, y + h/2, z + w/2), (x, y + h/2, z - w/2)]
        else:                pts = [(x, y - h/2, z + w/2), (x, y - h/2, z - w/2), (x, y + h/2, z - w/2), (x, y + h/2, z + w/2)]
        vs = [self.bm.verts.new(B(*p)) for p in pts]
        self.bm.faces.new(vs)
    def prism(self, tri, z0, z1):
        """Dreieck (x,y)-Punkte, entlang Z von z0 bis z1 extrudiert."""
        a = [self.bm.verts.new(B(px, py, z1)) for px, py in tri]
        b = [self.bm.verts.new(B(px, py, z0)) for px, py in tri]
        self.bm.faces.new(a)
        self.bm.faces.new(list(reversed(b)))
        for i in range(3):
            j = (i + 1) % 3
            self.bm.faces.new([a[i], b[i], b[j], a[j]])
    def done(self):
        if not len(self.bm.verts):
            self.bm.free(); return None
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me); self.bm.free()
        me.materials.append(self.m)
        ob = bpy.data.objects.new(self.name, me); coll.objects.link(ob)
        if self.bevel > 0:
            md = ob.modifiers.new("Fase", 'BEVEL'); md.width = self.bevel; md.segments = 2
            md.limit_method = 'ANGLE'; md.angle_limit = math.radians(40); md.use_clamp_overlap = True
            md.harden_normals = False
        return ob

BATCHES = {}
def bt(key, m, bevel=0.0):
    if key not in BATCHES: BATCHES[key] = Batch(key, MATS[m], bevel)
    return BATCHES[key]

def single(name, m, build):
    b = Batch(name, MATS[m]); build(b); return b.done()

# ---------- Gelände ----------
bt("Asphalt", "M_Asphalt").box((0, .01, 5.5), (90, .02, 4.2))
bt("Beton", "M_Beton", .02).box((0, .015, 1.95), (60, .03, 2.9))
for zc in (3.36, 7.64):
    bt("Beton", "M_Beton", .02).box((0, .06, zc), (90, .12, .16))
bt("Beton", "M_Beton", .02).box((0, .05, 8.4), (90, .1, 1.3))
for i in range(-19, 20):
    bt("Markierung", "M_Markierung").box((i * 2.4, .025, 5.5), (1.2, .01, .08))
for xd in (-5, -.5, 4):
    for s in (-1.35, 1.35):
        bt("Gelb", "M_Gelb").box((xd + s, .035, 1.95), (.08, .01, 2.6))

# ---------- Haupthalle ----------
X0, X1, ZF, ZB, H = -8, 8, .5, -8.5, 4.2
bt("Beton", "M_Beton", .02).box((0, .3, -4), (16.2, .6, 9.2))
bt("Fassade", "M_Fassade", .03).box((0, 2.4, -4), (16, 3.6, 9))
WIN_Y, WIN_H, WIN_W = 3.45, .72, 1.7
WINS = [-7 + 2 * i for i in range(8)]
DOORS = [-5, -.5, 4]
def gaps_front(x):
    g = []
    for wc in WINS:
        if abs(x - wc) < WIN_W / 2 + .06: g.append((WIN_Y - WIN_H / 2 - .1, WIN_Y + WIN_H / 2 + .1))
    for dc in DOORS:
        if abs(x - dc) < 1.25: g.append((0, 2.85))
    if abs(x - 7.6) < .55: g.append((0, 2.3))
    return g
def rib_column(x, z, gaps, axis='z'):
    y0 = .6
    segs = []
    for a, b in sorted(gaps) + [(H, H)]:
        a = max(a, .6)
        if a - y0 > .05: segs.append((y0, a))
        y0 = max(y0, b)
    for a, b in segs:
        if axis == 'z': bt("Rippen", "M_FassadeRippe").box((x, (a + b) / 2, z), (.07, b - a, .07))
        else:           bt("Rippen", "M_FassadeRippe").box((x, (a + b) / 2, z), (.07, b - a, .07))
x = -7.8
while x <= 7.81:
    rib_column(x, ZF + .035, gaps_front(x)); x += .4
z = .3
while z >= -8.31:
    rib_column(X0 - .035, z, [], 'x'); rib_column(X1 + .035, z, [], 'x'); z -= .4
for cx in (X0, X1):
    for cz in (ZF, ZB):
        bt("Stahl", "M_Stahl").box((cx, H / 2, cz), (.16, H, .16))
bt("Stahl", "M_Stahl").box((0, H + .05, ZF + .06), (16.3, .18, .22))
bt("Stahl", "M_Stahl").box((X0 - .06, H + .05, -4), (.22, .18, 9.3))
bt("Stahl", "M_Stahl").box((X1 + .06, H + .05, -4), (.22, .18, 9.3))
for xd in (X0 + .06, X1 - .06):
    bt("Stahl", "M_Stahl").cyl((xd, H / 2, ZF + .1), .06, .06, H, 12)
# Fensterband: jedes Fenster einzeln (für Flackern/Ausfall auf der Webseite)
for i, wc in enumerate(WINS):
    single(f"Fenster_Halle_{i}", "M_FensterHalle", lambda b, wc=wc: b.quad((wc, WIN_Y, ZF + .02), WIN_W, WIN_H))
    fw, fh, t = WIN_W + .1, WIN_H + .1, .05
    for (cx, cy, sw, sh) in ((wc, WIN_Y + fh / 2, fw, t), (wc, WIN_Y - fh / 2, fw + .1, t), (wc - fw / 2, WIN_Y, t, fh), (wc + fw / 2, WIN_Y, t, fh),
                             (wc - WIN_W / 6, WIN_Y, .03, WIN_H), (wc + WIN_W / 6, WIN_Y, .03, WIN_H)):
        bt("Rahmen", "M_StahlDunkel").box((cx, cy, ZF + .05), (sw, sh, .06))
# Ladetore
for dc in DOORS:
    bt("Tor", "M_Tor", .01).box((dc, 1.3, ZF + .02), (2.2, 2.6, .05))
    for k in range(1, 7):
        bt("Rahmen", "M_StahlDunkel").box((dc, k * .4, ZF + .055), (2.2, .03, .03))
    bt("Torfenster", "M_Torfenster").box((dc, 1.95, ZF + .06), (1.8, .16, .01))
    bt("Stahl", "M_Stahl").box((dc - 1.17, 1.38, ZF + .08), (.12, 2.76, .16))
    bt("Stahl", "M_Stahl").box((dc + 1.17, 1.38, ZF + .08), (.12, 2.76, .16))
    bt("Stahl", "M_Stahl").box((dc, 2.77, ZF + .08), (2.46, .14, .16))
    bt("Vordach", "M_StahlDunkel", .015).box((dc, 2.98, ZF + .6), (2.9, .09, 1.15))
    for s in (-1, 1):
        bt("Stahl", "M_Stahl").cyl((dc + s * 1.3, 3.25, ZF + .62), .015, .015, 1.25, 6, 'z')
        bt("Gummi", "M_Gummi", .01).box((dc + s * .85, .95, ZF + .1), (.26, .36, .18))
        bt("Gelb", "M_Gelb").cyl((dc + s * 1.55, .5, ZF + .55), .09, .09, 1.0, 14)
    bt("Dockleuchte", "M_Dockleuchte").box((dc, 2.9, ZF + .95), (.5, .05, .14))
# Personaltür rechts
bt("Tor", "M_Tor", .01).box((7.6, 1.05, ZF + .02), (.95, 2.1, .05))
bt("Stahl", "M_Stahl").box((7.6, 2.18, ZF + .08), (1.15, .1, .14))
bt("Vordach", "M_StahlDunkel", .015).box((7.6, 2.45, ZF + .4), (1.4, .07, .8))
bt("Dockleuchte", "M_Dockleuchte").box((7.6, 2.38, ZF + .55), (.3, .04, .1))
# Sheddach mit Oberlichtern
TW, RH = 16 / 5, 1.5
for i in range(5):
    x0 = X0 + i * TW
    bt("Dach", "M_Dach").prism([(x0, H + .14), (x0 + TW, H + .14), (x0, H + .14 + RH)], ZB, ZF)
    single(f"Oberlicht_{i}", "M_Oberlicht", lambda b, x0=x0: b.quad((x0 - .012, H + .14 + RH * .5, (ZF + ZB) / 2), 8.6, RH * .82, '-x'))
    z = ZF - .2
    while z > ZB:
        bt("Rahmen", "M_StahlDunkel").box((x0 - .01, H + .14 + RH * .5, z), (.05, RH * .9, .05)); z -= 1.0
    bt("Stahl", "M_Stahl").box((x0 + TW / 2, H + .14 + RH / 2 + .02, ZF + .02), (TW * 1.05, .06, .06), 0)
    # Firstkante
    bt("Stahl", "M_Stahl").box((x0, H + .14 + RH, (ZF + ZB) / 2), (.1, .08, 9.1))

# ---------- Bürogebäude ----------
OX, OZ = -13, -2
bt("Beton", "M_Beton", .02).box((OX, .25, OZ), (6.2, .5, 5.2))
bt("Buero", "M_Buero", .03).box((OX, 4.25, OZ), (6, 7.5, 5))
for r in range(5):
    bt("Band", "M_Band", .01).box((OX, 1.85 + r * 1.2, OZ), (6.1, .1, 5.1))
def owin(c, facing, kind):
    m = {"warm": "M_BueroWarm", "kalt": "M_BueroKalt", "aus": "M_BueroAus"}[kind]
    w, h = 1.0, .62
    x, y, z = c
    if facing == 'z':
        bt("Buero_" + kind, m).quad((x, y, z + .02), w, h, 'z')
        for (cx, cy, sw, sh) in ((x, y + .34, w + .08, .05), (x, y - .34, w + .12, .05), (x - .52, y, .05, h + .08), (x + .52, y, .05, h + .08), (x, y, .03, h)):
            bt("Rahmen", "M_StahlDunkel").box((cx, cy, z + .045), (sw, sh, .05))
    else:
        s = -1 if facing == '-x' else 1
        bt("Buero_" + kind, m).quad((x + s * .02, y, z), w, h, facing)
        for (cz, cy, sw, sh) in ((z, y + .34, w + .08, .05), (z, y - .34, w + .12, .05), (z - .52, y, .05, h + .08), (z + .52, y, .05, h + .08), (z, y, .03, h)):
            bt("Rahmen", "M_StahlDunkel").box((x + s * .045, cy, cz), (.05, sh, sw))
def kind(r, c):
    lit = (r * 7 + c * 3) % 5 != 0
    return "aus" if not lit else ("kalt" if (r + c) % 4 == 1 else "warm")
for r in range(1, 6):
    for c in range(4):
        owin((-15.1 + c * 1.4, 1.2 + r * 1.2, .5), 'z', kind(r, c))
    for c in range(3):
        owin((-16, 1.2 + r * 1.2, -.6 - c * 1.4), '-x', kind(r + 2, c))
        owin((-10, 1.2 + r * 1.2, -.6 - c * 1.4), 'x', kind(r + 1, c + 1))
# Eingang / Lobby im Erdgeschoss
bt("Lobby", "M_Lobby").quad((OX, 1.15, .52), 5.2, 1.15, 'z')
for k in range(7):
    bt("Rahmen", "M_StahlDunkel").box((OX - 2.6 + k * 5.2 / 6, 1.15, .55), (.05, 1.2, .05))
bt("Rahmen", "M_StahlDunkel").box((OX, 1.77, .55), (5.3, .06, .06))
bt("Vordach", "M_StahlDunkel", .015).box((OX, 1.92, 1.15), (3.2, .1, 1.4))
for s in (-1.4, 1.4):
    bt("Stahl", "M_Stahl").cyl((OX + s, .95, 1.7), .05, .05, 1.9, 12)
# Dach: Brüstung, Klimageräte, Antenne
for (c, s) in (((OX, 8.15, .45), (6.1, .3, .12)), ((OX, 8.15, -4.45), (6.1, .3, .12)), ((-15.97, 8.15, OZ), (.12, .3, 5)), ((-10.03, 8.15, OZ), (.12, .3, 5))):
    bt("Band", "M_Band", .01).box(c, s)
for (c, s) in (((-12, 8.35, -2.5), (1.6, .7, 1.2)), ((-14.2, 8.25, -1), (1.0, .5, 1.0))):
    bt("Klima", "M_StahlDunkel", .02).box(c, s)
    bt("Stahl", "M_Stahl").cyl((c[0], c[1] + s[1] / 2 + .02, c[2]), min(s[0], s[2]) * .32, min(s[0], s[2]) * .32, .05, 24)
    bt("Gummi", "M_Gummi").cyl((c[0], c[1] + s[1] / 2 + .05, c[2]), min(s[0], s[2]) * .26, min(s[0], s[2]) * .26, .02, 24)
bt("Stahl", "M_Stahl").cyl((-15.4, 9.1, -4), .03, .03, 2.2, 8)
single("Antennenlicht", "M_Warnlicht", lambda b: b.cyl((-15.4, 10.23, -4), .07, .07, .1, 12))

# ---------- Silos ----------
for (sx, sz) in ((11, -9), (14.4, -7.6)):
    bt("Beton", "M_Beton", .02).cyl((sx, .5, sz), 1.58, 1.58, 1.0, 40)
    bt("Silo", "M_Silo").cyl((sx, 4.5, sz), 1.5, 1.5, 7.0, 48)
    for k in range(6):
        bt("Stahl", "M_Stahl").cyl((sx, 1.8 + k * 1.2, sz), 1.54, 1.54, .1, 48)
    bt("Silo", "M_Silo").cyl((sx, 8.6, sz), 1.52, .3, 1.2, 48)
    bt("Stahl", "M_Stahl").cyl((sx, 9.3, sz), .3, .3, .3, 20)
    a = math.radians(135)
    for off in (-.22, .22):
        px = sx + math.cos(a) * 1.62 + math.cos(a + math.pi / 2) * off
        pz = sz + math.sin(a) * 1.62 + math.sin(a + math.pi / 2) * off
        bt("Stahl", "M_Stahl").cyl((px, 4.4, -pz if False else pz), .025, .025, 8.0, 6)
    y = .6
    while y < 8.2:
        bt("Stahl", "M_Stahl").box((sx + math.cos(a) * 1.62, y, sz + math.sin(a) * 1.62), (.46, .03, .03), math.radians(45)); y += .32
    bt("Stahl", "M_Stahl").cyl((sx, 8.25, sz), 1.62, 1.62, .05, 48)

# ---------- Schornstein ----------
bt("Kamin", "M_Kamin").cyl((7.5, 6.5, -13), .64, .46, 13, 32)
for yb in (11.4, 12.2):
    bt("Stahl", "M_Stahl").cyl((7.5, yb, -13), .52, .52, .16, 32)
bt("Stahl", "M_Stahl").cyl((7.5, 10.4, -13), .95, .95, .06, 32)
bt("Stahl", "M_Stahl").cyl((7.5, 12.95, -13), .5, .5, .18, 32)

# ---------- Rohrbrücke ----------
path = [Vector((6.5, 4.6, -4)), Vector((8.5, 5.6, -6)), Vector((10.2, 5.8, -8.6))]
def pipe(name, m, pts, r):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = 16
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 3
    for i, p in enumerate(pts): sp.points[i].co = (*B(*p), 1)
    cu.materials.append(MATS[m])
    ob = bpy.data.objects.new(name, cu); coll.objects.link(ob); return ob
pipe("Rohr_Haupt", "M_Rohr", [p + Vector((0, 0, 0)) for p in path], .16)
pipe("Rohr_Neben", "M_Rohr", [p + Vector((0, -.32, .18)) for p in path], .09)
for t in (.3, .72):
    p = path[0].lerp(path[1], t * 2) if t < .5 else path[1].lerp(path[2], (t - .5) * 2)
    for s in (-.45, .45):
        bt("Stahl", "M_Stahl").box((p.x + s * .6, p.y / 2, p.z + s * .4), (.12, p.y, .12))
    bt("Stahl", "M_Stahl").box((p.x, p.y - .25, p.z), (1.25, .1, .12), math.atan2(.4, .6))

# ---------- Straßenlaternen ----------
for i in range(6):
    x = -15 + i * 6.5
    bt("Beton", "M_Beton", .02).cyl((x, .15, 7.9), .13, .13, .3, 12)
    bt("Stahl", "M_Stahl").cyl((x, 1.75, 7.9), .06, .045, 3.3, 10)
    bt("Stahl", "M_Stahl").box((x, 3.38, 7.62), (.06, .06, .6))
    bt("Leuchtengehaeuse", "M_StahlDunkel", .01).box((x, 3.38, 7.32), (.46, .1, .24))
    bt("Laterne", "M_Laterne").box((x, 3.325, 7.32), (.38, .01, .18))

# ---------- QRS-Messschrank (Station 01: hier hört QRS.AI mit) ----------
CX, CZ = -3.2, 3.2
bt("Gummi", "M_Gummi", .01).box((CX, .075, CZ), (1.08, .15, .68))
bt("Schrank", "M_Schrank", .02).box((CX, 1.1, CZ), (1.0, 1.9, .6))
bt("Schrank", "M_Schrank", .02).box((CX, 2.09, CZ - .02), (1.12, .07, .72))
bt("Gummi", "M_Gummi").box((CX - .02, 1.1, CZ + .303), (.012, 1.7, .01))
bt("Stahl", "M_Stahl").box((CX + .2, 1.2, CZ + .32), (.04, .2, .04))
for k in range(5):
    bt("Gummi", "M_Gummi").box((CX - .25, .35 + k * .06, CZ + .303), (.36, .02, .01))
bt("Display", "M_Display").quad((CX - .25, 1.55, CZ + .305), .34, .2, 'z')
bt("Akzent", "M_Akzent").box((CX - .505, 1.1, CZ + .305), (.02, 1.9, .02))
bt("Akzent", "M_Akzent").box((CX + .505, 1.1, CZ + .305), (.02, 1.9, .02))
single("LED_Status", "M_LED", lambda b: b.cyl((CX + .3, 1.7, CZ + .31), .035, .035, .02, 16, 'z'))
bt("Rohr", "M_Rohr").cyl((CX, .1, CZ - .45), .07, .07, .5, 12, 'z')

# ---------- Kleinzeug am Dock ----------
for k, (px, pz) in enumerate(((6.4, 1.6), (6.4, 2.6), (-7.1, 1.7))):
    bt("Palette", "M_Palette").box((px, .07, pz), (1.2, .14, .8))
    if k < 2:
        bt("Karton", "M_Karton", .01).box((px - .25, .45, pz), (.55, .62, .7))
        bt("Karton", "M_Karton", .01).box((px + .3, .38, pz - .05), (.5, .48, .6))
for k in range(3):
    bt("Fass", "M_Fass", .005).cyl((-6.9 + k * .62, .45, 2.9), .28, .28, .9, 20)

for b in BATCHES.values():
    b.done()
print("Fabrik gebaut:", len(coll.objects), "Objekte")
