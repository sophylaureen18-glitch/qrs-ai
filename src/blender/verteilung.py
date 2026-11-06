# QRS.AI – Station 03 „Das Nervensystem“: die echte Anlage unter dem Nervennetz (Blender-Modell).
# Mitte: Hauptverteilung (sechs Schaltschränke im Ring um den Knoten, in den das Axon führt),
# vier Unterverteilungen unter den vier mittleren Nervenzellen (Radius 5,4), zwölf Stromkreise mit Geräten
# unter den kleinen Zellen (Radius 9,3). Kabelkanäle im Boden verbinden alles wie Nervenbahnen.
# Winkel wie im Nervennetz der Webseite: Unterverteilung k bei az = k·90° + 0,4 rad, Geräte bei az + (j−1)·0,45.
# Eigene Knoten: Geräte-Wurzeln „Geraet_<k>_<j>“, Status-Ringe „Status_<k>_<j>“, QRS-Module „QRS_*“, Bildschirme „Schirm_*“,
# Lüfterräder „Rad_*“ (drehen sich auf der Webseite).
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Verteilung")
R_UV, R_DEV, R_PLAT = 5.4, 9.3, 12.6
AZ = [k * math.pi / 2 + .4 for k in range(4)]
DEV_A = lambda k, j: AZ[k] + (j - 1) * .45
P = lambda r, a, y=0.0: (r * math.cos(a), y, r * math.sin(a))
RY = lambda a: math.pi / 2 - a          # Vorderseite (+Z) zeigt nach außen

# ---------- Materialien ----------
mat("V_Platte", 0x0b1222, .55, .3, coat=.3)
mat("V_Rand", 0x0b2030, .3, .1, 0x3ee0d2, 1.2)
mat("V_Ring", 0x101a2e, .3, .1, 0x7f8cff, .55)
mat("V_Kanal", 0x05080f, .8, .1)
mat("V_Ader", 0x0b2a30, .3, .1, 0x5fe8ff, 1.0)
mat("V_Schrank", 0x6f7d94, .45, .25, coat=.25)
mat("V_SchrankDunkel", 0x232c3e, .5, .4)
mat("V_Sockel", 0x10151f, .7, .2)
mat("V_Metall", 0x3b4e70, .4, .6, coat=.2)
mat("V_Hell", 0x9aa8bd, .35, .7)
mat("V_Dunkel", 0x141a26, .6, .3)
mat("V_Blau", 0x2c5596, .42, .45, coat=.3)
mat("V_Gelb", 0xc79424, .5, .25)
mat("V_Orange", 0xd0682a, .45, .3, coat=.3)
mat("V_Gruen", 0x2f7d58, .45, .3, coat=.3)
mat("V_Holz", 0x6b4f35, .7, .05)
mat("V_Karton", 0x8a6b46, .85, 0)
mat("V_Gummi", 0x0c0e12, .85, 0)
mat("V_Glas", 0x0b1626, .08, .3, 0x2a5a9a, .12)
mat("V_QRS", 0x0b3b38, .3, .1, 0x3ee0d2, 2.6)
mat("V_LED_G", 0x0b3a1e, .3, .1, 0x34e07a, 2.4)
mat("V_LED_B", 0x0b2a3a, .3, .1, 0x5fe8ff, 2.2)
mat("V_Schirm", 0x081422, .3, .2, 0x3a7ab8, 1.4)
mat("V_Lampe", 0x404a58, .3, .1, 0xfff1d6, 3.0)
mat("V_Status", 0x0b3a1e, .3, .1, 0x34e07a, 1.6)

def place_root(o, x=0.0, y=0.0, z=0.0, ry=0.0):
    o.matrix_basis = Matrix.Translation(B(x, y, z)) @ rot(0, ry, 0)

# ---------- Bodenplatte mit Leuchtrand und Ebenen-Ringen ----------
F = Kit(coll, "Anlage", "Anl_")
F.bt("Platte", "V_Platte", smooth=True).cyl((0, -.05, 0), R_PLAT, R_PLAT, .14, 96, 'y')
F.bt("Rand", "V_Rand", smooth=True).torus((0, .02, 0), R_PLAT, .05, 'y', 128, 8)
for r in (3.05, 7.2, 11.2): F.bt("Ring", "V_Ring", smooth=True).torus((0, .025, 0), r, .022, 'y', 112, 6)
# feine Messraster-Striche am Rand (wie eine Skala)
sk = F.bt("Skala", "V_Ring")
for i in range(120):
    a = i / 120 * 2 * math.pi; L = .5 if i % 10 == 0 else .22
    sk.box(P(R_PLAT - .35 - L / 2, a, .026), (.03, .006, L), ry=RY(a))

