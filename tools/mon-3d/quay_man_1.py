# Chậu đầy và miếng lẻ của các món trong man_1.py: chả cá, xúc xích, thịt kho, gà rán, trứng rán.
import bpy
import numpy as np
from khay import SAU_CHAU
from mathutils import Matrix, Vector
from nen import NGHIENG, dat, gieo, ngau
from chung import hanh_la, mat_vat, vun
from quay import le, long_chau, mon, nhan_ban, sot_chau, tha_vao


def _lat_ngua(ds):
    """Miếng dẹt rơi sấp thì lật ngửa tại chỗ, để mặt đẹp quay lên trên."""
    for o in ds:
        if o.matrix_world.to_3x3().col[2].z < 0:
            o.matrix_world = o.matrix_world @ Matrix.Rotation(np.pi, 4, 'X')
    bpy.context.view_layer.update()
    return ds


def _nam_tren(ds, n, xa):
    """Chọn n miếng lộ thiên, cách nhau ít nhất xa cm, để cắm đồ rắc lên giữa mặt miếng."""
    T = np.array([o.matrix_world.translation for o in ds])
    lo = np.isclose(mat_vat(ds, -99)(T[:, 0], T[:, 1]), [mat_vat([o], -99)(*t[:2])[0] for o, t in zip(ds, T)], atol=1e-4)
    chon = []
    for i in np.argsort(ngau(0, 1, len(ds))):
        if lo[i] and all(np.linalg.norm(T[i, :2] - T[j, :2]) > xa for j in chon):
            chon.append(i)
    return [ds[i] for i in chon[:n]]


def _ap_mat(o):
    """Độ cao mặt miếng o, ra khỏi mép miếng thì đi tiếp theo mặt phẳng nghiêng của nó chứ không rơi thẳng xuống."""
    M = o.matrix_world
    n = M.to_3x3() @ Vector((0, 0, 1))
    c = Vector((*M.translation[:2], mat_vat([o])(*M.translation[:2])[0]))
    return lambda x, y: np.maximum(mat_vat([o], -99)(x, y), c.z - ((x - c.x) * n.x + (y - c.y) * n.y) / max(n.z, 0.3) - 0.25)


def _dinh(*ds):
    """Dính các phần của một miếng thành một vật, giữ nguyên vật liệu từng phần, để thả rơi cùng nhau."""
    with bpy.context.temp_override(active_object=ds[0], object=ds[0], selected_editable_objects=ds, selected_objects=ds):
        bpy.ops.object.join()
    return ds[0]


def _lap_ho(ds, mau, k, cao, bot):
    """Chỗ nào nhìn từ máy ảnh còn thấy đáy inox thì lót thêm một miếng dưới đáy. cao: tâm miếng cách đáy, bot: cách miệng chậu."""
    huong = Vector((0, -np.sin(NGHIENG), np.cos(NGHIENG)))
    a, b = long_chau(k, bot)
    for x, y in [(x, y) for x in np.linspace(-a, a, 25) for y in np.linspace(-b, b, 21)]:
        p = Vector((x, y, cao - SAU_CHAU * k))
        if not any(o.ray_cast((M := o.matrix_world.inverted()) @ p, M.to_3x3() @ huong)[0] for o in ds):
            o = nhan_ban(mau, len(mau) + 1)[-1]
            ds.append(dat(o, *p, ngau(-10, 10), ngau(-10, 10), ngau(0, 360)))
            bpy.context.view_layer.update()
    return ds


# ---------- Chả cá ----------
@mon(2.1)
def cha_ca(k):
    from man_1 import _mieng_cha, _thi_la, _vl_cha, _vl_thi_la
    gieo(13)
    vl = _vl_cha()
    ds = _lat_ngua(tha_vao(nhan_ban([_mieng_cha(vl, i) for i in range(6)], 66), k, ma_sat=0.3, tang=16))
    la = _vl_thi_la()
    for o in _nam_tren(ds, 7, 5):
        g, (x, y, _) = ngau(0, 6.28), o.matrix_world.translation
        _thi_la(x - np.cos(g), y - np.sin(g), g, ngau(1.9, 2.6), _ap_mat(o), la)


@le(7.6)
def le_cha_ca():
    from man_1 import _mieng_cha, _vl_cha
    dat(_mieng_cha(_vl_cha(), 0), 0, 0, 0.9, 0, 0, 22)


# ---------- Xúc xích ----------
@mon(1.15)
def xuc_xich(k):
    from man_1 import _khoanh, _vl_xuc_xich
    gieo(31)
    vl = _vl_xuc_xich(0.36)
    mau = [_khoanh(vl, ngau(0.8, 0.95), 1.05, -0.22, i) for i in range(15)]
    dau = [_khoanh(vl, 1.0, 1.05, 0, 15, True)]
    for o in mau + dau:
        dat(o, 0, 0, 0, 0, ngau(-45, 20), 0)  # khoanh nằm khoanh dựng, phần lớn ngửa mặt cắt
    _lap_ho(tha_vao(nhan_ban(mau, 72) + dau, k, ma_sat=0.25, tang=20), mau, k, 0.5, 1.9)


@le(2.9)
def le_xuc_xich():
    from man_1 import _khoanh, _vl_xuc_xich
    dat(_khoanh(_vl_xuc_xich(0.3), 0.95, 1.05, -0.22, 0), 0, 0, 0.35, 12, -32, 0)


