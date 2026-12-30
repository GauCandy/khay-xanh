# Chậu đầy ở quầy của nhóm rau, cơm và canh. Dùng lại đúng từng cọng, từng lá, từng cuộn của phần ăn (rau.py, com_canh.py).
# Rau xếp lần lượt từng cọng lên bản đồ độ cao của cả lòng chậu (DongChau), nên thành chậu cũng đỡ rau như thật.
import math
import bpy
import numpy as np
import com_canh as cc
import rau
from khay import CHAU, SAU_CHAU
from nen import NGHIENG, VL, luoi, ngau, nhieu, fbm
from quay import long_chau, mon

TAN = math.tan(NGHIENG)  # vật cao hơn miệng chậu 1 cm thì trên hình lệch ra sau chừng này


def mep_chau(k, x, y):
    """Khoảng cách tới miệng chậu (âm là ở trong lòng) và hướng ra chỗ miệng gần nhất."""
    A, B = long_chau(k)
    r = CHAU[2] * k
    qx, qy = np.abs(x) - (A - r), np.abs(y) - (B - r)
    ax, ay = np.maximum(qx, 0), np.maximum(qy, 0)
    goc = (qx > 0) & (qy > 0)
    d = np.hypot(ax, ay) + np.minimum(np.maximum(qx, qy), 0) - r
    return d, np.arctan2(np.where(goc, ay, qy >= qx) * np.sign(y), np.where(goc, ax, qx > qy) * np.sign(x))


def mat_chau(k, d):
    """Độ cao của inox ở chỗ cách miệng chậu d, khớp với khay._tam."""
    t = np.clip(-d / (1.1 * k), 0, 1)
    return -SAU_CHAU * k * t * t * (3 - 2 * t) + 0.035 * k * np.exp(-((d / k - 0.12) / 0.1) ** 2)


def _nem(k, n, cach):
    """n điểm rải đều, cách miệng chậu ít nhất cach cm."""
    A, B = long_chau(k)
    x, y = ngau(-A, A, n * 3 + 30), ngau(-B, B, n * 3 + 30)
    i = np.flatnonzero(mep_chau(k, x, y)[0] < -cach)[:n]
    return x[i], y[i]


