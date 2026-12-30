# Nén hình món từ PNG sang webp: python tools/mon-3d/nen-anh.py <thư mục PNG> <thư mục ra> <rộng tối đa> [món…]
# Bóng đổ chỉ giữ phần sát món rồi tắt dần, nên mép hình không bao giờ lộ vệt cắt.
import pathlib
import sys
import numpy as np
from PIL import Image, ImageFilter

sys.stdout.reconfigure(encoding='utf-8')
RONG = {'khay': 1000, 'chau': 760}  # hai hình này có cỡ riêng, không theo tham số rộng tối đa

vao, ra, rong, *chon = sys.argv[1:]
vao, ra, rong = pathlib.Path(vao), pathlib.Path(ra), int(rong)
ra.mkdir(parents=True, exist_ok=True)


def thu_bong(anh, dam=0.8):
    a = np.asarray(anh).astype(float) / 255
    al, sang = a[..., 3], a[..., :3].max(2)
    vat = (al > 0.97) | ((sang > 0.05) & (al > 0.02))  # còn lại là bóng: đen và trong
    loang = Image.fromarray((vat * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(anh.width * 0.035))
    gan = np.clip(np.asarray(loang).astype(float) / 255 * 2.0, 0, 1)
    h, w = al.shape
    y, x = np.mgrid[0:h, 0:w]
    mep = np.clip(np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h) / 0.06, 0, 1)
    # Bóng còn lấm tấm vì bước khử nhiễu không đụng tới độ trong: làm mịn, chỉ lấy trung bình ở phần không có món
    mo = lambda m: np.asarray(Image.fromarray((m * 255).round().astype('uint8')).filter(ImageFilter.GaussianBlur(anh.width * 0.006))) / 255
    bong = mo(np.where(vat, 0.0, al)) / np.maximum(mo(np.where(vat, 0.0, 1.0)), 0.02)
    a[..., 3] = np.where(vat, al, bong * gan * dam * mep)
    a[..., :3] = np.where(vat[..., None], a[..., :3], 0)
    return Image.fromarray((a * 255 + 0.5).astype('uint8'), 'RGBA')


def bong_chau(anh, dam=0.5):
    """Món trong chậu đầy: bóng nằm trọn trong lòng chậu nên giữ hết, chỉ nhạt bớt cho thấy inox."""
    a = np.asarray(anh).astype(float) / 255
    al, sang = a[..., 3], a[..., :3].max(2)
    # Bóng thì đen tuyệt đối. Đốm đen li ti nằm lọt trong món là tiêu hay chỗ cháy sém, không phải bóng
    toi = Image.fromarray(((sang < 0.02) * 255).astype('uint8')).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
    vat = np.asarray(toi) < 128
    mo = lambda m: np.asarray(Image.fromarray((m * 255).round().astype('uint8')).filter(ImageFilter.GaussianBlur(anh.width * 0.006))) / 255
    bong = mo(np.where(vat, 0.0, al)) / np.maximum(mo(np.where(vat, 0.0, 1.0)), 0.02)
    a[..., 3] = np.where(vat, al, bong * dam)
    a[..., :3] = np.where(vat[..., None], a[..., :3], 0)
    return Image.fromarray((a * 255 + 0.5).astype('uint8'), 'RGBA')


if __name__ == '__main__':
    kieu = vao.name  # quay: chậu đầy, le: một miếng lẻ, còn lại là phần ăn
    for p in sorted(vao.glob('*.png')):
        if chon and p.stem not in chon:
            continue
        i = Image.open(p).convert('RGBA')
        i = i if p.stem.startswith('canh-') and kieu != 'quay' or kieu == 'le' else bong_chau(i) if kieu == 'quay' else thu_bong(i)
        r = RONG.get(p.stem, rong)
        if i.width > r:
            i = i.resize((r, round(i.height * r / i.width)), Image.LANCZOS)
        i.save(ra / f'{p.stem}.webp', quality=86, alpha_quality=92, method=6)
        vat = np.asarray(i)[..., 3] > 245
        ys, xs = np.where(vat)
        cham = [t for t, d in (('trái', xs.min() < 3), ('phải', xs.max() > i.width - 4), ('trên', ys.min() < 3), ('dưới', ys.max() > i.height - 4)) if d]
        print(f'{p.stem}: {i.width}x{i.height}, {(ra / (p.stem + ".webp")).stat().st_size // 1024} KB, món chiếm {np.ptp(xs) / i.width:.0%} x {np.ptp(ys) / i.height:.0%}', ('CHẠM MÉP ' + ', '.join(cham)) if cham else '')
