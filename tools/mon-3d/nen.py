# Đồ nghề dựng món: hình khối, vật liệu, thả rơi cho xếp tự nhiên, ánh sáng và máy ảnh. Đơn vị là cm.
import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

NGHIENG = math.radians(34)  # máy ảnh ngả bao nhiêu so với nhìn thẳng từ trên xuống
rng = np.random.default_rng(7)


def gieo(so):
    """Đặt lại số ngẫu nhiên để dựng lại lúc nào cũng ra đúng hình cũ."""
    global rng
    rng = np.random.default_rng(so)


def ngau(a=0.0, b=1.0, n=None):
    return rng.uniform(a, b, n)


# ---------- Nhiễu mịn để làm bề mặt sần, méo ----------
_hoan = np.random.default_rng(3).permutation(256)
_hoan = np.concatenate([_hoan, _hoan, _hoan])
_huong = np.random.default_rng(4).normal(size=(256, 3))
_huong /= np.linalg.norm(_huong, axis=1)[:, None]


def nhieu(P, tl=1.0, lech=0.0):
    P = np.asarray(P, float) * tl + np.array([lech, lech * 1.7, lech * 0.6])
    i = np.floor(P).astype(int)
    f = P - i
    u = f * f * f * (f * (f * 6 - 15) + 10)
    i &= 255
    ra = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = _hoan[_hoan[_hoan[i[:, 0] + a] + i[:, 1] + b] + i[:, 2] + c]
                g = (_huong[h] * (f - [a, b, c])).sum(1)
                w = np.where(a, u[:, 0], 1 - u[:, 0]) * np.where(b, u[:, 1], 1 - u[:, 1]) * np.where(c, u[:, 2], 1 - u[:, 2])
                ra = ra + g * w
    return ra * 1.6


def fbm(P, tl=1.0, bac=4, lech=0.0):
    return sum(nhieu(P, tl * 2**k, lech + 11 * k) / 2**k for k in range(bac))


# ---------- Lưới ----------
def luoi(ten, v, f, vl=None, muc=None, tron=True):
    """Tạo vật từ đỉnh và mặt. vl: một vật liệu hay danh sách, muc: mỗi mặt dùng vật liệu thứ mấy."""
    me = bpy.data.meshes.new(ten)
    me.from_pydata(np.asarray(v, float).tolist(), [], [list(map(int, x)) for x in f])
    me.update()
    o = bpy.data.objects.new(ten, me)
    bpy.context.scene.collection.objects.link(o)
    for m in (vl if isinstance(vl, (list, tuple)) else [vl]):
        if m:
            me.materials.append(m)
    if muc is not None:
        me.polygons.foreach_set('material_index', np.asarray(muc, dtype=np.int32))
    if tron:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    return o


_ico = {}


def cau(muc=5):
    """Đỉnh và mặt của quả cầu bán kính 1."""
    if muc not in _ico:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=muc, radius=1)
        _ico[muc] = (np.array([v.co[:] for v in bm.verts]), np.array([[v.index for v in f.verts] for f in bm.faces]))
        bm.free()
    v, f = _ico[muc]
    return v.copy(), f


def hop(rong, muc=6, p=7):
    """Khối hộp bo góc. rong: ba cạnh. p càng lớn góc càng vuông."""
    v, f = cau(muc)
    v = v / (np.abs(v) ** p).sum(1)[:, None] ** (1 / p)
    return v * np.asarray(rong) / 2, f


def phap(v, f):
    """Hướng vuông góc với bề mặt tại từng đỉnh."""
    f = np.asarray(f)
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    ra = np.zeros_like(v)
    for k in range(f.shape[1]):
        np.add.at(ra, f[:, k], n)
    return ra / np.maximum(np.linalg.norm(ra, axis=1), 1e-9)[:, None]


def tron_muot(P, n):
    """Đường cong mượt qua các điểm P, chia thành n điểm."""
    P = np.asarray(P, float)
    t = np.linspace(0, len(P) - 1, n)
    i = np.clip(t.astype(int), 0, len(P) - 2)
    u = (t - i)[:, None]
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u**2 + (3 * b - a - 3 * c + d) * u**3)


