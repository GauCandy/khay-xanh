// Dữ liệu mẫu cho bản demo. Giá tính bằng đồng (VND).
// Muốn dùng ảnh chụp thật: thêm `image: 'img/anh-that/ten-anh.jpg'` vào món tương ứng.

export const STALLS = {
  'co-hanh': { name: 'Cơm cô Hạnh', place: 'Căn tin A, quầy 1', open: '10:00', close: '19:30' },
  'chu-tu': { name: 'Bếp nước chú Tư', place: 'Căn tin A, quầy 4', open: '6:30', close: '20:00' },
  'cong-sau': { name: 'Bánh mì Cổng Sau', place: 'Cổng sau, cạnh nhà xe', open: '6:00', close: '18:00' },
  'an-lanh': { name: 'Góc chay An Lành', place: 'Căn tin B, quầy 2', open: '7:00', close: '19:00' },
  'san-bong': { name: 'Ăn vặt Sân Bóng', place: 'Cạnh sân bóng', open: '9:00', close: '21:30' },
  'giua-gio': { name: 'Quầy nước Giữa Giờ', place: 'Sảnh thư viện', open: '7:00', close: '21:30' },
};

export const CATEGORIES = [
  { id: 'com', name: 'Cơm', note: 'Kèm canh và dưa góp, thêm cơm không tính tiền.' },
  { id: 'soi', name: 'Bún, phở, mì', note: 'Nước dùng đựng riêng để sợi không bị nở.' },
  { id: 'banh-mi', name: 'Bánh mì, xôi', note: 'Gói gọn, cầm vào lớp được.' },
  { id: 'chay', name: 'Món chay', note: 'Nấu bếp riêng, không dùng nước mắm.' },
  { id: 'an-vat', name: 'Ăn vặt', note: 'Phần vừa cho hai người ăn chung.' },
  { id: 'trang-mieng', name: 'Tráng miệng', note: 'Giữ lạnh tới lúc giao.' },
  { id: 'uong', name: 'Đồ uống', note: 'Chỉnh đường, đá theo ý bạn.' },
];

const EXTRA_RICE = [
  { id: 'trung', name: 'Trứng ốp la', price: 6000 },
  { id: 'cha', name: 'Chả trứng', price: 7000 },
  { id: 'canh', name: 'Canh rong biển', price: 5000 },
];
const EXTRA_NOODLE = [
  { id: 'quay', name: 'Quẩy giòn', price: 5000 },
  { id: 'trung', name: 'Trứng trần', price: 6000 },
  { id: 'them-soi', name: 'Thêm bún, phở', price: 5000 },
];
const EXTRA_BREAD = [
  { id: 'trung', name: 'Trứng ốp la', price: 6000 },
  { id: 'pate', name: 'Thêm pa tê', price: 4000 },
  { id: 'cha', name: 'Thêm chả lụa', price: 5000 },
];
const EXTRA_DRINK = [
  { id: 'tran-chau', name: 'Trân châu đen', price: 5000 },
  { id: 'thach', name: 'Thạch dừa', price: 4000 },
  { id: 'kem', name: 'Kem mặn', price: 7000 },
];
const SIZE_MEAL = [
  { id: 'vua', name: 'Phần vừa', add: 0 },
  { id: 'lon', name: 'Phần lớn', add: 8000 },
];
const SIZE_CUP = [
  { id: 'm', name: 'Ly vừa', add: 0 },
  { id: 'l', name: 'Ly lớn', add: 5000 },
];

