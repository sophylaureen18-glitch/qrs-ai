# QRS.AI – gemeinsame Bausteine für die Blender-Modelle der Webseite.
# Alles wird in three.js-Koordinaten beschrieben (X rechts, Y oben, Z zum Betrachter)
# und für Blender umgerechnet: Blender = (X, -Z, Y). Der glTF-Export rechnet wieder in Y-oben um.
import bpy, bmesh, math
from mathutils import Matrix, Vector

def lin(h):
    def c(v):
        v /= 255.0
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (c((h >> 16) & 255), c((h >> 8) & 255), c(h & 255))

def B(x, y, z):
    return Vector((x, -z, y))

def new_collection(name):
    old = bpy.data.collections.get(name)
    if old:
        for o in list(old.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(old)
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c

MATS = {}
def mat(name, col, rough=.6, metal=.2, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*lin(col), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*lin(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    else:
        b.inputs["Emission Strength"].default_value = 0.0
    MATS[name] = m
    return m

def rot(rx=0.0, ry=0.0, rz=0.0):
    """Drehung um die three.js-Achsen (in Blender umgerechnet)."""
    return Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(-rz, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')

AX = {'y': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'z': Matrix.Rotation(math.pi / 2, 4, 'X')}

class Batch:
    """Viele Teile mit gleichem Material in einem Objekt (wenig Zeichenaufrufe auf der Webseite)."""
    def __init__(self, coll, name, m, bevel=0.0, smooth=False):
        self.coll, self.name, self.m, self.bevel, self.smooth = coll, name, m, bevel, smooth
        self.bm = bmesh.new()
    def box(self, c, s, rx=0.0, ry=0.0, rz=0.0):
        M = Matrix.Translation(B(*c)) @ rot(rx, ry, rz) @ Matrix.Diagonal((s[0], s[2], s[1], 1))
        bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
    def cyl(self, c, r1, r2, h, seg=24, axis='y', caps=True, R=None):
        M = Matrix.Translation(B(*c)) @ (R if R is not None else Matrix.Identity(4)) @ AX[axis]
        bmesh.ops.create_cone(self.bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h, matrix=M)
    def quad(self, c, w, h, facing='z'):
        x, y, z = c
        if facing == 'z':   pts = [(x - w/2, y - h/2, z), (x + w/2, y - h/2, z), (x + w/2, y + h/2, z), (x - w/2, y + h/2, z)]
        elif facing == 'x': pts = [(x, y - h/2, z + w/2), (x, y - h/2, z - w/2), (x, y + h/2, z - w/2), (x, y + h/2, z + w/2)]
        elif facing == '-x': pts = [(x, y - h/2, z - w/2), (x, y - h/2, z + w/2), (x, y + h/2, z + w/2), (x, y + h/2, z - w/2)]
        else:  # nach oben
            pts = [(x - w/2, y, z + h/2), (x + w/2, y, z + h/2), (x + w/2, y, z - h/2), (x - w/2, y, z - h/2)]
        vs = [self.bm.verts.new(B(*p)) for p in pts]
        self.bm.faces.new(vs)
    def torus(self, c, Rr, r, axis='y', M=40, N=10, a0=0.0, a1=2 * math.pi):
        """Ring um die gegebene Achse (three.js)."""
        T = Matrix.Translation(B(*c)) @ AX[axis]
        full = abs(a1 - a0 - 2 * math.pi) < 1e-6
        Mi = M if full else M + 1
        rings = []
        for i in range(Mi):
            a = a0 + (a1 - a0) * i / M
            ring = []
            for j in range(N):
                b = 2 * math.pi * j / N
                p = Vector(((Rr + r * math.cos(b)) * math.cos(a), (Rr + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
                ring.append(self.bm.verts.new(T @ p))
            rings.append(ring)
        for i in range(M if full else M):
            A, Bn = rings[i], rings[(i + 1) % Mi]
            for j in range(N):
                self.bm.faces.new([A[j], A[(j + 1) % N], Bn[(j + 1) % N], Bn[j]])
    def shell(self, c, r, h, a0, a1, axis='x', seg=24, t=.03):
        """Zylinderschale (z. B. Kupplungsschutz), Winkel a0..a1 um die Achse."""
        T = Matrix.Translation(B(*c)) @ AX[axis]
        outer, inner = [], []
        for i in range(seg + 1):
            a = a0 + (a1 - a0) * i / seg
            for lst, rr in ((outer, r), (inner, r - t)):
                lst.append((self.bm.verts.new(T @ Vector((rr * math.cos(a), rr * math.sin(a), -h / 2))),
                            self.bm.verts.new(T @ Vector((rr * math.cos(a), rr * math.sin(a), h / 2)))))
        for i in range(seg):
            o0, o1, i0, i1 = outer[i], outer[i + 1], inner[i], inner[i + 1]
            self.bm.faces.new([o0[0], o1[0], o1[1], o0[1]])
            self.bm.faces.new([i0[1], i1[1], i1[0], i0[0]])
            self.bm.faces.new([o0[1], o1[1], i1[1], i0[1]])
            self.bm.faces.new([i0[0], i1[0], o1[0], o0[0]])
        for k in (0, seg):
            o, i = outer[k], inner[k]
            self.bm.faces.new([o[0], o[1], i[1], i[0]])
    def tube(self, pts, r, seg=16, caps=True):
        """Rohr entlang einer Punktfolge (three.js-Koordinaten)."""
        P = [Vector(p) for p in pts]
        n = len(P)
        T = [(P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized() for i in range(n)]
        up = Vector((0, 1, 0)) if abs(T[0].y) < .9 else Vector((1, 0, 0))
        N = T[0].cross(up).normalized(); rings = []
        for i in range(n):
            if i:
                v = T[i - 1].cross(T[i])
                if v.length > 1e-6:
                    ang = math.acos(max(-1, min(1, T[i - 1].dot(T[i]))))
                    N = Matrix.Rotation(ang, 3, v.normalized()) @ N
            Bv = T[i].cross(N).normalized()
            ring = [self.bm.verts.new(B(*(P[i] + r * (math.cos(2 * math.pi * j / seg) * N + math.sin(2 * math.pi * j / seg) * Bv)))) for j in range(seg)]
            rings.append(ring)
        for i in range(n - 1):
            for j in range(seg):
                self.bm.faces.new([rings[i][j], rings[i][(j + 1) % seg], rings[i + 1][(j + 1) % seg], rings[i + 1][j]])
        if caps:
            self.bm.faces.new(list(reversed(rings[0]))); self.bm.faces.new(rings[-1])
    def prism(self, poly, z0, z1, xoff=0.0, yoff=0.0):
        """Vieleck (x,y) in three.js, entlang Z von z0 bis z1 extrudiert."""
        a = [self.bm.verts.new(B(px + xoff, py + yoff, z1)) for px, py in poly]
        b = [self.bm.verts.new(B(px + xoff, py + yoff, z0)) for px, py in poly]
        self.bm.faces.new(a); self.bm.faces.new(list(reversed(b)))
        n = len(poly)
        for i in range(n):
            j = (i + 1) % n
            self.bm.faces.new([a[i], b[i], b[j], a[j]])
    def beam(self, a, b, t, t2=None):
        """Vierkant-Stab von Punkt a nach b (three.js), Querschnitt t × t2."""
        A, Bv = B(*a), B(*b); d = Bv - A; L = d.length
        if L < 1e-6: return
        q = d.normalized().to_track_quat('Z', 'Y')
        M = Matrix.Translation((A + Bv) / 2) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((t, t2 or t, L, 1))
        bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
    def arcbox(self, c, r_in, r_out, w, a0, a1, seg=24):
        """Bogen mit rechteckigem Querschnitt um die X-Achse (Winkel 0 = oben, in der YZ-Ebene)."""
        cx, cy, cz = c; rows = []
        for i in range(seg + 1):
            a = a0 + (a1 - a0) * i / seg; cy_, sz = math.cos(a), math.sin(a)
            rows.append([self.bm.verts.new(B(cx + dx, cy + rr * cy_, cz + rr * sz)) for rr, dx in ((r_in, -w / 2), (r_out, -w / 2), (r_out, w / 2), (r_in, w / 2))])
        for i in range(seg):
            A_, Bn = rows[i], rows[i + 1]
            for j in range(4):
                self.bm.faces.new([A_[j], A_[(j + 1) % 4], Bn[(j + 1) % 4], Bn[j]])
        self.bm.faces.new(list(reversed(rows[0]))); self.bm.faces.new(rows[-1])
    def lathe(self, c, prof, seg=40):
        """Drehkörper um die senkrechte Achse: prof = [(radius, höhe), ...]."""
        cx, cy, cz = c; rings = []
        for r, h in prof:
            rings.append([self.bm.verts.new(B(cx + r * math.cos(2 * math.pi * j / seg), cy + h, cz + r * math.sin(2 * math.pi * j / seg))) for j in range(seg)])
        for i in range(len(rings) - 1):
            for j in range(seg):
                self.bm.faces.new([rings[i][j], rings[i][(j + 1) % seg], rings[i + 1][(j + 1) % seg], rings[i + 1][j]])
    def done(self):
        if not len(self.bm.verts):
            self.bm.free(); return None
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me); self.bm.free()
        me.materials.append(self.m)
        if self.smooth:
            for p in me.polygons: p.use_smooth = True
            try: me.set_sharp_from_angle(angle=math.radians(35))
            except Exception as e: print('sharp', e)
        ob = bpy.data.objects.new(self.name, me); self.coll.objects.link(ob)
        if self.bevel > 0:
            md = ob.modifiers.new("Fase", 'BEVEL'); md.width = self.bevel; md.segments = 2
            md.limit_method = 'ANGLE'; md.angle_limit = math.radians(40); md.use_clamp_overlap = True
        return ob

class Kit:
    """Sammelt Teile je Material; optional unter einem Eltern-Objekt (Empty) zusammengefasst."""
    def __init__(self, coll, root=None, prefix=''):
        self.coll, self.batches, self.prefix, self.root = coll, {}, prefix, None
        if root:
            self.root = bpy.data.objects.new(root, None); coll.objects.link(self.root)
    def bt(self, key, m, bevel=0.0, smooth=False):
        if key not in self.batches: self.batches[key] = Batch(self.coll, self.prefix + key, MATS[m], bevel, smooth)
        return self.batches[key]
    def single(self, name, m, build, bevel=0.0, smooth=False):
        b = Batch(self.coll, self.prefix + name, MATS[m], bevel, smooth); build(b); ob = b.done()
        if ob and self.root: ob.parent = self.root
        return ob
    def finish(self):
        for b in self.batches.values():
            ob = b.done()
            if ob and self.root: ob.parent = self.root

def catmull(points, n=60):
    """Centripetal Catmull-Rom wie THREE.CatmullRomCurve3 (gleiche Bahn wie die Strömungslinien der Webseite)."""
    P = [Vector(p) for p in points]; L = len(P); out = []
    for s in range(n + 1):
        t = s / n; p = (L - 1) * t; ip = int(math.floor(p)); w = p - ip
        if w == 0 and ip == L - 1: ip = L - 2; w = 1
        p0 = P[ip - 1] if ip > 0 else 2 * P[0] - P[1]
        p1, p2 = P[ip], P[ip + 1]
        p3 = P[ip + 2] if ip + 2 < L else 2 * P[L - 1] - P[L - 2]
        dt0 = ((p0 - p1).length_squared) ** .25; dt1 = ((p1 - p2).length_squared) ** .25; dt2 = ((p2 - p3).length_squared) ** .25
        if dt1 < 1e-4: dt1 = 1
        if dt0 < 1e-4: dt0 = dt1
        if dt2 < 1e-4: dt2 = dt1
        res = Vector((0, 0, 0))
        for k in range(3):
            x0, x1, x2, x3 = p0[k], p1[k], p2[k], p3[k]
            t1 = ((x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1) * dt1
            t2 = ((x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2) * dt1
            c0, c1, c2, c3 = x1, t1, -3 * x1 + 3 * x2 - 2 * t1 - t2, 2 * x1 - 2 * x2 + t1 + t2
            res[k] = c0 + c1 * w + c2 * w * w + c3 * w * w * w
        out.append(res)
    return out

def bolt_ring(b, c, radius, n, axis, r=.025, h=.08, seg=6):
    """Schrauben im Kreis um eine Achse (Flansche)."""
    for k in range(n):
        a = 2 * math.pi * k / n + math.pi / n
        if axis == 'x': p = (c[0], c[1] + radius * math.sin(a), c[2] + radius * math.cos(a))
        elif axis == 'y': p = (c[0] + radius * math.cos(a), c[1], c[2] + radius * math.sin(a))
        else: p = (c[0] + radius * math.cos(a), c[1] + radius * math.sin(a), c[2])
        b.cyl(p, r, r, h, seg, axis)

def export_glb(coll_name, path):
    dg = bpy.context.evaluated_depsgraph_get()
    coll = bpy.data.collections[coll_name]
    for o in list(bpy.context.scene.objects):
        o.select_set(o.name in coll.objects)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, use_selection=True,
        export_yup=True, export_cameras=False, export_lights=False, export_draco_mesh_compression_enable=False)
