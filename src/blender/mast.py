# QRS.AI – Station 02, Variante A: Hochspannungs-Gittermast (Donaumast), Kabelendverschluss, Hauptkabel und Netzstation.
# „Mast“ steht im Ursprung (wird auf der Webseite mehrfach geklont); „Anlage“ liegt in Szenen-Koordinaten (Mast bei z = -14).
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
coll = new_collection("QRS_Mast")
mat("M_Stahl", 0x6a7d9c, .45, .85)
mat("M_StahlDunkel", 0x2c3a52, .5, .7)
mat("M_Glas", 0x2f7f72, .15, .1, 0x3ee0d2, .25)
mat("M_Porzellan", 0x8a5a30, .3, .05)
mat("M_Beton", 0x1e2939, .9, .0)
mat("M_Kabel", 0x0b0e15, .6, .0)
mat("M_Station", 0x2b4670, .45, .4)
mat("M_StationDach", 0x16243c, .6, .3)
mat("M_Warn", 0xa27b14, .4, .2)
mat("M_Lampe", 0xffcf86, .3, .0, 0xffcf86, 3.0)
mat("M_Kupfer", 0xb87333, .3, .9)

def hw(y):
    return 2.2 + (.75 - 2.2) * y / 10 if y <= 10 else .75 + (.55 - .75) * (y - 10) / 8.5
M = Kit(coll, "Mast", "Mast_")
L = M.bt("Stahl", "M_Stahl")
lv = [0, 2.5, 5, 7.5, 10, 12, 14, 16, 18.5]
C4 = [(1, 1), (1, -1), (-1, -1), (-1, 1)]
for i in range(len(lv) - 1):
    y0, y1 = lv[i], lv[i + 1]; h0, h1 = hw(y0), hw(y1)
    for sx, sz in C4:
        L.beam((sx * h0, y0, sz * h0), (sx * h1, y1, sz * h1), .16)
    for k in range(4):
        (ax, az), (bx, bz) = C4[k], C4[(k + 1) % 4]
        L.beam((ax * h1, y1, az * h1), (bx * h1, y1, bz * h1), .07)
        L.beam((ax * h0, y0, az * h0), (bx * h1, y1, bz * h1), .05)
        L.beam((bx * h0, y0, bz * h0), (ax * h1, y1, az * h1), .05)
def arm(y, span, top):
    for s in (-1, 1):
        tip = (s * span, y, 0)
        for z in (-.55, .55):
            L.beam((s * .7, y, z), tip, .1)
        L.beam((s * .65, top, 0), (s * span, y + .12, 0), .1)
        n = 5
        for k in range(1, n + 1):
            t = k / (n + 1); x = s * (.7 + (span - .7) * t); yt = top + (y + .12 - top) * t; zw = .55 * (1 - t)
            for z in (-zw, zw):
                L.beam((x, y, z), (x, yt, 0), .05)
            L.beam((x, y, -zw), (x, y, zw), .05)
arm(11, 6.3, 12.4); arm(14, 4.7, 15.2)
L.beam((0, 18.5, 0), (0, 19.4, 0), .12)
for s in (-1, 1):
    L.beam((s * .55, 18.5, 0), (0, 19.4, 0), .08)
def string(x, y, n=9):
    M.bt("Stahl", "M_Stahl").beam((x, y, 0), (x, y - 1.85, 0), .035)
    for k in range(n):
        M.bt("Glas", "M_Glas", smooth=True).cyl((x, y - .25 - k * .17, 0), .17, .17, .045, 20)
    M.bt("Stahl", "M_Stahl").cyl((x, y - 1.85, 0), .07, .07, .1, 10)
for x in (-6.0, -3.6, 3.6, 6.0):
    string(x, 11)
for x in (-4.4, 4.4):
    string(x, 14)
for sx, sz in C4:
    M.bt("Beton", "M_Beton", .03).box((sx * 2.2, .2, sz * 2.2), (.9, .4, .9))
M.finish()

# ---------- Kabelendverschluss, Hauptkabel, Netzstation (Szenen-Koordinaten) ----------
A = Kit(coll, "Anlage", "Anlage_")
EX, EZ = 6.0, -10.5
A.bt("Beton", "M_Beton", .03).box((EX, .06, EZ), (4.2, .12, 2.2))
for x in (EX - 1.7, EX + 1.7):
    for z in (EZ - .45, EZ + .45):
        A.bt("Gestell", "M_StahlDunkel").beam((x, 0, z), (x, 4, z), .14)
A.bt("Gestell", "M_StahlDunkel", .01).box((EX, 4.05, EZ), (3.8, .16, 1.2))
for x in (EX - 1.7, EX + 1.7):
    A.bt("Gestell", "M_StahlDunkel").beam((x, .4, EZ - .45), (x, 3.6, EZ + .45), .06)
for k, x in enumerate((EX - 1, EX, EX + 1)):
    A.bt("Porzellan", "M_Porzellan", smooth=True).cyl((x, 4.5, EZ), .2, .2, .7, 20)
    for j in range(7):
        A.bt("Porzellan", "M_Porzellan", smooth=True).cyl((x, 4.95 + j * .16, EZ), .28, .2, .07, 20)
    A.bt("Kupfer", "M_Kupfer", smooth=True).cyl((x, 6.15, EZ), .07, .07, .25, 12)
    A.bt("Kabel", "M_Kabel", smooth=True).tube(catmull([(x, 4.15, EZ), (x, 3.0, EZ + .35), (x * .3 + EX * .7, 1.0, EZ + .7), (EX, .32, EZ + 1.2)], 30), .09, 10)
MAIN = [(EX, .32, EZ + 1.2), (5.6, .32, -6), (4.2, .34, -2), (2.4, .34, 1.4), (0, .34, 3.6), (-3, .34, 5), (-8, .34, 6.2), (-11.2, .34, 6.5)]
A.bt("Kabel", "M_Kabel", smooth=True).tube(catmull(MAIN, 160), .2, 16)
for t in range(0, 160, 16):
    p = catmull(MAIN, 160)[t]
    A.bt("Beton", "M_Beton", .01).box((p.x, .08, p.z), (.5, .16, .5))
# Netzstation
SX, SZ = -13.2, 6.5
A.bt("Station", "M_Station", .03).box((SX, 1.3, SZ), (3.6, 2.6, 2.4))
A.bt("Dach", "M_StationDach", .03).box((SX, 2.68, SZ), (3.9, .16, 2.7))
for x in (SX - .9, SX + .9):
    A.bt("Dach", "M_StationDach", .01).box((x, 1.15, SZ + 1.215), (1.3, 2.1, .03))
    for k in range(5):
        A.bt("Dach", "M_StationDach").box((x, 2.0 + k * .07 - .3, SZ + 1.235), (.9, .025, .01))
A.bt("Warn", "M_Warn").quad((SX + .9, 1.6, SZ + 1.24), .3, .26, 'z')
A.bt("Lampe", "M_Lampe").box((SX, 2.42, SZ + 1.25), (.5, .08, .06))
A.finish()
print("Mast gebaut:", len(coll.objects))