# ---------- Thịt kho ----------
@mon(1.7)
def thit_kho(k):
    from man_1 import _khoi_thit, _vl_thit
    gieo(23)
    vl = _vl_thit()
    mau = [_khoi_thit(vl, i, (ngau(2.6, 2.9), ngau(2.3, 2.5), ngau(2.75, 2.95))) for i in range(6)]
    ds = tha_vao(nhan_ban(mau, 40), k, ma_sat=0.25, tang=24, nam=False)
    sot_chau(k, 0.3, '#3d1504', '#6b2d0b')
    H = mat_vat(ds, -SAU_CHAU * k * 0.3)
    R = long_chau(k)[0] * 0.95
    hanh_la(50, R, H, ty=0.86, co=0.85, noi=0.02)
    vun(80, R, H, ['#120b07', '#2c1d12'], 0.05, ty=0.86)


@le(4.4)
def le_thit_kho():
    from man_1 import _khoi_thit, _vl_thit
    dat(_khoi_thit(_vl_thit(), 0, (2.75, 2.4, 2.85)), 0, 0, 0.55, -62, 0, 28)


# ---------- Gà rán ----------
@mon(2.0)
def ga_ran_khay(k):
    from man_1 import _dui, _ma, _vl_ga
    gieo(12)
    vl = _vl_ga()
    mau = [_dinh(*_dui(vl, 1)), _ma(vl, 5), _dinh(*_dui(vl, 8)), _ma(vl, 12)]
    _lap_ho(tha_vao(nhan_ban(mau, 36), k, ma_sat=0.2, tang=10), mau[1::2], k, 1.5, 2.6)
    dat(nhan_ban(mau[1:2], 2)[1], 7.7, 1.4, -2.0, 0, 0, 80)  # khe còn hở sát thành bên phải


@le(8.4)
def le_ga_ran_khay():
    from man_1 import _dui, _vl_ga
    dat(_dinh(*_dui(_vl_ga())), -0.8, 0, 1.5, 0, 0, 24)


# ---------- Trứng rán ----------
def _gac_len(o, x, y, g, duoi, rong, sau):
    """Gác miếng o lên các miếng duoi tại (x, y), quay g độ: nghiêng theo mặt đỡ bên dưới, chỗ cao nhất chạm vừa tới."""
    u, w = (q.ravel() for q in np.meshgrid(np.linspace(-0.46, 0.46, 9) * rong, np.linspace(-0.46, 0.46, 5) * sau))
    c, s = np.cos(np.radians(g)), np.sin(np.radians(g))
    z = mat_vat(duoi, -1.5)(x + c * u - s * w, y + s * u + c * w)
    A = np.column_stack([u, w, np.ones_like(u)])
    p = np.linalg.lstsq(A, z, rcond=None)[0]
    p[:2] = np.clip(p[:2], -0.3, 0.3)
    p[2] += np.quantile(z - A @ p, 0.9)
    X, Y = Vector((1, 0, p[0])).normalized(), Vector((0, 1, p[1]))
    Z = X.cross(Y).normalized()
    o.matrix_world = Matrix.Translation((x, y, p[2])) @ Matrix.Rotation(np.radians(g), 4, 'Z') @ Matrix((X, Z.cross(X), Z)).transposed().to_4x4()
    bpy.context.view_layer.update()


@mon(2.2)
def trung_ran(k):
    from man_1 import _mieng_trung, _vl_trung_ran
    gieo(11)
    vl = _vl_trung_ran()
    mau = [_dinh(*_mieng_trung(vl, i, ngau(6.2, 6.7), 2.2, tron=i == 7)) for i in range(8)]
    # Ba cuộn trứng thái miếng xếp cạnh nhau, miếng sau gối lên lưng miếng trước. Lớp dưới chỉ để kín đáy
    ds, tren = nhan_ban(mau, 60), []
    a, b = long_chau(k)
    for lop, z in enumerate((-2.55, -1.05)):
        for cot in range(3):
            g, lech = ngau(-6, 6), ngau(-0.5, 0.5)
            for hang in range(8):
                x, y = (cot - 1) * 6.75 * (0.88, 1)[lop] + ngau(-0.25, 0.25), (hang - 3.45) * 2.27 * (0.9, 1)[lop] + lech
                o = ds[len(tren)]
                if cot != 1 and hang in (0, 7):
                    x *= 0.93  # chậu bo góc, miếng ở góc ngắn hơn và lùi vào
                tren.append(dat(o, x, y, z + ngau(-0.1, 0.1), -12 + ngau(-3, 3), ngau(-2, 2), g + ngau(-3, 3)))
                if cot != 1 and hang in (0, 7):
                    o.matrix_world = o.matrix_world @ Matrix.Diagonal((0.86, 1, 1, 1))
    bpy.context.view_layer.update()
    # Vài miếng gắp thêm gác lên trên cho vun
    for x, y, g in ((-5.2, 4.6, 12), (2.5, 5.2, -20), (6.6, 1.8, 28), (-1.8, 1.2, -9), (-6.3, -1.6, 24), (2.6, -2.4, 14), (0.2, 3.4, 40)):
        o = ds[len(tren)]
        _gac_len(o, x + ngau(-0.4, 0.4), y + ngau(-0.4, 0.4), g + ngau(-6, 6), tren, 6.4, 2.2)
        tren.append(o)
    for o in ds[len(tren):]:
        bpy.data.objects.remove(o)
    hanh_la(45, a * 0.95, mat_vat(tren, -SAU_CHAU * k), ty=b / a, co=0.8, noi=-0.02)


@le(8.6)
def le_trung_ran():
    from man_1 import _mieng_trung, _vl_trung_ran
    dat(_dinh(*_mieng_trung(_vl_trung_ran(), 1, 6.8, 2.2)), 0, 0, 0.3, 0, 0, 14)
