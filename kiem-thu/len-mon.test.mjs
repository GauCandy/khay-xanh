// Lên món cho từng buổi, nước bật tắt theo mùa, chép món buổi trước. Cuối tệp là lệnh dọn dữ liệu mẫu để web chỉ còn dữ liệu thật.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, beforeEach, describe, test } from 'node:test';
import { GOC, TOI, TRUA, giaoXong, khay, lenDung, moMay, moQuan, taoNguoi, taoNhanVien, thuMucTam, xoaThuMuc } from './do-nghe.mjs';

const MON_MAN = ['trung-cut', 'cha-ca', 'xuc-xich', 'thit-kho', 'ga-ran', 'trung-ran', 'nem-ran', 'suon-nuong', 'ca-kho', 'tom-rim', 'dau-nhoi', 'dau-ran'];
const RAU = ['rau-muong', 'bap-cai', 'dau-co-ve', 'gia-do', 'ngo-xao', 'dua-gop'];
const CO_BAN = ['thit-kho', 'rau-muong', 'canh-trung']; // đủ cho phiếu mặc định của khay()

describe('lên món', () => {
  let q;
  let dem = 0;
  const khachMoi = () => taoNguoi(q.may, `len${++dem}@truong.edu.vn`);
  const bam = (id, ban, buoi = TRUA, ai = q.bep) => ai.goi('PUT', `/api/nv/mon/${id}/ban`, { buoi, ban });
  const baoHet = (id, het, buoi = TRUA) => q.bep.goi('PUT', `/api/nv/mon/${id}/het`, { buoi, het });
  const chep = (buoi, tu, ai = q.bep) => ai.goi('POST', '/api/nv/mon/chep', { buoi, tu });
  const quay = async (buoi) => { const { ma, than } = await q.bep.goi('GET', `/api/nv/mon?buoi=${buoi}`); assert.equal(ma, 200); return than; };
  const mon = async (buoi, id) => (await quay(buoi)).mon.find((m) => m.id === id);
  /** Các món ăn đang ở trên quầy của buổi đó, như nhân viên thấy. */
  const tren = async (buoi) => (await quay(buoi)).mon.filter((m) => m.ban && m.loai !== 'nuoc').map((m) => m.id);
  const khachThay = async (ca, loai) => (await q.khach().buoi(ca)).nhom.filter((n) => (loai ? n.id === loai : n.id !== 'nuoc')).flatMap((n) => n.mon.map((m) => m.id));
  /** Đặt thử, trả về mã lỗi hoặc 'được'. */
  const thuDat = async (doi) => { const r = await (await khachMoi()).dat(doi); return r.ma === 201 ? 'được' : r.than.ma; };
  const lich = () => q.may.db().prepare('SELECT ngay, ca, mon_id FROM lich_mon ORDER BY ngay, ca, mon_id').all().map((d) => ({ ...d }));

  before(async () => { q = await moQuan({ lenMon: false }); });
  after(() => q.dong());
  // Mỗi bài bắt đầu với quầy trống, mọi món trong kho đều đang bán
  beforeEach(() => q.may.db().exec('DELETE FROM lich_mon; DELETE FROM het_mon; UPDATE mon SET dang_ban = 1 WHERE da_xoa = 0'));

  test('chưa lên món thì không đặt được, xem trước vẫn thấy đủ món trong kho', async () => {
    const { than: kd } = await q.khach().goi('GET', '/api/khoi-dau');
    assert.deepEqual(kd.cacBuoi.map((b) => [b.ma, b.daLen]), [[TRUA, false], [TOI, false]]);
    for (const b of kd.cacBuoi) {
      assert.deepEqual(b.nhom.map((n) => n.mon.length), [12, 6, 2, 13], b.ma);
      assert.ok(b.nhom.every((n) => n.mon.every((m) => !m.het)));
    }
    const ai = await khachMoi();
    for (const [ca, ten] of [['trua', 'trưa 28/12/2026'], ['toi', 'tối 28/12/2026']]) for (const doi of [{}, { khay: [], nuoc: { 'tra-da': 1 } }]) {
      const r = await ai.dat({ ca, ...doi });
      assert.deepEqual([r.ma, r.than.ma], [409, 'chua-len-mon'], JSON.stringify(doi));
      assert.ok(r.than.loi.includes(ten), r.than.loi);
    }
    assert.equal((await ai.goi('GET', '/api/don')).than.don.length, 0);

    const b = await quay(TRUA);
    assert.deepEqual([b.ma, b.ngay, b.ca, b.daLen, b.mau, b.mon.length], [TRUA, '2026-12-28', 'trua', false, null, 33]);
    assert.ok(b.mon.every((m) => m.ban === (m.loai === 'nuoc') && !m.het && m.donCho === 0), 'món ăn chưa món nào lên, nước thì bán sẵn');
    const { than: { cacBuoi } } = await q.bep.goi('GET', '/api/nv/buoi');
    assert.deepEqual(cacBuoi.map((x) => [x.ma, x.nhan, x.daLen]), [[TRUA, true, false], [TOI, true, false]]);
  });

  test('chỉ có rau và canh mà chưa có món mặn thì vẫn chưa đặt được', async () => {
    for (const id of ['rau-muong', 'canh-trung']) assert.equal((await bam(id, true)).than.daLen, false, id);
    assert.equal((await q.khach().buoi('trua')).daLen, false);
    assert.equal((await khachThay('trua', 'man')).length, 12, 'khách vẫn đang xem trước cả kho');
    assert.equal(await thuDat(), 'chua-len-mon');
    assert.equal(await thuDat({ khay: [khay('s25', ['rau-muong'])] }), 'chua-len-mon');
    assert.equal((await bam('thit-kho', true)).than.daLen, true);
    assert.deepEqual(await khachThay('trua'), CO_BAN, 'có món mặn rồi thì khách chỉ thấy đúng các món đã lên');
    assert.equal(await thuDat(), 'được');
    assert.deepEqual((await q.bep.goi('GET', '/api/nv/buoi')).than.cacBuoi.map((x) => [x.ma, x.daLen]), [[TRUA, true], [TOI, false]]);
  });

  test('lên món cho buổi trưa không ảnh hưởng buổi tối, và ngược lại', async () => {
    await lenDung(q.bep, TRUA, CO_BAN);
    assert.deepEqual([(await q.khach().buoi('trua')).daLen, (await q.khach().buoi('toi')).daLen], [true, false]);
    assert.deepEqual([await thuDat({ ca: 'trua' }), await thuDat({ ca: 'toi' })], ['được', 'chua-len-mon']);
    await lenDung(q.bep, TOI, ['ca-kho', 'gia-do']);
    assert.deepEqual([await khachThay('trua'), await khachThay('toi')], [CO_BAN, ['ca-kho', 'gia-do']]);
    assert.equal(await thuDat({ ca: 'toi' }), 'doi-thuc-don', 'thịt kho chỉ có buổi trưa');
    await bam('thit-kho', false, TRUA);
    assert.deepEqual([await thuDat({ ca: 'trua' }), await tren(TOI)], ['chua-len-mon', ['ca-kho', 'gia-do']]);
    assert.deepEqual(await tren('2026-12-29-trua'), [], 'trưa mai chưa ai động tới');
  });

  test('cất món thì khách không đặt được nữa, đơn đã đặt giữ nguyên và vẫn giao được', async () => {
    await lenDung(q.bep, TRUA, [...CO_BAN, 'ca-kho']);
    const ai = await khachMoi();
    const { than: { don } } = await ai.dat();
    const phieu = await ai.phieu();
    assert.equal((await bam('thit-kho', false)).than.mon.find((m) => m.id === 'thit-kho').donCho >= 1, true, 'cất rồi vẫn thấy còn phiếu chờ món này');
    const r = await ai.goi('POST', '/api/don', phieu);
    assert.deepEqual([r.ma, r.than.ma, r.than.mon], [409, 'doi-thuc-don', ['thit-kho']]);
    assert.ok(!(await khachThay('trua')).includes('thit-kho'));
    assert.deepEqual((await ai.goi('GET', `/api/don/${don.id}`)).than.don, don);
    // Cất nốt món mặn cuối cùng: buổi thôi nhận đơn, bếp vẫn làm tiếp các đơn đã nhận
    await bam('ca-kho', false);
    assert.equal((await ai.goi('POST', '/api/don', phieu)).than.ma, 'chua-len-mon');
    const { than: b } = await q.bep.goi('GET', `/api/nv/buoi?buoi=${TRUA}`);
    assert.ok(b.don.some((d) => d.id === don.id) && b.tongMon.some((m) => m.id === 'thit-kho' && m.conLam >= 1));
    assert.equal((await giaoXong(q.bep, q.ship, don.id)).than.don.trangThai, 'xong');
  });

  test('cất rồi lên lại thì dấu báo hết cũ không còn', async () => {
    await lenDung(q.bep, TRUA, [...CO_BAN, 'ca-kho']);
    await baoHet('ca-kho', true);
    const datCa = { khay: [khay('s25', ['ca-kho'])] };
    assert.deepEqual([(await mon(TRUA, 'ca-kho')).het, await thuDat(datCa)], [true, 'het-mon']);
    assert.equal((await bam('ca-kho', true)).than.mon.find((m) => m.id === 'ca-kho').het, true, 'món đang ở trên quầy mà bấm lên lần nữa thì vẫn là hết');
    await bam('ca-kho', false);
    await bam('ca-kho', true);
    assert.deepEqual([(await mon(TRUA, 'ca-kho')).het, await thuDat(datCa)], [false, 'được']);

    // Máy khác còn hiện món vừa cất nên bấm Báo hết: lần sau lên món đó thì vẫn phải bán được
    await bam('ca-kho', false);
    await baoHet('ca-kho', true);
    await bam('ca-kho', true);
    assert.equal((await mon(TRUA, 'ca-kho')).het, false);

    // Cất bằng cách chép món của buổi khác cũng là cất. Món vẫn nằm trên quầy, và nước, thì giữ dấu hết
    for (const id of ['ca-kho', 'rau-muong', 'tra-da']) await baoHet(id, true);
    await lenDung(q.bep, TOI, ['thit-kho', 'rau-muong']);
    await chep(TRUA, TOI);
    await bam('ca-kho', true);
    assert.deepEqual([(await mon(TRUA, 'ca-kho')).het, (await mon(TRUA, 'rau-muong')).het, (await mon(TRUA, 'tra-da')).het], [false, true, true]);
  });

  test('nước bật tắt một lần là áp cho mọi buổi, không cần lên theo buổi', async () => {
    for (const b of [TRUA, TOI]) await lenDung(q.bep, b, CO_BAN);
    const nhatKy = async () => (await q.quanTri.goi('GET', '/api/qt/nhat-ky')).than;
    const co = async (id) => [...await Promise.all(['trua', 'toi'].map(async (ca) => (await khachThay(ca, 'nuoc')).includes(id))), ...await Promise.all([TRUA, TOI, '2027-03-15-trua'].map(async (b) => (await mon(b, id)).ban))];
    const datNuoc = async () => [await thuDat({ ca: 'trua', nuoc: { 'tra-da': 1 }, tong: 31000 }), await thuDat({ ca: 'toi', nuoc: { 'tra-da': 1 }, tong: 31000 })];
    assert.deepEqual([await co('tra-da'), await datNuoc()], [Array(5).fill(true), ['được', 'được']]);

    assert.equal((await bam('tra-da', false, TRUA)).ma, 200);
    assert.deepEqual([await co('tra-da'), await datNuoc()], [Array(5).fill(false), ['doi-thuc-don', 'doi-thuc-don']]);
    assert.equal((await q.quanTri.goi('GET', '/api/qt/thuc-don')).than.mon.find((m) => m.id === 'tra-da').dangBan, false, 'trang Quản trị thấy cùng một trạng thái');
    const ghi = await nhatKy();
    assert.deepEqual([ghi.nhatKy[0].ten, ghi.nhatKy[0].viec, ghi.nhatKy[0].chiTiet], ['Cô Hạnh', 'Ngừng bán nước', 'Trà đá']);
    await bam('tra-da', false, TOI);
    assert.equal((await nhatKy()).tong, ghi.tong, 'bấm lại y như cũ thì không ghi thêm');

    // Đang xem lại buổi cũ thì vẫn bật nước được, vì nước không thuộc buổi nào
    assert.equal((await bam('tra-da', true, '2026-12-25-trua')).ma, 200);
    assert.deepEqual([await co('tra-da'), (await nhatKy()).nhatKy[0].viec], [Array(5).fill(true), 'Bán lại nước']);
    assert.ok(lich().every((d) => CO_BAN.includes(d.mon_id)), 'nước không để lại dòng nào trong lịch lên món');

    // Bản cũ của web cho chọn nước theo buổi. Dòng cũ còn sót không được giới hạn các loại nước khác
    q.may.db().prepare("INSERT INTO lich_mon (ngay, ca, mon_id) VALUES ('2026-12-28', 'trua', 'nuoc-cam')").run();
    assert.equal((await khachThay('trua', 'nuoc')).length, 13);
    // Chỉ có nước thì chưa phải là đã lên món
    await lenDung(q.bep, TRUA, []);
    assert.equal((await q.khach().buoi('trua')).daLen, false);
  });

  test('chép món của buổi khác: thay hẳn, bỏ món đã xoá hay ngừng bán, buổi kia giữ nguyên', async () => {
    const { than: { mon: bo } } = await q.quanTri.goi('POST', '/api/qt/mon', { loai: 'man', ten: `Bò kho ${++dem}` });
    const nguon = '2026-12-29-trua';
    await lenDung(q.bep, nguon, [...CO_BAN, 'ca-kho', bo.id]);
    await lenDung(q.bep, '2026-12-30-trua', ['ca-kho']);
    await lenDung(q.bep, TOI, ['ga-ran', 'gia-do', 'rau-muong']);
    assert.equal((await q.quanTri.goi('DELETE', `/api/qt/mon/${bo.id}`)).ma, 200);
    await q.quanTri.goi('PATCH', '/api/qt/mon/ca-kho', { dangBan: false });
    const { ma, than } = await chep(TOI, nguon);
    assert.deepEqual([ma, than.ma, than.daLen], [200, TOI, true]);
    assert.deepEqual([than.mon.filter((m) => m.ban && m.loai !== 'nuoc').map((m) => m.id), await tren(TOI), await khachThay('toi')], [CO_BAN, CO_BAN, CO_BAN]);
    assert.deepEqual(await tren(nguon), CO_BAN);
    assert.equal(await thuDat({ ca: 'toi' }), 'được');

    // Buổi nguồn trống, hoặc chỉ còn món không bán nữa, thì báo và để yên quầy đang có
    for (const [tu, ten] of [['2026-12-31-toi', 'tối 31/12/2026'], ['2026-12-30-trua', 'trưa 30/12/2026']]) {
      const r = await chep(TOI, tu);
      assert.equal(r.ma, 409);
      assert.match(r.than.loi, new RegExp(`Buổi ${ten} chưa lên món nào`));
    }
    for (const tu of [undefined, null, '', 'x', '2026-12-28', '2026-02-30-trua', 5, [nguon]]) assert.equal((await chep(TOI, tu)).ma, 400, JSON.stringify(tu));
    assert.equal((await chep('2026-12-28-sang', nguon)).ma, 400);
    assert.deepEqual(await tren(TOI), CO_BAN);
    await chep(TOI, TOI);
    assert.deepEqual(await tren(TOI), CO_BAN, 'chép từ chính nó thì không mất món');
  });

  test('gợi ý chép lấy buổi gần nhất cùng ca, không có thì lấy ca kia', async () => {
    const them = (ngay, ca, ...ids) => { for (const id of ids) q.may.db().prepare('INSERT INTO lich_mon (ngay, ca, mon_id) VALUES (?, ?, ?)').run(ngay, ca, id); };
    const mau = async (b) => (await quay(b)).mau;
    them('2026-12-29', 'trua', 'thit-kho');
    assert.equal(await mau(TRUA), null, 'chỉ có buổi sau thì chưa có gì để chép');
    them('2026-12-24', 'trua', 'thit-kho', 'ca-kho', 'rau-muong', 'tra-da');
    them('2026-12-24', 'toi', 'ga-ran');
    assert.deepEqual(await mau(TRUA), { ma: '2026-12-24-trua', ngay: '2026-12-24', ca: 'trua', so: 3 }, 'số món không đếm nước');
    them('2026-12-25', 'toi', 'ga-ran', 'gia-do');
    assert.equal((await mau(TRUA)).ma, '2026-12-24-trua', 'trưa thì ưu tiên món buổi trưa, dù tối hôm sau gần hơn');
    them('2026-12-25', 'trua', 'gia-do', 'canh-trung');
    assert.equal((await mau(TRUA)).ma, '2026-12-24-trua', 'buổi mới có rau và canh thì chưa phải buổi đã lên món');
    them('2026-12-28', 'trua', ...CO_BAN);
    assert.equal((await mau(TRUA)).ma, '2026-12-24-trua', 'không gợi ý chính buổi đang xem');
    assert.deepEqual([(await mau(TOI)).ma, (await mau(TOI)).so], ['2026-12-25-toi', 2], 'tối thì ưu tiên món buổi tối, dù trưa cùng ngày đã lên');
    q.may.db().exec("DELETE FROM lich_mon WHERE ca = 'toi'");
    assert.equal((await mau(TOI)).ma, TRUA, 'chưa tối nào có món thì lấy trưa cùng ngày');
    await q.quanTri.goi('PATCH', '/api/qt/mon/thit-kho', { dangBan: false });
    assert.deepEqual([(await mau(TOI)).ma, (await mau(TOI)).so], ['2026-12-24-trua', 2], 'món ngừng bán không tính, buổi chỉ còn rau canh thì bỏ qua');
    // Chép theo đúng gợi ý thì ra đúng số món đã hứa
    assert.equal((await chep(TOI, (await mau(TOI)).ma)).than.mon.filter((m) => m.ban && m.loai !== 'nuoc').length, 2);
  });

  test('buổi đã qua thì chỉ xem lại, không lên, cất hay chép vào được', async () => {
    const cu = '2026-12-25-trua';
    q.may.db().exec("INSERT INTO lich_mon (ngay, ca, mon_id) VALUES ('2026-12-25', 'trua', 'thit-kho'), ('2026-12-25', 'trua', 'gia-do')");
    await lenDung(q.bep, TRUA, CO_BAN);
    const truoc = lich();
    for (const r of [await bam('ca-kho', true, cu), await bam('thit-kho', false, cu), await chep(cu, TRUA), await bam('ca-kho', true, '2026-12-27-toi')]) {
      assert.equal(r.ma, 409);
      assert.match(r.than.loi, /đã qua/);
    }
    assert.deepEqual(lich(), truoc);
    assert.deepEqual(await tren(cu), ['thit-kho', 'gia-do']);
    assert.equal((await chep(TOI, cu)).ma, 200, 'chép từ buổi đã qua thì được');
  });

  test('món lạ, buổi lạ, thiếu trạng thái thì báo và không đổi gì', async () => {
    await lenDung(q.bep, TRUA, CO_BAN);
    const truoc = lich();
    for (const id of ['khong-co', '__proto__', 'com-trang']) assert.equal((await bam(id, true)).ma, 404, id);
    for (const ban of [undefined, null, 1, 'true', []]) assert.equal((await bam('ca-kho', ban)).ma, 400, JSON.stringify(ban));
    for (const b of ['x', '2026-12-28', '2026-02-30-trua', '2026-12-28-TRUA', 5]) assert.equal((await bam('ca-kho', true, b)).ma, 400, JSON.stringify(b));
    assert.deepEqual(lich(), truoc);
  });

  test('khách và người chưa đăng nhập không xem hay đổi được quầy', async () => {
    await lenDung(q.bep, TRUA, CO_BAN);
    const truoc = lich();
    for (const [ai, ma, loi] of [[q.khach(), 401, 'chua-dang-nhap'], [q.an, 403, 'khong-quyen']]) {
      for (const r of [await ai.goi('GET', `/api/nv/mon?buoi=${TRUA}`), await bam('ca-kho', true, TRUA, ai), await bam('thit-kho', false, TRUA, ai), await bam('tra-da', false, TRUA, ai), await chep(TOI, TRUA, ai)]) {
        assert.deepEqual([r.ma, r.than.ma, 'mon' in r.than], [ma, loi, false]);
      }
    }
    assert.deepEqual(lich(), truoc);
    assert.equal((await mon(TRUA, 'tra-da')).ban, true);
    assert.equal((await bam('ca-kho', true, TRUA, q.quanTri)).ma, 200, 'quản trị lên món được như nhân viên');
  });

  test('hai nhân viên bấm cùng lúc không mất món nào', async () => {
    const ds = [...MON_MAN, ...RAU];
    const kq = await Promise.all(ds.flatMap((id, i) => [bam(id, true, TRUA, i % 2 ? q.bep : q.ship), ...(i % 3 ? [] : [bam(id, true, TRUA, q.ship)])]));
    assert.ok(kq.every((r) => r.ma === 200));
    assert.deepEqual((await tren(TRUA)).sort(), [...ds].sort());
    // Người này cất một nửa trong lúc người kia lên thêm canh
    await Promise.all([...MON_MAN.slice(6).map((id) => bam(id, false)), ...['canh-trung', 'canh-bap-cai'].map((id) => bam(id, true, TRUA, q.ship))]);
    assert.deepEqual((await tren(TRUA)).sort(), [...MON_MAN.slice(0, 6), ...RAU, 'canh-trung', 'canh-bap-cai'].sort());
  });

  test('quản trị ngừng bán một món thì không lên được món đó, bán lại thì có lại', async () => {
    await lenDung(q.bep, TRUA, CO_BAN);
    const dangBan = (id, co) => q.quanTri.goi('PATCH', `/api/qt/mon/${id}`, { dangBan: co });
    await dangBan('ca-kho', false);
    const r = await bam('ca-kho', true);
    assert.equal(r.ma, 409);
    assert.match(r.than.loi, /Quản trị đang ngừng bán Cá kho/);
    assert.equal(await mon(TRUA, 'ca-kho'), undefined, 'món ăn đang ngừng thì không còn trong danh sách để lên');
    assert.equal((await mon(TRUA, 'tra-da')).ban, true);
    await dangBan('tra-da', false);
    assert.equal((await mon(TRUA, 'tra-da')).ban, false, 'nước đang tắt thì vẫn thấy để bật lại');

    // Ngừng đúng món mặn duy nhất đã lên thì buổi đó thành chưa lên món
    await dangBan('thit-kho', false);
    assert.deepEqual([(await quay(TRUA)).daLen, await thuDat()], [false, 'chua-len-mon']);
    await dangBan('thit-kho', true);
    assert.deepEqual([(await quay(TRUA)).daLen, await thuDat()], [true, 'được']);
  });

  test('xoá món mặn: món đang ngừng bán không được tính là món mặn còn lại của buổi', async () => {
    const them = async (ten) => (await q.quanTri.goi('POST', '/api/qt/mon', { loai: 'man', ten: `${ten} ${++dem}` })).than.mon.id;
    const [vit, ngan] = [await them('Vịt quay'), await them('Ngan luộc')];
    await lenDung(q.bep, TOI, [vit, ngan, 'rau-muong']);
    await lenDung(q.bep, '2026-12-29-toi', [ngan]);
    await q.quanTri.goi('PATCH', `/api/qt/mon/${ngan}`, { dangBan: false });
    const r = await q.quanTri.goi('DELETE', `/api/qt/mon/${vit}`);
    assert.equal(r.ma, 409, 'xoá xong thì khách hết đặt được buổi tối');
    assert.match(r.than.loi, /Buổi tối 28\/12\/2026 chỉ có Vịt quay/);
    assert.equal((await q.quanTri.goi('DELETE', `/api/qt/mon/${ngan}`)).ma, 200, 'món đã ngừng bán thì không buổi nào đang bán nó, kể cả buổi chỉ lên mỗi món đó');
    await lenDung(q.bep, TOI, [vit, 'thit-kho']);
    assert.equal((await q.quanTri.goi('DELETE', `/api/qt/mon/${vit}`)).ma, 200);
    assert.deepEqual(await tren(TOI), ['thit-kho']);
  });
});

