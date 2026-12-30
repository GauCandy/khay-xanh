// Đơn của tôi: danh sách bên trái, chi tiết đơn đang chọn bên phải. Trạng thái tự chạy theo giờ đặt (demo).
import {
  STAGES, PAYMENTS, DISH_BY_ID, escapeHTML, getOrder, getPlace, getState, isActive, itemCount, lineOptions,
  linePrice, markReceived, money, orderStage, subscribe,
} from '../js/store.js';
import { bt } from './bieu-tuong.js';
import { noi, xepLai } from './viec-khay.js';

const trang = document.getElementById('v-don');
const than = document.getElementById('don-than');
let chon = null;   // id đơn đang xem
let nhip = null;   // đồng hồ cập nhật tiến độ
let bacCu = -1;

const gio = (ms) => new Date(ms).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const ngay = (ms) => {
  const d = new Date(ms);
  return d.toDateString() === new Date().toDateString() ? 'hôm nay' : d.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' });
};
const trangThai = (o) => (o.receivedAt ? 'Đã nhận món' : STAGES[orderStage(o)].name);

function veDanhSach() {
  return `<nav class="dh-ds" aria-label="Các đơn đã đặt"><ul>${getState().orders.map((o) => `
    <li><a href="#/don/${o.id}"${o.id === chon ? ' aria-current="true"' : ''} data-don="${o.id}">
      <span class="dh-tt${o.receivedAt ? '' : ' dang'}">${trangThai(o)}</span>
      <span class="dh-gia">${money(o.total)}</span>
      <span class="dh-khi">${gio(o.createdAt)} ${ngay(o.createdAt)}, ${itemCount(o.lines)} phần</span>
    </a></li>`).join('')}</ul></nav>`;
}

function veChiTiet(o) {
  const noiNhan = getPlace(o.placeId);
  const tra = PAYMENTS.find((p) => p.id === o.paymentId);
  const xong = !!o.receivedAt;
  return `<article class="dh-ct" aria-labelledby="dh-ma">
    <div class="ve${xong ? ' da-nhan' : ''}">
      <div class="ve-ma"><h2 id="dh-ma" tabindex="-1"><span>Mã nhận món</span> <b>${o.pin}</b></h2>
        <p>${xong ? `Bạn đã nhận món lúc ${gio(o.receivedAt)}. Ăn ngon nhé.` : 'Đọc mã này cho người giao để lấy món.'}</p></div>
      <dl class="ve-tin">
        <div><dt>Nhận ở</dt><dd>${noiNhan.name}<small>${noiNhan.hint}</small></dd></div>
        <div><dt>Giờ nhận</dt><dd>${o.slotText}</dd></div>
        <div><dt>Người nhận</dt><dd>${escapeHTML(o.contact.name)}<small>${escapeHTML(o.contact.phone)}</small></dd></div>
      </dl>
    </div>

    ${xong ? '' : `<div class="tien-do">
      <ol id="tien-do">${STAGES.map((s) => `<li><i>${bt(s.id)}</i><span>${s.name}</span></li>`).join('')}</ol>
      <p class="td-demo">Bản demo: trạng thái tự chuyển sau mỗi vài giây. Không có quầy nào nhận đơn này và bạn không bị trừ tiền.</p>
    </div>`}

    <div class="dh-viec">
      ${xong ? '' : '<button type="button" class="nut-chinh" data-viec="nhan">Mình đã nhận món</button>'}
      <button type="button" class="nut-phu" data-viec="lai">Đặt lại</button>
      ${xong ? '' : '<p id="dh-cho">Bấm được khi món tới điểm nhận.</p>'}
    </div>

    <h3>Trong đơn ${o.id}</h3>
    <ul class="dh-mon">${o.lines.map((l) => {
      const d = DISH_BY_ID.get(l.dishId);
      if (!d) return '';
      const chu = [lineOptions(l), l.note ? `“${escapeHTML(l.note)}”` : ''].filter(Boolean).join('. ');
      return `<li data-key="${escapeHTML(l.key)}"><img src="../${d.imageNho}" alt="" width="56" height="56">
        <span class="dh-sl">${l.qty}</span><span class="dh-ten">${d.name}<small>${chu}</small></span><span class="dh-gia">${money(linePrice(l))}</span></li>`;
    }).join('')}</ul>
    <dl class="tong">
      <div><dt>Tiền món</dt><dd>${money(o.subtotal)}</dd></div>
      <div><dt>Phí giao</dt><dd>${o.delivery ? money(o.delivery) : 'Miễn phí'}</dd></div>
      ${o.discount ? `<div><dt>Giảm giá</dt><dd>−${money(o.discount)}</dd></div>` : ''}
      <div class="tong-lon"><dt>Tổng cộng<small>${tra ? tra.name : ''}</small></dt><dd>${money(o.total)}</dd></div>
    </dl>
    ${o.note ? `<p class="dh-dan"><b>Dặn người giao:</b> ${escapeHTML(o.note)}</p>` : ''}
  </article>`;
}