def khung_duong(D):
    """Hai trục vuông góc với đường D tại từng điểm, không bị xoắn."""
    T = np.gradient(D, axis=0)
    T /= np.maximum(np.linalg.norm(T, axis=1), 1e-9)[:, None]
    n = np.cross(T[0], [0, 0, 1.0])
    if np.linalg.norm(n) < 1e-3:
        n = np.cross(T[0], [0, 1.0, 0])
    A = np.zeros_like(D)
    for i in range(len(D)):
        n = n - T[i] * n.dot(T[i])
        n /= np.linalg.norm(n)
        A[i] = n
    return A, np.cross(T, A)


def ong(D, r, canh=14, det=1.0):
    """Ống chạy theo đường D, bán kính r tại từng điểm, det: độ dẹt. Hai đầu khép lại."""
    D = np.asarray(D, float)
    r = np.broadcast_to(np.asarray(r, float), len(D))
    A, B = khung_duong(D)
    g = np.linspace(0, 2 * np.pi, canh, endpoint=False)
    v = (D[:, None] + r[:, None, None] * (np.cos(g)[None, :, None] * A[:, None] + det * np.sin(g)[None, :, None] * B[:, None])).reshape(-1, 3)
    n = len(D)
    i, j = np.meshgrid(np.arange(n - 1), np.arange(canh), indexing='ij')
    k = (j + 1) % canh
    f = np.stack([i * canh + j, i * canh + k, (i + 1) * canh + k, (i + 1) * canh + j], -1).reshape(-1, 4)
    v = np.vstack([v, D[0], D[-1]])
    a, b = n * canh, n * canh + 1
    nap = [[a, (j + 1) % canh, j] for j in range(canh)] + [[b, (n - 1) * canh + j, (n - 1) * canh + (j + 1) % canh] for j in range(canh)]
    return v, [*f.tolist(), *nap]


def dai(D, w, cong=0.0, doc=9, lech=0.0, nhau=0.0):
    """Dải mỏng (lá, thái sợi) chạy theo đường D, rộng w tại từng điểm; cong: vểnh hai mép; nhau: nhăn."""
    D = np.asarray(D, float)
    w = np.broadcast_to(np.asarray(w, float), len(D))
    A, B = khung_duong(D)
    A, B = np.where(np.abs(A[:, 2:]) < np.abs(B[:, 2:]), A, B), np.where(np.abs(A[:, 2:]) < np.abs(B[:, 2:]), B, A)
    B = B * np.sign(B[:, 2:] + 1e-9)
    s = np.linspace(-1, 1, doc)
    v = (D[:, None] + (w[:, None] * s[None])[:, :, None] * A[:, None] + (cong * w[:, None] * s[None] ** 2)[:, :, None] * B[:, None]).reshape(-1, 3)
    if nhau:
        v[:, 2] += nhau * nhieu(v, 1.3, lech) + nhau * 0.5 * nhieu(v, 3.1, lech)
    i, j = np.meshgrid(np.arange(len(D) - 1), np.arange(doc - 1), indexing='ij')
    f = np.stack([i * doc + j, i * doc + j + 1, (i + 1) * doc + j + 1, (i + 1) * doc + j], -1).reshape(-1, 4)
    return v, f.tolist()


def gop(ds):
    """Gộp nhiều (đỉnh, mặt) thành một."""
    V, F, n = [], [], 0
    for v, f in ds:
        V.append(v)
        F += [[x + n for x in m] for m in np.asarray(f, dtype=object).tolist()]
        n += len(v)
    return np.vstack(V), F


def xoay(a=0, b=0, c=0):
    ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    X = np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]])
    Y = np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]])
    Z = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]])
    return Z @ Y @ X


def rai(ten, mau, T, R, S, vl):
    """Rải nhiều bản của một hình nhỏ (hạt cơm, hạt ngô, hành lá) thành một lưới. Mỗi bản có một số ngẫu nhiên riêng để đổi màu."""
    v, f = mau
    f = np.asarray(f)
    n = len(T)
    S = np.broadcast_to(np.asarray(S, float).reshape(n if np.ndim(S) else 1, -1), (n, 3))
    V = np.einsum('nij,nkj->nki', np.asarray(R), v[None] * S[:, None]) + np.asarray(T)[:, None]
    F = (f[None] + (np.arange(n) * len(v))[:, None, None]).reshape(-1, f.shape[1])
    o = luoi(ten, V.reshape(-1, 3), F, vl)
    a = o.data.attributes.new('rieng', 'FLOAT', 'POINT')
    a.data.foreach_set('value', np.repeat(ngau(0, 1, n), len(v)).astype(np.float32))
    return o


