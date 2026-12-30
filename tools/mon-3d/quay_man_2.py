# Chậu đầy và miếng lẻ của sáu món trong man_2.py: nem rán, sườn nướng, cá kho, tôm rim, đậu nhồi, đậu rán.
import bpy
import numpy as np
from mathutils import Matrix
from chung import hanh_la, tren_vat, vun
from khay import SAU_CHAU
from nen import dat, gieo, luoi, nem_diem, ngau
from quay import _khoi_tho, _long_tho, le, long_chau, mon, nhan_ban, sot_chau, tha_vao


def _mot(ds):
    """Gộp các vật của một miếng (vỏ, nhân, xương…) thành một, tâm hình hộp bao nằm ở gốc toạ độ."""
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in ds:
        o.select_set(True)
    o = bpy.context.view_layer.objects.active = ds[0]
    if len(ds) > 1:
        bpy.ops.object.join()
    o.data.transform(o.matrix_world)
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', v)
    v = v.reshape(-1, 3)
    o.data.transform(Matrix.Translation(-(v.min(0) + v.max(0)) / 2))
    o.matrix_world = Matrix()
    bpy.context.view_layer.update()
    return o


def _lat_guong(o):
    """Soi gương một miếng để có miếng cong hay xương về phía ngược lại."""
    o.data.transform(Matrix.Diagonal((-1, 1, 1, 1)))
    o.data.flip_normals()
    return o


def _dam_nhat(vl, dam, nhat):
    """Mỗi miếng một sắc: nhân màu nền với một màu nằm giữa dam và nhat, tuỳ miếng."""
    vl.nen(vl.tron(vl.mau, vl.dai_mau(vl._n('ShaderNodeObjectInfo').outputs['Random'], [(0.0, dam), (1.0, nhat)]), 1.0, 'MULTIPLY'))


def _xep_goi(ds, k, cot, hang, muc=0.6, nga=22, xoe=15, bot=(3.2, 2.6), khung=70, ma_sat=0.9):
    """Xếp các miếng dẹt gối lên nhau như lợp ngói, mặt ngửa về phía người lấy món, rồi thả nhẹ cho tự nằm.
    muc: các lớp dưới coi như đã đầy tới mức này. nga: độ ngả, xoe: lệch hướng ngẫu nhiên (độ), bot: tâm miếng ngoài cùng cách thành chậu (cm).
    Miếng thừa ra ngoài cot x hang thì đặt thêm lên trên, vào chỗ giáp nhau giữa bốn miếng dưới."""
    a, b = long_chau(k)
    a, b = a - bot[0], b - bot[1]
    san = -SAU_CHAU * k * muc
    day, dai = ds[0].dimensions[2], ds[0].dimensions[1]
    cao = san + day * 0.6 + dai / 2 * np.sin(np.radians(nga))
    X, Y = np.linspace(-a, a, cot), np.linspace(b, -b, hang)
    cho = [(X[c], y, cao + 0.55 * h + (0.8 * day if c % 2 else 0)) for h, y in enumerate(Y) for c in range(cot)]  # hàng xa trước, hàng gần gối lên sau
    giua = [(x, y) for x in (X[1:] + X[:-1]) / 2 for y in (Y[1:] + Y[:-1]) / 2]
    cho += [(*giua[q], cao + 0.55 * hang + day * (1.6 + 0.5 * j)) for j, q in enumerate(np.argsort(ngau(0, 1, len(giua))))]
    for o, (x, y, z) in zip(ds, cho):
        dat(o, x + ngau(-0.3, 0.3), y + ngau(-0.25, 0.25), z, nga + ngau(-4, 4), ngau(-5, 5), ngau(-xoe, xoe))
    return _tha_nhe(ds, k, san, khung, ma_sat)


