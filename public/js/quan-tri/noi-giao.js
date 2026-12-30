// Nơi giao, một phần của Cài đặt: tự ra quầy lấy, cột sảnh và cột tận phòng. Tiền ship sửa ngay đầu cột, gạt công tắc để tạm nghỉ một nơi, bấm vào dòng để sửa.
import { $, bao, goi, khiGui, moHop, oNhap } from '../chung/noi-bo.js';
import { sach, soGon } from '../chung/chu.js';
import { cho } from './bang.js';
import { congTac, docSo, giuHop, goLai, hoiGia, hoiKy, lam, oHangChon, soChuaLuu, thieuKhong, veLai } from './muc-chung.js';

const KIEU = { quay: 'Tự ra quầy lấy', sanh: 'Nhận ở sảnh', phong: 'Giao tận phòng' };
const KIEU_NGAN = { quay: 'Ở quầy', sanh: 'Ở sảnh', phong: 'Tận phòng' };
const DANH_CHO = { tat_ca: 'Mọi người', sinh_vien: 'Sinh viên', giao_vien: 'Giáo viên' };

const dong = (d) => `<li data-id="${d.id}"${d.dangDung ? '' : ' class="nghi"'}>${congTac('dangDung', d.dangDung, `Đang giao tới ${d.ten}`, '')}<div><button type="button" data-sua="${d.id}">${sach(d.ten)}</button>${d.danhCho === 'tat_ca' ? '' : `<p class="m-phu">Chỉ ${DANH_CHO[d.danhCho].toLowerCase()}</p>`}</div><span class="m-phu ng-tat">Đang tắt</span></li>`;

/** Địa chỉ cũ #/noi-giao có thể còn trong dấu trang, nên dẫn sang đúng phần trong Cài đặt. */
export const ve = () => location.replace('#/cai-dat?phan=noi-giao');
export const roi = () => (soChuaLuu('.ng-phi').length ? 'Tiền ship vừa sửa chưa được lưu.' : '');

export const mo = (o, c) => cho(o, c, () => Promise.all([goi('GET', '/api/qt/diem'), goi('GET', '/api/qt/cai-dat')]), ([{ diem }, { caiDat: { phi } }]) => {
  const dau = c.dau('', '<button type="button" class="nut" data-them>Thêm nơi giao</button>');
  o.innerHTML = `<div class="cd-hai ng">${Object.entries(KIEU).map(([k, ten]) => {
    const ds = diem.filter((d) => d.kieu === k);
    return `<section class="tam${k === 'quay' ? ' ng-quay' : ''}"><h2>${ten}</h2>
      ${k === 'quay' ? '<p class="ng-phi">Nhận cơm và trả tiền tại quầy, không mất tiền ship.</p>' : `<form class="ng-phi" data-kieu="${k}"><label for="o-phi-${k}">Tiền ship một suất</label><span class="m-so"><input id="o-phi-${k}" name="phi-${k}" value="${soGon(phi[k])}" type="text" inputmode="numeric" autocomplete="off" data-so aria-describedby="loi-phi-${k}"><span>đ</span></span><button type="submit" class="nut" hidden>Lưu</button><p class="loi" id="loi-phi-${k}" hidden></p></form>`}
      ${ds.length ? `<ul class="ng-ds">${ds.map(dong).join('')}</ul>` : '<p class="nhac">Chưa có nơi nào, người đặt sẽ không thấy cách nhận này.</p>'}</section>`;
  }).join('')}</div>`;

  const lai = (chon) => veLai(mo, o, c, chon);
  const tim = (id) => diem.find((d) => d.id === id);
  $('[data-them]', dau).onclick = () => hopDiem({ kieu: 'sanh', danhCho: 'tat_ca' }, lai);
  const goc = $('.ng', o);
  goc.addEventListener('click', (e) => { const h = !e.target.closest('.m-gat') && e.target.closest('li[data-id]'); if (h) hopDiem(tim(h.dataset.id), lai); });
  goc.addEventListener('change', async (e) => {
    const i = e.target;
    if (i.name !== 'dangDung') return;
    const hang = i.closest('[data-id]');
    const d = tim(hang.dataset.id);
    const bat = i.checked;
    const duoc = await lam(i, async () => {
      await goi('PATCH', `/api/qt/diem/${d.id}`, { dangDung: bat });
      d.dangDung = bat;
      hang.classList.toggle('nghi', !bat);
      bao(bat ? `Đã giao lại tới ${d.ten}.` : `Đã tắt ${d.ten}. Đơn đã đặt tới đây vẫn giao bình thường.`);
    });
    if (!duoc) i.checked = d.dangDung;
    i.focus({ preventScroll: true });
  });
  for (const k of ['sanh', 'phong']) {
    const f = $(`.ng-phi[data-kieu=${k}]`, o);
    const i = $('input', f);
    const nut = $('.nut', f);
    f.addEventListener('input', () => { nut.hidden = docSo(i.value) === phi[k]; });
    khiGui(f, async () => {
      const moi = docSo(i.value);
      if (moi === phi[k] || thieuKhong(i, () => f.requestSubmit())) return;
      if (!await hoiGia(k === 'sanh' ? 'Tiền ship ở sảnh' : 'Tiền ship tận phòng', phi[k], moi)) { goLai(i); return; }
      try { ({ caiDat: { phi: { [k]: phi[k] } } } = await goi('PATCH', '/api/qt/cai-dat', { phi: { ...phi, [k]: moi } })); } catch (e) { if (e.cacLoi?.phi) e.cacLoi = { [`phi-${k}`]: e.cacLoi.phi }; throw e; }
      i.defaultValue = soGon(moi);
      nut.hidden = true;
      bao('Đã đổi tiền ship. Đơn đã đặt vẫn giữ giá cũ.');
    });
  }
});

