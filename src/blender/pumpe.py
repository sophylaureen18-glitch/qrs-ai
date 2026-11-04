# QRS.AI – Station 04/05: Industrie-Kreiselpumpe mit Elektromotor (Blender-Modell für die Webseite).
# Maße und Lage passen zur Szene (Motorachse auf y = .95, Rohrverläufe = Strömungslinien der Webseite).
# Das Lager (bei x = .55) bleibt auf der Webseite ein eigenes Teil, weil es in Station 05 herausgehoben wird.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Pumpe")
K = Kit(coll)
mat("P_Motor", 0x1f4a86, .42, .35, coat=.3)
mat("P_MotorDunkel", 0x15294a, .5, .45)
mat("P_Guss", 0x2b3c56, .55, .55)
mat("P_Rohr", 0x3a5880, .3, .8)
mat("P_Stahl", 0x7a8fb0, .28, .9)
mat("P_Rahmen", 0x1b2b45, .5, .6)
mat("P_Beton", 0x1e2939, .9, .0)
mat("P_Gelb", 0xa27b14, .45, .25)
mat("P_Kabel", 0x0b0e15, .7, .0)
mat("P_Gummi", 0x07090e, .85, .0)
mat("P_Schild", 0xa9bcd8, .35, .7, 0xa9bcd8, .15)
mat("P_Sensor", 0x0d3b38, .4, .2, 0x3ee0d2, 3.0)
mat("P_Glas", 0xdfe9ff, .15, .0, 0xdfe9ff, .35)
mat("P_Rot", 0x7a1d26, .4, .3)
AY = .95  # Wellenachse

# ---------- Fundament und Grundrahmen ----------
K.bt("Beton", "P_Beton", .02).box((.2, .06, 0), (5.6, .12, 2.0))
for z in (-.66, .66):
    K.bt("Rahmen", "P_Rahmen", .01).box((.2, .22, z), (5.0, .2, .05))
    for y in (.135, .315):
        K.bt("Rahmen", "P_Rahmen", .01).box((.2, y, z), (5.0, .03, .26))
for x in (-2.15, -.62, .95, 2.45):
    K.bt("Rahmen", "P_Rahmen", .01).box((x, .22, 0), (.14, .2, 1.32))
K.bt("Rahmen", "P_Rahmen", .01).box((-1.1, .34, 0), (1.9, .03, 1.1))
for x in (-2.3, -.62, .95, 2.6):
    for z in (-.66, .66):
        K.bt("Stahl", "P_Stahl").cyl((x, .36, z), .05, .05, .05, 6)
        K.bt("Stahl", "P_Stahl").cyl((x, .4, z), .022, .022, .06, 8)

# ---------- Elektromotor ----------
K.bt("Motor", "P_Motor", smooth=True).cyl((-1.1, AY, 0), .56, .56, 1.7, 48, 'x')
for k in range(28):
    a = k / 28 * 2 * math.pi
    if math.sin(a) < -.72: continue  # unten sitzen die Füße
    K.bt("MotorRippen", "P_Motor", .004).box((-1.12, AY + math.sin(a) * .62, math.cos(a) * .62), (1.5, .13, .022), rx=math.pi / 2 - a)
K.bt("Motor", "P_Motor", smooth=True).cyl((-.2, AY, 0), .6, .5, .12, 48, 'x')
K.bt("Stahl", "P_Stahl", smooth=True).cyl((-.11, AY, 0), .2, .17, .07, 32, 'x')
K.bt("Motor", "P_Motor", smooth=True).cyl((-1.98, AY, 0), .6, .6, .08, 48, 'x')
K.bt("Haube", "P_MotorDunkel", smooth=True).cyl((-2.24, AY, 0), .6, .63, .44, 48, 'x', caps=False)
K.bt("Gummi", "P_Gummi").cyl((-2.44, AY, 0), .58, .58, .01, 40, 'x')
for rr in (.16, .3, .44, .58):
    K.bt("Gitter", "P_Stahl").torus((-2.465, AY, 0), rr, .014, 'x', 48, 6)
for k in range(6):
    a = k / 6 * math.pi
    K.bt("Gitter", "P_Stahl").box((-2.465, AY, 0), (.018, 1.16, .03), rx=a)
