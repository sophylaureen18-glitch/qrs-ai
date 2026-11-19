# Q.R.S AI – Station 07 „The World of Q.R.S AI“: neun Einsatzorte als kleine Dioramen auf Sechseck-Sockeln (Blender-Modell).
# Festivalbühne, Fernsehstudio, Rechenzentrum, Baustelle mit Turmdrehkran, Bohrinsel, Messestand, Industrieanlage,
# Feldlager (Militär), Maritime Systeme (Kreuzfahrtschiff, Containerschiff, Flugzeugträger) – dazu die Zentrale in der Mitte.
# Jeder Ort ist um seinen eigenen Ursprung gebaut (Vorderseite = +Z, zeigt zur Mitte des Rings).
# Bewegliche Teile und Lichtpunkte sind eigene Knoten (Kran, Kamerawagen, Strahler, Blinklichter, Bildschirme);
# die Webseite hängt dort Lichtkegel, Flamme und Bildschirminhalte an und bewegt sie.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Einsatzorte")
GY = .16      # Oberkante Sockel
RS = 2.75     # Sockel-Radius (Ecke)

# ---------- Materialien ----------
mat("E_Sockel", 0x0d1524, .35, .6, coat=.5)
mat("E_Kante", 0x10202c, .3, .3, 0x3ee0d2, 1.4)      # Leuchtkante, Farbe setzt die Webseite je Ort
mat("E_Rasen", 0x15301f, .95, 0)
mat("E_Studio", 0x1b2333, .45, .2, coat=.3)
mat("E_Doppelboden", 0x2b3549, .55, .35)
mat("E_Kies", 0x3a3836, .95, 0)
mat("E_Wasser", 0x0a2a52, .5, 0, coat=0)
mat("E_Hallenboden", 0x2a3341, .5, .2, coat=.3)
mat("E_Stahl", 0x2e3c55, .45, .65)
mat("E_Alu", 0x9db0cc, .3, .9)
mat("E_Schwarz", 0x0b0f17, .55, .3)
mat("E_Gehaeuse", 0x2b3a56, .45, .4, coat=.3)
mat("E_Rack", 0x131b29, .4, .55)
mat("E_Server", 0x222c40, .45, .6)
mat("E_Hell", 0xa9b5c7, .65, .1)
mat("E_Beton", 0x6c7587, .9, 0)
mat("E_Gelb", 0xd9a03a, .5, .35)
mat("E_Orange", 0xe0682a, .45, .2)
mat("E_Holz", 0x7a5a3c, .7, .05)
mat("E_Ziegel", 0x94503a, .85, 0)
mat("E_Rost", 0x8a4a2a, .8, .3)
mat("E_Stoff", 0x1c2336, .9, 0)
mat("E_Polster", 0x2e3f74, .85, 0)
mat("E_Teppich", 0x1d2c52, .95, 0)
mat("E_Gruen", 0x2c9660, .85, 0)
mat("E_Blatt", 0x1f5a35, .8, 0)
mat("E_Container", 0x39598a, .55, .4)
mat("E_HeliDeck", 0x234a38, .7, .1)
mat("E_Glas", 0x8fb8e0, .05, .1)                       # Webseite macht es durchsichtig
mat("E_Reifen", 0x101216, .8, 0)
mat("E_Banner", 0x15214a, .5, .2)
mat("E_Oliv", 0x46523a, .75, .15)
mat("E_OlivDunkel", 0x2e3626, .8, .1)
mat("E_Sand", 0x8c7d5c, .95, 0)
mat("E_Tarn", 0x3b4a30, .95, 0)
mat("E_Weiss", 0x9eaabb, .55, .1)
mat("E_Rumpf", 0x14284a, .45, .3, coat=.5)
mat("E_Deck", 0x8a6a4a, .7, 0)
mat("E_Tank", 0x7f8ca2, .4, .7)
mat("E_Pool", 0x1f8fb0, .2, 0, 0x2fb8d8, .6)
mat("E_Messewand", 0x9eabbf, .6, .1)
mat("E_Grau", 0x56606e, .6, .35)
mat("E_DeckGrau", 0x414955, .85, .1)
mat("E_Jet", 0xa9b3c2, .45, .4)
# Leuchten
mat("E_QRS", 0x0b3b38, .3, .1, 0x3ee0d2, 2.4)          # QRS-Modul: pulsiert auf der Webseite im Herzschlag
mat("E_LED_A", 0x0b2a3a, .3, .1, 0x5fe8ff, 2.0)
mat("E_LED_B", 0x0b3a1e, .3, .1, 0x34e07a, 2.0)
mat("E_LED_C", 0x3a2a0b, .3, .1, 0xffb347, 2.0)
mat("E_Mag", 0x3a0b2a, .3, .1, 0xff5fd2, 2.2)
mat("E_Violett", 0x1d1440, .3, .1, 0x9b7bff, 2.2)
mat("E_Rot", 0x3a0b10, .3, .1, 0xff4d5e, 2.4)
mat("E_Weisslicht", 0x404a58, .3, .1, 0xe4eeff, 1.5)
mat("E_Warmlicht", 0x4a3a20, .3, .1, 0xffd9a0, 2.4)
mat("E_Fenster", 0x2a2418, .3, .1, 0xffd9a0, 1.1)
mat("E_Kaltluft", 0x1a2a3a, .5, .2, 0x5fe8ff, .45)
mat("E_Schirm", 0x081422, .3, .2, 0x3a7ab8, .9)

# ---------- Hilfen ----------
def place_root(o, x=0.0, y=0.0, z=0.0, ry=0.0, rx=0.0):
    o.matrix_basis = Matrix.Translation(B(x, y, z)) @ rot(rx, ry, 0)

def sub(K, name, prefix, x=0.0, y=0.0, z=0.0, ry=0.0, rx=0.0):
    S = Kit(coll, name, prefix); S.root.parent = K.root; place_root(S.root, x, y, z, ry, rx); return S

def marker(K, name, x, y, z, ry=0.0, rx=0.0):
    e = bpy.data.objects.new(name, None); coll.objects.link(e); e.parent = K.root; place_root(e, x, y, z, ry, rx); return e

def hexslab(b, r, y0, y1, a0=0.0, cx=0.0, cz=0.0):
    P = [(cx + r * math.cos(a0 + k * math.pi / 3), cz + r * math.sin(a0 + k * math.pi / 3)) for k in range(6)]
    top = [b.bm.verts.new(B(x, y1, z)) for x, z in P]; bot = [b.bm.verts.new(B(x, y0, z)) for x, z in P]
    b.bm.faces.new(top); b.bm.faces.new(list(reversed(bot)))
    for k in range(6):
        j = (k + 1) % 6; b.bm.faces.new([top[k], bot[k], bot[j], top[j]])

def extrude_x(b, prof, x0, x1):
    """Profil (y, z) entlang X von x0 bis x1."""
    a = [b.bm.verts.new(B(x1, y, z)) for y, z in prof]; c = [b.bm.verts.new(B(x0, y, z)) for y, z in prof]
    b.bm.faces.new(a); b.bm.faces.new(list(reversed(c)))
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n; b.bm.faces.new([a[i], c[i], c[j], a[j]])

def sector(b, cx, cz, r0, r1, y0, y1, a0, a1, seg=24):
    """Bogenstück im Grundriss (Theke, Ringe): Winkel in der x-z-Ebene."""
    rows = []
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg; ca, sa = math.cos(a), math.sin(a)
        rows.append([b.bm.verts.new(B(cx + r * ca, y, cz + r * sa)) for r, y in ((r0, y0), (r1, y0), (r1, y1), (r0, y1))])
    for i in range(seg):
        A_, Bn = rows[i], rows[i + 1]
        for j in range(4): b.bm.faces.new([A_[j], A_[(j + 1) % 4], Bn[(j + 1) % 4], Bn[j]])
    b.bm.faces.new(list(reversed(rows[0]))); b.bm.faces.new(rows[-1])

