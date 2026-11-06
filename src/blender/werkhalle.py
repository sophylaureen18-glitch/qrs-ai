# QRS.AI – Station 04/05: Werkhalle als Hintergrund hinter der Maschinenreihe (Blender-Modell).
# three.js-Koordinaten wie in der Szene: Maschinenreihe entlang X (Lüftung x≈-10, Kompressor -6, Pumpe 0, Ladesäulen 8,5–13,5),
# Rückwand bei z = -7,4. Links Schaltschränke und Behälter, Mitte Rohrbrücke und Sammler der Pumpe,
# rechts der Ladebereich mit Rolltor, Ladeverteiler und Hochregal.
# Bewegliche Teile sind eigene Knoten um ihren Drehpunkt: Wandlaufkran („Kran“, Haken „Kran_Haken“), FTS („AGV“),
# Wandlüfter („Luefter_W0_Rotor“ …). Leuchtpunkte für die Lichtkegel: Empties „Lampe_0“ … (Unterkante Strahler).
import math, sys
sys.path.insert(0, '/tmp/blender')
import importlib, qrs_lib; importlib.reload(qrs_lib)
from qrs_lib import *

coll = new_collection("QRS_Werkhalle")
WZ = -7.4                 # Vorderseite Rückwand
XL, XR = -24.0, 30.0      # Hallenbreite
XS = [-18.0, -12.0, -6.0, 0.0, 6.0, 14.5, 26.0]   # Stützen (keine im Rolltor und im Regal)

# ---------- Materialien ----------
mat("W_Boden", 0x0d131c, .78, .05, coat=.08)
mat("W_Fuge", 0x06090e, .8, 0)
mat("W_Beton", 0x2a3240, .9, 0)
mat("W_Wand", 0x131c2d, .6, .45)
mat("W_Rippe", 0x19253a, .5, .55)
mat("W_Stuetze", 0x233756, .42, .6, coat=.25)
mat("W_Gelb", 0xb58722, .5, .2)
mat("W_Schwarz", 0x0b0f17, .6, .2)
mat("W_Glas", 0x08111f, .1, .2, 0x2a4a8a, .2)
mat("W_Rahmen", 0x18233a, .4, .6)
mat("W_Kranbahn", 0x283a5a, .45, .6)
mat("W_Kran", 0xb06616, .4, .35, coat=.4)
mat("W_Seil", 0x14161b, .6, .5)
mat("W_Haken", 0xcaa63e, .35, .6)
mat("W_Pritsche", 0x5a6780, .35, .8)
mat("W_Kabel", 0x16191f, .6, .1)
mat("W_KabelBlau", 0x1d3c7a, .55, .1)
mat("W_KabelRot", 0x7a2230, .55, .1)
mat("W_RohrIso", 0x6a7a92, .32, .85)
mat("W_RohrGruen", 0x235e43, .45, .3, coat=.3)
mat("W_RohrBlau", 0x244b82, .45, .3, coat=.3)
mat("W_PumpRohr", 0x2b4f86, .35, .6, coat=.3)
mat("W_Schrank", 0x56637a, .45, .25, coat=.2)
mat("W_SchrankDunkel", 0x29334a, .5, .4)
mat("W_Sockel", 0x151b26, .7, .2)
mat("W_Tank", 0x55647c, .36, .5, coat=.4)
mat("W_Regal", 0x22427a, .45, .4)
mat("W_Traverse", 0xa24c1e, .45, .3)
mat("W_Palette", 0x54402a, .75, .05)
mat("W_Karton", 0x6c5538, .85, 0)
mat("W_Kiste", 0x1f5265, .55, .1)
mat("W_KisteGrau", 0x3b4454, .6, .1)
mat("W_Tor", 0x38455a, .45, .5, coat=.3)
mat("W_LadeBucht", 0x0c2418, .85, 0, 0x34e07a, .045)
mat("W_Weiss", 0x8a94a4, .7, 0)
mat("W_BuchtLinie", 0x4a5a58, .8, 0)
mat("W_Rot", 0xb3262f, .45, .2, coat=.4)
mat("W_Gummi", 0x0d0f13, .85, 0)
# Leuchten
mat("W_Lampe", 0x404a58, .3, .1, 0xfff1d6, 1.4)
mat("W_LED_G", 0x0b3a1e, .3, .1, 0x34e07a, 2.6)
mat("W_LED_A", 0x3a2a0b, .3, .1, 0xffb347, 2.6)
mat("W_QRS", 0x0b3b38, .3, .1, 0x3ee0d2, 2.6)
mat("W_Schild", 0x0b2a1a, .4, .1, 0x34e07a, .45)
mat("W_Blitz", 0x203a10, .3, .1, 0xd6ff8a, 2.0)
mat("W_Rundum", 0x3a240b, .3, .1, 0xffa21a, 3.2)
mat("W_Display", 0x081422, .3, .2, 0x3a7ab8, 1.0)
mat("W_Notaus", 0x0b2a1a, .4, .1, 0x34e07a, 1.8)

