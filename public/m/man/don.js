// Đơn của tôi: danh sách đơn (màn gốc) và chi tiết một đơn (màn đẩy).
import {
  getState, getOrder, getPlace, isActive, orderStage, STAGES, STALLS, PAYMENTS, DISH_BY_ID,
  markReceived, itemCount, linePrice, lineOptions, money, escapeHTML,
} from '../../js/store.js';
import { hinh } from '../chung/bieu-tuong.js';
import { anhMon, chongAnh, tenCacMon, gioPhut, ngayGio } from '../chung/phan-tu.js';
import { quayLai } from '../chung/dieu-huong.js';
import { doc } from '../chung/thong-bao.js';
import { datLai } from './hom-nay.js';

const $ = (id) => document.getElementById(id);

// ==================== Danh sách ====================
export const danhSach = {
  dung(el) {
    el.innerHTML = `<div class="cuon" data-cuon>
      <header class="dau-lon"><h1 tabindex="-1" data-tieu-de>Đơn của tôi</h1></header>
      <div id="ds-don"></div>
      <footer class="ds-cuoi">
        <p>Thực đơn, giá và quầy là dữ liệu mẫu của bản demo. Đơn chỉ lưu trên máy này.</p>
        <a href="../pc/?ban=pc">${hinh('may-tinh', 22)}Mở bản máy tính</a><br>
        <a href="../nguon-anh.html">Nguồn ảnh món ăn</a>
      </footer>
    </div>`;
    el.addEventListener('click', (e) => {
      const nut = e.target.closest('[data-lai]');
      if (nut) datLai(nut.dataset.lai);
    });
    this.ve();
  },
  hien() { this.ve(); },
  capNhat(_, { type }) { if (['order', 'received', 'sync'].includes(type)) this.ve(); },
  nhip() {
    for (const el of document.querySelectorAll('#ds-don [data-buoc-don]')) {
      const o = getOrder(el.dataset.buocDon);
      if (o && el.textContent !== STAGES[orderStage(o)].name) el.textContent = STAGES[orderStage(o)].name;
    }
  },
  ve() {
    const { orders } = getState();
    const dang = orders.filter(isActive);
    const cu = orders.filter((o) => !isActive(o));
    $('ds-don').innerHTML = !orders.length
      ? `<div class="ds-trong"><p>Chưa có đơn nào. Đặt xong, đơn và mã nhận món sẽ nằm ở đây.</p><a class="nut-chinh" href="#/thuc-don">Xem thực đơn</a></div>`
      : `${dang.length ? `<ul class="ds-dang">${dang.map((o) => `<li><a href="#/don/${o.id}">
          <span class="don-pin"><span>Mã nhận</span><b>${o.pin}</b></span>
          <span class="don-chu"><b data-buoc-don="${o.id}">${STAGES[orderStage(o)].name}</b><span>${getPlace(o.placeId).name}</span><span>${itemCount(o.lines)} món, ${money(o.total)}</span></span>
          ${hinh('toi', 20)}</a></li>`).join('')}</ul>` : ''}
        ${cu.length ? `<h2 class="khoi-ten">Đã nhận</h2><ul class="ds-cu">${cu.map((o) => `<li>
          <a href="#/don/${o.id}">${chongAnh(o.lines)}<span class="don-chu"><b>${tenCacMon(o.lines)}</b><span>${ngayGio(o.createdAt)}</span></span></a>
          <p class="gia">${money(o.total)}</p><button type="button" class="nut-phu" data-lai="${o.id}" aria-label="Đặt lại đơn ${ngayGio(o.createdAt).toLowerCase()}">Đặt lại</button></li>`).join('')}</ul>` : ''}`;
  },
};

// ==================== Chi tiết ====================
let goc;
let idDon = null;
let buocDangVe = -1;