def frustum_x(b, x0, x1, w0, h0, w1, h1, yc=0.0, zc=0.0):
    """Vierkant-Trichter entlang X (Softbox, Kompendium): bei x0 Größe w0×h0, bei x1 w1×h1 (w = z-Richtung)."""
    def ring(x, w, h): return [b.bm.verts.new(B(x, yc + sy * h / 2, zc + sz * w / 2)) for sy, sz in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
    A_, Bn = ring(x0, w0, h0), ring(x1, w1, h1)
    b.bm.faces.new(list(reversed(A_))); b.bm.faces.new(Bn)
    for j in range(4): b.bm.faces.new([A_[j], A_[(j + 1) % 4], Bn[(j + 1) % 4], Bn[j]])

def lattice(b, a, c, w, n, t, td=None, tri=False, up=(0, 1, 0), rungs=2):
    """Fachwerkträger (Traverse, Kranausleger) von a nach c: 4 oder 3 Gurte, Diagonalen im Zickzack."""
    A_ = Vector(a); Cc = Vector(c); d = Cc - A_; dn = d.normalized(); td = td or t * .6
    u = Vector(up)
    if abs(dn.dot(u)) > .95: u = Vector((1, 0, 0)) if abs(dn.x) < .9 else Vector((0, 0, 1))
    s = dn.cross(u).normalized(); v = s.cross(dn).normalized()
    if tri: offs = [v * (w * .5774), -v * (w * .2887) + s * (w / 2), -v * (w * .2887) - s * (w / 2)]
    else: offs = [(s + v) * (w / 2), (s - v) * (w / 2), (-s - v) * (w / 2), (-s + v) * (w / 2)]
    k = len(offs)
    for o in offs: b.beam(tuple(A_ + o), tuple(Cc + o), t)
    for i in range(n):
        p0 = A_ + d * (i / n); p1 = A_ + d * ((i + 1) / n)
        for j in range(k):
            o0, o1 = offs[j], offs[(j + 1) % k]
            if (i + j) % 2 == 0: b.beam(tuple(p0 + o0), tuple(p1 + o1), td)
            else: b.beam(tuple(p0 + o1), tuple(p1 + o0), td)
        if rungs and (i % rungs == rungs - 1 or i == n - 1):
            for j in range(k): b.beam(tuple(p1 + offs[j]), tuple(p1 + offs[(j + 1) % k]), td)
    for j in range(k): b.beam(tuple(A_ + offs[j]), tuple(A_ + offs[(j + 1) % k]), td)

def tower(b, base, h, w0, w1, n, t, td=None, xb=True):
    """Sich verjüngender Gittermast (Bohrturm, Kranmast) mit Kreuzverbänden."""
    bx, by, bz = base; td = td or t * .6
    def cp(k, f):
        w = (w0 + (w1 - w0) * f) / 2; sx = (-1, 1, 1, -1)[k]; sz = (-1, -1, 1, 1)[k]
        return (bx + sx * w, by + h * f, bz + sz * w)
    for k in range(4): b.beam(cp(k, 0), cp(k, 1), t)
    for i in range(n):
        f0, f1 = i / n, (i + 1) / n
        for k in range(4):
            k2 = (k + 1) % 4
            b.beam(cp(k, f0), cp(k2, f1), td)
            if xb: b.beam(cp(k2, f0), cp(k, f1), td)
            b.beam(cp(k, f1), cp(k2, f1), td)

def sphere(b, c, r, seg=14, rings=8):
    prof = [(max(.001, r * math.sin(math.pi * i / rings)), r - r * math.cos(math.pi * i / rings)) for i in range(rings + 1)]
    b.lathe((c[0], c[1] - r, c[2]), prof, seg)

def sockel(K, top):
    """Sechseck-Sockel mit Leuchtkante (gerade Kante zur Ringmitte)."""
    hexslab(K.bt("Sockel", "E_Sockel", .02), RS, 0, .12)
    hexslab(K.bt("Boden_" + top, top), RS - .1, .12, GY)
    k = K.bt("Kante", "E_Kante")
    for i in range(6):
        a0, a1 = i * math.pi / 3, (i + 1) * math.pi / 3; R = RS + .012
        k.beam((R * math.cos(a0), .1, R * math.sin(a0)), (R * math.cos(a1), .1, R * math.sin(a1)), .03)

def qrs_box(K, x, y, z, ry=0.0, w=.36, h=.6, d=.26, mat_body="E_Gehaeuse"):
    """Stromverteiler mit QRS-Modul (Leuchtstreifen vorne). Vorderseite zeigt nach +Z (gedreht um ry)."""
    S = sub(K, K.prefix + "Verteiler", K.prefix + "Vt_", x, y, z, ry)
    S.bt("Body", mat_body, .012).box((0, h / 2, 0), (w, h, d))
    S.bt("Dunkel", "E_Schwarz").box((0, h / 2, d / 2 + .004), (w - .05, h - .05, .006))
    S.bt("Modul", "E_Gehaeuse", .006).box((0, h * .72, d / 2 + .02), (w * .55, h * .2, .03))
    S.bt("QRS", "E_QRS").box((0, h * .72 - h * .06, d / 2 + .037), (w * .42, .016, .006))
    S.bt("QRS", "E_QRS").box((-w * .17, h * .72 + h * .04, d / 2 + .037), (.022, .022, .006))
    for i in range(3):   # Steckdosen
        S.bt("Dose", "E_Rot" if i == 0 else "E_Schwarz").cyl((-w * .25 + i * w * .25, h * .3, d / 2 + .015), .03, .03, .03, 10, 'z')
    S.finish()
    return S

def cable(b, pts, r=.022):
    b.tube(pts, r, 8)

# =====================================================================
# 1  Events & Festivals – Festivalbühne
# =====================================================================
def festival():
    K = Kit(coll, "Ort_Festival", "Fest_"); sockel(K, "E_Rasen")
    bk = K.bt("Schwarz", "E_Schwarz"); al = K.bt("Alu", "E_Alu")
    ST = GY + .58
    bk.box((0, GY + .28, -.45), (3.5, .56, 2.1))
    K.bt("Buehne", "E_Gehaeuse", .01).box((0, ST - .01, -.45), (3.58, .04, 2.18))
    K.bt("LED_A", "E_LED_A").box((0, ST - .035, .645), (3.5, .012, .012))
    for x in (-1.1, -.55, 0, .55, 1.1):   # Bodenscheinwerfer an der Bühnenkante
        K.bt("Gehaeuse", "E_Gehaeuse").cyl((x, ST + .05, .52), .045, .045, .1, 12, 'y')
        K.bt("Warm", "E_Warmlicht").cyl((x, ST + .102, .52), .036, .036, .006, 12, 'y')
    # Traversen-Türme und Dach
    TX, Z0, Z1, TOP = 1.86, -1.42, .52, 3.25
    for x in (-TX, TX):
        for z in (Z0, Z1):
            lattice(al, (x, GY + .02, z), (x, TOP, z), .16, 13, .024, .012)
            K.bt("Stahl", "E_Stahl").box((x, GY + .015, z), (.32, .03, .32))
    lattice(al, (-2.32, TOP, Z1), (2.32, TOP, Z1), .16, 20, .024, .012)
    lattice(al, (-TX, TOP, Z0), (TX, TOP, Z0), .16, 16, .024, .012)
    for x in (-TX, TX): lattice(al, (x, TOP, Z0), (x, TOP, Z1), .16, 8, .024, .012)
    for x in (-TX, TX):
        for z in (Z0, Z1): K.bt("Stahl", "E_Stahl").box((x, TOP, z), (.2, .2, .2))
    # Dach: flacher Bogen aus Stoff
    arch = []
    for i in range(25):
        u = -1 + 2 * i / 24; arch.append((u * 2.12, TOP + .16 + .38 * (1 - u * u)))
    poly = arch + [(x, y + .05) for x, y in reversed(arch)]
    K.bt("Stoff", "E_Stoff").prism(poly, Z0 - .2, Z1 + .22)
    # LED-Wand hinten (Bild macht die Webseite)
    bk.box((0, ST + .93, -1.43), (2.98, 1.72, .08))
    marker(K, "Fest_LED", 0, ST + .93, -1.385)
    # Moving Heads an der vorderen Traverse
    for i, x in enumerate((-1.24, -.62, 0, .62, 1.24)):
        K.bt("Gehaeuse", "E_Gehaeuse", .006).box((x, TOP - .13, Z1), (.15, .05, .15))
        for s in (-1, 1): bk.box((x + s * .075, TOP - .21, Z1), (.018, .14, .05))
        K.bt("Kopf", "E_Schwarz", .01).cyl((x, TOP - .26, Z1), .065, .07, .15, 14, 'y')
        K.bt(["Mag", "LED_A", "LED_C", "Violett", "Mag"][i], ["E_Mag", "E_LED_A", "E_LED_C", "E_Violett", "E_Mag"][i]).cyl((x, TOP - .337, Z1), .05, .05, .006, 14, 'y')
        marker(K, f"Fest_Strahler_{i}", x, TOP - .34, Z1)
    for x in (-1.0, 0, 1.0):   # Washlights hinten
        K.bt("Kopf", "E_Schwarz", .01).cyl((x, TOP - .2, Z0), .07, .07, .12, 14, 'y')
        K.bt("Violett", "E_Violett").cyl((x, TOP - .262, Z0), .055, .055, .006, 14, 'y')
    # Line-Arrays links und rechts
    for s in (-1, 1):
        x = s * 2.14
        K.bt("Stahl", "E_Stahl").box((x, TOP - .2, Z1 - .05), (.4, .03, .34))
        for k in (-1, 1): bk.beam((x + k * .15, TOP - .19, Z1 - .05), (x + k * .15, TOP - .08, Z1 - .05), .012)
        y, z = TOP - .3, Z1 - .05
        for i in range(7):
            a = .02 + i * .055
            bk.box((x, y, z), (.36, .13, .3), rx=a)
            K.bt("Gitter", "E_Gehaeuse").box((x, y - math.sin(a) * .152, z + math.cos(a) * .152), (.32, .1, .006), rx=a)
            y -= .14 * math.cos(a); z += .14 * math.sin(a) * .5
    for s in (-1, 1):   # Subwoofer vor der Bühne
        for k in range(2):
            bk.box((s * 1.25, GY + .17 + k * .34, .95), (.55, .33, .45))
            K.bt("Gitter", "E_Gehaeuse").box((s * 1.25, GY + .17 + k * .34, 1.177), (.49, .27, .006))
    # Absperrgitter
    for i in range(3):
        x0 = -1.5 + i * 1.0
        for x in (x0 + .04, x0 + .96):
            al.beam((x, GY, 1.5), (x, GY + .5, 1.5), .02)
            K.bt("Stahl", "E_Stahl").box((x, GY + .01, 1.42), (.06, .02, .3))
        al.beam((x0 + .04, GY + .5, 1.5), (x0 + .96, GY + .5, 1.5), .022)
        al.beam((x0 + .04, GY + .08, 1.5), (x0 + .96, GY + .08, 1.5), .016)
        for k in range(1, 12): al.beam((x0 + .04 + k * .0767, GY + .08, 1.5), (x0 + .04 + k * .0767, GY + .5, 1.5), .007)
    K.finish()
    qrs_box(K, 2.05, GY, -.4, ry=math.pi / 2)
    c = Kit(coll, None, "Fest_K_"); c.root = K.root
    cable(c.bt("Kabel", "E_Schwarz"), [(1.92, GY + .03, -.3), (1.8, GY + .025, -.1), (1.77, GY + .03, .1)])
    cable(c.bt("Kabel", "E_Schwarz"), [(1.92, GY + .03, -.5), (1.85, GY + .025, .4), (1.6, GY + .025, .8), (1.53, GY + .03, .95)])
    cable(c.bt("Kabel", "E_Schwarz"), [(1.92, GY + .03, -.45), (1.9, GY + .025, .7), (.2, GY + .025, 1.3), (-.97, GY + .03, .95)])
    c.finish()

# =====================================================================
# 2  Film- und TV-Studios – Fernsehstudio (Nachrichtenstudio mit Videowand, Moderationstisch, Studiokameras, Lichtrost)
# =====================================================================
def tvstudio():
    K = Kit(coll, "Ort_TV", "TV_"); sockel(K, "E_Studio")
    bk = K.bt("Schwarz", "E_Schwarz"); al = K.bt("Alu", "E_Alu")
    # Podest mit Leuchtring
    K.bt("Podest", "E_Gehaeuse", .01).cyl((0, GY + .03, -.75), 1.45, 1.45, .06, 56, 'y')
    K.bt("LED_A", "E_LED_A").torus((0, GY + .062, -.75), 1.45, .012, 'y', 72, 6)
    # Videowand hinten (Bild zeichnet die Webseite) + zwei schräge Seitenwände
    bk.box((0, GY + 1.3, -1.6), (3.12, 1.62, .1))
    K.bt("Schirm", "E_Schirm").box((0, GY + 1.3, -1.548), (3.0, 1.5, .004))
    marker(K, "TV_Wand", 0, GY + 1.3, -1.544)
    for s in (-1, 1):
        x, z, ry = s * 1.86, -1.08, -s * .95
        bk.box((x, GY + 1.2, z), (.96, 1.42, .08), ry=ry)
        K.bt("Seite", "E_LED_A" if s < 0 else "E_Violett").box((x + math.cos(ry) * 0 + math.sin(ry) * .045, GY + 1.2, z + math.cos(ry) * .045), (.88, 1.34, .004), ry=ry)
        bk.box((x, GY + .25, z), (.6, .5, .3), ry=ry)
    # Moderationstisch (Bogen nach vorne) mit Leuchtstreifen
    sector(K.bt("Tisch", "E_Gehaeuse", .006), 0, -1.45, .92, 1.08, GY + .06, GY + .78, math.radians(48), math.radians(132), 32)
    sector(K.bt("Hell", "E_Hell", .006), 0, -1.45, .86, 1.16, GY + .78, GY + .82, math.radians(45), math.radians(135), 32)
    sector(K.bt("LED_A", "E_LED_A"), 0, -1.45, 1.08, 1.088, GY + .16, GY + .19, math.radians(48), math.radians(132), 32)
    sector(K.bt("LED_A", "E_LED_A"), 0, -1.45, 1.08, 1.088, GY + .62, GY + .64, math.radians(48), math.radians(132), 32)
    for x in (-.32, .32):   # Laptops und Mikrofone auf dem Tisch
        K.bt("Alu", "E_Alu").box((x, GY + .83, -.52), (.26, .012, .18))
        K.bt("Alu", "E_Alu").box((x, GY + .92, -.6), (.26, .17, .012), rx=-.25)
        K.bt("Schirm", "E_Schirm").box((x, GY + .92, -.592), (.23, .14, .004), rx=-.25)
        bk.beam((x + .18, GY + .82, -.42), (x + .2, GY + .98, -.4), .012)
    # zwei Stühle hinter dem Tisch
    for x in (-.4, .4):
        P = sub(K, f"TV_Stuhl_{'L' if x < 0 else 'R'}", f"TV_S{int(x*10)}_", x, GY + .06, -.98)
        po = P.bt("Polster", "E_Polster", .02)
        po.box((0, .5, 0), (.38, .08, .36)); po.box((0, .82, -.16), (.38, .5, .06))
        P.bt("Alu", "E_Alu").cyl((0, .26, 0), .025, .025, .46, 10, 'y')
        P.bt("Schwarz", "E_Schwarz").cyl((0, .02, 0), .18, .18, .03, 16, 'y')
        P.finish()
    # Bodenmonitor (Rückschau für die Moderation)
    K.bt("Gehaeuse", "E_Gehaeuse", .006).box((0, GY + .14, .3), (.5, .2, .2), rx=.5)
    K.bt("Schirm", "E_Schirm").box((0, GY + .175, .23), (.44, .16, .004), rx=.5)
    # Studiokameras auf Pumpstativen (schwenkt die Webseite leicht)
    for i, (x, z) in enumerate(((-1.05, 1.2), (1.1, 1.05))):
        ang = math.atan2(x - 0, z - (-.75))
        Cm = sub(K, f"TV_Kamera_{i}", f"TV_C{i}_", x, GY, z, ry=ang)
        Cm.bt("Gehaeuse", "E_Gehaeuse", .01).cyl((0, .05, 0), .3, .3, .07, 6, 'y')
        for k in range(3):
            a = k * 2 * math.pi / 3
            Cm.bt("Reifen", "E_Reifen").cyl((.27 * math.cos(a), .03, .27 * math.sin(a)), .05, .05, .04, 12, 'x')
        Cm.bt("Alu", "E_Alu").cyl((0, .45, 0), .07, .07, .8, 16, 'y')
        Cm.bt("Schwarz", "E_Schwarz").cyl((0, .62, 0), .1, .1, .32, 16, 'y')
        Cm.bt("Alu", "E_Alu").torus((0, .72, 0), .2, .012, 'y', 28, 6)
        Cm.bt("Schwarz", "E_Schwarz").box((0, .92, 0), (.14, .08, .14))
        Cm.bt("Kamera", "E_Hell", .012).box((0, 1.08, .04), (.22, .24, .46))
        Cm.bt("Kamera", "E_Schwarz", .01).cyl((0, 1.08, -.27), .07, .075, .2, 18, 'z')
        Cm.bt("Prompter", "E_Schwarz", .01).box((0, 1.08, -.5), (.34, .3, .28))
        Cm.bt("Schirm", "E_Schirm").box((0, 1.08, -.642), (.3, .26, .004))
        Cm.bt("Sucher", "E_Schwarz", .006).box((0, 1.26, .12), (.2, .12, .16))
        Cm.bt("Schirm", "E_Schirm").box((0, 1.26, .201), (.17, .09, .004))
        for s in (-1, 1): Cm.bt("Alu", "E_Alu").beam((s * .06, .95, .1), (s * .2, .9, .62), .022)
        Cm.bt("Rot", "E_Rot").box((0, 1.215, -.36), (.06, .025, .03))
        marker(Cm, f"TV_Tally_{i}", 0, 1.24, -.36)
        Cm.finish()
    # Lichtrost unter der Decke mit Stufenlinsen-Scheinwerfern
    Y = GY + 2.95
    for z in (-1.35, .55): lattice(al, (-1.55, Y, z), (1.55, Y, z), .12, 14, .02, .01)
    for x in (-1.55, 1.55): lattice(al, (x, Y, -1.35), (x, Y, .55), .12, 9, .02, .01)
    lattice(al, (0, Y, -1.35), (0, Y, .55), .12, 9, .02, .01)
    for x, z in ((-1.55, -1.35), (1.55, -1.35), (-1.55, .55), (1.55, .55)):
        al.beam((x, Y, z), (x, Y + .9, z), .02)
    spots = [(-1.0, .55, .9, 0xffd9a0), (0, .55, .9, 0xffd9a0), (1.0, .55, .9, 0xffd9a0), (-.8, -1.35, -.7, 0x5fe8ff), (.8, -1.35, -.7, 0x9b7bff)]
    for k, (x, z, rx, col) in enumerate(spots):
        bk.beam((x, Y - .06, z), (x, Y - .2, z), .02)
        K.bt("Lampe", "E_Schwarz", .01).cyl((x, Y - .3, z), .1, .11, .24, 18, 'y', R=rot(rx, 0, 0))
        lm = "E_Warmlicht" if col == 0xffd9a0 else ("E_LED_A" if col == 0x5fe8ff else "E_Violett")
        K.bt("Linse" + lm, lm).cyl((x, Y - .3 - .125 * math.cos(rx), z - .125 * math.sin(rx)), .085, .085, .008, 18, 'y', R=rot(rx, 0, 0))
        marker(K, f"TV_Spot_{k}", x, Y - .3 - .13 * math.cos(rx), z - .13 * math.sin(rx), rx=rx)
    # ON-AIR-Schild über der Videowand (Schrift zeichnet die Webseite)
    bk.box((-.95, GY + 2.36, -1.6), (.62, .2, .08))
    marker(K, "TV_OnAir", -.95, GY + 2.36, -1.554)
    # Regieplatz vorne rechts
    R = sub(K, "TV_Regie", "TV_R_", 1.72, GY, .55, ry=-.75)
    R.bt("Gehaeuse", "E_Gehaeuse", .008).box((0, .38, 0), (.7, .76, .36))
    R.bt("Schwarz", "E_Schwarz").box((0, .77, .04), (.7, .03, .4), rx=-.1)
    for k in (-1, 0, 1):
        R.bt("Schwarz", "E_Schwarz", .006).box((k * .23, 1.0, -.1), (.21, .15, .02), ry=-k * .25)
        R.bt("Schirm", "E_Schirm").box((k * .23 + (.004 if k else 0), 1.0, -.088), (.19, .13, .004), ry=-k * .25)
    for k in range(10): R.bt("LED_" + "ABC"[k % 3], ["E_LED_A", "E_LED_B", "E_LED_C"][k % 3]).box((-.28 + k * .062, .795, .12), (.03, .01, .03))
    R.finish()
    K.finish()
    qrs_box(K, -1.92, GY, .38, ry=.7, w=.34, h=.62, d=.28)
    c = Kit(coll, None, "TV_K_"); c.root = K.root
    cable(c.bt("Kabel", "E_Schwarz"), [(-1.82, GY + .03, .5), (-1.5, GY + .025, .9), (-1.1, GY + .025, 1.05), (-1.05, GY + .03, 1.12)])
    cable(c.bt("Kabel", "E_Schwarz"), [(-1.8, GY + .03, .45), (-.8, GY + .025, 1.55), (.6, GY + .025, 1.45), (1.06, GY + .03, 1.0)])
    cable(c.bt("Kabel", "E_Schwarz"), [(-1.85, GY + .03, .3), (-1.4, GY + .025, -.2), (-.9, GY + .07, -.6)])
    cable(c.bt("Kabel", "E_Schwarz"), [(-1.78, GY + .03, .42), (.2, GY + .025, 1.0), (1.4, GY + .025, .75), (1.6, GY + .03, .6)])
    c.finish()

# =====================================================================
# 3  Rechenzentren – zwei Rack-Reihen mit Kaltgang-Einhausung
# =====================================================================
def rechenzentrum():
    K = Kit(coll, "Ort_RZ", "RZ_"); sockel(K, "E_Doppelboden")
    FY = GY + .1
    K.bt("Boden", "E_Doppelboden").box((0, GY + .05, 0), (3.5, .1, 3.3))
    fu = K.bt("Fuge", "E_Schwarz")
    for i in range(10): fu.box((-1.75 + i * .389, FY + .001, 0), (.012, .004, 3.3))
    for i in range(10): fu.box((0, FY + .001, -1.65 + i * .367), (3.5, .004, .012))
    K.finish()
    K0 = K; K = sub(K0, "RZ_Raum", "RZ_R_", 0, 0, 0, ry=math.pi / 2)
    led = ["LED_A", "LED_B", "LED_C"]; ledm = ["E_LED_A", "E_LED_B", "E_LED_C"]
    def rack(x, zc, f, kind):
        w, h, d = .58, 2.0, .82; fz = zc + f * d / 2
        K.bt("Rack", "E_Rack", .008).box((x, FY + h / 2, zc), (w, h, d))
        K.bt("Schwarz", "E_Schwarz").box((x, FY + h / 2, fz + f * .002), (w - .06, h - .1, .004))
        if kind == 'kuehl':
            for k in range(26): K.bt("Server", "E_Server").box((x, FY + .14 + k * .068, fz + f * .006), (w - .1, .03, .01))
            K.bt("Schirm", "E_Schirm").box((x, FY + 1.82, fz + f * .013), (.16, .09, .004))
        else:
            for k in range(12):
                y = FY + .16 + k * .148; K.bt("Server", "E_Server").box((x, y, fz + f * .008), (w - .1, .115, .012))
                for j in range(3):
                    q = (int(x * 7) + k * 3 + j * 5 + (0 if f > 0 else 2)) % 7
                    if q < 4: K.bt(led[q % 3] + "_" + str((k + j * 2 + int(x * 5)) % 4), ledm[q % 3]).box((x - .2 + j * .035, y + .03, fz + f * .016), (.018, .012, .004))
                K.bt("Schwarz", "E_Schwarz").box((x + .08, y, fz + f * .0145), (.26, .07, .002))
        # Glastür mit Rahmen
        K.bt("Glas", "E_Glas").box((x, FY + h / 2, fz + f * .03), (w - .04, h - .06, .006))
        K.bt("Rack", "E_Rack").box((x - w / 2 + .02, FY + h / 2, fz + f * .03), (.03, h - .02, .02))
        K.bt("Rack", "E_Rack").box((x + w / 2 - .02, FY + h / 2, fz + f * .03), (.03, h - .02, .02))
        K.bt("Alu", "E_Alu").box((x + w / 2 - .06, FY + 1.05, fz + f * .05), (.015, .22, .015))
        K.bt("Schirm" if kind == 'kuehl' else "Rack", "E_Schirm" if kind == 'kuehl' else "E_Rack").box((x, FY + h + .02, zc - f * .2), (.3, .04, .2))
        bz = zc - f * d / 2   # Rückseite: Lüftungstür, Kabel, ein paar blaue LEDs
        K.bt("Schwarz", "E_Schwarz").box((x, FY + h / 2, bz - f * .003), (w - .06, h - .1, .004))
        for k in range(9): K.bt("Server", "E_Server").box((x - .2 + k * .05, FY + h / 2, bz - f * .007), (.018, h - .3, .006))
        if kind != 'kuehl':
            for k in range(4): K.bt("LED_A_r", "E_LED_A").box((x + .18, FY + .4 + k * .4, bz - f * .011), (.014, .014, .004))
            K.bt("Kabel", "E_Schwarz").tube([(x - .1, FY + h, bz - f * .05), (x - .12, FY + h * .6, bz - f * .06), (x - .1, FY + .3, bz - f * .05)], .03, 8)
    for i in range(7):
        for z in (-.27, .0, .27):
            K.bt("Kaltluft", "E_Kaltluft").box((-1.2 + i * .4, FY + .003, z), (.34, .004, .24))
    xs = [-1.2, -.6, 0, .6, 1.2]
    for zc, f in ((-.95, 1), (.95, -1)):
        for i, x in enumerate(xs): rack(x, zc, f, 'kuehl' if i == 2 else 'server')
    # Kaltgang: Glasdach und Schiebetüren
    TY = FY + 2.0
    K.bt("Glas", "E_Glas").box((0, TY + .03, 0), (2.98, .01, 1.02))
    for x in (-1.49, -.75, 0, .75, 1.49): K.bt("Alu", "E_Alu").box((x, TY + .03, 0), (.025, .03, 1.08))
    for z in (-.53, .53): K.bt("Alu", "E_Alu").box((0, TY + .03, z), (3.0, .04, .025))
    for s in (-1, 1):
        x = s * 1.52
        for z in (-.54, .54): K.bt("Alu", "E_Alu").box((x, FY + 1.0, z), (.04, 2.0, .04))
        K.bt("Alu", "E_Alu").box((x, TY - .02, 0), (.04, .06, 1.12))
        for z in (-.27, .27):
            K.bt("Glas", "E_Glas").box((x, FY + .98, z), (.01, 1.9, .5))
            K.bt("Alu", "E_Alu").box((x + s * .012, FY + 1.0, z + (.2 if z < 0 else -.2)), (.012, .3, .02))
        K.bt("LED_A", "E_LED_A").box((x, TY + .1, 0), (.03, .05, .3))
    # Kabeltrassen oben
    for zc, m, cm in ((-.95, "E_Gelb", "E_LED_C"), (.95, "E_Stahl", "E_Schwarz")):
        tr = K.bt("Trasse" + m, m)
        y = TY + .3
        for z in (zc - .18, zc + .18): tr.box((0, y, z), (3.3, .07, .02))
        for i in range(16): tr.box((-1.6 + i * .213, y - .03, zc), (.02, .015, .36))
        for x in (-1.2, 0, 1.2): K.bt("Alu", "E_Alu").box((x, (TY + y) / 2, zc), (.02, y - TY, .02))
        for j in range(3):
            K.bt("Kabel" + cm, cm if cm != "E_LED_C" else "E_Gelb").tube([(-1.65, y - .005, zc - .1 + j * .1), (1.65, y - .005, zc - .1 + j * .1)], .028, 8)
        for x in (-.6, .6, 1.2):
            K.bt("Kabel" + cm, cm if cm != "E_LED_C" else "E_Gelb").tube([(x, y - .01, zc + .05), (x, y - .1, zc + .1), (x, TY + .04, zc + .16)], .022, 8)
    K.finish()
    qrs_box(K, -1.8, FY, -.95, ry=-math.pi / 2, w=.5, h=1.7, d=.55)
    U = sub(K, "RZ_USV", "RZ_U_", 1.8, FY, .95, ry=math.pi / 2)
    U.bt("Body", "E_Gehaeuse", .012).box((0, .85, 0), (.5, 1.7, .55))
    U.bt("Schwarz", "E_Schwarz").box((0, .85, .277), (.44, 1.6, .006))
    U.bt("Schirm", "E_LED_B").box((0, 1.35, .283), (.2, .1, .004))
    for k in range(5): U.bt("Server", "E_Server").box((0, .3 + k * .14, .283), (.38, .06, .004))
    U.finish()

# =====================================================================
# 4  Baustellen – Rohbau, Gerüst, Turmdrehkran, Container
# =====================================================================
def baustelle():
    K = Kit(coll, "Ort_Bau", "Bau_"); sockel(K, "E_Kies")
    be = K.bt("Beton", "E_Beton", .006)
    # Rohbau (drei Ebenen)
    x0, x1, z0, z1 = -1.65, -.15, -1.62, -.45
    be.box(((x0 + x1) / 2, GY + .04, (z0 + z1) / 2), (x1 - x0 + .1, .08, z1 - z0 + .1))
    cols = [(x, z) for x in (x0 + .06, (x0 + x1) / 2, x1 - .06) for z in (z0 + .06, z1 - .06)]
    for lv in range(2):
        yb = GY + .08 + lv * .95
        for x, z in cols: be.box((x, yb + .43, z), (.1, .86, .1))
        be.box(((x0 + x1) / 2, yb + .9, (z0 + z1) / 2), (x1 - x0 + .1, .08, z1 - z0 + .1))
    be.box(((x0 + x1) / 2, GY + .5, z0 + .02), (x1 - x0, .84, .06))
    yb = GY + .08 + 1.9
    for x, z in cols:
        be.box((x, yb + .2, z), (.1, .4, .1)) if z < -1 else None
        for dx in (-.03, .03):
            for dz in (-.03, .03): K.bt("Rost", "E_Rost").beam((x + dx, yb + (.4 if z < -1 else 0), z + dz), (x + dx, yb + (.4 if z < -1 else 0) + .25, z + dz), .01)
    # Schalung auf der obersten Ebene + Stützen
    K.bt("Gelb", "E_Gelb", .004).box(((x0 + x1) / 2, yb + .43, z0 + .3), (x1 - x0, .04, .55))
    for i in range(6):
        for zz in (z0 + .15, z0 + .45): K.bt("Alu", "E_Alu").beam((x0 + .12 + i * .25, yb, zz), (x0 + .12 + i * .25, yb + .41, zz), .015)
    for i in range(5): K.bt("Rost", "E_Rost").beam((x0 + .05, yb + .46 + 0, z0 + .1 + i * .1), (x1 - .05, yb + .46, z0 + .1 + i * .1), .008)
    # Gerüst vor der Fassade
    al = K.bt("Alu", "E_Alu"); ho = K.bt("Holz", "E_Holz")
    gz0, gz1 = z1 + .08, z1 + .36
    for x in (x0, x0 + .5, x0 + 1.0, x1):
        for z in (gz0, gz1): al.beam((x, GY, z), (x, GY + 2.2, z), .018)
    for y in (.6, 1.1, 1.6, 2.1):
        for z in (gz0, gz1): al.beam((x0, GY + y, z), (x1, GY + y, z), .014)
        ho.box(((x0 + x1) / 2, GY + y + .012, (gz0 + gz1) / 2), (x1 - x0, .02, gz1 - gz0 - .02))
        al.beam((x0, GY + y + .25, gz1), (x1, GY + y + .25, gz1), .01)
    al.beam((x0, GY, gz1), (x1, GY + 2.1, gz1), .012)
    # Turmdrehkran
    cx, cz, H = 1.15, -.85, 3.5
    be.box((cx, GY + .12, cz), (.7, .24, .7))
    for dx in (-.24, .24):
        for dz in (-.24, .24): K.bt("Beton", "E_Beton", .006).box((cx + dx, GY + .33, cz + dz), (.18, .18, .18))
    tower(K.bt("Kran", "E_Gelb"), (cx, GY + .24, cz), H - .24 - GY, .26, .26, 14, .026, .014)
    KR = sub(K, "Bau_Drehteil", "Bau_KR_", cx, H, cz)
    kr = KR.bt("Kran", "E_Gelb")
    KR.bt("Stahl", "E_Stahl").cyl((0, .04, 0), .2, .2, .08, 24, 'y')
    KR.bt("Kran", "E_Gelb", .006).box((0, .13, 0), (.36, .1, .36))
    KR.bt("Hell", "E_Hell", .01).box((.0, .14, .27), (.24, .26, .22))
    KR.bt("Glas", "E_Glas").box((0, .17, .385), (.2, .16, .006))
    for k in range(4):   # Turmspitze
        sx, sz = (-1, 1, 1, -1)[k] * .13, (-1, -1, 1, 1)[k] * .13
        kr.beam((sx, .18, sz), (0, 1.0, 0), .024)
    lattice(kr, (.1, .3, 0), (-2.75, .3, 0), .22, 14, .022, .012, tri=True)
    kr.beam((-2.75, .2, 0), (-2.75, .42, 0), .02)
    for s in (-1, 1): kr.beam((.05, .22, s * .12), (1.15, .22, s * .12), .03, .05)
    for i in range(6): KR.bt("Stahl", "E_Stahl").box((.2 + i * .17, .24, 0), (.1, .012, .26))
    for i in range(3): KR.bt("Beton", "E_Beton", .006).box((.9 + i * .1, .05, 0), (.09, .32, .3))
    for s in (-1, 1):
        KR.bt("Stahl", "E_Stahl").beam((0, 1.0, s * .01), (-1.6, .42, s * .06), .008)
        KR.bt("Stahl", "E_Stahl").beam((0, 1.0, s * .01), (1.1, .24, s * .1), .008)
    tx = -1.75
    KR.bt("Stahl", "E_Stahl", .006).box((tx, .15, 0), (.18, .06, .2))
    for s in (-1, 1): KR.bt("Stahl", "E_Stahl").beam((tx + s * .04, .12, 0), (tx + s * .04, -.52, 0), .006)
    KR.bt("Kran", "E_Gelb", .008).box((tx, -.56, 0), (.13, .1, .08))
    KR.bt("Stahl", "E_Stahl").torus((tx, -.66, 0), .035, .01, 'z', 16, 6, 0, 1.6 * math.pi)
    for s in (-1, 1): KR.bt("Stahl", "E_Stahl").beam((tx, -.69, 0), (tx + s * .42, -.92, 0), .006)
    o = KR.bt("Orange", "E_Orange", .004)   # Stahlträger an der Last
    o.box((tx, -.95, 0), (.95, .02, .1)); o.box((tx, -1.03, 0), (.95, .02, .1)); o.box((tx, -.99, 0), (.95, .07, .012))
    KR.bt("Rot", "E_Rot").cyl((0, 1.03, 0), .025, .025, .03, 10, 'y')
    KR.finish()
    marker(K, "Bau_KranLicht", cx, H + 1.06, cz)
    # Bürocontainer (zwei übereinander) mit Treppe
    ccx, ccz = -1.0, 1.13
    for lv in range(2):
        y = GY + .25 + lv * .5; xo = ccx + (.0 if lv == 0 else -.0)
        K.bt("Container", "E_Container", .006).box((xo, y, ccz), (1.3, .48, .48))
        for i in range(14):
            for zz in (ccz - .245, ccz + .245): K.bt("Rippe", "E_Container").box((xo - .62 + i * .095, y, zz), (.035, .42, .012))
        for dx in (-.64, .64):
            for dz in (-.23, .23): K.bt("Schwarz", "E_Schwarz").box((xo + dx, y, ccz + dz), (.04, .5, .04))
        for wx in (-.35, .15):
            K.bt("Fenster", "E_Fenster").box((xo + wx, y + .05, ccz + .252), (.3, .17, .006))
            K.bt("Hell", "E_Hell").box((xo + wx, y + .05, ccz + .256), (.32, .015, .008))
        K.bt("Schwarz", "E_Schwarz").box((xo + .45, y - .03, ccz + .252), (.16, .36, .006))
    for i in range(5):
        K.bt("Stahl", "E_Stahl").box((ccx + 1.1 - i * .08, GY + .06 + i * .1, ccz + .4), (.09, .02, .22))
    for s in (-.11, .11): K.bt("Stahl", "E_Stahl").beam((ccx + 1.16, GY, ccz + .4 + s), (ccx + .74, GY + .52, ccz + .4 + s), .02)
    K.bt("Stahl", "E_Stahl").box((ccx + .58, GY + .5, ccz + .4), (.32, .025, .26))
    K.bt("LED_C", "E_LED_C").cyl((ccx - .55, GY + 1.05, ccz), .035, .03, .07, 12, 'y')
    marker(K, "Bau_Blink", ccx - .55, GY + 1.1, ccz)
    # Bauzaun vorne rechts
    for i in range(3):
        xa = .3 + i * .5
        for x in (xa, xa + .48):
            K.bt("Alu", "E_Alu").beam((x, GY + .05, 1.55), (x, GY + .6, 1.55), .014)
            K.bt("Beton", "E_Beton").box((x, GY + .03, 1.55), (.06, .06, .16))
        for y in (.05, .6): K.bt("Alu", "E_Alu").beam((xa, GY + y, 1.55), (xa + .48, GY + y, 1.55), .012)
        for k in range(1, 10): K.bt("Alu", "E_Alu").beam((xa + k * .048, GY + .05, 1.55), (xa + k * .048, GY + .6, 1.55), .004)
        for k in range(1, 5): K.bt("Alu", "E_Alu").beam((xa, GY + .05 + k * .11, 1.55), (xa + .48, GY + .05 + k * .11, 1.55), .004)
    # Material: Ziegel-Paletten, Bewehrungsstahl, Pylonen
    for i, (px, pz) in enumerate(((.1, -.1), (.42, -.08), (.12, .25))):
        K.bt("Holz", "E_Holz").box((px, GY + .04, pz), (.28, .08, .28))
        K.bt("Ziegel", "E_Ziegel", .004).box((px, GY + .08 + .13, pz), (.26, .26, .26))
    for k in range(8): K.bt("Rost", "E_Rost").beam((-.1 + k * .02, GY + .02 + (k % 2) * .015, .75), (.95 + k * .02, GY + .02 + (k % 2) * .015, .78), .012)
    for px, pz in ((1.55, .95), (1.75, .55), (-.15, 1.45)):
        K.bt("Orange", "E_Orange").lathe((px, GY, pz), [(.07, 0), (.07, .01), (.012, .22), (.004, .22)], 14)
        K.bt("Hell", "E_Hell").lathe((px, GY + .1, pz), [(.044, 0), (.034, .05)], 14)
        K.bt("Schwarz", "E_Schwarz").box((px, GY + .006, pz), (.16, .012, .16))
    K.finish()
    qrs_box(K, .75, GY, .38, ry=.35, mat_body="E_Gelb")
    c = Kit(coll, None, "Bau_K_"); c.root = K.root
    cable(c.bt("Kabel", "E_Schwarz"), [(.75, GY + .03, .3), (.95, GY + .025, -.2), (1.12, GY + .03, -.47)])
    cable(c.bt("Kabel", "E_Schwarz"), [(.66, GY + .03, .46), (.1, GY + .025, .7), (-.3, GY + .025, .95), (-.33, GY + .1, 1.0)])
    c.finish()

# =====================================================================
# 5  Offshore – Bohrinsel
# =====================================================================
def offshore():
    K = Kit(coll, "Ort_Offshore", "Off_"); sockel(K, "E_Wasser")
    ge = K.bt("Gelb", "E_Gelb"); stl = K.bt("Stahl", "E_Stahl")
    D1, D2 = 1.45, 2.05
    L = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    def leg(sx, sz, y): f = (y - GY) / (D1 - GY); w = 1.05 - .2 * f; return (sx * w, y, sz * w)
    for sx, sz in L: ge.tube([leg(sx, sz, GY - .05), leg(sx, sz, D1)], .075, 14)
    for k in range(4):
        a, b2 = L[k], L[(k + 1) % 4]
        for y0, y1 in ((GY + .08, .82), (.82, D1 - .05)):
            stl.tube([leg(*a, y0), leg(*b2, y1)], .03, 8); stl.tube([leg(*b2, y0), leg(*a, y1)], .03, 8)
        stl.tube([leg(*a, .82), leg(*b2, .82)], .032, 8)
    for i in range(3): stl.tube([(1.0 + .02, GY - .02, -.55 + i * .14), (.86, D1, -.5 + i * .12)], .022, 8)
    stl.box((0, D1, 0), (2.2, .1, 2.2))
    K.bt("Deck", "E_Gehaeuse").box((0, D2, 0), (2.75, .12, 2.75))
    for sx, sz in L + [(0, -1), (0, 1), (-1, 0), (1, 0)]: stl.cyl((sx * .85, (D1 + D2) / 2, sz * .85), .045, .045, D2 - D1, 10, 'y')
    # Geländer
    def rail(y, half):
        n = int(2 * half / .3)
        for s in (-1, 1):
            for i in range(n + 1):
                t = -half + i * 2 * half / n
                ge.box((t, y + .13, s * half), (.012, .26, .012)); ge.box((s * half, y + .13, t), (.012, .26, .012))
            for hh in (.26, .14):
                ge.box((0, y + hh, s * half), (2 * half, .012, .012)); ge.box((s * half, y + hh, 0), (.012, .012, 2 * half))
    rail(D1 + .05, 1.08); rail(D2 + .06, 1.35)
    TOPY = D2 + .06
    # Wohnmodul mit Fenstern + Hubschrauberdeck
    lx, lz = -.72, .7
    K.bt("Hell", "E_Hell", .01).box((lx, TOPY + .5, lz), (1.1, 1.0, .95))
    for fl in range(3):
        y = TOPY + .2 + fl * .3
        for i in range(5): K.bt("Fenster", "E_Fenster").box((lx - .4 + i * .2, y, lz + .478), (.11, .08, .006))
        for i in range(4): K.bt("Fenster", "E_Fenster").box((lx - .553, y, lz - .3 + i * .2), (.006, .08, .11))
        for i in range(4): K.bt("Fenster", "E_Fenster").box((lx + .553, y, lz - .3 + i * .2), (.006, .08, .11))
    hx, hy, hz = -.95, TOPY + 1.1, .85
    for s in (-1, 1): stl.beam((lx + s * .4, TOPY + 1.0, lz), (hx + s * .4, hy - .02, hz + .1), .03)
    K.bt("Heli", "E_HeliDeck", .01).cyl((hx, hy, hz), .74, .74, .05, 8, 'y')
    K.bt("Gelb", "E_Gelb").torus((hx, hy + .028, hz), .42, .012, 'y', 40, 6)
    K.bt("Hell", "E_Hell").box((hx - .12, hy + .03, hz), (.04, .006, .3)); K.bt("Hell", "E_Hell").box((hx + .12, hy + .03, hz), (.04, .006, .3)); K.bt("Hell", "E_Hell").box((hx, hy + .03, hz), (.24, .006, .04))
    for k in range(16):
        a = k * math.pi / 8
        K.bt("LED_B", "E_LED_B").cyl((hx + .72 * math.cos(a), hy + .035, hz + .72 * math.sin(a)), .014, .014, .02, 6, 'y')
    marker(K, "Off_HeliMitte", hx, hy + .04, hz)
    # Bohrturm
    dx, dz = .55, -.45
    stl.box((dx, TOPY + .17, dz), (.72, .34, .72))
    K.bt("Hell", "E_Hell").box((dx, TOPY + .46, dz), (.6, .22, .6))
    tower(K.bt("Turm", "E_Hell"), (dx, TOPY + .34, dz), 1.85, .56, .2, 9, .026, .012)
    stl.box((dx, TOPY + 2.24, dz), (.28, .12, .28))
    K.bt("Rot", "E_Rot").cyl((dx, TOPY + 2.33, dz), .028, .028, .05, 10, 'y')
    marker(K, "Off_Blink", dx, TOPY + 2.36, dz)
    # Prozessmodul: Behälter und Rohre
    px, pz = .62, .72
    for k, zz in enumerate((pz - .2, pz + .22)):
        K.bt("Behaelter", "E_Hell", .0, True).cyl((px, TOPY + .25, zz), .15, .15, .75, 20, 'x')
        for xx in (px - .25, px + .25): stl.box((xx, TOPY + .06, zz), (.06, .12, .2))
    K.bt("Behaelter", "E_Hell", .0, True).cyl((px + .5, TOPY + .45, pz - .25), .11, .11, .9, 18, 'y')
    for j in range(3):
        stl.tube([(px - .35, TOPY + .5 + j * .07, pz - .45), (px + .1, TOPY + .5 + j * .07, pz - .45), (px + .38, TOPY + .5 + j * .07, pz - .3)], .022, 8)
    # Fackelausleger mit Flamme
    lattice(K.bt("Turm", "E_Hell"), (1.2, TOPY, 1.05), (2.05, TOPY + 1.15, 1.6), .16, 8, .02, .01, tri=True)
    stl.cyl((2.08, TOPY + 1.22, 1.62), .03, .03, .14, 10, 'y')
    marker(K, "Off_Flamme", 2.08, TOPY + 1.32, 1.62)
    # Plattformkran
    stl.cyl((-1.05, TOPY + .25, -1.0), .1, .12, .5, 16, 'y')
    K.bt("Gelb", "E_Gelb", .01).box((-1.05, TOPY + .6, -1.0), (.26, .2, .3))
    lattice(K.bt("Gelb", "E_Gelb"), (-1.05, TOPY + .62, -1.12), (-.95, TOPY + 1.45, -2.05), .1, 8, .016, .008, tri=True)
    stl.beam((-.95, TOPY + 1.45, -2.05), (-.95, TOPY + .3, -2.1), .006)
    K.bt("Gelb", "E_Gelb").box((-.95, TOPY + .28, -2.1), (.06, .06, .06))
    # Rettungsboote
    for zz in (-.35, .3):
        K.bt("Boot", "E_Orange", .05).box((-1.3, D1 + .22, zz), (.2, .22, .52))
        K.bt("Hell", "E_Hell").box((-1.3, D1 + .37, zz), (.12, .06, .3))
        for s in (-.22, .22): K.bt("Hell", "E_Hell").beam((-1.08, D1 + .05, zz + s), (-1.32, D1 + .5, zz + s), .02)
    # Antennenmast auf dem Wohnmodul
    stl.beam((lx + .4, TOPY + 1.0, lz - .35), (lx + .4, TOPY + 1.55, lz - .35), .02)
    K.bt("Hell", "E_Hell").cyl((lx + .4, TOPY + 1.4, lz - .28), .07, .02, .05, 14, 'z')
    K.finish()
    qrs_box(K, -.05, TOPY, -1.05, ry=0, w=.4, h=.55, d=.3)

# =====================================================================
# 6  Messen – Messestand
# =====================================================================
def messe():
    K = Kit(coll, "Ort_Messe", "Messe_"); sockel(K, "E_Hallenboden")
    FY = GY + .07
    K.bt("Teppich", "E_Teppich").box((0, GY + .035, -.15), (3.4, .07, 2.9))
    K.bt("LED_A", "E_LED_A").box((0, GY + .035, 1.302), (3.4, .02, .006))
    he = K.bt("Wand", "E_Messewand", .01)
    he.box((0, FY + 1.25, -1.54), (3.4, 2.5, .12)); he.box((-1.64, FY + 1.25, -.8), (.12, 2.5, 1.6))
    K.bt("Schwarz", "E_Schwarz").box((0, FY + 2.62, -1.54), (3.44, .28, .16))
    K.bt("LED_A", "E_LED_A").box((0, FY + 2.48, -1.455), (3.4, .015, .01))
    K.bt("Schwarz", "E_Schwarz").box((.35, FY + 1.48, -1.47), (2.3, 1.34, .03))
    marker(K, "Messe_Screen", .35, FY + 1.48, -1.452)
    K.bt("Schwarz", "E_Schwarz").box((0, FY + 1.35, -1.605), (2.6, 1.46, .012))
    marker(K, "Messe_Rueck", 0, FY + 1.35, -1.612, ry=math.pi)
    K.bt("Kante", "E_Kante").box((0, FY + .3, -1.603), (3.4, .03, .006))
    for k in range(3): K.bt("Kante", "E_Kante").box((-1.577, FY + 1.25, -1.3 + k * .14), (.006, 2.1, .03))
    for i, x in enumerate((-.8, .35, 1.4)):   # Strahler auf Auslegern
        K.bt("Schwarz", "E_Schwarz").beam((x, FY + 2.48, -1.46), (x, FY + 2.6, -1.0), .02)
        K.bt("Schwarz", "E_Schwarz").cyl((x, FY + 2.56, -.98), .05, .04, .12, 12, 'y', R=rot(.7, 0, 0))
    # Hängebanner (dreht die Webseite)
    BN = sub(K, "Messe_Banner", "Messe_B_", 0, FY + 3.05, -.1)
    BN.bt("Banner", "E_Banner").lathe((0, 0, 0), [(.98, 0), (1.0, 0), (1.0, .42), (.98, .42), (.98, 0)], 56)
    for y in (0, .42): BN.bt("Kante", "E_Kante").torus((0, y, 0), 1.0, .012, 'y', 56, 6)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        BN.bt("Stahl", "E_Stahl").beam((math.cos(a) * .99, .42, math.sin(a) * .99), (math.cos(a) * .4, 1.2, math.sin(a) * .4), .006)
    BN.finish()
    # Theke
    tx, tz = .95, .6
    sector(K.bt("Gehaeuse", "E_Gehaeuse", .006), tx, tz - .55, .52, .6, FY, FY + .95, math.radians(35), math.radians(145), 28)
    sector(K.bt("Hell", "E_Hell", .006), tx, tz - .55, .46, .66, FY + .95, FY + 1.0, math.radians(32), math.radians(148), 28)
    sector(K.bt("LED_A", "E_LED_A"), tx, tz - .55, .6, .606, FY + .08, FY + .1, math.radians(35), math.radians(145), 28)
    K.bt("Schwarz", "E_Schwarz").box((tx, FY + 1.1, tz - .02), (.26, .17, .02), rx=-.3)
    K.bt("Schirm", "E_Schirm").box((tx, FY + 1.1, tz - .008), (.23, .14, .004), rx=-.3)
    for s in (-1, 1):   # Barhocker
        bx_, bz_ = tx + s * .28, .98
        K.bt("Alu", "E_Alu").cyl((bx_, FY + .35, bz_), .015, .015, .68, 8, 'y'); K.bt("Alu", "E_Alu").cyl((bx_, FY + .01, bz_), .13, .13, .02, 16, 'y')
        K.bt("Polster", "E_Polster", .015).cyl((bx_, FY + .7, bz_), .14, .14, .05, 18, 'y')
    # Produkt-Vitrine: QRS-Gerät unter Glas
    vx, vz = -.55, .6
    K.bt("Hell", "E_Hell", .01).box((vx, FY + .38, vz), (.42, .76, .42))
    K.bt("Glas", "E_Glas").box((vx, FY + .96, vz), (.38, .38, .38))
    K.bt("Gehaeuse", "E_Gehaeuse", .008).box((vx, FY + .84, vz), (.2, .14, .09))
    K.bt("QRS", "E_QRS").box((vx, FY + .81, vz + .047), (.15, .014, .004))
    K.bt("QRS", "E_QRS").box((vx - .06, FY + .87, vz + .047), (.018, .018, .004))
    marker(K, "Messe_Vitrine", vx, FY + .9, vz)
    # Stele mit Bildschirm
    sx_, sz_ = -1.3, .75
    K.bt("Schwarz", "E_Schwarz", .008).box((sx_, FY + .85, sz_), (.4, 1.7, .08))
    K.bt("Schirm", "E_LED_A").box((sx_, FY + 1.05, sz_ + .042), (.34, .9, .004))
    # Lounge
    K.bt("Hell", "E_Hell", .006).cyl((-1.05, FY + .25, -.75), .2, .2, .5, 22, 'y')
    for dx, dz in ((-.38, -.1), (.1, -.42)):
        K.bt("Polster", "E_Polster", .03).box((-1.05 + dx, FY + .19, -.75 + dz), (.34, .38, .34))
    # Pflanze
    K.bt("Schwarz", "E_Schwarz").lathe((1.5, FY, -.55), [(.12, 0), (.15, .32), (.001, .32)], 18)
    for (ox, oy, oz, r) in ((0, .52, 0, .2), (.1, .7, .05, .16), (-.08, .66, -.06, .15), (.02, .86, -.02, .12)):
        sphere(K.bt("Blatt", "E_Blatt"), (1.5 + ox, FY + oy, -.55 + oz), r, 12, 7)
    K.finish()
    # Energiezähler des Standes
    Z = qrs_box(K, 1.55, FY, -1.3, ry=-.4, w=.3, h=.9, d=.22)

# =====================================================================
# 7  Industrieanlagen – Werkhalle mit Sheddach, Tanks, Schornstein, Rohrbrücke, Roboterzelle, Trafo
# =====================================================================
def industrie():
    K = Kit(coll, "Ort_Industrie", "Ind_"); sockel(K, "E_Hallenboden")
    st = K.bt("Stahl", "E_Stahl"); bk = K.bt("Schwarz", "E_Schwarz")
    # Werkhalle mit Sheddach (Fenster leuchten)
    x0, x1, z0, z1, H = -1.55, .35, -1.72, -.5, GY + .95
    K.bt("Halle", "E_Container", .006).box(((x0 + x1) / 2, (GY + H) / 2, (z0 + z1) / 2), (x1 - x0, H - GY, z1 - z0))
    n = 4; w = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * w
        K.bt("Dach", "E_Hell", .004).prism([(a, H), (a + .02, H + .34), (a + w, H)], z0 - .03, z1 + .03)
        K.bt("Fenster", "E_Fenster").box((a + .03, H + .17, (z0 + z1) / 2), (.012, .28, z1 - z0 - .06))
    for i in range(6): K.bt("Fenster", "E_Fenster").box((x0 + .2 + i * .29, GY + .72, z1 + .004), (.16, .07, .006))
    st.box((-.35, GY + .3, z1 + .006), (.6, .56, .01))
    for k in range(10): bk.box((-.35, GY + .05 + k * .056, z1 + .013), (.58, .006, .006))
    K.bt("Gelb", "E_Gelb").box((-.35, GY + .6, z1 + .012), (.66, .03, .012))
    # Schornstein mit Warnringen
    K.bt("Hell", "E_Hell", .004).cyl((.62, GY + 1.65, -1.62), .13, .1, 3.3, 20, 'y')
    for y in (2.6, 3.0): K.bt("Rot", "E_Rot").cyl((.62, GY + y, -1.62), .118, .11, .12, 20, 'y')
    marker(K, "Ind_Blink", .62, GY + 3.33, -1.62)
    # zwei Tanks mit Leiter und Laufsteg
    tanks = ((1.25, -1.15, .4, 1.7), (1.85, -.35, .34, 1.35))
    for cx, cz, r, h in tanks:
        K.bt("Tank", "E_Tank", 0, True).lathe((cx, GY, cz), [(r, 0), (r, h), (r * .8, h + .14), (r * .4, h + .22), (.001, h + .24)], 40)
        for y in (.3, h * .5, h - .1): st.torus((cx, GY + y, cz), r + .008, .012, 'y', 40, 6)
        lx, lz = cx - (r + .04) * .7, cz + (r + .04) * .7
        for s in (-1, 1): st.beam((lx + s * .06 * .7, GY, lz + s * .06 * .7), (lx + s * .06 * .7, GY + h + .1, lz + s * .06 * .7), .012)
        for k in range(int(h / .12)): st.beam((lx - .042, GY + .1 + k * .12, lz - .042), (lx + .042, GY + .1 + k * .12, lz + .042), .008)
    st.beam((1.25, GY + 1.95, -1.15), (1.85, GY + 1.6, -.35), .05, .015)
    # Rohrbrücke von der Halle zu den Tanks
    for x in (.45, .8): st.beam((x, GY, -.95), (x, GY + 1.05, -.95), .05)
    st.box((.62, GY + 1.05, -.95), (.5, .04, .3))
    for k, (m, dz) in enumerate((("E_Gelb", -.08), ("E_Alu", 0), ("E_Orange", .08))):
        K.bt("Rohr" + m, m).tube([(.32, GY + 1.1, -.95 + dz), (.95, GY + 1.1, -.95 + dz), (1.05, GY + 1.1, -1.05 + dz), (1.0, GY + .8, -1.0 + dz) if k == 0 else (1.85 - .34, GY + 1.1, -.42 + dz)], .03, 10)
    # Roboterzelle vorne: Förderband, Kisten, Schutzzaun
    bk.box((-.85, GY + .3, .55), (2.0, .06, .42))
    for i in range(14): K.bt("Alu", "E_Alu").cyl((-1.8 + i * .145, GY + .33, .55), .022, .022, .4, 10, 'z')
    for x in (-1.75, -.85, .05):
        for z in (.38, .72): st.beam((x, GY, z), (x, GY + .28, z), .03)
    for x in (-1.5, -.6, .2): K.bt("Holz", "E_Holz", .006).box((x, GY + .43, .55), (.24, .18, .24))
    K.bt("LED_B", "E_LED_B").box((-.85, GY + .275, .767), (1.96, .012, .006))
    Rb = sub(K, "Ind_Roboter", "Ind_R_", -.62, GY, 1.12)
    o = Rb.bt("Orange", "E_Orange", .01)
    Rb.bt("Schwarz", "E_Schwarz").cyl((0, .06, 0), .18, .2, .12, 20, 'y')
    o.cyl((0, .2, 0), .14, .16, .16, 20, 'y')
    o.box((0, .5, -.05), (.14, .52, .14), rx=-.35)
    Rb.bt("Schwarz", "E_Schwarz").cyl((0, .74, -.14), .09, .09, .2, 16, 'x')
    o.box((0, .8, -.36), (.1, .1, .5), rx=.25)
    Rb.bt("Schwarz", "E_Schwarz").cyl((0, .7, -.62), .05, .05, .1, 12, 'y')
    for s in (-1, 1): Rb.bt("Alu", "E_Alu").box((s * .03, .62, -.62), (.012, .07, .03))
    Rb.finish()
    ge = K.bt("Gelb", "E_Gelb")
    for i in range(6):
        x = -1.55 + i * .3
        ge.beam((x, GY, 1.62), (x, GY + .5, 1.62), .025)
        if i < 5:
            for y in (.08, .5): ge.beam((x, GY + y, 1.62), (x + .3, GY + y, 1.62), .015)
            for k in range(1, 6): K.bt("Gitter", "E_Schwarz").beam((x + k * .05, GY + .08, 1.62), (x + k * .05, GY + .5, 1.62), .005)
    # Trafostation vorne rechts
    T = sub(K, "Ind_Trafo", "Ind_T_", 1.42, GY, .85, ry=-.5)
    T.bt("Body", "E_Gehaeuse", .01).box((0, .32, 0), (.62, .52, .42))
    for k in range(9): T.bt("Rippen", "E_Stahl").box((-.26 + k * .065, .32, .23), (.02, .42, .06))
    for k in range(3): T.bt("Isolator", "E_Hell").cyl((-.18 + k * .18, .66, 0), .03, .03, .16, 10, 'y')
    T.bt("Gelb", "E_Gelb").box((0, .45, -.212), (.14, .12, .006))
    T.finish()
    K.finish()
    qrs_box(K, .75, GY, 1.05, ry=-.2)
    c = Kit(coll, None, "Ind_K_"); c.root = K.root
    cable(c.bt("Kabel", "E_Schwarz"), [(.88, GY + .03, 1.0), (1.1, GY + .025, .95), (1.2, GY + .03, .9)])
    cable(c.bt("Kabel", "E_Schwarz"), [(.66, GY + .03, .98), (.3, GY + .025, .8), (.12, GY + .03, .7)])
    cable(c.bt("Kabel", "E_Schwarz"), [(.7, GY + .03, .95), (.5, GY + .025, .1), (.2, GY + .025, -.4), (.0, GY + .03, -.48)])
    c.finish()

# =====================================================================
# 8  Militär – Feldlager: Zelthallen, Stromerzeuger, Funkmast, Radaranhänger, Satellitenschüssel, Lkw
# =====================================================================
def militaer():
    K = Kit(coll, "Ort_Mil", "Mil_"); sockel(K, "E_Sand")
    ol = K.bt("Oliv", "E_Oliv", .006); od = K.bt("OlivDunkel", "E_OlivDunkel")
    def halle(cx, za, zb, r, ribs):
        arch = [(cx + r * math.cos(math.pi * i / 20), GY + r * math.sin(math.pi * i / 20)) for i in range(21)]
        K.bt("Zelt", "E_Oliv", 0, True).prism(arch, za, zb)
        for k in range(ribs):
            z = za + (zb - za) * (k + .5) / ribs
            od.torus((cx, GY, z), r + .01, .014, 'z', 24, 6, 0, math.pi)
        od.prism([(cx + (r + .02) * math.cos(math.pi * i / 20), GY + (r + .02) * math.sin(math.pi * i / 20)) for i in range(21)], zb, zb + .02)
        bk = K.bt("Tor", "E_Schwarz"); bk.box((cx, GY + r * .38, zb + .025), (r * .9, r * .76, .01))
        K.bt("Licht", "E_Warmlicht").box((cx, GY + r * .82, zb + .03), (.12, .03, .01))
    halle(-1.0, -1.85, -.45, .72, 5)
    halle(.75, -1.65, -.85, .48, 3)
    # Stromerzeuger-Container mit Auspuff und Statusleuchten
    for i, (x, z) in enumerate(((-1.45, .45), (-1.45, 1.0))):
        ol.box((x, GY + .25, z), (.95, .46, .44))
        for k in range(12): od.box((x - .44 + k * .08, GY + .25, z + .224), (.03, .4, .012))
        K.bt("Stahl", "E_Stahl").cyl((x + .3, GY + .58, z - .08), .035, .035, .2, 10, 'y')
        K.bt("LED_B", "E_LED_B").box((x - .35, GY + .4, z + .232), (.05, .03, .006))
        K.bt("LED_C", "E_LED_C").box((x - .27, GY + .4, z + .232), (.05, .03, .006))
    # Tarnnetz über den Erzeugern
    for x, z in ((-1.95, .2), (-.95, .2), (-1.95, 1.25), (-.95, 1.25)): K.bt("Stahl", "E_Stahl").beam((x, GY, z), (x, GY + .75, z), .02)
    K.bt("Tarn", "E_Tarn").box((-1.45, GY + .78, .72), (1.1, .015, 1.15), rz=.06)
    # Funkmast mit Antennen und Warnlicht
    tower(K.bt("Mast", "E_OlivDunkel"), (1.75, GY, -.15), 2.7, .26, .1, 10, .022, .012)
    for k, a in enumerate((0, 2.1, 4.2)):
        K.bt("Alu", "E_Alu").beam((1.75 + .06 * math.cos(a), GY + 2.2, -.15 + .06 * math.sin(a)), (1.75 + .06 * math.cos(a), GY + 3.05, -.15 + .06 * math.sin(a)), .015)
    K.bt("Hell", "E_Hell").box((1.75, GY + 2.4, -.07), (.14, .3, .05))
    marker(K, "Mil_Licht", 1.75, GY + 3.08, -.15)
    for a in (.6, 2.7, 4.8): K.bt("Stahl", "E_Stahl").beam((1.75, GY + 1.8, -.15), (1.75 + 1.0 * math.cos(a), GY, -.15 + 1.0 * math.sin(a)), .006)
    # Radaranhänger (Antenne dreht die Webseite)
    A = sub(K, "Mil_Anh", "Mil_A_", .85, GY, .65, ry=.4)
    A.bt("Oliv", "E_Oliv", .006).box((0, .28, 0), (.7, .2, .48))
    for s in (-1, 1): A.bt("Reifen", "E_Reifen").cyl((s * .16, .12, .27), .11, .11, .08, 16, 'z'); A.bt("Reifen", "E_Reifen").cyl((s * .16, .12, -.27), .11, .11, .08, 16, 'z')
    A.bt("Stahl", "E_Stahl").beam((.35, .22, 0), (.62, .12, 0), .03)
    A.bt("Stahl", "E_Stahl").cyl((0, .55, 0), .05, .05, .4, 12, 'y')
    A.finish()
    Rd = sub(K, "Mil_Radar", "Mil_R_", .85, GY + .78, .65)
    Rd.bt("Antenne", "E_OlivDunkel", .006).box((0, .18, 0), (.78, .36, .05), rx=-.3)
    for k in range(6): Rd.bt("Gitter", "E_Alu").box((-.3 + k * .12, .18, .03), (.012, .32, .012), rx=-.3)
    Rd.bt("Stahl", "E_Stahl").cyl((0, .0, 0), .07, .07, .08, 12, 'y')
    Rd.finish()
    # Satellitenschüssel
    Sd = sub(K, "Mil_Sat", "Mil_SD_", .05, GY + .35, .25, ry=-.6, rx=-.7)
    Sd.bt("Schale", "E_Hell", 0, True).lathe((0, 0, 0), [(.001, 0), (.15, .02), (.28, .07), (.36, .12), (.35, .13), (.27, .085), (.14, .035), (.001, .015)], 32)
    Sd.bt("Stahl", "E_Stahl").beam((0, .02, 0), (0, .36, 0), .015)
    Sd.bt("Stahl", "E_Stahl").box((0, .38, 0), (.05, .06, .05))
    Sd.finish()
    K.bt("Stahl", "E_Stahl").beam((.05, GY, .25), (.05, GY + .35, .25), .04)
    # Lkw mit Plane
    L = sub(K, "Mil_Lkw", "Mil_L_", .1, GY, 1.45, ry=-1.35)
    for zz in (-.38, .02, .3):
        for s in (-1, 1): L.bt("Reifen", "E_Reifen").cyl((s * .22, .11, zz), .11, .11, .09, 16, 'x')
    L.bt("Oliv", "E_Oliv", .01).box((0, .22, -.05), (.4, .08, 1.1))
    L.bt("Oliv", "E_Oliv", .012).box((0, .4, .38), (.42, .34, .26))
    L.bt("Glas", "E_Fenster").box((0, .48, .513), (.36, .12, .006))
    L.bt("Plane", "E_Tarn", 0, True).prism([(.21 * math.cos(math.pi * i / 12), .27 + .2 + .2 * math.sin(math.pi * i / 12)) for i in range(13)] + [(-.21, .27), (.21, .27)], -.6, .22)
    L.finish()
    # Schutzwall (Gabionen) vorne
    for i in range(7):
        x = -1.05 + i * .35
        K.bt("Sand", "E_Sand", .006).box((x, GY + .2, 1.98), (.33, .4, .3))
        for y in (.0, .4): K.bt("Gitter", "E_OlivDunkel").box((x, GY + y + .005, 1.98), (.335, .012, .305))
    # Flutlichtmast
    K.bt("Stahl", "E_Stahl").beam((-2.15, GY, -.2), (-2.15, GY + 1.9, -.2), .04)
    K.bt("Schwarz", "E_Schwarz").box((-2.15, GY + 1.95, -.2), (.32, .14, .08), rx=.3)
    K.bt("Weiss", "E_Weisslicht").box((-2.15, GY + 1.93, -.155), (.28, .1, .006), rx=.3)
    marker(K, "Mil_Flutlicht", -2.15, GY + 1.9, -.14, rx=.9)
    K.finish()
    qrs_box(K, -.55, GY, .62, ry=.3, mat_body="E_Oliv")
    c = Kit(coll, None, "Mil_K_"); c.root = K.root
    cable(c.bt("Kabel", "E_Schwarz"), [(-.65, GY + .03, .6), (-.85, GY + .025, .5), (-.97, GY + .03, .45)])
    cable(c.bt("Kabel", "E_Schwarz"), [(-.6, GY + .03, .7), (-.8, GY + .025, 1.0), (-.97, GY + .03, 1.0)])
    cable(c.bt("Kabel", "E_Schwarz"), [(-.48, GY + .03, .55), (-.6, GY + .025, -.1), (-.8, GY + .03, -.4)])
    cable(c.bt("Kabel", "E_Schwarz"), [(-.42, GY + .03, .62), (.4, GY + .025, .55), (.7, GY + .03, .6)])
    cable(c.bt("Kabel", "E_Schwarz"), [(-.45, GY + .03, .66), (.6, GY + .025, .2), (1.6, GY + .025, -.05), (1.7, GY + .03, -.1)])
    c.finish()

# =====================================================================
# 9  Maritime Systeme – drei Schiffe: Kreuzfahrtschiff (hinten), Containerschiff (Mitte), Flugzeugträger (vorne),
#    dazu ein kleiner Anleger mit QRS-Verteiler und Landstrom
# =====================================================================
def hull(b, x0, x1, zc, ya, yb, wf, n=28, taper=1.0):
    """Schiffsrumpf entlang X: Querschnitte mit halber Breite wf(u); unten etwas schmaler (taper)."""
    rows = []
    for i in range(n + 1):
        u = i / n; x = x0 + (x1 - x0) * u; w = max(.004, wf(u))
        rows.append([b.bm.verts.new(B(x, y, zc + s * w * (taper if y == ya else 1))) for y, s in ((ya, -1), (ya, 1), (yb, 1), (yb, -1))])
    for i in range(n):
        A_, Bn = rows[i], rows[i + 1]
        for j in range(4): b.bm.faces.new([A_[j], Bn[j], Bn[(j + 1) % 4], A_[(j + 1) % 4]])
    b.bm.faces.new(rows[0]); b.bm.faces.new(list(reversed(rows[-1])))

def bow(HW, k=.7):
    """Halbe Rumpfbreite: hinten gerade, vorne spitz zulaufend (ab Anteil k)."""
    return lambda u: HW if u < k else HW * math.sqrt(max(0, 1 - ((u - k) / (1 - k)) ** 2))

def kreuzfahrt(K, ZC):
    """Kreuzfahrtschiff: weiße Decks mit Balkonen, Pool, Rutsche, Schornstein, Rettungsboote."""
    X0, X1, HW = -1.6, 1.65, .34; wf = bow(HW, .66)
    D = GY + .38
    K.single("KF_Rumpf", "E_Rumpf", lambda b: hull(b, X0, X1, ZC, GY - .02, GY + .2, wf, 36, .82))
    K.single("KF_RumpfOben", "E_Weiss", lambda b: hull(b, X0, X1, ZC, GY + .2, D, wf, 36, 1.0))
    for s in (-1, 1):
        K.bt("LED_A", "E_LED_A").box(((X0 + X1) / 2 - .15, GY + .205, ZC + s * (HW + .004)), (2.8, .01, .006))
        for i in range(18): K.bt("Fenster", "E_Fenster").box((X0 + .16 + i * .13, GY + .3, ZC + s * (HW + .003)), (.045, .035, .006))
    K.bt("Deck", "E_Deck").box(((X0 + X1) / 2 + .05, D + .005, ZC), (X1 - X0 - .7, .01, HW * 1.9))
    h = .15
    for k in range(5):   # Decks mit Fensterbändern und Balkonreihen
        a, e = X0 + .12 + .08 * k, 1.1 - .2 * k
        y = D + .01 + k * h; wz = HW - .025 - .012 * k
        K.bt("Aufbau", "E_Weiss", .003).box(((a + e) / 2, y + h / 2, ZC), (e - a, h, wz * 2))
        for s in (-1, 1):
            K.bt("Fenster", "E_Fenster").box(((a + e) / 2, y + h * .58, ZC + s * (wz + .003)), (e - a - .08, h * .2, .006))
            K.bt("Balkon", "E_Schwarz").box(((a + e) / 2, y + h * .22, ZC + s * (wz + .008)), (e - a - .05, .014, .016))
        K.bt("Fenster", "E_Fenster").box((e + .002, y + h * .58, ZC), (.006, h * .2, wz * 1.7))
    TOP = D + .01 + 5 * h
    K.bt("Aufbau", "E_Weiss", .003).box((.42, TOP - .07, ZC), (.26, .15, HW * 2 + .12))   # Brücke mit Nocken
    K.bt("Bruecke", "E_Schwarz").box((.555, TOP - .06, ZC), (.006, .06, HW * 2 + .1))
    K.bt("Deck", "E_Deck").box((-.55, TOP + .005, ZC), (1.5, .01, HW * 1.7))
    K.bt("Pool", "E_Pool").box((-.18, TOP + .018, ZC), (.38, .016, .24))
    K.bt("Gelb", "E_Gelb", 0, True).tube([(-.85, TOP + .34, ZC - .16), (-.72, TOP + .3, ZC + .18), (-.52, TOP + .22, ZC - .15), (-.36, TOP + .12, ZC + .14), (-.28, TOP + .04, ZC + .04)], .024, 10)
    K.bt("Stahl", "E_Stahl").beam((-.85, TOP, ZC - .16), (-.85, TOP + .34, ZC - .16), .016)
    for i in range(5): K.bt("Hell", "E_Hell").box((-1.25 + i * .13, TOP + .025, ZC + .2), (.055, .016, .13))
    K.bt("Aufbau", "E_Weiss", .015).box((-1.05, TOP + .25, ZC), (.38, .46, .26), rz=.12)   # Schornstein
    K.bt("Ziegel", "E_Ziegel").box((-1.08, TOP + .39, ZC), (.38, .08, .265), rz=.12)
    K.bt("Schwarz", "E_Schwarz").box((-1.11, TOP + .5, ZC), (.35, .03, .23), rz=.12)
    K.bt("Stahl", "E_Stahl").beam((.3, TOP, ZC), (.3, TOP + .42, ZC), .02)               # Mast mit Radar
    K.bt("Stahl", "E_Stahl").box((.3, TOP + .3, ZC), (.035, .016, .24))
    marker(K, "Ship_Blink", .3, TOP + .44, ZC)
    for s in (-1, 1):   # Rettungsboote
        for i in range(5):
            x = -1.35 + i * .38
            K.bt("Boot", "E_Orange", .008, True).cyl((x, D + .12, ZC + s * (HW + .055)), .042, .042, .24, 12, 'x')
            K.bt("Hell", "E_Hell").box((x, D + .155, ZC + s * (HW + .055)), (.2, .016, .08))

def containerschiff(K, ZC):
    """Containerschiff: dunkler Rumpf mit rotem Unterwasserschiff, Brückenhaus achtern, bunte Containerstapel."""
    X0, X1, HW = -2.05, 2.15, .36; wf = bow(HW, .74)
    K.single("CS_Unterwasser", "E_Ziegel", lambda b: hull(b, X0 + .02, X1 - .02, ZC, GY - .02, GY + .06, wf, 36, .8))
    K.single("CS_Rumpf", "E_Rumpf", lambda b: hull(b, X0, X1, ZC, GY + .06, GY + .3, wf, 36, 1.0))
    D = GY + .3
    K.bt("Hell", "E_Hell").box(((X0 + X1) / 2, D - .025, ZC + HW + .004), (3.9, .012, .006))   # Wasserpass-Streifen
    # Brückenhaus achtern (weiß, mit Fensterband) und Schornstein
    BX = X0 + .38
    K.bt("Aufbau", "E_Weiss", .003).box((BX, D + .28, ZC), (.32, .56, HW * 1.7))
    K.bt("Aufbau", "E_Weiss", .003).box((BX + .02, D + .6, ZC), (.26, .08, HW * 2 + .1))
    K.bt("Bruecke", "E_Schwarz").box((BX + .152, D + .6, ZC), (.006, .045, HW * 2 + .08))
    for k in range(4):
        for s in (-1, 1): K.bt("Fenster", "E_Fenster").box((BX, D + .1 + k * .12, ZC + s * (HW * .85 + .003)), (.24, .025, .006))
    K.bt("Schwarz", "E_Schwarz", .01).box((BX - .22, D + .38, ZC), (.12, .3, .16))
    K.bt("Ziegel", "E_Ziegel").box((BX - .22, D + .49, ZC), (.125, .05, .165))
    K.bt("Stahl", "E_Stahl").beam((BX + .02, D + .64, ZC), (BX + .02, D + .82, ZC), .016)
    # Containerstapel: Buchten entlang des Decks, je 3 Reihen quer, 2–3 Lagen hoch
    cols = ["E_Container", "E_Orange", "E_Ziegel", "E_Gruen", "E_Hell", "E_Gelb", "E_Container", "E_Weiss"]
    cw, ch, cl = .2, .1, .3
    x = BX + .3; bay = 0
    while x + cl < X1 - .42:
        tiers = 2 if bay % 4 != 3 else 1
        for r in range(3):
            for t in range(tiers):
                m = cols[(bay * 5 + r * 3 + t * 7) % len(cols)]
                K.bt("C" + m, m, .003).box((x + cl / 2, D + ch / 2 + t * ch + .004, ZC + (r - 1) * cw), (cl - .015, ch - .008, cw - .012))
        x += cl + .03; bay += 1
    # Back mit Bugspriet-Mast
    K.bt("Stahl", "E_Stahl").beam((X1 - .3, D, ZC), (X1 - .3, D + .3, ZC), .018)

def traeger(K, ZC):
    """Flugzeugträger: graues Flugdeck mit Winkeldeck und Markierungen, Insel an Steuerbord, Jets."""
    X0, X1, HW = -1.85, 1.95, .3; wf = bow(HW, .7)
    K.single("FT_Rumpf", "E_Grau", lambda b: hull(b, X0, X1, ZC, GY - .02, GY + .22, wf, 36, .78))
    D = GY + .22
    # Flugdeck: breiter als der Rumpf, vorne spitz; Winkeldeck ragt nach Backbord (-Z) über
    def deck_w(u): return .38 if u < .78 else .38 * math.sqrt(max(0, 1 - ((u - .78) / .22) ** 2)) + .02
    K.single("FT_Flugdeck", "E_DeckGrau", lambda b: hull(b, X0 - .05, X1 + .05, ZC, D, D + .035, deck_w, 36, 1.0))
    K.bt("DeckGrau", "E_DeckGrau").box((-.55, D + .0175, ZC - .38), (1.4, .035, .14), ry=.16)   # Winkeldeck-Ausleger
    y = D + .037
    # Markierungen: Mittellinie Winkeldeck, Katapultbahnen, Randlinien
    K.bt("Markierung", "E_Hell").box((-.4, y, ZC - .14), (2.1, .003, .016), ry=.16)
    for dz in (-.1, .06): K.bt("Markierung", "E_Hell").box((1.25, y, ZC + dz), (1.1, .003, .01))
    for s in (-1, 1): K.bt("Markierung", "E_Gelb").box((.0, y, ZC + s * .33), (3.2, .003, .008))
    for i in range(6): K.bt("Markierung", "E_Hell").box((-1.6 + i * .09, y, ZC - .26), (.05, .003, .012), ry=.16)
    # Insel (Steuerbord = +Z, zur Mitte des Rings)
    IX = .45
    K.bt("Grau", "E_Grau", .004).box((IX, D + .2, ZC + .27), (.42, .34, .13))
    K.bt("Grau", "E_Grau", .004).box((IX + .04, D + .44, ZC + .27), (.3, .14, .12))
    K.bt("Bruecke", "E_Schwarz").box((IX + .04, D + .46, ZC + .332), (.28, .035, .006))
    for k in range(2): K.bt("Fenster", "E_Fenster").box((IX - .02, D + .14 + k * .12, ZC + .337), (.34, .02, .006))
    K.bt("Stahl", "E_Stahl").beam((IX + .07, D + .51, ZC + .27), (IX + .07, D + .8, ZC + .27), .02)
    K.bt("Stahl", "E_Stahl").box((IX + .07, D + .66, ZC + .27), (.03, .016, .2))
    K.bt("Schirm", "E_Schirm").box((IX - .12, D + .56, ZC + .27), (.014, .12, .12))
    # Jets: Rumpf, Flügel, Leitwerk
    for i, (jx, jz, a) in enumerate(((-1.2, .14, 0), (-.9, .16, 0), (-.6, .15, 0), (1.05, -.05, 0), (.8, .2, .4), (-1.45, -.22, .16))):
        J = K.bt("Jet", "E_Jet", .002)
        ca, sa = math.cos(a), math.sin(a)
        def P(dx, dz): return (jx + dx * ca + dz * sa, jz - dx * sa + dz * ca)
        px, pz = P(0, 0); J.box((px, y + .02, ZC + pz), (.2, .028, .034), ry=a)
        px, pz = P(-.015, 0); J.box((px, y + .02, ZC + pz), (.07, .008, .17), ry=a)
        px, pz = P(-.085, 0); J.box((px, y + .02, ZC + pz), (.035, .006, .08), ry=a)
        px, pz = P(-.09, 0); J.box((px, y + .05, ZC + pz), (.03, .04, .006), ry=a)

def schiff():
    K = Kit(coll, "Ort_Schiff", "Ship_"); sockel(K, "E_Wasser")
    kreuzfahrt(K, -1.5)
    containerschiff(K, -.18)
    traeger(K, 1.1)
    # Anleger vorne links mit QRS-Verteiler und Landstromkabel zum Träger
    K.bt("Beton", "E_Beton", .006).box((-.75, GY + .06, 1.95), (1.3, .12, .3))
    K.bt("Gelb", "E_Gelb").box((-.75, GY + .122, 1.81), (1.3, .004, .02))
    for x in (-1.25, -.3): K.bt("Schwarz", "E_Schwarz").cyl((x, GY + .16, 1.84), .028, .034, .07, 10, 'y')
    K.bt("Gelb", "E_Gelb", .004).cyl((-1.0, GY + .22, 1.98), .09, .09, .08, 18, 'z')
    K.bt("Kabel", "E_Schwarz").tube([(-1.0, GY + .29, 1.96), (-.95, GY + .32, 1.75), (-.9, GY + .28, 1.55), (-.86, GY + .2, 1.38)], .016, 8)
    K.finish()
    qrs_box(K, -.6, GY + .12, 1.97, ry=0, w=.28, h=.44, d=.2, mat_body="E_Gehaeuse")
    c = Kit(coll, None, "Ship_K_"); c.root = K.root
    cable(c.bt("Kabel", "E_Schwarz"), [(-.74, GY + .17, 2.0), (-.87, GY + .15, 2.03), (-.98, GY + .19, 2.0)], .014)
    c.finish()

# =====================================================================
# Zentrale in der Mitte
# =====================================================================
def zentrale():
    K = Kit(coll, "Zentrale", "Zen_")
    hexslab(K.bt("Sockel", "E_Sockel", .02), .95, 0, .3, math.pi / 6)
    hexslab(K.bt("Deck", "E_Gehaeuse"), .82, .3, .33, math.pi / 6)
    q = K.bt("QRS", "E_QRS")
    for r in (.88, .55):
        P = [(r * math.cos(math.pi / 6 + k * math.pi / 3), r * math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
        for k in range(6): q.beam((P[k][0], .335, P[k][1]), (P[(k + 1) % 6][0], .335, P[(k + 1) % 6][1]), .03)
    K.finish()

festival(); tvstudio(); rechenzentrum(); baustelle(); offshore(); messe(); industrie(); militaer(); schiff(); zentrale()
