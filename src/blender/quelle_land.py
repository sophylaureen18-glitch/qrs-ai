# QRS.AI – Station 02 „Die Quelle“, Teil 1 (Nacht, Hochspannung): Landschaft rund um Masten und Kabelendverschluss.
# Szenen-Koordinaten wie mast.py: Mastreihe von (8.3, 0, 25) über (0, 0, -14) nach (-8.3, 0, -53), Kabelendverschluss bei (6, 0, -10.5),
# Hauptkabel am Boden bis zur Netzstation bei (-13.2, 0, 6.5).
# Dazu: Windpark als Energiequelle (Rotoren „Wind_<i>_Rotor“, Warnlichter „Wind_<i>_Licht“), Umspannwerk mit Transformatoren,
# Solarpark, Dorf mit erleuchteten Fenstern hinter der Netzstation, Bäume, eingezäunter Platz am Kabelendverschluss (vorne offen).
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Land")
mat("L_Kies", 0x1b2230, .95, 0)
mat("L_Wiese", 0x0f1d1a, .95, 0)
mat("L_Weg", 0x1a1f29, .9, 0)
mat("L_Beton", 0x4a5263, .85, 0)
mat("L_Stahl", 0x5a6a82, .4, .8)
mat("L_StahlDunkel", 0x2c3850, .45, .6)
mat("L_Trafo", 0x3c4f63, .5, .45, coat=.2)
mat("L_Porzellan", 0x8b5a3a, .35, .1, coat=.6)
mat("L_Zaun", 0x6b7890, .5, .7)
mat("L_Weiss", 0xaab5c6, .5, .2, coat=.3)
mat("L_Panel", 0x0e1f3d, .15, .6, coat=.6)
mat("L_PanelRahmen", 0x7f8ca2, .35, .8)
mat("L_Haus", 0x56606f, .85, 0)
mat("L_HausHell", 0x7a7f88, .85, 0)
mat("L_Dach", 0x2a1f22, .75, 0)
mat("L_Holz", 0x3d2c20, .85, 0)
mat("L_Nadel", 0x0c2219, .9, 0)
mat("L_Fenster", 0x2a2418, .3, .1, 0xffc98a, 2.0)
mat("L_FensterKalt", 0x18222e, .3, .1, 0x9fc8ff, 1.2)
mat("L_Laterne", 0x3a3020, .3, .1, 0xffd9a0, 3.0)
mat("L_Rot", 0x3a0b10, .3, .1, 0xff3344, 3.5)
mat("L_QRS", 0x0b3b38, .3, .1, 0x3ee0d2, 2.4)

def place_root(o, x=0.0, y=0.0, z=0.0, ry=0.0):
    o.matrix_basis = Matrix.Translation(B(x, y, z)) @ rot(0, ry, 0)

L = Kit(coll, "Land", "Land_")

# ---------- Platz am Kabelendverschluss: Kies, Zaun (hinten und seitlich), Warnschild ----------
EX, EZ = 6.0, -10.5
L.bt("Kies", "L_Kies").box((EX, .015, EZ - .3), (7.2, .03, 6.0))
zf = L.bt("Zaun", "L_Zaun")
def zaun(a, b, h=2.0, step=2.4):
    (x0, z0), (x1, z1) = a, b; Ln = math.hypot(x1 - x0, z1 - z0); n = max(1, round(Ln / step))
    for i in range(n + 1):
        u = i / n; x, z = x0 + (x1 - x0) * u, z0 + (z1 - z0) * u
        zf.cyl((x, h / 2, z), .045, .045, h, 8, 'y')
    for y in (.1, h * .5, h - .05): zf.beam((x0, y, z0), (x1, y, z1), .03)
    for i in range(int(Ln / .25)):
        u = (i + .5) / int(Ln / .25); x, z = x0 + (x1 - x0) * u, z0 + (z1 - z0) * u
        zf.beam((x, .1, z), (x, h - .05, z), .012)
zaun((2.4, -7.4), (2.4, -13.3)); zaun((2.4, -13.3), (9.6, -13.3)); zaun((9.6, -13.3), (9.6, -7.4))
L.bt("Schild", "L_Weiss").box((2.43, 1.4, -9.5), (.04, .5, .5))

# ---------- Umspannwerk (Quelle der Hochspannung): Portale, Sammelschienen, zwei Transformatoren, Betriebsgebäude ----------
UX, UZ = 21.0, -27.0
L.bt("Kies", "L_Kies").box((UX, .015, UZ), (20, .03, 16))
zaun((UX - 10, UZ + 8), (UX + 10, UZ + 8), 2.2, 3.0); zaun((UX - 10, UZ + 8), (UX - 10, UZ - 8), 2.2, 3.0); zaun((UX + 10, UZ + 8), (UX + 10, UZ - 8), 2.2, 3.0)
st = L.bt("Portal", "L_Stahl")
for gx in (UX - 7, UX - 1, UX + 5):
    for gz in (UZ - 4, UZ + 1):
        # Gittermast-Stütze (vier Eckstiele mit Streben)
        for dx in (-.35, .35):
            for dz in (-.35, .35): st.beam((gx + dx, 0, gz + dz), (gx + dx * .6, 9, gz + dz * .6), .07)
        for k in range(6):
            y0, y1 = k * 1.5, (k + 1) * 1.5
            st.beam((gx - .35, y0, gz - .35), (gx + .35, y1, gz - .35), .03); st.beam((gx - .35, y0, gz + .35), (gx + .35, y1, gz + .35), .03)
    st.box((gx, 9.0, UZ - 1.5), (.5, .5, 6.2))                                          # Querträger