# ---------- Kabelkanäle (Nervenbahnen am Boden) ----------
kn, ad = F.bt("Kanal", "V_Kanal"), F.bt("Ader", "V_Ader")
def kanal(p0, p1, w=.34):
    x0, _, z0 = p0; x1, _, z1 = p1; dx, dz = x1 - x0, z1 - z0; L = math.hypot(dx, dz); a = math.atan2(dz, dx)
    c = ((x0 + x1) / 2, .028, (z0 + z1) / 2)
    kn.box(c, (L, .012, w), ry=-a); ad.box((c[0], .036, c[2]), (L, .008, .05), ry=-a)
for k in range(4):
    kanal(P(2.95, AZ[k]), P(4.75, AZ[k]), .42)
    for j in range(3): kanal(P(5.95, AZ[k]), P(8.35, DEV_A(k, j)))

# ---------- Hauptverteilung: sechs Schränke im Ring ----------
H = Kit(coll, "Hauptverteilung", "HV_")
for i in range(6):
    a = i * math.pi / 3 + math.pi / 6
    S = Kit(coll, f"HV_Feld_{i}", f"HV{i}_"); S.root.parent = H.root; place_root(S.root, *P(2.25, a), ry=RY(a))
    S.bt("Sockel", "V_Sockel").box((0, .06, 0), (1.12, .12, .62))
    S.bt("Schrank", "V_Schrank", bevel=.012).box((0, 1.15, 0), (1.1, 2.06, .6))
    sd = S.bt("Fugen", "V_SchrankDunkel")
    sd.box((0, 1.15, .305), (.02, 2.0, .02)); sd.box((.38, 1.15, .31), (.04, .24, .03)); sd.box((-.38, 1.15, .31), (.04, .24, .03))
    for kk in range(4): sd.box((0, .35 + kk * .07, .304), (.9, .03, .02))
    S.bt("Schirm", "V_Schirm").box((-.27, 1.6, .31), (.34, .22, .02))
    S.single("LED", "V_LED_G", lambda b: [b.box((.18 + q * .1, 1.72, .315), (.05, .05, .03)) for q in range(3)])
    S.single("QRS", "V_QRS", lambda b: b.box((0, 2.08, .31), (.7, .1, .05)))
    S.finish()
# Sammelschienen-Haube über dem Ring, Kabelabgänge in die Kanäle
H.bt("Haube", "V_Metall", smooth=True).torus((0, 2.32, 0), 2.1, .09, 'y', 72, 10)
H.finish()

# ---------- Unterverteilungen ----------
for k in range(4):
    a = AZ[k]
    U = Kit(coll, f"UV_{k}", f"UV{k}_"); place_root(U.root, *P(R_UV, a), ry=RY(a))
    U.bt("Sockel", "V_Sockel").box((0, .05, 0), (1.5, .1, .7))
    for dx in (-.37, .37):
        U.bt("Schrank", "V_Schrank", bevel=.012).box((dx, .95, 0), (.72, 1.7, .55))
        U.bt("Fugen", "V_SchrankDunkel").box((dx + .2, .95, .28), (.04, .2, .03))
        U.single(f"LED_{'L' if dx < 0 else 'R'}", "V_LED_G", lambda b, dx=dx: [b.box((dx - .2 + q * .1, 1.5, .285), (.05, .05, .03)) for q in range(3)])
    U.bt("Fugen", "V_SchrankDunkel").box((0, .95, .28), (.02, 1.66, .02))
    U.single("QRS", "V_QRS", lambda b: b.box((0, 1.83, .28), (1.1, .09, .05)))
    U.bt("Schirm", "V_Schirm").box((-.37, 1.2, .285), (.3, .2, .02))
    U.finish()

# ---------- Geräte am Ende der Stromkreise ----------
def pad(K):
    K.bt("Pad", "V_Platte", smooth=True).cyl((0, .03, 0), .98, .98, .05, 40, 'y')
def status(K, name):
    K.single(name, "V_Status", lambda b: b.torus((0, .06, 0), .98, .03, 'y', 56, 6))

def d_pumpe(K):
    K.bt("Grund", "V_Dunkel").box((0, .1, 0), (1.5, .14, .6))
    m = K.bt("Motor", "V_Blau", smooth=True); m.cyl((-.3, .45, 0), .26, .26, .7, 24, 'x')
    for i in range(10): K.bt("Rippen", "V_Metall").box((-.3, .45, 0), (.62, .56, .03), rx=i * math.pi / 10)
    K.bt("Gehaeuse", "V_Blau", smooth=True).torus((.38, .45, 0), .2, .13, 'x', 24, 10)
    K.bt("Rohr", "V_Metall", smooth=True).tube([(.38, .7, 0), (.38, 1.0, 0), (.38, 1.15, -.25), (.38, 1.15, -.6)], .08, 12)
    K.bt("Rohr", "V_Metall", smooth=True).cyl((.75, .45, 0), .08, .08, .5, 12, 'x')