/** Mỗi dòng một phòng, bỏ dòng trống và phòng ghi trùng. */
const cacPhong = (chu) => [...new Set(chu.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean))];
function hopDiem(d, lai) {
  const moi = !d.id;
  const h = moHop(moi ? 'Thêm nơi giao' : d.ten, `<form>${oHangChon('kieu', 'Khách nhận cơm ở đâu', d.kieu, KIEU_NGAN)}${oNhap('ten', 'Tên nơi giao', d.ten ?? '', 'type="text" maxlength="60" autocomplete="off"')}
    <div data-phong class="m-doi m-xep">${oNhap('hoi', 'Hỏi người đặt', d.hoi || 'Phòng số mấy?', 'type="text" maxlength="60" autocomplete="off"')}${oNhap('viDu', 'Ví dụ trả lời', d.viDu ?? '', 'type="text" maxlength="60" autocomplete="off" placeholder="304"')}
      <div class="o" data-o="phongSan"><label for="o-phongSan">Phòng gợi ý, mỗi dòng một phòng</label><textarea id="o-phongSan" name="phongSan" rows="4" placeholder="101&#10;102" aria-describedby="nhac-phongSan loi-phongSan">${sach((d.phongSan ?? []).join('\n'))}</textarea><p class="nhac" id="nhac-phongSan">Người đặt chạm vào tên phòng là điền luôn, khỏi gõ.</p><p class="loi" id="loi-phongSan" hidden></p></div></div>
    ${oHangChon('danhCho', 'Ai được chọn nơi này', d.danhCho, DANH_CHO)}
    <div class="hang-nut"><button type="submit" class="nut">${moi ? 'Thêm nơi giao' : 'Lưu'}</button><button type="button" class="nut nut-vien" data-dong>Thôi</button>${moi ? '' : '<button type="button" class="lk lk-do m-cuoi" data-xoa>Xoá nơi này</button>'}</div></form>`, 'ng-hop');
  const f = $('form', h);
  const an = () => { $('[data-phong]', f).hidden = f.elements.kieu.value !== 'phong'; };
  an();
  f.addEventListener('change', an);
  if (moi && matchMedia('(pointer: fine)').matches) f.elements.ten.focus();
  giuHop(h, 'Những gì vừa ghi về nơi này chưa được lưu.');
  khiGui(f, async (x) => {
    x.phongSan = cacPhong(x.phongSan);
    if (x.phongSan.length > 20) { const p = $('#loi-phongSan', f); p.textContent = `Ghi nhiều nhất 20 phòng, đang có ${x.phongSan.length}.`; p.hidden = false; f.elements.phongSan.focus(); return; }
    const { diem } = await goi(moi ? 'POST' : 'PATCH', moi ? '/api/qt/diem' : `/api/qt/diem/${d.id}`, x);
    h.close();
    await lai(`[data-sua="${moi ? diem.findLast((n) => n.ten === x.ten.trim())?.id : d.id}"]`);
    bao(moi ? `Đã thêm ${x.ten.trim()}.` : `Đã lưu ${x.ten.trim()}.`);
  });
  $('[data-xoa]', h)?.addEventListener('click', async (e) => {
    const nut = e.currentTarget;
    if (!await hoiKy(`Xoá ${d.ten}?`, 'Người đặt không chọn được nơi này nữa và không lấy lại được. Đơn đã đặt tới đây vẫn giao bình thường. Nếu chỉ nghỉ ít hôm thì gạt tắt công tắc là đủ.', 'Xoá nơi này')) return;
    if (await lam(nut, () => goi('DELETE', `/api/qt/diem/${d.id}`))) { h.close(); await lai(); bao(`Đã xoá ${d.ten}.`); }
  });
}
