# Món mặn: trứng cút, chả cá, xúc xích, thịt kho, gà rán, trứng rán. Mỗi hàm dựng một phần ăn quanh gốc toạ độ, đơn vị cm.
import math
import bmesh
import bpy
import numpy as np
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
from nen import VL, cau, dat, fbm, gop, hop, luoi, ngau, nhieu, ong, phap, rai, tron_muot, xoay
from chung import hanh_la, mat_vat, nuoc_sot, vun


# ---------- Hàm phụ ----------
def _gan(o, **gt):
    """Gắn cho mỗi đỉnh vài con số để vật liệu đọc ra mà tô màu theo đúng hình khối."""
    for ten, x in gt.items():
        o.data.attributes.new(ten, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(x, np.float32))
    return o


def _muot(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _hoa(ds, o=0.04, lan=16):
    """Hoà nhiều khối chồng nhau thành một khối liền, mặt lưới đều."""
    t = luoi('tam', *gop(ds))
    r = t.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size = 'VOXEL', o
    m = t.modifiers.new('m', 'SMOOTH')
    m.factor, m.iterations = 0.5, lan
    me = t.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    v = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', v)
    f = np.array([p.vertices[:] for p in me.polygons])
    bpy.data.objects.remove(t)
    return v.reshape(-1, 3), f


def _tat_vien(vl):
    """Tắt bóng ở rìa khuất dần, không thì quanh món hiện một viền trắng như cắt ghép vụng."""
    ria = vl._n('ShaderNodeLayerWeight').outputs['Facing']
    for ten in ('Coat Weight', 'Specular IOR Level'):
        o = vl.b.inputs[ten]
        vl.l.new(vl.dai_mau(ria, [(0.35, o.default_value), (0.8, 0.0)]), o)


def _don(ds, xa=1.5, buoc=0.04):
    """Đặt các miếng chạm đáy, dang ra rồi dồn dần vào giữa tới khi sát nhau."""
    khoi, cho = [], []
    for o in ds:
        v = np.empty(len(o.data.vertices) * 3)
        o.data.vertices.foreach_get('co', v)
        v = v.reshape(-1, 3) @ np.array(o.matrix_world.to_3x3()).T
        v[:, 2] -= v[:, 2].min()
        bm = bmesh.new()
        for q in v[::max(1, len(v) // 500)]:
            bm.verts.new(q)
        bmesh.ops.convex_hull(bm, input=bm.verts)
        bm.verts.index_update()
        khoi.append((np.array([q.co[:] for q in bm.verts]), [[q.index for q in f.verts] for f in bm.faces]))
        bm.free()
        cho.append(np.array(o.matrix_world.translation[:2]) * xa)

    def cay(i, c):
        return BVHTree.FromPolygons((khoi[i][0] + [*c, 0]).tolist(), khoi[i][1])

    C = [cay(i, c) for i, c in enumerate(cho)]
    for _ in range(150):
        for i, c in enumerate(cho):
            for h in (c, c * [1, 0], c * [0, 1]):
                if np.linalg.norm(h) < 0.1:
                    continue
                moi = c - h / np.linalg.norm(h) * buoc
                t = cay(i, moi)
                if not any(t.overlap(k) for j, k in enumerate(C) if j != i):
                    cho[i], C[i] = moi, t
                    break
    giua = np.mean(cho, 0)
    for o, c in zip(ds, cho):
        v = np.array([o.matrix_world.to_3x3() @ q.co for q in o.data.vertices])
        o.matrix_world.translation = (*(c - giua), -v[:, 2].min())
    bpy.context.view_layer.update()


def _sot(R, m, dam, ds, **kw):
    """Vũng sốt sánh ít soi gương để không loá trắng, kèm váng mỡ nổi ở chỗ trống."""
    o = nuoc_sot(R, m, dam=dam, trong=0.15, day=0.2, **kw)
    i = next(n for n in o.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs
    i['Roughness'].default_value, i['Specular IOR Level'].default_value, i['Coat Weight'].default_value, i['Coat Roughness'].default_value = 0.3, 0.3, 0.35, 0.16
    g, r = ngau(0, 6.28, 90), R * ngau(0.1, 0.86, 90) ** 0.5
    T = np.stack([r * np.cos(g), r * np.sin(g) * 0.9, np.full(90, 0.2)], 1)
    T = T[mat_vat(ds, 0.0)(T[:, 0], T[:, 1]) < 0.01][:26]
    vl = VL('vang', '#a8611a', bong=0.15, ao=0.6, trong=0.3)
    co = ngau(0.05, 0.17, len(T))
    rai('vang', cau(3), T, [np.eye(3)] * len(T), np.stack([co, co, np.full(len(T), 0.035)], 1), vl.m)


# ---------- Trứng cút kho ----------
def _vl_trung():
    vl = VL('trung', bong=0.3, sss=0.15, tam=0.3, mau_sss=(1, 0.4, 0.15), ao=0.8, bong_ao=0.1)
    vl.van([(0.3, '#3f1504'), (0.45, '#6e2d0a'), (0.57, '#924a14'), (0.75, '#b06c2c')], tl=0.55, bac=7, tho=0.62)
    vl.dom('#250a02', 0.6, 0.66, tl=1.7, bac=5, tho=0.6)
    vl.dom('#2a0c03', 0.62, 0.66, tl=4.2, bac=3)
    vl.san(vl.nhieu(5, 5), 0.15, 0.03)
    _tat_vien(vl)
    return vl


def _qua_trung(vl, i, muc=5):
    v, f = cau(muc)
    z = v[:, 2]
    v = v * np.stack([1.24 - 0.15 * z, 1.24 - 0.15 * z, np.full_like(z, 1.6)], 1) * ngau(0.97, 1.05)
    v += phap(v, f) * (0.04 * fbm(v, 0.7, 3, i * 9))[:, None]
    return luoi(f'trung{i}', v, f, vl.m)


def trung_cut():
    vl = _vl_trung()
    ds = []
    for i, lech in enumerate((10, -20, 16, -14, 24)):
        g = 90 + i * 72
        ds.append(dat(_qua_trung(vl, i), 2.1 * math.cos(math.radians(g)), 2.1 * math.sin(math.radians(g)), 0, 0, 90, g + lech + 180 * (i % 2)))
    _don(ds)
    _sot(3.3, '#421805', '#6b2d0b', ds, lech=2, vien=0.12)
    H = mat_vat(ds, 0.2)
    hanh_la(15, 2.8, H, day=0.5, co=0.8, noi=0.02)
    vun(24, 2.8, H, ['#120b07', '#2c1d12'], 0.045)


# ---------- Chả cá ----------
def _thi_la(x, y, g, dai_, H, vl):
    """Nhánh thì là: cuống mảnh, lá kim toả hai bên, nằm áp lên mặt miếng chả."""
    ds = []

    def cong(a, h, L, r, uon=0.0):
        t = np.linspace(0, 1, 9)
        P = np.stack([a[0] + np.cos(h + uon * t) * L * t, a[1] + np.sin(h + uon * t) * L * t], 1)
        ds.append(ong(np.column_stack([P, H(P[:, 0], P[:, 1]) + 0.05 + ngau(0, 0.05) + 0.08 * t * ngau(0, 1)]), r * (1 - 0.6 * t), 6))
        return P

    P = cong((x, y), g, dai_, 0.045, 0.3)
    for k in range(2, 9):
        for b in (-1, 1):
            L = dai_ * 0.42 * (1.15 - k / 9) + 0.18
            Q = cong(P[k], g + b * ngau(0.6, 0.95), L, 0.028, -b * 0.4)
            for j in range(2, 9, 2):
                for c in (-1, 1):
                    cong(Q[j], g + b * 0.75 + c * ngau(0.5, 0.9), L * 0.32, 0.02)
    return luoi('thila', *gop(ds), vl.m)


def _vl_cha():
    vl = VL('cha', bong=0.38, sss=0.15, tam=0.25, ao=0.45, bong_ao=0.2)
    # Mặt trên cháy sậm loang lổ, quanh cạnh còn vàng nhạt
    nong = vl.tinh('ADD', vl.thuoc('nong'), vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(0.75, 9, 0.68), 0.5), 1.9))
    vl.nen(vl.dai_mau(nong, [(0.02, '#bf8638'), (0.2, '#ae6c1e'), (0.42, '#96500f'), (0.66, '#6b2f08'), (0.95, '#3c1704')]))
    vl.dom('#2c5a14', 0.64, 0.66, tl=2.8, bac=2, gian=(1, 2.6, 1))
    vl.san(vl.nhieu(5, 7, 0.68), 0.45, 0.05)
    _tat_vien(vl)
    return vl


def _vl_thi_la():
    la = VL('thila', '#2e6a17', bong=0.4, sss=0.2, tam=0.1, mau_sss=(0.5, 1, 0.3))
    la.van([(0.35, '#1f5210'), (0.65, '#4f8f2a')], tl=1.5)
    return la


def _mieng_cha(vl, i):
    v, f = cau(6)
    v[:, 2] = np.sign(v[:, 2]) * np.abs(v[:, 2]) ** 0.75
    v = v * [3.35, 1.82, 0.66]
    v[:, :2] *= (1 + 0.06 * fbm(v * [1, 1, 0], 0.45, 2, i * 7))[:, None]
    n = phap(v, f)
    tren = _muot(n[:, 2], 0.25, 0.9)
    # Bọng khí phồng to nhỏ trên mặt, nhiều cái bé, ít cái lớn
    tam, bk = v[(ngau(0, 1, 220) * len(v)).astype(int)], 0.07 + 0.27 * ngau(0, 1, 220) ** 2.5
    rop = np.max(np.sqrt(np.maximum(0, 1 - ((v[:, None] - tam[None]) ** 2).sum(2) / bk ** 2)) * bk * 0.4, axis=1) * (0.2 + 0.8 * tren)
    v = v + n * (0.1 * fbm(v, 0.7, 3, i * 5) + rop + 0.02 * fbm(v, 3.5, 3, i))[:, None]
    return _gan(luoi(f'cha{i}', v, f, vl.m), nong=0.02 + 0.42 * tren + rop * 1.6)


def cha_ca():
    vl = _vl_cha()
    ds = []
    for i, (x, y, z, a, b, c) in enumerate([(-2.1, 0.35, 0.68, 0, 9, 72), (0.0, 0.0, 1.18, 3, 17, 86), (2.1, -0.3, 1.62, 0, 22, 101)]):
        ds.append(dat(_mieng_cha(vl, i), x, y, z, a, b, c))
    la = _vl_thi_la()
    H = mat_vat(ds)
    _thi_la(0.4, -1.5, 1.1, 2.7, H, la)
    _thi_la(-2.4, 1.5, -1.25, 1.8, H, la)


# ---------- Xúc xích ----------
def _khoanh(vl, day, r, xien, so, duoi=False):
    """Khoanh xúc xích cắt vát, vỏ và mặt cắt là hai vật liệu. duoi: khoanh cuối, một đầu tròn."""
    k = 72
    g = np.linspace(0, 2 * np.pi, k, endpoint=False)
    # Đường sinh: (bán kính, độ cao) từ đáy lên mặt cắt
    if duoi:
        vong = [(max(0.02, math.cos(t)), -day / 2 + 0.85 * math.sin(t)) for t in np.linspace(-math.pi / 2, 0, 14)]
    else:
        vong = [(0.001, -day / 2), *[(q, -day / 2) for q in np.linspace(0.1, 0.94, 12)], (0.985, -day / 2 + 0.05)]
    vong += [(1 + 0.012 * math.sin(4 * t), t * day / 2) for t in np.linspace(-0.85, 0.85, 12)]
    vong += [(0.985, day / 2 - 0.04), *[(q, day / 2) for q in np.linspace(0.94, 0.1, 12)], (0.001, day / 2)]
    V, chay, mep = [], [], []
    for q, z in vong:
        x, y = r * q * np.cos(g), r * q * np.sin(g)
        V.append(np.stack([x, y, z + xien * x * (z > -day / 2 - 0.01)], 1))
        chay.append(np.exp(-((np.cos(g - 5.75) - 1) / 0.13) ** 2))
        mep.append(np.full(k, q))
    V = np.vstack(V)
    V += 0.035 * np.stack([nhieu(V, 0.9, so * 3 + j) for j in range(3)], 1)
    F = [[a * k + j, a * k + (j + 1) % k, (a + 1) * k + (j + 1) % k, (a + 1) * k + j] for a in range(len(vong) - 1) for j in range(k)]
    ma = [0 if (0 if duoi else 13) <= a <= len(vong) - 15 else 1 for a in range(len(vong) - 1) for _ in range(k)]
    return _gan(luoi(f'xx{so}', V, F, vl, ma), chay=np.concatenate(chay), mep=np.concatenate(mep))


def _vl_xuc_xich(hong=0):
    """Vỏ và mặt cắt. hong: mặt cắt hồng thêm bao nhiêu, vì trong chậu đầy các khoanh hắt màu đỏ sang nhau làm mặt cắt ngả cam."""
    vo = VL('vo', bong=0.3, sss=0.08, tam=0.2, ao=0.55, bong_ao=0.14)
    vo.van([(0.3, '#4a0e05'), (0.5, '#841f0b'), (0.7, '#a83714')], tl=1.2, bac=6)
    # Vệt áp chảo chạy dọc lưng, loang lổ
    vet = vo.tinh('ADD', vo.thuoc('chay'), vo.tinh('MULTIPLY', vo.tinh('SUBTRACT', vo.nhieu(1.6, 7, 0.65), 0.5), 2.2))
    vo.nen(vo.tron(vo.mau, '#1c0703', vo.dai_mau(vet, [(0.5, 0.0), (1.0, 0.88)])))
    vo.san(vo.nhieu(6, 4), 0.2, 0.03)
    _tat_vien(vo)
    mat = VL('mat', bong=0.38, sss=0.12, tam=0.15, mau_sss=(1, 0.45, 0.3), ao=0.15, bong_ao=0.25)
    mat.van([(0.3, '#a5482a'), (0.52, '#bd6a43'), (0.72, '#d08a62')], tl=1.6, bac=8, tho=0.7)
    mat.dom('#ecc4a8', 0.66, 0.7, tl=6, bac=2)
    mat.dom('#8f4311', 0.47, 0.64, tl=1.0, bac=8, tho=0.68)
    if hong:
        mat.nen(mat.tron(mat.mau, '#e39c8e', hong))
    vien = mat.tinh('ADD', mat.thuoc('mep'), mat.tinh('MULTIPLY', mat.tinh('SUBTRACT', mat.nhieu(1.8, 6, 0.65), 0.5), 0.7))
    mat.nen(mat.tron(mat.mau, '#4a1605', mat.dai_mau(vien, [(0.76, 0.0), (0.97, 0.92)])))
    mat.san(mat.nhieu(9, 4), 0.35, 0.03)
    return [vo.m, mat.m]


def xuc_xich():
    vl = _vl_xuc_xich()
    # Hai cái xúc xích, mỗi cái sáu khoanh, xoè theo cung nhẹ; khoanh cuối là đầu tròn
    for h, (y0, lech) in enumerate([(1.0, -0.2), (-1.08, 0.22)]):
        for i in range(6):
            t = i - 2.5
            duoi = i == 5
            o = _khoanh(vl, 1.0 if duoi else ngau(0.8, 0.95), 1.05, 0.0 if duoi else -0.22, h * 10 + i, duoi)
            q = xoay(0, math.radians(-68 if duoi else -47 + ngau(-5, 5)), math.radians(-4 * t)) @ xoay(0, 0, ngau(-0.5, 0.5))
            o.matrix_world = Matrix.Translation((t * 1.12 + lech, y0 - 0.045 * t * t + 0.14 + ngau(-0.05, 0.05), 1.05 if duoi else 0.98)) @ Matrix(q.tolist()).to_4x4()


# ---------- Thịt kho ----------
def _khoi_thit(vl, i, rong):
    """Khối ba chỉ: da ở mặt trên (z dương), rồi mỡ, rồi nạc xen một vệt mỡ mỏng."""
    v, f = hop(rong, 6, 5.5)
    v[:, :2] *= (1 + 0.05 * (v[:, 2:] / rong[2] * [ngau(-1, 1), ngau(-1, 1)]))
    lop = v[:, 2] / rong[2] + 0.5 + 0.08 * fbm(v * [1, 1, 0.3], 0.6, 3, i * 9)
    n = phap(v, f)
    ben = 1 - np.abs(n[:, 2]) ** 2
    mo = _muot(lop, 0.57, 0.65) * (1 - _muot(lop, 0.84, 0.9))
    nac = 1 - _muot(lop, 0.53, 0.61)
    da = _muot(lop, 0.86, 0.92)
    tho = fbm(v * [0.4, 0.4, 3.0], 1.7, 4, i * 4)
    v = v + n * (0.2 * fbm(v, 0.5, 3, i * 13) + ben * (0.07 * mo - 0.06 * nac + 0.08 * da) + nac * 0.13 * tho + 0.03 * fbm(v, 2.5, 3, i))[:, None]
    v[:, 2] -= 0.12 * (v[:, 0] ** 2 + v[:, 1] ** 2) / 2  # da co lại, miếng thịt cong nhẹ
    return _gan(luoi(f'thit{i}', v, f, vl.m), lop=lop)


def _vl_thit():
    vl = VL('thit', bong=0.34, sss=0.22, tam=0.35, mau_sss=(1, 0.45, 0.18), ao=0.7, bong_ao=0.14)
    lop = vl.tinh('ADD', vl.thuoc('lop'), vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(3, 6, 0.65), 0.5), 0.08))
    nac = vl.dai_mau(vl.nhieu(1.5, 9, 0.72, gian=(0.5, 0.5, 5)), [(0.34, '#381405'), (0.5, '#6f3012'), (0.66, '#9c5a2c')])
    mo = vl.dai_mau(vl.nhieu(1.1, 8, 0.66, gian=(0.6, 0.6, 1.6)), [(0.32, '#8c4c17'), (0.5, '#b87632'), (0.7, '#d8a55e')])
    da = vl.dai_mau(vl.nhieu(0.8, 7, 0.62), [(0.32, '#5a1f08'), (0.52, '#8a3d12'), (0.7, '#b0641f')])
    vl.nen(vl.tron(nac, mo, vl.dai_mau(lop, [(0.2, 0.0), (0.225, 0.8), (0.27, 0.8), (0.3, 0.0), (0.57, 0.0), (0.6, 1.0)])))
    vl.nen(vl.tron(vl.mau, da, vl.dai_mau(lop, [(0.87, 0.0), (0.89, 1.0)])))
    # Sốt thấm loang lổ trên mặt
    vl.nen(vl.tron(vl.mau, '#5a2208', vl.dai_mau(vl.nhieu(0.7, 8, 0.68), [(0.43, 0.0), (0.66, 0.78)])))
    vl.san(vl.nhieu(4, 6, 0.65), 0.35, 0.05)
    _tat_vien(vl)
    return vl