for gz in (UZ - 4, UZ + 1): st.box((UX - 1, 9.0, gz), (12.8, .4, .4))
po = L.bt("Porzellan", "L_Porzellan", smooth=True)
for gx in (UX - 7, UX - 1, UX + 5):
    for p in (-1.2, 0, 1.2):
        z = UZ - 1.5 + p * 1.6
        for k in range(8): po.cyl((gx, 8.65 - k * .16, z), .17, .12, .07, 14, 'y')
for p in (-1.2, 0, 1.2):
    L.bt("Schiene", "L_Stahl", smooth=True).cyl((UX - 1, 7.4, UZ - 1.5 + p * 1.6), .07, .07, 12.4, 10, 'x')
# Trennschalter-Säulen
for x in range(-6, 6, 2):
    for p in (-1.2, 0, 1.2):
        po.cyl((UX + x + .5, 2.6, UZ + 4.3 + p * .9), .12, .12, 1.4, 12, 'y')
        st.box((UX + x + .5, 1.0, UZ + 4.3 + p * .9), (.25, 2.0, .25))
# Transformatoren
for tx in (UX - 5.5, UX + 3.5):
    T = L
    T.bt("Fundament", "L_Beton").box((tx, .2, UZ - 9.5 + 4), (5.2, .4, 4.2))
    T.bt("Trafo", "L_Trafo", bevel=.04).box((tx, 2.0, UZ - 5.5), (3.4, 3.2, 2.6))
    for k in range(9): T.bt("Rippen", "L_StahlDunkel").box((tx - 1.6 + k * .4, 1.8, UZ - 4.0), (.08, 2.6, .6))
    for k in range(9): T.bt("Rippen", "L_StahlDunkel").box((tx - 1.6 + k * .4, 1.8, UZ - 7.0), (.08, 2.6, .6))
    T.bt("Kessel", "L_Trafo", smooth=True).cyl((tx, 4.2, UZ - 6.6), .45, .45, 3.0, 20, 'x')
    for p in (-1, 0, 1):
        for k in range(7): po.cyl((tx + p * 1.0, 3.75 + k * .2, UZ - 5.2), .2, .14, .09, 14, 'y')
    L.bt("Schiene", "L_Stahl", smooth=True).cyl((tx, 5.3, UZ - 5.2), .05, .05, 2.6, 8, 'x')
# Betriebsgebäude mit erleuchteten Fenstern
L.bt("Haus", "L_HausHell", bevel=.03).box((UX + 6.5, 1.6, UZ + 5.5), (5.0, 3.2, 3.0))
L.bt("Dach", "L_Dach").box((UX + 6.5, 3.3, UZ + 5.5), (5.4, .25, 3.4))
for k in range(3): L.bt("FensterKalt", "L_FensterKalt").box((UX + 4.8 + k * 1.6, 1.9, UZ + 7.01), (.9, .7, .03))
L.bt("Laterne", "L_Laterne").box((UX + 6.5, 2.9, UZ + 7.05), (.4, .08, .1))
# Flutlicht-Masten am Umspannwerk
for (x, z) in ((UX - 9.4, UZ + 7.5), (UX + 9.4, UZ + 7.5), (UX - 9.4, UZ - 7.5)):
    L.bt("Portal", "L_Stahl").cyl((x, 3.5, z), .08, .1, 7.0, 10, 'y')
    L.bt("Laterne", "L_Laterne").box((x, 7.0, z), (.6, .25, .3))

# ---------- Solarpark (links hinter der Mastreihe) ----------
pr, pf = L.bt("Panel", "L_Panel"), L.bt("PanelRahmen", "L_PanelRahmen")
for r in range(6):
    z = -18.0 - r * 3.4; x0, x1 = -30.0, -12.0
    pr.box(((x0 + x1) / 2, 1.05, z), (x1 - x0, .04, 2.1), rx=-.45)
    for k in range(int((x1 - x0) / 1.05)): pf.box((x0 + .5 + k * 1.05, 1.07, z), (.025, .03, 2.1), rx=-.45)
    for x in range(int(x0) + 1, int(x1), 3): pf.box((x, .5, z + .5), (.08, 1.0, .08)); pf.box((x, .85, z - .5), (.08, 1.7, .08))

