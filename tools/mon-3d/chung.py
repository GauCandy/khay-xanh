# Mảnh dùng chung cho nhiều món: nước sốt, hành lá, vụn rắc, độ cao mặt món để rắc đồ lên, gộp sợi thành một lưới.
import numpy as np
from nen import VL, cau, gop, luoi, nem_diem, ngau, nhieu, rai, xoay


def nuoc_sot(R, m='#4a1e08', day=0.16, ty=0.9, lech=0.0, trong=0.35, vien=0.22, dam=None):
    """Vũng nước sốt loang dưới món kho."""
    g = np.linspace(0, 2 * np.pi, 160, endpoint=False)
    s = np.linspace(0, 1, 40) ** 0.6
    bien = R * (1 + vien * nhieu(np.stack([np.cos(g) * 1.6, np.sin(g) * 1.6, np.full(160, lech)], 1)) + 0.05 * nhieu(np.stack([np.cos(g) * 5, np.sin(g) * 5, np.full(160, lech)], 1)))
    x, y = (s[:, None] * bien * np.cos(g)), (s[:, None] * bien * np.sin(g) * ty)
    z = day * np.sqrt(np.maximum(0, 1 - s ** 9))[:, None] * np.ones_like(x)
    v = np.stack([x, y, z], -1).reshape(-1, 3)
    f = [[i * 160 + j, (i + 1) * 160 + j, (i + 1) * 160 + (j + 1) % 160, i * 160 + (j + 1) % 160] for i in range(39) for j in range(160)]
    vl = VL('sot', m, bong=0.12, ao=1, bong_ao=0.04, trong=trong)
    if dam:
        vl.van([(0.35, m), (0.65, dam)], tl=1.4)
    vl.san(vl.nhieu(1.2, 3), 0.25, 0.08)
    return luoi('sot', v, f, vl.m)


def hanh_la(n, R, H, ty=1.0, day=0.6, co=1.0, noi=0.05):
    """Hành lá thái nhỏ: khoanh ống ngắn, rắc trên mặt món."""
    k = 12
    g = np.linspace(0, 2 * np.pi, k, endpoint=False)
    ngoai, trong = 0.2, 0.13
    vong = [(ngoai, -0.12), (ngoai, 0.12), (trong, 0.12), (trong, -0.12)]
    v = np.vstack([np.stack([r * np.cos(g), r * np.sin(g), np.full(k, z)], 1) for r, z in vong])
    f = [[a * k + j, a * k + (j + 1) % k, ((a + 1) % 4) * k + (j + 1) % k, ((a + 1) % 4) * k + j] for a in range(4) for j in range(k)]
    x, y = nem_diem(n, R, ty, day)
    T = np.stack([x, y, H(x, y) + noi], 1)
    Q = [xoay(ngau(-0.9, 0.9), ngau(-0.9, 0.9), ngau(0, 6.28)) for _ in range(n)]
    S = np.stack([ngau(0.6, 1.25, n), ngau(0.6, 1.25, n), ngau(0.5, 1.6, n)], 1) * co
    vl = VL('hanh', bong=0.35, sss=0.25, tam=0.15, mau_sss=(0.5, 1, 0.3))
    vl.nen(vl.dai_mau(vl.thuoc('rieng'), [(0, '#2f7d1c'), (0.5, '#5aa52c'), (1, '#b7d57a')]))
    return rai('hanh', (v, f), T, Q, S, vl.m)


def vun(n, R, H, m, co=0.09, ty=1.0, day=0.6, noi=0.03, bong=0.4):
    """Vụn nhỏ: tiêu, tỏi băm, mè."""
    v, f = cau(2)
    v = v * (1 + 0.35 * nhieu(v, 2.2)[:, None])
    x, y = nem_diem(n, R, ty, day)
    T = np.stack([x, y, H(x, y) + noi], 1)
    Q = [xoay(*ngau(0, 6.28, 3)) for _ in range(n)]
    S = np.stack([ngau(0.6, 1.5, n), ngau(0.6, 1.2, n), ngau(0.4, 1, n)], 1) * co
    vl = VL('vun', bong=bong, sss=0.1, tam=0.1)
    vl.nen(vl.dai_mau(vl.thuoc('rieng'), [(i / (len(m) - 1), c) for i, c in enumerate(m)]))
    return rai('vun', (v, f), T, Q, S, vl.m)


def tren_vat(ds, x, y, mac=0.0):
    """Độ cao mặt trên cùng của các vật tại (x, y), để rắc đồ lên đúng bề mặt."""
    import bpy
    from mathutils import Vector
    bpy.context.view_layer.update()
    ra = np.full(len(x), mac, float)
    for o in ds:
        M = o.matrix_world.inverted()
        h = (M.to_3x3() @ Vector((0, 0, -1))).normalized()
        for i, (a, b) in enumerate(zip(x, y)):
            ok, p, _, _ = o.ray_cast(M @ Vector((a, b, 20)), h)
            if ok:
                ra[i] = max(ra[i], (o.matrix_world @ p).z)
    return ra


def mat_vat(ds, mac=0.1):
    return lambda x, y: tren_vat(ds, np.atleast_1d(x), np.atleast_1d(y), mac)


def _long(ds, ten, vl):
    """Gộp nhiều sợi thành một lưới, mỗi sợi một số ngẫu nhiên riêng."""
    V, F = gop(ds)
    o = luoi(ten, V, F, vl)
    a = o.data.attributes.new('rieng', 'FLOAT', 'POINT')
    a.data.foreach_set('value', np.concatenate([np.full(len(v), ngau()) for v, _ in ds]).astype(np.float32))
    return o
