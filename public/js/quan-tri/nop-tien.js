// Tình hình nộp tiền mặt của từng buổi, dùng cho mục Hôm nay và Tiền nộp.
import { goi } from '../chung/noi-bo.js';
import { tien } from '../chung/chu.js';
import { homNay } from './khoang-ngay.js';

/** Một người trong một buổi: 'dang' còn đơn đang giao nên chưa tới lúc nộp, 'chua' chưa nộp, 'lech' nộp thiếu hoặc thừa, 'du' xong, 'khong' không cầm đồng tiền mặt nào. */
export const tinhNop = (x) => (x.daNop === null ? (x.dangGiao ? 'dang' : x.tienMat ? 'chua' : 'khong') : x.lech ? 'lech' : 'du');
export const chuLech = (n) => (n < 0 ? `Thiếu ${tien(-n)}` : n > 0 ? `Thừa ${tien(n)}` : 'Đủ');

/** Số tiền mặt người đó còn cầm của một buổi. Chưa nộp đồng nào, nộp thiếu, hay đơn đổi sau lúc nộp làm số phải nộp tăng lên thì đều tính ở đây. */
export const conNop = (x) => Math.max(0, x.tienMat - (x.daNop ?? 0));

/** Chia người giao của một buổi theo tình hình nộp. chua: còn phải nộp tiền. thua: nộp thừa. quen: buổi đã qua mà vẫn còn đơn đang giao, tức là quên chốt. doi: nộp xong rồi đơn mới đổi nên thành ra thừa. */
function xetCa({ ma, ngay, ca, nguoi }, nay) {
  const dang = nguoi.filter((x) => x.dangGiao);
  const xong = nguoi.filter((x) => !x.dangGiao);
  return { ma, ngay, ca, dang, chua: xong.filter(conNop), thua: xong.filter((x) => x.lech > 0), doi: nguoi.filter((x) => x.lech > 0 && x.phaiNopLucDo !== x.tienMat), quen: dang.length > 0 && ngay < nay };
}
/** Các buổi đã có người đi giao (30 ngày bán gần nhất), mới nhất ở đầu. */
export async function cacCa() {
  const [nay, { buoi }] = await Promise.all([homNay(), goi('GET', '/api/qt/doi-soat/cac-buoi')]);
  return buoi.map((x) => xetCa(x, nay));
}
