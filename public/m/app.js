// Khởi động bản điện thoại: dựng các màn, nối điều hướng, chuyển cảnh, nhịp cập nhật.
import { getState, subscribe, isActive, orderStage, getPlace, STAGES } from '../js/store.js';
import { batDau, di, docTuyen } from './chung/dieu-huong.js';
import { dungThanhTab, veTenTab, themNhanh, botNhanh } from './chung/xep-khay.js';
import { capNhatNutMon } from './chung/phan-tu.js';
import { giamChuyenDong } from './chung/bay.js';
import { bao } from './chung/thong-bao.js';
import * as homNay from './man/hom-nay.js';
import * as thucDon from './man/thuc-don.js';
import * as mon from './man/mon.js';
import * as khay from './man/khay.js';
import * as dat from './man/dat.js';
import { danhSach, chiTiet } from './man/don.js';

// goc: màn gốc có thanh dưới. cha: màn gốc nằm bên dưới khi mở thẳng một màn đẩy.
const MAN = {
  'hom-nay': { lo: homNay, ten: 'Hôm nay', goc: true },
  'thuc-don': { lo: thucDon, ten: 'Thực đơn', goc: true },
  khay: { lo: khay, ten: 'Khay của bạn', goc: true },
  don: { lo: danhSach, ten: 'Đơn của tôi', goc: true },
  mon: { lo: mon, ten: 'Chi tiết món', cha: 'thuc-don' },
  dat: { lo: dat, ten: 'Đặt món', cha: 'khay' },
  'chi-tiet-don': { lo: chiTiet, ten: 'Theo dõi đơn', cha: 'don' },
};
for (const [ten, m] of Object.entries(MAN)) m.el = document.getElementById(`man-${ten}`);

const may = document.getElementById('may');
let dangXem = null; // tên màn trên cùng
let tabDangXem = null; // màn gốc đang mở hoặc đang nằm dưới
let ketChuyen = null; // dọn hoạt cảnh chuyển màn đang dở

dungThanhTab();
for (const m of Object.values(MAN)) m.lo.dung(m.el);

// ---------- Chuyển màn ----------
function chuyenMan(tuyen, kieu) {
  ketChuyen?.();
  const cu = dangXem && MAN[dangXem];
  const moi = MAN[tuyen.man];
  const cungMan = cu === moi;
  if (cu && !cungMan) cu.tieuDiem = document.activeElement;

  // Màn đẩy luôn có một màn gốc nằm dưới
  const tabMoi = moi.goc ? tuyen.man : (kieu === 'dau' || !tabDangXem ? moi.cha : tabDangXem);
  if (tabMoi !== tabDangXem && !moi.goc) MAN[tabMoi].lo.hien({ man: tabMoi }, 'dau');
  // Đặt xong đơn: bên dưới phải là danh sách đơn, không còn là khay
  const tabThat = tuyen.man === 'chi-tiet-don' && dangXem === 'dat' ? 'don' : tabMoi;

  moi.lo.hien(tuyen, kieu);
  dangXem = tuyen.man;
  tabDangXem = tabThat;
  may.dataset.man = dangXem;
  veTenTab();
  document.title = dangXem === 'hom-nay' ? 'Khay Xanh' : `${tenMan(moi)} | Khay Xanh`;

  for (const [ten, m] of Object.entries(MAN)) {
    const thay = ten === dangXem || ten === tabThat;
    m.el.classList.toggle('hien', thay || m === cu);
    m.el.inert = ten !== dangXem;
  }
  const thanh = document.getElementById('thanh-tab');
  thanh.inert = !moi.goc;
  for (const t of thanh.children) t.setAttribute('aria-current', t.dataset.tab === tabThat ? 'page' : 'false');

  const don = () => {
    ketChuyen = null;
    if (cu && !cungMan && cu !== MAN[tabThat]) cu.el.classList.remove('hien');
  };
  const vao = !moi.goc && !cungMan && kieu !== 'lui' && kieu !== 'dau';
  const ra = cu && !cu.goc && !cungMan && kieu === 'lui';
  if ((vao || ra) && !giamChuyenDong()) truot(vao ? moi : cu, moi.goc ? moi : (cu?.goc ? cu : null), vao, don);
  else don();

  if (kieu !== 'dau' && !cungMan) datTieuDiem(moi, kieu);
}

const tenMan = (m) => (m === MAN.mon ? m.el.querySelector('h1')?.textContent : null) ?? m.ten;