def mat_go(R, h, mu=0.65, ty=1.0):
    """Mặt gò thức ăn: cao h ở giữa, thoải về 0 ở bán kính R (theo chiều dọc co lại ty)."""
    def H(x, y):
        r2 = (np.asarray(x) / R) ** 2 + (np.asarray(y) / (R * ty)) ** 2
        return h * np.maximum(0, 1 - r2) ** mu
    return H


def nem_diem(n, R, ty=1.0, day=0.5):
    """n điểm trong hình tròn bán kính R. day 0,5 là rải đều, lớn hơn là dồn vào giữa."""
    g = ngau(0, 2 * np.pi, n)
    r = R * ngau(0, 1, n) ** day
    return r * np.cos(g), r * np.sin(g) * ty


# ---------- Vật liệu ----------
def mau(h):
    """'#rrggbb' sang màu tuyến tính."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1)


class VL:
    """Vật liệu ghép dần từng lớp: nền theo nhiễu, đốm, sần, bóng."""

    def __init__(s, ten, nen='#ffffff', bong=0.45, sss=0.0, tam=0.4, mau_sss=(1, 0.45, 0.25), ao=0.0, bong_ao=0.08, kim=0.0, trong=0.0, ior=1.45):
        s.m = bpy.data.materials.new(ten)
        s.m.use_nodes = True
        s.n, s.l = s.m.node_tree.nodes, s.m.node_tree.links
        s.b = next(x for x in s.n if x.type == 'BSDF_PRINCIPLED')
        i = s.b.inputs
        i['Roughness'].default_value, i['Metallic'].default_value, i['IOR'].default_value = bong, kim, ior
        i['Subsurface Weight'].default_value, i['Subsurface Scale'].default_value, i['Subsurface Radius'].default_value = sss, tam, mau_sss
        i['Coat Weight'].default_value, i['Coat Roughness'].default_value = ao, bong_ao
        i['Transmission Weight'].default_value = trong
        s.phap = None
        s.mau = None
        # Mỗi vật xê dịch hoa văn một chút để hai miếng cạnh nhau không giống hệt nhau
        s.xy = s._n('ShaderNodeTexCoord').outputs['Object']
        so = s._n('ShaderNodeObjectInfo').outputs['Random']
        nhan = s._n('ShaderNodeVectorMath', operation='SCALE')
        nhan.inputs[0].default_value = (37, 71, 13)
        s.l.new(so, nhan.inputs['Scale'])
        cong = s._n('ShaderNodeVectorMath', operation='ADD')
        s.l.new(s.xy, cong.inputs[0])
        s.l.new(nhan.outputs[0], cong.inputs[1])
        s.lech = cong.outputs[0]
        s.nen(nen)

    def _n(s, loai, **kw):
        n = s.n.new(loai)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def nen(s, m):
        if isinstance(m, str):
            n = s._n('ShaderNodeRGB')
            n.outputs[0].default_value = mau(m)
            m = n.outputs[0]
        s.mau = m
        s.l.new(m, s.b.inputs['Base Color'])
        return s

    def nhieu(s, tl=2.0, bac=5, tho=0.55, meo=0.0, gian=None, vec=None):
        """Nhiễu 0..1. gian: kéo giãn theo ba trục."""
        n = s._n('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value, n.inputs['Distortion'].default_value = tl, bac, tho, meo
        v = vec or s.lech
        if gian:
            g = s._n('ShaderNodeVectorMath', operation='MULTIPLY')
            s.l.new(v, g.inputs[0])
            g.inputs[1].default_value = gian
            v = g.outputs[0]
        s.l.new(v, n.inputs['Vector'])
        return n.outputs['Factor'] if 'Factor' in n.outputs else n.outputs[0]

    def o_te(s, tl=5.0, kieu='F1'):
        n = s._n('ShaderNodeTexVoronoi', feature=kieu)
        n.inputs['Scale'].default_value = tl
        s.l.new(s.lech, n.inputs['Vector'])
        return n.outputs['Distance']

    def truc(s, k):
        """Toạ độ của riêng vật theo trục k (0, 1, 2)."""
        n = s._n('ShaderNodeSeparateXYZ')
        s.l.new(s.xy, n.inputs[0])
        return n.outputs[k]

    def thuoc(s, ten):
        return s._n('ShaderNodeAttribute', attribute_name=ten).outputs['Fac']

    def tinh(s, phep, a, b=0.0, c=None):
        n = s._n('ShaderNodeMath', operation=phep)
        for k, x in enumerate((a, b, c)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                n.inputs[k].default_value = x
            else:
                s.l.new(x, n.inputs[k])
        return n.outputs[0]

    def dai_mau(s, vao, moc):
        """moc: [(vị trí, '#màu' hoặc số)]"""
        n = s._n('ShaderNodeValToRGB')
        s.l.new(vao, n.inputs[0])
        e = n.color_ramp.elements
        while len(e) < len(moc):
            e.new(0.5)
        for x, (p, m) in zip(e, moc):
            x.position = p
            x.color = mau(m) if isinstance(m, str) else (m, m, m, 1)
        return n.outputs[0]

    def tron(s, a, b, ty, kieu='MIX'):
        n = s._n('ShaderNodeMix', data_type='RGBA', blend_type=kieu)
        for o, x in (([k for k in n.inputs if k.name == 'Factor' and k.type == 'VALUE'][0], ty), ([k for k in n.inputs if k.name == 'A' and k.type == 'RGBA'][0], a), ([k for k in n.inputs if k.name == 'B' and k.type == 'RGBA'][0], b)):
            if isinstance(x, str):
                o.default_value = mau(x)
            elif isinstance(x, (int, float)):
                o.default_value = x
            else:
                s.l.new(x, o)
        return [k for k in n.outputs if k.type == 'RGBA'][0]

    def van(s, moc, **kw):
        """Nền loang nhiều màu."""
        return s.nen(s.dai_mau(s.nhieu(**kw), moc))

    def dom(s, m, tu, toi, **kw):
        """Thêm đốm màu m ở chỗ nhiễu nằm trong khoảng tu..toi."""
        return s.nen(s.tron(s.mau, m, s.dai_mau(s.nhieu(**kw), [(tu, 0.0), (toi, 1.0)])))

    def san(s, vao, manh=0.3, cao=0.05):
        """Làm sần bề mặt. cao tính bằng cm."""
        n = s._n('ShaderNodeBump')
        n.inputs['Strength'].default_value, n.inputs['Distance'].default_value = manh, cao
        s.l.new(vao, n.inputs['Height'])
        if s.phap:
            s.l.new(s.phap, n.inputs['Normal'])
        s.phap = n.outputs[0]
        s.l.new(s.phap, s.b.inputs['Normal'])
        return s

    def bong_theo(s, vao, a, b):
        s.l.new(s.dai_mau(vao, [(0.3, a), (0.7, b)]), s.b.inputs['Roughness'])
        return s


# ---------- Thả rơi ----------
def tha(ds, R=3.2, ty=1.0, khung=90, ma_sat=0.8, thanh=1.1):
    """Thả các vật vào một lòng chảo vô hình rồi giữ nguyên chỗ chúng nằm lại."""
    sc = bpy.context.scene
    bpy.ops.rigidbody.world_add()
    w = sc.rigidbody_world
    sc.gravity = (0, 0, -160)
    w.substeps_per_frame, w.solver_iterations = 24, 30
    w.point_cache.frame_end = khung
    k = 64
    g = np.linspace(0, 2 * np.pi, k, endpoint=False)
    vong = [(0.01, 0.0), (R * 0.5, 0.0), (R, 0.0), (R + 1.2, 1.2 * thanh), (R + 6, 6 * thanh + 3)]
    v = np.vstack([np.stack([r * np.cos(g), r * np.sin(g) * ty, np.full(k, z)], 1) for r, z in vong])
    f = [[a * k + j, a * k + (j + 1) % k, (a + 1) * k + (j + 1) % k, (a + 1) * k + j] for a in range(len(vong) - 1) for j in range(k)]
    chao = luoi('chao', v, f)
    for o, loai in [(chao, 'PASSIVE'), *[(o, 'ACTIVE') for o in ds]]:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.ops.rigidbody.object_add(type=loai)
        b = o.rigid_body
        b.collision_shape = 'MESH' if loai == 'PASSIVE' else 'CONVEX_HULL'
        b.friction, b.restitution = ma_sat, 0.0
        b.use_margin, b.collision_margin = True, 0.01
        if loai == 'ACTIVE':
            b.linear_damping, b.angular_damping = 0.25, 0.5
    for i in range(1, khung + 1):
        sc.frame_set(i)
    dg = bpy.context.evaluated_depsgraph_get()
    M = [o.evaluated_get(dg).matrix_world.copy() for o in ds]
    bpy.ops.rigidbody.world_remove()
    bpy.data.objects.remove(chao)
    for o, m in zip(ds, M):
        if o.rigid_body:
            bpy.context.view_layer.objects.active = o
            bpy.ops.rigidbody.object_remove()
        o.matrix_world = m
    sc.frame_set(1)


def dat(o, x=0, y=0, z=0, a=0, b=0, c=0):
    """Đặt vật ở (x, y, z) và xoay theo ba trục, tính bằng độ."""
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix(xoay(*map(math.radians, (a, b, c))).tolist()).to_4x4()
    return o


# ---------- Cảnh ----------
def canh_moi():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    for loai in ('OPTIX', 'CUDA'):
        try:
            p.compute_device_type = loai
            p.get_devices()
            if any(d.type == loai for d in p.devices):
                for d in p.devices:
                    d.use = d.type == loai
                sc.cycles.device = 'GPU'
                break
        except TypeError:
            continue
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 10
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.sample_clamp_indirect = 6
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    bg = next(x for x in n if x.type == 'BACKGROUND')
    env = n.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'interior.exr'))
    huong = n.new('ShaderNodeMapping')
    huong.inputs['Rotation'].default_value[2] = math.pi  # xoay cho cửa sổ trong ảnh nền không soi thẳng vào mặt nước
    l.new(n.new('ShaderNodeTexCoord').outputs['Generated'], huong.inputs['Vector'])
    l.new(huong.outputs[0], env.inputs['Vector'])
    l.new(env.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 0.6
    den('chinh', (-17, 7, 16), 13, 5200, (1, 0.96, 0.9))   # đặt lệch hẳn sang trái để mặt nước và inox không hắt thẳng vào máy ảnh
    den('phu', (10, -10, 20), 18, 1500, (0.95, 0.98, 1))
    return sc


def den(ten, cho, co, manh, m):
    d = bpy.data.lights.new(ten, 'AREA')
    d.size, d.energy, d.color = co, manh, m
    o = bpy.data.objects.new(ten, d)
    bpy.context.scene.collection.objects.link(o)
    o.location = cho
    o.rotation_euler = (-Vector(cho)).to_track_quat('-Z', 'Y').to_euler()
    return o


def may_anh(rong, cao, tam=(0, 0, 0), nghieng=NGHIENG):
    """Máy ảnh không phối cảnh, nên mọi món ghép vào khay đều khớp cỡ. rong, cao: khung hình tính bằng cm."""
    sc = bpy.context.scene
    c = bpy.data.cameras.new('c')
    c.type, c.ortho_scale, c.clip_end = 'ORTHO', max(rong, cao), 300
    o = bpy.data.objects.new('c', c)
    sc.collection.objects.link(o)
    o.rotation_euler = (nghieng, 0, 0)
    o.location = Vector(tam) + Vector((0, -math.sin(nghieng), math.cos(nghieng))) * 60
    sc.camera = o


def san_bong(z=0.0):
    """Mặt phẳng vô hình, chỉ hứng bóng đổ."""
    o = luoi('san', np.array([[-40, -40, z], [40, -40, z], [40, 40, z], [-40, 40, z]]), [[0, 1, 2, 3]])
    o.is_shadow_catcher = True
    return o


def chup(tep, rong_px, cao_px, mau_so=160):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = rong_px, cao_px, 100
    sc.cycles.samples = mau_so
    sc.render.filepath = tep
    bpy.ops.render.render(write_still=True)