def place_root(o, x=0.0, y=0.0, z=0.0, ry=0.0, rx=0.0):
    o.matrix_basis = Matrix.Translation(B(x, y, z)) @ rot(rx, ry, 0)

def marker(parent, name, x, y, z):
    e = bpy.data.objects.new(name, None); coll.objects.link(e)
    if parent is not None: e.parent = parent
    place_root(e, x, y, z); return e

H = Kit(coll, "Werkhalle", "Halle_")

# ---------- Boden: Hallenboden mit Fugen und Markierungen ----------
H.bt("Boden", "W_Boden").box(((XL + XR) / 2, .01, 1.3), (XR - XL, .02, 17.4))
fu = H.bt("Fugen", "W_Fuge")
for x in range(-21, 28, 6): fu.box((x, .021, 1.3), (.03, .004, 17.4))
for z in (-3.0, 1.4, 5.8): fu.box(((XL + XR) / 2, .021, z), (XR - XL, .004, .03))
ge = H.bt("Markierung", "W_Gelb")
for z in (-2.55, -4.75): ge.box(((XL + 6.6) / 2, .024, z), (6.6 - XL, .006, .1))      # Fußweg vor der Rückwand
# Sperrfläche um die Behälter: Rahmen + Schraffur
x0, x1, z0, z1 = -5.25, -.85, -7.2, -4.95
for z in (z0, z1): ge.box(((x0 + x1) / 2, .025, z), (x1 - x0, .006, .08))
for x in (x0, x1): ge.box((x, .025, (z0 + z1) / 2), (.08, .006, z1 - z0))
for k in range(9):
    xx = x0 + .3 + k * .5
    if xx < x1 - .2: ge.box((xx, .024, z1 + .35), (.12, .006, .55), ry=math.radians(45))
# Ladebuchten (grün) mit weißen Linien und Blitz-Symbol
lb, ws = H.bt("Ladebucht", "W_LadeBucht"), H.bt("Linien", "W_Weiss")
for x in (8.5, 11.0, 13.5):
    lb.box((x, .023, 1.25), (2.2, .006, 4.0))
bli = H.bt("BuchtLinien", "W_BuchtLinie")
for x in (7.25, 9.75, 12.25, 14.75): bli.box((x, .025, 1.25), (.08, .006, 4.0))
bli.box((11.0, .025, 3.25), (7.6, .006, .08))
BOLT = [(-.12, .5), (.22, .5), (.04, .08), (.24, .08), (-.16, -.5), (0.0, -.04), (-.2, -.04)]

# ---------- Rückwand: Betonsockel, Trapezblech, Lichtband ----------
H.bt("Sockel", "W_Beton").box(((XL + XR) / 2, .6, WZ - .1), (XR - XL, 1.2, .2))
H.bt("Wand", "W_Wand").box(((XL + XR) / 2, 5.4, WZ - .2), (XR - XL, 8.4, .2))
rp = H.bt("Rippen", "W_Rippe")
x = XL + .25
while x < XR:
    rp.box((x, 5.4, WZ - .06), (.16, 8.4, .1)); x += .5
# zwei Wandriegel gliedern die hohe Wand
for y in (5.3, 8.2): H.bt("Kranbahn", "W_Kranbahn").box(((XL + XR) / 2, y, WZ + .05), (XR - XL, .16, .12))
FANS = [(-1.5, 6.4), (4.5, 6.4)]