// ---------- npm run xoa-mau ----------
describe('dọn dữ liệu mẫu', () => {
  const GIO = '2027-01-11T09:00';
  const [TRUA_NAY, TOI_NAY] = ['2027-01-11-trua', '2027-01-11-toi'];
  const goc = thuMucTam();
  /** Chạy một lệnh của web trên thư mục dữ liệu này. Trả về { ma, ra } với ma là mã thoát. */
  const chayLenh = (duLieu, tep, ...them) => new Promise((xong) => {
    execFile(process.execPath, [`may-chu/${tep}.mjs`, ...them], { cwd: GOC, env: { ...process.env, DU_LIEU: duLieu, GIO_GIA: GIO } }, (e, ra, loi) => xong({ ma: e ? e.code : 0, ra: ra + loi }));
  });
  before(async () => { const { ma, ra } = await chayLenh(goc, 'mau-thu'); assert.equal(ma, 0, ra); });
  after(() => xoaThuMuc(goc));

  /** Bật máy chủ trên một bản chép của dữ liệu mẫu, kèm một khách thật vào bằng Google. */
  async function moMau(t) {
    const duLieu = thuMucTam();
    cpSync(goc, duLieu, { recursive: true });
    const may = await moMay({ duLieu, gio: GIO, lenMon: false });
    t.after(() => may.dong());
    const db = may.db();
    db.exec("INSERT OR IGNORE INTO muc_suat (id, gia, man, rau) VALUES ('s25', 25000, 2, 1); INSERT OR IGNORE INTO diem_giao (id, kieu, ten) VALUES ('nha-a', 'sanh', 'Sảnh nhà A')"); // bài thử đặt đơn theo mức suất và nơi giao này
    const dem = (sql, ...so) => db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).get(...so).n;
    /** Vào thẳng bằng một phiên ghi sẵn, vì tài khoản Google không có mật khẩu. */
    const vao = (id) => {
      const ma = `phien-thu-${id}-`.padEnd(43, 'x');
      db.prepare('INSERT INTO phien (ma_bam, tai_khoan_id, tao_luc, het_han) VALUES (?, ?, ?, ?)').run(createHash('sha256').update(ma).digest('hex'), id, Date.now(), Date.now() + 864e5);
      return Object.assign(may.khach(), { cookie: `kx_phien=${ma}`, id });
    };
    const tkGoogle = (email, ten, vai, loai) => vao(Number(db.prepare("INSERT INTO tai_khoan (email, google_id, ten, vai_tro, loai, nguon, tao_luc) VALUES (?, ?, ?, ?, ?, 'google', ?)").run(email, `gg-${email}`, ten, vai, loai, Date.now()).lastInsertRowid));
    const cuaMau = (email) => vao(db.prepare('SELECT id FROM tai_khoan WHERE email = ?').get(email).id);
    return {
      may, db, dem, tkGoogle, cuaMau, xoa: (...them) => chayLenh(duLieu, 'xoa-mau', ...them),
      khach: tkGoogle('khach.that@gmail.com', 'Khách Thật', 'nguoi_dung', 'sinh_vien'),
      quanTri: cuaMau('quantri'),
      banChep: () => readdirSync(join(duLieu, 'sao-luu')).filter((f) => f.startsWith('truoc-khi-xoa-mau-')).map((f) => join(duLieu, 'sao-luu', f)),
      /** Mọi dòng của một đơn ở mọi bảng, để so trước và sau. */
      docDon: (id) => ['don WHERE id = ?1', 'don_dong WHERE don_id = ?1', 'don_mon WHERE dong_id IN (SELECT id FROM don_dong WHERE don_id = ?1)', 'don_su_kien WHERE don_id = ?1', 'danh_gia WHERE don_id = ?1'].map((b) => db.prepare(`SELECT * FROM ${b}`).all(id).map((d) => ({ ...d }))),
      buoi: async () => (await may.khach().goi('GET', '/api/khoi-dau')).than.cacBuoi.map((b) => [b.ma, b.daLen]),
      lanh: () => { assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []); assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok'); },
    };
  }
  const MAU = "don WHERE khoa_gui LIKE 'mau-thu-%'";

  test('phần thật còn nguyên, phần mẫu sạch, có bản chép, chạy lần hai không hỏng', async (t) => {
    const m = await moMau(t);
    assert.deepEqual(await m.buoi(), [[TRUA_NAY, true], [TOI_NAY, true]], 'dữ liệu mẫu đã lên món sẵn');
    assert.ok(m.dem(MAU) > 100 && m.dem('nop_tien') > 20 && m.dem("nhat_ky WHERE viec = 'Nhận tiền nộp'") > 20 && m.dem('khoan_chi') > 50);
    const { ma, than } = await m.khach.dat({ ca: 'trua', nuoc: { 'tra-da': 1 } });
    assert.equal(ma, 201, JSON.stringify(than));
    // Khoản chi thật trùng cả nội dung với khoản mẫu, chỉ khác là có mã gửi từ trang Quản trị
    const chi = { ngay: '2027-01-11', nhom: 'hop_dung', soTien: 65000, noiDung: '100 hộp xốp và thìa', khoa: 'khoan-chi-that-1' };
    assert.equal((await m.quanTri.goi('POST', '/api/qt/chi', chi)).ma, 201);
    // Tester đặt bằng tài khoản thử thì cũng là đơn thử, dù đặt trên web chứ không phải do lệnh tạo
    assert.equal((await m.cuaMau('sinhvien1@khayxanh.test').dat({ ca: 'toi' })).ma, 201);
    const chup = () => ({ don: m.docDon(than.don.id), chi: m.db.prepare("SELECT * FROM khoan_chi WHERE khoa_gui = 'khoan-chi-that-1'").all().map((d) => ({ ...d })), khach: { ...m.db.prepare('SELECT * FROM tai_khoan WHERE id = ?').get(m.khach.id) }, kho: m.dem('mon'), nhatKyChi: m.dem("nhat_ky WHERE viec = 'Ghi khoản chi'") });
    const [that, tongDon] = [chup(), m.dem('don')];

    const lan1 = await m.xoa();
    assert.equal(lan1.ma, 0, lan1.ra);
    assert.match(lan1.ra, /Còn lại 1 đơn thật/);
    assert.deepEqual(chup(), that);
    assert.deepEqual([m.dem('don'), m.dem('khoan_chi'), m.dem('nop_tien'), m.dem('danh_gia'), m.dem("nhat_ky WHERE viec = 'Nhận tiền nộp'"), m.dem("tai_khoan WHERE email LIKE 'khachmau%'")], [1, 1, 0, 0, 0, 0]);
    assert.deepEqual([m.dem('don_dong'), m.dem('don_mon'), m.dem('don_su_kien')], that.don.slice(1, 4).map((d) => d.length), 'không còn dòng mồ côi của đơn mẫu');
    assert.equal(m.dem("tai_khoan WHERE email IN ('quantri', 'bep', 'ship', 'nhanvienmoi') OR email LIKE '%@khayxanh.test'"), 9, 'không ghi --ca-tai-khoan thì chín tài khoản thử vẫn còn');
    m.lanh();
    // Buổi trưa có đơn thật nên giữ món, buổi tối chỉ có đơn thử thì món mẫu phải cất đi
    assert.deepEqual(await m.buoi(), [[TRUA_NAY, true], [TOI_NAY, false]]);
    assert.deepEqual(m.db.prepare('SELECT DISTINCT ngay, ca FROM lich_mon').all().map((d) => ({ ...d })), [{ ngay: '2027-01-11', ca: 'trua' }]);
    assert.deepEqual((await m.khach.goi('GET', '/api/don')).than.don, [than.don], 'khách thật không bị thoát và vẫn thấy đơn của mình');
    const dt = (await m.quanTri.goi('GET', '/api/qt/doanh-thu?tu=2026-11-01&den=2027-01-11')).than;
    assert.deepEqual([dt.tong.thu, dt.tong.chi, dt.tong.choThu, dt.doiChieu.khop], [0, 65000, than.don.tong, true]);

    const [ban, ...thua] = m.banChep();
    assert.deepEqual(thua, []);
    const c = new DatabaseSync(ban, { readOnly: true });
    try { assert.deepEqual([c.prepare('SELECT COUNT(*) AS n FROM don').get().n, c.prepare('PRAGMA integrity_check').get().integrity_check], [tongDon, 'ok']); } finally { c.close(); }

    const lan2 = await m.xoa();
    assert.deepEqual([lan2.ma, /không có gì/.test(lan2.ra)], [0, true], lan2.ra);
    assert.deepEqual(chup(), that);
    assert.equal(m.dem('lich_mon') > 0, true);
    assert.equal(m.banChep().length, 2);
    m.lanh();
  });

  test('món nhân viên đã tự chọn cho buổi sắp bán và lần nộp tiền thật không bị dọn theo', async (t) => {
    const m = await moMau(t);
    const that = await taoNhanVien(m.quanTri, 'tuan', 'Tuấn Anh'); // trùng tên với người giao mẫu
    const { than: { don } } = await m.khach.dat({ ca: 'trua' });
    await giaoXong(that, that, don.id);
    const nop = (id, buoi, daNop, ghiChu) => m.quanTri.goi('PUT', `/api/qt/doi-soat/${id}`, { buoi, daNop, ghiChu });
    assert.equal((await nop(that.id, TRUA_NAY, don.tong)).ma, 200);
    // Đơn bị mở lại rồi huỷ sau khi đã nộp: trang Đối soát đang báo thừa tiền, dọn mẫu không được làm mất dấu này
    for (const [tu, den] of [['xong', 'dang_giao'], ['dang_giao', 'cho_giao'], ['cho_giao', 'huy']]) assert.equal((await m.quanTri.chuyen(don.id, tu, den, { lyDo: 'nhầm' })).ma, 200);
    // Người thật giao hộ một đơn mẫu rồi nộp tiền thì lần nộp đó là của dữ liệu mẫu
    const donMau = m.db.prepare("SELECT id, tong FROM don WHERE khoa_gui LIKE 'mau-thu-%' AND ngay = '2027-01-11' AND ca = 'toi'").get();
    await giaoXong(that, that, donMau.id);
    assert.equal((await nop(that.id, TOI_NAY, donMau.tong)).ma, 200);
    await lenDung(that, TOI_NAY, ['ca-kho', 'gia-do']);

    assert.equal((await m.xoa()).ma, 0);
    assert.deepEqual(m.db.prepare('SELECT nguoi_id, ca, da_nop FROM nop_tien').all().map((d) => ({ ...d })), [{ nguoi_id: that.id, ca: 'trua', da_nop: don.tong }]);
    const ghi = m.db.prepare("SELECT chi_tiet FROM nhat_ky WHERE viec = 'Nhận tiền nộp'").all().map((d) => d.chi_tiet);
    assert.deepEqual(ghi, [`Tuấn Anh, buổi trưa 11/01/2027: phải nộp ${don.tong}đ, đã nộp ${don.tong}đ`]);
    assert.deepEqual(m.db.prepare("SELECT mon_id FROM lich_mon WHERE ngay = '2027-01-11' AND ca = 'toi' ORDER BY mon_id").all().map((d) => d.mon_id), ['ca-kho', 'gia-do']);
    m.lanh();
  });

  test('đang có người dùng thật thì mau-thu không chịu chạy, kể cả khi bảo làm lại từ đầu', async (t) => {
    const may = await moMay();
    t.after(() => may.dong());
    const an = await taoNguoi(may, 'an@truong.edu.vn');
    assert.equal((await an.dat()).ma, 201);
    for (const them of [[], ['--them-toi'], ['--lam-lai']]) {
      const { ma, ra } = await chayLenh(may.duLieu, 'mau-thu', ...them);
      assert.equal(ma, 1, them.join());
      assert.match(ra, /tài khoản người dùng thật/);
    }
    assert.equal((await an.goi('GET', '/api/don')).than.don.length, 1);
  });

  test('--ca-tai-khoan từ chối khi chưa có quản trị thật, và không đụng vào gì', async (t) => {
    const m = await moMau(t);
    const dem = () => ['don', 'tai_khoan', 'khoan_chi', 'nop_tien', 'lich_mon', 'nhat_ky', 'phien'].map((b) => m.dem(b));
    const cu = dem();
    const tuChoi = async (vi) => {
      const r = await m.xoa('--ca-tai-khoan');
      assert.equal(r.ma, 1, vi);
      assert.match(r.ra, /Chưa có quản trị nào ngoài tài khoản thử/);
      assert.deepEqual([dem(), m.banChep()], [cu, []], vi);
    };
    await tuChoi('chỉ có quantri mẫu');
    m.db.exec("UPDATE tai_khoan SET vai_tro = 'quan_tri' WHERE email = 'sinhvien1@khayxanh.test'");
    await tuChoi('tài khoản thử được cấp quyền quản trị cũng sẽ bị xoá, nên không tính');
    m.db.prepare("UPDATE tai_khoan SET vai_tro = 'quan_tri', khoa = 1 WHERE id = ?").run(m.khach.id);
    await tuChoi('quản trị thật đang bị khoá thì không vào được');
  });

  test('--ca-tai-khoan chạy đúng khi đã có quản trị thật', async (t) => {
    const m = await moMau(t);
    const chu = m.tkGoogle('chu.web@gmail.com', 'Chủ Web', 'quan_tri', null);
    const { than: { don } } = await m.khach.dat({ ca: 'trua' });
    const [bep, ship, sv] = ['bep', 'ship', 'sinhvien1@khayxanh.test'].map(m.cuaMau);
    assert.equal((await giaoXong(bep, ship, don.id)).ma, 200);
    const truoc = m.docDon(don.id);
    const r = await m.xoa('--ca-tai-khoan');
    assert.equal(r.ma, 0, r.ra);
    // bep và ship đã làm đơn thật nên chỉ khoá lại, để đơn còn tên người giao. Các tài khoản thử khác xoá hẳn
    assert.deepEqual(m.db.prepare('SELECT email, khoa FROM tai_khoan ORDER BY email').all().map((d) => [d.email, d.khoa]), [['bep', 1], ['chu.web@gmail.com', 0], ['khach.that@gmail.com', 0], ['ship', 1]]);
    assert.deepEqual([m.dem('don'), m.docDon(don.id)], [1, truoc]);
    m.lanh();
    for (const ai of [bep, ship, sv, m.quanTri]) assert.equal((await ai.goi('GET', '/api/nv/buoi')).ma, 401, 'tài khoản thử bị thoát ngay');
    assert.equal((await chu.goi('GET', `/api/qt/don/${don.id}`)).than.don.nguoiGiao.ten, 'Tuấn Anh');
    assert.equal((await m.khach.goi('GET', '/api/don')).than.don.length, 1);
    // Chủ web lên món rồi bán tiếp được ngay
    await lenDung(chu, TOI_NAY, CO_BAN);
    assert.equal((await m.khach.dat({ ca: 'toi' })).ma, 201);
    const lai = await m.xoa('--ca-tai-khoan');
    assert.deepEqual([lai.ma, m.dem('don'), m.dem('tai_khoan')], [0, 2, 4], lai.ra);
  });
});
