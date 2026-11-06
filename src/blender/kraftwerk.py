# QRS.AI – Station 02, Vorschlag B: Kraftwerk als Energiequelle (statt Windpark) – zwei Kühltürme, Kesselhaus,
# Maschinenhaus, Schornstein mit Warnlicht. Steht weit hinten rechts; die Webseite lässt Dampf aus den Kühltürmen steigen.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Kraftwerk")
mat("K_Beton", 0x8a909a, .85, 0)
mat("K_BetonDunkel", 0x4d5562, .85, 0)
mat("K_Halle", 0x5a6a80, .6, .3)
mat("K_Rot", 0x9a2a2a, .6, .1)
mat("K_Weiss", 0xc8ccd2, .6, .1)
mat("K_Fenster", 0x2a2418, .3, .1, 0xffc98a, 1.8)
mat("K_Licht", 0x3a0b10, .3, .1, 0xff3344, 3.5)

K = Kit(coll, "Kraftwerk", "KW_")
def turm(x, z, H=32.0, rb=11.0, rt=7.6, rw=6.9, hw=24.0):
    prof = []
    for i in range(25):
        h = H * i / 24
        a = (h - hw) / (hw / math.sqrt((rb / rw) ** 2 - 1))
        prof.append((rw * math.sqrt(1 + a * a) if h <= hw else rw + (rt - rw) * (h - hw) / (H - hw), h))
    K.bt("Turm", "K_Beton", smooth=True).lathe((x, 2.0, z), prof, 48)
    K.bt("Turm", "K_Beton", smooth=True).lathe((x, 2.0, z), [(r - .35, h) for r, h in reversed(prof)], 48)
    for i in range(24):
        an = i / 24 * 2 * math.pi
        K.bt("Stuetzen", "K_BetonDunkel").beam((x + rb * math.cos(an), 0, z + rb * math.sin(an)), (x + rb * math.cos(an + .13), 2.05, z + rb * math.sin(an + .13)), .35)
    K.bt("Rand", "K_BetonDunkel", smooth=True).torus((x, 2.0 + H, z), rt, .25, 'y', 48, 6)
turm(42.0, -62.0); turm(66.0, -50.0)
# Kesselhaus, Maschinenhaus, Schornstein
K.bt("Halle", "K_Halle", bevel=.1).box((50, 7, -30), (30, 14, 12))
K.bt("Halle", "K_Halle", bevel=.1).box((40, 15, -36), (12, 30, 12))
for r in range(3):
    for c in range(9):
        if (r + c) % 4: K.bt("Fenster", "K_Fenster").box((37 + c * 3.2, 3.5 + r * 3.5, -23.95), (1.6, 1.2, .1))
for r in range(6):
    for c in range(3):
        if (r * 3 + c) % 3: K.bt("Fenster", "K_Fenster").box((36.5 + c * 3.2, 6 + r * 3.8, -29.95), (1.4, 1.4, .1))
for k in range(12):
    K.bt("Schornstein", "K_Rot" if k % 2 else "K_Weiss", smooth=True).cyl((58, 30 + k * 4 + 2, -38), 2.2 - k * .05, 2.2 - (k + 1) * .05, 4, 24, 'y')
K.bt("Schornstein", "K_Weiss", smooth=True).cyl((58, 14, -38), 2.6, 2.3, 28, 24, 'y')
K.single("Licht", "K_Licht", lambda b: b.box((58, 78.4, -38), (1.2, .8, 1.2)))
K.finish()
