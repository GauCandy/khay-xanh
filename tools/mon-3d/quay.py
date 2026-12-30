# Chậu đầy món ở quầy. Lấy đúng mô hình từng miếng của phần ăn, nhân lên hàng chục miếng rồi thả rơi vào chậu cho tự xếp.
# Hình ra chỉ có món và bóng của nó, nền trong suốt, khung trùng khít với chau.png nên trang đặt chồng lên là vừa.
import bmesh
import bpy
import numpy as np
from mathutils import Matrix
from nen import VL, dat, fbm, luoi, ngau, xoay
from khay import CHAU, SAU_CHAU, vo_chau

# Chậu thật to gấp mấy lần cỡ vẽ trong khay.py. Món miếng nhỏ thì chậu nhỏ, để chậu nào nhìn cũng rõ từng miếng.
# Trang dùng số này để món nhảy ra khỏi chậu đúng cỡ thật: đổi ở đây thì đổi cả K_CHAU trong public/js/cang-tin/khay-mon.js.
K = {}


def mon(k):
    """Đăng ký một món: tên hàm là tên hình, gạch dưới đổi thành gạch ngang."""
    def ghi(ham):
        K[ham.__name__.replace('_', '-')] = (k, ham)
        return ham
    return ghi


def dung_chau(k):
    """Chậu chỉ để hứng món và hứng bóng, không hiện lên hình."""
    o = vo_chau()
    o.data.transform(Matrix.Scale(k, 4))
    o.is_shadow_catcher = True
    return o


def long_chau(k, bot=0.0):
    """Nửa rộng, nửa sâu của lòng chậu, bớt đi mỗi bên bot cm."""
    return CHAU[0] * k / 2 - bot, CHAU[1] * k / 2 - bot


def _khoi_tho(o, diem=90):
    """Vỏ lồi ít mặt bọc quanh miếng, chỉ để tính va chạm. Tính trên lưới mịn thì mất cả chục phút."""
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', v)
    v = v.reshape(-1, 3)
    h = np.array([[np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z] for z, a in zip(np.linspace(-0.98, 0.98, diem), np.arange(diem) * 2.39996)])
    bm = bmesh.new()
    for i in np.unique((v @ h.T).argmax(0)):
        bm.verts.new(v[i])
    r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[x for x in {*r['geom_interior'], *r['geom_unused']} if isinstance(x, bmesh.types.BMVert)], context='VERTS')
    me = bpy.data.meshes.new('tho')
    bm.to_mesh(me)
    bm.free()
    return me


def _long_tho(k):
    """Lòng chậu ít mặt để hứng va chạm: đáy, thành thoải và vách cao vô hình quanh miệng."""
    n = 12
    A, B = long_chau(k)
    r = CHAU[2] * k
    goc = [(sx * (A - r) + r * np.cos(g), sy * (B - r) + r * np.sin(g)) for sx, sy, g0 in ((1, 1, 0), (-1, 1, np.pi / 2), (-1, -1, np.pi), (1, -1, np.pi * 1.5)) for g in np.linspace(g0, g0 + np.pi / 2, n)]
    P = np.array(goc)
    sau, vong = SAU_CHAU * k, []
    for t, z in ((-1.1 * k, -sau), (-0.55 * k, -sau / 2), (-0.1 * k, -0.1), (0.0, 0.05), (0.0, 30)):
        vong.append(np.column_stack([P * (1 + t / np.linalg.norm(P, axis=1)[:, None]), np.full(len(P), z)]))
    m = len(P)
    v = np.vstack([*vong, [[0, 0, -sau]]])
    f = [[a * m + j, a * m + (j + 1) % m, (a + 1) * m + (j + 1) % m, (a + 1) * m + j] for a in range(len(vong) - 1) for j in range(m)]
    f += [[len(v) - 1, (j + 1) % m, j] for j in range(m)]
    return luoi('longtho', v, f, tron=False)