def _tha_nhe(ds, k, san, khung=70, ma_sat=0.9):
    """Thả các miếng đã đặt sẵn chỗ cho tự nằm yên trong chậu. san: độ cao mặt các lớp dưới, coi như một sàn phẳng."""
    bpy.context.view_layer.update()
    tho, luu = {}, []
    for o in ds:
        if o.data.name not in tho:
            tho[o.data.name] = _khoi_tho(o)
        q = bpy.data.objects.new('tho', tho[o.data.name])
        bpy.context.scene.collection.objects.link(q)
        q.matrix_world = o.matrix_world
        luu.append(q)
    lop_duoi = luoi('lopduoi', [[x, y, san] for x, y in ((-40, -40), (40, -40), (40, 40), (-40, 40))], [[0, 1, 2, 3]], tron=False)
    sc = bpy.context.scene
    bpy.ops.rigidbody.world_add()
    w = sc.rigidbody_world
    sc.gravity = (0, 0, -160)
    w.substeps_per_frame, w.solver_iterations = 12, 24
    w.point_cache.frame_end = khung
    tinh = [_long_tho(k), lop_duoi]
    for o in (*tinh, *luu):
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.ops.rigidbody.object_add(type='PASSIVE' if o in tinh else 'ACTIVE')
        r = o.rigid_body
        r.collision_shape = 'MESH' if o in tinh else 'CONVEX_HULL'
        r.friction, r.restitution = ma_sat, 0.0
        r.use_margin, r.collision_margin = True, 0.01
        if o not in tinh:
            r.linear_damping, r.angular_damping = 0.4, 0.7
    for i in range(1, khung + 1):
        sc.frame_set(i)
    dg = bpy.context.evaluated_depsgraph_get()
    M = [q.evaluated_get(dg).matrix_world.copy() for q in luu]
    bpy.ops.rigidbody.world_remove()
    for q in (*tinh, *luu):
        bpy.data.objects.remove(q)
    for o, m in zip(ds, M):
        o.matrix_world = m
    sc.frame_set(1)
    bpy.context.view_layer.update()
    return ds


def _mat_ngua(ds, rong=0.2, doc=0.3):
    """Độ cao mặt món để rắc đồ lên. Chỗ sát mép miếng hay dốc quá thì trả về -9 để _loc bỏ đi, kẻo hành ớt lơ lửng ngoài mép."""
    def H(x, y):
        z = tren_vat(ds, x, y, -9)
        for a, b in ((rong, 0), (-rong, 0), (0, rong), (0, -rong)):
            z = np.where(np.abs(tren_vat(ds, x + a, y + b, -9) - z) > doc, -9, z)
        return z
    return H


def _lot(k, m, muc=0.65, ty=0.85, lui=0.25):
    """Món khô không có sốt: lót một lớp cùng màu món dưới đống, để khe hở giữa các miếng tối đi chứ không thủng xuống đáy inox."""
    o = sot_chau(k, muc, m, trong=0.0, bong=0.8)
    o.matrix_world = Matrix.Translation((0, lui, 0)) @ Matrix.Diagonal((ty, ty, 1, 1))
    return o


# ---------- Nem rán ----------
@mon(1.6)
def nem_ran(k):
    from man_2 import _khuc_nem, _vl_nem
    vl = _vl_nem()
    mau = [_mot(_khuc_nem(vl, i, L, 0.95)) for i, L in enumerate([3.4, 3.7, 3.3, 3.6, 3.5])]
    _dam_nhat(vl[0], '#c9a99a', '#ffffff')
    gieo(5)  # các số gieo trong tệp này: đã dựng thử vài hạt, chọn đống xếp đẹp nhất
    ds = tha_vao(nhan_ban(mau, 52), k, ma_sat=0.6)
    # Khúc nào cũng tròn nên lăn quanh trục dọc của nó không chiếm thêm chỗ: lăn cho mặt cắt ngửa lên
    for i, o in enumerate(ds):
        if i % 4:
            m = o.matrix_world.to_3x3()
            o.matrix_world = o.matrix_world @ Matrix.Rotation(np.arctan2(m[2][0], m[2][2]) + ngau(-0.6, 0.6), 4, 'Y')
    _lot(k, '#7a4817')


@le(4.8)
def le_nem_ran():
    from man_2 import _khuc_nem, _vl_nem
    dat(_mot(_khuc_nem(_vl_nem(), 1, 3.5, 0.95)), 0, 0, 0.98, 0, 0, 24)


# ---------- Sườn nướng ----------
@mon(2.1)
def suon_nuong(k):
    from man_2 import _loc, _suon
    mau = [_mot(_suon(i)) for i in range(5)]
    for o in mau[1::2]:
        _lat_guong(o)
    gieo(8)
    ds = _xep_goi(nhan_ban(mau, 16), k, 3, 4, nga=20, xoe=35, bot=(4.2, 3.2))
    sot_chau(k, 0.6, '#260a02', '#6d2c08')
    H, R = _mat_ngua(ds), long_chau(k)[0] * 0.95
    _loc(hanh_la(90, R, H, ty=0.86, day=0.5, co=0.95))
    _loc(vun(330, R, H, ['#d8b877', '#f0ddb4'], 0.095, ty=0.86, day=0.5))


@le(9.0)
def le_suon_nuong():
    from man_2 import _suon
    dat(_mot(_suon()), 0, 0, 0.6, 3, 0, -4)


