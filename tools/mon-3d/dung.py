# Dựng hình món bằng Blender, chạy ngầm:
#   blender -b --factory-startup --python-exit-code 1 -P tools/mon-3d/dung.py -- <thư mục ra> <điểm ảnh mỗi cm> <số mẫu> [món…]
# Không ghi tên món nào thì dựng hết. Ra PNG nền trong suốt; nen-anh.py thu bóng lại rồi nén sang webp cho trang.
import importlib
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nen  # noqa: E402

# tên ảnh: (tệp, hàm dựng, rộng và cao của khung hình theo cm, tâm ngắm)
P = (9.6, 8.4, (0, 0, 0.9))
TO = (11.2, 9.8, (0, 0, 0.9))  # món to: khung rộng hơn, cùng tỉ lệ, để lên trang vẫn lọt ngăn khay
CANH = (8.0, 7.0, (0, 0, 0))
BAT = (12.0, 11.0, (0, 0, 2.0))
COC = (11.0, 13.4, (0, 0, 5.4))
CAC_MON = {
    'trung-cut-kho': ('man_1', 'trung_cut', *P), 'cha-ca': ('man_1', 'cha_ca', *P), 'xuc-xich': ('man_1', 'xuc_xich', *P),
    'thit-kho': ('man_1', 'thit_kho', *P), 'ga-ran-khay': ('man_1', 'ga_ran', *P), 'trung-ran': ('man_1', 'trung_ran', *TO),
    'nem-ran': ('man_2', 'nem_ran', *P), 'suon-nuong': ('man_2', 'suon_nuong', *P), 'ca-kho': ('man_2', 'ca_kho', *P),
    'tom-rim': ('man_2', 'tom_rim', *P), 'dau-nhoi': ('man_2', 'dau_nhoi', *P), 'dau-ran': ('man_2', 'dau_ran', *P),
    'rau-muong': ('rau', 'rau_muong', *P), 'bap-cai': ('rau', 'bap_cai', *P), 'dau-co-ve': ('rau', 'dau_co_ve', *P),
    'gia-do': ('rau', 'gia_do', *P), 'ngo-xao': ('rau', 'ngo_xao', *P), 'dua-gop': ('rau', 'dua_gop', *P),
    'com-trang': ('com_canh', 'com_trang', 14.4, 9.4, (0, 0, 0.9)), 'canh-trung': ('com_canh', 'canh_trung', *CANH), 'canh-bap-cai': ('com_canh', 'canh_bap_cai', *CANH),
    'bat-com': ('com_canh', 'bat_com', *BAT), 'bat-canh-trung': ('com_canh', 'bat_canh_trung', *BAT), 'bat-canh-bap-cai': ('com_canh', 'bat_canh_bap_cai', *BAT),
    'tra-da': ('com_canh', 'tra_da', *COC), 'sua-dau-nanh': ('com_canh', 'sua_dau', *COC), 'nuoc-cam': ('com_canh', 'nuoc_cam', *COC),
    'khay': ('khay', 'khay', 29.0, 19.0, (0, 0, -0.6)), 'chau': ('khay', 'chau', 12.0, 10.0, (0, 0, -0.6)),
}
NUOC = {'tra-da', 'sua-dau-nanh', 'nuoc-cam'}  # cốc thì nhìn ngang hơn mới ra dáng cốc

# Chậu đầy ở quầy: gọi là quay/<món>. Một miếng lẻ để nhảy từ chậu sang khay: gọi là le/<món>
import quay  # noqa: E402

ra, ppc, mau_so, *chon = sys.argv[sys.argv.index('--') + 1:]
for q in ('', 'quay', 'le'):
    os.makedirs(os.path.join(ra, q), exist_ok=True)
for ten in chon or [*CAC_MON, *(f'quay/{m}' for m in quay.K), *(f'le/{m}' for m in quay.LE)]:
    if '/' in ten:
        quay.dung(ten, os.path.abspath(ra), float(ppc), int(mau_so))
        continue
    tep, ham, rong, cao, tam = CAC_MON[ten]
    t = time.time()
    nen.canh_moi()
    nen.gieo(7)
    m = importlib.import_module(tep)
    getattr(m, ham)()
    if tep == 'khay':
        nen.san_bong(-(m.SAU if ten == 'khay' else m.SAU_CHAU) - 0.25)
    elif not ten.startswith('canh-'):
        nen.san_bong()
    nen.may_anh(rong, cao, tam, math.radians(62) if ten in NUOC else nen.NGHIENG)
    nen.chup(os.path.join(os.path.abspath(ra), ten + '.png'), round(rong * float(ppc)), round(cao * float(ppc)), int(mau_so))
    print(f'XONG {ten} {time.time() - t:.0f}s', flush=True)
