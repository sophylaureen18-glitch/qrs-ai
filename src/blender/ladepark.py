# QRS.AI – Station 05: Ladesäule mit parkendem Elektroauto (Blender-Modell für die Webseite).
# Ursprung = Fuß der Ladesäule. Das Auto steht wie auf der Webseite bei z = 1.9, Längsachse entlang X.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Ladepark")
mat("L_Saeule", 0x6a80a3, .35, .55, coat=.4)
mat("L_SaeuleDunkel", 0x172a47, .45, .5)
mat("L_Beton", 0x1e2939, .9, .0)
mat("L_Akzent", 0x0d3b38, .3, .2, 0x3ee0d2, 1.4)
mat("L_Status", 0x0d3b20, .3, .2, 0x34e07a, 2.5)
mat("L_Display", 0x05101e, .2, .1)
mat("L_Kabel", 0x0b0e15, .65, .0)
mat("L_Stecker", 0x223654, .4, .4)
mat("L_Lack", 0x2a4f8f, .28, .7, coat=1.0)
mat("L_Glas", 0x0a1422, .06, .9)
mat("L_Reifen", 0x07090e, .85, .0)
mat("L_Felge", 0x8ea4c4, .25, .9)
mat("L_Licht", 0xdfe9ff, .2, .0, 0xe6f0ff, 2.0)
mat("L_Rueck", 0x5a0d14, .3, .0, 0xff4d5e, 1.6)

# ---------- Ladesäule ----------
S = Kit(coll, "Saeule", "Saeule_")
S.bt("Beton", "L_Beton", .02).box((0, .05, 0), (.92, .1, .66))
S.bt("Gehaeuse", "L_Saeule", .05).box((0, 1.0, 0), (.7, 1.8, .42))
S.bt("Dunkel", "L_SaeuleDunkel", .02).box((0, 1.94, 0), (.78, .08, .5))
S.bt("Dunkel", "L_SaeuleDunkel", .01).box((0, 1.45, .205), (.54, .44, .02))
S.bt("Display", "L_Display").quad((0, 1.45, .217), .46, .36, 'z')
S.bt("Dunkel", "L_SaeuleDunkel", .01).box((0, .9, .205), (.4, .3, .02))
for k in range(4):
    S.bt("Dunkel", "L_SaeuleDunkel").box((0, .2 + k * .045, .212), (.5, .015, .01))
for x in (-.34, .34):
    S.bt("Akzent", "L_Akzent").box((x, 1.0, .2), (.02, 1.7, .03))
S.single("LED_Status", "L_Status", lambda b: b.box((0, 1.86, .215), (.6, .035, .02)))
S.bt("Dunkel", "L_SaeuleDunkel", .01).box((.38, 1.12, 0), (.07, .3, .18))
S.bt("Stecker", "L_Stecker", .01).box((.43, 1.15, 0), (.06, .16, .1))
cab = catmull([(.4, 1.0, .06), (.58, .55, .3), (.42, .07, .62), (.0, .06, .95), (-.55, .3, 1.2), (-.72, .7, 1.3)], 90)
S.bt("Kabel", "L_Kabel", smooth=True).tube(cab, .032, 10)
S.bt("Stecker", "L_Stecker", .01).box((-.73, .72, 1.3), (.12, .1, .07))
S.finish()

# ---------- Elektroauto ----------
A = Kit(coll, "Auto", "Auto_")
CZ = 1.9
side = [(-1.15, .28), (1.15, .28), (1.17, .52), (1.05, .66), (.55, .74), (-.85, .76), (-1.12, .66), (-1.17, .45)]
A.bt("Lack", "L_Lack", .06).prism(side, CZ - .55, CZ + .55)
cabin = [(-.88, .74), (.52, .74), (.12, 1.14), (-.62, 1.16), (-.92, .9)]
A.bt("Glas", "L_Glas", .03).prism(cabin, CZ - .48, CZ + .48)
A.bt("Lack", "L_Lack", .03).box((-.25, 1.165, CZ), (.66, .03, .92))
A.bt("Lack", "L_Lack", .01).box((-.2, .95, CZ), (.07, .42, .99), rz=-.3)
for wx in (-.78, .78):
    for wz in (CZ - .5, CZ + .5):
        s = 1 if wz > CZ else -1
        A.bt("Reifen", "L_Reifen", smooth=True).cyl((wx, .26, wz), .26, .26, .2, 32, 'z')
        A.bt("Felge", "L_Felge", smooth=True).cyl((wx, .26, wz + s * .095), .17, .17, .02, 32, 'z')
        for k in range(5):
            A.bt("Felge", "L_Felge").box((wx, .26, wz + s * .1), (.3, .035, .02), rz=k * math.pi / 5)
        A.bt("Lack", "L_Lack").torus((wx, .26, wz), .3, .035, 'z', 32, 6, 0, math.pi)
A.bt("Licht", "L_Licht").box((1.16, .6, CZ), (.02, .05, .95))
A.bt("Rueck", "L_Rueck").box((-1.17, .62, CZ), (.02, .05, .98))
A.bt("Dunkel", "L_SaeuleDunkel").box((-.7, .72, CZ - .552), (.12, .08, .01))
A.finish()
print("Ladepark gebaut:", len(coll.objects), "Objekte")
