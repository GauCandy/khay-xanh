import { chay } from './csdl.mjs';
import { bayGio } from './gio.mjs';

export const ghiNhatKy = (toi, viec, chiTiet = '') => chay('INSERT INTO nhat_ky (luc, nguoi_id, ten, viec, chi_tiet) VALUES (?, ?, ?, ?, ?)', bayGio(), toi.id, toi.ten, viec, chiTiet);
