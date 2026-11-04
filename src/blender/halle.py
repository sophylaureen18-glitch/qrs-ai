# QRS.AI – Station 01, Variante A: Produktionshalle innen (Blender-Modell).
# „Halle“ in Szenen-Koordinaten: Boden y = 0, Förderband entlang X bei z = 0 (Bandoberkante y = .9), Rückwand bei z = -8.
# Lampen einzeln („Lampe_0“ …), damit sie auf der Webseite nacheinander ausgehen. Roboterteile je um ihr eigenes Gelenk gebaut.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
coll = new_collection("QRS_Halle")
mat("H_Boden", 0x1a2333, .55, .1)
mat("H_Linie", 0x8a6a12, .5, .1, 0xffcc33, .25)
mat("H_Wand", 0x1c2b44, .8, .1)
mat("H_Stahl", 0x4a5f82, .4, .8)
mat("H_StahlDunkel", 0x223250, .45, .7)
mat("H_Fenster", 0x0f2a4a, .1, .3, 0x3a6fd0, .35)
mat("H_Lampe", 0xfff1d6, .3, .0, 0xfff1d6, 6.0)
mat("H_LampeGehaeuse", 0x2a3446, .4, .7)
mat("H_Band", 0x0b0e15, .7, .0)
mat("H_Rolle", 0x8ea4c4, .25, .9)
mat("H_Maschine", 0x2b4670, .4, .45, coat=.3)
mat("H_MaschineHell", 0x8ea4c4, .35, .6)
mat("H_Glas", 0x0b1626, .05, .9)
mat("H_Schirm", 0x062014, .3, .0, 0x34e07a, 1.6)
mat("H_Robot", 0xd98a1c, .38, .35, coat=.6)
mat("H_RobotDunkel", 0x1a2233, .45, .6)
mat("H_Gelb", 0xa27b14, .45, .25)
mat("H_Schrank", 0x34527f, .38, .45, coat=.3)
mat("H_Rot", 0x5a0d14, .3, .0, 0xff4d5e, 2.5)

H = Kit(coll, "Halle", "Halle_")
H.bt("Boden", "H_Boden").box((0, -.05, 0), (34, .1, 22))
for z in (-1.6, 1.6):
    H.bt("Linie", "H_Linie").box((0, .005, z), (30, .01, .1))
for x in (-12, -6, 0, 6, 12):
    H.bt("Linie", "H_Linie").box((x, .005, -5.6), (1.6, .01, .08))
H.bt("Wand", "H_Wand").box((0, 5, -8.2), (34, 10, .3))
for i in range(11):
    H.bt("Fenster", "H_Fenster").quad((-15 + i * 3, 7.2, -8.04), 2.4, 2.2, 'z')
for x in (-15, -9, -3, 3, 9, 15):
    for z in (-7.6, 7.6):
        H.bt("Stahl", "H_Stahl").box((x, 4.5, z), (.35, 9, .35))
    H.bt("Stahl", "H_Stahl").beam((x, 9, -7.6), (x, 9, 7.6), .3, .5)
    for k in range(6):
        z0 = -7.6 + k * 15.2 / 6; z1 = z0 + 15.2 / 6
        H.bt("StahlDunkel", "H_StahlDunkel").beam((x, 9 - .5, z0), (x, 8.2, (z0 + z1) / 2), .08)
for z in (-4, 0, 4):
    H.bt("StahlDunkel", "H_StahlDunkel").beam((-17, 8.6, z), (17, 8.6, z), .14)
# Hallenlampen (einzeln)
LAMPS = [(x, z) for z in (-2.6, 2.6) for x in (-12, -6, 0, 6, 12)]
for i, (x, z) in enumerate(LAMPS):
    H.bt("LampeGehaeuse", "H_LampeGehaeuse", smooth=True).cyl((x, 7.0, z), .2, .55, .5, 24)
    H.bt("StahlDunkel", "H_StahlDunkel").beam((x, 7.25, z), (x, 8.6, z), .03)
    H.single("Lampe_%d" % i, "H_Lampe", lambda b, x=x, z=z: b.cyl((x, 6.74, z), .5, .5, .02, 24))
# Förderband
X0, X1 = -13, 13
for z in (-.55, .55):
    H.bt("Stahl", "H_Stahl", .01).box((0, .82, z), (X1 - X0, .12, .08))