// tags: 'ban-chay' | 'moi' | 'cay' | 'chay'
const RAW = [
  // ---------- Cơm ----------
  { id: 'com-tam-suon', cat: 'com', stall: 'co-hanh', name: 'Cơm tấm sườn bì chả', price: 35000, minutes: 12, rating: 4.8, sold: 412, tags: ['ban-chay'], desc: 'Sườn cốt lết nướng than, bì trộn thính, chả trứng hấp, mỡ hành và nước mắm chua ngọt.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-ga-xoi-mo', cat: 'com', stall: 'co-hanh', name: 'Cơm gà xối mỡ', price: 35000, minutes: 14, rating: 4.7, sold: 356, tags: ['ban-chay'], desc: 'Đùi gà góc tư xối mỡ da giòn, cơm chiên nghệ vàng, dưa leo và nước tương tỏi ớt.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-thit-kho-trung', cat: 'com', stall: 'co-hanh', name: 'Cơm thịt kho trứng', price: 28000, minutes: 8, rating: 4.6, sold: 298, tags: [], desc: 'Ba rọi kho nước dừa mềm rục, trứng vịt thấm màu, dưa giá ăn kèm.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-chien-duong-chau', cat: 'com', stall: 'co-hanh', name: 'Cơm chiên Dương Châu', price: 30000, minutes: 10, rating: 4.5, sold: 187, tags: [], desc: 'Cơm rang tơi với lạp xưởng, tôm, trứng, cà rốt và đậu Hà Lan.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-bo-luc-lac', cat: 'com', stall: 'co-hanh', name: 'Cơm bò lúc lắc', price: 42000, minutes: 14, rating: 4.7, sold: 143, tags: [], desc: 'Bò cắt vuông xào lửa lớn với ớt chuông, hành tây, chấm muối tiêu chanh.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-ca-kho', cat: 'com', stall: 'co-hanh', name: 'Cơm cá kho tộ', price: 30000, minutes: 9, rating: 4.6, sold: 121, tags: ['cay'], desc: 'Cá lóc kho tộ keo mặn ngọt, tiêu xanh, ớt hiểm, kèm rau luộc.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-trung-xuc-xich', cat: 'com', stall: 'co-hanh', name: 'Cơm trứng ốp la xúc xích', price: 22000, minutes: 7, rating: 4.4, sold: 334, tags: [], desc: 'Hai trứng lòng đào, xúc xích áp chảo, dưa leo, cà chua và nước tương.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-dau-hu-nhoi-thit', cat: 'com', stall: 'co-hanh', name: 'Cơm đậu hũ nhồi thịt', price: 25000, minutes: 8, rating: 4.5, sold: 165, tags: [], desc: 'Đậu hũ chiên nhồi thịt băm nấm mèo, sốt cà chua, hành lá.', sizes: SIZE_MEAL, extras: EXTRA_RICE },
  { id: 'com-tom-rim', cat: 'com', stall: 'co-hanh', name: 'Cơm tôm rim thịt', price: 32000, minutes: 9, rating: 4.5, sold: 98, tags: ['moi'], desc: 'Tôm đất rim ba rọi xém cạnh, vị mặn ngọt, kèm rau muống xào tỏi.', sizes: SIZE_MEAL, extras: EXTRA_RICE },

  // ---------- Bún, phở, mì ----------
  { id: 'pho-bo-tai', cat: 'soi', stall: 'chu-tu', name: 'Phở bò tái', price: 35000, minutes: 8, rating: 4.8, sold: 389, tags: ['ban-chay'], desc: 'Nước xương hầm 10 tiếng, bò tái mềm, hành lá, chanh ớt để riêng.', sizes: SIZE_MEAL, extras: EXTRA_NOODLE },
  { id: 'bun-bo-hue', cat: 'soi', stall: 'chu-tu', name: 'Bún bò Huế', price: 35000, minutes: 9, rating: 4.7, sold: 276, tags: ['cay'], desc: 'Bắp bò, chả cua, giò heo, nước dùng sả và sa tế đỏ, rau chuối bào.', sizes: SIZE_MEAL, extras: EXTRA_NOODLE },
  { id: 'bun-cha-ha-noi', cat: 'soi', stall: 'chu-tu', name: 'Bún chả Hà Nội', price: 35000, minutes: 12, rating: 4.7, sold: 251, tags: [], desc: 'Chả viên và ba chỉ nướng than, nước chấm đu đủ, bún rối, rau sống.', sizes: SIZE_MEAL, extras: [{ id: 'nem', name: 'Nem cua bể', price: 10000 }, { id: 'them-bun', name: 'Thêm bún', price: 5000 }] },
  { id: 'bun-thit-nuong', cat: 'soi', stall: 'chu-tu', name: 'Bún thịt nướng chả giò', price: 32000, minutes: 10, rating: 4.6, sold: 233, tags: [], desc: 'Thịt nướng sả, chả giò giòn, đồ chua, đậu phộng rang, nước mắm pha.', sizes: SIZE_MEAL, extras: [{ id: 'cha-gio', name: 'Thêm chả giò', price: 8000 }, { id: 'them-bun', name: 'Thêm bún', price: 5000 }] },
  { id: 'mi-quang-ga', cat: 'soi', stall: 'chu-tu', name: 'Mì Quảng gà', price: 32000, minutes: 9, rating: 4.6, sold: 152, tags: [], desc: 'Sợi mì vàng nghệ, gà om, trứng cút, đậu phộng và bánh tráng nướng.', sizes: SIZE_MEAL, extras: EXTRA_NOODLE },
  { id: 'hu-tieu-nam-vang', cat: 'soi', stall: 'chu-tu', name: 'Hủ tiếu Nam Vang', price: 35000, minutes: 9, rating: 4.5, sold: 138, tags: [], desc: 'Tôm, thịt băm, gan, trứng cút, hẹ và giá, nước trong ngọt xương.', sizes: SIZE_MEAL, extras: EXTRA_NOODLE },
  { id: 'bun-rieu', cat: 'soi', stall: 'chu-tu', name: 'Bún riêu cua', price: 30000, minutes: 9, rating: 4.6, sold: 176, tags: [], desc: 'Riêu cua đồng, đậu hũ chiên, cà chua, chả lụa, rau sống và mắm tôm để riêng.', sizes: SIZE_MEAL, extras: EXTRA_NOODLE },
  { id: 'mi-xao-bo', cat: 'soi', stall: 'chu-tu', name: 'Mì xào bò rau cải', price: 33000, minutes: 11, rating: 4.4, sold: 129, tags: [], desc: 'Mì trứng xào giòn cạnh, bò mềm, cải ngọt, cà rốt, dầu hào.', sizes: SIZE_MEAL, extras: EXTRA_NOODLE },
  { id: 'mi-tom-trung', cat: 'soi', stall: 'chu-tu', name: 'Mì tôm trứng', price: 18000, minutes: 6, rating: 4.5, sold: 508, tags: ['ban-chay'], desc: 'Mì gói nấu tới, trứng chần, hành lá, nước cay nhẹ. Món cứu đói mùa thi.', extras: EXTRA_NOODLE },
  { id: 'mi-cay-kim-chi', cat: 'soi', stall: 'chu-tu', name: 'Mì cay kim chi hải sản', price: 39000, minutes: 12, rating: 4.6, sold: 204, tags: ['cay', 'moi'], desc: 'Kim chi, tôm, mực, nấm kim châm, chọn độ cay khi đặt.', sizes: [{ id: 'cap-1', name: 'Cay cấp 1', add: 0 }, { id: 'cap-3', name: 'Cay cấp 3', add: 0 }, { id: 'cap-5', name: 'Cay cấp 5', add: 0 }], extras: [{ id: 'pho-mai', name: 'Phô mai lát', price: 7000 }, { id: 'trung', name: 'Trứng lòng đào', price: 6000 }] },

  // ---------- Bánh mì, xôi ----------
  { id: 'banh-mi-thit', cat: 'banh-mi', stall: 'cong-sau', name: 'Bánh mì thịt nguội', price: 18000, minutes: 4, rating: 4.8, sold: 621, tags: ['ban-chay'], desc: 'Vỏ giòn, pa tê gan, chả lụa, thịt nguội, đồ chua, ngò và ớt.', extras: EXTRA_BREAD },
  { id: 'banh-mi-op-la', cat: 'banh-mi', stall: 'cong-sau', name: 'Bánh mì chảo ốp la', price: 20000, minutes: 6, rating: 4.6, sold: 244, tags: [], desc: 'Hai trứng ốp la, pa tê, xúc xích trong chảo gang, bánh mì chấm.', extras: EXTRA_BREAD },
  { id: 'banh-mi-xiu-mai', cat: 'banh-mi', stall: 'cong-sau', name: 'Bánh mì xíu mại', price: 20000, minutes: 5, rating: 4.6, sold: 198, tags: [], desc: 'Xíu mại mềm trong sốt cà, hành lá, bánh mì nóng giòn để riêng.', extras: EXTRA_BREAD },
  { id: 'xoi-man', cat: 'banh-mi', stall: 'cong-sau', name: 'Xôi mặn thập cẩm', price: 18000, minutes: 4, rating: 4.7, sold: 367, tags: [], desc: 'Nếp dẻo, lạp xưởng, chà bông, trứng cút, mỡ hành và hành phi.', extras: EXTRA_BREAD },
  { id: 'xoi-dau-xanh', cat: 'banh-mi', stall: 'cong-sau', name: 'Xôi đậu xanh muối mè', price: 12000, minutes: 5, rating: 4.6, sold: 211, tags: [], desc: 'Nếp dẻo trộn đậu xanh bùi, rắc muối mè rang, gói lá chuối.' },
  { id: 'banh-bao', cat: 'banh-mi', stall: 'cong-sau', name: 'Bánh bao trứng muối', price: 15000, minutes: 3, rating: 4.4, sold: 185, tags: [], desc: 'Nhân thịt nấm mèo, trứng cút và nửa lòng đỏ trứng muối.' },
  { id: 'banh-cuon', cat: 'banh-mi', stall: 'cong-sau', name: 'Bánh cuốn chả lụa', price: 25000, minutes: 7, rating: 4.5, sold: 132, tags: [], desc: 'Bánh tráng mỏng cuốn thịt nấm, chả lụa, giá trụng, hành phi.' },

  // ---------- Món chay ----------
  { id: 'com-chay-sa-ot', cat: 'chay', stall: 'an-lanh', name: 'Cơm đậu hũ sả ớt', price: 22000, minutes: 8, rating: 4.6, sold: 174, tags: ['chay', 'cay'], desc: 'Đậu hũ chiên áo sả ớt, rau củ luộc, chén canh rong biển.', sizes: SIZE_MEAL, extras: [{ id: 'cha-chay', name: 'Chả lụa chay', price: 5000 }, { id: 'nam', name: 'Nấm kho tiêu', price: 6000 }] },
  { id: 'bun-nem-chay', cat: 'chay', stall: 'an-lanh', name: 'Bún nem chay', price: 25000, minutes: 9, rating: 4.5, sold: 108, tags: ['chay'], desc: 'Nem khoai môn nấm mèo chiên giòn, rau thơm, nước tương chanh dây.', extras: [{ id: 'nem', name: 'Thêm nem chay', price: 7000 }] },
  { id: 'pho-chay', cat: 'chay', stall: 'an-lanh', name: 'Phở chay rau củ', price: 25000, minutes: 8, rating: 4.6, sold: 117, tags: ['chay'], desc: 'Nước dùng củ cải, quế hồi, bánh phở tươi, đậu hũ, cà rốt và hành lá.', sizes: SIZE_MEAL },
  { id: 'goi-cuon-chay', cat: 'chay', stall: 'an-lanh', name: 'Gỏi cuốn chay', price: 15000, minutes: 5, rating: 4.4, sold: 95, tags: ['chay'], desc: 'Ba cuốn đậu hũ, bún, xà lách, cà rốt, chấm tương đậu phộng.' },
  { id: 'banh-mi-chay', cat: 'chay', stall: 'an-lanh', name: 'Bánh mì nấm nướng', price: 15000, minutes: 5, rating: 4.5, sold: 126, tags: ['chay', 'moi'], desc: 'Nấm đùi gà nướng sốt nâu, đồ chua, dưa leo, rau thơm.' },

  // ---------- Ăn vặt ----------
  { id: 'goi-kho-bo', cat: 'an-vat', stall: 'san-bong', name: 'Gỏi đu đủ khô bò', price: 15000, minutes: 5, rating: 4.7, sold: 447, tags: ['ban-chay', 'cay'], desc: 'Đu đủ bào giòn, khô bò xé, rau húng, đậu phộng, nước trộn chua cay.' },
  { id: 'ca-vien-chien', cat: 'an-vat', stall: 'san-bong', name: 'Cá viên chiên', price: 15000, minutes: 6, rating: 4.5, sold: 392, tags: [], desc: 'Hai xiên cá viên, bò viên, tôm viên, tương ớt và tương đen.' },
  { id: 'khoai-tay-lac', cat: 'an-vat', stall: 'san-bong', name: 'Khoai tây lắc phô mai', price: 18000, minutes: 7, rating: 4.5, sold: 268, tags: [], desc: 'Khoai chiên nóng lắc bột phô mai, thêm tương cà nếu muốn.' },
  { id: 'tokbokki', cat: 'an-vat', stall: 'san-bong', name: 'Tokbokki phô mai', price: 25000, minutes: 9, rating: 4.6, sold: 223, tags: ['cay'], desc: 'Bánh gạo sốt cay ngọt, chả cá, trứng luộc, phô mai kéo sợi.' },
  { id: 'nem-chua-ran', cat: 'an-vat', stall: 'san-bong', name: 'Nem chua rán', price: 25000, minutes: 8, rating: 4.6, sold: 201, tags: [], desc: 'Tám chiếc nem áo bột giòn, dưa leo, củ đậu, tương ớt.' },
  { id: 'ga-ran', cat: 'an-vat', stall: 'san-bong', name: 'Gà rán giòn', price: 32000, minutes: 12, rating: 4.7, sold: 315, tags: ['ban-chay'], desc: 'Hai miếng đùi tỏi áo bột cay nhẹ, khoai chiên và bắp cải trộn.' },
  { id: 'bap-xao', cat: 'an-vat', stall: 'san-bong', name: 'Bắp xào tép bơ', price: 15000, minutes: 5, rating: 4.4, sold: 178, tags: [], desc: 'Bắp nếp xào bơ, tép khô, hành lá, chút tương ớt.' },
  { id: 'goi-cuon', cat: 'an-vat', stall: 'san-bong', name: 'Gỏi cuốn tôm thịt', price: 20000, minutes: 5, rating: 4.6, sold: 229, tags: [], desc: 'Ba cuốn tôm, thịt luộc, bún, hẹ, chấm tương đậu phộng.' },

  // ---------- Tráng miệng ----------
  { id: 'che-thai', cat: 'trang-mieng', stall: 'san-bong', name: 'Chè Thái sầu riêng', price: 18000, minutes: 4, rating: 4.7, sold: 261, tags: ['ban-chay'], desc: 'Thạch màu, mít, nhãn, hạt lựu củ năng, nước cốt dừa và sầu riêng.' },
  { id: 'banh-flan', cat: 'trang-mieng', stall: 'san-bong', name: 'Bánh flan cà phê', price: 8000, minutes: 2, rating: 4.6, sold: 343, tags: [], desc: 'Flan trứng sữa mềm mịn, caramel, rưới cà phê và đá bào.' },
  { id: 'sua-chua-nep-cam', cat: 'trang-mieng', stall: 'san-bong', name: 'Sữa chua nếp cẩm', price: 15000, minutes: 3, rating: 4.6, sold: 192, tags: [], desc: 'Sữa chua nhà làm, nếp cẩm nấu dẻo, thêm đá xay.' },
  { id: 'trai-cay', cat: 'trang-mieng', stall: 'san-bong', name: 'Trái cây dĩa', price: 18000, minutes: 5, rating: 4.5, sold: 147, tags: ['chay'], desc: 'Dưa hấu, thơm, xoài, ổi, thanh long, kèm muối ớt.' },
  { id: 'tau-hu', cat: 'trang-mieng', stall: 'san-bong', name: 'Tàu hũ nước đường', price: 10000, minutes: 3, rating: 4.5, sold: 158, tags: ['chay'], desc: 'Tàu hũ non, nước đường gừng, trân châu trắng, nước cốt dừa.' },

  // ---------- Đồ uống ----------
  { id: 'tra-sua', cat: 'uong', stall: 'giua-gio', name: 'Trà sữa trân châu', price: 22000, minutes: 5, rating: 4.7, sold: 533, tags: ['ban-chay'], desc: 'Hồng trà ủ lạnh, sữa béo vừa, trân châu đen nấu mỗi buổi.', sizes: SIZE_CUP, extras: EXTRA_DRINK },
  { id: 'ca-phe-sua', cat: 'uong', stall: 'giua-gio', name: 'Cà phê sữa đá', price: 15000, minutes: 4, rating: 4.8, sold: 587, tags: ['ban-chay'], desc: 'Robusta pha phin, sữa đặc, đá viên. Đủ tỉnh cho tiết 1.', sizes: SIZE_CUP },
  { id: 'tra-dao', cat: 'uong', stall: 'giua-gio', name: 'Trà đào cam sả', price: 20000, minutes: 5, rating: 4.6, sold: 302, tags: [], desc: 'Trà đen, đào miếng, cam vàng lát, sả cây đập dập.', sizes: SIZE_CUP, extras: EXTRA_DRINK },
  { id: 'sinh-to-bo', cat: 'uong', stall: 'giua-gio', name: 'Sinh tố bơ', price: 22000, minutes: 5, rating: 4.6, sold: 169, tags: [], desc: 'Bơ sáp Đắk Lắk xay với sữa đặc, sữa tươi, ít đá.', sizes: SIZE_CUP },
  { id: 'nuoc-cam', cat: 'uong', stall: 'giua-gio', name: 'Nước cam vắt', price: 18000, minutes: 4, rating: 4.5, sold: 214, tags: ['chay'], desc: 'Ba trái cam sành vắt tại quầy, không thêm nước.', sizes: SIZE_CUP },
  { id: 'nuoc-mia', cat: 'uong', stall: 'giua-gio', name: 'Nước mía tắc', price: 10000, minutes: 3, rating: 4.6, sold: 276, tags: ['chay'], desc: 'Mía ép cùng tắc, uống ngay lúc còn bọt.', sizes: SIZE_CUP },
  { id: 'tra-chanh', cat: 'uong', stall: 'giua-gio', name: 'Trà chanh giã tay', price: 12000, minutes: 4, rating: 4.5, sold: 318, tags: ['chay', 'moi'], desc: 'Chanh xanh giã cùng đường phèn, trà nhài, nhiều đá.', sizes: SIZE_CUP, extras: EXTRA_DRINK },
  { id: 'sua-dau-nanh', cat: 'uong', stall: 'giua-gio', name: 'Sữa đậu nành', price: 8000, minutes: 2, rating: 4.5, sold: 241, tags: ['chay'], desc: 'Nấu lá dứa mỗi sáng, uống nóng hoặc lạnh.', sizes: SIZE_CUP },
  { id: 'tra-da', cat: 'uong', stall: 'giua-gio', name: 'Trà đá', price: 3000, minutes: 1, rating: 4.7, sold: 890, tags: ['chay'], desc: 'Một ly trà đá đầy, giá sinh viên đúng nghĩa.' },
];

