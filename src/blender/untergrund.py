# QRS.AI – Station 01: der unsichtbare Teil unter der Produktionshalle (Blender-Modell).
# Passt zu halle.glb: Boden y = 0, Förderband entlang X bei z = 0, Schaltschrank (-12.5, -6.8), Maschinen (-7.5/4.5, -4.6), Roboter (-2.2, -1.6).
# „Erde“ und „Bodenplatte“ werden auf der Webseite halbdurchsichtig; das Kabelnetz leuchtet darin.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
coll = new_collection("QRS_Untergrund")
mat("U_Platte", 0x3a465c, .85, .0)
mat("U_Erde", 0x2a1f1a, .95, .0)
mat("U_Kanal", 0x55627a, .8, .0)
mat("U_Kabel", 0x12202e, .5, .2, 0x3ee0d2, .6)
mat("U_KabelB", 0x12202e, .5, .2, 0x4d93ff, .5)
mat("U_Haupt", 0x1a1220, .45, .2, 0xb9a8ff, .55)
mat("U_Muffe", 0x34465f, .35, .7)
X0, X1, Z0, Z1 = -17, 17, -8.6, 3.0
P = Kit(coll, "Bodenplatte", "Platte_")
P.bt("Platte", "U_Platte").box((0, -.22, (Z0 + Z1) / 2), (X1 - X0, .44, Z1 - Z0))
P.finish()
E = Kit(coll, "Erde", "Erde_")
E.bt("Erde", "U_Erde").box((0, -2.6, (Z0 + Z1) / 2), (X1 - X0, 4.3, Z1 - Z0))
E.finish()
N = Kit(coll, "Kabelnetz", "Netz_")
# Kabelkanal unter dem Förderband
for z in (-1.55, -.35):
    N.bt("Kanal", "U_Kanal").box((0, -1.0, z), (X1 - X0, 1.2, .1))
N.bt("Kanal", "U_Kanal").box((0, -1.62, -.95), (X1 - X0, .08, 1.3))
CAB = [(-1.25, -1.3), (-1.25, -1.05), (-1.3, -.8), (-1.5, -1.2), (-1.5, -.7)]
for k, (y, z) in enumerate(CAB):
    N.bt("Kabel" if k % 2 == 0 else "KabelB", "U_Kabel" if k % 2 == 0 else "U_KabelB", smooth=True).cyl((0, y, z), .07, .07, X1 - X0, 12, 'x')
for x in (-9, -1, 6.5):
    N.bt("Muffe", "U_Muffe", smooth=True).cyl((x, -1.3, -1.05), .22, .22, .8, 16, 'x')
# Abgänge nach oben: Schaltschrank, Maschinen, Roboter, Bandantrieb
def riser(name, pts):
    N.bt(name, "U_Kabel", smooth=True).tube(catmull(pts, 30), .06, 8)
riser("Abgang", [(-12.5, -1.25, -1.0), (-12.5, -1.1, -4), (-12.5, -.9, -6.4), (-12.5, .1, -6.6)])
riser("Abgang", [(-7.5, -1.25, -1.1), (-7.5, -1.0, -3), (-7.5, .1, -3.9)])
riser("Abgang", [(4.5, -1.25, -1.1), (4.5, -1.0, -3), (4.5, .1, -3.9)])
riser("Abgang", [(-2.2, -1.25, -1.2), (-2.2, -.8, -1.5), (-2.2, .1, -1.6)])
riser("Abgang", [(12, -1.25, -.9), (12, -.6, -.6), (12, .1, -.5)])
# Hauptkabel von außen, tiefer im Boden
N.bt("Haupt", "U_Haupt", smooth=True).tube(catmull([(-17.5, -3.4, -5.5), (-14, -3.3, -4), (-13.6, -2.2, -2.2), (-13.4, -1.3, -1.0)], 40), .14, 12)
N.bt("Haupt", "U_Haupt", smooth=True).cyl((0, -3.4, -5.5), .1, .1, X1 - X0, 12, 'x')
N.finish()
print("Untergrund gebaut:", len(coll.objects))
