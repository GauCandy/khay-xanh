// Gọi máy chủ. Được thì trả về dữ liệu, không được thì ném LoiGoi với câu báo tiếng Việt sẵn để hiện.
export class LoiGoi extends Error {
  constructor(trangThai, than) {
    super(than.loi);
    this.trangThai = trangThai; // 0 là mất mạng
    this.ma = than.ma ?? '';
    this.cacLoi = than.cacLoi ?? {}; // lỗi từng ô: { ten: 'Nhập tên.' }
    this.than = than;
  }
}

/** than là đối tượng gửi dạng JSON, hoặc một File/Blob (hình món). */
export async function goi(cach, duong, than) {
  const tho = than instanceof Blob;
  let tl;
  try {
    tl = await fetch(duong, {
      method: cach, credentials: 'same-origin', cache: 'no-store',
      ...(than !== undefined && { headers: { 'Content-Type': tho ? than.type || 'application/octet-stream' : 'application/json' }, body: tho ? than : JSON.stringify(than) }),
    });
  } catch {
    throw new LoiGoi(0, { loi: 'Mất kết nối tới máy chủ. Kiểm tra mạng rồi thử lại.' });
  }
  const kq = await tl.json().catch(() => ({ loi: 'Máy chủ gặp trục trặc. Thử lại sau ít phút.' }));
  if (!tl.ok) throw new LoiGoi(tl.status, kq);
  return kq;
}