def thit_kho():
    vl = _vl_thit()
    ds = []
    # Miếng nào cũng nằm nghiêng phô mặt cắt ba lớp, da quay mỗi miếng một phía
    for i, (x, y, a, b, c) in enumerate([(-1.5, 1.5, -88, 0, 16), (1.6, 1.4, 86, 0, -14), (-1.6, -1.4, 0, -87, 14), (1.5, -1.5, -86, 0, -20)]):
        o = _khoi_thit(vl, i, (ngau(2.6, 2.9), ngau(2.3, 2.5), ngau(2.75, 2.95)))
        ds.append(dat(o, x, y, 0, a, b, c))
    _don(ds)
    _sot(3.55, '#3d1504', '#6b2d0b', ds, lech=5, vien=0.12)
    H = mat_vat(ds, 0.2)
    hanh_la(17, 2.8, H, co=0.85, noi=0.02)
    vun(26, 2.8, H, ['#120b07', '#2c1d12'], 0.05)


# ---------- Gà rán ----------
def _bot(v, f, so):
    """Phủ bột chiên: ba lớp vảy tròn to, vừa, vụn chồng lên nhau trên nền lổn nhổn. Trả về đỉnh mới, độ dày bột và độ sâu kẽ."""
    n = phap(v, f)
    w = v + 0.16 * np.stack([fbm(v, 1.8, 3, so + k * 5) for k in range(3)], 1)  # méo toạ độ cho vảy khỏi tròn vành vạnh
    lon = [0.24 * np.abs(nhieu(w, 1.3, so * 7)) + 0.16 * np.abs(nhieu(w, 3.0, so * 3)) + 0.09 * np.abs(nhieu(w, 6.5, so * 5))]
    for sl, a, b, day in ((60, 0.35, 0.65, 0.15), (420, 0.14, 0.32, 0.34), (1500, 0.05, 0.11, 0.42)):
        lop = np.zeros(len(v))
        for t, r in zip((ngau(0, 1, sl) * len(v)).astype(int), ngau(a, b, sl)):
            d = w - w[t]
            r2 = (d ** 2).sum(1) / r ** 2
            k = r2 < 1
            nghieng = 1 + 0.7 * (d[k] @ ngau(-1, 1, 3)) / r  # một mép vểnh, một mép chìm
            lop[k] = np.maximum(lop[k], r * day * (1 - r2[k]) ** 0.45 * nghieng)
        lon.append(lop)
    cao = sum(lon)
    return v + n * (0.11 * fbm(v, 0.55, 2, so) + cao + 0.02 * fbm(v, 6, 3, so))[:, None], cao, lon[0] + lon[2]


