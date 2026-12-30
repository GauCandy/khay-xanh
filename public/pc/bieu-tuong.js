// Bộ biểu tượng nét, cùng khung 24x24, nét 2px, đầu tròn. Màu lấy theo chữ xung quanh.
const NET = {
  cong: '<path d="M12 5v14M5 12h14"/>',
  tru: '<path d="M5 12h14"/>',
  dong: '<path d="m6.5 6.5 11 11m0-11-11 11"/>',
  dau: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  thung: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>',
  loi: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.3v.1"/>',
  cay: '<path d="M17 7.5c3.2 6.8-3.2 13.8-13.5 13 5-1.7 6.5-4.8 6.8-8.3.3-4 3.5-6.7 6.7-4.7Z"/><path d="M17 7.5c-.2-2.7 1.3-4.3 3.5-4.5"/>',
  la: '<path d="M5 19c0-8.5 5-13.5 14.5-14C20 14.5 14.5 19 8 19H5Z"/><path d="M5 19c2.5-4 5-6.5 9-9"/>',
  nhan: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17Z"/><path d="m9 10.5 2.2 2.2L15.2 8.5"/>',
  nau: '<path d="M4.5 11h15v4.5a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4V11ZM2.5 11h19M9 7.5c-1-1.3 1-2.2 0-4M14.5 7.5c-1-1.3 1-2.2 0-4"/>',
  giao: '<circle cx="6" cy="16.5" r="3"/><circle cx="18" cy="16.5" r="3"/><path d="M6 16.5 9 9h6.5l2.5 7.5M9 9H6.5M15.5 9 14.5 5.5H12M9.5 16.5h2.5L15.5 9"/>',
  toi: '<path d="M12 20.5c4.5-4.7 6.5-7.8 6.5-10.5a6.5 6.5 0 0 0-13 0c0 2.7 2 5.8 6.5 10.5Z"/><circle cx="12" cy="10" r="2.3"/>',
};

export const bt = (ten) => `<svg class="bt" viewBox="0 0 24 24" aria-hidden="true">${NET[ten]}</svg>`;