class DongChau(rau.Dong):
    """Đống rau phủ kín lòng chậu. R chỉ còn là mốc: chỗ nào hàm cũ xin bán kính R - x thì hiểu là cách miệng chậu ít nhất x cm.
    ria: mặt rau sát thành cao hơn miệng chậu bao nhiêu, vun: giữa vun lên thêm bao nhiêu, gon: gồ ghề, lop: dày bao nhiêu trên lõi,
    le: đứng cách miệng chậu gấp mấy lần khoảng cách cũ, sau: hạ dải sát thành sau xuống bao nhiêu,
    ben: mẩu cứng đứng cách miệng chậu ít nhất bao nhiêu (số âm), tran: trên hình được lấn ra vành sau tới đâu, để trống thì không xét."""

    def __init__(s, k, R=4.0, ria=-0.35, vun=1.0, gon=0.3, lop=1.4, m='#1b330a', so=3, le=1.0, sau=0.0, ben=-0.02, tran=None):
        s.R, s.k, s.B, s.le, s.ben, s.tran, s.soi = R, k, long_chau(k)[1], le, ben, tran, None
        s.W = long_chau(k)[0] + 1.0

        def H(x, y):
            x, y = np.asarray(x, float), np.asarray(y, float)
            t = np.clip(-mep_chau(k, x, y)[0] / s.B, 0, 1)
            P = np.stack([x.ravel(), y.ravel(), np.full(x.size, so * 5.3)], 1)
            return ria - sau * np.clip(1 - (s.B - y) / 2.5, 0, 1) ** 2 + vun * (1 - (1 - t) ** 2.4) + gon * fbm(P, 0.24, 2).reshape(x.shape) * np.clip(t * 5, 0, 1)

        s.H = H
        t = np.arange(-s.W, s.W, s.O)
        x, y = np.meshgrid(t, t, indexing='ij')
        d = mep_chau(k, x, y)[0]
        s.go, vo = H(x, y), mat_chau(k, d)
        L = np.maximum(vo, s.go - lop) if m else vo
        s.z, s.loi, s.kin, s.trong_go, s.ven = L, L.copy(), np.zeros(L.shape, bool), d < -0.35, (d < -0.25) & (d > -1.1) & (y < 0)
        if m:  # lõi tối màu lấp bên dưới, nhìn qua khe không thấy đáy
            c = slice(None, None, 3)
            q = [a[c, c] for a in (x, y, s.go - lop - 0.05, d)]
            f = rau._o_luoi(*q[0].shape)[:, ::-1]
            luoi('loi', np.stack(q[:3], -1).reshape(-1, 3), f[(q[3].ravel()[f] < -0.05).all(1)], VL('loi', m, bong=0.7).m)

    def day(s, du=0.0):
        """Đã đầy chưa. Dải sát thành trước phải đầy riêng, vì máy ảnh nhìn thẳng vào đó."""
        return super().day(du) and (s.go - s.z)[s.ven].mean() < du + 0.2

    def _i(s, x):
        return np.clip(np.rint((np.asarray(x) + s.W) / s.O).astype(int), 0, len(s.z) - 1)

    def trong(s, R, thu=14):
        x, y = _nem(s.k, thu * 3, (s.R - R) * s.le)
        i = (s.H(x, y) - s.xem(x, y) + ngau(0, 0.3, len(x))).argmax()
        return x[i], y[i]

    def vanh(s, x, y):
        d, g = mep_chau(s.k, x, y)
        return float(g), max(0.0, 1 + float(d) / 3)

    def cho_rac(s, R):
        x, y = _nem(s.k, 1, s.R - R)
        return x[0], y[0]

    def duong(s, L, cong=1.0, run=0.5, be=0.12, thu=14, vung=0.9):
        m = int(L / rau.BUOC) + 1
        x, y = _nem(s.k, thu * 3, s.R * (1 - vung))
        thu = len(x)
        g, u = ngau(0, 2 * np.pi, thu), ngau(-cong, cong, thu) / m
        w = nhieu(np.stack([np.tile(np.arange(m) * rau.BUOC, thu), np.repeat(ngau(0, 90, thu), m), np.zeros(m * thu)], 1), 0.7).reshape(thu, m) * run * 0.4
        P = np.zeros((m, thu, 2))
        for i in range(m):
            P[i] = np.stack([x, y], 1)
            d, h = mep_chau(s.k, x, y)
            q = g - h
            g = g + u + w[:, i] + np.sign(np.sin(q)) * np.clip(np.cos(q), 0, 1) * np.clip((1.6 + d) / 1.1, 0, 1.6) * be * 1.6
            x, y = x + rau.BUOC * np.cos(g), y + rau.BUOC * np.sin(g)
        if not be:
            P += P[0] - P.mean(0)
        d = mep_chau(s.k, P[..., 0], P[..., 1])[0]
        diem = (s.H(P[..., 0], P[..., 1]) - s.xem(P[..., 0], P[..., 1])).mean(0) - 8 * np.maximum(0, d + 0.2).max(0) + ngau(0, 0.2, thu)
        return P[:, diem.argmax()]


    def ven_truoc(s, n, cach, cach_goc):
        """n chỗ dọc thành trước và hai góc trước. Xếp trước tiên, để kẽ sát thành mà máy ảnh nhìn thẳng vào được lấp kín."""
        A, r = long_chau(s.k)[0], CHAU[2] * s.k
        q = (r - cach_goc) * math.sqrt(0.5)
        return [(x + ngau(-0.3, 0.3), cach * ngau(0.9, 1.1) - s.B) for x in np.linspace(1.9 - A, A - 1.9, n)[np.argsort(ngau(0, 1, n))]] + [(e * (A - r + q), r - s.B - q) for e in (1, -1)]

    def cho_ven(s, n, du=0.0):
        """n chỗ trong dải sát thành trước để thử, hoặc None khi dải đó đã đầy."""
        if (s.go - s.z)[s.ven].mean() < du:
            return None
        A = long_chau(s.k)[0] - 1.9
        return list(zip(ngau(-A, A, n), ngau(0.35, 1.5, n) - s.B))

    def che(s, P, r):
        """Ghi lại phần hình mà khúc tròn bán kính r, đường giữa P che mất. Mọi thứ chiếu theo hướng máy ảnh về mặt phẳng miệng chậu."""
        x, y, _ = rau._dia(r * 0.95, s.O)
        i = s._i((P[:, 1] + P[:, 2] * TAN)[:, None] + y / math.cos(NGHIENG))
        s.kin[s._i(P[:, :1] + x), i] = True

    def ho(s, lui=0.27):
        """Các chỗ (x, y) trên hình còn nhìn thấu xuống lõi hay đáy inox, cách miệng chậu hơn lui cm."""
        if s.soi is None:
            t = np.arange(len(s.z)) * s.O - s.W
            x, y = np.meshgrid(t, t, indexing='ij')
            c = y + s.loi * TAN
            i = (mep_chau(s.k, x, y)[0] < -0.2) & (mep_chau(s.k, x, c)[0] < -lui)
            s.soi = np.column_stack([x[i], c[i]])
        return s.soi[~s.kin[s._i(s.soi[:, 0]), s._i(s.soi[:, 1])]]

    def nam_len(s, p, cao, day, goc=0.5, thu=12, cho=None, nua=False, phat=None):
        """Chỗ một mẩu cứng nằm yên trên đống: tâm hạ thấp nhất mà không mẩu nào dưới nó bị xuyên.
        p: các điểm (x, y) phủ kín mẩu, cao: mặt dưới tại đó cách tâm mẩu bao nhiêu, day: bề dày, goc: dốc nhất, cho: chỉ thử các chỗ (x, y) này,
        nua: mẩu có một cạnh thẳng, sát thành thì quay cạnh đó vào trong, phat: hàm chấm điểm trừ theo các điểm mẩu sẽ phủ. Trả về chỗ đặt và ma trận xoay."""
        a = np.linspace(-goc, goc, 11)
        doc = np.array([(i, j) for i in a for j in a if i * i + j * j <= goc * goc])
        if np.ptp(p[:, 1]) < 0.8:  # khúc dài như que đậu chỉ chúc xuôi theo thân
            doc = np.column_stack([np.linspace(-goc, goc, 41), np.zeros(41)])
        tot = None
        dai, rong = np.ptp(p, 0) / 2
        x, y = _nem(s.k, thu * 6, rong)
        i = np.argsort(s.xem(x, y) - s.H(x, y) + ngau(0, 0.5, len(x)))[:thu]  # ngó những chỗ đang trũng trước
        for x, y in cho or zip(x[i], y[i]):
            d, h = mep_chau(s.k, x, y)
            c = ngau(0, 2 * np.pi)
            if d > -dai * 0.9:  # sát thành thì nằm dọc theo thành mới vừa
                c = h + np.pi / 2 + ngau(-0.5, 0.5) * -d / dai + (np.pi if ngau() < 0.5 else 0)
            if nua and d > -1.8:
                c = h - np.pi / 2 + ngau(-0.35, 0.35)
            cs, sn = math.cos(c), math.sin(c)
            q = p @ np.array([[cs, sn], [-sn, cs]]) + [x, y]
            if mep_chau(s.k, *q.T)[0].max() > (0.2 if cho and len(cho) == 1 and dai < 1.3 else s.ben):
                continue
            g = np.max(s.xem(*q.T)[:, None] + cao[:, None] - p @ doc.T, 0)
            i = g.argmin()
            if s.tran is not None and mep_chau(s.k, q[:, 0], q[:, 1] + (g[i] + p @ doc[i] - cao + day) * TAN)[0].max() > s.tran:
                continue
            diem = g[i] - float(s.H(x, y)) + ngau(0, 0.25) + (phat(q) if phat else 0)
            if tot is None or diem < tot[0]:
                tot = diem, x, y, g[i], c, doc[i], q
        if tot is None:
            return None
        _, x, y, z, c, (dx, dy), q = tot
        s.dap(*q.T, z + p @ [dx, dy] - cao + day)
        n = np.array([-dx, -dy, 1]) / math.sqrt(1 + dx * dx + dy * dy)
        t = np.array([1, 0, dx]) / math.sqrt(1 + dx * dx)
        return np.array([x, y, z]), np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]) @ np.stack([t, np.cross(n, t), n], 1)