for x in range(X0, X1 + 1, 2):
    for z in (-.55, .55):
        H.bt("StahlDunkel", "H_StahlDunkel").box((x, .4, z), (.08, .8, .08))
    H.bt("StahlDunkel", "H_StahlDunkel").box((x, .2, 0), (.06, .06, 1.1))
H.bt("Band", "H_Band").box((0, .885, 0), (X1 - X0, .03, 1.0))
for k in range(int((X1 - X0) / .5)):
    H.bt("Rolle", "H_Rolle", smooth=True).cyl((X0 + .25 + k * .5, .84, 0), .045, .045, 1.04, 12, 'z')
# Maschinen (CNC) hinten
for x in (-7.5, 4.5):
    H.bt("Maschine", "H_Maschine", .04).box((x, 1.3, -4.6), (3.6, 2.6, 2.2))
    H.bt("MaschineHell", "H_MaschineHell", .02).box((x, 2.68, -4.6), (3.7, .16, 2.3))
    H.bt("Glas", "H_Glas").box((x - .3, 1.45, -3.49), (2.2, 1.3, .02))
    H.single("Schirm_%d" % (0 if x < 0 else 1), "H_Schirm", lambda b, x=x: b.quad((x + 1.35, 1.75, -3.48), .55, .4, 'z'))
    H.bt("Gelb", "H_Gelb").box((x, .06, -3.3), (3.8, .02, .12))
# Schaltschrank mit Warnleuchte
H.bt("Schrank", "H_Schrank", .02).box((-12.5, 1.1, -6.8), (2.2, 2.2, .8))
for k in range(3):
    H.bt("StahlDunkel", "H_StahlDunkel").box((-13.2 + k * .7, 1.1, -6.39), (.6, 2.0, .02))
H.single("Warnleuchte", "H_Rot", lambda b: b.cyl((-12.5, 2.42, -6.8), .16, .16, .3, 20))
# Kabeltrasse an der Rückwand
H.bt("StahlDunkel", "H_StahlDunkel").box((0, 5.6, -7.8), (32, .12, .5))
H.finish()

# ---------- Industrieroboter (jedes Teil um sein Gelenk im Ursprung gebaut) ----------
def part(name, build):
    K = Kit(coll, name, name + "_"); build(K); K.finish()
part("Robot_Basis", lambda K: (K.bt("Dunkel", "H_RobotDunkel", .02).box((0, .04, 0), (1.1, .08, 1.1)), K.bt("Robot", "H_Robot", smooth=True).cyl((0, .22, 0), .42, .45, .3, 32)))
def dreh(K):
    K.bt("Robot", "H_Robot", smooth=True).cyl((0, .14, 0), .4, .4, .28, 32)
    K.bt("Robot", "H_Robot", .05).box((0, .48, 0), (.5, .6, .62))
    K.bt("Dunkel", "H_RobotDunkel", smooth=True).cyl((0, .55, .36), .2, .2, .1, 24, 'z')
part("Robot_Dreh", dreh)
def arm1(K):
    K.bt("Robot", "H_Robot", .06).box((0, .8, 0), (.32, 1.75, .3))
    K.bt("Dunkel", "H_RobotDunkel", smooth=True).cyl((0, 0, 0), .24, .24, .42, 24, 'z')
    K.bt("Dunkel", "H_RobotDunkel", smooth=True).cyl((0, 1.6, 0), .2, .2, .38, 24, 'z')
part("Robot_Arm1", arm1)
def arm2(K):
    K.bt("Robot", "H_Robot", .05).box((.65, 0, 0), (1.35, .26, .26))
    K.bt("Robot", "H_Robot", smooth=True).cyl((-.12, 0, 0), .2, .2, .3, 24, 'x')
    K.bt("Dunkel", "H_RobotDunkel", smooth=True).cyl((1.3, 0, 0), .12, .12, .2, 20, 'x')
part("Robot_Arm2", arm2)
def kopf(K):
    K.bt("Dunkel", "H_RobotDunkel", smooth=True).cyl((0, -.12, 0), .1, .1, .24, 20)
    K.bt("Robot", "H_Robot", .02).box((0, -.28, 0), (.32, .08, .18))
    for x in (-.11, .11):
        K.bt("Rolle", "H_Rolle", .01).box((x, -.42, 0), (.05, .22, .12))
part("Robot_Kopf", kopf)
print("Halle gebaut:", len(coll.objects))