def _thoi(P, r, n=40, det=1.0):
    """Khúc thịt thuôn: ống theo đường P, bán kính r, hai đầu tròn."""
    D = tron_muot(P, n)
    r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r)
    c, g = cau(4)
    return [ong(D, r, 40, det), (c * [r[0], r[0], r[0] * det] + D[0], g), (c * [r[-1], r[-1], r[-1] * det] + D[-1], g)]


def _ga(ten, khoi, vl, so):
    """Miếng gà bọc bột."""
    v, f = _hoa(khoi, 0.028, 24)
    v, cao, khe = _bot(v, f, so)
    return _gan(luoi(ten, v, f, vl.m), cao=cao, khe=khe)


def _vl_ga():
    vl = VL('ga', bong=0.48, sss=0.12, tam=0.2, ao=0.3, bong_ao=0.28)
    # Mảng đậm mảng nhạt lớn, vảy nhô thì sậm hơn kẽ
    c = vl.tinh('MULTIPLY_ADD', vl.thuoc('cao'), 1.1, vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(0.65, 9, 0.72), 0.44), 2.1))
    vl.nen(vl.dai_mau(c, [(0.05, '#e6bc72'), (0.27, '#cd9240'), (0.48, '#a5621a'), (0.72, '#74390c'), (1.0, '#451c06')]))
    vl.nen(vl.tron(vl.mau, '#5f2a07', vl.dai_mau(vl.thuoc('khe'), [(0.03, 0.55), (0.1, 0.0)])))  # kẽ vảy ngấm dầu, sậm
    vl.san(vl.nhieu(7, 8, 0.75), 0.75, 0.07)
    _tat_vien(vl)
    return vl