def tha_vao(ds, k, tang=None, khung=110, ma_sat=0.75, cao=1.0, nam=True):
    """Thả các miếng vào chậu theo từng lớp rồi giữ chỗ chúng nằm lại. tang: mỗi lớp bao nhiêu miếng, trống thì tự tính.
    nam: miếng xoay ngẫu nhiên quanh trục đứng thôi, để False thì lăn lóc mọi chiều."""
    bk = max(max(o.dimensions[:2]) for o in ds) / 2
    a, b = long_chau(k, bk * 0.95)
    a, b = max(a, 0.2), max(b, 0.2)
    if tang is None:
        tang = max(1, round((2 * a / (1.75 * bk) + 1) * (2 * b / (1.75 * bk) + 1)))
    day = max(o.dimensions[2] for o in ds) if nam else 2 * bk
    cho = []
    for i in range(len(ds)):
        lop, j = divmod(i, tang)
        if j == 0:
            cot = max(1, round(np.sqrt(tang * (a + bk) / (b + bk))))
            hang = int(np.ceil(tang / cot))
            o_luoi = [(x, y) for y in np.linspace(-b, b, hang) for x in np.linspace(-a, a, cot)][:tang]
            o_luoi = [o_luoi[q] for q in np.argsort(ngau(0, 1, len(o_luoi)))]
        x, y = o_luoi[j]
        cho.append((x + ngau(-0.12, 0.12) * bk, y + ngau(-0.12, 0.12) * bk, -SAU_CHAU * k + cao + (day * 1.1 + 0.3) * (lop + 0.5)))
    for o, c in zip(ds, cho):
        g = (ngau(-14, 14), ngau(-14, 14), ngau(0, 360)) if nam else tuple(ngau(0, 360, 3))
        o.matrix_world = Matrix.Translation(c) @ Matrix(xoay(*np.radians(g)).tolist()).to_4x4() @ Matrix(o.matrix_world.to_3x3()).to_4x4()
    tho, luu = {}, []
    for o in ds:
        if o.data.name not in tho:
            tho[o.data.name] = _khoi_tho(o)
        q = bpy.data.objects.new('tho', tho[o.data.name])
        bpy.context.scene.collection.objects.link(q)
        q.matrix_world = o.matrix_world
        luu.append(q)
    long_ = _long_tho(k)
    sc = bpy.context.scene
    bpy.ops.rigidbody.world_add()
    w = sc.rigidbody_world
    sc.gravity = (0, 0, -160)
    w.substeps_per_frame, w.solver_iterations = 12, 24
    w.point_cache.frame_end = khung
    for o, loai in [(long_, 'PASSIVE'), *[(q, 'ACTIVE') for q in luu]]:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.ops.rigidbody.object_add(type=loai)
        r = o.rigid_body
        r.collision_shape = 'MESH' if loai == 'PASSIVE' else 'CONVEX_HULL'
        r.friction, r.restitution = ma_sat, 0.0
        r.use_margin, r.collision_margin = True, 0.01
        if loai == 'ACTIVE':
            r.linear_damping, r.angular_damping = 0.25, 0.5
    for i in range(1, khung + 1):
        sc.frame_set(i)
    dg = bpy.context.evaluated_depsgraph_get()
    M = [q.evaluated_get(dg).matrix_world.copy() for q in luu]
    bpy.ops.rigidbody.world_remove()
    for q in (long_, *luu):
        bpy.data.objects.remove(q)
    for o, m in zip(ds, M):
        o.matrix_world = m
    sc.frame_set(1)
    bpy.context.view_layer.update()
    return ds


def nhan_ban(mau, n):
    """n miếng từ vài miếng mẫu, dùng chung lưới nên không tốn thêm bộ nhớ. Vật liệu tự đổi hoa văn theo từng miếng."""
    ra = list(mau)
    for i in range(n - len(mau)):
        o = mau[i % len(mau)].copy()
        bpy.context.scene.collection.objects.link(o)
        ra.append(o)
    return ra


