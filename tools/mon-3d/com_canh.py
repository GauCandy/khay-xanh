# Cơm, canh và nước uống. canh_* là mặt canh lấp đầy ngăn tròn của khay, bat_* là bát đứng riêng trên quầy.
import math
import bpy
import numpy as np
from nen import NGHIENG, VL, cau, dat, fbm, hop, luoi, mau, nem_diem, ngau, nhieu, ong, phap, rai, tron_muot, xoay
from chung import mat_vat, vun


# ---------- Đồ nghề riêng ----------
def _muot(t, a, b):
    s = np.clip((t - a) / (b - a), 0, 1)
    return s * s * (3 - 2 * s)


def _tien(vong, k=160):
    """Khối tròn xoay. vong: (bán kính, độ cao) đi từ tâm đáy ra ngoài, lên, rồi vào tâm trên, để mặt ngoài luôn hướng ra."""
    g = np.linspace(0, 2 * np.pi, k, endpoint=False)
    v = np.vstack([np.stack([r * np.cos(g), r * np.sin(g), np.full(k, z)], 1) for r, z in vong])
    a, j = np.meshgrid(np.arange(len(vong) - 1), np.arange(k), indexing='ij')
    i = (j + 1) % k
    return v, np.stack([a * k + j, a * k + i, (a + 1) * k + i, (a + 1) * k + j], -1).reshape(-1, 4)


def _o_luoi(m, n):
    """Mặt của lưới m x n điểm."""
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij')
    return np.stack([i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1], -1).reshape(-1, 4)


def _tuyen(h):
    return np.array(mau(h)[:3])


def _pha(a, b, t):
    """Pha hai màu theo từng đỉnh."""
    a, b = (_tuyen(x) if isinstance(x, str) else x for x in (a, b))
    return a * (1 - t[:, None]) + b * t[:, None]


def _to(o, C):
    """Ghi màu từng đỉnh vào vật."""
    a = o.data.attributes.new('mau', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).astype(np.float32).ravel())
    return o


def _vl_dinh(ten, **kw):
    """Vật liệu lấy màu từ từng đỉnh."""
    vl = VL(ten, **kw)
    return vl.nen(vl._n('ShaderNodeAttribute', attribute_name='mau').outputs['Color'])


def _den_trang():
    """Ánh sáng chung hơi vàng, làm cơm, sứ và sữa ngả màu kem; ở đây đưa về trắng."""
    n, l = bpy.context.scene.world.node_tree.nodes, bpy.context.scene.world.node_tree.links
    nen = next(x for x in n if x.type == 'BACKGROUND')
    nhat = n.new('ShaderNodeHueSaturation')
    nhat.inputs['Saturation'].default_value = 0.25
    l.new(nen.inputs[0].links[0].from_socket, nhat.inputs['Color'])
    l.new(nhat.outputs[0], nen.inputs[0])
    d = bpy.data.objects['chinh'].data
    d.color, d.energy = (1, 0.985, 0.955), 4700


def _trong(ten, giua, mep, nham=0.03, duc=None, hut=None, nguong=None, guong=0.04):
    """Vật liệu nhìn xuyên, ánh sáng đi thẳng nên đồ chìm bên trong vẫn sáng và nền trang vẫn hiện qua.
    giua, mep: màu lọc khi nhìn thẳng và nhìn sượt; duc: (màu, tỉ lệ) phần đục; guong: phản chiếu khi nhìn thẳng; hut: (màu, độ đậm) càng sâu càng sẫm; dưới độ cao nguong thì không phản chiếu."""
    vl = VL(ten)
    g = vl._n('ShaderNodeLayerWeight')
    g.inputs['Blend'].default_value = 0.5
    g = g.outputs['Facing']
    than = vl._n('ShaderNodeBsdfTransparent')
    vl.l.new(vl.dai_mau(g, [(0, giua), (0.55, giua), (1, mep)]), than.inputs[0])

    def tron(ty, a, b):
        n = vl._n('ShaderNodeMixShader')
        if isinstance(ty, float):
            n.inputs[0].default_value = ty
        else:
            vl.l.new(ty, n.inputs[0])
        vl.l.new(a.outputs[0], n.inputs[1])
        vl.l.new(b.outputs[0], n.inputs[2])
        return n

    if duc:
        d = vl._n('ShaderNodeBsdfDiffuse')
        d.inputs[0].default_value = mau(duc[0])
        than = tron(duc[1], than, d)
    bong = vl._n('ShaderNodeBsdfAnisotropic')
    bong.inputs['Roughness'].default_value = nham
    ty = vl.tinh('ADD', vl.tinh('MULTIPLY', vl.tinh('POWER', g, 5.0), 0.8), guong)
    if nguong is not None:
        ty = vl.tinh('MULTIPLY', ty, vl.tinh('GREATER_THAN', vl.truc(2), nguong))
    ra = next(x for x in vl.n if x.type == 'OUTPUT_MATERIAL')
    vl.l.new(tron(ty, than, bong).outputs[0], ra.inputs['Surface'])
    if hut:
        _hut(vl, *hut)
    return vl


def _hut(vl, m, dam):
    """Nước hút màu theo độ sâu."""
    h = vl._n('ShaderNodeVolumeAbsorption')
    h.inputs['Color'].default_value = (*m, 1)
    h.inputs['Density'].default_value = dam
    vl.l.new(h.outputs[0], next(x for x in vl.n if x.type == 'OUTPUT_MATERIAL').inputs['Volume'])