def _dui(vl, so=1):
    """Đùi: đầu thịt bên trái, xương chìa ra bên phải. Trả về phần thịt và phần xương."""
    dui = _ga('dui', _thoi([[-1.8, 0, 0], [-0.8, 0.05, 0.05], [0.5, 0.05, 0], [1.6, 0, -0.05], [2.3, 0, -0.05]], [1.2, 1.45, 1.15, 0.68, 0.48]), vl, so)
    xg = VL('xuong', bong=0.42, sss=0.25, tam=0.2, ao=0.2)
    xg.van([(0.3, '#a06f3a'), (0.5, '#cfae7c'), (0.72, '#e6d3b0')], tl=0.9, bac=7)
    xg.nen(xg.tron(xg.mau, '#7a4a1c', xg.dai_mau(xg.tinh('MULTIPLY_ADD', xg.truc(0), 0.5, -1.2), [(0.05, 0.85), (0.45, 0.0)])))  # sát thịt thì sém nâu
    a, b = cau(4)
    v, f = _hoa([*_thoi([[2.0, 0, 0], [2.9, 0, 0], [3.9, 0.02, 0]], [0.3, 0.26, 0.33], 24), (a * [0.33, 0.34, 0.35] + [4.15, 0.24, 0.03], b), (a * [0.3, 0.31, 0.33] + [4.08, -0.24, 0], b)], 0.04, 10)
    return dui, luoi('xuong', v + phap(v, f) * (0.03 * fbm(v, 2, 3))[:, None], f, xg.m)