# ---------- Stützen (HEA) mit Anfahrschutz, Kranbahn ----------
st, yb = H.bt("Stuetzen", "W_Stuetze"), H.bt("Warnband", "W_Gelb")
sb = H.bt("WarnbandS", "W_Schwarz")
for x in XS:
    z = -7.1; w, d, tf = .34, .36, .035
    st.box((x - w / 2 + tf / 2, 4.8, z), (tf, 9.6, d)); st.box((x + w / 2 - tf / 2, 4.8, z), (tf, 9.6, d))
    st.box((x, 4.8, z), (w - 2 * tf, 9.6, .022))
    st.box((x, .02, z), (.6, .04, .6))
    for k in range(6):
        (yb if k % 2 == 0 else sb).box((x, .12 + k * .22, z), (w + .06, .22, d + .06))

# ---------- Kabelpritsche mit Kabeln (bis zum Ladebereich) ----------
TY, TZ, TX0, TX1 = 4.45, -6.75, XL, 7.4
pr = H.bt("Pritsche", "W_Pritsche")
for dz in (-.24, .24): pr.box(((TX0 + TX1) / 2, TY, TZ + dz), (TX1 - TX0, .1, .025))
x = TX0 + .15
while x < TX1:
    pr.box((x, TY - .045, TZ), (.03, .025, .5)); x += .3
for x in range(-23, 8, 2): pr.box((x, TY - .1, TZ - .22), (.05, .12, .4))
for (m, dz, r) in (("W_Kabel", -.16, .035), ("W_Kabel", -.08, .03), ("W_KabelBlau", 0.0, .028), ("W_Kabel", .08, .04), ("W_KabelRot", .16, .025)):
    H.bt("Kabel_" + m, m, smooth=True).cyl(((TX0 + TX1) / 2, TY - .005 + r, TZ + dz), r, r, TX1 - TX0, 10, 'x')
# senkrechte Steigtrassen zu den Schaltschränken
for x in (-17.0, -12.4):
    for dx in (-.15, .15): pr.box((x + dx, 3.4, -6.95), (.025, 2.1, .06))
    for k in range(7): pr.box((x, 2.45 + k * .3, -6.95), (.3, .025, .04))
    H.bt("Kabel_W_Kabel", "W_Kabel", smooth=True).cyl((x - .05, 3.4, -6.92), .03, .03, 2.1, 10, 'y')
    H.bt("Kabel_W_KabelBlau", "W_KabelBlau", smooth=True).cyl((x + .06, 3.4, -6.92), .025, .025, 2.1, 10, 'y')

# ---------- Schaltschrankreihe ----------
CAB_X0, CAB_N, CAB_W = -21.3, 12, .9
cs, cd, so = H.bt("Schrank", "W_Schrank", bevel=.01), H.bt("SchrankFugen", "W_SchrankDunkel"), H.bt("SchrankSockel", "W_Sockel")
LEDS = []
for i in range(CAB_N):
    x = CAB_X0 + (i + .5) * CAB_W; zf = -6.62
    so.box((x, .05, -7.0), (CAB_W - .02, .1, .78))
    cs.box((x, 1.2, -7.0), (CAB_W - .03, 2.2, .76))
    cs.box((x, 2.37, -7.0), (CAB_W - .03, .12, .78))
    cd.box((x + CAB_W / 2 - .015, 1.2, zf), (.02, 2.2, .02))
    cd.box((x + .3, 1.15, zf - .005), (.04, .22, .03))                         # Griff
    for k in range(5): cd.box((x - .05, .32 + k * .07, zf - .002), (.5, .03, .02))   # Lüftungsgitter
    if i % 3 == 1: H.bt("Display", "W_Display").box((x - .05, 1.55, zf - .004), (.34, .22, .02))
    LEDS.append((x, zf))
# LED-Leisten: je Schrank ein eigenes Objekt (blinken auf der Webseite versetzt)
for i, (x, zf) in enumerate(LEDS):
    m = "W_LED_A" if i in (3, 8) else "W_LED_G"
    def mk(b, x=x, zf=zf):
        for k in range(3): b.box((x - .2 + k * .12, 1.9, zf - .008), (.06, .05, .03))
    H.single(f"Schrank_LED_{i}", m, mk)
for i in (4, 9):
    x = CAB_X0 + (i + .5) * CAB_W
    H.single(f"Schrank_QRS_{i}", "W_QRS", lambda b, x=x: b.box((x - .08, 2.08, -6.61), (.42, .12, .05)))

