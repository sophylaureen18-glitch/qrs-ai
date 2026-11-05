# QRS.AI – Station 06 Variante A „Leitwarte“: Kontrollraum mit Videowand, Pult, Monitoren und Stühlen (Blender-Modell).
# Bildschirmflächen setzt die Webseite selbst ein: Leere „Videowand“ und „Monitor_0…5“ geben Lage und Drehung vor
# (Bildschirm = Ebene im lokalen Ursprung, Blickrichtung +Z).
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Leitwarte")
mat("L_Boden", 0x101a2b, .42, .35, coat=.4)
mat("L_Fuge", 0x070d18, .7, .2)
mat("L_Wand", 0x162238, .8, .1)
mat("L_Holz", 0x4a3426, .55, .05)
mat("L_Decke", 0x0c1424, .8, .1)
mat("L_Licht", 0x203040, .5, .1, 0xcfe6ff, 2.0)
mat("L_LED", 0x0b3b38, .3, .1, 0x3ee0d2, 3.0)
mat("L_Rahmen", 0x05080e, .4, .5)
mat("L_Tisch", 0x22324d, .3, .4, coat=.6)
mat("L_TischFront", 0x121c2e, .5, .3)
mat("L_Monitor", 0x0a0f18, .35, .6)
mat("L_Stuhl", 0x1b2436, .6, .2)
mat("L_Chrom", 0x8ea4c4, .25, .9)

def place(K, x, y, z, ry=0.0, rx=0.0):
    K.root.matrix_world = Matrix.Translation(B(x, y, z)) @ rot(rx, ry, 0)

# ---------- Raum ----------
R = Kit(coll, "Raum", "Raum_")
R.bt("Boden", "L_Boden", .0).box((0, -.05, 1), (18, .1, 14))
for k in range(-6, 7):   # Doppelboden-Fugen
    R.bt("Fuge", "L_Fuge").box((k * 1.2, .002, 1), (.025, .006, 14))
for k in range(-5, 7):
    R.bt("Fuge", "L_Fuge").box((0, .002, k * 1.2), (18, .006, .025))
R.bt("Wand", "L_Wand").box((0, 2.5, -6.1), (18, 5, .2))
R.bt("Wand", "L_Wand").box((-9.1, 2.5, 1), (.2, 5, 14))
R.bt("Wand", "L_Wand").box((9.1, 2.5, 1), (.2, 5, 14))
R.bt("Decke", "L_Decke").box((0, 5.05, 1), (18.4, .1, 14.4))
for x in (-4.5, 0, 4.5):   # Lichtbänder an der Decke
    R.bt("Licht", "L_Licht").box((x, 4.98, 1.5), (.35, .04, 9))
# Akustik-Lamellen aus Holz links und rechts der Videowand
for side in (-1, 1):
    for k in range(13):
        x = side * (6.0 + k * .24)
        R.bt("Holz", "L_Holz", .005).box((x, 2.45, -5.96), (.12, 4.4, .09))
# senkrechte Lichtleisten an den Seitenwänden
for side in (-1, 1):
    for z in (-3, 1, 5):
        R.bt("LED", "L_LED").box((side * 8.98, 2.4, z), (.03, 3.6, .05))
R.finish()

# ---------- Videowand: Rahmen und Fugen (Bild kommt von der Webseite) ----------
W = Kit(coll, "Videowand", "Wand_")
place(W, 0, 2.65, -5.94)
W.bt("Rahmen", "L_Rahmen", .02).box((0, 0, -.06), (11.3, 3.95, .12))
for x in (-1.8, 1.8):
    W.bt("Fuge", "L_Rahmen").box((x, 0, .012), (.035, 3.6, .01))
W.bt("Fuge", "L_Rahmen").box((0, 0, .012), (10.8, .035, .01))
W.bt("LED", "L_LED").box((0, -2.0, .0), (11.3, .03, .05))
W.finish()

# ---------- Pult aus drei Segmenten (Bogen), je zwei Monitore ----------
SEG = [(-4.15, 2.2, .42), (0, 1.5, 0), (4.15, 2.2, -.42)]   # x, z, Drehung
mon = 0
for si, (sx, sz, ry) in enumerate(SEG):
    P = Kit(coll, f"Pult_{si}", f"Pult{si}_")
    place(P, sx, 0, sz, ry)
    P.bt("Platte", "L_Tisch", .02).box((0, .78, 0), (4.2, .06, 1.15))
    P.bt("Front", "L_TischFront", .01).box((0, .4, .5), (4.1, .72, .06))
    P.bt("Front", "L_TischFront", .01).box((0, .4, -.45), (4.1, .72, .06))
    P.bt("LED", "L_LED").box((0, .06, .54), (4.0, .025, .02))
    for kx in (-.85, .85):
        P.bt("Tastatur", "L_Monitor", .005).box((kx, .82, .22), (.62, .025, .2))
        P.bt("Fuss", "L_Chrom", .01).box((kx, .83, -.36), (.3, .02, .2))
        P.bt("Fuss", "L_Chrom", .005).box((kx, 1.08, -.4), (.05, .5, .04))
    P.finish()
    for kx in (-.85, .85):
        # Monitor als eigenes Objekt (Leere mit Lage), Bildschirm setzt die Webseite ein
        M = Kit(coll, f"Monitor_{mon}", f"Mon{mon}_")
        a, lz = ry, -.3; cx = sx + math.cos(a) * kx + math.sin(a) * lz; cz = sz - math.sin(a) * kx + math.cos(a) * lz
        place(M, cx, 1.42, cz, ry, -.08)
        M.bt("Gehaeuse", "L_Monitor", .015).box((0, 0, -.03), (1.5, .88, .05))
        M.finish()
        mon += 1

# ---------- zwei Stühle ----------
for ci, (cx, cz, ry) in enumerate([(-1.3, 3.0, .15), (1.4, 3.1, -.2)]):
    S = Kit(coll, f"Stuhl_{ci}", f"Stuhl{ci}_")
    place(S, cx, 0, cz, ry)
    for k in range(5):
        a = k * 2 * math.pi / 5
        S.bt("Chrom", "L_Chrom", .005).beam((0, .08, 0), (math.cos(a) * .34, .05, math.sin(a) * .34), .05, .035)
        S.bt("Chrom", "L_Chrom", smooth=True).cyl((math.cos(a) * .34, .03, math.sin(a) * .34), .035, .035, .05, 10, 'y')
    S.bt("Chrom", "L_Chrom", smooth=True).cyl((0, .28, 0), .03, .03, .4, 12, 'y')
    S.bt("Polster", "L_Stuhl", .04).box((0, .5, 0), (.56, .09, .54))
    S.bt("Polster", "L_Stuhl", .04).box((0, .9, .26), (.52, .62, .08), rx=-.12)
    S.bt("Chrom", "L_Chrom", .005).box((0, .62, .28), (.05, .25, .03))
    S.finish()
print("Leitwarte gebaut:", len(coll.objects), "Objekte")