// Ba cỡ ảnh: imageNho 240px cho danh sách, image 480px cho thẻ món, imageLon 900px cho trang chi tiết.
// Đổi ảnh thì tăng số này, để trình duyệt bỏ ảnh cũ đang lưu.
const PHIEN_BAN_ANH = 2;
const anh = (d, co) => d.image ?? `img/mon/${co}/${d.id}.webp?v=${PHIEN_BAN_ANH}`;

export const DISHES = RAW.map((d) => ({
  sizes: [],
  extras: [],
  ...d,
  image: anh(d, 'vua'),
  imageNho: anh(d, 'nho'),
  imageLon: anh(d, 'lon'),
}));

export const DISH_BY_ID = new Map(DISHES.map((d) => [d.id, d]));

// Điểm nhận món trong trường
export const PLACES = [
  { id: 'nha-a', name: 'Sảnh nhà A', hint: 'Giảng đường chính' },
  { id: 'nha-b', name: 'Sảnh nhà B', hint: 'Phòng máy, thí nghiệm' },
  { id: 'nha-c', name: 'Sảnh nhà C', hint: 'Khoa Ngoại ngữ' },
  { id: 'thu-vien', name: 'Cửa thư viện', hint: 'Cạnh kệ giữ đồ' },
  { id: 'ktx-1', name: 'Ký túc xá khu 1', hint: 'Bàn bảo vệ' },
  { id: 'ktx-2', name: 'Ký túc xá khu 2', hint: 'Cổng phụ' },
  { id: 'san-bong', name: 'Khán đài sân bóng', hint: 'Lối vào số 2' },
];

