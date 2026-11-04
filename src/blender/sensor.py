# QRS.AI – aufklappbarer Stromsensor (Klappwandler). Einheitsgröße: Innenradius 1, Achse = X (das Kabel läuft entlang X).
# Zwei Hälften mit Scharnier oben bei (0, 1.32, 0): „Sensor_Vorne“ (z > 0) und „Sensor_Hinten“ (z < 0); auf der Webseite klappen sie auf und zu.
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *
coll = new_collection("QRS_Sensor")
mat("Q_Gehaeuse", 0x1d2f4d, .35, .45, coat=.6)
mat("Q_Kern", 0x2a3f62, .3, .6)
mat("Q_Glow", 0x0d3b38, .3, .1, 0x3ee0d2, 2.2)
mat("Q_LED", 0x0d3b38, .2, .0, 0x3ee0d2, 4.0)
mat("Q_Schild", 0x0b1626, .3, .2, 0xe6fffb, .8)
mat("Q_Kabel", 0x0b0e15, .65, .0)
mat("Q_Stahl", 0x8ea4c4, .25, .9)
for name, a0, a1 in (("Vorne", .06, math.pi - .02), ("Hinten", math.pi + .02, 2 * math.pi - .06)):
    K = Kit(coll, "Sensor_" + name, name + "_")
    K.bt("Kern", "Q_Kern", .01).arcbox((0, 0, 0), 1.0, 1.32, .56, a0, a1, 36)
    K.bt("Glow", "Q_Glow").arcbox((0, 0, 0), 1.322, 1.36, .16, a0 + .05, a1 - .05, 36)
    zz = 1 if name == "Vorne" else -1
    K.bt("Kern", "Q_Kern", .01).box((0, -1.33, zz * .16), (.5, .14, .26))
    K.finish()
H = Kit(coll, "Sensor_Gehaeuse", "Gehaeuse_")
H.bt("Gehaeuse", "Q_Gehaeuse", .04).box((0, 1.55, 0), (.72, .46, .9))
H.bt("Stahl", "Q_Stahl", smooth=True).cyl((0, 1.32, 0), .07, .07, .74, 16, 'x')
H.bt("Schild", "Q_Schild").quad((0, 1.62, .452), .5, .18, 'z')
H.single("LED", "Q_LED", lambda b: b.cyl((.22, 1.42, .455), .045, .045, .02, 16, 'z'))
H.bt("Kabel", "Q_Kabel", smooth=True).tube(catmull([(-.36, 1.6, 0), (-.7, 1.62, 0), (-1.1, 1.9, 0), (-1.6, 2.4, .1)], 30), .06, 10)
H.finish()
print("Sensor gebaut:", len(coll.objects))