def d_lueftung(K):
    K.bt("Kasten", "V_Hell", bevel=.02).box((0, .62, 0), (1.5, 1.05, .9))
    K.bt("Gitter", "V_Dunkel", smooth=True).cyl((-.3, .65, .45), .34, .34, .04, 32, 'z')
    R = Kit(coll, K.root.name + "_Rad", K.prefix + "Rad_"); R.root.parent = K.root; place_root(R.root, -.3, .65, .48)
    rb = R.bt("Fluegel", "V_Metall", smooth=True)
    for i in range(5): rb.box((.15 * math.cos(i * 1.2566), .15 * math.sin(i * 1.2566), 0), (.26, .08, .01), rz=i * 1.2566, rx=.35)
    R.finish()
    K.bt("Schirm", "V_Schirm").box((.4, .85, .455), (.36, .22, .02))
def d_licht(K):
    K.bt("Mast", "V_Metall", smooth=True).cyl((0, .9, 0), .05, .07, 1.8, 16, 'y')
    K.bt("Fuss", "V_Dunkel", smooth=True).cyl((0, .06, 0), .22, .26, .1, 20, 'y')
    K.bt("Arm", "V_Metall").box((.25, 1.8, 0), (.55, .06, .1))
    K.bt("Kopf", "V_Dunkel", bevel=.02).box((.55, 1.75, 0), (.5, .1, .3))
    K.single("Licht", "V_Lampe", lambda b: b.box((.55, 1.695, 0), (.44, .02, .24)))