// Giờ nhận món khớp với giờ giải lao
export const SLOTS = [
  { id: '0925', time: '9:25', label: 'Giải lao tiết 3' },
  { id: '1145', time: '11:45', label: 'Tan ca sáng' },
  { id: '1425', time: '14:25', label: 'Giải lao tiết 8' },
  { id: '1715', time: '17:15', label: 'Tan ca chiều' },
  { id: '1930', time: '19:30', label: 'Giờ tự học tối' },
];

export const PAYMENTS = [
  { id: 'tien-mat', name: 'Tiền mặt', hint: 'Trả khi nhận món' },
  { id: 'momo', name: 'Ví MoMo', hint: 'Mở ví sau khi đặt' },
  { id: 'zalopay', name: 'ZaloPay', hint: 'Mở ví sau khi đặt' },
  { id: 'ngan-hang', name: 'Chuyển khoản', hint: 'Quét mã VietQR' },
];

export const DELIVERY_FEE = 5000;
export const FREE_DELIVERY_FROM = 80000;
export const PROMOS = {
  SINHVIEN: { off: 10000, min: 60000, note: 'Giảm 10.000đ cho đơn từ 60.000đ' },
  GIUAGIO: { off: 5000, min: 30000, note: 'Giảm 5.000đ cho đơn từ 30.000đ' },
};
