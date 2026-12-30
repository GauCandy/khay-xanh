# Rau: rau muống, bắp cải, đậu cô ve, giá đỗ, ngô, dưa góp. Mỗi hàm dựng một phần ăn quanh gốc toạ độ, đơn vị cm.
# Rau muống, bắp cải, giá đỗ, ngô xếp lần lượt từng mẩu lên một bản đồ độ cao (Dong): mẩu sau gác lên mẩu trước nên gò tự vun.
# Đậu cô ve và dưa góp thả rơi bằng vật lý (_tha_roi).
import math
import bpy
import numpy as np
from nen import VL, cau, dat, fbm, hop, khung_duong, luoi, mat_go, mau, nem_diem, ngau, nhieu, tha, xoay

BUOC = 0.12  # khoảng cách hai điểm liền nhau trên một sợi


# ---------- Màu từng đỉnh ----------
def _m(h):
    return np.array(mau(h)[:3])


def _pha(t, moc):
    """Màu chuyển dần theo t, moc: [(vị trí, '#màu')]."""
    c = np.array([_m(h) for _, h in moc])
    return np.stack([np.interp(t, [p for p, _ in moc], c[:, k]) for k in range(3)], -1)


def _quet(C, h, k):
    """Quét màu h đè lên C với độ đậm k (0..1) tại từng đỉnh."""
    return C + (_m(h) - C) * np.clip(k, 0, 1)[..., None]


def _gom(ten, vl, ds, day=0.0):
    """Gộp nhiều mẩu (đỉnh, mặt, màu đỉnh) thành một vật. day: làm dày cho tấm mỏng."""
    n = np.cumsum([0] + [len(v) for v, _, _ in ds])
    o = luoi(ten, np.vstack([v for v, _, _ in ds]), np.vstack([np.asarray(f) + k for (_, f, _), k in zip(ds, n)]), vl)
    a = o.data.attributes.new('mau', 'FLOAT_COLOR', 'POINT')
    C = np.vstack([c for _, _, c in ds])
    a.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).astype(np.float32).ravel())
    if day:
        o.modifiers.new('day', 'SOLIDIFY').thickness = day
    return o


def _vl(ten, loang='#c8c8a8', k=0.6, tl=1.5, **kw):
    """Vật liệu lấy màu đỉnh, nhân thêm vết loang cho khỏi phẳng."""
    vl = VL(ten, **kw)
    c = vl._n('ShaderNodeAttribute', attribute_name='mau').outputs['Color']
    return vl.nen(vl.tron(c, vl.dai_mau(vl.nhieu(tl, 5, 0.62), [(0.32, loang), (0.66, '#ffffff')]), k, 'MULTIPLY'))


def _o_luoi(m, n, kin=False):
    """Mặt tứ giác của lưới m hàng n cột, kin: nối cột cuối về cột đầu."""
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n if kin else n - 1), indexing='ij')
    k = (j + 1) % n
    return np.stack([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j], -1).reshape(-1, 4)


# ---------- Đống rau ----------
def _dia(r, o):
    """Các ô trong vòng tròn bán kính r và độ khum của quả cầu tại đó."""
    a = np.arange(-math.ceil(r / o), math.ceil(r / o) + 1) * o
    x, y = (q.ravel() for q in np.meshgrid(a, a))
    d = r * r - x * x - y * y
    return x[d > 0], y[d > 0], np.sqrt(d[d > 0])


def _vat(g, vong, sa):
    """Sợi (1 chiều) hay lá (2 chiều) vắt trên mặt gồ ghề g. vong: độ cứng, sa: độ trĩu ở chỗ không có gì đỡ."""
    z = g.copy()
    for _ in range(vong):
        q = np.pad(z, 1, 'edge')
        m = (q[:-2] + 2 * z + q[2:]) / 4 if g.ndim == 1 else (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:] + 4 * z) / 8
        z = np.maximum(g, m - sa)
    return m