# ---------- Dorf hinter der Netzstation (Ende des Hauptkabels) ----------
HOUSES = [(-26.5, 9.5, .3), (-31.5, 13.5, -.2), (-25.0, 17.0, .5), (-36.0, 9.0, .1), (-34.0, 19.5, -.4), (-29.0, 23.5, .2), (-40.5, 15.0, .35), (-23.5, 24.5, -.1), (-39.0, 23.5, .0), (-45.0, 8.0, .2), (-44.0, 21.0, -.3)]
for i, (x, z, a) in enumerate(HOUSES):
    Hh = Kit(coll, f"Haus_{i}", f"H{i}_"); place_root(Hh.root, x, 0, z, a)
    w, d, h = 4.2 + (i % 3) * .6, 3.6 + (i % 2) * .5, 2.8 + (i % 2) * .5
    Hh.bt("Wand", "L_Haus" if i % 2 else "L_HausHell", bevel=.02).box((0, h / 2, 0), (w, h, d))
    Hh.bt("Dach", "L_Dach").prism([(-w / 2 - .3, h), (w / 2 + .3, h), (0, h + 1.7)], -d / 2 - .3, d / 2 + .3)
    Hh.bt("Kamin", "L_Haus").box((w * .25, h + 1.2, 0), (.4, 1.2, .4))
    fm = "L_Fenster"
    for k, fx in enumerate((-w * .3, w * .3)):
        if (i + k) % 3 != 2: Hh.bt("Fenster", fm).box((fx, h * .55, d / 2 + .01), (.7, .6, .03))
    Hh.bt("Tuer", "L_Holz").box((0, .9, d / 2 + .01), (.8, 1.8, .03))
    for sx in (-1, 1):
        if (i + sx) % 3 != 0: Hh.bt("Fenster", fm).box((sx * (w / 2 + .01), h * .55, d * .15), (.03, .6, .7))
    if i % 2: Hh.bt("Fenster", fm).box((-w * .2, h * .55, -d / 2 - .01), (.7, .6, .03))
    Hh.finish()
# Straße mit Laternen vom Dorf zur Netzstation
L.bt("Weg", "L_Weg").box((-26, .012, 2.6), (34, .024, 3.2))
for x in (-36, -30, -24, -18, -12):
    L.bt("Mast", "L_StahlDunkel").cyl((x, 2.2, .7), .06, .08, 4.4, 10, 'y')
    L.bt("Mast", "L_StahlDunkel").box((x, 4.4, 1.1), (.1, .08, .9))
    L.bt("Laterne", "L_Laterne").box((x, 4.33, 1.45), (.35, .06, .2))

# ---------- Bäume (Nadelbäume als Silhouetten) ----------
TREES = [(-8, 18), (-6, 22), (-12, 26), (14, 6), (17, 10), (12, 15), (24, 4), (-38, 4), (-40, 12), (30, -12), (-18, -12), (-22, -8), (-6, -30), (2, -36), (9, -34), (-35, -10), (34, 2), (-14, 32), (20, 18)]
tr, nd = L.bt("Stamm", "L_Holz"), L.bt("Nadeln", "L_Nadel")
for i, (x, z) in enumerate(TREES):
    h = 4.5 + (i * 7 % 5) * .8
    tr.cyl((x, h * .15, z), .14, .18, h * .3, 8, 'y')
    for k in range(3): nd.cyl((x, h * (.3 + k * .22), z), 1.4 - k * .38, .25 - k * .05, h * .38, 10, 'y')
L.finish()

# ---------- Windpark (Energiequelle) ----------
WIND = [(40.0, -44.0), (55.0, -24.0), (26.0, -62.0), (-34.0, -56.0), (-52.0, -34.0), (62.0, -2.0), (-46.0, -6.0)]
for i, (x, z) in enumerate(WIND):
    W = Kit(coll, f"Wind_{i}", f"W{i}_")          # Rotor zeigt zur Szene (nach +Z)
    place_root(W.root, x, 0, z, 0)
    W.bt("Turm", "L_Weiss", smooth=True).cyl((0, 14, 0), .9, 1.6, 28, 24, 'y')
    W.bt("Gondel", "L_Weiss", bevel=.08).box((0, 28.6, -.6), (1.8, 1.8, 4.6))
    W.single("Licht", "L_Rot", lambda b: b.box((0, 29.6, -1.8), (.4, .3, .4)))
    W.finish()
    R = Kit(coll, f"Wind_{i}_Rotor", f"W{i}R_"); R.root.parent = W.root; place_root(R.root, 0, 28.6, 1.9)
    R.bt("Nabe", "L_Weiss", smooth=True).cyl((0, 0, 0), .55, .75, 1.4, 20, 'z')
    for k in range(3):
        an = k * 2 * math.pi / 3
        bl = R.bt("Blatt", "L_Weiss", smooth=True)
        # Blatt als flaches, sich verjüngendes Prisma entlang der Blattachse
        poly = [(-.5, .7), (.6, .7), (.3, 13.2), (-.1, 13.2)]
        rp = [(px * math.cos(an) - py * math.sin(an), px * math.sin(an) + py * math.cos(an)) for px, py in poly]
        bl.prism(rp, -.1, .1)
    R.finish()
