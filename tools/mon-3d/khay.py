# Khay inox năm ngăn và chậu inox ở quầy, để trống.
import numpy as np
from nen import VL, luoi


# Tâm ngăn và cỡ ngăn (cm). Đổi ở đây thì đổi cả chỗ đặt món trong public/js/cang-tin/khay-mon.js,
# đổi cỡ chậu thì chỉnh lại viền vàng .chau-anh::before trong public/css/cang-tin.css.
KHAY = (28.0, 20.2)
SAU = 1.7
SAU_CHAU = 1.9
NGAN = {'nho-1': (-8.75, 5.2, 8.3, 7.6), 'nho-2': (0.45, 5.2, 8.3, 7.6), 'tron': (9.2, 5.2, 7.6, 7.6), 'lon': (-5.5, -4.25, 14.8, 9.5), 'vua': (7.85, -4.25, 10.1, 9.5)}


def _phong_chup():
    """Inox soi lại mọi thứ quanh nó, nên thay ảnh nền bằng một phòng chụp sáng đều, hơi chuyển sắc từ trái sang phải."""
    import bpy
    w = bpy.context.scene.world.node_tree
    n, l = w.nodes, w.links
    bg = next(x for x in n if x.type == 'BACKGROUND')
    huong = n.new('ShaderNodeSeparateXYZ')
    l.new(n.new('ShaderNodeTexCoord').outputs['Generated'], huong.inputs[0])

    def tinh(phep, a, b):
        m = n.new('ShaderNodeMath')
        m.operation = phep
        for k, x in enumerate((a, b)):
            if isinstance(x, (int, float)):
                m.inputs[k].default_value = x
            else:
                l.new(x, m.inputs[k])
        return m.outputs[0]

    # Phía sau sáng, phía trước (thành ngăn quay về) tối hơn thì mới thấy ngăn lõm xuống
    t = tinh('ADD', tinh('MULTIPLY', huong.outputs[1], 0.42), tinh('MULTIPLY', huong.outputs[0], -0.4))
    mau_nen = n.new('ShaderNodeValToRGB')
    l.new(tinh('ADD', t, 0.4), mau_nen.inputs[0])
    e = mau_nen.color_ramp.elements
    while len(e) < 5:
        e.new(0.5)
    for x, (p, m) in zip(e, [(0.0, 0.18), (0.25, 0.34), (0.5, 0.6), (0.72, 0.8), (1.0, 1.0)]):
        x.position, x.color = p, (m * 0.98, m, m, 1)
    l.new(mau_nen.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 1.0
    for d in bpy.data.lights:
        d.energy *= 0.4


def khay():
    _phong_chup()
    _tam(*KHAY, NGAN, SAU, 2.3, 1.7)


CHAU = (9.9, 8.7, 1.8)  # lòng chậu: rộng, sâu vào trong, bo góc


def chau():
    """Chậu inox ở quầy, để trống. Món đầy chậu là hình riêng (quay.py) đặt chồng lên hình này."""
    _phong_chup()
    vo_chau()


def vo_chau():
    return _tam(11.2, 10.0, {'chau': (0, 0, *CHAU[:2])}, SAU_CHAU, 2.2, CHAU[2], 1.1)


def _tam(W, C, ngan, sau, bo, bo_ngan, doc=0.75):
    """Tấm inox W x C cm dập lõm các ngăn, bo: góc tấm, bo_ngan: góc ngăn, doc: thành ngăn thoải bao nhiêu."""
    b = 0.05
    x, y = np.meshgrid(np.arange(-W / 2, W / 2 + b, b), np.arange(-C / 2, C / 2 + b, b), indexing='ij')

    def vuong(x, y, w, h, r):
        a, c = np.abs(x) - (w / 2 - r), np.abs(y) - (h / 2 - r)
        return np.hypot(np.maximum(a, 0), np.maximum(c, 0)) + np.minimum(np.maximum(a, c), 0) - r

    muot = lambda t: (lambda s: s * s * (3 - 2 * s))(np.clip(t, 0, 1))
    D = vuong(x, y, W, C, bo)
    z = np.zeros_like(x)
    for ten, (cx, cy, w, h) in ngan.items():
        d = np.hypot(x - cx, y - cy) - w / 2 if ten == 'tron' else vuong(x - cx, y - cy, w, h, bo_ngan)
        z = z - sau * muot(-d / doc) + 0.035 * np.exp(-((d - 0.12) / 0.1) ** 2)
    z -= 0.55 * np.clip(1 + D / 0.4, 0, 1) ** 2  # mép ngoài cụp xuống
    z += 0.05 * np.exp(-((D + 0.55) / 0.12) ** 2)
    # Đỉnh lọt ra ngoài viền thì kéo về đúng viền, để mép khay không răng cưa
    gx, gy = np.gradient(D, b)
    ngoai = np.maximum(D, 0)
    x, y = x - gx * ngoai, y - gy * ngoai
    ma = np.arange(x.size).reshape(x.shape)
    trong = D < 0
    o4 = trong[:-1, :-1] | trong[1:, :-1] | trong[1:, 1:] | trong[:-1, 1:]
    f = np.stack([ma[:-1, :-1][o4], ma[1:, :-1][o4], ma[1:, 1:][o4], ma[:-1, 1:][o4]], 1)
    dung = np.unique(f)
    moi = np.full(x.size, -1)
    moi[dung] = np.arange(len(dung))
    v = np.stack([x, y, z], -1).reshape(-1, 3)[dung]
    vl = VL('inox', '#e8eaea', bong=0.26, kim=1.0)
    vl.bong_theo(vl.nhieu(1.2, 5, gian=(0.25, 6, 1)), 0.2, 0.36)
    vl.san(vl.nhieu(3, 6, 0.7, gian=(0.3, 14, 1)), 0.06, 0.02)
    return luoi('khay', v, moi[f], vl.m)