function ve() {
  const { orders } = getState();
  if (!orders.length) {
    than.innerHTML = `<div class="khong-co"><h2>Bạn chưa đặt đơn nào</h2>
      <p>Chọn món vào khay rồi bấm Đặt món. Mã nhận món và tiến độ sẽ hiện ở đây.</p>
      <a class="nut-phu" href="#/">Xem thực đơn</a></div>`;
    return;
  }
  const don = getOrder(chon) ?? orders[0];
  chon = don.id;
  bacCu = -1;
  than.innerHTML = `<div class="dh">${veDanhSach()}${veChiTiet(don)}</div>`;
  chay();
}

// Mỗi giây chỉ sửa thanh tiến độ và chữ trạng thái, không dựng lại trang.
function chay() {
  if (trang.hidden) return;
  for (const a of than.querySelectorAll('[data-don]')) {
    const o = getOrder(a.dataset.don);
    if (o) a.querySelector('.dh-tt').textContent = trangThai(o);
  }
  const don = getOrder(chon);
  const ol = than.querySelector('#tien-do');
  if (!don || !ol) return;
  const bac = orderStage(don);
  const giay = (Date.now() - don.createdAt) / 1000;
  const toi = STAGES[bac + 1];
  const le = toi ? Math.min(1, (giay - STAGES[bac].at) / (toi.at - STAGES[bac].at)) : 0;
  ol.style.setProperty('--di', (bac + le) / (STAGES.length - 1));
  if (bac === bacCu) return;
  [...ol.children].forEach((li, i) => {
    li.classList.toggle('qua', i < bac);
    if (i === bac) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  const nut = than.querySelector('[data-viec="nhan"]');
  nut.disabled = bac < STAGES.length - 1;
  than.querySelector('#dh-cho').hidden = !nut.disabled;
  if (bacCu >= 0) noi(`Đơn ${don.id}: ${STAGES[bac].name}.`);
  bacCu = bac;
}

export function vaoTrangDon(id) {
  chon = id || null;
  ve();
  clearInterval(nhip);
  nhip = setInterval(chay, 1000);
}
export const roiTrangDon = () => clearInterval(nhip);

function veSo() {
  const so = getState().orders.filter(isActive).length;
  const o = document.getElementById('don-so');
  o.hidden = so === 0;
  o.innerHTML = so ? `${so}<span class="an-chu"> đơn đang giao</span>` : '';
}

export function khoiDongDon() {
  veSo();
  subscribe((_, { type }) => {
    veSo();
    if (!trang.hidden && (type === 'received' || type === 'sync')) ve();
  });
  than.addEventListener('click', (e) => {
    const nut = e.target.closest('[data-viec]');
    if (!nut) return;
    if (nut.dataset.viec === 'nhan') {
      markReceived(chon);
      noi('Đã ghi nhận bạn nhận món.');
      than.querySelector('h2')?.focus({ preventScroll: true });
    } else {
      xepLai(chon, (l) => than.querySelector(`.dh-mon [data-key="${CSS.escape(l.key)}"] img`));
    }
  });
}