def _ma(vl, so=5):
    """Má đùi: khúc bầu, một đầu to một đầu thon."""
    return _ga('ma', [*_thoi([[-1.0, 0, 0], [0, 0.1, 0.05], [1.15, -0.05, 0]], [1.4, 1.5, 1.05], det=0.8), *_thoi([[-0.6, 0.5, 0], [0.5, 0.55, 0]], [1.05, 0.9], det=0.85)], vl, so)


def ga_ran():
    vl = _vl_ga()
    for o in _dui(vl):
        dat(o, -0.5, 1.3, 1.5, 0, 8, 10)
    dat(_ma(vl), 0.5, -1.55, 1.3, 14, 0, -14)  # tựa vào đùi


# ---------- Trứng rán ----------
def _mieng_trung(vl, i, rong, sau, day=0.44, tron=False):
    """Một miếng trứng tráng gấp ba: lớp giữa cuộn sang trái xuống lớp dưới, rồi vòng bên phải lên lớp trên. tron: cạnh xa bo tròn (đầu cái trứng)."""
    a, h, z0 = rong / 2, day + 0.03, day / 2  # nửa bề ngang, bước giữa hai lớp, tâm lớp dưới
    g = np.linspace(0, np.pi, 14)
    P = [[a - h + 0.24, z0 + h], *[[-a + h / 2 - h / 2 * math.sin(t), z0 + h / 2 + h / 2 * math.cos(t)] for t in g], *[[a - h + h * math.sin(t), z0 + h - h * math.cos(t)] for t in g], [-a + 0.35, z0 + 2 * h], [-a + 0.02, z0 + 1.75 * h], [-a - 0.2, z0 + 1.1 * h]]
    P = np.array(P)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    t = np.linspace(0, s[-1], 260)
    P = np.stack([np.interp(t, s, P[:, k]) for k in (0, 1)], 1)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    N = np.stack([-T[:, 1], T[:, 0]], 1)
    d = day / 2 * np.sqrt(np.clip(np.minimum(t, s[-1] - t) / 0.2, 0.02, 1)) * (1 + 0.3 * nhieu(np.stack([t, 0 * t, 0 * t], 1), 0.9, i * 6))

    def meo(x, y, z):
        """Méo cả miếng cùng một kiểu để các mặt vẫn khít nhau."""
        p = np.stack([x, y, z], -1).reshape(-1, 3)
        q, cao = p.copy(), p[:, 2] / (3 * h)
        if tron:
            q[:, 0] *= 1 - 0.42 * np.clip(p[:, 1] / sau + 0.5, 0, 1) ** 3
        q[:, 0] += 0.22 * fbm(p, 0.5, 3, i * 5)
        q[:, 1] += 0.13 * fbm(p * [1, 0.3, 1], 0.8, 3, i * 3 + 40)
        q[:, 2] += cao * (0.34 * fbm(p * [1, 1, 0], 0.5, 3, i * 7 + 9) + 0.05 * fbm(p, 2.2, 2, i)) + 0.05 * np.abs(p[:, 0] / a) * cao
        return q

    def o_luoi(m, k):
        j, l = np.meshgrid(np.arange(m - 1), np.arange(k - 1), indexing='ij')
        return np.stack([j * k + l, j * k + l + 1, (j + 1) * k + l + 1, (j + 1) * k + l], -1).reshape(-1, 4)

    ngoai, cat = [], []
    y = np.linspace(-sau / 2, sau / 2, 56)
    for b in (-1, 1):
        Q = P + N * (d * b)[:, None]
        ngoai.append((meo(np.repeat(Q[:, :1], 56, 1), np.repeat(y[None], 260, 0), np.repeat(Q[:, 1:], 56, 1)), o_luoi(260, 56)))
    u = np.linspace(-1, 1, 13)
    for c in (-1, 1):
        Q = P[:, None] + N[:, None] * (d[:, None] * u[None])[..., None]
        cat.append((meo(Q[..., 0], np.full(Q.shape[:2], c * sau / 2), Q[..., 1]), o_luoi(260, 13)))
    V, F = gop(ngoai)
    vien = np.concatenate([_muot(np.abs(v[:, 0]), a - 0.7, a) for v, _ in ngoai])
    A = _gan(luoi(f'tr{i}', V, F, vl[0].m), vien=vien)
    V, F = gop(cat)
    B = _gan(luoi(f'cat{i}', V, F, vl[1].m), vien=np.tile(np.abs(u), 520))
    return A, B


