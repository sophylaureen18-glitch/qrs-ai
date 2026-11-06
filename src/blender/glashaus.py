# QRS.AI – Station 03 „Das Nervensystem“: gläsernes Gebäude um das Nervennetz (Blender-Modell).
# Drei Geschosse mit einem runden Atrium (Radius 12,2), durch das das Netz nach oben wächst; Galerien rundherum
# mit Arbeitsplätzen und Leuchten, Stützen und Fassadenpfosten. Glas wird auf der Webseite durchsichtig gemacht
# (Materialien „G_Glas“, „G_Fassade“), Kanten leuchten („G_Kante“). Bildschirme „Schirm_*“ flackern leicht.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Glashaus")
HW, RA, FL = 16.0, 12.2, [4.2, 8.4]        # halbe Gebäudebreite, Atrium-Radius, Geschossdecken
TOP = 12.6
mat("G_Glas", 0x1c2c4c, .1, .2, 0x3a5aa0, .15)
mat("G_Fassade", 0x16243e, .05, .3)
mat("G_Kante", 0x0b2030, .3, .1, 0x7fe9ff, .9)
mat("G_KanteLila", 0x1a1030, .3, .1, 0xa48cff, .55)
mat("G_Stahl", 0x2a3550, .4, .6)
mat("G_Pfosten", 0x253049, .45, .6)
mat("G_Tisch", 0x5a6478, .5, .2)
mat("G_Stuhl", 0x2c5596, .5, .2)
mat("G_Schirm", 0x081422, .3, .2, 0x3a7ab8, 1.6)
mat("G_Licht", 0x404a58, .3, .1, 0xfff1d6, 1.8)
mat("G_Pflanze", 0x1d4a34, .8, 0)
mat("G_Topf", 0x4a4f5a, .7, .1)

K = Kit(coll, "Glashaus", "GH_")

def sq(a):
    c, s = math.cos(a), math.sin(a); k = HW / max(abs(c), abs(s)); return c * k, s * k

def decke(b, y0, y1, N=128):
    """quadratische Platte mit rundem Loch (Atrium)"""
    bm = b.bm; rings = []
    for y in (y0, y1):
        inn, out = [], []
        for i in range(N):
            a = i / N * 2 * math.pi
            inn.append(bm.verts.new(B(RA * math.cos(a), y, RA * math.sin(a))))
            ox, oz = sq(a); out.append(bm.verts.new(B(ox, y, oz)))
        rings.append((inn, out))
    (i0, o0), (i1, o1) = rings
    for i in range(N):
        j = (i + 1) % N
        bm.faces.new((i1[i], i1[j], o1[j], o1[i]))      # oben
        bm.faces.new((i0[j], i0[i], o0[i], o0[j]))      # unten
        bm.faces.new((i0[i], i0[j], i1[j], i1[i]))      # Atriumrand
        bm.faces.new((o0[j], o0[i], o1[i], o1[j]))      # Außenkante

gl = K.bt("Decken", "G_Glas")
for y in FL: decke(gl, y - .18, y)
ka, kl = K.bt("Kante", "G_Kante", smooth=True), K.bt("KanteLila", "G_KanteLila")
for y in FL + [TOP]:
    if y != TOP: ka.torus((0, y + .01, 0), RA, .04, 'y', 128, 6)
    for s_ in (-1, 1):
        kl.box((0, y + .02, s_ * HW), (2 * HW, .06, .06)); kl.box((s_ * HW, y + .02, 0), (.06, .06, 2 * HW))
for s_ in (-1, 1):
    kl.box((0, .03, s_ * HW), (2 * HW, .06, .06)); kl.box((s_ * HW, .03, 0), (.06, .06, 2 * HW))
# Stützen und Fassadenpfosten
st, pf = K.bt("Stuetzen", "G_Stahl", smooth=True), K.bt("Pfosten", "G_Pfosten")
for x in (-HW, -HW / 2, 0, HW / 2, HW):
    for z in (-HW, -HW / 2, 0, HW / 2, HW):
        if abs(x) == HW or abs(z) == HW: st.cyl((x, TOP / 2, z), .14, .14, TOP, 12, 'y')
for k in range(1, 16):
    t = -HW + k * 2.0
    for s_ in (-1, 1):
        pf.box((t, TOP / 2, s_ * HW), (.05, TOP, .05)); pf.box((s_ * HW, TOP / 2, t), (.05, TOP, .05))
fa = K.bt("Fassade", "G_Fassade")
for s_ in (-1, 1):
    fa.box((0, TOP / 2, s_ * HW), (2 * HW, TOP, .03)); fa.box((s_ * HW, TOP / 2, 0), (.03, TOP, 2 * HW))
# Dachrahmen: Atrium-Ring als Lichtband
ka.torus((0, TOP, 0), RA, .06, 'y', 128, 6)
for i in range(16):
    a = i / 16 * 2 * math.pi; ox, oz = sq(a)
    st.beam((RA * math.cos(a), TOP, RA * math.sin(a)), (ox, TOP, oz), .07)

# Galerien: Arbeitsplätze, Leuchten unter den Decken, Pflanzen
def platz(cx, y, cz, a):
    c, s = math.cos(a), math.sin(a)
    def P(u, v, h): return (cx + u * c - v * s, y + h, cz + u * s + v * c)
    tb = K.bt("Tisch", "G_Tisch")
    tb.box(P(0, 0, .74), (1.5, .05, .75), ry=-a)
    for u in (-.68, .68): tb.box(P(u, 0, .37), (.05, .72, .65), ry=-a)
    K.bt("Stuhl", "G_Stuhl", bevel=.02).box(P(0, .62, .46), (.48, .07, .48), ry=-a)
    K.bt("Stuhl", "G_Stuhl", bevel=.02).box(P(0, .86, .78), (.48, .5, .06), ry=-a)
    K.bt("Monitor", "G_Stahl").box(P(0, -.22, 1.05), (.72, .42, .04), ry=-a)
    return P(0, -.19, 1.05), a
schirme = []
for f, y in enumerate(FL):
    for i in range(10):
        a = (i + .5 + f * .5) / 10 * 2 * math.pi
        rr = (RA + HW) / 2 + .5
        cx, cz = rr * math.cos(a), rr * math.sin(a)
        if max(abs(cx), abs(cz)) > HW - 1.2: rr -= 1.2; cx, cz = rr * math.cos(a), rr * math.sin(a)
        schirme.append(platz(cx, y, cz, a - math.pi / 2))
    for i in range(12):
        a = i / 12 * 2 * math.pi; rr = (RA + HW) / 2
        K.bt("Licht", "G_Licht").box((rr * math.cos(a), y - .2, rr * math.sin(a)), (1.4, .03, .2), ry=-a - math.pi / 2)
    for i in range(4):
        a = i / 4 * 2 * math.pi + .785; d = HW - 1.0
        K.bt("Topf", "G_Topf", smooth=True).cyl((d * math.cos(a) * 1.0, y + .25, d * math.sin(a)), .28, .22, .5, 16, 'y')
        K.bt("Pflanze", "G_Pflanze", smooth=True).cyl((d * math.cos(a), y + .95, d * math.sin(a)), .05, .5, 1.0, 10, 'y')
for n, (p, a) in enumerate(schirme):
    K.single(f"Schirm_{n}", "G_Schirm", lambda b, p=p, a=a: b.box(p, (.64, .34, .01), ry=-a))
K.finish()
