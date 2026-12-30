# Món mặn: nem rán, sườn nướng, cá kho, tôm rim, đậu nhồi, đậu rán. Mỗi hàm dựng một phần ăn quanh gốc toạ độ, đơn vị cm.
import math
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from nen import VL, cau, dai, dat, fbm, gop, hop, luoi, nem_diem, ngau, nhieu, ong, phap, rai, tron_muot, xoay
from chung import hanh_la, tren_vat, vun, _long

TAU = 2 * math.pi


# ---------- Đồ nghề riêng ----------
def _gan(o, **so):
    """Gắn số cho từng đỉnh để vật liệu đọc bằng VL.thuoc."""
    for ten, x in so.items():
        a = o.data.attributes.new(ten, 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.broadcast_to(x, len(o.data.vertices)).astype(np.float32))
    return o


def _ao(vl, ten, moc):
    """Độ bóng mỡ thay đổi theo số gắn ở từng đỉnh."""
    vl.l.new(vl.dai_mau(vl.thuoc(ten), moc), vl.b.inputs['Coat Weight'])


def _buoc(x, a, b):
    """0 khi x qua a, 1 khi x qua b, ở giữa chuyển mượt."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _kin(P, n, meo=0.0, lech=0.0):
    """Đường viền kín mượt qua các điểm P (ngược chiều kim đồng hồ), chia đều n điểm. meo: độ lồi lõm."""
    P = np.asarray(P, float)
    D = tron_muot(np.vstack([P[-2:], P, P[:3]]), (len(P) + 4) * 60 + 1)[120:120 + len(P) * 60 + 1]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(D, axis=0), axis=1))])
    t = np.linspace(0, s[-1], n, endpoint=False)
    D = np.stack([np.interp(t, s, D[:, 0]), np.interp(t, s, D[:, 1])], 1)
    if meo:
        T = np.roll(D, -1, 0) - np.roll(D, 1, 0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        Q = np.column_stack([D, np.zeros(n)])
        D += np.stack([T[:, 1], -T[:, 0]], 1) * (meo * (nhieu(Q, 1.1, lech) + 0.45 * nhieu(Q, 3.2, lech)))[:, None]
    return D


def _xa(P, vien):
    """Khoảng cách từ các điểm tới đường viền kín, ở bên trong là số dương."""
    a, d = vien, np.roll(vien, -1, 0) - vien
    ra = []
    for p in np.array_split(P, max(1, len(P) // 3000)):
        w = p[:, None] - a
        t = np.clip((w * d).sum(-1) / (d * d).sum(-1), 0, 1)
        xa = np.linalg.norm(w - t[..., None] * d, axis=-1).min(1)
        cat = ((w[..., 1] < 0) != (w[..., 1] < d[:, 1])) & (w[..., 0] < d[:, 0] * w[..., 1] / np.where(d[:, 1] == 0, 1e-9, d[:, 1]))
        ra.append(np.where(cat.sum(1) % 2, xa, -xa))
    return np.concatenate(ra)


def _mieng(vien, day, bo, buoc):
    """Miếng dẹt cắt theo đường viền, mép trên bo tròn. Trả về đỉnh, mặt, khoảng cách từng đỉnh tới mép."""
    k = len(vien)
    T = np.roll(vien, -1, 0) - np.roll(vien, 1, 0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    vao = np.stack([-T[:, 1], T[:, 0]], 1)
    # Càng vào trong đường viền càng trơn, kẻo chỗ lõm bị gấp nếp
    m = max(2, round(1.4 * bo / np.linalg.norm(np.roll(vien, -1, 0) - vien, axis=1).mean()))
    w = np.cos(np.linspace(-1.4, 1.4, 2 * m + 1))
    em, vao = (sum(a * np.roll(x, j, 0) for a, j in zip(w / w.sum(), range(-m, m + 1))) for x in (vien, vao))
    lui = lambda q: vien + (em - vien) * min(1, q / bo) + vao * q
    g = np.linspace(0, math.pi / 2, 8)
    vong = [(0.0, z) for z in np.linspace(0, day - bo, 12)[:-1]] + [(bo * (1 - math.cos(a)), day - bo + bo * math.sin(a)) for a in g]
    V = [np.column_stack([lui(q), np.full(k, z)]) for q, z in vong]
    F = [[a * k + j, a * k + (j + 1) % k, (a + 1) * k + (j + 1) % k, (a + 1) * k + j] for a in range(len(vong) - 1) for j in range(k)]
    lo, hi = vien.min(0), vien.max(0)
    x, y = np.meshgrid(np.arange(lo[0], hi[0], buoc), np.arange(lo[1], hi[1], buoc * 0.87))
    x[1::2] += buoc / 2
    P = np.stack([x.ravel(), y.ravel()], 1)
    d = _xa(P, vien)
    P = P[d > bo + buoc * 0.6]
    ra = delaunay_2d_cdt([Vector(p) for p in np.vstack([lui(bo), P])], [(j, (j + 1) % k) for j in range(k)], [], 1, 1e-6)
    Q = np.array([p[:] for p in ra[0]])
    n0, n1 = (len(vong) - 1) * k, len(vong) * k
    so = [n0 + min(g) if g and min(g) < k else n1 + i for i, g in enumerate(ra[3])]
    F += [[so[i] for i in f] for f in ra[2]]
    V = np.vstack([*V, np.column_stack([Q, np.full(len(Q), day)])])
    return V, F, np.concatenate([np.repeat([q for q, _ in vong], k), np.maximum(_xa(Q, vien), 0)])


def _cach(P, D):
    """Khoảng cách từ các điểm tới một đường cong hở, tính trên mặt bằng."""
    C = tron_muot(D, 150)
    return np.linalg.norm(P[:, None, :2] - C[None, :, :2], axis=-1).min(1)


def _mat(ds, doc=0.25):
    """Độ cao mặt món để rắc đồ lên; chỗ trượt ra ngoài hoặc dốc quá thì trả về -9 rồi _loc bỏ đi."""
    def H(x, y):
        z = tren_vat(ds, x, y, -9)
        for a, b in ((0.14, 0), (-0.14, 0), (0, 0.14), (0, -0.14)):
            z = np.where(np.abs(tren_vat(ds, x + a, y + b, -9) - z) > doc, -9, z)
        return z
    return H


def _loc(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -4], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    return o


def _vung(R, dam, nhat, ty=0.85, lech=0.0, day=0.1, x0=0.0, y0=0.0):
    """Vũng sốt mỏng dưới món: giữa sẫm, ra mép mỏng dần, nhạt và trong dần."""
    k, d = 240, 44
    g = np.linspace(0, TAU, k, endpoint=False)
    s = np.linspace(0, 1, d) ** 0.5
    vong = np.stack([np.cos(g), np.sin(g), np.full(k, lech)], 1)
    bien = R * (1 + 0.16 * nhieu(vong, 1.3, lech) + 0.07 * nhieu(vong, 2.9, lech))
    V = np.stack([x0 + s[:, None] * bien * np.cos(g), y0 + s[:, None] * bien * np.sin(g) * ty, day * np.sqrt(np.maximum(0, 1 - s ** 10))[:, None] * np.ones(k)], -1).reshape(-1, 3)
    F = [[a * k + j, (a + 1) * k + j, (a + 1) * k + (j + 1) % k, a * k + (j + 1) % k] for a in range(d - 1) for j in range(k)]
    vl = VL('sot', bong=0.16, ao=1, bong_ao=0.05)
    q = vl.thuoc('s')
    vl.nen(vl.dai_mau(vl.tinh('ADD', q, vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(1.3, 4), 0.5), 0.35)), [(0.82, dam), (1.0, nhat)]))
    vl.l.new(vl.dai_mau(q, [(0.93, 1.0), (1.0, 0.35)]), vl.b.inputs['Alpha'])
    vl.san(vl.nhieu(1.6, 4), 0.25, 0.06)
    return _gan(luoi('sot', V, F, vl.m), s=np.repeat(s, k))


def _trum(ds, giot, vl, day=0.14, lech=0.0, buoc=0.06, loang=5):
    """Lớp sốt rưới chảy trùm lên mặt món. giot: [(x, y, bán kính)] chỗ rưới."""
    G = np.array(giot, float)
    lo, hi = (G[:, :2] - G[:, 2:]).min(0) - 0.4, (G[:, :2] + G[:, 2:]).max(0) + 0.4
    x, y = np.meshgrid(np.arange(lo[0], hi[0], buoc), np.arange(lo[1], hi[1], buoc))
    Z = tren_vat(ds, x.ravel(), y.ravel(), 0.0).reshape(x.shape)
    w = np.exp(-np.linspace(-2, 2, 2 * loang + 1) ** 2)
    M = np.pad(Z, loang, mode='edge')
    for truc in (0, 1):
        M = np.apply_along_axis(lambda h: np.convolve(h, w / w.sum(), 'valid'), truc, M)
    P = np.stack([x.ravel(), y.ravel(), np.full(x.size, lech)], 1)
    m = (1 - np.sqrt((x[..., None] - G[:, 0]) ** 2 + (y[..., None] - G[:, 1]) ** 2) / G[:, 2]).max(-1) + 0.5 * fbm(P, 0.9, 3, lech).reshape(x.shape)
    z = np.maximum(Z, M) + day * np.where(m > 0, 1 - np.exp(-5 * m), 6 * m) + 0.03 * fbm(P, 2.5, 3, lech).reshape(x.shape)
    h, c = x.shape
    i, j = np.meshgrid(np.arange(h - 1), np.arange(c - 1), indexing='ij')
    i, j = i.ravel(), j.ravel()
    giu = np.minimum.reduce([m[i, j], m[i + 1, j], m[i, j + 1], m[i + 1, j + 1]]) > -0.12
    F = np.stack([i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j], 1)[giu]
    return luoi('trum', np.stack([x.ravel(), y.ravel(), z.ravel()], 1), F, vl)


def _ot_khoanh(cho, H, co=0.9):
    """Ớt đỏ thái khoanh đặt đúng các điểm cho."""
    k = 24
    g = np.linspace(0, TAU, k, endpoint=False)
    v = np.vstack([np.stack([r * np.cos(g), r * np.sin(g), np.full(k, z)], 1) for r, z in [(0.34, -0.08), (0.37, 0), (0.34, 0.08), (0.24, 0.07), (0.24, -0.07)]])
    f = [[a * k + j, a * k + (j + 1) % k, (a + 1) % 5 * k + (j + 1) % k, (a + 1) % 5 * k + j] for a in range(5) for j in range(k)]
    vl = VL('ot', '#a30d05', bong=0.25, sss=0.12, tam=0.12, mau_sss=(1, 0.1, 0.05), ao=0.8)
    C = np.array(cho, float)
    n = len(C)
    T = np.column_stack([C, H(C[:, 0], C[:, 1]) + 0.07])
    return _loc(rai('ot', (v, f), T, [xoay(ngau(-0.3, 0.3), ngau(-0.3, 0.3), ngau(0, 6)) for _ in range(n)], np.stack([ngau(0.75, 1.1, n), ngau(0.65, 0.95, n), ngau(0.9, 1.3, n)], 1) * co, vl.m))


# ---------- Nem rán ----------
def _vl_nem():
    """Vỏ, nhân, cà rốt, mộc nhĩ, miến, hành."""
    vo = VL('nem', bong=0.42, sss=0.08, tam=0.15, ao=0.45, bong_ao=0.22)
    vo.van([(0.28, '#4f2006'), (0.42, '#8f4f16'), (0.56, '#b37529'), (0.74, '#cf9d55')], tl=0.75, bac=8, tho=0.62, gian=(1.5, 0.8, 1.5))
    vo.nen(vo.tron(vo.mau, '#cfa568', vo.tinh('MULTIPLY', vo.thuoc('phong'), 0.3)))
    vo.nen(vo.tron(vo.mau, '#4a1a04', vo.dai_mau(vo.tinh('ADD', vo.thuoc('chay'), vo.tinh('MULTIPLY', vo.tinh('SUBTRACT', vo.nhieu(2.2, 6), 0.5), 0.9)), [(0.35, 0.0), (0.95, 0.9)])))
    vo.san(vo.nhieu(7, 6, 0.7), 0.35, 0.04)
    nhan = VL('nhan', bong=0.42, sss=0.12, tam=0.2, ao=0.35, bong_ao=0.25)
    nhan.van([(0.3, '#5d3a26'), (0.45, '#8d6447'), (0.6, '#ad8765'), (0.75, '#c4a583')], tl=2.4, bac=7, tho=0.7)
    nhan.san(nhan.nhieu(5, 6, 0.7), 0.8, 0.1)
    ca_rot = VL('carot', bong=0.35, sss=0.15, tam=0.15, ao=0.4)
    ca_rot.nen(ca_rot.dai_mau(ca_rot.thuoc('rieng'), [(0, '#c94a06'), (1, '#e8791a')]))
    moc_nhi = VL('mocnhi', '#120b08', bong=0.35, ao=0.5)
    mien = VL('mien', '#d8c7a4', bong=0.2, sss=0.3, tam=0.2, ao=0.6, trong=0.35)
    hanh = VL('hanh', '#2f6d16', bong=0.4, sss=0.1, tam=0.1)
    return vo, nhan, ca_rot, moc_nhi, mien, hanh


def _khuc_nem(vl, i, L, r):
    """Một khúc nem nằm dọc trục y, mặt cắt vát quay về phía trước. Trả về các vật chưa đặt chỗ."""
    vo, nhan, ca_rot, moc_nhi, mien, hanh = vl
    vat = math.radians(38)  # cắt vát cho mặt cắt ngửa lên
    k, d, bo = 200, 120, 0.5
    g = np.linspace(0, TAU, k, endpoint=False)
    s = np.concatenate([np.linspace(0, 1, d), np.ones(16)])
    a = np.concatenate([np.zeros(d), np.linspace(0, math.pi / 2, 17)[1:]])
    mep = r * np.sin(g) * math.tan(vat)  # đường cắt chạy quanh ống
    mep = mep + 0.05 * nhieu(np.stack([np.cos(g) * 2, np.sin(g) * 2, np.full(k, i * 5.0)], 1), 1.6)
    than = L - bo
    Y = mep + s[:, None] * (than - mep) + (bo * np.sin(a) ** 0.9)[:, None]
    R = r * np.cos(a) ** 0.6
    V = np.stack([R[:, None] * np.cos(g), Y, R[:, None] * np.sin(g)], -1).reshape(-1, 3)
    n = np.stack([np.cos(g) * np.cos(a)[:, None], np.sin(a)[:, None] * np.ones(k), np.sin(g) * np.cos(a)[:, None]], -1).reshape(-1, 3)
    # Bọng phồng rộp của bánh đa nem khi rán
    so = 300
    gb, yb, rb = ngau(0, TAU, so), ngau(-0.5, L + 0.2, so), 0.035 + 0.16 * ngau(0, 1, so) ** 3
    G, Yy = np.tile(g, len(s)), V[:, 1]
    phong = np.zeros(len(V))
    for u, y, q in zip(gb, yb, rb):
        dg = (G - u + math.pi) % TAU - math.pi
        phong = np.maximum(phong, np.sqrt(np.maximum(0, 1 - ((dg * r) ** 2 + (Yy - y) ** 2) / q ** 2)) * q / 0.22)
    # Mép lá bánh cuốn chạy dọc thân
    quan = (G - 1.0 - 0.35 * i - 0.25 * nhieu(np.stack([Yy, 0 * Yy, 0 * Yy], 1), 0.5, i * 3.0)) % TAU
    V = V + n * (0.075 * fbm(V, 0.8, 3, i * 9) + 0.05 * phong + 0.075 * np.exp(-quan / 0.7) + 0.03 * fbm(V, 2.6, 3, i * 4))[:, None]
    chay = 0.75 * np.exp(-quan / 0.07) + 0.55 * _buoc(Yy, L - 0.7, L) + 0.45 * np.exp(-np.repeat(s, k) * L / 0.12)
    F = [[a_ * k + (j + 1) % k, a_ * k + j, (a_ + 1) * k + j, (a_ + 1) * k + (j + 1) % k] for a_ in range(len(s) - 1) for j in range(k)]
    # Bề dày vỏ ở mặt cắt
    day = 0.12
    lat = np.array([0, -math.cos(vat), math.sin(vat)])  # hướng của mặt cắt
    doc = np.array([0, math.sin(vat), math.cos(vat)])

    def diem(x, z, cao=0.0):
        x, z = np.asarray(x, float), np.asarray(z, float)
        return x[..., None] * np.array([1.0, 0, 0]) + (z / math.cos(vat))[..., None] * doc + np.asarray(cao)[..., None] * lat

    trong = diem((r - day) * np.cos(g), (r - day) * np.sin(g))
    sau = diem((r - day) * np.cos(g), (r - day) * np.sin(g), np.full(k, -0.16))
    o = len(V)
    V = np.vstack([V, V[:k], trong, sau])
    F += [[o + a_ * k + j, o + a_ * k + (j + 1) % k, o + (a_ + 1) * k + (j + 1) % k, o + (a_ + 1) * k + j] for a_ in range(2) for j in range(k)]
    ds = [_gan(luoi('nem', V, F, vo.m), phong=np.concatenate([phong, np.zeros(3 * k)]), chay=np.concatenate([chay, np.full(3 * k, 0.25)]))]
    # Nhân: thịt băm lổn nhổn, bên trên lộ cà rốt, mộc nhĩ, miến, hành
    q = np.linspace(0.01, 1, 60)
    W = diem((r - day * 0.8) * q[:, None] * np.cos(g), (r - day * 0.8) * q[:, None] * np.sin(g)).reshape(-1, 3)
    W += lat * (0.02 - 0.12 * np.repeat(q, k) ** 6 + 0.13 * fbm(W, 1.8, 4, i * 6 + 2))[:, None]
    ds.append(luoi('nhan', W, [[a_ * k + j, (a_ + 1) * k + j, (a_ + 1) * k + (j + 1) % k, a_ * k + (j + 1) % k] for a_ in range(59) for j in range(k)], nhan.m))
    he = np.stack([[1, 0, 0], doc, lat], 1)

    def gam(so, vl, dai_, day_, cao, khoi):
        x, z = nem_diem(so, r - 0.27, 1.0, 0.5)
        S = np.stack([ngau(*dai_, so), ngau(0.8, 1.2, so) * day_[0], ngau(0.8, 1.2, so) * day_[1]], 1)
        return rai('gam', khoi, diem(x, z, np.full(so, cao)), [he @ xoay(0, ngau(-0.5, 0.5), ngau(0, TAU)) for _ in range(so)], S, vl)

    ds += [gam(12, ca_rot.m, (0.18, 0.45), (0.13, 0.13), 0.03, hop((1, 1, 1), 3, 7)),
           gam(11, moc_nhi.m, (0.18, 0.42), (0.12, 0.06), 0.06, hop((1, 1, 1), 3, 5)),
           gam(6, hanh.m, (0.1, 0.22), (0.12, 0.06), 0.08, hop((1, 1, 1), 3, 5))]
    soi = []
    for _ in range(15):
        x, z = nem_diem(1, r - 0.4, 1.0, 0.5)
        h, u = ngau(0, TAU), ngau(-2.5, 2.5)
        t = np.linspace(-0.4, 0.4, 7)
        b = h + u * t
        soi.append(ong(tron_muot(diem(x + t * np.cos(b), z + t * np.sin(b) * 0.8, 0.1 - 0.9 * t ** 2 + ngau(-0.03, 0.03, 7)), 16), 0.028, 6))
    ds.append(_long(soi, 'mien', mien.m))
    return ds


def nem_ran():
    vl = _vl_nem()
    for i, (x, y, c, a, L) in enumerate([(-2.88, -1.6, 7, 0, 3.4), (-0.95, -2.05, 2, 2, 3.7), (0.98, -1.55, -2, 1, 3.4), (2.88, -1.95, -7, 0, 3.6)]):
        for o in _khuc_nem(vl, i, L, 0.95):
            dat(o, x, y, 0.98, a, 0, c)


# ---------- Sườn nướng ----------
def _suon(i=0):
    """Miếng sườn cốt lết nướng: thịt và xương, chưa đặt chỗ. i khác nhau thì viền và mặt thịt khác nhau."""
    vien = 0.95 * _kin([(3.95, -0.5), (3.7, 0.6), (2.8, 1.35), (1.7, 2.0), (0.4, 2.55), (-1.1, 2.45), (-2.4, 1.85), (-3.1, 0.75), (-3.35, -0.5), (-2.9, -1.75), (-1.7, -2.5), (-0.2, -2.65), (1.1, -2.3), (2.1, -1.75), (3.1, -1.5)], 460, 0.2, 3 + 9 * i)
    V, F, mep = _mieng(vien, 1.0, 0.5, 0.055)
    x, y, w = V[:, 0], V[:, 1], V[:, 2]
    P = np.column_stack([x, y, 0 * x])
    ranh = np.minimum(_cach(V, [(-0.4, 2.4), (0.9, 1.2), (1.5, -0.2), (1.3, -2.2)]), _cach(V, [(1.5, 0.0), (2.6, 0.1), (3.6, -0.4)]) + 0.04)
    V[:, 2] += w * (0.26 * np.exp(-((x + 0.9) / 1.7) ** 2 - ((y + 0.2) / 1.6) ** 2) + 0.2 * fbm(P, 0.45, 3, 4 + 7 * i) + 0.07 * fbm(P * [1, 2.6, 1], 1.2, 4, 8 + 5 * i)
                    - 0.26 * np.exp(-(ranh / 0.12) ** 2) + 0.09 * np.exp(-((ranh - 0.32) / 0.17) ** 2))
    vl = VL('suon', bong=0.3, sss=0.06, tam=0.2, mau_sss=(1, 0.35, 0.15), ao=0.85, bong_ao=0.12)
    vl.van([(0.25, '#3f1203'), (0.42, '#742d08'), (0.57, '#974a12'), (0.76, '#bd7a30')], tl=0.85, bac=8, tho=0.68)
    vl.nen(vl.tron(vl.mau, '#c98f48', vl.tinh('MULTIPLY', vl.thuoc('mo'), 0.75)))
    lom = vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(1.7, 7, 0.7), 0.5), 1.5)
    # Vệt vỉ nướng đứt quãng, rồi tới mép cháy xém
    s = vl.tinh('SINE', vl.tinh('ADD', vl.tinh('ADD', vl.tinh('MULTIPLY', vl.truc(0), 4.4), vl.tinh('MULTIPLY', vl.truc(1), 2.0)), vl.tinh('MULTIPLY', vl.nhieu(0.6, 2), 1.5)))
    vl.nen(vl.tron(vl.mau, '#1a0702', vl.tinh('MULTIPLY', vl.dai_mau(vl.tinh('ADD', s, lom), [(0.55, 0.0), (1.0, 0.88)]), vl.dai_mau(vl.thuoc('mep'), [(0.05, 0.0), (0.3, 1.0)]))))
    vl.nen(vl.tron(vl.mau, '#0e0402', vl.dai_mau(vl.tinh('ADD', vl.thuoc('chay'), lom), [(0.42, 0.0), (0.85, 0.95)])))
    vl.san(vl.nhieu(1.8, 7, 0.65, gian=(1, 2.8, 1)), 0.6, 0.12).san(vl.nhieu(7, 6, 0.7), 0.35, 0.05)
    _ao(vl, 'mep', [(0.02, 0.1), (0.3, 0.85)])
    ngoai = _buoc(np.arctan2(y, x), -2.9, -2.3) * _buoc(-np.arctan2(y, x), 0.3, 0.7)
    thit = _gan(luoi('suon', V, F, vl.m), mep=mep, mo=ngoai * np.exp(-((mep - 0.3) / 0.18) ** 2), chay=0.72 * np.exp(-mep / 0.2) + 0.35 * np.exp(-(ranh / 0.1) ** 2) + 0.25 * nhieu(P, 0.7, 6 + 4 * i))
    xvl = VL('xuong', bong=0.42, sss=0.12, tam=0.15, ao=0.35)
    xvl.van([(0.25, '#6b3c1a'), (0.42, '#b28e60'), (0.6, '#dccdac')], tl=1.2, bac=7)
    xvl.nen(xvl.tron(xvl.mau, '#3a1606', xvl.dai_mau(xvl.tinh('ADD', xvl.thuoc('tuy'), xvl.tinh('SUBTRACT', xvl.nhieu(2.5, 5), 0.5)), [(0.55, 0.0), (1.0, 0.9)])))
    D = tron_muot([[-3.95, -1.45, 0.62], [-3.3, -0.2, 0.7], [-2.6, 0.9, 0.7], [-1.6, 1.75, 0.7], [-0.4, 2.35, 0.74], [0.8, 2.75, 0.7]], 90)
    t = np.linspace(0, 1, 90)
    r = 0.31 + 0.17 * np.exp(-(t / 0.07) ** 2) + 0.12 * np.exp(-((1 - t) / 0.08) ** 2)
    r *= np.clip(np.minimum(t, 1 - t) / 0.012, 0.8, 1)
    v, f = ong(D, r, 28, 0.9)
    v = v + phap(v, [m[:3] for m in f]) * (0.05 * fbm(v, 1.8, 3, 5))[:, None]
    tuy = np.concatenate([np.repeat(0.2 + 0.6 * _buoc(t, 0.22, 0.34) * _buoc(-t, -0.9, -0.76), 28), [1.3, 1.3]])
    xuong = _gan(luoi('xuong', v, f, xvl.m), tuy=tuy)
    return thit, xuong


def suon_nuong():
    thit, xuong = _suon()
    for o in (thit, xuong):
        dat(o, 0.1, 0.05, 0, 3, 0, -4)
    H = _mat([thit])
    _loc(hanh_la(34, 2.7, H, ty=0.7, day=0.7, co=0.72))
    _loc(vun(90, 3.2, H, ['#d8b877', '#f0ddb4'], 0.07, ty=0.75, day=0.55))
    _vung(3.4, '#260a02', '#6d2c08', ty=0.72, lech=9, day=0.07, x0=0.3, y0=-0.45)


# ---------- Cá kho ----------
def _khoanh_ca(i=0):
    """Khoanh cá: thịt, đốt sống, gai xương, chưa đặt chỗ. i khác nhau thì viền và thớ thịt khác nhau."""
    nua = [(3.55, 0.8), (3.25, 1.45), (2.4, 1.95), (1.2, 2.3), (-0.2, 2.45), (-1.6, 2.2), (-2.8, 1.5), (-3.45, 0.65)]
    trong = [(3.15, 0.42), (2.35, 0.72), (1.55, 0.72), (1.02, 0.36)]
    lat = lambda ds: [(x, -y) for x, y in ds]
    # Lưng cá bên trái, hai vạt bụng ôm lấy khoang bụng bên phải
    vien = _kin([*nua, (-3.65, 0), *lat(nua[::-1]), *lat(trong), (0.9, 0), *trong[::-1]], 620, 0.09 + 0.05 * min(i, 1), 5 + 8 * i)
    day = 1.35
    V, F, mep = _mieng(vien, day, 0.13, 0.042)
    x, y = V[:, 0], np.abs(V[:, 1])
    P = np.column_stack([x, V[:, 1], 0 * x])
    # Thớ thịt: mỗi bên lưng là các vòng lồng nhau, vạt bụng là các nếp chữ V
    lung = np.hypot((x + 1.45) / 1.5, (y - 1.12) / 0.95) * 3.1
    bung = (x + 0.8 * np.abs(y - 1.45)) * 2.3
    pha = np.where(x < 0.3 + 0.15 * y, lung, bung) + 0.8 * fbm(P, 0.8, 4, 7 + 6 * i)
    le = pha % 1
    ranh = np.exp(-((le - 0.5) / 0.09) ** 2) * _buoc(fbm(P, 1.2, 2, 3), -0.5, 0.15)
    ranh = np.maximum(ranh, np.exp(-(y / 0.05) ** 2) * (x < 0) * 0.8)
    ranh = np.maximum(ranh, np.exp(-((x - 0.3 - 0.15 * y) / 0.05) ** 2) * (y > 0.3) * 0.8)
    tren = _buoc(mep, 0.05, 0.3) * (V[:, 2] > day - 0.14)
    V[:, 2] += tren * (0.06 * ((le + 0.5) % 1) - 0.085 * ranh + 0.12 * fbm(P, 0.7, 3, 3 + 5 * i) + 0.03 * fbm(P, 4, 2, 9))
    V[:, :2] += np.where(mep < 0.01, 1, 0)[:, None] * 0.05 * np.stack([nhieu(V, 1.1, 1), nhieu(V, 1.1, 5)], 1)
    vl = VL('ca', bong=0.34, sss=0.1, tam=0.2, mau_sss=(1, 0.5, 0.25), ao=0.8, bong_ao=0.14)
    vl.van([(0.3, '#5f2b0a'), (0.46, '#97571f'), (0.6, '#bd8648'), (0.75, '#d2aa74')], tl=1.0, bac=7, tho=0.62)
    m = vl.tinh('ADD', vl.thuoc('mep'), vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(1.6, 6), 0.5), 1.1))
    vl.nen(vl.tron(vl.mau, '#451a06', vl.dai_mau(m, [(0.02, 0.92), (0.5, 0.0)])))
    vl.nen(vl.tron(vl.mau, '#2e0f05', vl.tinh('MULTIPLY', vl.thuoc('tham'), 0.8)))
    vl.nen(vl.tron(vl.mau, '#2c0f04', vl.tinh('MULTIPLY', vl.thuoc('ranh'), 0.6)))
    da = vl.dai_mau(vl.nhieu(1.5, 6, gian=(1, 1, 0.5)), [(0.35, '#0f0a08'), (0.6, '#2b201a'), (0.8, '#54453a')])
    vl.nen(vl.tron(vl.mau, da, vl.dai_mau(vl.thuoc('mep'), [(0.045, 1.0), (0.085, 0.0)])))
    vl.san(vl.nhieu(6, 6, 0.7), 0.35, 0.05).san(vl.o_te(5), 0.3, 0.05)
    vl.l.new(vl.dai_mau(vl.thuoc('mep'), [(0.05, 0.55), (0.1, 0.34)]), vl.b.inputs['Roughness'])
    _ao(vl, 'mep', [(0.05, 0.12), (0.1, 0.65)])
    thit = _gan(luoi('ca', V, F, vl.m), mep=mep, ranh=ranh * tren, tham=np.exp(-((x - 0.45) / (0.18 + 0.3 * _buoc(y, 1.3, 2.4))) ** 2) * _buoc(y, 1.0, 1.9) * tren)
    # Đốt sống giữa, gai sống và xương dăm
    xvl = VL('xuong', bong=0.4, sss=0.15, tam=0.15, ao=0.4)
    xvl.nen(xvl.dai_mau(xvl.thuoc('q'), [(0.0, '#3b1c0c'), (0.26, '#6f4526'), (0.4, '#cdb184'), (0.75, '#d9c49a'), (1.0, '#8a6238')]))
    xvl.san(xvl.nhieu(6, 4), 0.3, 0.04)
    k = 60
    g = np.linspace(0, TAU, k, endpoint=False)
    q = np.linspace(0.01, 1.12, 34)
    W = np.stack([0.42 * q[:, None] * np.cos(g) * (1 + 0.06 * np.cos(5 * g)), 0.42 * q[:, None] * np.sin(g) * (1 + 0.06 * np.cos(4 * g)), (0.16 - 0.17 * np.exp(-(q / 0.28) ** 2) - 0.5 * np.maximum(0, q - 0.8) ** 1.3)[:, None] * np.ones(k)], -1).reshape(-1, 3)
    dot = _gan(luoi('dot', W + [0.3, 0, day], [[a * k + j, (a + 1) * k + j, (a + 1) * k + (j + 1) % k, a * k + (j + 1) % k] for a in range(33) for j in range(k)], xvl.m), q=np.repeat(np.minimum(q, 1), k))
    gai = []
    for D, r in [([(-0.1, 0, 0.04), (-0.8, 0.05, 0.1), (-1.6, 0.02, 0.0)], 0.075), ([(0.6, 0.3, 0.05), (1.1, 0.85, 0.09), (1.8, 1.1, 0.02)], 0.055), ([(0.6, -0.3, 0.05), (1.1, -0.85, 0.09), (1.8, -1.08, 0.02)], 0.055)]:
        gai.append(ong(tron_muot(np.array(D) + [0, 0, day], 30), r * np.linspace(1.1, 0.4, 30), 10))
    v, f = gop(gai)
    return [thit, dot, _gan(luoi('gai', v, f, xvl.m), q=0.6)]


def ca_kho():
    ds = _khoanh_ca()
    for o in ds:
        dat(o, 0.05, 0.15, 0.05, 2, 0, -14)
    H = _mat(ds[:1])
    _loc(hanh_la(16, 2.8, H, ty=0.7, day=0.55, co=0.72))
    _loc(vun(80, 3.2, H, ['#0d0906', '#33241a'], 0.05, ty=0.75, day=0.5))
    _ot_khoanh([(-1.9, 1.35), (-0.55, -1.25), (-1.35, -0.6), (0.75, 1.75), (1.75, -1.6)], H)
    _vung(4.05, '#170702', '#4f1f07', ty=0.76, lech=12, day=0.12)


# ---------- Tôm rim ----------
def _vl_tom():
    vl = VL('tom', bong=0.28, sss=0.12, tam=0.2, mau_sss=(1, 0.35, 0.15), ao=0.85, bong_ao=0.1)
    vl.van([(0.3, '#8a1f05'), (0.5, '#b53c0b'), (0.7, '#cf6d24')], tl=1.5, bac=6)
    vl.nen(vl.tron(vl.mau, '#c98148', vl.dai_mau(vl.tinh('ADD', vl.thuoc('bung'), vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(1.6, 5), 0.5), 0.8)), [(0.45, 0.0), (0.95, 0.85)])))
    vl.nen(vl.tron(vl.mau, '#dc9a5a', vl.dai_mau(vl.thuoc('dot'), [(0.04, 0.0), (0.2, 0.35), (0.5, 0.0)])))
    vl.nen(vl.tron(vl.mau, '#741003', vl.dai_mau(vl.thuoc('dot'), [(0.8, 0.0), (0.97, 0.9)])))
    vl.nen(vl.tron(vl.mau, '#8e1d05', vl.dai_mau(vl.thuoc('duoi'), [(0.1, 0.0), (0.9, 0.9)])))
    vl.nen(vl.tron(vl.mau, '#c48d62', vl.thuoc('thit')))
    _ao(vl, 'duoi', [(0.3, 0.85), (0.5, 0.15)])
    vl.dom('#4a1403', 0.56, 0.74, tl=1.2, bac=7, tho=0.65)
    vl.san(vl.nhieu(5, 5), 0.25, 0.04)
    return vl


def _con_tom(vl, i, guong):
    """Con tôm cong nằm nghiêng, chưa đặt chỗ. guong: 1 thì cong ngược chiều."""
    moc = np.array([0, 0.05, 0.2, 0.35, 0.5, 0.64, 0.77, 0.92, 1.001])
    n, k = 260, 40
    t = np.linspace(0, 1, n)
    g = np.radians(-38 + 250 * t ** 1.08)
    R = 1.27 - 0.27 * t
    D = np.stack([R * np.cos(g), R * np.sin(g), 0.1 * np.sin(t * 4 + i)], 1)
    r = np.interp(t, [0, 0.02, 0.05, 0.09, 0.3, 0.55, 0.8, 0.95, 1], [0.34, 0.42, 0.5, 0.63, 0.68, 0.57, 0.39, 0.27, 0.2])
    v, f = ong(D, r, k, 0.92)
    goc = np.linspace(0, TAU, k, endpoint=False)
    # Mỗi đốt vỏ chờm lên đốt sau, mép vỏ cong về phía bụng
    te = np.clip(t[:, None] + 0.022 * np.cos(2 * goc), 0, 1)
    so = np.clip(np.searchsorted(moc, te, side='right') - 1, 0, 7)
    pha = (te - moc[so]) / (moc[so + 1] - moc[so])
    ra = v[:n * k] - np.repeat(D, k, 0)
    v[:n * k] += ra * (0.085 * np.where(so == 0, 0.3, pha).ravel() ** 1.6 - 0.03 + 0.035 * fbm(v[:n * k], 1.4, 3, i * 7))[:, None]
    v[-2] += (D[4] - D[0]) / np.linalg.norm(D[4] - D[0]) * 0.04
    dot = np.where(so == 0, 0.5, pha).ravel()
    bung = np.tile((1 - np.cos(goc)) / 2, n) ** 2
    thit = np.repeat(0.7 * _buoc(-t, -0.02, -0.008), k)
    duoi = np.repeat(_buoc(t, 0.8, 1.0) * 0.5, k)
    # Hai số nối thêm là của tâm nắp đầu và tâm nắp đuôi
    phan = [(v, f, np.append(dot, [0.5, 0.9]), np.append(bung, [0, 0]), np.append(thit, [0.7, 0]), np.append(duoi, [0, 0.6]))]

    def them(v, f, **co):
        phan.append((v, f, *[np.broadcast_to(co.get(x, 0.0), len(v)) for x in ('dot', 'bung', 'thit', 'duoi')]))

    # Quạt đuôi năm cánh
    h = D[-1] - D[-12]
    h /= np.linalg.norm(h)
    ngang = np.cross(h, [0, 0, 1]) * 0.9 + np.array([0, 0, 0.42])
    for a, dai_, rong in ((-0.62, 1.0, 0.27), (0.62, 1.0, 0.27), (-0.3, 1.15, 0.27), (0.3, 1.15, 0.27), (0.0, 0.85, 0.18)):
        huong = h * math.cos(a) + ngang * math.sin(a)
        P = tron_muot([D[-1] - h * 0.15, D[-1] + huong * 0.35 * dai_ + [0, 0, 0.05], D[-1] + huong * dai_ + [0, 0, -0.08]], 22)
        u = np.linspace(0, 1, 22)
        v2, f2 = dai(P, rong * np.sin(np.pi * np.clip(u * 0.78 + 0.1, 0, 1)) ** 0.8, 0.3, 9)
        them(v2, f2, duoi=np.repeat(0.45 + 0.6 * u, 9))
    # Chân bơi ở mặt bụng
    for q in (30, 62, 96, 128, 160, 190):
        vao = -np.array([math.cos(g[q]), math.sin(g[q]), 0])
        doc = (D[q + 3] - D[q]) / np.linalg.norm(D[q + 3] - D[q])
        for b in (-1, 1):
            P = tron_muot([D[q] + vao * r[q] * 0.8 + [0, 0, 0.16 * b], D[q] + vao * (r[q] + 0.14) + doc * 0.08 + [0, 0, 0.2 * b], D[q] + vao * (r[q] + 0.24) + doc * 0.28 + [0, 0, 0.14 * b]], 12)
            them(*ong(P, 0.085 * np.sin(np.linspace(0.6, 2.9, 12)) + 0.01, 8, 0.5), bung=0.55, duoi=0.25)
    V, F = gop([p[:2] for p in phan])
    V *= 1.07
    if guong:
        V[:, 0] *= -1
        F = [m[::-1] for m in F]
    return _gan(luoi('tom', V, F, vl.m), **{ten: np.concatenate([p[j] for p in phan]) for j, ten in enumerate(('dot', 'bung', 'thit', 'duoi'), 2)})


def tom_rim():
    vl = _vl_tom()
    ds = []
    for i, (guong, *cho) in enumerate([(0, -1.95, 1.3, 0.74, 4, 3, -8), (1, 1.75, 1.55, 0.74, 3, -4, 16), (0, -1.7, -1.35, 0.78, -3, 5, 58), (1, 1.75, -1.4, 0.78, 0, -5, -16), (0, 0.1, 0.45, 1.85, 10, 5, 34)]):
        ds.append(dat(_con_tom(vl, i, guong), *cho))
    _vung(3.75, '#2c0a02', '#7d3208', ty=0.82, lech=20, day=0.12)
    H = _mat(ds, 0.35)
    _loc(hanh_la(26, 3.3, H, day=0.55, co=0.72))
    _loc(vun(60, 3.4, H, ['#e8cc8c', '#c98f3e', '#a8641c'], 0.085, ty=0.9, day=0.55))


# ---------- Đậu phụ ----------
def _vl_dau():
    vl = VL('dau', bong=0.46, sss=0.12, tam=0.25, mau_sss=(1, 0.7, 0.35), ao=0.3, bong_ao=0.25)
    vl.van([(0.3, '#7a3f0b'), (0.42, '#b27322'), (0.55, '#cc9743'), (0.7, '#e2bf7d')], tl=1.1, bac=8, tho=0.66)
    lom = vl.tinh('MULTIPLY', vl.tinh('SUBTRACT', vl.nhieu(2.0, 7, 0.7), 0.5), 1.4)
    vl.nen(vl.tron(vl.mau, '#53270a', vl.dai_mau(vl.tinh('ADD', vl.thuoc('canh'), lom), [(0.25, 0.0), (0.95, 0.92)])))
    vl.nen(vl.tron(vl.mau, vl.dai_mau(vl.nhieu(3, 4), [(0.32, '#b9bfca'), (0.45, '#ccd3de'), (0.7, '#dbe1ea')]), vl.dai_mau(vl.thuoc('ruot'), [(0.35, 0.0), (0.6, 1.0)])))
    vl.san(vl.o_te(4.5), 0.25, 0.05).san(vl.nhieu(6, 7, 0.72), 0.4, 0.05)
    return vl


def _dau_phu(rong, i, vl, nhat_cat=None, ho=None):
    """Miếng đậu rán: cạnh phồng giòn, mặt hơi lõm. nhat_cat: (cách tâm, độ vát) lộ ruột trắng. ho: miệng nhồi ở mặt trên."""
    v, f = hop(rong, 7, 10)
    h = np.asarray(rong) / 2
    q = np.sort(np.abs(v) / h, 1)[:, 1]
    canh = _buoc(q, 0.72, 1.0)
    goc = v.copy()
    n = phap(v, f)
    v = v + n * (0.1 * fbm(v, 0.6, 3, i * 9) - 0.09 * (1 - q ** 3) + 0.05 * fbm(v, 1.9, 4, i * 5) + 0.03 * np.maximum(0, nhieu(v, 4.5, i)) + 0.05 * canh * nhieu(v, 1.8, i * 3))[:, None]
    ruot = np.zeros(len(v))
    if nhat_cat:
        cach, vat = nhat_cat[0], math.tan(math.radians(nhat_cat[1]))
        mat_cat = -cach + v[:, 2] * vat
        trong = v[:, 1] < mat_cat
        ria = np.minimum(h[0] - np.abs(goc[:, 0]), h[2] - np.abs(goc[:, 2]))
        v[:, 1] = np.where(trong, mat_cat + 0.05 * _buoc(ria, 0.05, 0.3) * (1 + 1.6 * fbm(v, 2.4, 4, i)), v[:, 1])
        ruot = trong * _buoc(ria, 0.03, 0.2)
        canh = np.where(trong, 0.35, canh)
    if ho:
        d = (np.abs(v[:, 0]) / ho[0]) ** 3 + (np.abs(v[:, 1]) / ho[1]) ** 3
        v[:, 2] -= (goc[:, 2] > h[2] * 0.6) * 0.7 * _buoc(1 - d, 0, 0.4)
        canh = np.maximum(canh, 0.7 * np.exp(-((d - 1) / 0.25) ** 2) * (goc[:, 2] > h[2] * 0.6))
    o = _gan(luoi('dau', v, f, vl.m), canh=canh, ruot=ruot)
    o.data.set_sharp_from_angle(angle=math.radians(50))
    return o


def _vl_nhoi():
    nhan = VL('nhan', bong=0.38, sss=0.08, tam=0.2, ao=0.6, bong_ao=0.18)
    nhan.van([(0.3, '#2f1006'), (0.44, '#5b2a14'), (0.58, '#83482a'), (0.75, '#a87450')], tl=1.9, bac=8, tho=0.72)
    nhan.dom('#2f6a18', 0.67, 0.7, tl=2.6, bac=2).dom('#0f0906', 0.68, 0.7, tl=2.2, bac=2)
    nhan.san(nhan.nhieu(3.2, 7, 0.7), 0.8, 0.12)
    return nhan


def _nhoi(vl, i):
    """Cục thịt nhồi vun lên ở miệng miếng đậu."""
    v, f = cau(7)
    v = np.sign(v) * np.abs(v) ** [0.8, 0.8, 1] * [1.2, 1.7, 0.72]
    v += phap(v, f) * (0.16 * fbm(v, 1.1, 3, i * 6) + 0.07 * (1 - np.abs(fbm(v, 2.6, 3, i * 3))))[:, None]
    return luoi('nhoi', v, f, vl.m)


def _vl_sot_ca():
    sot = VL('sotca', bong=0.32, sss=0.05, tam=0.15, mau_sss=(1, 0.2, 0.08), ao=0.5, bong_ao=0.12)
    sot.van([(0.32, '#5e0f03'), (0.52, '#8a2409'), (0.72, '#ad4a1c')], tl=1.3, bac=6)
    sot.san(sot.nhieu(3.5, 6), 0.5, 0.08)
    return sot


def _ca_chua(x, y, z):
    """Cà chua thái hạt lựu đặt tại các điểm cho."""
    ca = VL('cachua', bong=0.34, sss=0.1, tam=0.2, mau_sss=(1, 0.2, 0.08), ao=0.45, bong_ao=0.12)
    ca.nen(ca.dai_mau(ca.thuoc('rieng'), [(0, '#8c1203'), (0.6, '#ab2a0b'), (1, '#c4602a')]))
    v, f = hop((1, 1, 1), 5, 3)
    v = v * (1 + 0.25 * nhieu(v, 2.0)[:, None])
    n = len(x)
    return rai('cachua', (v, f), np.stack([x, y, z], 1), [xoay(*ngau(-0.5, 0.5, 2), ngau(0, 6)) for _ in range(n)], np.stack([ngau(0.35, 0.6, n), ngau(0.3, 0.5, n), ngau(0.2, 0.32, n)], 1), ca.m)


def dau_nhoi():
    vl, nhan = _vl_dau(), _vl_nhoi()
    ds = []
    for i, (x, y, c) in enumerate([(-1.75, 0.25, 11), (1.75, 0.0, -8)]):
        ds.append(dat(_dau_phu((3.1, 4.1, 1.75), i + 1, vl, ho=(1.02, 1.5)), x, y, 0.95, 0, 0, c))
        ds.append(dat(_nhoi(nhan, i), x, y, 1.62, 0, 0, c))
    _trum(ds, [(-1.6, -0.75, 0.8), (-2.05, 1.25, 0.45), (1.5, 1.0, 0.75), (1.8, -1.15, 0.6)], _vl_sot_ca().m, day=0.11, lech=4)
    _vung(4.1, '#7a1a05', '#b0441a', ty=0.8, lech=26, day=0.2)
    x, y = nem_diem(26, 3.6, 0.8, 0.35)
    _ca_chua(x, y, tren_vat(ds, x, y, 0.12) + 0.1)
    _loc(hanh_la(34, 3.0, _mat(ds, 0.35), co=0.75))


def dau_ran():
    vl = _vl_dau()
    ds = []
    for i, (cho, cat) in enumerate([((-1.95, 0.6, 0.86, 0, 0, 9), None), ((1.85, 0.85, 0.86, 0, 0, -13), None), ((-0.15, -1.95, 0.86, 0, 0, 5), None), ((0.45, 1.0, 2.52, 3, -2, 14), (0.95, 32))]):
        ds.append(dat(_dau_phu((ngau(3.2, 3.4), ngau(2.6, 2.75), 1.65), i + 1, vl, nhat_cat=cat), *cho))
    _loc(hanh_la(20, 3.2, _mat(ds), co=0.72))
