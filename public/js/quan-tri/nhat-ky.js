// Nhật ký, một phần của Cài đặt: ai đã làm gì, gom theo ngày, mới nhất ở trên. Một người làm liền một việc nhiều lần thì gộp thành một dòng, bấm mới mở ra.
import { $, $$, goi } from '../chung/noi-bo.js';
import { TEN_CA, congNgay, gio, hoaDau, maNgay, sach, soGon, thu, thuNgay, tien } from '../chung/chu.js';
import { cho } from './bang.js';
import { homNay } from './khoang-ngay.js';
import { lam, thuongDau } from './muc-chung.js';

/** Giá trị cài đặt máy chủ ghi dạng JSON: tiền ship, buổi nhận đơn, khung giờ, ngày nghỉ, món gọi thêm, khay gợi ý, tài khoản ngân hàng. */
const docGiaTri = (v) => {
  if (Array.isArray(v)) return v.map((x) => (Number.isInteger(x) ? thu(`2026-11-0${x + 1}`) : typeof x === 'string' ? TEN_CA[x] ?? x : x.ten ? `${x.ten} ${tien(x.gia)}` : `${x.tu} đến ${x.den}`)).join(', ') || 'trống';
  if ('sanh' in v) return `sảnh ${tien(v.sanh)}, tận phòng ${tien(v.phong)}`;
  return v.ten ?? ([v.ma, v.soTaiKhoan, v.chuTaiKhoan].filter(Boolean).join(' ') || 'trống');
};
/** Máy chủ ghi ngày dạng 2026-12-28, số tiền liền chữ số; đổi sang cách đọc thường ngày. Năm nay thì bỏ năm. */
const deDoc = (d, nam) => {
  const chu = d.viec === 'Sửa cài đặt' ? d.chiTiet.replace(/(?<=: |thành )[[{].*?[\]}](?= thành |; |$)/g, (j) => { try { return docGiaTri(JSON.parse(j)); } catch { return j; } }) : d.chiTiet;
  return chu.replace(/\b(\d{4})-(\d\d)-(\d\d)\b/g, (_, n, t, g) => `${Number(g)}/${Number(t)}/${n}`).replaceAll(`/${nam}`, '').replace(/phải nộp (\S+?), đã nộp \1(?!\S)/, 'nộp đủ $1').replace(/(?<![\d.])\d{4,}(?=đ)/g, (n) => soGon(Number(n)));
};
/** Tên tệp do máy đặt thì không ai đọc nên bỏ. Mở đầu bằng email hay tên đăng nhập thì không viết hoa. */
const chiTiet = (d, nam) => (/^(Sao lưu|Tải hình)/.test(d.viec) || !d.chiTiet ? [] : d.viec === 'Sửa cài đặt' ? deDoc(d, nam).split('; ') : [deDoc(d, nam)])
  .map((x) => `<p>${sach(/tài khoản|mật khẩu/.test(d.viec) ? x : hoaDau(x))}</p>`).join('');

const LIEN = 30 * 60000;
/** Gộp các dòng liền nhau trong một ngày của cùng một người, cùng một việc, cách nhau không quá nửa tiếng. */
const gop = (ds) => ds.reduce((ra, d) => {
  const cuoi = ra.at(-1);
  if (cuoi && cuoi[0].ten === d.ten && cuoi[0].viec === d.viec && cuoi.at(-1).luc - d.luc < LIEN && maNgay(cuoi[0].luc) === maNgay(d.luc)) cuoi.push(d);
  else ra.push([d]);
  return ra;
}, []);
function dong(cum, nam) {
  const [d] = cum;
  const chi = cum.map((x) => chiTiet(x, nam)).filter(Boolean);
  const cau = `<b>${sach(d.ten)}</b> ${sach(thuongDau(d.viec))}`;
  return `<li><time datetime="${new Date(d.luc).toISOString()}">${gio(d.luc)}</time>${chi.length > 1
    ? `<details data-ma="${d.id}"><summary><span>${cau}</span> <span class="nk-mo">Xem cả ${soGon(cum.length)} lần</span><span class="nk-gon">Thu gọn</span></summary><ul>${chi.map((x) => `<li>${x}</li>`).join('')}</ul></details>`
    : `<div><p>${cau}${cum.length > 1 ? ` ${soGon(cum.length)} lần` : ''}</p>${chi.length ? `<div class="nk-chi">${chi[0]}</div>` : ''}</div>`}</li>`;
}

/** Địa chỉ cũ #/nhat-ky có thể còn trong dấu trang, nên dẫn sang đúng phần trong Cài đặt. */
export const ve = () => location.replace('#/cai-dat?phan=nhat-ky');

const MOI_LAN = 20;
export function mo(o, c) {
  const ds = [];
  let trang = 0;
  let soTrang = 1;
  let hien = MOI_LAN;
  /** Máy chủ chia trang theo từng việc, mà cả một trang có khi gộp lại còn một dòng. Nên lấy tới khi đủ số dòng đã gộp, dư một dòng để biết dòng cuối đã trọn. */
  const lay = async () => {
    for (let i = 0; i < 10 && trang < soTrang && gop(ds).length <= hien; i++) {
      const kq = await goi('GET', `/api/qt/nhat-ky?trang=${trang + 1}`);
      trang += 1;
      soTrang = kq.soTrang;
      ds.push(...kq.nhatKy.filter((d) => !ds.some((x) => x.id === d.id))); // vừa có việc mới thì các trang bị đẩy xuống
    }
  };
  const veDs = (nay) => {
    const nam = nay.slice(0, 4);
    const goiNgay = (n) => (n === nay ? 'Hôm nay' : n === congNgay(nay, -1) ? 'Hôm qua' : `${thuNgay(n)}${n.startsWith(nam) ? '' : `/${n.slice(0, 4)}`}`);
    const cum = gop(ds);
    const ngay = Map.groupBy(cum.slice(0, hien), ([d]) => maNgay(d.luc));
    const dangMo = $$('details[open]', o).map((d) => d.dataset.ma);
    o.innerHTML = cum.length ? [...ngay].map(([n, x]) => `<section class="tam nk"><h2>${goiNgay(n)}</h2><ol>${x.map((y) => dong(y, nam)).join('')}</ol></section>`).join('') + (cum.length > hien || trang < soTrang ? '<button type="button" class="nut nut-vien nk-them">Xem thêm</button>' : '')
      : '<div class="tam rong"><p>Chưa có việc nào được ghi lại.</p></div>';
    for (const d of $$('details', o)) {
      d.open = dangMo.includes(d.dataset.ma);
      d.addEventListener('toggle', () => { if (!d.open) d.scrollIntoView({ block: 'nearest' }); }); // thu gọn từ giữa danh sách dài thì vẫn thấy dòng vừa thu
    }
    const nut = $('.nk-them', o);
    nut?.addEventListener('click', () => lam(nut, async () => {
      hien += MOI_LAN;
      try { await lay(); } catch (e) { hien -= MOI_LAN; throw e; }
      if (!nut.isConnected) return;
      veDs(nay);
      $('.nk-them', o)?.focus({ preventScroll: true });
    }));
  };
  return cho(o, c, async () => (await Promise.all([homNay(), lay()]))[0], veDs);
}