def d_server(K):
    K.bt("Rack", "V_Dunkel", bevel=.01).box((0, .95, 0), (.7, 1.9, .9))
    K.bt("Tuer", "V_Glas").box((0, .95, .455), (.62, 1.8, .02))
    K.single("LED", "V_LED_B", lambda b: [b.box((-.18 + (q % 3) * .18, .3 + (q // 3) * .2, .475), (.1, .03, .02)) for q in range(24)])
    K.bt("Rack", "V_Dunkel", bevel=.01).box((.85, .95, 0), (.7, 1.9, .9))
    K.bt("Tuer", "V_Glas").box((.85, .95, .455), (.62, 1.8, .02))
    K.single("LED2", "V_LED_G", lambda b: [b.box((.67 + (q % 3) * .18, .3 + (q // 3) * .2, .475), (.1, .03, .02)) for q in range(24)])
def d_arbeitsplatz(K):
    K.bt("Platte", "V_Holz").box((0, .74, 0), (1.4, .05, .7))
    for x in (-.62, .62): K.bt("Bein", "V_Metall").box((x, .37, 0), (.06, .72, .6))
    K.bt("Monitor", "V_Dunkel", bevel=.01).box((0, 1.08, -.18), (.75, .45, .04)); K.bt("Monitor", "V_Dunkel").box((0, .84, -.2), (.06, .2, .06))
    K.single("Schirm", "V_Schirm", lambda b: b.box((0, 1.08, -.155), (.68, .38, .01)))
    K.bt("Stuhl", "V_Blau", bevel=.02).box((0, .48, .55), (.5, .08, .5)); K.bt("Stuhl", "V_Blau", bevel=.02).box((0, .8, .78), (.5, .55, .07))
    K.bt("Bein", "V_Metall").cyl((0, .25, .55), .03, .03, .45, 8, 'y')
def d_klima(K):
    K.bt("Kasten", "V_Hell", bevel=.03).box((0, .45, 0), (1.3, .85, .55))
    K.bt("Gitter", "V_Dunkel", smooth=True).cyl((-.22, .45, .28), .3, .3, .04, 32, 'z')
    R = Kit(coll, K.root.name + "_Rad", K.prefix + "Rad_"); R.root.parent = K.root; place_root(R.root, -.22, .45, .31)
    rb = R.bt("Fluegel", "V_Metall", smooth=True)
    for i in range(3): rb.box((.12 * math.cos(i * 2.094), .12 * math.sin(i * 2.094), 0), (.24, .1, .01), rz=i * 2.094, rx=.4)
    R.finish()
    for i in range(6): K.bt("Lamellen", "V_Dunkel").box((.38, .2 + i * .1, .28), (.42, .025, .02))
def d_ladesaeule(K):
    K.bt("Saeule", "V_Metall", bevel=.03).box((0, .85, -.2), (.5, 1.7, .32))
    K.bt("Schirm", "V_Schirm").box((0, 1.3, -.035), (.32, .24, .02))
    K.single("LED", "V_LED_G", lambda b: b.box((0, 1.58, -.035), (.36, .05, .02)))
    K.bt("Kabel", "V_Gummi", smooth=True).tube([(.2, 1.0, -.04), (.45, .8, .1), (.5, .4, .25), (.35, .15, .4)], .035, 8)
    K.bt("Markierung", "V_Gruen").box((0, .065, .35), (.9, .012, .8))
def d_steckdosen(K):
    for x in (-.35, .35):
        K.bt("Saeule", "V_Hell", bevel=.02).box((x, .6, 0), (.28, 1.2, .28))
        for q in range(3): K.bt("Dose", "V_Dunkel", smooth=True).cyl((x, .45 + q * .25, .145), .07, .07, .02, 16, 'z')
        K.single(f"LED_{x>0}", "V_LED_G", lambda b, x=x: b.box((x, 1.12, .145), (.12, .03, .02)))
def d_kuehlung(K):
    for x in (-.4, .4):
        K.bt("Schrank", "V_Hell", bevel=.02).box((x, .95, 0), (.78, 1.9, .7))
        K.bt("Tuer", "V_Glas").box((x, 1.05, .355), (.66, 1.5, .02))
        K.bt("Griff", "V_Metall").box((x + .28, 1.05, .38), (.03, .5, .03))
    K.single("Schirm", "V_Schirm", lambda b: b.box((-.4, 1.82, .36), (.3, .1, .02)))
def d_maschine(K):
    K.bt("Koerper", "V_Orange", bevel=.03).box((0, .8, 0), (1.5, 1.4, .95))
    K.bt("Fenster", "V_Glas").box((-.2, .9, .48), (.8, .6, .02))
    K.bt("Panel", "V_Dunkel", bevel=.01).box((.6, 1.0, .5), (.25, .45, .08))
    K.single("Schirm", "V_Schirm", lambda b: b.box((.6, 1.08, .545), (.18, .16, .01)))
    K.single("LED", "V_LED_G", lambda b: b.cyl((.6, 1.75, .3), .06, .06, .2, 12, 'y'))
def d_kompressor(K):
    K.bt("Tank", "V_Gruen", smooth=True).cyl((0, .45, 0), .34, .34, 1.3, 24, 'x')
    for x in (-.68, .68): K.bt("Tank", "V_Gruen", smooth=True).cyl((x, .45, 0), .3, .3, .08, 24, 'x')
    K.bt("Motor", "V_Blau", smooth=True).cyl((-.2, .98, 0), .17, .17, .5, 20, 'x')
    K.bt("Block", "V_Dunkel", bevel=.02).box((.25, .98, 0), (.35, .3, .3))
    for x in (-.5, .5): K.bt("Fuss", "V_Dunkel").box((x, .08, 0), (.12, .16, .5))
def d_foerderband(K):
    K.bt("Rahmen", "V_Metall").box((0, .62, 0), (1.7, .1, .55))
    for x in (-.75, .75):
        for z in (-.22, .22): K.bt("Bein", "V_Metall").box((x, .3, z), (.06, .6, .06))
    K.bt("Band", "V_Gummi").box((0, .68, 0), (1.68, .03, .48))
    for x in (-.45, .2): K.bt("Karton", "V_Karton", bevel=.01).box((x, .86, 0), (.36, .32, .34))
    K.single("LED", "V_LED_G", lambda b: b.box((.82, .75, .26), (.06, .06, .03)))

DEVS = [[d_pumpe, d_kompressor, d_foerderband], [d_server, d_arbeitsplatz, d_klima],
        [d_ladesaeule, d_steckdosen, d_licht], [d_maschine, d_lueftung, d_kuehlung]]
for k in range(4):
    for j in range(3):
        a = DEV_A(k, j)
        K = Kit(coll, f"Geraet_{k}_{j}", f"G{k}{j}_"); place_root(K.root, *P(R_DEV, a), ry=RY(a))
        pad(K); DEVS[k][j](K); K.finish(); status(K, f"Status_{k}_{j}")
        # QRS-Messklemme am Zuleitungskabel kurz vor dem Gerät
        cx, _, cz = P(8.0, a)
        F.single(f"QRS_Klemme_{k}_{j}", "V_QRS", lambda b, cx=cx, cz=cz, a=a: b.box((cx, .08, cz), (.18, .12, .38), ry=-a))
F.finish()