# ---------- Tür mit Fluchtweg-Schild, Feuerlöscher ----------
H.bt("Tuer", "W_Tor", bevel=.01).box((-8.25, 1.12, WZ + .03), (1.05, 2.24, .06))
H.bt("Fensterrahmen", "W_Rahmen").box((-8.25, 2.28, WZ + .05), (1.2, .08, .1))
cd.box((-7.88, 1.05, WZ + .08), (.18, .04, .05))
H.bt("Notaus", "W_Notaus").box((-8.25, 2.6, WZ + .05), (.62, .24, .04))
H.bt("Linien", "W_Weiss").prism([(-.2, -.06), (.08, -.06), (.08, -.11), (.2, 0), (.08, .11), (.08, .06), (-.2, .06)], WZ + .07, WZ + .08, -8.25, 2.6)
H.bt("Rot", "W_Rot", smooth=True).cyl((-7.35, .55, WZ + .14), .1, .1, .62, 16, 'y')
H.bt("Rot", "W_Rot", smooth=True).box((-7.35, 1.35, WZ + .02), (.3, .3, .03))
H.bt("Kabel_W_Kabel", "W_Kabel", smooth=True).cyl((-7.35, .92, WZ + .14), .03, .03, .14, 8, 'y')

# ---------- Behälter (Druckbehälter) mit Armaturen ----------
tk = H.bt("Tank", "W_Tank", smooth=True)
for x in (-4.1, -2.0):
    z = -6.0; r = .62
    prof = [(max(.002, r * math.sin(a)), -r * .55 * math.cos(a)) for a in [k * math.pi / 16 for k in range(0, 9)]] + \
           [(r, 2.2)] + [(r * math.cos(a), 2.2 + r * .55 * math.sin(a)) for a in [k * math.pi / 16 for k in range(1, 8)]] + [(.002, 2.2 + r * .55)]
    tk.lathe((x, 1.0, z), prof, 32)
    for a in (0, 2.1, 4.2): H.bt("Stuetzen", "W_Stuetze").box((x + .45 * math.cos(a), .45, z + .45 * math.sin(a)), (.08, .9, .08))
    H.bt("WarnbandS", "W_Schwarz").cyl((x, 2.6, z), r + .012, r + .012, .16, 32, 'y')
    H.bt("Linien", "W_Weiss").cyl((x, 2.0, z + r - .01), .11, .11, .04, 20, 'z')               # Manometer
    H.bt("Kabel_W_Kabel", "W_Kabel").cyl((x, 2.0, z + r + .02), .085, .085, .02, 20, 'z')
    H.bt("PumpRohr", "W_PumpRohr", smooth=True).cyl((x, 3.68, z), .06, .06, .3, 12, 'y')
    H.bt("RohrGruen", "W_RohrGruen", smooth=True).tube([(x, 3.8, z), (x, 4.0, z - .15), (x, 4.0, -6.55), (x, 3.45, -6.68)], .07, 12)

# ---------- Rohrbrücke an der Wand: gedämmte Leitung, Wasser (grün), Druckluft (blau) ----------
PX0, PX1 = -7.0, 6.6
H.bt("RohrIso", "W_RohrIso", smooth=True).cyl(((PX0 + PX1) / 2, 2.85, -6.58), .2, .2, PX1 - PX0, 20, 'x')
H.bt("RohrGruen", "W_RohrGruen", smooth=True).cyl(((PX0 + PX1) / 2, 3.45, -6.68), .11, .11, PX1 - PX0, 16, 'x')
H.bt("RohrBlau", "W_RohrBlau", smooth=True).cyl(((PX0 + PX1) / 2, 3.85, -6.75), .08, .08, PX1 - PX0, 14, 'x')
fl = H.bt("Flansche", "W_Pritsche", smooth=True)
for x in (-5.0, -1.0, 3.0):
    fl.torus((x, 2.85, -6.58), .2, .035, 'x', 24, 8); fl.torus((x, 3.45, -6.68), .11, .03, 'x', 20, 8)
for x in (-6.0, -3.0, 0.0, 3.0, 6.0):
    pr.box((x + .3, 3.32, -6.88), (.08, .06, .9)); pr.box((x + .3, 2.62, -6.88), (.08, .06, .9))
# Endkappen und Abgänge
for (y, z, r) in ((2.85, -6.58, .2), (3.45, -6.68, .11), (3.85, -6.75, .08)):
    fl.cyl((PX0 - .05, y, z), r + .03, r + .03, .1, 16, 'x'); fl.cyl((PX1 + .05, y, z), r + .03, r + .03, .1, 16, 'x')