# ---------- Rau xào ----------
@mon(1.5)
def rau_muong(k):
    d = DongChau(k, ria=-0.1, vun=1.5, gon=0.45)
    rau._xep_rau_muong(d, 1300, -0.2)
    rau._toi_lat(d, 26, 3.2)
    rau._toi_bam(d, 80, 3.4)


@mon(1.5)
def bap_cai(k):
    d = DongChau(k, 3.85, ria=-0.1, vun=1.5, gon=0.45, m='#48581f', le=1.45)
    rau._xep_bap_cai(d, 700, -0.3, 4.5)
    rau._hanh(d, 60, 3.2)


@mon(1.5)
def gia_do(k):
    d = DongChau(k, 3.95, ria=-0.1, vun=1.4, gon=0.45, lop=1.2, m='#7a7648')
    rau._xep_gia_do(d, 1700, -0.15)


@mon(1.5)
def ngo_xao(k):
    d = DongChau(k, 4.0, ria=0.0, vun=1.5, gon=0.5, lop=1.1, m='#6a3f08', le=0.7)
    rau._xep_ngo(d, 2200, 0.0, 3)
    rau._hanh(d, 130, 3.5, 1.15)


@mon(1.5)
def dau_co_ve(k):
    d = DongChau(k, ria=0.1, vun=1.3, gon=0.35, lop=1.6, m='#2c4a14', sau=0.3, tran=0.15)
    ds = []

    def them(i, cho=None, dai=1.0, phat=None):
        v, f, C, D, r = rau._qua_dcv(i)
        v, D = v * [dai, 1, 1], D * [dai, 1, 1]
        c, s = math.cos(a := ngau(0, 6.28)), math.sin(a)
        X = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
        v, D = v @ X.T, D @ X.T
        x, y, h = rau._dia(r, d.O)
        p = (D[:, None, :2] + np.stack([x, y], -1)).reshape(-1, 2)
        nam = d.nam_len(p, (h * 0.86 - D[:, 2:]).ravel(), np.tile(2 * h * 0.86, len(D)), thu=60, cho=cho, phat=phat)
        if nam:
            d.che(D @ nam[1].T + nam[0], r)
            ds.append((v @ nam[1].T + nam[0], f, C))

    A, B = long_chau(k)
    d.ven[:, d._i(1.3 - B):] = False
    r = CHAU[2] * k
    for i, x in enumerate((-3.3, 1.1, 3.3, -1.1, -4.4, 0, 4.4, -2.2, 2.2)):  # hai hàng dọc thành trước
        them(1800 + i, [(x + ngau(-0.2, 0.2), (0.36 if i < 4 else 1.05) - B)])
    for i in range(16):  # khúc ngắn men theo hai góc trước, hai vòng, hai lớp
        e, q, g = 1 if i % 2 else -1, r - (0.45, 1.0)[i // 6 % 2], math.radians((15, 45, 75)[i // 2 % 3] + ngau(-8, 8))
        them(1900 + i, [(e * (A - r + q * math.cos(g)), r - B - q * math.sin(g))], ngau(0.5, 0.62))
    for i in range(1000):
        if d.day(-0.25):
            break
        them(i, d.cho_ven(40, -0.1) if i % 4 == 0 else None)
    for i in range(i, i + 90):  # lấp nốt các kẽ còn nhìn thấu xuống lõi
        h = d.ho()
        if len(h) * d.O ** 2 < 3:
            break
        x, y = (h[ngau(0, len(h), 80).astype(int)] + ngau(-0.5, 0.5, (80, 2))).T
        them(i, list(zip(x, y - d.H(x, y) * TAN)), ngau(0.6, 1.0), lambda q: 2 * d.kin[d._i(q[:, 0]), d._i(q[:, 1] + d.H(*q.T) * TAN)].mean())
    rau._gom('dcv', rau._vl_dcv(), ds)
    rau._toi_lat(d, 32, 2.7)
    rau._toi_bam(d, 90, 3.0)


@mon(1.5)
def dua_gop(k):
    den = next(o for o in bpy.data.objects if o.name == 'chinh')
    den.location = -30, 14, 46  # đẩy xa và cao hơn: để gần thì góc trên trái và lát nghiêng về phía đèn cháy trắng, mất vân củ cải
    den.data.size *= 2.2
    den.data.energy *= 2.2 ** 2 * 0.5
    d = DongChau(k, ria=0.0, vun=1.4, gon=0.35, lop=1.3, m='#4e5a2c', sau=0.4, ben=-0.12, tran=0.1)
    loai = np.zeros(d.z.shape, int)  # lát trên cùng ở mỗi chỗ là loại nào, để cùng loại không dính thành mảng
    vl, nhom = rau._vl_dua(), {'dc': [], 'cr': [], 'dd': []}
    a = np.arange(-1.5, 1.5, 0.09)
    x, y = (q.ravel() for q in np.meshgrid(a, a))

    def them(i, cho=None):
        l, v, f, C, (r, day, vien, _, nua) = rau._lat_dua(i)
        trong = np.hypot(x, y) < r * 0.99 * vien(np.arctan2(y, x))
        if nua:
            trong &= y > -0.05
        p = np.column_stack([x[trong], y[trong]])
        giua = p.mean(0)
        ma = 1 + list(nhom).index(l)

        def phat(q):
            q = q.mean(0) + (q - q.mean(0)) * 1.3
            return (loai[d._i(q[:, 0]), d._i(q[:, 1])] == ma).mean() * (1.6 if l == 'dd' else 0.8)

        nam = d.nam_len(p - giua, np.full(len(p), day / 2 + 0.02), day + 0.03, 0.42, cho=cho, nua=nua, phat=phat)
        if nam:
            q = (p - giua) @ nam[1][:2, :2].T + nam[0][:2]
            loai[d._i(q[:, 0]), d._i(q[:, 1])] = ma
            if l == 'dd':
                C = C ** 1.4 * [0.99, 0.97, 0.91]  # ngả ngà, vân tia rõ hơn vì chậu nhìn ở cỡ nhỏ
            nhom[l].append(((v - [*giua, 0]) @ nam[1].T + nam[0], f, C))

    for i, cho in enumerate(d.ven_truoc(10, 0.95, 1.0) + d.ven_truoc(9, 1.1, 1.3)):
        them(i * 7, [cho])
    for i in range(700):
        if d.day(-0.05):
            break
        them(i)
    for l, q in nhom.items():
        rau._gom(l, vl[l], q)
    ot = []
    for q in zip(*_nem(k, 300, 0.9)):  # rải thưa, không để khoanh nào chồng khoanh nào
        if len(ot) < 20 and all(math.dist(q, o) > 1.5 for o in ot):
            ot.append(q)
    rau._ot_khoanh(d, ot)


# ---------- Canh ----------
def _vanh_chau(k, lui, n=14, m=22):
    """Vòng điểm chạy theo miệng chậu, thụt vào trong lui cm, đi ngược chiều kim đồng hồ từ mép phải."""
    A, B = long_chau(k)
    r = CHAU[2] * k
    ra = []
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        g = np.linspace(0, np.pi / 2, n) + i * np.pi / 2
        ra.append(np.stack([sx * (A - r) + (r - lui) * np.cos(g), sy * (B - r) + (r - lui) * np.sin(g)], 1))
    ra = [np.vstack([a, a[-1] + (b[0] - a[-1]) * np.linspace(0, 1, m + 2)[1:-1, None]]) for a, b in zip(ra, ra[1:] + ra[:1])]
    return np.vstack(ra)


def _khoi(vong):
    """Khối kín từ các vòng (điểm quanh vòng, độ cao), đi từ đáy ra ngoài, lên, rồi vào giữa mặt trên."""
    n = len(vong[0][0])
    v = np.vstack([np.column_stack([P, np.full(n, z)]) for P, z in vong])
    a, j = np.meshgrid(np.arange(len(vong) - 1), np.arange(n), indexing='ij')
    i = (j + 1) % n
    return v, np.stack([a * n + j, a * n + i, (a + 1) * n + i, (a + 1) * n + j], -1).reshape(-1, 4)


def _do_canh(k, muc, kieu, sau=1.4, day_='#e4e3dd'):
    """Đổ nước canh cách miệng chậu muc cm. sau: nước sâu bao nhiêu, nông hơn chậu thật để màu nước giống phần canh trong khay. Trả về độ thụt của mép nước."""
    cc._den_trang()
    t = np.linspace(0, 1, 200)
    lui = lambda h: np.interp(h, SAU_CHAU * k * t * t * (3 - 2 * t), 1.1 * k * t)  # thành chậu ở độ sâu h đã thụt vào bao nhiêu
    hs = muc + sau * np.array([1, 0.97, 0.88, 0.7, 0.45, 0.2, 0.0])
    q = lui(hs) + np.array([1.3, 0.8, 0.4, 0.15, 0.05, 0.03, 0.03])
    day = [(_vanh_chau(k, q[0]) * 0.001, -hs[0])] + [(_vanh_chau(k, a), -h) for a, h in zip(q, hs)]
    v, f = _khoi(day)
    luoi('long', v, f, VL('day', day_, bong=0.4).m)
    mep = _vanh_chau(k, q[-1])
    v, f = _khoi([(P * 0.996, h + 0.03) for P, h in day[:-1]] + [(mep * c, -muc + 0.05 * c ** 60) for c in np.linspace(1, 0.001, 70)])
    tren = v[:, 2] > -muc - 0.001
    v[tren, 2] += 0.008 * nhieu(v[tren], 0.7, 3)
    m, dam, duc = kieu
    luoi('nuoc', v, f, cc._trong('nuoc', '#ffffff', '#ffffff', 0.05, duc, (m, dam), -muc - 0.08, 0.05).m)
    # Vệt sáng dài men theo mép nước phía cửa sổ, một vệt ngắn ở góc đối diện
    n, dai = len(mep), []
    for a, b, lui_, be in ((0.17, 0.53, 0.55, 0.27), (0.555, 0.6, 0.55, 0.2), (0.72, 0.9, 0.5, 0.2)):
        i = np.arange(int(a * n), int(b * n)) % n
        w = be * np.sin(np.pi * np.linspace(0.02, 0.98, len(i))) ** 0.6
        P = _vanh_chau(k, q[-1] + lui_)[i]
        ra = _vanh_chau(k, q[-1] + lui_ - 1)[i] - P
        dai.append((np.vstack([np.column_stack([P + h * w[:, None] * ra, 0 * w]) for h in (-1, 1)]), cc._o_luoi(2, len(i))))
    cc._vet(dai, -muc, 45)
    return q[-1]


def _xep_noi(k, n, dai, day, cach, tranh=(), khit=1.0, thu=1500):
    """Xếp n miếng dài (nửa dài dai, nửa dày day) nổi trên mặt nước, sát nhau mà không đè nhau. tranh: các miếng (x, y, góc, nửa dài, nửa dày) đã có, khit: 0 là chỗ nào trống cũng được."""
    s = np.linspace(-1, 1, 7)
    diem = lambda x, y, c, d: np.stack([np.add.outer(x, 0 * s) + np.multiply.outer(np.cos(c), s) * d, np.add.outer(y, 0 * s) + np.multiply.outer(np.sin(c), s) * d], -1)
    co = [(diem(np.array(x), np.array(y), np.array(c), d - e), e) for x, y, c, d, e in tranh]
    ra = []
    for _ in range(n):
        x, y = _nem(k, thu, cach + day)
        c = ngau(0, 2 * np.pi, len(x))
        P = diem(x, y, c, dai - day)
        ho = -mep_chau(k, P[..., 0], P[..., 1])[0].max(1) - cach - day
        gan = np.sort(np.stack([ho] + [np.sqrt(((P[:, :, None] - q[None, None]) ** 2).sum(-1)).min((1, 2)) - day - e for q, e in co], 1), 1)
        ok = np.flatnonzero(gan[:, 0] > 0)
        if not len(ok):
            break
        i = ok[(khit * gan[ok, :3].sum(1) + ngau(0, 0.3, len(ok))).argmin()]  # chỗ khít nhất
        co.append((P[i], day))
        ra.append((x[i], y[i], c[i]))
    return ra


def _van_mo(k, n, cach):
    """Váng mỡ tụ thành từng đám trên cả chậu."""
    x, y = _nem(k, 22, cach + 0.6)
    x, y = x[np.arange(n) % len(x)] + ngau(-0.9, 0.9, n), y[np.arange(n) % len(y)] + ngau(-0.9, 0.9, n)
    i = mep_chau(k, x, y)[0] < -cach - 0.3
    return x[i], y[i]


@mon(1.7)
def canh_trung(k):
    from chung import mat_vat, vun
    muc = 0.3
    lui = _do_canh(k, muc, cc.NUOC_TRUNG)
    vl, z = cc._vl_trung(), -muc
    R = long_chau(k)[0]
    for h, so, day, vao in ((0.03, 9, 0.32, 0.0), (0.3, 5, 0.22, 0.3), (0.62, 14, 0.2, 0.75)):
        cc._lop_trung(R, z - h, so, day, 0.1, vl, lambda x, y: 1 - cc._muot(mep_chau(k, x, y)[0], -lui - vao - 0.5, -lui - vao - 0.12))
    cho = _xep_noi(k, 19, 1.75, 1.05, lui + 0.05)
    ds = cc._ca_chua([(x, y, math.degrees(c), i % 5 in (0, 2, 3)) for i, (x, y, c) in enumerate(cho)], z, 1.0)
    m = _van_mo(k, 170, lui)
    cc._vang_mo(len(m[0]), R, z, '#f2a63a', '#d9892a', m)
    cc._hanh(190, R, z, ds, 0.88, _nem(k, 190, lui + 0.35))
    vun(70, R * 0.9, mat_vat(ds, z), ['#2a2018', '#4a3a28'], 0.035, ty=0.86, day=0.5, noi=0.02)


@mon(1.7)
def canh_bap_cai(k):
    from mathutils import Matrix
    from chung import mat_vat, vun
    muc = 0.3
    lui = _do_canh(k, muc, cc.NUOC_BAP_CAI, 1.1, '#f6f3e4')
    z, vl = -muc, cc._vl_cuon()
    mau = []
    for i in range(7):  # bảy cuộn mẫu, các cuộn sau dùng chung lưới
        cu = set(bpy.data.objects)
        cc._cuon(i, 0, 0, 0, 0, 1.0, vl)
        mau.append([o for o in bpy.data.objects if o not in cu])
    goc = [[o.matrix_world.copy() for o in m] for m in mau]
    dung = set()

    def dat_cuon(j, x, y, c, cao):
        M = Matrix.Translation((x, y, cao)) @ Matrix.Rotation(c, 4, 'Z') @ Matrix.Rotation(ngau(-0.14, 0.14), 4, 'Y') @ Matrix.Rotation(ngau(-0.25, 0.25), 4, 'X')
        ds = []
        for o, g in zip(mau[j % 7], goc[j % 7]):
            if j >= 7 or j in dung:
                o = o.copy()
                bpy.context.scene.collection.objects.link(o)
            o.matrix_world = M @ g
            ds.append(o)
        dung.add(j)
        return next(o for o in ds if o.name.startswith('cuon'))

    noi = _xep_noi(k, 34, 1.52, 0.78, lui + 0.02)
    ds = [dat_cuon(j, x, y, c, z + ngau(-0.06, 0.12)) for j, (x, y, c) in enumerate(noi)]
    for j, (x, y, c) in enumerate(_xep_noi(k, 24, 1.52, 0.7, lui + 0.6)):  # lớp chìm bên dưới, thấy qua kẽ
        dat_cuon(100 + j, x, y, c, z - 1.0)
    cr = _xep_noi(k, 24, 0.58, 0.57, lui + 0.08, [(x, y, c, 1.35, 0.5) for x, y, c in noi], 0)
    ds += cc._ca_rot([(x, y) for x, y, _ in cr], z, 1.0)
    m = _van_mo(k, 170, lui)
    cc._vang_mo(len(m[0]), 1, z, '#ecd27a', '#c9ab58', m)
    cc._hanh(150, 1, z, ds, 0.85, _nem(k, 150, lui + 0.35))
    vun(70, long_chau(k)[0] * 0.9, mat_vat(ds, z), ['#2a2018', '#4a3a28'], 0.035, ty=0.86, day=0.5, noi=0.02)


# ---------- Cơm ----------
def _va_xoi():
    """Vá xới cơm inox: lưỡi dẹt hơi trũng, cán dập gân. Mũi ở gốc toạ độ, cán chạy theo trục x."""
    n, m, L = 150, 25, 13.5
    x, u = np.linspace(0, 1, n) ** 1.15 * L, np.linspace(-1, 1, m)
    luoi_ = 2.5 * np.clip(1 - np.abs(x / 3.5 - 1) ** 2.6, 0, 1) ** 0.5
    can = 0.5 + 0.16 * cc._muot(x, 8, L)
    can = can * np.clip(1 - np.clip((x - L + 0.65) / 0.65, 0, 1) ** 2, 0, 1) ** 0.5
    t = cc._muot(x, 5.2, 7.2)
    w = np.where(x < 3.5, luoi_, np.maximum(luoi_, 0) * (1 - t) + can * t) + 0.01
    X, U = np.meshgrid(x, u, indexing='ij')
    W, T = w[:, None], t[:, None]
    z = 0.5 * U ** 2 * (1 - T) * np.clip(W / 2.5, 0, 1) + T * (0.13 * (1 - U ** 2) - 0.1 * np.exp(-(U / 0.35) ** 2) * cc._muot(X, 7.5, 8.5) * (1 - cc._muot(X, L - 2.4, L - 1.6))) * np.clip(W / 0.5, 0, 1)
    z = z + 0.9 * cc._muot(X, 5, 9.5) - 0.015 * np.maximum(0, X - 9) ** 2
    vl = VL('inox', '#c3c7ca', bong=0.24, kim=1.0)
    vl.bong_theo(vl.nhieu(1.2, 5, gian=(0.25, 6, 1)), 0.18, 0.32)
    o = luoi('va', np.stack([X, U * W, z], -1).reshape(-1, 3), rau._o_luoi(n, m), vl.m)
    o.modifiers.new('day', 'SOLIDIFY').thickness = 0.09
    b = o.modifiers.new('bo', 'BEVEL')
    b.width, b.segments, b.limit_method = 0.03, 2, 'ANGLE'
    return o


@mon(2.0)
def com_trang(k):
    from mathutils import Matrix
    c = 3.0  # _com cần mặt cơm nằm trên mốc 0 nên dựng cao lên c cm rồi hạ cả xuống
    B = long_chau(k)[1]
    vx, vy, goc = -0.6, -0.4, math.radians(24)  # chỗ cắm vá và hướng cán

    def H(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d = mep_chau(k, x, y)[0]
        t = np.clip(-d / B, 0, 1)
        z = c + 0.02 + 1.5 * (1 - (1 - t) ** 2.4) + np.clip(t * 5, 0, 1) * (1.0 * cc._gon(x, y, 0.2, 5) + 0.6 * cc._gon(x, y, 0.5, 3))
        # vết vừa xới: lõm xuống chỗ mũi vá, cơm đùn lên hai bên
        a, b = (x - vx) * math.cos(goc) + (y - vy) * math.sin(goc), -(x - vx) * math.sin(goc) + (y - vy) * math.cos(goc)
        return z - 0.75 * np.exp(-((a - 1.6) / 2.2) ** 2 - (b / 2.3) ** 2) + 0.45 * np.exp(-((a + 1.6) / 1.3) ** 2 - (b / 2.6) ** 2)

    cu = set(bpy.data.objects)
    A = long_chau(k)[0]
    cc._com(H, lambda x, y: mep_chau(k, x, y)[0] < -0.22, A, B, 90000, c - 0.1, 2)
    for o in set(bpy.data.objects) - cu:
        o.location.z = -c
    # Bớt sáng cho thấy mặt cơm gồ ghề; vá inox không soi thẳng vào đèn kẻo cháy trắng lẫn vào cơm
    bpy.data.objects['chinh'].visible_glossy = bpy.data.objects['phu'].visible_glossy = False
    bpy.data.lights['phu'].energy *= 0.8
    next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = 0.56
    va = _va_xoi()
    z = float(H(vx, vy)) - c
    va.matrix_world = Matrix.Translation((vx, vy, z)) @ Matrix.Rotation(goc, 4, 'Z') @ Matrix.Rotation(-math.radians(24), 4, 'Y') @ Matrix.Translation((-2.6, 0, 0))