/** Màn trên trượt ngang, màn dưới dịch theo một chút. Chỉ dùng transform. */
function truot(tren, duoi, vao, xong) {
  const nhip = { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
  const ngoai = { transform: 'translateX(100%)' };
  const lech = { transform: 'translateX(-22%)' };
  const yen = { transform: 'none' };
  tren.el.classList.add('dang-truot');
  const hc = [tren.el.animate(vao ? [ngoai, yen] : [yen, ngoai], { ...nhip, fill: 'both' })];
  if (duoi) hc.push(duoi.el.animate(vao ? [yen, lech] : [lech, yen], nhip));
  let daXong = false;
  ketChuyen = () => {
    if (daXong) return;
    daXong = true;
    xong(); // ẩn màn cũ trước khi bỏ hoạt cảnh để không nháy
    tren.el.classList.remove('dang-truot');
    hc.forEach((a) => a.cancel());
  };
  const cuaToi = ketChuyen;
  hc[0].finished.then(cuaToi, () => {});
  setTimeout(cuaToi, 450);
}

/** Vào màn mới thì con trỏ ở tiêu đề; lùi lại thì về đúng chỗ đã bấm. */
function datTieuDiem(m, kieu) {
  const cu = kieu === 'lui' && m.tieuDiem?.isConnected && m.el.contains(m.tieuDiem) ? m.tieuDiem : null;
  (cu ?? m.el.querySelector('[data-tieu-de]'))?.focus({ preventScroll: true });
}

// ---------- Sự kiện chung ----------
document.addEventListener('click', (e) => {
  const them = e.target.closest('[data-them]');
  if (them) {
    themNhanh(them.dataset.them, them.closest('[data-the]')?.querySelector('img'));
    return;
  }
  const bot = e.target.closest('[data-bot]');
  if (bot) {
    botNhanh(bot.dataset.bot);
    return;
  }
  const lk = e.target.closest('a[href^="#"]');
  if (!lk) return;
  e.preventDefault();
  const dich = lk.getAttribute('href');
  const cungTab = lk.dataset.tab && lk.dataset.tab === dangXem;
  if (!cungTab) {
    di(dich);
    return;
  }
  // Chạm lại vào tab đang mở: cuộn về đầu
  if (MAN[dangXem].lo.veDau) MAN[dangXem].lo.veDau();
  else MAN[dangXem].el.querySelector('[data-cuon]').scrollTo({ top: 0, behavior: giamChuyenDong() ? 'auto' : 'smooth' });
});

subscribe((state, detail) => {
  capNhatNutMon();
  for (const m of Object.values(MAN)) m.lo.capNhat?.(state, detail);
});

// Mỗi giây: đếm ngược giờ giải lao và tiến độ đơn (bản demo tự chạy)
const buocTruoc = new Map(getState().orders.filter(isActive).map((o) => [o.id, orderStage(o)]));
function nhip() {
  MAN[dangXem]?.lo.nhip?.();
  for (const o of getState().orders.filter(isActive)) {
    const buoc = orderStage(o);
    const vuaToi = buocTruoc.has(o.id) && buocTruoc.get(o.id) < buoc && buoc === STAGES.length - 1;
    buocTruoc.set(o.id, buoc);
    const dangOMan = dangXem === 'chi-tiet-don' && docTuyen().id === o.id;
    if (vuaToi && !dangOMan) bao(`Món đã tới ${getPlace(o.placeId).name}, mã ${o.pin}`, { nut: 'Xem đơn', khiBam: () => di(`#/don/${o.id}`) });
  }
}
setInterval(nhip, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) nhip(); });

// ---------- Bàn phím ảo ----------
// Khi bàn phím mở, ứng dụng co lại đúng phần còn thấy và cất các thanh dưới để không che ô nhập.
const khungNhin = window.visualViewport;
if (khungNhin) {
  let caoNhat = khungNhin.height;
  let rongCu = khungNhin.width;
  const chinhCao = () => {
    if (khungNhin.scale > 1.01) return; // người dùng đang phóng to
    if (khungNhin.width !== rongCu) { rongCu = khungNhin.width; caoNhat = 0; }
    caoNhat = Math.max(caoNhat, khungNhin.height);
    const dangGo = document.activeElement?.matches('input:not([type=radio], [type=checkbox]), textarea');
    const moPhim = Boolean(dangGo) && caoNhat - khungNhin.height > 120;
    may.classList.toggle('mo-phim', moPhim);
    may.style.height = moPhim ? `${khungNhin.height}px` : '';
    if (moPhim) {
      scrollTo(0, 0);
      document.activeElement.scrollIntoView({ block: 'center' });
    }
  };
  khungNhin.addEventListener('resize', chinhCao);
}

batDau(chuyenMan);