def _vl_trung_ran():
    """Mặt ngoài và mặt cắt."""
    def hanh_lan(vl):
        """Hành lá lẫn trong trứng: đốm tròn xanh, đậm nhạt khác nhau."""
        xanh = vl.dai_mau(vl.nhieu(1.7, 2), [(0.4, '#2f6a14'), (0.6, '#7fae3a')])
        hat = vl.tinh('ADD', vl.o_te(2.1), vl.tinh('MULTIPLY', vl.nhieu(3, 3), 0.3))
        vl.nen(vl.tron(vl.mau, xanh, vl.dai_mau(hat, [(0.34, 0.9), (0.38, 0.0)])))

    ngoai = VL('trungran', bong=0.36, sss=0.2, tam=0.3, mau_sss=(1, 0.7, 0.2), ao=0.5, bong_ao=0.18)
    ngoai.van([(0.3, '#cc820c'), (0.46, '#e2a71a'), (0.6, '#edc040'), (0.75, '#f3dc94')], tl=0.8, bac=7, tho=0.62, meo=0.8)
    hanh_lan(ngoai)
    # Vết rán nâu: mảng lớn viền li ti như ren, đậm dần về hai đầu gấp
    chay = ngoai.tinh('MULTIPLY_ADD', ngoai.nhieu(3.2, 6, 0.7), 0.35, ngoai.tinh('MULTIPLY_ADD', ngoai.thuoc('vien'), 0.12, ngoai.tinh('MULTIPLY', ngoai.nhieu(0.7, 8, 0.66), 0.65)))
    for m, tu, toi, dam in (('#a85c0c', 0.49, 0.55, 0.85), ('#5c2606', 0.555, 0.64, 0.88)):
        ngoai.nen(ngoai.tron(ngoai.mau, m, ngoai.dai_mau(chay, [(tu, 0.0), (toi, dam)])))
    ngoai.san(ngoai.nhieu(3.0, 7, 0.65), 0.5, 0.08).san(ngoai.o_te(3.0), 0.25, 0.06)
    _tat_vien(ngoai)
    cat = VL('trungcat', bong=0.45, sss=0.3, tam=0.3, mau_sss=(1, 0.75, 0.3), ao=0.2, bong_ao=0.25)
    cat.van([(0.3, '#dfa526'), (0.5, '#ecc451'), (0.7, '#f5e0a0')], tl=1.6, bac=7, tho=0.65)
    hanh_lan(cat)
    mep = cat.tinh('MULTIPLY_ADD', cat.nhieu(1.6, 5), 0.35, cat.tinh('MULTIPLY', cat.thuoc('vien'), 0.7))
    cat.nen(cat.tron(cat.mau, '#94500e', cat.dai_mau(mep, [(0.74, 0.0), (0.9, 0.85)])))
    cat.san(cat.nhieu(4, 7, 0.7), 0.5, 0.06)
    return ngoai, cat


def trung_ran():
    vl = _vl_trung_ran()
    ds = []
    for i, (x, y, z, a, b, c, L) in enumerate([(0.3, 2.3, 0.05, -7, 0, -7, 6.7), (-0.1, 0.0, 0.05, -5, 0, 3, 7.0), (0.1, -2.35, 0.03, -4, 0, 10, 6.6)]):
        for o in _mieng_trung(vl, i, L, 2.2, tron=i == 0):
            ds.append(dat(o, x, y, z, a, b, c))
    hanh_la(14, 2.9, mat_vat(ds), day=0.5, co=0.8, noi=-0.02)