# Druckluft zum Kompressor: senkrecht runter, dann nach vorne mit Absperrhahn
H.bt("RohrBlau", "W_RohrBlau", smooth=True).tube([(-6.6, 3.85, -6.75), (-6.6, 2.1, -6.75), (-6.6, 1.95, -6.6), (-6.6, 1.95, -2.7), (-6.6, 1.8, -2.55), (-6.6, .05, -2.55)], .07, 12)
H.bt("Rot", "W_Rot").box((-6.6, 1.95, -3.6), (.22, .14, .14)); H.bt("Rot", "W_Rot").box((-6.6, 2.12, -3.6), (.5, .04, .06))
fl.cyl((-6.6, .04, -2.55), .16, .16, .06, 16, 'y')
# Pumpe: Druckleitung der Pumpe (endet bei z = -4) läuft weiter zum Sammler an der Wand
H.bt("PumpRohr", "W_PumpRohr", smooth=True).cyl((1.6, 2.6, -4.95), .2, .2, 1.9, 24, 'z')
fl.torus((1.6, 2.6, -4.03), .2, .07, 'z', 28, 10); fl.torus((1.6, 2.6, -5.85), .2, .07, 'z', 28, 10)
H.bt("PumpRohr", "W_PumpRohr", smooth=True).cyl((1.6, 2.3, -6.15), .34, .34, 3.2, 28, 'y')       # Sammler
fl.torus((1.6, 3.9, -6.15), .34, .06, 'y', 28, 8); fl.torus((1.6, .7, -6.15), .34, .06, 'y', 28, 8)
H.bt("Stuetzen", "W_Stuetze").box((1.6, .35, -6.15), (.7, .7, .7))
for (y, r, m) in ((2.85, .2, "W_RohrIso"), (3.45, .11, "W_RohrGruen")):
    H.bt(m[2:], m, smooth=True).cyl((1.6, y, -6.36), r * .8, r * .8, .45, 16, 'z')
H.bt("Rot", "W_Rot", smooth=True).torus((1.6, 2.6, -5.4), .2, .03, 'z', 20, 6)                  # Handrad
H.bt("Rot", "W_Rot").box((1.6, 2.6, -5.4), (.03, .4, .03))

# ---------- Ladebereich: Rolltor, Ladeverteiler, Schild, Anfahrschutz, Bodenkanal ----------
DX0, DX1, DH = 8.4, 13.6, 5.0
tor = H.bt("Tor", "W_Tor")
for k in range(10): tor.box(((DX0 + DX1) / 2, .25 + k * .5, WZ + .06), (DX1 - DX0, .46, .06))
tf_ = H.bt("Torfugen", "W_SchrankDunkel")
for k in range(1, 10): tf_.box(((DX0 + DX1) / 2, k * .5, WZ + .095), (DX1 - DX0, .03, .02))
for k in range(8): H.bt("Glas", "W_Glas").box((DX0 + .45 + k * .63, 3.75, WZ + .1), (.46, .28, .02))
rr = H.bt("Torrahmen", "W_Rahmen")
for x in (DX0 - .08, DX1 + .08): rr.box((x, DH / 2, WZ + .08), (.16, DH + .1, .16))
rr.box(((DX0 + DX1) / 2, DH + .3, WZ + .2), (DX1 - DX0 + .4, .55, .45))
for x in (DX0 - .45, DX1 + .45):
    H.bt("Poller", "W_Gelb", smooth=True).cyl((x, .6, WZ + .35), .1, .1, 1.2, 16, 'y')
    for k in range(3): H.bt("WarnbandS", "W_Schwarz").cyl((x, .3 + k * .35, WZ + .35), .102, .102, .1, 16, 'y')
