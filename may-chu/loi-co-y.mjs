// Web này có một số lỗi CỐ Ý để đội tester tìm. Danh sách và đáp án nằm ở tai-lieu/dap-an-loi.md.
//   npm start         -> có lỗi cố ý, dùng khi kiểm thử
//   npm run ban-that  -> tắt hết, dùng khi bán cơm thật (LOI_CO_Y=tat)
// Không lỗi nào làm lộ thông tin, vượt quyền, mất dữ liệu hay tính sai số tiền khách phải trả.
/** Lỗi cố ý mang mã này có đang bật không. */
export const loi = (ma) => Boolean(ma) && process.env.LOI_CO_Y !== 'tat';