for x in (-1.6, -.62):
    for z in (-.38, .38):
        K.bt("MotorFuss", "P_Motor", .01).box((x, .52, z), (.34, .34, .18))
        K.bt("MotorFuss", "P_Motor", .01).box((x, .37, z), (.42, .05, .3))
        K.bt("Stahl", "P_Stahl").cyl((x, .41, z + (.1 if z > 0 else -.1)), .04, .04, .04, 6)
# Klemmenkasten mit Typenschild und Kabel
K.bt("Klemmenkasten", "P_Motor", .015).box((-1.0, 1.62, 0), (.5, .22, .5))
K.bt("Klemmenkasten", "P_Motor", .01).box((-1.0, 1.75, 0), (.54, .05, .54))
for x in (-1.22, -.78):
    for z in (-.22, .22):
        K.bt("Stahl", "P_Stahl").cyl((x, 1.78, z), .018, .018, .02, 6)
K.bt("Schild", "P_Schild").quad((-1.0, 1.62, .253), .3, .13, 'z')
K.bt("Stahl", "P_Stahl").cyl((-1.0, 1.6, .3), .065, .065, .1, 12, 'z')
cab = catmull([(-1.0, 1.6, .33), (-1.0, 1.42, .62), (-1.45, .55, .86), (-2.3, .12, .92), (-3.6, .1, .92)], 80)
K.bt("Kabel", "P_Kabel", smooth=True).tube(cab, .045, 12)
# QRS-Sensor am Motorkabel: hier hört QRS.AI mit
K.bt("SensorGehaeuse", "P_MotorDunkel", .01).box((-2.95, .2, .92), (.16, .2, .26))
K.single("QRS_Sensor", "P_Sensor", lambda b: (b.torus((-2.95, .1, .92), .085, .028, 'x', 32, 8), b.quad((-2.95, .26, 1.052), .09, .04, 'z')))

# ---------- Welle, Kupplung, Kupplungsschutz, Lagerbock ----------
K.bt("Stahl", "P_Stahl", smooth=True).cyl((.45, AY, 0), .065, .065, 1.3, 24, 'x')
for x in (.06, .3):
    K.bt("Stahl", "P_Stahl", smooth=True).cyl((x, AY, 0), .2, .2, .18, 32, 'x')
K.bt("Schutz", "P_Gelb", smooth=True).shell((.14, AY, 0), .32, .56, -.6, math.pi + .6, 'x', 32, .025)
for z in (-.3, .3):
    K.bt("Schutz", "P_Gelb", .01).box((.14, .55, z), (.4, .38, .03))
K.bt("Lagerbock", "P_Guss", .015).box((.55, .44, 0), (.32, .2, .52))
K.bt("Lagerbock", "P_Guss", .01).box((.55, .52, 0), (.24, .05, .4))

# ---------- Spiralgehäuse (Schnecke) ----------
VX = 1.45
vol = K.bt("Spirale", "P_Guss", smooth=True)
steps, ring = 64, 14
rings = []
for i in range(steps + 1):
    u = i / steps; th = .35 + u * 2 * math.pi * .86
    Rr, rr = .34 + .1 * u, .13 + .15 * u
    n = Vector((0, math.cos(th), math.sin(th)))
    C = Vector((VX, AY, 0)) + Rr * n
    rings.append([vol.bm.verts.new(B(*(C + rr * (math.cos(2 * math.pi * j / ring) * n + math.sin(2 * math.pi * j / ring) * Vector((1, 0, 0)))))) for j in range(ring)])
for i in range(steps):
    for j in range(ring):
        vol.bm.faces.new([rings[i][j], rings[i][(j + 1) % ring], rings[i + 1][(j + 1) % ring], rings[i + 1][j]])
vol.bm.faces.new(list(reversed(rings[0]))); vol.bm.faces.new(rings[-1])
K.bt("Guss", "P_Guss", smooth=True).cyl((VX - .2, AY, 0), .5, .5, .14, 48, 'x')
K.bt("Guss", "P_Guss", smooth=True).cyl((VX + .3, AY, 0), .44, .27, .32, 48, 'x')
K.bt("Guss", "P_Guss", smooth=True).cyl((VX, 1.42, 0), .2, .2, .36, 32, 'y')
K.bt("Guss", "P_Guss", .015).box((VX, .58, 0), (.38, .5, .5))
bolt_ring(K.bt("Stahl", "P_Stahl"), (VX - .12, AY, 0), .47, 12, 'x', .026, .06)
# Druckstutzen-Flansch
K.bt("Flansch", "P_Stahl", smooth=True).cyl((VX, 1.6, 0), .3, .3, .06, 40, 'y')
bolt_ring(K.bt("Stahl", "P_Stahl"), (VX, 1.6, 0), .25, 8, 'y', .025, .1)