# Schild über dem Tor: Ladesymbol
SX, SY, SS = 7.25, 3.65, .62
H.bt("Schild", "W_Schild", bevel=.02).box((SX, SY, WZ + .06), (SS, SS, .06))
H.bt("SchildRand", "W_LED_G").box((SX, SY, WZ + .025), (SS + .08, SS + .08, .03))
H.bt("Blitz", "W_Blitz").prism([(px * SS * .95, py * SS * .95) for px, py in BOLT], WZ + .09, WZ + .12, SX, SY)
# Ladeverteiler an der Wand
LV = 7.25
H.bt("Schrank", "W_Schrank", bevel=.01).box((LV, 1.75, -7.2), (.95, 1.5, .36))
cd.box((LV, 1.75, -7.015), (.02, 1.44, .02)); cd.box((LV + .3, 1.65, -7.01), (.04, .18, .03))
H.bt("Display", "W_Display").box((LV - .22, 2.1, -7.012), (.3, .2, .02))
H.single("Ladeverteiler_QRS", "W_QRS", lambda b: b.box((LV - .22, 2.42, -7.0), (.36, .1, .05)))
H.single("Ladeverteiler_LED", "W_LED_G", lambda b: [b.box((LV + .1 + k * .1, 2.42, -7.0), (.05, .05, .03)) for k in range(3)])
H.bt("Kabel_W_Kabel", "W_Kabel", smooth=True).cyl((LV - .2, .55, -7.2), .06, .06, 1.0, 12, 'y')
H.bt("Kabel_W_Kabel", "W_Kabel", smooth=True).cyl((LV + .2, .55, -7.2), .06, .06, 1.0, 12, 'y')
# Bodenkanal mit Riffelblech: vom Ladeverteiler nach vorne und unter dem Hauptkabel entlang
bk = H.bt("Bodenkanal", "W_Pritsche")
bk.box((LV, .04, -5.25), (.42, .05, 3.9)); bk.box((8.75, .04, -3.2), (9.9, .05, .42))
for k in range(30): cd.box((3.9 + k * .33, .068, -3.2), (.18, .006, .3))

# ---------- Hochregal mit Paletten ----------
RX = [15.0, 17.75, 20.5, 23.25, 26.0 - .3]; RZ0, RZ1 = -7.15, -5.95; LEV = [.12, 1.6, 3.08]
rg, tv = H.bt("Regal", "W_Regal"), H.bt("Traverse", "W_Traverse")
for x in RX:
    for z in (RZ0, RZ1): rg.box((x, 2.3, z), (.1, 4.6, .1))
    for k in range(9): rg.beam((x, .2 + k * .5, RZ0), (x, .45 + k * .5, RZ1), .03)
for y in LEV[1:] + [4.55]:
    for z in (RZ0, RZ1): tv.box(((RX[0] + RX[-1]) / 2, y, z), (RX[-1] - RX[0], .13, .07))
pa, ka, ki, kg = H.bt("Palette", "W_Palette"), H.bt("Karton", "W_Karton", bevel=.01), H.bt("Kiste", "W_Kiste", bevel=.01), H.bt("KisteGrau", "W_KisteGrau", bevel=.01)
seed = 11
def rnd():
    global seed; seed = (seed * 16807) % 2147483647; return seed / 2147483647
for b in range(len(RX) - 1):
    for li, y in enumerate(LEV):
        for s in range(2):
            if rnd() < .14: continue
            cx = RX[b] + .7 + s * 1.35; cz = (RZ0 + RZ1) / 2; y0 = y + .07
            pa.box((cx, y0 + .07, cz), (1.0, .14, 1.0))
            kind = rnd(); hh = .55 + rnd() * .55
            if kind < .5:
                for i in range(2):
                    for j in range(2): ka.box((cx - .23 + i * .46, y0 + .14 + hh / 2, cz - .23 + j * .46), (.44, hh, .44))
            elif kind < .8:
                for i in range(2): ki.box((cx, y0 + .14 + .2 + i * .41, cz), (.95, .38, .95))
            else:
                kg.box((cx, y0 + .14 + hh / 2, cz), (.92, hh, .92))

# ---------- Dach: dunkle Untersicht mit Bindern und Pfetten (hält den oberen Bildrand ruhig) ----------
mat("W_Dach", 0x070b13, .9, .1)
mat("W_Binder", 0x121b2d, .6, .5)
H.bt("Dach", "W_Dach").box(((XL + XR) / 2, 9.75, -.8), (XR - XL, .1, 13.6))
bi = H.bt("Binder", "W_Binder")
for x in XS + [-24.0, 22.0, 28.0]:
    bi.box((x, 9.45, -.8), (.22, .5, 13.6)); bi.box((x, 9.1, -.8), (.12, .12, 13.6))
    for k in range(9): bi.beam((x, 9.12, -7.2 + k * 1.5), (x, 9.62, -6.45 + k * 1.5), .06)
for z in (-6.0, -3.2, -.4, 2.4, 5.2): bi.box(((XL + XR) / 2, 9.62, z), (XR - XL, .16, .1))

