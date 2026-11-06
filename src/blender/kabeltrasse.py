# QRS.AI – Station 02 „Die Quelle“, Teil 2 (Makro am Kabel): Kabeltrasse im Hintergrund, im selben Großmaßstab wie kabel.py.
# Das Hauptkabel liegt bei y = 1,2, z = 0 entlang X. Dahinter: zweite Pritsche mit drei Phasen-Leitern (L1 braun, L2 schwarz,
# L3 grau) bei z ≈ -3, eine höher liegende dritte Pritsche bei z ≈ -6,5, Betonwand mit Leuchten bei z = -9.
# QRS-Messklemmen auf den Phasen („QRS_*“) pulsieren auf der Webseite im Herzschlag; Leuchten „Leuchte_*“ sind Leerpunkte für Lichtkreise.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Trasse")
mat("T_Braun", 0x96583a, .45, .05, coat=.4)
mat("T_Schwarz", 0x2e333d, .4, .05, coat=.6)
mat("T_Grau", 0x737c8c, .45, .05, coat=.4)
mat("T_Rot", 0x6a1f22, .45, .05, coat=.35)
mat("T_Blau", 0x23477c, .45, .05, coat=.35)
mat("T_Pritsche", 0x3c4759, .45, .7)
mat("T_Wand", 0x262d3a, .9, 0)
mat("T_Fuge", 0x161b24, .9, 0)
mat("T_Boden", 0x161b24, .85, 0)
mat("T_Leuchte", 0x404a58, .3, .1, 0xe6f1ff, 2.2)
mat("T_Gehaeuse", 0x2a3242, .5, .5)
mat("T_QRS", 0x0b3b38, .3, .1, 0x3ee0d2, 2.6)
mat("T_Kasten", 0x6f7b90, .45, .3, coat=.2)
mat("T_LED", 0x0b3a1e, .3, .1, 0x34e07a, 2.4)

XA, XB = -16.0, 34.0; XM, XL = (XA + XB) / 2, XB - XA
K = Kit(coll, "Trasse", "Tr_")

def pritsche(z, y, w, legs=True):
    p = K.bt("Pritsche", "T_Pritsche", bevel=.01)
    for dz in (-w / 2, w / 2):
        p.box((XM, y + .14, z + dz), (XL, .3, .05)); p.box((XM, y + .01, z + dz * .97), (XL, .04, .12))
    for i in range(int(XL)): p.box((XA + .5 + i, y + .04, z), (.06, .05, w))
    if legs:
        for i in range(0, int(XL), 6):
            for dz in (-w / 2, w / 2): p.beam((XA + .5 + i, 0, z + dz), (XA + .5 + i, y - .02, z + dz), .08)

# zweite Pritsche: drei Phasen nebeneinander
Z2, Y2 = -4.2, .95
pritsche(Z2, Y2 - .5, 3.8)
for k, (m, dz) in enumerate((("T_Braun", -1.2), ("T_Schwarz", 0.0), ("T_Grau", 1.2))):
    K.bt("Phase_" + m, m, smooth=True).cyl((XM, Y2 + .55, Z2 + dz), .52, .52, XL, 48, 'x')
    for qx in (1.5, 7.0, 13.0, 19.0):
        K.single(f"QRS_{k}_{int(qx)}", "T_QRS", lambda b, dz=dz, qx=qx: [b.torus((qx + o, Y2 + .55, Z2 + dz), .6, .07, 'x', 48, 10) for o in (-.18, .18)])
        K.bt("Klemme", "T_Gehaeuse", bevel=.02).box((qx, Y2 + 1.18, Z2 + dz), (.5, .2, .4))
# dritte Pritsche höher, mit dünneren Kabeln (Steuerleitungen, rot/blau/schwarz)
Z3, Y3 = -6.8, 4.9
pritsche(Z3, Y3 - .3, 4.2, legs=False)
for i, (m, r) in enumerate((("T_Schwarz", .3), ("T_Rot", .22), ("T_Blau", .26), ("T_Schwarz", .34), ("T_Grau", .2), ("T_Blau", .18))):
    K.bt("Leitung_" + m, m, smooth=True).cyl((XM, Y3 + r - .25, Z3 - 1.7 + i * .66), r, r, XL, 32, 'x')
for i in range(0, int(XL), 6):
    K.bt("Konsole", "T_Pritsche").box((XA + .5 + i, Y3 - .45, Z3), (.14, .14, 4.6))

# Wand mit Fugen, Leuchtenband, Verteilerkasten mit QRS-Modul
WZ = -9.2
K.bt("Wand", "T_Wand").box((XM, 4.0, WZ - .1), (XL, 8.0, .2))
for i in range(int(XL / 3)): K.bt("Fugen", "T_Fuge").box((XA + i * 3, 4.0, WZ + .01), (.05, 8.0, .02))
for y in (2.7, 5.4): K.bt("Fugen", "T_Fuge").box((XM, y, WZ + .01), (XL, .05, .02))
for i in range(int(XL / 6)):
    x = XA + 3 + i * 6
    K.bt("Gehaeuse", "T_Gehaeuse", bevel=.02).box((x, 6.4, WZ + .15), (2.6, .22, .3))
    K.single(f"Leuchte_{i}", "T_Leuchte", lambda b, x=x: b.box((x, 6.29, WZ + .2), (2.4, .03, .2)))
K.bt("Kasten", "T_Kasten", bevel=.03).box((11.0, 1.9, WZ + .35), (2.2, 2.8, .6))
K.bt("Fuge", "T_Fuge").box((11.0, 1.9, WZ + .66), (.03, 2.7, .02))
K.single("QRS_Kasten", "T_QRS", lambda b: b.box((11.0, 3.1, WZ + .67), (1.6, .14, .04)))
K.single("LED_Kasten", "T_LED", lambda b: [b.box((10.4 + q * .25, 2.75, WZ + .67), (.1, .1, .04)) for q in range(5)])
# Boden unter allem (dunkler Estrich)
K.bt("Boden", "T_Boden").box((XM, .004, -4.0), (XL, .02, 14.0))
K.finish()