class Dong:
    O = 0.05

    def __init__(s, R, h, mu=0.6, ty=0.85, loi=0.35, m='#1b330a'):
        s.R, s.ty, s.H = R, ty, mat_go(R, h, mu, ty)
        t = np.arange(-6, 6, s.O)
        x, y = np.meshgrid(t, t, indexing='ij')
        L = mat_go(R * 0.68, h * loi, mu, ty)
        s.z, s.trong_go = L(x, y), s.H(x, y) > h * 0.35
        if loi:  # lõi tối màu lấp bên trong, nhìn qua khe không thấy đáy
            g, q = np.meshgrid(np.linspace(0, 2 * np.pi, 64, endpoint=False), R * 0.68 * np.linspace(0, 1, 30) ** 0.6)
            x, y = q * np.cos(g), ty * q * np.sin(g)
            luoi('loi', np.stack([x, y, L(x, y) * 0.95], -1).reshape(-1, 3), _o_luoi(30, 64, True), VL('loi', m, bong=0.7).m)
        s.go = s.H(*np.meshgrid(t, t, indexing='ij'))

    def day(s, du=0.0):
        """Gò đã vun đủ cao chưa."""
        return (s.go - s.z)[s.trong_go].mean() < du

    def _i(s, x):
        return np.clip(np.rint((np.asarray(x) + 6) / s.O).astype(int), 0, len(s.z) - 1)

    def xem(s, x, y):
        return s.z[s._i(x), s._i(y)]

    def dap(s, x, y, z):
        np.maximum.at(s.z, (s._i(x), s._i(y)), z)

    def trong(s, R, thu=14):
        """Chỗ đang trũng nhất so với gò cần vun."""
        x, y = nem_diem(thu, R, s.ty, 0.5)
        i = (s.H(x, y) - s.xem(x, y) + ngau(0, 0.3, thu)).argmax()
        return x[i], y[i]

    def vanh(s, x, y):
        """Hướng từ tâm ra (x, y) và chỗ đó gần mép tới đâu: 0 ở giữa, 1 ở mép."""
        return math.atan2(y, x), math.hypot(x, y) / s.R

    def cho_rac(s, R):
        """Chỗ rắc đồ trang trí: phải có rau ở dưới, không rơi ra khay."""
        for _ in range(30):
            x, y = nem_diem(1, R, s.ty, 0.5)
            if s.xem(x, y)[0] > 0.8:
                break
        return x[0], y[0]

    def duong(s, L, cong=1.0, run=0.5, be=0.12, thu=14, vung=0.9):
        """Đường đi trên mặt bằng dài L. Gần mép thì lượn theo vành chứ không chĩa ra ngoài. be: bẻ gắt tới đâu, 0 là sợi cứng."""
        m = int(L / BUOC) + 1
        x, y = nem_diem(thu, s.R * vung, 1, 0.5)
        g, u = ngau(0, 2 * np.pi, thu), ngau(-cong, cong, thu) / m
        w = nhieu(np.stack([np.tile(np.arange(m) * BUOC, thu), np.repeat(ngau(0, 90, thu), m), np.zeros(m * thu)], 1), 0.7).reshape(thu, m) * run * 0.4
        P = np.zeros((m, thu, 2))
        for i in range(m):
            P[i] = np.stack([x, y], 1)
            q = g - np.arctan2(y, x)
            g = g + u + w[:, i] + np.sign(np.sin(q)) * np.clip(np.cos(q), 0, 1) * np.clip((np.hypot(x, y) / s.R - 0.55) / 0.4, 0, 1.5) * be
            x, y = x + BUOC * np.cos(g), y + BUOC * np.sin(g) / s.ty
        if not be:
            P += P[0] - P.mean(0)
        r = np.hypot(P[..., 0], P[..., 1]) / s.R
        P[..., 1] *= s.ty
        diem = (s.H(P[..., 0], P[..., 1]) - s.xem(P[..., 0], P[..., 1])).mean(0) - 8 * np.maximum(0, r - 0.97).max(0) + ngau(0, 0.2, thu)
        return P[:, diem.argmax()]

    def gac(s, P, r, mem=0.002, vong=150):
        """Gác sợi bán kính r theo đường P lên đống, trả về đường trong không gian."""
        x, y, c = _dia(r, s.O)
        x, y = P[:, :1] + x, P[:, 1:] + y
        g = (s.xem(x, y) + c).max(1)
        z = _vat(g, vong, mem)
        s.dap(x, y, z[:, None] + c)
        return np.column_stack([P, z])

    def trai(s, X, Y, Z, day=0.04, vong=60, mem=0.004):
        """Trải tấm lá lên đống. Z: hình cong sẵn có của lá."""
        z = _vat(s.xem(X, Y) + day, vong, mem) + Z
        def min_(a):
            for _ in range(2):
                b = np.zeros((2 * a.shape[0] - 1, a.shape[1]))
                b[::2], b[1::2] = a, (a[1:] + a[:-1]) / 2
                a = b.T
            return a
        s.dap(min_(X), min_(Y), min_(z))
        return np.stack([X, Y, z], -1).reshape(-1, 3)

    def dat_len(s, x, y, a, day, lac=0.2):
        """Mẩu nhỏ rộng 2a, dày day nằm úp theo mặt đống: trả về chỗ đặt và ma trận xoay."""
        dx, dy, _ = _dia(a, s.O)
        g = s.xem(x + dx, y + dy)
        k = np.clip([(g * dx).sum() / (dx * dx).sum(), (g * dy).sum() / (dy * dy).sum()], -1.3, 1.3)
        z = np.quantile(g - k[0] * dx - k[1] * dy, 0.85) + day / 2
        s.dap(x + dx, y + dy, z + k[0] * dx + k[1] * dy + day / 2)
        n = np.array([-k[0], -k[1], 1]) / math.sqrt(1 + k[0] ** 2 + k[1] ** 2)
        t = np.cross([0, 1.0, 0], n)
        t /= np.linalg.norm(t)
        return np.array([x, y, z]), np.stack([t, np.cross(n, t), n], 1) @ xoay(ngau(-lac, lac), ngau(-lac, lac), ngau(0, 6.28))


# ---------- Hình từng mẩu ----------
def _than(D, r, canh=12, det=1.0, vuong=2.0, lom=0.0, vat=0.0):
    """Thân dài hai đầu cắt. vuong: tiết diện tròn (2) tới vuông (6), lom: ruột lõm vào, vat: cắt vát.
    Trả về đỉnh, mặt, vị trí dọc thân 0..1, tỉ lệ bán kính (nhỏ hơn 1 là mặt cắt), góc quanh thân."""
    n = len(D)
    r = np.broadcast_to(np.asarray(r, float), n)
    A, B = khung_duong(D)
    T = np.cross(A, B)
    dau = [(0.0, lom), (0.55, lom), (0.7, 0.0), (0.93, 0.0)]
    i = np.array([0] * 4 + list(range(n)) + [n - 1] * 4)
    q = np.array([a for a, _ in dau] + [1.0] * n + [a for a, _ in dau[::-1]])
    lui = np.array([b for _, b in dau] + [0.0] * n + [-b for _, b in dau[::-1]]) * r[i]
    g = np.linspace(0, 2 * np.pi, canh, endpoint=False)
    c, s = np.cos(g), np.sin(g)
    b = (np.abs(c) ** vuong + np.abs(s) ** vuong) ** (-1 / vuong)
    nghieng = lambda k, ha: vat and ngau(-vat, vat) * np.interp(k, [0, 4], [1, 0])[:, None] * np.cos(g + ha)[None] * (q * r[i])[:, None]
    lui = lui[:, None] + nghieng(i, ngau(0, 6)) + nghieng(n - 1 - i, ngau(0, 6))
    v = D[i][:, None] + (q * r[i])[:, None, None] * ((c * b)[None, :, None] * A[i][:, None] + det * (s * b)[None, :, None] * B[i][:, None]) + lui[..., None] * T[i][:, None]
    m = len(i)
    return v.reshape(-1, 3), _o_luoi(m, canh, True), np.repeat(i / (n - 1), canh), np.repeat(q, canh), np.tile(g, m)