# ---------- Cơm ----------
def _com(H, trong, kx, ky, n, mep=None, min_=3):
    """Gò cơm hạt rời: một lớp lót kín lõi rồi thả từng hạt nằm gác lên nhau cho tới khi đầy mặt gò H.
    trong(x, y): chỗ được phép có cơm; mep: độ cao cơm sát thành khi gò nằm trong bát; min_: hạt cơm mịn tới đâu."""
    _den_trang()
    b = 0.05
    gx, gy = np.arange(-kx - 1, kx + 1, b), np.arange(-ky - 1, ky + 1, b)
    X, Y = np.meshgrid(gx, gy, indexing='ij')
    co = trong(X, Y)
    # Lõi gò thụt vào đều mọi phía để sườn dốc cũng đủ chỗ cho hai ba lớp hạt
    Z = np.where(co, H(X, Y), -1.0 if mep is None else mep)
    G = np.min([np.roll(Z, (i, j), (0, 1)) for i in range(-8, 9, 2) for j in range(-8, 9, 2) if i * i + j * j <= 66], 0) - 0.4
    no = 1 if mep is None else 1.02  # trong bát thì nới cho mép lõi lẩn vào thành bát
    v, f = np.stack([X * no, Y * no, G], -1).reshape(-1, 3), _o_luoi(*X.shape)
    luoi('nen', v, f[(v[f, 2] > -0.5).any(1) if mep is None else co.ravel()[f].all(1)], VL('nencom', '#dadad9', bong=0.6).m)
    if mep is None:
        G = np.maximum(G, 0)
    Z = np.maximum(Z, 0.12)
    dx, dy = np.gradient(G, b)
    s, w = np.linspace(-1, 1, 9), np.linspace(-1, 1, 5)
    than = 0.11 * np.sqrt(1 - 0.75 * s ** 2) * np.sqrt(1 - 0.8 * w[:, None] ** 2)
    # Lớp lót rải theo ô, chỗ dốc rải dày thêm
    ox, oy = (a.ravel() for a in np.meshgrid(np.arange(-kx, kx, 0.24), np.arange(-ky, ky, 0.24)))
    ox, oy = np.tile(ox, 3), np.tile(oy, 3)
    ox, oy = ox + ngau(-0.12, 0.12, len(ox)), oy + ngau(-0.12, 0.12, len(oy))
    doc = np.hypot(dx, dy)[np.rint((ox - gx[0]) / b).astype(int), np.rint((oy - gy[0]) / b).astype(int)]
    lan = np.repeat([0, 1, 2], len(ox) // 3)
    giu = doc >= lan * 0.9
    lot = giu.sum()
    x0, y0 = np.concatenate([ox[giu], ngau(-kx, kx, n)]), np.concatenate([oy[giu], ngau(-ky, ky, n)])
    n = len(x0)
    ra = []
    for t, (x, y, c, L, k, du) in enumerate(np.column_stack([x0, y0, ngau(0, 6.28, n), ngau(0.31, 0.41, n), ngau(0.86, 1.04, n), ngau(-0.14, 0.1, n)])):
        # Hạt lót sát mép mà thò ra ngoài thì xoay nằm dọc theo mép cho vừa
        for c in (c, math.atan2(y, x) + math.pi / 2, c + math.pi / 2) if t < lot else (c,):
            cc, sc = math.cos(c), math.sin(c)
            vua = trong(x + L * cc, y + L * sc) and trong(x - L * cc, y - L * sc)
            if vua:
                break
        if not vua:
            continue
        i = np.rint((x + 0.9 * L * s * cc - 0.11 * w[:, None] * sc - gx[0]) / b).astype(int)
        j = np.rint((y + 0.9 * L * s * sc + 0.11 * w[:, None] * cc - gy[0]) / b).astype(int)
        g = i[2, 4], j[2, 4]
        if t < lot:
            ra.append((x, y, G[g] + 0.04, c, math.atan(np.clip(dx[g] * cc + dy[g] * sc, -2.5, 2.5)), L, k))
            continue
        if t == lot:
            G = G + 0.1
        h = G[i, j].max(0)
        p, q = int(h[:4].argmax()), 5 + int(h[5:].argmax())
        nghieng = np.clip((h[q] - h[p]) / (s[q] - s[p]), -0.4, 0.4)
        z = (h - nghieng * s).max() + 0.08
        if z > Z[g] + du:
            continue
        G[i, j] = np.maximum(G[i, j], z + nghieng * s + than)
        ra.append((x, y, z, c, math.atan(nghieng / (0.9 * L)), L, k))
    ra = np.array(ra)
    a, mat = hop((2.0, 0.25, 0.23), min_, 2.6)
    a[:, 2] += 0.05 * a[:, 0] ** 2
    vl = VL('com', bong=0.32, sss=0.22, tam=0.15, mau_sss=(1, 0.97, 0.94), ao=0.3, bong_ao=0.2)
    vl.nen(vl.dai_mau(vl.thuoc('rieng'), [(0, '#dbdad8'), (0.3, '#e9e9ea'), (1, '#f5f6f8')]))
    rai('com', (a, mat), ra[:, :3], [xoay(ngau(0, 6.28), -t[4], t[3]) for t in ra], np.stack([ra[:, 5], ra[:, 6], ra[:, 6]], 1), vl.m)


def _vuong(x, y, rx, ry, p):
    return ((np.abs(x) / rx) ** p + (np.abs(y) / ry) ** p) ** (1 / p)


def _gon(x, y, tl, so):
    x = np.asarray(x, float)
    return fbm(np.stack([x.ravel(), np.asarray(y, float).ravel(), np.zeros(x.size)], 1), tl, 3, so).reshape(x.shape)


def com_trang():
    """Gò cơm cho ngăn lớn của khay."""
    H = lambda x, y: 2.15 * np.maximum(0, 1 - _vuong(x, y, 6.6, 4.05, 2.9) ** 2.8) ** 0.6 * (1 + 0.25 * _gon(x, y, 0.35, 5)) + 0.24 * _gon(x, y, 0.8, 3)
    _com(H, lambda x, y: _vuong(x, y, 6.5, 3.95, 2.9) < 1, 6.5, 3.95, 30000)


def bat_com():
    bat()
    H = lambda x, y: 3.55 + 3.1 * np.maximum(0, 1 - (np.hypot(x, y) / 4.9) ** 2.2) ** 0.8 * (1 + 0.12 * _gon(x, y, 0.35, 5)) + 0.18 * _gon(x, y, 0.9, 3)
    _com(H, lambda x, y: np.hypot(x, y) < 4.72, 4.72, 4.72, 30000, 3.6)


# ---------- Bát và nước canh ----------
BAT_R, BAT_CAO, BAT_NUOC = 5.0, 3.6, 3.12


def _r_bat(q):
    """Bán kính ngoài của bát, q từ 0 ở đáy tới 1 ở miệng. Thành gần miệng dựng đứng để nhìn từ trên vẫn thấy thân bát."""
    return BAT_R * (0.44 + 0.56 * q ** 0.32)


def _long_bat(q):
    """Điểm trên mặt trong của bát."""
    return _r_bat(q) - 0.16, 0.62 + (BAT_CAO - 0.62) * q


def bat():
    """Bát sứ trắng thành mỏng."""
    R, cao = BAT_R, BAT_CAO
    t = np.linspace(0, 1, 40) ** 2
    ngoai = [(0.0001, 0.12), (1.95, 0.12), (2.0, 0.0), (2.18, 0.0), (2.2, 0.08)] + [(_r_bat(q), 0.45 + (cao - 0.45) * q) for q in t]
    mieng = [(R - 0.08 + 0.08 * math.cos(a), cao + 0.08 * math.sin(a)) for a in np.linspace(0.3, 2.85, 8)]
    v, f = _tien(ngoai + mieng + [_long_bat(q) for q in t[::-1]] + [(1.6, 0.56), (0.0001, 0.54)], 200)
    luoi('bat', v, f, VL('su', '#eceef0', bong=0.14, ao=0.5, bong_ao=0.04).m)


def _nuoc(z, day, m, dam, duc):
    """Khối nước canh: mặt trên phẳng, hơi vểnh ở chỗ chạm thành, thân nước hút màu theo độ sâu."""
    R = day[-1][0]
    v, f = _tien(day + [(R * q, z + 0.05 * q ** 60) for q in np.linspace(1, 0.0001, 70)])
    tren = v[:, 2] > z - 0.001
    v[tren, 2] += 0.014 * nhieu(v[tren], 0.8, 3)
    luoi('nuoc', v, f, _trong('nuoc', '#ffffff', '#ffffff', 0.05, duc, (m, dam), z - 0.08, 0.05).m)
    _bong_nuoc(R, z)


def _dung_nuoc(o_bat, *kieu):
    """Đổ nước vào bát hoặc vào lòng ngăn khay. Trả về bán kính mặt nước và độ cao."""
    _den_trang()
    if o_bat:
        bat()
        qs = (BAT_NUOC - 0.62) / (BAT_CAO - 0.62)
        day = [(0.0001, 0.5), (1.9, 0.5)] + [(r + 0.04, h) for r, h in map(_long_bat, np.linspace(0.05, qs ** 0.5, 30) ** 2)]
        _nuoc(BAT_NUOC, day, *kieu)
        return day[-1][0] - 0.04, BAT_NUOC
    # Lòng ngăn khay thuôn vào trong đủ nhiều để máy ảnh chỉ thấy đúng mặt nước tròn
    R = 3.62
    long = [(0.0001, -1.4), (R - 1.6, -1.4), (R - 1.25, -1.33), (R - 0.95, -1.12), (R, 0.0)]
    v, f = _tien(long)
    luoi('long', v, f, VL('day', '#e4e3dd', bong=0.4).m)
    _nuoc(0.0, [(r, h - 0.03) for r, h in long[:-1]] + [(R, -0.02)], *kieu)
    return R, 0.0


def _vet(dai, z, manh=20):
    """Vật phát sáng đặt đúng hướng phản xạ của máy ảnh, chỉ hiện trong bóng phản chiếu trên mặt nước cao z. dai: các dải (đỉnh, mặt)."""
    vl = VL('vet')
    e = vl._n('ShaderNodeEmission')
    e.inputs[0].default_value, e.inputs[1].default_value = (1, 0.99, 0.97, 1), manh
    vl.l.new(e.outputs[0], next(n for n in vl.n if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])
    for v, f in dai:
        o = luoi('vet', v + np.array([0, 14 * math.sin(NGHIENG), z + 14 * math.cos(NGHIENG)]), f, vl.m)
        o.visible_camera = o.visible_diffuse = o.visible_transmission = o.visible_shadow = o.visible_volume_scatter = False


def _bong_nuoc(R, z):
    """Vệt sáng cong hắt trên mặt nước cho ra chất lỏng."""
    dai = []
    for a, b, r, day in ((108, 196, 0.86, 0.17), (204, 216, 0.86, 0.12), (300, 338, 0.88, 0.09)):
        t = np.linspace(0, 1, 40)
        g, w = np.radians(a + (b - a) * t), day * R / 3.62 * np.sin(np.pi * np.clip(t, 0.02, 0.98)) ** 0.6
        dai.append((np.vstack([np.stack([(r * R + h * w) * np.cos(g), (r * R + h * w) * np.sin(g), 0 * g], 1) for h in (-1, 1)]), _o_luoi(2, 40)))
    _vet(dai, z)


def _vang_mo(n, R, z, m, mep, cho=None):
    """Váng mỡ tròn nổi trên mặt nước, tụ thành từng đám. cho: (x, y) chọn sẵn, trống thì tự rải trong vòng tròn R."""
    a, b = cau(3)
    if cho is None:
        x, y = nem_diem(6, R * 0.8, 1, 0.4)
        k = np.arange(n) % 6
        x, y = x[k] + ngau(-0.8, 0.8, n), y[k] + ngau(-0.8, 0.8, n)
        g = np.minimum(1, R * 0.92 / np.maximum(np.hypot(x, y), 1e-6))
        cho = x * g, y * g
    c = 0.05 + 0.22 * ngau(0, 1, n) ** 2.5
    rai('vang', (a, b), np.stack([*cho, np.full(n, z + 0.012)], 1), [np.eye(3)] * n, np.stack([c, c, 0.02 + 0.08 * c], 1), _trong('vang', '#ffe9b8', mep, 0.04, (m, 0.3)).m)


def _hanh(n, R, z, ds, k=1.0, cho=None):
    """Hành lá thái khoanh thả nổi: phần lớn nằm ngửa, ít khoanh nằm nghiêng. ds: các vật mà hành có thể rơi lên trên. cho: như _vang_mo."""
    v, f = _tien([(0.2, -0.07), (0.215, 0.0), (0.2, 0.07), (0.16, 0.07), (0.15, 0.0), (0.16, -0.07), (0.2, -0.07)], 18)
    x, y = cho or nem_diem(n, R * 0.88, 1, 0.5)
    h = mat_vat(ds, z)(x, y)
    nam = ngau(0, 1, n) < 0.25
    Q = [xoay(math.pi / 2 if o else ngau(-0.3, 0.3), ngau(-0.3, 0.3), ngau(0, 6.28)) for o in nam]
    c = ngau(0.55, 1.25, n) * k
    S = np.stack([c * ngau(0.8, 1.1, n), c, np.where(nam, ngau(1.6, 3.2, n), ngau(0.6, 1.2, n))], 1)
    vl = VL('hanh', bong=0.28, sss=0.2, tam=0.1, mau_sss=(0.5, 1, 0.3), ao=0.5)
    vl.nen(vl.dai_mau(vl.thuoc('rieng'), [(0, '#22701a'), (0.55, '#4b9a26'), (0.85, '#8cc04c'), (1, '#c8dd95')]))
    rai('hanh', (v, f), np.stack([x, y, h + np.where(nam, 0.07, 0.035)], 1), Q, S, vl.m)


# ---------- Canh trứng cà chua ----------
def _van_trung(x, y, so, day):
    """Độ dày 0..1 của trứng đánh loãng rót vào nước đang khuấy: mảng mỏng rách mép và dải dài cuốn quanh bát."""
    P = np.stack([x, y, np.full(len(x), so * 3.7)], 1)
    A = P + 1.7 * np.stack([fbm(P, 0.3, 2, so + 1), fbm(P, 0.3, 2, so + 31), 0 * x], 1)
    A[:, :2] += 0.28 * np.stack([nhieu(A, 1.3, so + 5), nhieu(A, 1.3, so + 9)], 1)
    g, r = np.arctan2(A[:, 1] + 0.4, A[:, 0] - 0.3), np.hypot(A[:, 1] + 0.4, A[:, 0] - 0.3)
    B = np.stack([np.cos(g) * 1.2 + so, np.sin(g) * 1.2, r * 1.6], 1)
    dai = 1 - 2.6 * np.abs(nhieu(B, 1.7, so + 40))
    return _muot(fbm(B, 1.0, 3, so + 17) + 0.32 * dai + 0.3 * fbm(P, 3.2, 3, so + 70) + day - 0.35, 0, 0.42)


def _lop_trung(R, z, so, day, cao, vl, mep=None):
    """mep(x, y): 1 trong lòng nước, 0 ở mép; trống thì là vòng tròn R."""
    k = 460
    x, y = (a.ravel() for a in np.meshgrid(np.linspace(-R, R, k), np.linspace(-R, R, k), indexing='ij'))
    m = _van_trung(x, y, so, day) * (mep(x, y) if mep else 1 - _muot(np.hypot(x, y), R * 0.9, R * 0.985))
    P = np.stack([x, y, 0 * x], 1)
    v = np.stack([x, y, z + cao * m * (1 + 0.8 * nhieu(P, 1.3, so) + 0.3 * nhieu(P, 4, so))], 1)
    f = _o_luoi(k, k)
    f = f[(m[f] > 0.01).any(1)]
    giu, moi = np.unique(f, return_inverse=True)
    o = luoi('trung', v[giu], moi.reshape(f.shape), vl.m)
    a = o.data.attributes.new('day', 'FLOAT', 'POINT')
    a.data.foreach_set('value', m[giu].astype(np.float32))


def _mui(goc):
    """Múi cắt từ quả cầu bán kính 1, cạnh trong nằm trên trục x, lưng vỏ quay lên. Trả thêm độ là vỏ của từng đỉnh."""
    d, f = cau(6)
    a = math.radians(goc / 2)
    b = 0.55 * d[:, 2]
    T = [1 / (-b + np.sqrt(b * b + 1 - 0.55 ** 2))]
    for s in (1, -1):
        T.append(np.maximum(0, s * math.cos(a) * d[:, 1] - math.sin(a) * d[:, 2]) / (0.55 * math.sin(a)))
    v = d / (np.sum(np.array(T) ** 16, 0) ** (1 / 16))[:, None]
    v[:, 2] += 0.55
    return v, f, _muot(np.linalg.norm(v, axis=1), 0.95, 0.985)


def _ca_chua(cho, z, k):
    """Múi cà chua. cho: (x, y, xoay quanh trục đứng, lật) với lật 1 là ngửa mặt cắt lên."""
    vl = _vl_dinh('mcc', bong=0.2, sss=0.25, tam=0.2, mau_sss=(1, 0.2, 0.08), ao=0.8, bong_ao=0.06)
    vl.san(vl.nhieu(2.5, 4), 0.25, 0.05)
    ds = []
    for i, (x, y, c, lat) in enumerate(cho):
        v, f, vo = _mui(62)
        q, truc = np.linalg.norm(v, axis=1), np.hypot(v[:, 1], v[:, 2])
        # Mặt cắt: thịt sát vỏ, khoang ruột có hạt, lõi nhạt
        ruot = _muot(q, 0.8, 0.72) * _muot(truc, 0.16, 0.26) * (1 - vo)
        C = _pha('#e4472a', '#d9581c', ruot)
        C = _pha(C, '#f0a07c', (1 - _muot(truc, 0.1, 0.24)) * (1 - vo) * 0.8)
        hat = np.zeros(len(v))
        for _ in range(16):
            g, r = ngau(0.35, 2.8), ngau(0.4, 0.68)
            hat = np.maximum(hat, 1 - _muot(np.hypot((v[:, 0] - r * math.cos(g)) / 0.075, (truc - max(0.28, r * math.sin(g))) / 0.05), 0.7, 1.1))
        C = _pha(C, '#f2cf86', hat * ruot)
        C = _pha(C, _pha('#b5160a', '#dd3a16', _muot(fbm(v, 0.9, 3, i * 7), -0.4, 0.5)), vo)
        n = phap(v, f)
        v = v + n * (-0.05 * ruot + 0.045 * hat * ruot + 0.05 * fbm(v, 1.0, 3, i * 5))[:, None]
        v = v * [1.3, 1.0, 1.0] * ngau(0.95, 1.08) * k
        v[:, 1] += 0.1 * k * (v[:, 0] / k) ** 2
        ds.append(dat(_to(luoi(f'mcc{i}', v, f, vl.m), C), x * k, y * k, z + (0.2 if lat else -0.28) * k, 128 if lat else ngau(-14, 14), ngau(-6, 6), c))
    return ds


NUOC_TRUNG = (0.96, 0.66, 0.0), 0.42, ('#ffc04a', 0.16)  # nước trong ngả vàng cam nhạt
NUOC_BAP_CAI = (0.97, 0.85, 0.25), 0.17, ('#fff0b8', 0.06)  # nước dùng trong, hơi vàng


def _vl_trung():
    vl = VL('trung', bong=0.3, ao=0.6, bong_ao=0.1)
    day = vl.thuoc('day')
    vl.nen(vl.dai_mau(day, [(0.1, '#fdcf4e'), (0.55, '#ffe07a'), (1, '#ffeda6')]))
    vl.l.new(vl.dai_mau(day, [(0.02, 0.0), (0.7, 0.96)]), vl.b.inputs['Alpha'])
    vl.san(vl.nhieu(3.5, 5), 0.35, 0.05)
    return vl


def _canh_trung(o_bat):
    R, z = _dung_nuoc(o_bat, *NUOC_TRUNG)
    k = R / 3.62
    vl = _vl_trung()
    _lop_trung(R, z - 0.03, 9, 0.3, 0.1, vl)
    _lop_trung(R - 0.35, z - 0.3, 5, 0.2, 0.1, vl)
    _lop_trung(R - 0.75, z - 0.62, 14, 0.18, 0.1, vl)
    ds = _ca_chua([(-1.55, 1.35, 22, 1), (1.75, 1.0, -38, 0), (0.75, -1.65, -14, 1), (-1.9, -0.95, 68, 0)], z, k)
    _vang_mo(26, R, z, '#f2a63a', '#d9892a')
    _hanh(int(42 * k * k), R, z, ds, 0.88)
    vun(14, R * 0.85, mat_vat(ds, z), ['#2a2018', '#4a3a28'], 0.035, day=0.5, noi=0.02)


# ---------- Canh bắp cải cuộn thịt ----------
def _cuon(i, x, y, z, c, k, vl):
    """Lá bắp cải luộc quấn quanh nhân thịt, buộc một cọng hành ở giữa."""
    la, thit, hanh = vl
    L, vong = 2.75, 1.7
    x, y, z, k = x * k, y * k, z + 0.22 * k, 1.1 * k
    U, X = (a.ravel() for a in np.meshgrid(np.linspace(0, 1, 280), np.linspace(-1, 1, 170), indexing='ij'))
    g = (U - 1) * vong * 2 * np.pi + 1.0 + 0.5 * i  # mép lá ngoài cùng nằm ở mặt trên, nhìn thấy được
    r = 0.55 + 0.19 * U
    s, xx = U * vong * 2 * np.pi * 0.68, X * L / 2
    P = np.stack([xx, r * np.cos(g), r * np.sin(g)], 1)
    lech = 0.16 * fbm(P, 0.9, 3, i * 7)

    def van(a, buoc, net):
        return np.exp(-((np.abs((a + lech) / buoc % 1 - 0.5) * buoc) / net) ** 2)

    gan = np.maximum(van(s * 0.8 - np.abs(xx) * 1.15, 0.78, 0.05), 0.45 * van(s * 0.55 + np.abs(xx) * 1.5, 0.36, 0.022))
    gan = np.maximum(gan, np.exp(-(xx / 0.1) ** 2))
    r = r * (1 - 0.34 * _muot(np.abs(X), 0.8, 1.02)) - 0.12 * np.exp(-(xx / 0.2) ** 2) + 0.035 * gan + 0.07 * fbm(P, 1.0, 3, i * 9 + 2)
    xx = xx * (1 + 0.05 * nhieu(np.stack([2 * np.cos(g), 2 * np.sin(g), 3 * U + i], 1), 0.9))
    v = np.stack([xx, r * np.cos(g), 0.92 * r * np.sin(g)], 1) * k
    C = _pha('#7fae3c', '#c6dc86', _muot(fbm(P, 0.75, 4, i * 5 + 20), -0.35, 0.45))
    C = _pha(C, '#eef1cf', gan * 0.8)
    o = dat(_to(luoi(f'cuon{i}', v, _o_luoi(280, 170), la.m), C), x, y, z, 0, 0, c)
    d = o.modifiers.new('day', 'SOLIDIFY')
    d.thickness, d.offset = 0.05 * k, -1
    a, b = hop((L * 0.96, 1.04, 0.96), 5, 3)
    a += phap(a, b) * (0.09 * fbm(a, 2.4, 3, i))[:, None]
    a[:, 1:] *= (1 - 0.3 * np.exp(-(a[:, 0] / 0.45) ** 2))[:, None]
    dat(luoi(f'thit{i}', a * k, b, thit.m), x, y, z, 0, 0, c)
    # Cọng hành buộc hai vòng, một nút và hai đuôi
    q = np.linspace(0, 2 * np.pi, 60)
    rn = 0.7
    for lx in (-0.055, 0.06):
        dat(luoi(f'buoc{i}', *ong(np.stack([lx + 0.02 * np.sin(3 * q), rn * np.cos(q), 0.92 * rn * np.sin(q)], 1) * k, 0.062 * k, 10), hanh.m), x, y, z, 0, 0, c)
    nut = np.array([0.0, -0.26, 0.64])
    a, b = cau(4)
    dat(luoi(f'nut{i}', (a * [0.15, 0.13, 0.1] * (1 + 0.2 * nhieu(a, 1.5, i))[:, None] + nut) * k, b, hanh.m), x, y, z, 0, 0, c)
    for h in (1, -1):
        D = tron_muot([nut, nut + [0.3 * h, -0.08, 0.14], nut + [0.62 * h, -0.2, 0.06], nut + [0.85 * h, -0.36 - 0.1 * h, -0.12]], 24)
        dat(luoi(f'duoi{i}', *ong(D * k, np.linspace(0.06, 0.035, 24) * k, 10, 0.55), hanh.m), x, y, z, 0, 0, c)
    return o


def _ca_rot(cho, z, k):
    """Cà rốt thái lát tỉa hoa."""
    vl = _vl_dinh('cr', bong=0.25, sss=0.3, tam=0.25, mau_sss=(1, 0.4, 0.1), ao=0.6)
    a, b = hop((2, 2, 0.24), 5, 6)
    r, g = np.hypot(a[:, 0], a[:, 1]), np.arctan2(a[:, 1], a[:, 0])
    a[:, :2] *= (1 - 0.16 * (1 - np.abs(np.sin(2.5 * g))) ** 2.2)[:, None] / np.maximum(1, r)[:, None] ** 0.6
    C = _pha('#f4a042', '#ec6a10', _muot(r + 0.06 * np.sin(18 * g), 0.34, 0.5))
    C = _pha(C, '#f79a3a', 0.5 * _muot(np.sin(26 * g), 0.4, 1) * _muot(r, 0.4, 0.6))
    return [dat(_to(luoi('lat', a * [0.66 * k, 0.66 * k, k], b, vl.m), C), x * k, y * k, z + 0.04, ngau(-8, 8), ngau(-8, 8), ngau(0, 72)) for x, y in cho]


def _vl_cuon():
    """Ba vật liệu của cuộn bắp cải: lá, thịt, cọng hành buộc."""
    la = _vl_dinh('labc', bong=0.26, sss=0.25, tam=0.2, mau_sss=(0.7, 1, 0.4), ao=0.7, bong_ao=0.1)
    la.san(la.nhieu(4, 5), 0.3, 0.04)
    thit = VL('thit', bong=0.45, sss=0.15, tam=0.2, ao=0.3)
    thit.van([(0.3, '#8d5f45'), (0.55, '#b98667'), (0.8, '#d3a888')], tl=3.0, bac=6).san(thit.nhieu(6, 5), 0.6, 0.08)
    hanh = VL('buoc', bong=0.25, sss=0.15, tam=0.1, mau_sss=(0.5, 1, 0.3), ao=0.6)
    hanh.van([(0.35, '#1f661a'), (0.7, '#3f8f28')], tl=2.0)
    return la, thit, hanh


def _canh_bap_cai(o_bat):
    R, z = _dung_nuoc(o_bat, *NUOC_BAP_CAI)
    k = R / 3.62
    vl = _vl_cuon()
    ds = [_cuon(i, x, y, z, c, k, vl) for i, (x, y, c) in enumerate([(-1.0, 1.5, 16), (1.62, 0.0, 67), (-1.0, -1.25, 8)])]
    ds += _ca_rot([(1.7, -2.2), (1.2, 2.5), (-2.85, 0.15), (0.2, 0.15)], z, k)
    _vang_mo(24, R, z, '#ecd27a', '#c9ab58')
    _hanh(int(34 * k * k), R, z, ds, 0.85)
    vun(14, R * 0.85, mat_vat(ds, z), ['#2a2018', '#4a3a28'], 0.035, day=0.5, noi=0.02)


def canh_trung():
    _canh_trung(False)


def bat_canh_trung():
    _canh_trung(True)


def canh_bap_cai():
    _canh_bap_cai(False)


def bat_canh_bap_cai():
    _canh_bap_cai(True)


# ---------- Nước uống ----------
COC_R, COC_CAO, COC_DAY = 3.35, 9.6, 0.6


def _r_coc(z):
    return COC_R * (0.8 + 0.2 * z / COC_CAO)


def _coc(x=0.0):
    """Cốc thuỷ tinh: thành nhìn xuyên ra nền trang, đáy dày khúc xạ thật."""
    _den_trang()
    sc = bpy.context.scene.cycles
    sc.max_bounces, sc.glossy_bounces, sc.transmission_bounces, sc.transparent_max_bounces = 32, 32, 32, 48
    cao, r = COC_CAO, _r_coc
    vong = [(r(z), z) for z in np.linspace(COC_DAY, cao - 0.08, 24)] + [(r(cao) - 0.08 + 0.08 * math.cos(a), cao - 0.08 + 0.08 * math.sin(a)) for a in np.linspace(0.3, 2.85, 8)] + [(r(z) - 0.16, z) for z in np.linspace(cao - 0.08, COC_DAY, 24)]
    dat(luoi('coc', *_tien(vong, 200), _trong('kinh', '#fdfcfc', '#a4b1b5', 0.03, guong=0.008).m), x)
    day = [(0.0001, 0.05), (r(0) - 0.5, 0.05), (r(0) - 0.3, 0.0), (r(0) - 0.12, 0.0), (r(0), 0.1), (r(COC_DAY), COC_DAY - 0.01), (0.0001, COC_DAY - 0.01)]
    dat(luoi('daycoc', *_tien(day, 200), VL('daycoc', '#f3faf8', bong=0.02, trong=1.0).m, tron=False), x)
    # Vòm sáng và đĩa lót sáng chỉ hiện qua nước và đá, cho phần khúc xạ sạch như chụp trên nền trắng
    p = VL('vom')
    e = p._n('ShaderNodeEmission')
    p.l.new(p.dai_mau(p.tinh('ADD', p.tinh('DIVIDE', p.truc(1), 80.0), 0.5), [(0.0, '#a39a8c'), (0.45, '#d8d2c6'), (0.75, '#fbf8f2')]), e.inputs[0])
    p.l.new(e.outputs[0], next(n for n in p.n if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])
    v, f = cau(4)
    g = np.linspace(0, 2 * np.pi, 96, endpoint=False)
    dia = np.stack([(r(COC_DAY) - 0.2) * np.cos(g) + x, (r(COC_DAY) - 0.2) * np.sin(g), np.full(96, COC_DAY - 0.005)], 1)
    for o in (luoi('vom', v * 40, f, p.m), luoi('lot', dia, [range(96)], p.m)):
        o.visible_camera = o.visible_diffuse = o.visible_glossy = o.visible_shadow = o.visible_volume_scatter = False


def _do(toi, vl, x=0.0):
    """Rót nước đầy tới độ cao toi. Trả về bán kính mặt nước."""
    r = lambda z: _r_coc(z) - 0.17
    vong = [(0.0001, COC_DAY), (r(COC_DAY) - 0.25, COC_DAY), (r(COC_DAY) - 0.06, COC_DAY + 0.06)] + [(r(z), z) for z in np.linspace(COC_DAY + 0.25, toi + 0.05, 24)] + [(r(toi) * q, toi + 0.05 * q ** 40) for q in np.linspace(0.995, 0.0001, 40)]
    dat(luoi('nuoc', *_tien(vong, 200), vl.m), x)
    return r(toi)


def _da(cho, toi, x0=0.0, ior=1.31, co=1.6):
    """Đá viên. cho: (x, y, nhô khỏi mặt nước bao nhiêu)."""
    vl = VL('da', '#ffffff', bong=0.04, trong=1.0, ior=ior)
    vl.san(vl.nhieu(1.1, 4), 0.3, 0.1)
    vl.l.new(vl.dai_mau(vl.nhieu(1.4, 5, 0.65), [(0.5, 1.0), (0.75, 0.6)]), vl.b.inputs['Transmission Weight'])
    for i, (x, y, nho) in enumerate(cho):
        v, f = hop((co, co * 0.96, co * 0.92), 5, 8)
        v += phap(v, f) * (0.07 * fbm(v, 0.7, 2, i * 5))[:, None]
        dat(luoi(f'da{i}', v, f, vl.m), x + x0, y, toi + nho - co / 2, ngau(-20, 20), ngau(-20, 20), ngau(0, 90))


def tra_da():
    _coc()
    vl = VL('tra', '#ffffff', bong=0.0, trong=1.0, ior=1.33)
    _hut(vl, (0.945, 0.69, 0.0), 0.46)
    _do(8.4, vl)
    _da([(-1.35, 0.7, 0.55), (0.75, 1.35, 0.45), (1.25, -0.75, 0.6), (-0.75, -1.3, 0.4), (0.3, 0.1, -0.9)], 8.4, ior=1.2)


def sua_dau():
    _coc()
    vl = VL('sua', '#f5ecdc', bong=0.25, sss=0.35, tam=0.4, mau_sss=(1, 0.92, 0.78), ao=0.4)
    r = _do(8.5, vl)
    # Bọt li ti bám quanh thành cốc và một cụm nhỏ
    n, vanh = 130, 70
    k = np.arange(n) < vanh
    c = np.where(k, ngau(0.03, 0.09, n), ngau(0.03, 0.11, n))
    g = np.where(k, ngau(0, 6.28, n), 2.2 + 0.5 * ngau(-1, 1, n) * ngau(0, 1, n) ** 0.5)
    q = np.where(k, r - c, r - 0.08 - 0.7 * ngau(0, 1, n) ** 1.6)
    rai('bot', cau(3), np.stack([q * np.cos(g), q * np.sin(g), np.full(n, 8.5)], 1), [np.eye(3)] * n, np.stack([c, c, c * 0.8], 1), VL('bot', '#fbf5ea', bong=0.12, ao=0.8).m)


def nuoc_cam():
    x0 = -0.65
    _coc(x0)
    vl = VL('cam', bong=0.3, sss=0.15, tam=0.4, mau_sss=(1, 0.7, 0.2))
    vl.b.inputs['Specular IOR Level'].default_value = 0.15  # nước áp sát kính nên không tự loé trắng
    vl.van([(0.3, '#ff9200'), (0.7, '#ffac0c')], tl=0.5)
    _do(8.1, vl, x0)
    _da([(-1.2, 0.5, 0.75), (0.5, 1.25, 0.6), (0.1, -1.1, 0.7)], 8.1, x0)
    # Lát cam gài miệng cốc
    R = 1.9
    lat = VL('lat', bong=0.3, sss=0.2, tam=0.2, mau_sss=(1, 0.6, 0.15), ao=0.2)
    x, y = lat.truc(0), lat.truc(1)
    q = lat.tinh('DIVIDE', lat.tinh('SQRT', lat.tinh('ADD', lat.tinh('MULTIPLY', x, x), lat.tinh('MULTIPLY', y, y))), R)
    mui = lat.tinh('MULTIPLY', lat.tinh('ABSOLUTE', lat.tinh('SINE', lat.tinh('MULTIPLY', lat.tinh('ARCTAN2', y, x), 5.0))), q)
    tep = lat.tron('#ff9408', '#ffb340', lat.nhieu(3.2, 4))
    ruot = lat.tron('#ffeec8', tep, lat.dai_mau(mui, [(0.05, 0.0), (0.12, 1.0)]))
    vo = lat.dai_mau(q, [(0.0, '#fff0d0'), (0.93, '#fff0d0'), (0.955, '#f77f00'), (1.0, '#f57600')])
    lat.nen(lat.tron(ruot, vo, lat.dai_mau(q, [(0.83, 0.0), (0.86, 1.0)])))
    lat.san(lat.nhieu(3.2, 4), 0.5, 0.06)
    vong = [(0.0001, -0.17), *[(p * R, -0.17) for p in np.linspace(0.1, 0.96, 12)], (R, -0.1), (R, 0.1), *[(p * R, 0.17) for p in np.linspace(0.96, 0.1, 12)], (0.0001, 0.17)]
    dat(luoi('lat', *_tien(vong, 128), lat.m), x0 + COC_R - 0.05, -0.1, COC_CAO + 0.45, 76, 0, 14)
