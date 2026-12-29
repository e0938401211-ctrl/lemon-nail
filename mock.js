// 示範資料，只存在這個頁面的記憶體裡
import { slotsFor, pickStaff, depositAfter, nowIn, addDays, weekday, nextFor, minutesUntil, minutesOf, monthRange } from './core.js?v=b0c694a5';
const err = code => Object.assign(new Error(code), { code });
const copy = x => JSON.parse(JSON.stringify(x));
const week = (days, a, b) => Object.fromEntries(days.map(d => [d, [a, b]]));
function seed() {
  const day = nowIn('Asia/Taipei').day, all = [1, 2, 3, 4, 5, 6];
  const db = {
    shop: { id: 1, slug: 'lemon', name: 'Lemon Nail Art', tagline: '越南手繪美甲。選好款式和美甲師，線上就能約時間。', tagline_vi: 'Nail vẽ tay phong cách Việt. Chọn mẫu, chọn thợ và đặt giờ ngay trên mạng.', address: '', color: '#ffd72e', tz: 'Asia/Taipei', deposit: 300, free_hours: 24, lead: 60 },
    services: [['手部光療單色', 'Sơn gel tay một màu', 90, 900], ['貓眼或漸層', 'Gel mắt mèo hoặc ombre', 120, 1200], ['手繪設計款', 'Vẽ tay theo mẫu', 150, 1800], ['延甲', 'Nối móng', 180, 2200], ['足部光療單色', 'Sơn gel chân một màu', 90, 1200], ['卸甲與保養', 'Tháo gel và chăm sóc móng', 60, 500]].map(([name, name_vi, duration, price], i) => ({ id: i + 1, name, name_vi, duration, price, active: true })),
    staff: [
      { id: 1, name: '阿梅', name_vi: 'Mai', active: true, service_ids: all, shifts: week([0, 2, 3, 4, 5, 6], 660, 1200), off: [] },
      { id: 2, name: '小玲', name_vi: 'Linh', active: true, service_ids: [1, 2, 3, 5, 6], shifts: week([1, 2, 4, 5, 6, 0], 720, 1260), off: [] },
      { id: 3, name: '小草', name_vi: 'Thảo', active: true, service_ids: [1, 5, 6], shifts: week([1, 2, 3, 4, 6], 600, 1080), off: [] }],
    styles: [
      ['檸檬手繪', 'Chanh vẽ tay', 3, ['#ffffff', '#ffd21f'], ['lemon', 'slice', 'lemon', 'check']], ['青花筆觸', 'Hoa văn gốm lam', 3, ['#ffffff', '#2456b8'], ['brush', 'solid', 'brush', 'french']],
      ['粉色貓眼', 'Mắt mèo hồng', 2, ['#d9698d', '#ffe3ee'], ['cat', 'cat', 'cat', 'cat']], ['黃花小品', 'Hoa mai vàng', 3, ['#e8607f', '#ffd21f'], ['flower', 'solid', 'flower', 'dots']],
      ['奶油漸層', 'Ombre kem sữa', 2, ['#f6d9c9', '#ffffff'], ['ombre', 'ombre', 'ombre', 'ombre']], ['經典法式', 'French cổ điển', 1, ['#f4cfc4', '#ffffff'], ['french', 'french', 'french', 'french']],
      ['酒紅單色', 'Đỏ rượu vang', 1, ['#8d1f3a', '#ffffff'], ['solid', 'solid', 'solid', 'solid']], ['薄荷格紋', 'Ca rô bạc hà', 3, ['#dff2e6', '#3f8f6b'], ['check', 'french', 'check', 'dots']],
    ].map(([name, name_vi, service_id, c, n], i) => ({ id: i + 1, name, name_vi, service_id, art: { c, n }, image: null })), bookings: [], seq: 20,
  };
  const plan = [[1, 660, 3, 1, '王小姐'], [1, 840, 2, 3, 'Ngọc'], [1, 1020, 3, 2, '陳小姐'], [2, 720, 1, 6, '林小姐'], [2, 870, 3, 4, 'Hương'], [2, 1080, 2, 5, '張小姐'], [3, 630, 6, null, 'Trang'], [3, 750, 5, null, '李小姐'], [3, 930, 1, 7, '黃小姐']];
  const n = nowIn('Asia/Taipei');
  for (let d = -1; d < 6; d++) plan.forEach(([staff_id, s, service_id, style_id, name], i) => {
    const D = addDays(day, d), p = db.staff[staff_id - 1], sh = p.shifts[weekday(D)], sv = db.services[service_id - 1], e = s + sv.duration;
    if (!sh || s < sh[0] || e > sh[1] || (d > 0 && (i + d) % 3 === 0) || (d > 3 && i % 2)) return;
    const st = minutesUntil(D, e, n) <= 0 ? 'done' : minutesUntil(D, s, n) <= 0 ? 'arrived' : 'confirmed';
    db.bookings.push({ id: ++db.seq, code: `DEMO${db.seq}`, day: D, s, e, status: st, staff_id, service_id, style_id, price: sv.price, deposit: 300, deposit_status: 'paid', name, phone: `0900000${String(i).padStart(3, '0')}`, note: i === 1 ? '需要先卸甲' : '' });
  });
  const y = addDays(day, -1);
  db.bookings.push({ id: ++db.seq, code: 'DEMOCR', day: y, s: 600, e: 690, status: 'no_show', staff_id: 3, service_id: 1, style_id: null, price: 900, deposit: 300, deposit_status: 'credit', name: '吳小姐', phone: '0900000101', note: '' });
  db.bookings.push({ id: ++db.seq, code: 'DEMORF', day: addDays(day, 3), s: 1020, e: 1110, status: 'cancelled', staff_id: 2, service_id: 1, style_id: null, price: 900, deposit: 300, deposit_status: 'refund_due', name: 'Lan', phone: '0900000102', note: '' });
  return db;
}
export function makeMock(saved) {
  const db = saved || seed(), now = () => nowIn(db.shop.tz);
  const slots = ({ serviceId, staffId, day, skip, shop }) => slotsFor({ staff: db.staff, bookings: db.bookings.filter(b => b.code !== skip), serviceId, staffId, duration: minutesOf(db.services.find(x => x.id === serviceId)), day, now: now(), lead: shop ? 0 : db.shop.lead });
  const get = (code, phone) => { const b = db.bookings.find(x => x.code === code && x.phone.replace(/\D/g, '') === phone.replace(/\D/g, '')); if (!b) throw err('not_found'); return b; };
  const byId = id => db.bookings.find(x => x.id === id);
  const change = (b, to, by) => { if (!nextFor(b, now()).includes(to)) throw err('state'); b.deposit_status = depositAfter(b, to, { by, freeHours: db.shop.free_hours, now: now() }); if (to === 'confirmed') b.deposit = 0; b.status = to; return copy(b); };
  const book = (q, shop) => {
    if (!/^\+?\d{8,15}$/.test(q.phone.replace(/[\s-]/g, ''))) throw err('phone');
    const slot = slots({ ...q, shop }).find(x => x.s === q.s); if (!slot) throw err('slot_taken');
    const sv = db.services.find(x => x.id === q.serviceId), dep = shop ? 0 : Math.min(db.shop.deposit, sv.price);
    const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');
    const b = { id: ++db.seq, code, day: q.day, s: q.s, e: q.s + minutesOf(sv), status: dep ? 'pending' : 'confirmed', staff_id: pickStaff(slot.staff, db.bookings, q.day), service_id: sv.id, style_id: q.styleId, price: sv.price, price_text: sv.price_text || '', deposit: dep, deposit_status: dep ? 'unpaid' : 'none', name: q.name, phone: q.phone, note: q.note };
    db.bookings.push(b); return copy(b);
  };
  const move = (b, { day, s }, shop) => { if (!slots({ serviceId: b.service_id, staffId: b.staff_id, day, skip: b.code, shop }).some(x => x.s === s)) throw err('slot_taken'); b.e = s + b.e - b.s; b.s = s; b.day = day; };
  return {
    demo: true, dump: () => copy(db),
    load: async () => copy({ shop: db.shop, services: db.services, staff: db.staff, styles: db.styles }),
    slots: async q => slots(q), book: async q => book(q), pay: async ({ code, phone }) => { const b = get(code, phone); b.status = 'confirmed'; b.deposit_status = 'paid'; return copy(b); },
    find: async (c, p) => copy(get(c, p)), cancel: async (c, p) => change(get(c, p), 'cancelled', 'customer'), move: async (c, p, q) => move(get(c, p), q),
    admin: async day => copy({ shop: db.shop, services: db.services, staff: db.staff, styles: db.styles, bookings: db.bookings.filter(b => b.day === day), month: db.bookings.filter(b => b.day >= monthRange(day)[0] && b.day <= monthRange(day)[1]).sort((a, b) => a.s - b.s), todo: db.bookings.filter(b => !b.todo_hidden && ['refund_due', 'credit'].includes(b.deposit_status)) }),
    status: async (id, to) => change(byId(id), to, 'shop'), deposit: async (id, to) => { byId(id).deposit_status = to; }, adminMove: async (id, q) => move(byId(id), q, true), adminBook: async q => book(q, true),
    save: async (k, o) => { if (k === 'shop') return Object.assign(db.shop, o); const l = db[{ staff: 'staff', service: 'services', style: 'styles' }[k]], x = l.find(i => i.id === o.id); if (x) { if (k === 'service' && x.name !== o.name) x.name_vi = ''; Object.assign(x, o); } else l.push({ ...o, id: ++db.seq }); },
    hide: async ids => { db.bookings.forEach(b => { if (ids.includes(b.id)) b.todo_hidden = true; }); }, clear: async () => { db.bookings = []; },
    remove: async (kind, id, force) => {
      if (kind !== 'style') {
        const open = db.bookings.filter(b => b[`${kind}_id`] === id && b.day >= now().day && ['pending', 'confirmed', 'arrived'].includes(b.status));
        if (open.length && (!force || open.some(b => b.status === 'arrived'))) throw err('has_bookings');
        db.bookings = db.bookings.filter(b => !(open.includes(b) && b.code.startsWith('DEMO'))); // 內建的假預約直接移除，不列入待退訂金
        open.filter(b => !b.code.startsWith('DEMO')).forEach(b => change(b, 'cancelled', 'shop'));
        Object.assign(db[kind === 'staff' ? 'staff' : 'services'].find(x => x.id === id), { active: false, deleted: true }); return;
      }
      db.styles = db.styles.filter(x => x.id !== id); db.bookings.forEach(b => { if (b.style_id === id) b.style_id = null; }); },
  };
}
