# QRS.AI – Station 02, Variante B: Makro – abisoliertes Mittelspannungskabel auf einer Kabelpritsche.
# Kabelachse entlang X auf y = 1.2, z = 0; Schnittkante bei x = 0, das Kabel läuft nach +X weiter.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
coll = new_collection("QRS_Kabel")
mat("K_Mantel", 0x5a1d24, .45, .1, coat=.6)
mat("K_Isolierung", 0xb9c6d6, .35, .0)
mat("K_Leitschicht", 0x0b0e15, .6, .0)
mat("K_Kupfer", 0xb87333, .25, .95, 0xff9a4d, .18)
mat("K_Schirm", 0xc98a4b, .3, .9)
mat("K_Pritsche", 0x5d6f8c, .4, .8)
Y = 1.2
K = Kit(coll, "Kabel", "Kabel_")
K.bt("Mantel", "K_Mantel", smooth=True).cyl((15, Y, 0), .55, .55, 30, 64, 'x')
K.bt("Leitschicht", "K_Leitschicht", smooth=True).cyl((-.06, Y, 0), .445, .445, .12, 48, 'x')
K.bt("Isolierung", "K_Isolierung", smooth=True).cyl((-.33, Y, 0), .42, .42, .54, 48, 'x')
K.bt("Isolierung", "K_Isolierung", smooth=True).cyl((-.64, Y, 0), .42, .32, .08, 48, 'x')
for k in range(28):
    a = 2 * math.pi * k / 28
    pts = [(0.02, Y + .47 * math.cos(a), .47 * math.sin(a)), (-.12, Y + .5 * math.cos(a + .05), .5 * math.sin(a + .05)), (-.3, Y + .62 * math.cos(a + .1), .62 * math.sin(a + .1))]
    K.bt("Schirm", "K_Schirm", smooth=True).tube(pts, .016, 6)
strands = [(0, 0)] + [(.105, 2 * math.pi * k / 6) for k in range(6)] + [(.205, 2 * math.pi * k / 12 + .26) for k in range(12)]
for rho, phi in strands:
    pts = []
    for i in range(13):
        x = -.6 - .5 * i / 12; ph = phi + (x + .6) * 1.4; fan = 1 + max(0, (-1.0 - x)) * 0
        pts.append((x, Y + rho * math.cos(ph) * fan, rho * math.sin(ph) * fan))
    K.bt("Kupfer", "K_Kupfer", smooth=True).tube(pts, .052, 10)
# Kabelpritsche (Leiterform)
for z in (-.75, .75):
    K.bt("Pritsche", "K_Pritsche", .01).box((14, .5, z), (32, .3, .05))
    K.bt("Pritsche", "K_Pritsche", .01).box((14, .37, z * .97), (32, .04, .12))
for i in range(32):
    K.bt("Pritsche", "K_Pritsche", .005).box((-1.5 + i, .42, 0), (.06, .05, 1.5))
for i in range(0, 32, 6):
    for z in (-.75, .75):
        K.bt("Pritsche", "K_Pritsche").beam((-1.5 + i, 0, z), (-1.5 + i, .35, z), .08)
K.finish()
print("Kabel gebaut:", len(coll.objects))
