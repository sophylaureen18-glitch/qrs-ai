# QRS.AI – Station 06 „Der Leitstand“: Trafo, Hauptverteilung, Unterverteiler, Endverteiler (Blender-Modelle).
# Jedes Teil hat sein eigenes Eltern-Objekt (Trafo, NSHV, UV, EV), steht auf y = 0 und ist um den Ursprung zentriert.
# Grundflächen wie auf der Webseite: Trafo 1.6×1.0, NSHV 4.5×1.2, UV 2.4×1.0, EV 0.7×0.7.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Schaltanlage")
mat("S_Schrank", 0x2b4670, .4, .45, coat=.3)
mat("S_Tuer", 0x34527f, .38, .45, coat=.3)
mat("S_Dunkel", 0x111f36, .5, .5)
mat("S_Sockel", 0x0c1526, .6, .3)
mat("S_Griff", 0x8ea4c4, .25, .9)
mat("S_Display", 0x0b2a3a, .2, .1, 0x5fe8ff, .6)
mat("S_Status", 0x0d3b20, .3, .2, 0x34e07a, 2.2)
mat("S_Trafo", 0x3a4f6e, .45, .55)
mat("S_Porzellan", 0x9a6a3c, .3, .1)
mat("S_Kupfer", 0xb87333, .3, .9)
mat("S_Warn", 0xa27b14, .4, .2)

def cabinet(K, x, w, h, d, z=0.0, door=True, display=True, grille=True):
    """Ein Schaltschrank: Korpus, Tür mit Griff, Lüftungsgitter, Anzeige."""
    K.bt("Sockel", "S_Sockel", .01).box((x, .05, z), (w - .02, .1, d - .04))
    K.bt("Korpus", "S_Schrank", .015).box((x, .1 + h / 2, z), (w - .02, h, d))
    K.bt("Korpus", "S_Schrank", .01).box((x, .1 + h + .025, z), (w + .01, .05, d + .03))
    fz = z + d / 2
    if door:
        K.bt("Tuer", "S_Tuer", .01).box((x, .1 + h / 2, fz + .008), (w - .08, h - .08, .016))
        K.bt("Griff", "S_Griff", .005).box((x + w / 2 - .1, .1 + h * .5, fz + .03), (.03, .2, .03))
    if grille:
        for k in range(5):
            K.bt("Dunkel", "S_Dunkel").box((x, .22 + k * .05, fz + .02), (w * .55, .022, .01))
    if display:
        K.bt("Display", "S_Display").quad((x - w * .12, .1 + h * .72, fz + .019), w * .38, .14, 'z')
        for k in range(3):
            K.bt("Dunkel", "S_Dunkel", .003).cyl((x + w * .18 + k * .07, .1 + h * .72, fz + .02), .022, .022, .02, 10, 'z')
    # Lüftungshaube auf dem Dach
    K.bt("Dunkel", "S_Dunkel", .005).box((x, .1 + h + .07, z - d * .15), (w * .6, .04, d * .3))

# ---------- Trafo (Einspeisung) ----------
T = Kit(coll, "Trafo", "Trafo_")
T.bt("Sockel", "S_Sockel", .01).box((0, .06, 0), (1.6, .12, 1.0))
T.bt("Kessel", "S_Trafo", .02).box((0, .7, 0), (1.0, 1.15, .62))
T.bt("Kessel", "S_Trafo", .01).box((0, 1.3, 0), (1.06, .05, .68))
for side in (-1, 1):
    for k in range(9):
        T.bt("Rippen", "S_Trafo", .003).box((side * (.5 + .12), .7, -.28 + k * .07), (.24, .95, .02))
T.bt("Kessel", "S_Trafo", .01, smooth=False).cyl((-.25, 1.62, 0), .14, .14, .7, 20, 'x')
T.bt("Kessel", "S_Trafo").cyl((-.25, 1.43, 0), .03, .03, .25, 8, 'y')
for k, x in enumerate((-.3, 0, .3)):
    for j in range(5):
        T.bt("Isolator", "S_Porzellan", smooth=True).cyl((x, 1.38 + j * .07, -.15), .07, .05, .05, 16, 'y')
    T.bt("Kupfer", "S_Kupfer").cyl((x, 1.75, -.15), .018, .018, .1, 8, 'y')
for x in (-.25, -.08, .08, .25):
    T.bt("Isolator", "S_Porzellan", smooth=True).cyl((x, 1.4, .18), .035, .03, .14, 12, 'y')
T.bt("Warn", "S_Warn").quad((0, .85, .312), .22, .2, 'z')
T.single("Status", "S_Status", lambda b: b.box((0, 1.24, .315), (.6, .03, .01)))
T.finish()

# ---------- Hauptverteilung (NSHV): Reihe aus 6 Schränken ----------
N = Kit(coll, "NSHV", "NSHV_")
for i in range(6):
    cabinet(N, -2.25 + .375 + i * .75, .75, 1.9, 1.0, 0, display=(i % 2 == 0))
N.bt("Dunkel", "S_Dunkel", .01).box((0, 2.11, 0), (4.5, .04, .3))
N.single("Status", "S_Status", lambda b: b.box((0, 2.07, .53), (4.3, .03, .01)))
N.finish()

# ---------- Unterverteilung (UV): 3 Schränke ----------
U = Kit(coll, "UV", "UV_")
for i in range(3):
    cabinet(U, -1.2 + .4 + i * .8, .8, 1.7, .85, 0, display=(i == 1))
U.single("Status", "S_Status", lambda b: b.box((0, 1.87, .445), (2.2, .03, .01)))
U.finish()

# ---------- Endverteiler (EV): Kasten auf Standfuß ----------
E = Kit(coll, "EV", "EV_")
E.bt("Sockel", "S_Sockel", .01).box((0, .03, 0), (.6, .06, .5))
E.bt("Fuss", "S_Dunkel", .005).box((0, .3, -.05), (.14, .5, .1))
E.bt("Korpus", "S_Schrank", .02).box((0, .9, 0), (.6, .72, .34))
E.bt("Tuer", "S_Tuer", .01).box((0, .9, .175), (.54, .66, .014))
E.bt("Dunkel", "S_Dunkel", .003).quad((0, .98, .184), .38, .22, 'z')
E.bt("Griff", "S_Griff", .003).box((.22, .9, .19), (.025, .12, .02))
E.single("Status", "S_Status", lambda b: b.box((0, 1.21, .18), (.48, .025, .01)))
E.finish()
print("Schaltanlage gebaut:", len(coll.objects), "Objekte")