# ---------- Cá kho ----------
# Chỗ đặt từng khoanh (cm, mặt chậu nửa rộng 10,9 nửa sâu 9,6): lớp dưới 12 khoanh so le, lớp trên 5 khoanh nằm gần trọn vẹn
CA_DUOI = [(-6.6, 6.4), (0.9, 6.9), (7.0, 5.9), (-7.3, 2.0), (-0.8, 2.6), (6.3, 1.6), (-6.2, -2.4), (0.6, -1.9), (7.4, -2.6), (-7.0, -6.5), (-0.4, -6.3), (6.6, -6.8)]
CA_TREN = [(-3.6, 4.6), (4.2, 3.6), (0.3, -0.2), (-4.5, -4.0), (4.0, -4.6)]


@mon(2.2)
def ca_kho(k):
    from man_2 import _khoanh_ca, _loc, _ot_khoanh
    mau = [_mot(_khoanh_ca(i)) for i in range(5)]
    for o in mau[1::2]:
        _lat_guong(o)
    gieo(7)
    ds = nhan_ban(mau, len(CA_DUOI) + len(CA_TREN))
    san, day, g0 = -SAU_CHAU * k * 0.45, mau[0].dimensions[2], ngau(0, 360)
    for i, (o, (x, y)) in enumerate(zip(ds, CA_DUOI + CA_TREN)):
        tren = i >= len(CA_DUOI)
        z = san + day * (3.4 + 0.5 * (i - len(CA_DUOI)) if tren else 0.8 + 0.18 * i)
        # Mỗi khoanh quay thêm một góc vàng (khoanh soi gương bù nửa vòng): hõm bụng quay đủ hướng, hai khoanh cạnh nhau không cùng dáng
        dat(o, 0, 0, 0, 0, 0, g0 + 137.5 * i + 180 * (i % 5 % 2) + ngau(-12, 12))
        # Quay xong mới ngả, để khoanh nào cũng ngửa mặt về phía người lấy món
        o.matrix_world = Matrix.Translation((x + ngau(-0.5, 0.5), y + ngau(-0.4, 0.4), z)) @ Matrix.Rotation(np.radians(14 + ngau(-4, 4)), 4, 'X') @ o.matrix_world
    _tha_nhe(ds, k, san)
    sot = sot_chau(k, 0.31, '#3f1206', '#66240c', bong=0.2)
    next(n for n in sot.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Coat Weight'].default_value = 1.0  # bóng như vũng sốt của phần ăn
    H, R = _mat_ngua(ds), long_chau(k)[0] * 0.95
    _loc(hanh_la(80, R, H, ty=0.86, day=0.5, co=0.95))
    _loc(vun(300, R, H, ['#0d0906', '#33241a'], 0.065, ty=0.86, day=0.5))
    ot, mat = [], _mat_ngua(ds, 0.42, 0.4)
    for p in np.stack(nem_diem(80, R, 0.86, 0.5), 1):  # ớt cách nhau từ 2 cm, khỏi dính chùm
        if all(np.hypot(*(p - q)) > 2 for q in ot):
            ot.append(p)
    _ot_khoanh(ot, lambda x, y: mat(x, y) + 0.06, 1.0)


@le(8.4)
def le_ca_kho():
    from man_2 import _khoanh_ca
    dat(_mot(_khoanh_ca()), 0, 0, 0.75, 2, 0, -14)


# ---------- Tôm rim ----------
@mon(1.45)
def tom_rim(k):
    from man_2 import _con_tom, _loc, _vl_tom
    vl = _vl_tom()
    mau = [_mot([_con_tom(vl, i, i % 2)]) for i in range(6)]
    _dam_nhat(vl, '#e6c6ba', '#ffffff')
    gieo(4)
    ds = tha_vao(nhan_ban(mau, 54), k, ma_sat=0.45)
    ds.append(dat(nhan_ban(mau[:1], 2)[1], 0.7, 4.4, -0.75, 12, 0, 10))  # chèn thêm một con sát thành sau, bịt chỗ hở thấy inox
    sot_chau(k, 0.45, '#2c0a02', '#7d3208')
    H, R = _mat_ngua(ds), long_chau(k)[0] * 0.95
    _loc(hanh_la(110, R, H, ty=0.86, day=0.5, co=0.8))
    _loc(vun(170, R, H, ['#e8cc8c', '#c98f3e', '#a8641c'], 0.085, ty=0.86, day=0.5))


@le(4.4)
def le_tom_rim():
    from man_2 import _con_tom, _vl_tom
    dat(_mot([_con_tom(_vl_tom(), 0, 0)]), 0, 0, 0.7, 4, 3, 10)


# ---------- Đậu nhồi ----------
def _mieng_nhoi(vl, nhan, sot, i, giot=()):
    """Miếng đậu, cục nhân ở miệng, sốt chan lên trên. giot: [(x, y, bán kính)] chỗ chan sốt."""
    from man_2 import _dau_phu, _nhoi, _trum
    ds = [dat(_dau_phu((3.1, 4.1, 1.75), i + 1, vl, ho=(1.02, 1.5)), 0, 0, 0.95), dat(_nhoi(nhan, i), 0, 0, 1.62)]
    return _mot(ds + ([_trum(ds, giot, sot, day=0.11, lech=4 + 3 * i)] if giot else []))


@mon(1.9)
def dau_nhoi(k):
    from man_2 import _ca_chua, _loc, _vl_dau, _vl_nhoi, _vl_sot_ca
    vl, nhan, sot = _vl_dau(), _vl_nhoi(), _vl_sot_ca().m
    mau = [_mieng_nhoi(vl, nhan, sot, i, g) for i, g in enumerate([
        [(0.1, -0.6, 0.8), (-0.2, 1.1, 0.5)], [(-0.2, 0.9, 0.8)], [(0.1, -0.7, 0.7)], [(0.1, 0.1, 0.95)], [], [(-0.3, 0.8, 0.6), (0.4, -0.9, 0.6)]])]
    _dam_nhat(vl, '#e0c4a8', '#ffffff')
    gieo(8)
    ds = _xep_goi(nhan_ban(mau, 22), k, 5, 3, muc=0.5, nga=6, xoe=6, bot=(2.1, 2.6))
    sot_chau(k, 0.4, '#7a1a05', '#b0441a')
    R = long_chau(k)[0] * 0.95
    x, y = nem_diem(130, R, 0.86, 0.5)
    z = _mat_ngua(ds, 0.2, 0.35)(x, y)
    q = z > -4
    _ca_chua(x[q], y[q], z[q] + 0.1)
    _loc(hanh_la(130, R, _mat_ngua(ds), ty=0.86, day=0.5, co=0.9))


@le(5.6)
def le_dau_nhoi():
    from man_2 import _vl_dau, _vl_nhoi, _vl_sot_ca
    dat(_mieng_nhoi(_vl_dau(), _vl_nhoi(), _vl_sot_ca().m, 0, [(0.1, -0.6, 0.8), (-0.2, 1.1, 0.5)]), 0, 0, 1.2, 0, 0, 14)


# ---------- Đậu rán ----------
@mon(1.7)
def dau_ran(k):
    from man_2 import _dau_phu, _loc, _vl_dau
    vl = _vl_dau()
    mau = [_mot([_dau_phu((ngau(3.1, 3.4), ngau(2.5, 2.8), 1.65), i + 1, vl, nhat_cat=(0.95, 32) if i > 4 else None)]) for i in range(7)]
    _dam_nhat(vl, '#e6d2ba', '#ffffff')
    gieo(8)
    nguyen, cat = nhan_ban(mau[:5], 26), nhan_ban(mau[5:], 6)
    _xep_goi(nguyen + cat, k, 5, 4, muc=0.55, nga=24, xoe=28, bot=(2.1, 1.9))
    for o in cat:  # miếng cắt đôi nằm trên cùng, quay ruột trắng về phía người lấy món
        if o.matrix_world.col[1][1] < 0:
            o.matrix_world = o.matrix_world @ Matrix.Rotation(np.pi, 4, 'Z')
    ds = nguyen + cat
    # Lớp dưới xếp phẳng, chỉ lộ qua khe giữa các miếng trên
    for i, o in enumerate(nhan_ban(mau[:5], 25)[5:]):
        dat(o, -5.7 + 3.8 * (i % 4) + ngau(-0.15, 0.15), -5.4 + 2.7 * (i // 4), -SAU_CHAU * k * 0.55 - 0.86, ngau(-3, 3), ngau(-3, 3), ngau(-5, 5))
    _lot(k, '#7a4a18', 0.75)
    _loc(hanh_la(80, long_chau(k)[0] * 0.95, _mat_ngua(ds), ty=0.86, day=0.5, co=0.85))


@le(5.0)
def le_dau_ran():
    from man_2 import _dau_phu, _vl_dau
    dat(_mot([_dau_phu((3.3, 2.7, 1.65), 2, _vl_dau())]), 0, 0, 0.86, 0, 0, 16)