def _la(d, L, W, cuon=1.6, nhan=0.1, cot=9, **kw):
    """Phiến lá dài mềm, cuộn theo gân giữa. Trả về đỉnh, mặt, vị trí dọc lá và ngang lá."""
    P = d.duong(L, **kw)
    n = len(P)
    t, s = np.linspace(0, 1, n), np.linspace(-1, 1, cot)[None]
    A = np.gradient(P, axis=0)
    A = np.stack([-A[:, 1], A[:, 0]], 1) / np.linalg.norm(A, axis=1)[:, None]
    w = (W * np.sin(np.pi * t ** 0.7) ** 0.75 + 0.03)[:, None]
    th = (ngau(0.25, cuon) + 0.7 * nhieu(np.stack([t * L, 0 * t, np.full(n, ngau(0, 90))], 1), 0.8))[:, None] + 1e-3
    ngang, cao = w * np.sin(th * s) / th, w * (1 - np.cos(th * s)) / np.abs(th)
    X, Y = P[:, :1] + A[:, :1] * ngang, P[:, 1:] + A[:, 1:] * ngang
    S = np.broadcast_to(s, X.shape)
    f = nhieu(np.stack([X.ravel(), Y.ravel(), np.full(X.size, ngau(0, 90))], 1), 1.9).reshape(X.shape)
    v = d.trai(X, Y, cao + nhan * np.maximum(0, f + 0.25) * (0.3 + np.abs(S)), vong=40)
    return v, _o_luoi(n, cot), np.repeat(t, cot), S.ravel()


def _toi_lat(d, n, R, co=1.0):
    """Lát tỏi phi vàng, mép sém."""
    v0, f = cau(3)
    q = np.hypot(v0[:, 0], v0[:, 1])
    ds = []
    for _ in range(n):
        a, b = ngau(0.26, 0.36) * co, ngau(0.17, 0.24) * co
        v = v0 * [a, b, 0.05]
        v[:, 1] *= 1 - 0.35 * v0[:, 0]
        v[:, 2] += ngau(-0.5, 0.9) * v[:, 0] ** 2 + 0.03 * nhieu(v, 5, ngau(0, 50))
        T, Q = d.dat_len(*d.cho_rac(R), 0.2, 0.09, 0.25)
        C = _quet(_pha(q + 0.25 * nhieu(v, 5, ngau(0, 50)), [(0.3, '#f4e0a8'), (0.75, '#e8bd62'), (1.0, '#b8752a')]), '#9a5a1c', np.full(len(v), ngau(0, 0.35)))
        ds.append((v @ Q.T + T, f, C))
    vl = _vl('toi', '#d9b070', 0.5, 4, bong=0.4, sss=0.3, tam=0.15, mau_sss=(1, 0.7, 0.3), ao=0.25, bong_ao=0.25)
    _gom('toi', vl.m, ds)


def _toi_bam(d, n, R):
    """Tỏi băm phi vàng."""
    v0, f = cau(2)
    ds = []
    for _ in range(n):
        v = v0 * (1 + 0.5 * nhieu(v0, 1.4, ngau(0, 90))[:, None]) * ngau(0.05, 0.1) * [ngau(1, 1.5), 1, 0.75]
        T, Q = d.dat_len(*d.cho_rac(R), 0.08, 0.08, 0.4)
        ds.append((v @ Q.T + T, f, np.tile(_pha(ngau(), [(0, '#f2dca0'), (0.6, '#dfae52'), (1, '#b06c22')]), (len(v), 1))))
    _gom('toi-bam', _vl('toib', '#d9b070', 0.4, 6, bong=0.45, sss=0.2, tam=0.1, mau_sss=(1, 0.7, 0.3), ao=0.2).m, ds)


def _hanh(d, n, R, co=1.0):
    """Hành lá thái khoanh, có khoanh bẹp, có khoanh nằm nghiêng."""
    k = 16
    g = np.linspace(0, 2 * np.pi, k, endpoint=False)
    ds = []
    for _ in range(n):
        h, r, vat = ngau(0.05, 0.13), ngau(0.12, 0.18) * co, ngau(-0.35, 0.35)
        vong = [(r, -h), (r, h), (r * 0.72, h), (r * 0.66, -h), (r, -h)]
        v = np.vstack([np.stack([q * np.cos(g), q * np.sin(g) * ngau(0.6, 0.62), np.full(k, z)], 1) for q, z in vong])
        v[:, 2] += vat * v[:, 0]
        T, Q = d.dat_len(*d.cho_rac(R), 0.13, 2 * h * 0.8, 0.7)
        c = ngau()
        ngoai, trong = _pha(c, [(0, '#2c6417'), (0.6, '#4f8f27'), (1, '#8fb84e')]), _pha(c, [(0, '#7fae4a'), (1, '#c9dc92')])
        ds.append((v @ Q.T + T, _o_luoi(5, k, True), np.repeat([ngoai, ngoai, trong, trong, ngoai], k, 0)))
    _gom('hanh', _vl('hanh', '#b8c890', 0.4, 4, bong=0.35, sss=0.25, tam=0.12, mau_sss=(0.5, 1, 0.3), ao=0.3, bong_ao=0.2).m, ds)