def sot_chau(k, muc, m='#4a1e08', dam=None, trong=0.15, bong=0.3, song=0.05):
    """Nước sốt tráng đáy chậu. muc: mặt sốt cách miệng chậu bao nhiêu phần chiều sâu (0 là đầy, 1 là cạn)."""
    a, b = long_chau(k, 0.02)
    r = CHAU[2] * k
    x, y = np.meshgrid(np.linspace(-a, a, 150), np.linspace(-b, b, 130), indexing='ij')
    q = np.maximum(np.abs(x) - (a - r), 0), np.maximum(np.abs(y) - (b - r), 0)
    d = np.hypot(*q)
    ty = np.where(d > r, r / np.maximum(d, 1e-6), 1)  # góc vuông kéo vào cho tròn theo góc chậu
    x, y = np.sign(x) * (np.minimum(np.abs(x), a - r) + q[0] * ty), np.sign(y) * (np.minimum(np.abs(y), b - r) + q[1] * ty)
    P = np.stack([x, y, 0 * x], -1).reshape(-1, 3)
    P[:, 2] = -SAU_CHAU * k * muc + song * fbm(P, 0.35, 3)
    i, j = np.meshgrid(np.arange(149), np.arange(129), indexing='ij')
    f = np.stack([i * 130 + j, (i + 1) * 130 + j, (i + 1) * 130 + j + 1, i * 130 + j + 1], -1).reshape(-1, 4)
    vl = VL('sot', m, bong=bong, ao=0.35, bong_ao=0.16, trong=trong)
    if dam:
        vl.van([(0.35, m), (0.65, dam)], tl=0.9)
    vl.san(vl.nhieu(1.2, 3), 0.25, 0.08)
    vl.b.inputs['Specular IOR Level'].default_value = 0.3
    return luoi('sotchau', P, f, vl.m)


LE = {}


def le(rong):
    """Đăng ký một miếng lẻ, rong: khung hình vuông bao nhiêu cm. Hàm trả về miếng đã đặt nằm tự nhiên quanh gốc toạ độ."""
    def ghi(ham):
        LE[ham.__name__[3:].replace('_', '-')] = (rong, ham)
        return ham
    return ghi


def dung(ten, ra, ppc, mau_so):
    """ppc là số điểm ảnh mỗi cm của phần ăn. Chậu nào cũng ra cùng số điểm ảnh, bằng khung 12 x 10 cm."""
    import os
    import time
    import nen
    loai, m = ten.split('/')
    t = time.time()
    nen.canh_moi()
    nen.gieo(11)
    if loai == 'quay':
        k, ham = K[m]
        dung_chau(k)
        ham(k)
        nen.may_anh(12 * k, 10 * k, (0, 0, -0.6 * k))
        cao = round(10 * ppc)
        rong = round(12 * ppc)
    else:
        kh, ham = LE[m]
        ham()
        nen.may_anh(kh, kh, (0, 0, kh * 0.12))
        rong = cao = round(kh * ppc)
    nen.chup(os.path.join(ra, loai, m + '.png'), rong, cao, mau_so)
    print(f'XONG {ten} {time.time() - t:.0f}s', flush=True)


# ---------- Trứng cút kho ----------
@mon(1.5)
def trung_cut_kho(k):
    from chung import hanh_la, mat_vat, vun
    from man_1 import _qua_trung, _vl_trung
    vl = _vl_trung()
    mau = [dat(_qua_trung(vl, i, 5), 0, 0, 0, 0, 90, 0) for i in range(6)]
    ds = tha_vao(nhan_ban(mau, 27), k, ma_sat=0.45)
    sot_chau(k, 0.5, '#2e1003', '#542107')
    H = mat_vat(ds, -SAU_CHAU * k * 0.5)
    R = long_chau(k)[0] * 0.95
    hanh_la(46, R, H, ty=0.86, day=0.5, co=0.8, noi=0.02)
    vun(70, R, H, ['#120b07', '#2c1d12'], 0.045, ty=0.86, day=0.5)


@le(4.0)
def le_trung_cut_kho():
    from man_1 import _qua_trung, _vl_trung
    dat(_qua_trung(_vl_trung(), 2), 0, 0, 1.1, 0, 90, 35)


# Mỗi nhóm món một tệp, tự đăng ký vào K và LE khi được nạp
for _tep in ('quay_man_1', 'quay_man_2', 'quay_rau'):
    try:
        __import__(_tep)
    except ModuleNotFoundError as e:
        if e.name != _tep:
            raise