# ---------- Saugleitung mit Schieber ----------
K.bt("Rohr", "P_Rohr", smooth=True).tube([(2.0, AY, 0), (5.7, AY, 0)], .24, 32)
for x in (2.12, 2.95, 3.65, 4.15):
    K.bt("Flansch", "P_Stahl", smooth=True).cyl((x, AY, 0), .34, .34, .06, 40, 'x')
    bolt_ring(K.bt("Stahl", "P_Stahl"), (x, AY, 0), .29, 8, 'x', .025, .1)
K.bt("Armatur", "P_Guss", smooth=True).cyl((3.9, AY, 0), .32, .32, .44, 40, 'x')
K.bt("Armatur", "P_Guss", smooth=True).cyl((3.9, 1.45, 0), .14, .1, .5, 24, 'y')
K.bt("Stahl", "P_Stahl", smooth=True).cyl((3.9, 1.85, 0), .035, .035, .3, 12, 'y')
K.bt("Handrad", "P_Rot", smooth=True).torus((3.9, 1.98, 0), .26, .03, 'y', 40, 8)
for k in range(4):
    K.bt("Handrad", "P_Rot").box((3.9, 1.98, 0), (.5, .03, .03), ry=k * math.pi / 4)
for x in (4.9,):
    K.bt("Stuetze", "P_Rahmen", .01).box((x, .42, 0), (.12, .6, .12))
    K.bt("Stuetze", "P_Rahmen", .01).box((x, .72, 0), (.22, .04, .46))
    K.bt("Stuetze", "P_Rahmen", .01).box((x, .13, 0), (.42, .02, .42))

# ---------- Druckleitung (gleiche Bahn wie die Strömungslinie) mit Manometer und Absperrklappe ----------
dp = catmull([(1.45, 1.6, 0), (1.45, 2.2, 0), (1.6, 2.6, -1), (1.6, 2.6, -4)], 90)
K.bt("Rohr", "P_Rohr", smooth=True).tube(dp, .2, 32)
K.bt("Flansch", "P_Stahl", smooth=True).cyl((1.6, 2.6, -2.35), .3, .3, .06, 40, 'z')
K.bt("Flansch", "P_Stahl", smooth=True).cyl((1.6, 2.6, -2.85), .3, .3, .06, 40, 'z')
bolt_ring(K.bt("Stahl", "P_Stahl"), (1.6, 2.6, -2.35), .25, 8, 'z', .022, .1)
bolt_ring(K.bt("Stahl", "P_Stahl"), (1.6, 2.6, -2.85), .25, 8, 'z', .022, .1)
K.bt("Armatur", "P_Guss", smooth=True).cyl((1.6, 2.6, -2.6), .27, .27, .42, 40, 'z')
K.bt("Armatur", "P_Guss", .01).box((1.6, 3.0, -2.6), (.22, .26, .22))
K.bt("Handrad", "P_Rot", .005).box((1.6, 3.2, -2.6), (.5, .05, .08))
K.bt("Stahl", "P_Stahl", smooth=True).cyl((1.75, 2.0, 0), .03, .03, .2, 10, 'x')
K.bt("Manometer", "P_Stahl", smooth=True).cyl((1.86, 2.08, 0), .11, .11, .05, 32, 'x')
K.bt("Glas", "P_Glas").cyl((1.89, 2.08, 0), .09, .09, .01, 32, 'x')
K.bt("Stuetze", "P_Rahmen", .01).box((1.6, 1.2, -3.5), (.14, 2.2, .14))
K.bt("Stuetze", "P_Rahmen", .01).box((1.6, 2.36, -3.5), (.5, .06, .2))
K.bt("Stuetze", "P_Rahmen", .01).box((1.6, .02, -3.5), (.5, .04, .5))

K.finish()
print("Pumpe gebaut:", len(coll.objects), "Objekte")