# ---------- Món ----------
# Mỗi _xep_* xếp món lên một đống d bất kỳ, tối đa so mẩu, để phần ăn và chậu đầy (quay_rau.py) dùng chung.
def _soc(v, t, g, L, k=0.3):
    """Sọc xơ mờ chạy dọc thân."""
    return k * nhieu(np.stack([np.cos(g) * 2.2, np.sin(g) * 2.2, t * L * 0.5 + ngau(0, 90)], 1))


def _xep_rau_muong(d, so, du):
    than, la = [], []
    for i in range(so):
        if d.day(du):
            break
        if i % 9 in (0, 3, 5, 7):
            L = ngau(2.8, 5.6)
            r = ngau(0.115, 0.18)
            D = d.gac(d.duong(L, 0.8, 0.45, 0.08), r, 0.0022)
            t = np.linspace(0, 1, len(D))
            mat = np.exp(-((((t * L + ngau(0, 2.4)) % 2.6) - 1.3) / 0.12) ** 2)  # mắt cọng
            v, f, t, q, g = _than(D, r * (1 + 0.2 * mat + 0.12 * nhieu(D, 1.3)), 14, ngau(0.68, 0.9), lom=0.9, vat=0.8)
            C = _pha(np.clip(ngau(-0.1, 0.7) + 0.3 * t + _soc(v, t, g, L), 0, 1), [(0, '#456f1f'), (0.45, '#6f9432'), (1, '#afc266')])
            C = _quet(_quet(C, '#d3dc9c', (q < 0.95) * 0.7), '#24400c', (q < 0.6) * 0.85)
            than.append((v, f, C))
        else:
            v, f, t, s = _la(d, ngau(2.6, 4.8), ngau(0.2, 0.38), 2.1, 0.16, cong=1.6, run=0.9, be=0.18)
            C = _pha(np.clip(ngau(0, 0.9) + 0.25 * nhieu(v, 1.2), 0, 1), [(0, '#1d420e'), (0.5, '#2f6016'), (1, '#4c7d20')])
            gan = np.exp(-(s / 0.1) ** 2) * (1 - t) * 0.8 + 0.22 * np.exp(-((((t * 9 + np.abs(s) * 0.9) % 1) - 0.5) / 0.12) ** 2)
            la.append((v, f, _quet(C, '#8fae4c', gan)))
    c = _vl('cong', '#9aa860', 0.55, 1.6, bong=0.42, sss=0.3, tam=0.18, mau_sss=(0.6, 1, 0.25), ao=0.3, bong_ao=0.18)
    c.san(c.nhieu(9, 4), 0.25, 0.02)
    _gom('cong', c.m, than)
    l = _vl('la', '#8c9a60', 0.6, 1.8, bong=0.4, sss=0.2, tam=0.1, mau_sss=(0.5, 1, 0.2), ao=0.4, bong_ao=0.18)
    l.san(l.nhieu(5, 6, 0.65), 0.5, 0.05)
    _gom('la', l.m, la, 0.025)


def rau_muong():
    d = Dong(4.0, 2.05, 0.6)
    _xep_rau_muong(d, 190, -0.2)
    _toi_lat(d, 9, 2.7)
    _toi_bam(d, 26, 3.1)


