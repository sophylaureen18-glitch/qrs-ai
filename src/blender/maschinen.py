# QRS.AI – Station 04/05: weitere Maschinen für die Maschinenreihe (Blender-Modelle).
# Jedes Teil steht im Ursprung auf y = 0 (Front = +Z) und wird auf der Webseite platziert.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
coll = new_collection("QRS_Maschinen")
mat("M_Blech", 0x2b4670, .42, .45, coat=.3)
mat("M_BlechHell", 0x8ea4c4, .35, .6)
mat("M_Dunkel", 0x111f36, .5, .5)
mat("M_Stahl", 0x7a8fb0, .28, .9)
mat("M_Display", 0x062014, .3, .0, 0x34e07a, 1.4)
mat("M_Kessel", 0x3a5880, .32, .75)
mat("M_Gelb", 0xa27b14, .45, .25)
mat("M_Rotor", 0x8ea4c4, .3, .8)
mat("M_Kern", 0x0d3b38, .2, .3, 0x3ee0d2, 1.6)
mat("M_Ring", 0x0d3b38, .25, .4, 0x5fe8ff, 2.2)
mat("M_Sockel", 0x16243c, .4, .7, coat=.4)
# ---------- Schraubenkompressor mit Druckluftkessel ----------
K = Kit(coll, "Kompressor", "Kompressor_")
K.bt("Dunkel", "M_Dunkel", .01).box((0, .05, 0), (2.6, .1, 1.5))
K.bt("Blech", "M_Blech", .04).box((-.2, .95, 0), (2.0, 1.7, 1.3))
K.bt("BlechHell", "M_BlechHell", .02).box((-.2, 1.83, 0), (2.06, .06, 1.36))
for k in range(9):
    K.bt("Dunkel", "M_Dunkel").box((-.85 + k * .16, 1.0, .655), (.08, 1.1, .01))
K.bt("Dunkel", "M_Dunkel", .01).box((.5, 1.25, .655), (.5, .4, .02))
K.single("Display", "M_Display", lambda b: b.quad((.5, 1.25, .667), .4, .28, 'z'))
K.bt("Gelb", "M_Gelb").box((-.2, .12, .66), (2.0, .04, .02))
K.bt("Kessel", "M_Kessel", smooth=True).cyl((1.3, 1.05, -.2), .42, .42, 1.6, 32)
K.bt("Kessel", "M_Kessel", smooth=True).lathe((1.3, 1.85, -.2), [(.42, 0), (.36, .12), (.2, .2), (0, .22)], 32)
K.bt("Kessel", "M_Kessel", smooth=True).lathe((1.3, .25, -.2), [(0, -.22), (.2, -.2), (.36, -.12), (.42, 0)], 32)
for a in (0, 2.1, 4.2):
    K.bt("Stahl", "M_Stahl").beam((1.3 + math.cos(a) * .3, 0, -.2 + math.sin(a) * .3), (1.3 + math.cos(a) * .32, .3, -.2 + math.sin(a) * .32), .05)
K.bt("Stahl", "M_Stahl", smooth=True).tube(catmull([(.8, 1.5, -.2), (1.0, 1.75, -.2), (1.3, 2.15, -.2)], 20), .05, 10)
K.bt("Stahl", "M_Stahl", smooth=True).cyl((1.3, 1.4, .22), .07, .07, .06, 16, 'z')
K.finish()
# ---------- Lüftungsgerät (Axialventilator) ----------
L = Kit(coll, "Luefter", "Luefter_")
L.bt("Blech", "M_Blech", .03).box((0, 1.1, 0), (2.0, 2.0, 1.1))
L.bt("Dunkel", "M_Dunkel", smooth=True).cyl((0, 1.1, .56), .82, .82, .04, 48, 'z')
L.bt("BlechHell", "M_BlechHell", smooth=True).torus((0, 1.1, .6), .84, .05, 'z', 48, 8)
for rr in (.3, .55, .8):
    L.bt("Stahl", "M_Stahl").torus((0, 1.1, .66), rr, .012, 'z', 48, 6)
for k in range(4):
    L.bt("Stahl", "M_Stahl").box((0, 1.1, .66), (1.64, .02, .02), rz=k * math.pi / 4)
for x in (-.8, .8):
    L.bt("Dunkel", "M_Dunkel", .01).box((x, .05, 0), (.25, .1, 1.1))
L.finish()
R = Kit(coll, "Luefter_Rotor", "Rotor_")
R.bt("Rotor", "M_Rotor", smooth=True).cyl((0, 0, 0), .16, .16, .2, 24, 'z')
for k in range(6):
    a = k * math.pi / 3
    R.bt("Rotor", "M_Rotor", .02).beam((math.cos(a) * .12, math.sin(a) * .12, 0), (math.cos(a) * .74, math.sin(a) * .74, 0), .26, .02)
R.finish()
print("Maschinen gebaut:", len(coll.objects))
