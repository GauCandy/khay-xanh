"""Làm lại các ảnh căng tin trên web từ ảnh chụp gốc. Cần Pillow, NumPy, SciPy.

    python -P -X utf8 tools/anh-cang-tin.py <thư mục ảnh gốc> [tên việc...]      # không ghi tên việc thì làm hết

Ảnh gốc là 7.jpg, 10.jpg, 11.jpg, 18.jpg, 19.jpg, cỡ 2000 x 1500 (18.jpg đứng, 1500 x 2000).
Mọi toạ độ trong tệp này là điểm ảnh của ảnh gốc. Chụp lại ảnh mới thì phải đo lại các toạ độ đó.
Hai ảnh quầy (đầu trang và cạnh ô đăng nhập) CÓ người đứng quầy, chủ web cố ý chụp như vậy, đừng thay bằng tấm trống người.
Ảnh đầu trang quay-cang-tin.webp cắt từ 7.jpg, đã có sẵn trong public/img nên không dựng lại ở đây.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

GOC = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
RA = Path(__file__).resolve().parent.parent / 'public' / 'img'
QC = RA / 'quang-cao'


# ---------- Đồ dùng chung ----------
def doc(ten):
    return np.asarray(Image.open(GOC / ten).convert('RGB')).astype(np.float64) / 255


def ghi(anh, duong, cl=84):
    """anh: mảng 0..1, có thể có kênh trong suốt."""
    m = Image.fromarray((np.clip(anh, 0, 1) * 255 + 0.5).astype(np.uint8))
    m.save(duong, 'WEBP', quality=cl, method=6, alpha_quality=95)
    print(f'{duong.relative_to(RA)}: {m.width}x{m.height}, {duong.stat().st_size // 1024} KB')


def tuyen_tinh(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def srgb(a):
    a = np.clip(a, 0, None)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])


def oklab(a):
    return np.cbrt(tuyen_tinh(a) @ M1.T) @ M2.T


def tu_oklab(l):
    return srgb((l @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T)


def lay_mau(a, x, y):
    """Lấy màu ở toạ độ lẻ bằng spline bậc 3."""
    return np.stack([nd.map_coordinates(a[..., k], [y, x], order=3, mode='nearest') for k in range(a.shape[2])], -1)


def net(a, r, luc):
    """Làm nét trên độ sáng, chặn quầng sáng quanh mép."""
    l = oklab(a)
    s = l[..., 0]
    m = s + luc * (s - nd.gaussian_filter(s, r))
    l[..., 0] = np.clip(m, nd.minimum_filter(s, 3) - 0.02, nd.maximum_filter(s, 3) + 0.02)
    return tu_oklab(l)


def bot_nhieu(a, r=1.2, nguong=0.018):
    """Lọc nhiễu chỗ phẳng, giữ mép: trộn bản mờ theo độ lệch cục bộ (guided filter)."""
    k = lambda z: nd.gaussian_filter(z, r)
    ra = np.empty_like(a)
    for i in range(3):
        c = a[..., i]
        tb = k(c)
        ps = k(c * c) - tb * tb
        h = ps / (ps + nguong ** 2)
        ra[..., i] = k(h) * c + k(tb * (1 - h))
    return ra


def xanh_vach(b, sang=1.05):
    """Vách trong ảnh ngả ô liu và lốm đốm nâu. Kéo về một sắc xanh gần nền xanh men của trang; gỗ, chữ vàng và hoa giữ nguyên."""
    L, A, B = np.moveaxis(oklab(b), -1, 0)
    goc = np.degrees(np.arctan2(B, A))
    dam = np.hypot(A, B)
    vach = np.clip((0.68 - L) / 0.06, 0, 1) * np.clip((0.092 - dam) / 0.015, 0, 1)
    vach *= np.maximum(np.clip((goc - 84) / 10, 0, 1) * np.clip((172 - goc) / 12, 0, 1), np.clip((0.028 - dam) / 0.01, 0, 1) * np.clip((0.4 - L) / 0.08, 0, 1))
    vach = nd.gaussian_filter(vach, 1)
    # Màu của vách lấy theo cả mảng cho hết lốm đốm, sáng tối vẫn theo từng điểm
    nen = nd.gaussian_filter(vach, 5) + 1e-4
    A2, B2 = nd.gaussian_filter(A * vach, 5) / nen, nd.gaussian_filter(B * vach, 5) / nen
    m = np.hypot(A2, B2)
    g = np.arctan2(B2, A2) + np.radians(19)
    m = np.clip(1.5 * m, 0.035, 0.1) * np.clip(L / 0.42, 0.35, 1)
    A, B = A + vach * (m * np.cos(g) - A), B + vach * (m * np.sin(g) - B)
    L = np.clip(L * (1 + (sang - 1) * np.clip(L / 0.5, 0, 1)), 0, 1)
    L = L + 0.10 * (L - 0.5) * L * (1 - L) * 4
    return tu_oklab(np.stack([L, A, B], -1))


# ---------- b) Ảnh đứng cạnh biểu mẫu đăng nhập ----------
def anh_dung(a, goc4, ra, sang, am):
    """Cắt và nắn một khung bốn góc (trái trên, phải trên, phải dưới, trái dưới) thành 900 x 1200, rồi chỉnh màu."""
    W, H = 900, 1200
    X, Y = np.meshgrid((np.arange(W) + 0.5), (np.arange(H) + 0.5))
    a = bot_nhieu(a, 1.2, 0.02)
    m = phoi_canh([(0, 0), (W, 0), (W, H), (0, H)], goc4)
    q = np.stack([X, Y, np.ones_like(X)], -1) @ m.T
    n = (goc4[1][0] - goc4[0][0]) / W
    a = np.stack([nd.gaussian_filter(a[..., i], max(0, 0.45 * (n - 1))) for i in range(3)], -1)
    b = np.clip(lay_mau(a, q[..., 0] / q[..., 2] - 0.5, q[..., 1] / q[..., 2] - 0.5), 0, 1)
    L, A, B = np.moveaxis(oklab(b), -1, 0)
    trung = np.clip(1 - np.hypot(A, B) / 0.05, 0, 1)       # tường, sàn, trần: gần như không màu
    L = L ** (1 / sang)
    L = L + 0.16 * (L - 0.5) * L * (1 - L) * 4
    A = A * 1.12 + trung * am * 0.25
    B = B * 1.12 + trung * am
    ghi(net(tu_oklab(np.stack([L, A, B], -1)), 1.2, 0.35), ra, 80)


def phoi_canh(tu, den):
    """Ma trận 3x3 đưa bốn điểm tu về bốn điểm den."""
    d = []
    for (x, y), (u, v) in zip(tu, den):
        d += [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]
    d = np.array(d, float)
    return np.append(np.linalg.solve(d[:, :8], d[:, 8]), 1).reshape(3, 3)


def sanh_doc():
    anh_dung(doc('18.jpg'), [(6, 98), (1386, 98), (1386, 1938), (6, 1938)], QC / 'sanh-doc.webp', 1.14, 0.008)


def quay_doc():
    """Quầy có người đứng, cùng cỡ với sanh-doc nhưng không có cây thông, để dùng sau mùa Giáng sinh."""
    anh_dung(doc('19.jpg'), [(480, 20), (1470, 20), (1470, 1340), (480, 1340)], QC / 'quay-doc.webp', 1.06, 0.006)


def dao_doc():
    """7.jpg: cành đào, tai thỏ trắng và chậu cây trên quầy, dùng cạnh biểu mẫu đăng nhập dịp Tết. Khung cắt tránh hẳn bạn ngồi quầy."""
    a = doc('7.jpg')[:, 1380:]
    anh_dung(a, [(64, 418), (620, 418), (620, 1159.4), (64, 1159.4)], QC / 'dao-doc.webp', 1.04, 0.004)


# ---------- c) Biển quán cà phê và vách lam treo biển ----------
def bien_quan():
    """10.jpg: mặt biển COFFEE SHOP & CAKE nắn thẳng. Trong ảnh biển ngả xanh dương vì máy bù sáng; ở đây trả về nền trắng ấm,
    giữ vệt sáng tối của tấm mica, chữ tách thành độ phủ rồi tô lại một màu xanh cho sắc nét. Biển thật chữ sát hai mép,
    nên nới thêm mặt mica hai bên cho thoáng."""
    W, H, mi = 1160, 178, 20                                        # mi: mép dưới dày của hộp đèn
    m = phoi_canh([(0, 0), (W, 0), (W, H), (0, H)], [(667.2, 173.3), (1435.6, 201.8), (1440.6, 318.2), (661.9, 297.8)])
    X, Y = np.meshgrid(np.arange(W) + 0.5, np.arange(H) + 0.5)
    q = np.stack([X, Y, np.ones_like(X)], -1) @ m.T
    a = np.clip(lay_mau(doc('10.jpg'), q[..., 0] / q[..., 2] - 0.5, q[..., 1] / q[..., 2] - 0.5), 0, 1)

    do = a[..., 0]                                                  # chữ xanh gần như không có đỏ
    nen = nd.gaussian_filter(nd.percentile_filter(do, 85, size=(41, 41)), 12)
    phu = np.clip((nen - do) / (nen - 0.03), 0, 1)
    trong = (X > 5) & (X < W - 5) & (Y > 30) & (Y < H - 24)         # mép tối quanh biển không phải chữ
    chu = nd.gaussian_filter(np.clip((phu - 0.30) / 0.38, 0, 1), 0.6) * trong
    vet = 1 + 0.55 * (nen / np.median(nen) - 1)
    le = 46
    chu, vet = np.pad(chu, ((0, 0), (le, le))), np.pad(vet, ((0, 0), (le, le)), mode='reflect')
    W += 2 * le
    X, Y = np.meshgrid(np.arange(W) + 0.5, np.arange(H) + 0.5)
    dem = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y))
    vet = vet * (1 - 0.05 * np.exp(-dem / 14))                      # ánh đèn yếu dần ra mép
    mica = np.array([0.985, 0.992, 0.955]) * np.clip(vet, 0.86, 1.02)[..., None]
    mat = mica * (1 - chu[..., None]) + np.array([0.02, 0.46, 0.24]) * chu[..., None]

    # Thêm mép dưới của hộp đèn, bo góc rồi mới có kênh trong suốt
    T = H + mi
    r = np.zeros((T, W, 4))
    Y2, X2 = np.mgrid[:T, :W] + 0.5

    def bo(l, t, p, d, g):
        dx = np.maximum(np.maximum(l + g - X2, X2 - (p - g)), 0)
        dy = np.maximum(np.maximum(t + g - Y2, Y2 - (d - g)), 0)
        return np.clip(g - np.hypot(dx, dy) + 0.5, 0, 1)
    truoc, sau = bo(0, 0, W, H, 30), bo(9, mi, W - 9, T, 30)
    canh = np.array([0.60, 0.60, 0.55]) * (1 - 0.35 * np.clip((Y2 - H) / mi, 0, 1))[..., None]
    day = np.concatenate([mat, np.repeat(mat[-1:], mi, 0)])
    vien = np.clip((truoc - nd.minimum_filter(truoc, 5)) * 1.0, 0, 1)[..., None]
    day = day * (1 - vien) + np.array([1, 1, 0.985]) * vien         # gờ mica sáng quanh mặt biển
    al = np.maximum(truoc, sau)
    r[..., :3] = canh * (1 - truoc[..., None]) + day * truoc[..., None]
    r[..., 3] = al
    ghi(r, QC / 'bien-quan.webp', 88)


def vach_lam():
    """19.jpg: một mảng vách lam, nắn cho hai mép khớp nhau để lặp ngang làm nền sau biển quán."""
    a = doc('19.jpg')
    # Đo nhịp thanh: tự so khớp dải giữa vách
    d = a[60:220, 1250:1650].mean((0, 2))
    d = d - nd.gaussian_filter1d(d, 30)
    x = np.arange(0, 240)
    buoc = np.arange(18, 25, 0.02)
    khop = [np.corrcoef(np.interp(x, np.arange(400), d), np.interp(x + 6 * b, np.arange(400), d))[0, 1] for b in buoc]
    nhip = buoc[int(np.argmax(khop))]
    so, W, H = 14, 392, 300                                         # 14 thanh, mỗi thanh 28 điểm
    X, Y = np.meshgrid(1252 + (np.arange(W) + 0.5) * so * nhip / W, 40 + (np.arange(H) + 0.5) * 0.76)
    b = xanh_vach(np.clip(lay_mau(bot_nhieu(a, 1.2, 0.025), X, Y), 0, 1), 1)
    # San phẳng sáng tối ngang, chỉ chừa vân của thanh
    l = oklab(b)
    tb = nd.uniform_filter(l[..., 0], (61, 57), mode=('nearest', 'wrap'))
    l[..., 0] += 0.40 - tb
    for k, v in (1, -0.045), (2, 0.036):                            # một sắc xanh rêu, khe tối thì bớt đậm màu
        l[..., k] = v * np.clip(l[..., 0] / 0.42, 0.3, 1.1)
    n = 12                                                          # hoà hai mép
    t = np.linspace(0.5, 0, n)[None, :, None]
    trai, phai = l[:, :n].copy(), l[:, -n:].copy()
    l[:, :n] = trai * (1 - t) + phai[:, ::-1] * t
    l[:, -n:] = phai * (1 - t[:, ::-1]) + trai[:, ::-1] * t[:, ::-1]
    print('nhịp thanh', round(float(nhip), 2))
    ghi(tu_oklab(l), QC / 'vach-lam.webp', 72)


# ---------- d) Cành đào cho dịp Tết ----------
def em(x, p, q):
    t = np.clip((x - p) / (q - p), 0, 1)
    return t * t * (3 - 2 * t)


def bam_mep(m, a, r, eps=3e-4):
    """Guided filter màu: kéo mặt nạ thô về đúng mép trong ảnh."""
    f = lambda z: nd.uniform_filter(z, 2 * r + 1)
    tb = [f(a[..., i]) for i in range(3)]
    tm = f(m)
    c = np.stack([f(a[..., i] * m) - tb[i] * tm for i in range(3)], -1)
    s = np.empty(m.shape + (3, 3))
    for i in range(3):
        for j in range(3):
            s[..., i, j] = f(a[..., i] * a[..., j]) - tb[i] * tb[j] + eps * (i == j)
    g = np.linalg.solve(s, c[..., None])[..., 0]
    b = tm - sum(g[..., i] * tb[i] for i in range(3))
    return np.clip(sum(f(g[..., i]) * a[..., i] for i in range(3)) + f(b), 0, 1)


# Đường đi của thân, cành to và nhánh nhỏ, đo trong khung cắt x 1380..2000, y 420..1500 của 7.jpg. Số cuối là bề rộng.
THAN = [
    ([(495, 870), (465, 825), (432, 772), (408, 722), (388, 672), (380, 630), (395, 595), (380, 545), (362, 495), (352, 445), (342, 408)], 38),
    ([(352, 445), (352, 380), (343, 300), (328, 255), (320, 220)], 20), ([(395, 592), (440, 562), (478, 528), (500, 485), (524, 425)], 34),
    ([(495, 855), (485, 825), (470, 795)], 24), ([(490, 840), (502, 815)], 24), ([(560, 700), (578, 672), (592, 648)], 24),
    ([(342, 408), (300, 395), (275, 365), (250, 320), (225, 285), (205, 262)], 22),
]
NHANH = [
    ([(248, 322), (230, 292), (209, 262), (196, 248), (180, 232), (166, 215)], 2.6), ([(252, 314), (236, 285), (218, 260), (206, 250)], 2.2),
    ([(240, 300), (222, 282), (206, 268), (192, 258)], 1.6), ([(170, 216), (140, 212), (120, 213), (104, 213)], 1.7), ([(190, 222), (176, 216), (160, 214)], 1.5),
    ([(192, 226), (187, 208), (188, 190), (194, 174), (197, 158), (200, 140), (201, 122), (200, 112)], 1.7), ([(200, 222), (206, 212), (216, 208), (228, 207)], 1.4),
    ([(214, 114), (222, 126), (231, 140), (238, 152), (245, 160)], 1.5), ([(166, 134), (171, 139), (178, 148)], 1.2), ([(150, 165), (160, 163)], 1.2),
    ([(256, 186), (270, 198), (281, 211), (290, 224), (296, 240)], 1.8), ([(291, 186), (294, 194), (298, 206), (303, 222), (304, 238), (300, 254), (303, 272), (312, 292)], 1.8),
    ([(247, 220), (248, 245), (244, 268), (240, 286), (243, 306)], 1.6), ([(220, 246), (232, 241), (247, 238)], 1.3), ([(258, 322), (272, 313), (284, 303), (300, 288)], 1.5),
    ([(284, 368), (262, 366), (235, 362), (214, 359)], 2.6), ([(284, 372), (262, 369), (225, 368), (190, 369), (150, 367), (134, 366)], 2.2),
    ([(200, 368), (190, 380), (176, 392)], 1.3), ([(150, 370), (128, 384), (104, 398), (84, 410)], 1.5), ([(116, 400), (100, 412), (84, 430)], 1.2), ([(172, 268), (186, 262)], 1.2),
    ([(342, 300), (372, 274), (410, 244), (450, 214), (499, 178)], 1.8), ([(428, 240), (465, 217), (490, 205), (514, 207)], 1.3),
    ([(456, 300), (470, 262), (488, 243)], 1.5), ([(446, 300), (478, 276), (505, 262)], 1.3), ([(330, 300), (345, 282), (352, 268)], 1.5),
]


def vung(H, W, duong):
    im = Image.new('L', (W, H))
    d = ImageDraw.Draw(im)
    for diem, r in duong:
        d.line(diem, fill=255, width=r, joint='curve')
        for x, y in diem:
            d.ellipse((x - r / 2, y - r / 2, x + r / 2, y + r / 2), fill=255)
    return np.asarray(im) > 0


def ve_nhanh(H, W):
    im = Image.new('L', (W * 4, H * 4))
    d = ImageDraw.Draw(im)
    for diem, r in NHANH:
        q = np.array(diem, float)
        u = np.linspace(0, len(q) - 1, len(q) * 8)
        f = np.stack([nd.map_coordinates(q[:, j], [u], order=2, mode='nearest') for j in (0, 1)], 1) * 4 + 2
        for i in range(len(f) - 1):
            w = max(2, int(round(r * 4 * (1 - 0.35 * i / len(f)))))
            d.line([tuple(f[i]), tuple(f[i + 1])], fill=255, width=w)
            d.ellipse([f[i][0] - w / 2, f[i][1] - w / 2, f[i][0] + w / 2, f[i][1] + w / 2], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX)).astype(float) / 255


def dao_tet():
    """7.jpg: tách cành đào. Hoa tách theo sắc hồng, thân theo sắc nâu trong vùng đã khoanh, nhánh trên nền sáng theo độ tối.
    Riêng nhánh nằm trước vách lam lẫn với khe vách nên được vạch lại đúng theo đường của nó trong ảnh."""
    a = doc('7.jpg')[420:1500, 1380:2000]
    H, W = a.shape[:2]
    Y, X = np.mgrid[:H, :W]
    L, A, B = np.moveaxis(oklab(a), -1, 0)
    k8 = np.ones((3, 3))

    hoa = em(nd.gaussian_filter(A - 0.3 * np.maximum(B, 0), 0.8), 0.045, 0.08)
    hoa = em(bam_mep(hoa, a, 3), 0.25, 0.8)
    gan = nd.distance_transform_edt(hoa < 0.6)

    than = vung(H, W, THAN)
    nau = np.maximum(em(B + 0.4 * A, 0.022, 0.036) * em(0.70 - L, 0, 0.06), em(0.44 - L, 0, 0.08) * em(A, 0.004, 0.012)) * (1 - em(-A, 0.004, 0.012))
    canh = em(bam_mep(np.where(than, nau, 0), a, 2), 0.3, 0.75) * nd.binary_dilation(than)

    s = nd.gaussian_filter(L, 0.5)
    nen = nd.gaussian_filter(nd.grey_closing(s, size=(9, 9)), 2)
    nho = em(nen - s, 0.07, 0.24) * (nen > 0.66) * (gan < 9)
    vach = (X < 285) | ((Y < 300) & (X < 398)) | ((Y < 425) & (X < 356))
    khac = ((Y > 425) & (Y < 520) & (X > 558)) | ((Y > 195) & (Y < 262) & (X > 498)) | (Y > 900)   # mắt thỏ, mép gỗ, chậu
    nho[vach | khac] = 0
    nho[590:700, 470:] *= gan[590:700, 470:] < 3                                                    # khăn lưới vàng của thỏ

    kem = em(L, 0.745, 0.80) * em(B, -0.02, 0.012) * (gan < 13) * (Y < 335) * ((X < 262) | ((L > 0.8) & (X < 318) & (Y < 300)))
    kem = nd.gaussian_filter(nd.binary_opening(kem > 0.4, np.ones((2, 2))).astype(float), 0.5) * (kem > 0.1)
    roi = ((X < 207) & (Y > 281) & (Y < 348)) | ((X > 206) & (X < 238) & (Y > 329) & (Y < 350))      # hoa lẻ trước chậu cây
    hoa = np.where(roi, 0, np.maximum(hoa, kem))

    mo = 1 - (1 - hoa) * (1 - canh) * (1 - nho)
    nh, n = nd.label(mo < 0.5)
    lo = np.isin(nh, np.where(nd.sum(mo < 0.5, nh, range(1, n + 1)) < 26)[0] + 1)
    mo = np.maximum(mo, nd.gaussian_filter(lo.astype(float), 0.6) * lo)

    # Màu ở mép lấy từ điểm chắc chắn gần nhất, nhờ vậy không còn viền xanh hay trắng của nền cũ
    i = nd.distance_transform_edt(mo <= 0.92, return_indices=True)[1]
    ruot = np.stack([nd.gaussian_filter(a[i[0], i[1]][..., j], 0.8) for j in range(3)], -1)
    v = em(mo, 0.75, 1)[..., None]
    mau = a * v + ruot * (1 - v)

    sau = ve_nhanh(H, W) * 0.94 * (1 - mo)
    van = 1 + 0.75 * nd.gaussian_filter(np.random.default_rng(3).normal(size=(H, W)), 1.5)
    het = mo + sau
    mau = (mau * mo[..., None] + np.array([0.27, 0.17, 0.17]) * van[..., None] * sau[..., None]) / np.maximum(het, 1e-3)[..., None]

    co = nd.binary_dilation(het > 0.3, iterations=2)
    nh, n = nd.label(co, k8)
    vun = np.isin(nh, np.where(nd.sum(co, nh, range(1, n + 1)) < 700)[0] + 1)
    het = np.where(vun | ((X > 566) & (Y > 420) & (Y < 516)), 0, het)
    # Rồi quét nốt các chấm li ti sát mép hoa
    nh, n = nd.label(het > 0.12, k8)
    cham = np.isin(nh, np.where(nd.sum(het > 0.12, nh, range(1, n + 1)) < 45)[0] + 1)
    het = np.where(cham | (het < 0.06), 0, het)
    ghi(np.dstack([mau, het])[96:876, 66:620], QC / 'dao-tet.webp', 80)


VIEC = {'sanh-doc': sanh_doc, 'quay-doc': quay_doc, 'dao-doc': dao_doc,
        'bien-quan': bien_quan, 'vach-lam': vach_lam, 'dao-tet': dao_tet}

if __name__ == '__main__':
    for ten in sys.argv[2:] or VIEC:
        VIEC[ten]()