# ---------- Hallenstrahler (Pendelleuchten) ----------
LAMPS = [(x, -4.4) for x in (-3.0, 3.0, 9.0, 15.0)]
lg, ll, lr = H.bt("Leuchte", "W_Rahmen", smooth=True), H.bt("LeuchteLicht", "W_Lampe"), H.bt("Pendel", "W_Seil")
for k, (x, z) in enumerate(LAMPS):
    y = 6.9
    lg.lathe((x, y, z), [(.46, 0), (.47, .04), (.36, .22), (.16, .36), (.12, .5), (.002, .52)], 28)
    ll.cyl((x, y + .005, z), .42, .42, .02, 28, 'y')
    lr.cyl((x, (y + .5 + 9.6) / 2, z), .012, .012, 9.6 - y - .5, 6, 'y')
    marker(None, f"Lampe_{k}", x, y - .01, z)

H.finish()

# Bodensymbol Blitz liegt im Batch senkrecht -> als flaches eigenes Objekt neu bauen
for i, x in enumerate((8.5, 11.0, 13.5)):
    def mkb(b, x=x):
        pts = [(x + px * .9, .03, 2.5 - py * .9) for px, py in BOLT]
        vs = [b.bm.verts.new(B(*p)) for p in pts]; b.bm.faces.new(vs)
    H.single(f"BodenBlitz_{i}", "W_BuchtLinie", mkb)

# ---------- Wandlüfter (Rotor dreht sich auf der Webseite) ----------
for i, (fx, fy) in enumerate(FANS):
    F = Kit(coll, f"Luefter_W{i}", f"LW{i}_"); place_root(F.root, fx, fy, WZ + .02)
    F.bt("Gehaeuse", "W_Rahmen").box((0, 0, .05), (1.5, 1.5, .1))
    F.bt("Ring", "W_Pritsche", smooth=True).torus((0, 0, .12), .58, .05, 'z', 36, 8)
    F.bt("Gitter", "W_Seil").box((0, 0, .17), (1.2, .02, .015)); F.bt("Gitter", "W_Seil").box((0, 0, .17), (.02, 1.2, .015))
    F.bt("Schacht", "W_Schwarz").cyl((0, 0, .02), .56, .56, .04, 32, 'z')
    F.finish()
    R = Kit(coll, f"Luefter_W{i}_Rotor", f"LW{i}R_"); R.root.parent = F.root; place_root(R.root, 0, 0, .1)
    rb = R.bt("Fluegel", "W_Pritsche", smooth=True)
    rb.cyl((0, 0, 0), .1, .1, .1, 16, 'z')
    for k in range(5):
        a = k * 2 * math.pi / 5
        rb.box((.28 * math.cos(a), .28 * math.sin(a), 0), (.42, .13, .015), rz=a, rx=.35)
    R.finish()


# ---------- FTS (fahrerloses Transportfahrzeug) mit Gitterbox ----------
A = Kit(coll, "AGV", "AGV_"); place_root(A.root, -12.0, 0, -3.65)
A.bt("Koerper", "W_SchrankDunkel", bevel=.03).box((0, .2, 0), (1.35, .28, .9))
A.bt("Kante", "W_Gelb").box((0, .35, 0), (1.37, .04, .92))
A.single("AGV_Status", "W_QRS", lambda b: [b.box((sx * .68, .2, 0), (.02, .06, .7)) for sx in (-1, 1)])
A.bt("Lidar", "W_Seil", smooth=True).cyl((.5, .44, 0), .07, .07, .1, 16, 'y')
A.bt("Mast", "W_Pritsche").box((-.55, .55, .3), (.04, .4, .04))
A.single("AGV_Rundum", "W_Rundum", lambda b: b.cyl((-.55, .79, .3), .06, .06, .1, 12, 'y'))
gb = A.bt("Gitterbox", "W_Pritsche")
for dx in (-.42, .42):
    for dz in (-.36, .36): gb.box((dx, .72, dz), (.04, .7, .04))
for y in (.4, 1.05):
    for dz in (-.36, .36): gb.box((0, y, dz), (.88, .04, .04))
    for dx in (-.42, .42): gb.box((dx, y, 0), (.04, .04, .76))
for k in range(5): gb.box((-.3 + k * .15, .72, .365), (.015, .62, .015))
A.bt("Ware", "W_Karton", bevel=.01).box((-.12, .62, 0), (.5, .4, .6)); A.bt("Ware", "W_Karton", bevel=.01).box((.22, .55, .05), (.3, .26, .4))
A.finish()
