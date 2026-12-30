// 預約規則：前端、示範版與伺服器共用同一份，避免三邊算法不同。
// 時間一律用「店家當地日期 + 當日第幾分鐘」表示，例如 2026-12-30 與 630（10:30）。

export const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && addDays(d, 0) === d;
export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return Number.isNaN(+t) ? '' : t.toISOString().slice(0, 10);
}
export const weekday = day => new Date(`${day}T00:00:00Z`).getUTCDay();
export function nowIn(tz, at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
export const minutesUntil = (day, s, now) =>
  (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${now.day}T00:00:00Z`)) / 60000 + s - now.min;

// 月曆畫面會用到的日期範圍（固定六週）
export const monthRange = day => { const first = `${day.slice(0, 7)}-01`, start = addDays(first, -weekday(first)); return [start, addDays(start, 41)]; };

export const STEP = 30;            // 每 30 分鐘一個可預約起點
export const HOLD_MINUTES = 15;    // 訂金未付時，時段保留多久
export const DEFAULT_MINUTES = 120; // 服務沒填時間時，先保留多久
export const minutesOf = service => service.duration || DEFAULT_MINUTES;
// 價格可以打字，例如「800起」：price 取第一個數字（算訂金與預估營收），price_text 留原文；純數字就不留原文
export function parsePrice(v) {
  const text = String(v ?? '').normalize('NFKC').trim(), n = text.match(/\d[\d,]*/)?.[0].replace(/,/g, '');
  return { price: n ? +n : 0, price_text: /^\d[\d,]*$/.test(text) ? '' : text };
}
export const LIVE = ['pending', 'confirmed', 'arrived', 'done']; // 會佔用時段的狀態
export const NEXT = {
  pending: ['confirmed', 'cancelled'], confirmed: ['arrived', 'no_show', 'cancelled'],
  arrived: ['done'], done: [], no_show: [], cancelled: [], expired: [],
};

// 當天才能標記到店，過了開始時間才能標記未到
export const nextFor = (b, now) => (NEXT[b.status] || []).filter(k =>
  k === 'arrived' ? b.day <= now.day : k === 'no_show' ? minutesUntil(b.day, b.s, now) <= 0 : true);

// 回傳 [{ s, staff: [id…] }]：每個起點有哪些美甲師有空
export function slotsFor({ staff, bookings, serviceId, staffId, duration, day, now, lead = 0, any = false, over = false }) {
  const found = new Map();
  for (const p of staff) {
    if (!p.active || (staffId && p.id !== staffId) || !p.service_ids.includes(serviceId)) continue;
    const shift = p.shifts[weekday(day)];
    if (!shift || p.off.includes(day)) continue;
    const busy = bookings.filter(b => b.staff_id === p.id && b.day === day && LIVE.includes(b.status));
    // 店家有指定時間就照那份清單，沒有就每半小時一個。over：true 指定的時間可以做到打烊後；'all' 打烊前開始都可以，上一位結束的時間也開放（不超過店家清單裡最晚的時間）
    const own = !any && p.starts?.length ? p.starts : null, grid = []; for (let s = shift[0]; s < shift[1]; s += STEP) grid.push(s);
    for (const s of new Set([...(own || grid), ...(over === 'all' ? busy.map(b => b.e).filter(e => !own || e <= Math.max(...own)) : [])])) {
      if (s < shift[0] || s >= shift[1] || (!any && over !== 'all' && !(own && over) && s + duration > shift[1])) continue;
      if (minutesUntil(day, s, now) < lead) continue;
      if (busy.some(b => s < b.e && s + duration > b.s)) continue;
      if (!found.has(s)) found.set(s, []);
      found.get(s).push(p.id);
    }
  }
  return [...found].sort((a, b) => a[0] - b[0]).map(([s, ids]) => ({ s, staff: ids }));
}

// 「不指定」時派給當天預約最少的人
export const pickStaff = (ids, bookings, day) => ids
  .map(id => [bookings.filter(b => b.staff_id === id && b.day === day && LIVE.includes(b.status)).length, id])
  .sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]?.[1];

// 訂金去向。美容定型化契約不得約定沒收已付費用，所以逾時取消或未到是「保留折抵」，不是沒收。
export function depositAfter(b, to, { by, freeHours, now }) {
  if (b.deposit_status === 'unpaid') return 'none';
  if (b.deposit_status !== 'paid' || !['cancelled', 'no_show'].includes(to)) return b.deposit_status;
  if (to === 'cancelled' && (by === 'shop' || minutesUntil(b.day, b.s, now) >= freeHours * 60)) return 'refund_due';
  return 'credit';
}