export const chiTiet = {
  dung(el) {
    goc = el;
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-lui]')) quayLai('#/don');
      if (e.target.closest('[data-nhan]')) {
        markReceived(idDon);
        doc('Đã xác nhận bạn nhận món. Chúc ngon miệng.');
        goc.querySelector('[data-tieu-de]').focus({ preventScroll: true });
        goc.querySelector('.cuon').scrollTo({ top: 0 });
      }
      const nut = e.target.closest('[data-lai]');
      if (nut) datLai(nut.dataset.lai);
    });
  },
  hien({ id }) {
    idDon = id;
    this.ve();
    goc.querySelector('.cuon').scrollTop = 0;
  },
  capNhat(_, { type }) { if (idDon && ['received', 'sync'].includes(type)) this.ve(); },
  nhip() {
    const o = getOrder(idDon);
    if (!o || o.receivedAt || orderStage(o) === buocDangVe) return;
    veBuoc(o);
    doc(`${STAGES[buocDangVe].name}. ${loiBuoc(o, buocDangVe)}`);
  },
  ve() {
    const o = getOrder(idDon);
    if (!o) return;
    const xong = !isActive(o);
    const noi = getPlace(o.placeId);
    goc.innerHTML = `
      <div class="cuon" data-cuon>
        <div class="ct-ma${xong ? ' ct-xong' : ''}">
          <div class="ct-thanh"><button type="button" class="nut-tron" data-lui aria-label="Quay lại">${hinh('lui')}</button><p>Đơn ${o.id}</p></div>
          ${xong
    ? `<h1 tabindex="-1" data-tieu-de>Bạn đã nhận món lúc ${gioPhut(o.receivedAt)}</h1><p class="ct-loi">Mã ${o.pin} hết hiệu lực. Chúc bạn ngon miệng.</p>`
    : `<h1 tabindex="-1" data-tieu-de>Đọc mã này cho người giao</h1><p class="ct-pin" aria-label="Mã nhận món ${[...o.pin].join(' ')}">${o.pin}</p>`}
        </div>
        ${xong ? '' : `<section class="khoi" aria-label="Tiến độ đơn"><ol class="ct-buoc" id="ct-buoc"></ol>
          <p class="luu-y">Bản demo: trạng thái tự chạy trong khoảng một phút, không có đơn nào được gửi đi và không ai thu tiền.</p></section>`}
        <dl class="ct-noi">
          <div>${hinh('noi')}<dt>${noi.name}</dt><dd>${noi.hint}</dd></div>
          <div>${hinh('gio')}<dt>${escapeHTML(o.slotText)}</dt><dd>Đặt ${ngayGio(o.createdAt).toLowerCase()}</dd></div>
          <div>${hinh('nguoi')}<dt>${escapeHTML(o.contact.name)}</dt><dd>${escapeHTML(o.contact.phone)}</dd></div>
        </dl>
        <section class="khoi" aria-labelledby="ct-mon"><h2 class="khoi-ten" id="ct-mon">${itemCount(o.lines)} món</h2>
          <ul class="ct-ds">${o.lines.map((l) => {
    const d = DISH_BY_ID.get(l.dishId);
    if (!d) return '';
    const phu = [lineOptions(l), l.note].filter(Boolean).join('. ');
    return `<li><span class="ct-anh">${anhMon(d, 56)}</span><span class="ct-ten"><b>${l.qty > 1 ? `${l.qty} ` : ''}${d.name}</b>${phu ? `<small>${escapeHTML(phu)}</small>` : ''}</span><span class="ct-gia">${money(linePrice(l))}</span></li>`;
  }).join('')}</ul>
          <dl class="bang-gia">
            <div><dt>Tiền món</dt><dd>${money(o.subtotal)}</dd></div>
            <div><dt>Phí giao</dt><dd>${o.delivery ? money(o.delivery) : 'Miễn phí'}</dd></div>
            ${o.discount ? `<div class="giam"><dt>Giảm giá</dt><dd>-${money(o.discount)}</dd></div>` : ''}
            <div class="tong"><dt>Tổng, ${PAYMENTS.find((p) => p.id === o.paymentId)?.name.toLowerCase() ?? ''}</dt><dd>${money(o.total)}</dd></div>
          </dl>
          ${xong ? '' : `<button type="button" class="nut-chu" data-lai="${o.id}">${hinh('lai', 22)}Đặt lại các món này</button>`}
        </section>
      </div>
      <div class="thanh-mua">${xong
    ? `<button type="button" class="nut-chinh" data-lai="${o.id}">Đặt lại</button>`
    : '<button type="button" class="nut-chinh" id="ct-nhan" data-nhan>Mình đã nhận món</button>'}</div>`;
    buocDangVe = -1;
    if (!xong) veBuoc(o);
  },
};

function loiBuoc(o, i) {
  const quay = [...new Set(o.lines.map((l) => STALLS[DISH_BY_ID.get(l.dishId)?.stall]?.name).filter(Boolean))];
  const ten = quay.length > 2 ? `${quay.length} quầy` : quay.join(' và ');
  return [
    `${ten} đã thấy đơn của bạn.`,
    `${ten} đang làm món.`,
    `Người giao đang tới ${getPlace(o.placeId).name}.`,
    `Ra ${getPlace(o.placeId).name} và đọc mã ${o.pin} nhé.`,
  ][i];
}

const HINH_BUOC = ['don', 'hom-nay', 'mang', 'noi'];
function veBuoc(o) {
  buocDangVe = orderStage(o);
  $('ct-buoc').innerHTML = STAGES.map((s, i) => {
    const kieu = i < buocDangVe ? 'qua' : i === buocDangVe ? 'nay' : 'sau';
    return `<li class="${kieu}"${kieu === 'nay' ? ' aria-current="step"' : ''}><span class="ct-cham">${i <= buocDangVe ? hinh(kieu === 'nay' ? HINH_BUOC[i] : 'dau', 20) : ''}</span>
      <span class="ct-buoc-chu"><b>${s.name}</b>${kieu === 'nay' ? `<span>${loiBuoc(o, i)}</span>` : ''}</span>
      ${i <= buocDangVe ? `<time>${gioPhut(o.createdAt + s.at * 1000)}</time>` : ''}</li>`;
  }).join('');
  // Món chưa tới vẫn bấm được (nhận sớm), nhưng nút chỉ thành nút chính khi món đã tới
  $('ct-nhan')?.classList.toggle('nut-cho', buocDangVe < STAGES.length - 1);
}