def _mieng(d, a, b, cuon, m=40, n=28, bo=0):
    """Miếng bắp cải thái bản dài 2a rộng 2b: nửa cuống dày trắng, nửa lá xanh, mép cuộn. bo: bo tròn góc, càng nhỏ càng tròn, 0 là để vuông. Trả về đỉnh, mặt, màu."""
    def cong_mep(t, nua, c1, c2):
        th = np.where(t > 0, c1, c2) * np.clip((np.abs(t) - 0.3) / 0.7, 0, 1) ** 1.4
        k = nua * (t[1] - t[0])
        x, z = np.cumsum(np.cos(th)) * k, np.cumsum(np.sin(th) * np.sign(t)) * k
        return x - x[len(t) // 2], z - z[len(t) // 2]
    u, w = np.linspace(-1, 1, m), np.linspace(-1, 1, n)
    x, zx = cong_mep(u, a, ngau(0, cuon), ngau(-0.2, 0.5))
    y, zy = cong_mep(w, b, ngau(-0.3, cuon), ngau(-0.3, cuon * 0.8))
    U, W = np.meshgrid(u, w, indexing='ij')
    so = ngau(0, 90)
    N = lambda tl, k: nhieu(np.stack([U.ravel() * a, W.ravel() * b, np.full(U.size, so + 7 * k)], 1), tl).reshape(U.shape)
    X = x[:, None] * (1 + ngau(-0.2, 0.2) * W) + 0.2 * N(0.9, 1)
    Y = y[None] * (1 + ngau(-0.1, 0.3) * U) + 0.22 * N(0.9, 2)
    gan = np.exp(-(W * b / (0.13 * (1.3 - U))) ** 2)  # gân giữa, to ở phía cuống
    nhanh = np.exp(-((((U * a * 1.3 - np.abs(W) * b * 1.1 + 9) % 1) - 0.5) / 0.08) ** 2) * (1 - gan)
    xanh = np.clip((U + 1) / 2 * ngau(0.6, 1.3) + ngau(-0.25, 0.4) + 0.3 * N(1.1, 3), 0, 1)
    Z = zx[:, None] + zy[None] * 0.8 + 0.26 * N(1.7, 4) * (0.4 + xanh) + 0.09 * N(4, 5) * (0.3 + xanh) + 0.08 * gan + 0.06 * nhanh
    if bo:
        tron = np.maximum(1, (np.abs(U) ** bo + np.abs(W) ** bo) ** (1 / bo))
        X, Y = X / tron, Y / tron
    x0, y0 = d.trong(d.R - 0.75 * a)
    g, ria = d.vanh(x0, y0)
    g = g + np.pi / 2 + ngau(-1, 1) * (2.2 - 1.6 * ria)  # sát mép thì nằm dọc theo vành
    v = d.trai(X * math.cos(g) - Y * math.sin(g) + x0, X * math.sin(g) + Y * math.cos(g) + y0, Z - Z.min() * 0.6, 0.06, 200, 0.0008)
    C = _pha(xanh, [(0, '#f1f3e0'), (0.3, '#d9e7ab'), (0.62, '#a9c865'), (1, '#6a9a30')])
    C = _quet(_quet(C, '#f6f7e8', gan * 0.9), '#f0f4d6', nhanh * 0.9)
    mep = np.maximum(np.abs(U), np.abs(W)) ** 8
    C = _quet(C, '#a8742c', mep * np.clip(N(1.3, 6) * 2.2 - 0.35, 0, 0.55))  # mép xém lửa
    return v, _o_luoi(m, n), C.reshape(-1, 3)


def _ca_rot_soi(d, n):
    """Cà rốt thái sợi."""
    ds = []
    for _ in range(n):
        r = ngau(0.075, 0.105)
        D = d.gac(d.duong(ngau(1.6, 2.6), 1.0, 0.5, 0, 5, 0.75), r + 0.02, 0.003)
        v, f, t, q, _ = _than(D, r, 12, 0.85, 4.5, vat=0.5)
        ds.append((v, f, np.tile(_pha(ngau(), [(0, '#d9630f'), (1, '#f39a35')]), (len(v), 1))))
    return ds


def _xep_bap_cai(d, so, du, bo=0):
    la, cr = [], []
    for i in range(so):
        if d.day(du):
            break
        la.append(_mieng(d, ngau(0.6, 1.15), ngau(0.38, 0.72), 2.4, bo=bo))
        if i > 25 and i % 6 == 0:
            cr += _ca_rot_soi(d, 1)
    cr += _ca_rot_soi(d, 4)
    vl = _vl('bc', '#cfdca0', 0.45, 1.3, bong=0.38, sss=0.4, tam=0.13, mau_sss=(0.9, 1, 0.5), ao=0.3, bong_ao=0.18)
    luoi_gan = vl.o_te(3.4, 'DISTANCE_TO_EDGE')
    vl.nen(vl.tron(vl.mau, '#eef3d0', vl.dai_mau(luoi_gan, [(0.0, 0.2), (0.09, 0.0)])))
    vl.san(vl.dai_mau(luoi_gan, [(0.0, 1.0), (0.2, 0.0)]), 0.22, 0.04).san(vl.nhieu(4, 5, 0.6), 0.3, 0.04)
    _gom('bc', vl.m, la, 0.05)
    _gom('cr', _vl('cr', '#e0a060', 0.4, 3, bong=0.35, sss=0.35, tam=0.2, mau_sss=(1, 0.4, 0.1), ao=0.35, bong_ao=0.18).m, cr)


def bap_cai():
    d = Dong(3.85, 2.1, 0.9, loi=0.35, m='#6f8436')
    _xep_bap_cai(d, 150, -0.3)
    _hanh(d, 20, 3.1)


def _tha_roi(tho, d, cao, *a, nam=0, **kw):
    """Thả các bản thô, trả về hàm đưa bản chi tiết tới chỗ bản thô nằm lại. Mẩu văng xa, dựng dốc (càng ra rìa càng khắt khe) hay lọt dưới đáy thì bỏ (None)."""
    tha(tho, *a, **kw)
    if nam:  # bỏ lòng chảo đi cho mẩu ngoài rìa nằm hẳn xuống khay
        tha(tho, 7, khung=nam, ma_sat=2)
    M = [np.array(o.matrix_world) for o in tho]
    for o in tho:
        bpy.data.objects.remove(o)

    def dua(i, v):
        v = v @ M[i][:3, :3].T + M[i][:3, 3]
        if np.hypot(v[:, 0] / d.R, v[:, 1] / d.R / d.ty).max() > 1 or np.ptp(v[:, 2]) > cao * (1.35 - math.hypot(v[:, 0].mean(), v[:, 1].mean() / d.ty) / d.R) or v[:, 2].min() < -0.12:
            return None
        d.dap(*v.T)
        return v
    return dua


def _qua_dcv(i):
    """Một khúc đậu cô ve nằm dọc trục x. Trả về đỉnh, mặt, màu, đường giữa và bán kính."""
    L, r = ngau(2.2, 3.7), ngau(0.24, 0.3)
    n = int(L / BUOC) + 1
    t = np.linspace(0, 1, n)
    x = (t - 0.5) * L
    D = np.stack([x, 0.09 * ngau(-1, 1) * (x * x - L * L / 12) + 0.12 * nhieu(np.stack([x, 0 * x, 0 * x + i * 3], 1), 0.6), 0.04 * ngau(-1, 1) * (x * x - L * L / 12)], 1)
    hat = np.sin(t * L * 2 * np.pi / 0.85 + ngau(0, 6))  # hạt bên trong đội vỏ lên
    R = r * (1 + 0.06 * hat + 0.06 * nhieu(D + i, 1.6))
    if ngau() < 0.4:  # khúc có chóp quả
        R = R * np.interp(np.arange(n), [0, 1, 3, 9], [0.14, 0.2, 0.55, 1])
    v, f, t, q, g = _than(D, R, 16, 0.82, lom=0.14, vat=0.9)
    nhan = fbm(np.stack([t * L * 0.8, np.cos(g) * 1.3, np.sin(g) * 1.3 + i * 5], 1), 1.7, 3)
    tam = np.repeat(np.vstack([D[[0] * 4], D, D[[-1] * 4]]), 16, 0)
    v = tam + (v - tam) * (1 + 0.13 * np.minimum(nhan, 0.1) * (q > 0.95))[:, None]
    C = _pha(np.clip(ngau(0.05, 0.95) + 0.25 * nhan, 0, 1), [(0, '#35611a'), (0.5, '#528225'), (1, '#83a63f')])
    C = _quet(C, '#a3bd62', np.exp(-((g - np.pi / 2) / 0.14) ** 2) * 0.5)  # đường chỉ dọc quả
    C = _quet(C, '#6b5320', np.clip(nhieu(v + i, 1.7, 5) * 3 - 1.0, 0, 0.6))  # chỗ xém
    C = _quet(_quet(C, '#c3d494', (q < 0.95) * 0.85), '#8fae58', (q < 0.6) * 0.4)
    return v, f, C, D, r


def _vl_dcv():
    vl = _vl('dcv', '#a0a868', 0.55, 1.4, bong=0.38, sss=0.25, tam=0.2, mau_sss=(0.5, 1, 0.25), ao=0.4, bong_ao=0.16)
    vl.san(vl.nhieu(6, 5, 0.6), 0.35, 0.035)
    return vl.m


def dau_co_ve():
    qua, tho = [], []
    for i in range(68):
        v, f, C, D, r = _qua_dcv(i)
        qua.append((v, f, C))
        a, k = i * 2.4, math.sqrt((i % 16) / 16) * (1.4 if i < 24 else 0.7)  # lớp trên dồn vào giữa cho thành gò
        o = luoi('tho', *_than(D[::4], r * 0.96, 8, 0.82)[:2])
        tho.append(dat(o, 1.4 * k * math.cos(a), 1.2 * k * math.sin(a), 0.4 + 0.5 * i, 0, ngau(-6, 6), ngau(0, 360)))
    d = Dong(4.3, 2, ty=0.86, loi=0)
    dua = _tha_roi(tho, d, 1.7, 3.1, 0.85, khung=150, thanh=3)
    _gom('dcv', _vl_dcv(), [(w, f, C) for i, (v, f, C) in enumerate(qua) if (w := dua(i, v)) is not None])
    _toi_lat(d, 11, 2.5)
    _toi_bam(d, 30, 2.8)


def _xep_gia_do(d, so, du):
    than, dau, he = [], [], []
    v0, f0 = cau(3)
    for i in range(so):
        if d.day(du):
            break
        if i % 7 == 3:
            v, f, t, s = _la(d, ngau(2.2, 3.4), ngau(0.1, 0.14), 1.0, 0.04, 5, cong=0.8, run=0.5, be=0.08)
            C = _pha(np.clip(ngau() + 0.2 * nhieu(v, 1.2), 0, 1), [(0, '#234f12'), (0.6, '#3b7120'), (1, '#5f9433')])
            he.append((v, f, _quet(C, '#9dbb66', np.exp(-(s / 0.3) ** 2) * 0.25)))
            continue
        r, L = ngau(0.095, 0.135), ngau(2.2, 3.7)
        D = d.gac(d.duong(L, 0.8, 0.45, 0.05), r, 0.007, 60)
        t = np.linspace(0, 1, len(D))
        v, f, t, q, g = _than(D, r * np.interp(t, [0, 0.12, 0.65, 0.85, 1], [0.75, 1, 0.9, 0.45, 0.16]), 10)
        C = _pha(np.clip(t + ngau(-0.08, 0.05), 0, 1), [(0, '#eef1d4'), (0.2, '#f7f7ec'), (0.75, '#f3f2e2'), (0.9, '#dfcfa4'), (1, '#b08a4c')])
        than.append((v, f, _quet(C, '#d6d2ae', np.clip(_soc(v, t, g, L, 0.8), 0, 0.5)) * ngau(0.9, 1.0)))
        if ngau() < 0.85:
            h = (D[0] - D[3]) / np.linalg.norm(D[0] - D[3])
            m = ngau(0, 1)
            for k in (-1, 1):  # hai mảnh hạt đậu hé ra
                Q = xoay(k * ngau(0.2, 0.7), -math.asin(np.clip(h[2], -0.6, 0.6)), math.atan2(h[1], h[0]) + k * ngau(0.1, 0.3))
                w = (v0 * [0.27, 0.11, 0.16]) @ Q.T + D[0] + h * 0.17 + Q @ [0, k * 0.07, 0.03]
                dau.append((w, f0, np.tile(_pha(m, [(0, '#ead468'), (0.5, '#f1e6a0'), (1, '#c8d070')]), (len(w), 1))))
            d.dap(*(D[0] + h * 0.17)[:2], D[0][2] + 0.14)
    vl = _vl('gia', '#e2dfc4', 0.4, 1.2, bong=0.3, sss=0.5, tam=0.22, mau_sss=(1, 0.97, 0.8), ao=0.4, bong_ao=0.14, trong=0.1)
    vl.san(vl.nhieu(6, 3), 0.15, 0.02)
    _gom('gia', vl.m, than)
    _gom('dau', _vl('daugia', '#d8bc60', 0.4, 5, bong=0.4, sss=0.3, tam=0.12, mau_sss=(1, 0.9, 0.35), ao=0.3, bong_ao=0.2).m, dau)
    _gom('he', _vl('he', '#8c9a60', 0.5, 2, bong=0.36, sss=0.2, tam=0.1, mau_sss=(0.5, 1, 0.2), ao=0.4, bong_ao=0.16).m, he, 0.03)


def gia_do():
    _xep_gia_do(Dong(3.95, 2.0, 0.6, loi=0.3, m='#7a7648'), 330, -0.15)


def _xep_ngo(d, so, du=0.0, min_=4):
    # Hạt ngô: chân nhỏ trắng ngà, mặt rộng hơi lõm, bẹp hai bên
    v0, f = hop((1, 1, 1), min_, 3.6)
    t = v0[:, 0] + 0.5
    v0 = np.stack([v0[:, 0] - 0.09 * np.exp(-(v0[:, 1] ** 2 + v0[:, 2] ** 2) * 16) * (v0[:, 0] > 0), v0[:, 1] * (0.46 + 0.54 * t ** 0.8), v0[:, 2] * (0.6 + 0.4 * t)], 1)
    hv, hf = hop((0.46, 0.46, 0.44), min_, 9)
    ngo, cr = [], []
    for i in range(so):
        if d.day(du):
            break
        x, y = d.trong(d.R * 0.94, 16)
        if i % 10 == 4:
            T, Q = d.dat_len(x, y, 0.24, 0.42, 0.5)
            v = hv * ngau(0.85, 1.1, 3)
            cr.append((v @ Q.T + T, hf, np.tile(_pha(ngau(), [(0, '#d85f10'), (1, '#f08f30')]), (len(v), 1))))
            continue
        T, Q = d.dat_len(x, y, 0.3, 0.4, 0.55)
        v = v0 * [ngau(0.72, 0.88), ngau(0.62, 0.78), ngau(0.42, 0.52)]
        v = v * (1 + 0.05 * nhieu(v, 3, i)[:, None]) @ xoay(ngau(-1.0, 1.0)).T
        k = ngau()
        C = _pha(t + 0.06 * nhieu(v, 5, i), [(0.02, '#efe3b0'), (0.25, '#f3d568'), (0.6, '#f7ca30'), (1, '#fbda58')]) * _pha(k, [(0, '#f0dca0'), (0.5, '#ffffff'), (1, '#fffbe8')])
        ngo.append((v @ Q.T + T, f, _quet(C, '#b5701c', np.clip(nhieu(v + T, 1.6, 3) * 2.5 - 1.0, 0, 0.5))))
    vl = _vl('ngo', '#eec070', 0.4, 2.5, bong=0.34, sss=0.35, tam=0.2, mau_sss=(1, 0.75, 0.15), ao=0.45, bong_ao=0.14)
    _gom('ngo', vl.m, ngo)
    c = _vl('cr', '#e0a060', 0.45, 4, bong=0.38, sss=0.3, tam=0.2, mau_sss=(1, 0.4, 0.1), ao=0.35, bong_ao=0.18)
    c.san(c.nhieu(7, 4), 0.25, 0.03)
    _gom('cr', c.m, cr)


def ngo_xao():
    d = Dong(4.0, 2.1, 0.6, loi=0.4, m='#a86a10')
    _xep_ngo(d, 600)
    _hanh(d, 42, 3.3, 1.15)


def _lat(R, day, vien, to, nua=False, k=108, vong=26):
    """Lát tròn mỏng. vien: bán kính theo góc, to: hàm tô màu theo (r, góc), nua: lát nửa vòng."""
    g = np.linspace(0, 2 * np.pi, k, endpoint=False)
    q = np.linspace(0.01, 0.965, vong)
    q = np.concatenate([q, [1.0, 1.0], q[::-1]])
    z = np.concatenate([np.full(vong, 0.5), [0.32, -0.32], np.full(vong, -0.5)]) * day
    Q, G = np.meshgrid(q, g, indexing='ij')
    x, y = R * Q * vien(G) * np.cos(G), R * Q * vien(G) * np.sin(G)
    v = np.stack([x, np.where(y < 0, y * 0.06, y) if nua else y, np.repeat(z, k).reshape(Q.shape)], -1).reshape(-1, 3)
    return v, _o_luoi(len(q), k, True)[:, ::-1], to(Q, G).reshape(-1, 3)


def _to_dua(Q, G):
    """Dưa chuột: vỏ xanh sẫm, ruột ba múi có hạt."""
    C = _pha(Q, [(0, '#d9e7b8'), (0.52, '#c3da98'), (0.62, '#e2edc8'), (0.85, '#d0e3ac'), (0.92, '#96bf66'), (0.965, '#4d8428'), (1, '#27591a')])
    x, y = Q * np.cos(G), Q * np.sin(G)
    for j in range(3):
        for k in np.linspace(-0.72, 0.72, 5):
            a, r = j * 2.094 + k + ngau(-0.05, 0.05), ngau(0.36, 0.44)
            dx, dy = x * math.cos(a) + y * math.sin(a) - r, -x * math.sin(a) + y * math.cos(a)
            e = np.sqrt((dx / 0.115) ** 2 + (dy / 0.048) ** 2)
            C = _quet(_quet(C, '#9dbc68', np.exp(-(np.maximum(0, e - 0.9) / 0.4) ** 2) * 0.8), '#f6f3d6', e < 1)
    return _quet(C, '#eef3d2', np.exp(-(Q / 0.08) ** 2) * 0.6)


def _to_ca_rot(Q, G):
    """Cà rốt: lõi vàng nhạt, tia toả ra."""
    tia = nhieu(np.stack([np.cos(G).ravel() * 9, np.sin(G).ravel() * 9, Q.ravel() * 0.6 + ngau(0, 50)], 1)).reshape(Q.shape)
    C = _pha(Q + 0.05 * tia, [(0, '#f9b24e'), (0.34, '#f7a23c'), (0.42, '#e0700f'), (0.5, '#f0861f'), (0.9, '#ee7c18'), (1, '#d8640c')])
    return _quet(C, '#fbb65a', np.clip(tia, 0, 1) * 0.6 * (Q > 0.45))


def _to_cu_cai(Q, G):
    """Củ cải trắng: trắng trong, vành mờ sát vỏ."""
    tia = nhieu(np.stack([np.cos(G).ravel() * 7, np.sin(G).ravel() * 7, Q.ravel() + ngau(0, 50)], 1)).reshape(Q.shape)
    return _quet(_pha(Q, [(0, '#e9ece2'), (0.25, '#f3f4ee'), (0.8, '#f1f3ea'), (0.86, '#c9d4b8'), (0.91, '#eef1e4'), (1, '#e2e8cf')]), '#cbd3bb', np.clip(tia * 1.6, 0, 0.75) * (Q > 0.12))


def _lat_dua(i):
    """Một lát dưa góp, lần lượt dưa chuột, cà rốt, củ cải. Trả về loại, đỉnh, mặt, màu và khuôn để dựng bản thô."""
    tron = lambda G: 1 + 0.012 * np.cos(3 * G) + 0.008 * np.cos(5 * G + 1)
    hoa = lambda G: 0.8 + 0.2 * np.abs(np.sin(3 * G)) ** 0.55
    kieu = {'dc': (1.12, tron, _to_dua, False), 'cr': (1.0, hoa, _to_ca_rot, False), 'dd': (1.2, tron, _to_cu_cai, False), 'nua': (1.35, tron, _to_cu_cai, True)}
    l = ('dc', 'cr', 'dd', 'cr', 'dc', 'nua')[i % 6]
    r, vien, to, nua = kieu[l]
    l = 'dd' if nua else l
    r, day = r * ngau(0.88, 1.06), ngau(0.15, 0.2)
    v, f, C = _lat(r, day, vien, to, nua)
    k = v[:, :2] @ [math.cos(i), math.sin(i)]
    v[:, 2] += ngau(-0.06, 0.1) * k ** 2
    return l, v, f, C, (r, day, vien, _to_cu_cai, nua)


def _vl_dua():
    vl = {
        'dc': _vl('dc', '#d3dda8', 0.4, 2, bong=0.26, sss=0.4, tam=0.2, mau_sss=(0.8, 1, 0.65), ao=0.45, bong_ao=0.1),
        'cr': _vl('cr', '#eaa860', 0.4, 2, bong=0.28, sss=0.35, tam=0.2, mau_sss=(1, 0.4, 0.1), ao=0.45, bong_ao=0.1),
        'dd': _vl('dd', '#e0e4d6', 0.4, 1.2, bong=0.26, sss=0.45, tam=0.16, mau_sss=(1, 1, 0.95), ao=0.45, bong_ao=0.1)}
    return {l: x.san(x.nhieu(5, 4), 0.2, 0.02).m for l, x in vl.items()}


def _ot_khoanh(d, cho):
    """Ớt đỏ thái khoanh, có màng trắng và hạt. cho: các chỗ (x, y) đặt ớt."""
    k, g = 28, np.linspace(0, 2 * np.pi, 28, endpoint=False)
    vh, fh = cau(2)
    ot, hat = [], []
    for x, y in cho:
        r = ngau(0.24, 0.34)
        vong = [(r, -0.06), (r, 0.05), (r * 0.94, 0.07), (r * 0.76, 0.06), (r * 0.72, -0.06), (r, -0.06)]
        v = np.vstack([np.stack([p * np.cos(g), p * np.sin(g) * 0.86, np.full(k, z)], 1) for p, z in vong])
        T, Q = d.dat_len(x, y, r, 0.12, 0.12)
        ot.append((v @ Q.T + T, _o_luoi(6, k, True), np.repeat([_m(h) for h in ('#b8140a', '#cf1d0e', '#d8301c', '#e8806a', '#d8301c', '#b8140a')], k, 0)))
        for a in ngau(0, 6.28, 4):
            w = (vh * [0.06, 0.05, 0.018] + [r * 0.55 * math.cos(a), r * 0.45 * math.sin(a), -0.02]) @ Q.T + T
            hat.append((w, fh, np.tile(_m('#f1e2ae'), (len(w), 1))))
    _gom('ot', _vl('ot', '#d89080', 0.3, 3, bong=0.25, sss=0.2, tam=0.1, mau_sss=(1, 0.1, 0.05), ao=0.5, bong_ao=0.1).m, ot)
    _gom('hat-ot', _vl('hot', '#e0d0a0', 0.3, 3, bong=0.4).m, hat)


def dua_gop():
    # Thả bản thô cho nhanh rồi thay bằng lát chi tiết ở đúng chỗ nó nằm lại
    ds, tho = [], []
    for i in range(50):
        l, v, f, C, khuon = _lat_dua(i)
        ds.append((l, v, f, C))
        o = luoi('tho', *_lat(*khuon, 22, 2)[:2])
        a, q = i * 2.4, math.sqrt((i % 18) / 18)
        tho.append(dat(o, 2.1 * q * math.cos(a), 1.7 * q * math.sin(a), 0.4 + 0.2 * i, ngau(-9, 9), ngau(-9, 9), ngau(0, 360)))
    d = Dong(4.2, 2, ty=0.88, loi=0)
    dua = _tha_roi(tho, d, 2.9, 2.1, 0.85, nam=50, khung=120, thanh=0.6)
    vl = _vl_dua()
    nhom = {l: [] for l in vl}
    for i, (l, v, f, C) in enumerate(ds):
        if (w := dua(i, v)) is not None:
            nhom[l].append((w, f, C))
    for l, x in nhom.items():
        _gom(l, vl[l], x)
    _ot_khoanh(d, [(2.5 * math.sqrt((i + 0.4) / 7) * math.cos(i * 2.4 + 0.6), 2.1 * math.sqrt((i + 0.4) / 7) * math.sin(i * 2.4 + 0.6)) for i in range(7)])
