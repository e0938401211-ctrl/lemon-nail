// 用 Firebase 存資料：所有裝置即時同步。權限由 firestore.rules 把關，這裡的檢查只是為了給出清楚的提示
import * as fb from './fb.js?v=4f9c3502';
import { slotsFor, pickStaff, minutesUntil, monthRange, nextFor, nowIn, addDays, STEP } from './core.js?v=4f9c3502';
import shopData from './shop-data.js?v=4f9c3502';

// 後台只輸入密碼，帳號固定是這個（不是真的信箱）；firestore.rules 也用它認店主
const OWNER = 'owner@lemon-nail.firebaseapp.com';
const weak = p => p.length < 8 || /^(.)\1+$/.test(p) || '01234567890123456789'.includes(p) || '98765432109876543210'.includes(p) || /^(password|qwertyui)/i.test(p);
const err = code => Object.assign(new Error(code), { code });
const same = e => (e.code && !/[/-]/.test(e.code) ? e : err({ 'permission-denied': 'state', 'auth/too-many-requests': 'rate', 'resource-exhausted': 'rate' }[e.code] || 'net'));
const phoneOf = v => { let p = String(v || '').replace(/[\s()-]/g, ''); if (/^\+8869\d{8}$/.test(p)) p = `0${p.slice(4)}`; if (!/^\+?\d{8,15}$/.test(p)) throw err('phone'); return p; };
// 占用時間以 10 分鐘為一格（20:40 這種時間才排得準）；舊版規則還沒換掉時沿用 30 分鐘
let tick = STEP, late = false; // late：新版規則允許做到打烊後
const steps = (s, e) => Array.from({ length: Math.ceil((e - s) / tick) }, (_, i) => s + i * tick);
const codeOf = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const byId = o => Object.values(o || {}).sort((a, b) => a.id - b.id);

export function makeFire(config) {
  const app = fb.initializeApp(config), auth = fb.getAuth(app), db = fb.getFirestore(app);
  const at = (c, id) => fb.doc(db, c, id);
  const live = { shop: null, styles: [], bookings: [], from: null, address: '', income: [], incomeErr: '', days: null }, listeners = new Set();
  let timer, stopBookings, owner = null;
  const changed = () => { clearTimeout(timer); timer = setTimeout(() => listeners.forEach(f => f()), 150); };
  const ready = new Promise(ok => { const stop = fb.onAuthStateChanged(auth, () => { stop(); ok(); }); });
  const first = (ref, use) => new Promise((ok, no) => { setTimeout(() => no(err('net')), 15000); fb.onSnapshot(ref, s => { use(s); ok(); changed(); }, no); }); // 連不上時 Firebase 會一直重試，15 秒後先告訴使用者
  let shopReady;
  const loadShop = () => (shopReady ||= Promise.all([
    fb.getDoc(at('meta', 'v3')).then(() => { late = true; }, () => { late = false; }),
    fb.getDoc(at('meta', 'v2')).then(() => { tick = 10; }, () => { tick = STEP; }),
    first(at('shop', 'main'), s => { live.shop = s.exists() ? s.data() : null; }),
    first(fb.collection(db, 'styles'), s => { const all = s.docs.map(d => d.data()); live.hero = all.find(x => x.id === 'hero')?.image || ''; live.styles = all.filter(x => x.id !== 'hero').sort((a, b) => a.id - b.id); }),
    document.body.dataset.view === 'admin' ? null : followDays().catch(() => {}),
  ]).catch(e => { shopReady = null; throw e; }));
  // 今天以後每天已被占用的時段（沒有客人資料），讓客人頁即時藏起約滿的日子與時間
  const followDays = () => first(fb.query(fb.collection(db, 'days'), fb.where('__name__', '>=', addDays(new Date().toISOString().slice(0, 10), -1))), s => { live.days = Object.fromEntries(s.docs.map(d => [d.id, d.data().busy])); });
  const now = () => nowIn(live.shop.tz);
  const isStaffUser = () => auth.currentUser && !auth.currentUser.isAnonymous;
  let joining;
  const visitor = async () => { await ready; if (!auth.currentUser) await (joining ||= fb.signInAnonymously(auth).finally(() => { joining = null; })); return auth.currentUser.uid; };
  const pub = () => { const { services, staff, address, ...shop } = live.shop; return { shop: { ...shop, id: 1, address: '', deposit: 0 }, services: byId(services), staff: byId(staff), styles: live.styles, hero: live.hero || '' }; };

  /* 時段：days/{日期_美甲師} 只記「哪些半小時已被占用」，不含任何客人資料 */
  const busyOf = d => (d.exists() ? d.data().busy : []);
  const shortest = () => byId(live.shop.services).filter(x => x.active).sort((a, b) => a.n - b.n)[0]?.id; // 還沒選服務時，用最短的服務算時間
  const taken = (id, day, busy, minus) => { const own = minus?.key === `${day}_${id}` ? minus.slots : []; return busy.filter(s => !own.includes(s)).map(s => ({ staff_id: id, day, s, e: s + (tick === 10 && s % 30 === 0 && !busy.includes(s - 10) && !busy.includes(s + 10) ? 30 : tick), status: 'confirmed' })); }; // 還沒換格式的舊預約，一格是 30 分鐘
  function dayOpen({ serviceId, staffId, day }, minus) { // 只用已經在手邊的資料，畫月曆時一次要問很多天
    const sv = live.shop.services[serviceId || shortest()], team = byId(live.shop.staff); if (!sv) return false;
    const busy = team.filter(p => p.active).flatMap(p => taken(p.id, day, live.days?.[`${day}_${p.id}`] || [], minus));
    return slotsFor({ staff: team, bookings: busy, serviceId: sv.id, staffId, duration: minus ? minus.e - minus.s : sv.n * STEP, over: late ? 'all' : tick === 10, day, now: now(), lead: live.shop.lead }).length > 0;
  }
  async function free({ serviceId = shortest(), staffId, day, shop }, minus) {
    const sv = live.shop.services[serviceId], team = byId(live.shop.staff); if (!sv) return { slots: [], busy: [] };
    const ids = team.filter(p => p.active && (!staffId || p.id === staffId)).map(p => p.id), busy = [];
    await Promise.all(ids.map(async id => { busy.push(...taken(id, day, busyOf(await fb.getDoc(at('days', `${day}_${id}`))), minus)); }));
    return { busy, slots: slotsFor({ staff: team, bookings: busy, serviceId, staffId, duration: minus ? minus.e - minus.s : sv.n * STEP, over: late ? 'all' : tick === 10, day, now: now(), lead: shop ? 0 : live.shop.lead, any: shop }) };
  }
  // 同一筆交易裡更新預約與占用時段，兩人同時按也只有一筆成功
  async function commit(id, change) {
    return fb.runTransaction(db, async tx => {
      const ref = at('bookings', id), snap = await tx.get(ref), old = snap.exists() ? snap.data() : null, next = change(old);
      const on = b => b && ['confirmed', 'arrived', 'done'].includes(b.status), was = on(old) ? old : null, will = on(next) ? next : null;
      const keys = [...new Set([was?.key, will?.key].filter(Boolean))], docs = [];
      if (!(was && will && was.key === will.key && was.slots.join() === will.slots.join())) for (const k of keys) docs.push([k, busyOf(await tx.get(at('days', k)))]);
      for (const [k, busy] of docs) {
        const base = busy.filter(s => !(was?.key === k && was.slots.includes(s))), add = will?.key === k ? will.slots : [];
        if (add.some(s => base.includes(s))) throw err('slot_taken');
        tx.set(at('days', k), { busy: [...base, ...add].sort((a, b) => a - b) }); tx.set(at('tickets', k), { id });
      }
      if (old) { const diff = Object.fromEntries(Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(old[k]))); tx.update(ref, { ...diff, updated: fb.serverTimestamp() }); } else tx.set(ref, { ...next, created: fb.serverTimestamp(), updated: fb.serverTimestamp() });
      return next;
    });
  }
  const view = b => ({ ...b, id: b.no, deposit: 0, deposit_status: 'none' });
  const idOf = (code, phone) => `${String(code).toUpperCase()}_${phoneOf(phone)}`;
  async function withAddress(b) { // 地址只給有有效預約的客人；讀不到也不影響預約
    if (!['confirmed', 'arrived'].includes(b.status)) return b;
    try { const uid = await visitor(); if (!isStaffUser()) await fb.setDoc(at('visitors', uid), { booking: idOf(b.code, b.phone) }); const a = await fb.getDoc(at('private', 'info')); return { ...b, address: a.exists() ? a.data().address : '' }; } catch { return b; }
  }
  async function create(q, shop) {
    const phone = phoneOf(q.phone), uid = await visitor(), sv = live.shop.services[q.serviceId], { slots, busy } = await free({ ...q, shop }), slot = slots.find(x => x.s === q.s);
    if (!slot && !shop) throw err('slot_taken');
    const seat = byId(live.shop.staff).find(p => p.active); if (!slot && !seat) throw err('hours_first'); // 店家可以自己打任何時間，撞到別人時 commit 會擋
    const staff_id = slot ? pickStaff(slot.staff, busy, q.day) : seat.id, e = q.s + sv.n * STEP, code = codeOf();
    return view(await commit(`${code}_${phone}`, old => { if (old) throw err('slot_taken'); return { no: Date.now(), code, phone, uid, name: q.name.slice(0, 60), note: (q.note || '').slice(0, 300), lang: q.lang === 'vi' ? 'vi' : 'zh', day: q.day, s: q.s, e, slots: steps(q.s, e), key: `${q.day}_${staff_id}`, staff_id, service_id: q.serviceId, style_id: q.styleId || null, price: sv.price, price_text: sv.price_text || '', status: 'confirmed' }; }));
  }
  /* 用手機查預約：phones/{手機}/items 只放日期、時間、服務。這支手機自己約的會記住代碼，才看得到地址、能改期和取消 */
  const seen = {}, MINE = 'lemon-mine';
  const kept = () => { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch { return []; } };
  const keep = b => { try { localStorage.setItem(MINE, JSON.stringify([{ code: b.code, phone: b.phone }, ...kept().filter(x => x.code !== b.code)].slice(0, 10))); } catch { /* 無痕模式存不了也沒關係 */ } };
  const card = b => ({ no: b.no, day: b.day, s: b.s, e: b.e, service_id: b.service_id, status: b.status, key: b.key });
  const share = b => fb.setDoc(fb.doc(db, 'phones', b.phone, 'items', String(b.no)), card(b)).catch(() => {}); // 失敗不影響預約，店家打開後台時會補上
  const upcoming = b => b.day >= now().day && ['confirmed', 'arrived'].includes(b.status);
  async function byPhone(input) {
    const phone = input ? phoneOf(input) : '', own = [];
    for (const x of kept().filter(k => !phone || k.phone === phone)) { try { const b = seen[x.code] = await read(x.code, x.phone); if (upcoming(b)) own.push(await withAddress(view(b))); } catch { /* 已不存在 */ } }
    let rest = [];
    if (phone) {
      try { rest = await new Promise((ok, no) => { const wait = setTimeout(() => no(err('net')), 15000), stop = fb.onSnapshot(fb.collection(db, 'phones', phone, 'items'), s => { clearTimeout(wait); setTimeout(() => stop()); ok(s.docs.map(d => d.data())); }, e => { clearTimeout(wait); no(e); }); }); } catch (e) { if (!own.length) throw e.code === 'permission-denied' ? err('lookup') : e; }
      rest = rest.filter(b => upcoming(b) && !own.some(o => o.no === b.no)).map(b => ({ ...b, id: b.no, lite: true, deposit: 0 }));
      if (!own.length && !rest.length) throw err('no_phone');
    }
    return [...own, ...rest].sort((a, b) => (a.day + String(a.s).padStart(4, '0') < b.day + String(b.s).padStart(4, '0') ? -1 : 1));
  }
  // 店家打開後台時，把查詢用的資料對齊：新的補上，過期或取消的刪掉
  let syncing = false;
  async function syncPhones() {
    if (syncing) return; syncing = true;
    let done = {}; try { done = JSON.parse(localStorage.getItem('lemon-sync')) || {}; } catch { /* 重新對一次 */ }
    const next = {};
    try {
      for (const b of live.bookings) {
        const on = upcoming(b), sig = on ? Object.values(card(b)).join('|') : 'x'; if (done[b.no] === sig) { next[b.no] = sig; continue; }
        const ref = fb.doc(db, 'phones', b.phone, 'items', String(b.no)); if (on) await fb.setDoc(ref, card(b)); else await fb.deleteDoc(ref); next[b.no] = sig;
      }
      localStorage.setItem('lemon-sync', JSON.stringify(next));
    } catch { /* 規則還沒更新時先略過，下次再試 */ } finally { syncing = false; }
  }
  async function moveTo(id, old, { day, s }, shop) {
    const { slots } = await free({ serviceId: old.service_id, staffId: old.staff_id, day, shop }, old); if (!shop && !slots.some(x => x.s === s)) throw err('slot_taken');
    await commit(id, b => { if (b?.status !== 'confirmed') throw err('state'); const e = s + b.e - b.s; return { ...b, day, s, e, slots: steps(s, e), key: `${day}_${b.staff_id}` }; });
  }
  const read = async (code, phone) => { const d = await fb.getDoc(at('bookings', idOf(code, phone))); if (!d.exists()) throw err('not_found'); return d.data(); };
  const mine = no => { const b = live.bookings.find(x => x.no === no); if (!b) throw err('state'); return [`${b.code}_${b.phone}`, b]; };

  /* 店家端 */
  async function asOwner() {
    await ready; if (!isStaffUser()) return false;
    const uid = auth.currentUser.uid; if (owner === uid) return true;
    if (auth.currentUser.email !== OWNER) { await fb.signOut(auth); throw err('password'); }
    if (!(await fb.getDoc(at('shop', 'main'))).exists()) { // 店主第一次登入時建立店家資料
      const map = l => Object.fromEntries(l.map(x => [x.id, x]));
      const services = map(shopData.services.map(x => service({ name_vi: '', note: '', price_text: '', ...x })));
      const { id, address, deposit, ...shop } = shopData.shop; await fb.setDoc(at('shop', 'main'), { ...shop, services, staff: map(shopData.staff.map(({ note, ...p }) => ({ name_vi: '', ...p }))) });
    }
    owner = uid; await first(at('private', 'info'), s => { live.address = s.exists() ? s.data().address : ''; }); return true;
  }
  /* 營收：每個月一份文件，只有店主讀得到 */
  let stopIncome;
  const followIncome = () => { if (stopIncome) return; stopIncome = fb.onSnapshot(fb.collection(db, 'owner'), s => { live.income = s.docs.flatMap(d => d.data().items || []); live.incomeErr = ''; changed(); }, e => { live.incomeErr = e.code === 'permission-denied' ? 'rules' : 'net'; changed(); }); };
  async function editIncome(day, change) {
    const m = day.slice(0, 7), ref = at('owner', `income-${m}`);
    try { await fb.runTransaction(db, async tx => { const s = await tx.get(ref); tx.set(ref, { m, items: change(s.exists() ? s.data().items : []) }); }); } catch (e) { throw e.code === 'permission-denied' ? err('rules') : e; }
    if (live.incomeErr) { stopIncome?.(); stopIncome = null; followIncome(); }
  }
  /* 預約表上填的實收金額：只存在營收（owner）裡，不寫進預約，因為客人讀得到自己的預約。一筆預約最多一個金額，amount 0 = 拿掉 */
  async function putPay(no, item) {
    const months = [...new Set([...live.income.filter(x => x.no === no).map(x => x.day.slice(0, 7)), ...(item ? [item.day.slice(0, 7)] : [])])]; if (!months.length) return;
    try {
      await fb.runTransaction(db, async tx => {
        const refs = months.map(m => at('owner', `income-${m}`)), got = []; for (const r of refs) got.push(await tx.get(r));
        got.forEach((s, i) => tx.set(refs[i], { m: months[i], items: [...(s.exists() ? s.data().items : []).filter(x => x.no !== no), ...(item && item.day.slice(0, 7) === months[i] ? [item] : [])] }));
      });
    } catch (e) { throw e.code === 'permission-denied' ? err('rules') : e; }
  }
  const setPay = async (no, amount) => { const [, b] = mine(no); await putPay(no, amount ? { id: `b${no}`, no, day: b.day, amount, note: b.name } : null); };
  // 預約改期，金額跟著換日期；取消或未到就不算
  const payNow = () => live.income.flatMap(x => { const b = x.no && live.bookings.find(k => k.no === x.no); return !b ? [x] : ['cancelled', 'no_show'].includes(b.status) ? [] : [{ ...x, day: b.day }]; });
  let tidying = false;
  async function tidyPay() {
    if (tidying) return; tidying = true;
    try { for (const x of live.income.filter(k => k.no)) { const b = live.bookings.find(k => k.no === x.no); if (!b) continue; if (['cancelled', 'no_show'].includes(b.status)) await putPay(x.no, null); else if (b.day !== x.day) await putPay(x.no, { ...x, day: b.day }); } } catch { /* 下次打開再整理 */ } finally { tidying = false; }
  }
  // 舊的預約原本每 30 分鐘記一格，換成 10 分鐘一格
  async function refine() {
    if (tick !== 10) return;
    for (const b of live.bookings) if (b.day >= now().day && ['confirmed', 'arrived'].includes(b.status) && b.slots.length * 10 !== b.e - b.s) await commit(`${b.code}_${b.phone}`, x => ({ ...x, slots: steps(x.s, x.e) })).catch(() => {});
  }
  const service = (x, reserve = live.shop?.reserve ?? shopData.shop.reserve) => ({ ...x, n: Math.ceil((x.duration || reserve) / STEP) }); // 沒填時間就用「每位客人預留時間」；n = 占用幾個半小時，權限規則會用到
  function follow(day) { // 只訂閱需要的日期範圍，翻到更早的月份才往前擴大
    const from = [monthRange(day)[0], addDays(now().day, -45)].sort()[0]; if (live.from && live.from <= from) return Promise.resolve();
    live.from = from; stopBookings?.();
    return new Promise((ok, no) => { stopBookings = fb.onSnapshot(fb.query(fb.collection(db, 'bookings'), fb.where('day', '>=', from)), s => { live.bookings = s.docs.map(d => d.data()); ok(); changed(); }, e => { live.from = null; no(e); }); });
  }
  // 每位客人預留多久：所有沒填時間的服務一起更新
  const setReserve = min => fb.updateDoc(shopRef, { reserve: min, ...Object.fromEntries(byId(live.shop.services).filter(x => !x.duration).map(x => [`services.${x.id}.n`, Math.ceil(min / STEP)])) });
  // 店家手動調整某一筆要保留到幾點；撞到下一位會被擋下
  async function setEnd(no, e) {
    const [id] = mine(no);
    try { await commit(id, b => { if (!['confirmed', 'arrived'].includes(b?.status) || e <= b.s || e > b.s + 720) throw err('state'); return { ...b, e, slots: steps(b.s, e) }; }); } catch (x) { throw x.code === 'slot_taken' ? err('overlap') : x; }
  }
  const shopRef = at('shop', 'main'), nextId = o => Math.max(0, ...Object.keys(o || {}).map(Number)) + 1;
  async function save(k, o) {
    if (k === 'shop') { const { name, tagline, tagline_vi, color, lead, address } = o; await fb.updateDoc(shopRef, { name, tagline, tagline_vi, color, lead }); return fb.setDoc(at('private', 'info'), { address: address || '' }); }
    if (k === 'hero') { if (o.image.length > 900000) throw err('bad'); return fb.setDoc(at('styles', 'hero'), { id: 'hero', image: o.image }); } // 首頁照片
    if (k === 'style') { if (o.image.length > 900000) throw err('bad'); const id = Date.now(); return fb.setDoc(at('styles', String(id)), { id, url: o.url || '', image: o.image }); }
    const col = k === 'staff' ? 'staff' : 'services', all = live.shop[col], old = all[o.id], id = old ? o.id : nextId(all);
    const base = k === 'staff' ? { name_vi: '', shifts: {}, off: [], service_ids: [] } : { name_vi: '', note: '', price_text: '', duration: null, price: 0 };
    const item = { ...base, ...old, ...o, id }; if (k === 'service') { if (old && old.name !== o.name) item.name_vi = ''; Object.assign(item, service(item)); }
    const patch = { [`${col}.${id}`]: item };
    if (k === 'service' && !old) byId(live.shop.staff).filter(p => p.active).forEach(p => { patch[`staff.${p.id}.service_ids`] = fb.arrayUnion(id); }); // 新服務預設每位在職美甲師都能做
    return fb.updateDoc(shopRef, patch);
  }
  async function remove(kind, id, force) {
    if (kind === 'hero') return fb.deleteDoc(at('styles', 'hero'));
    if (kind === 'style') return fb.deleteDoc(at('styles', String(id)));
    const open = live.bookings.filter(b => b[`${kind}_id`] === id && b.day >= now().day && ['confirmed', 'arrived'].includes(b.status));
    if (open.length && (!force || open.some(b => b.status === 'arrived'))) throw err('has_bookings');
    const col = kind === 'staff' ? 'staff' : 'services'; await fb.updateDoc(shopRef, { [`${col}.${id}.active`]: false });
    for (const b of open) await commit(`${b.code}_${b.phone}`, x => ({ ...x, status: 'cancelled' }));
    return fb.updateDoc(shopRef, { [`${col}.${id}.deleted`]: true });
  }
  const api = {
    load: async () => { if (document.body.dataset.view === 'admin') { await ready; if (!isStaffUser()) return null; } await loadShop(); if (!live.shop) { if (document.body.dataset.view === 'admin') return null; throw err('not_open'); } return pub(); },
    // 客人選服務時就先在背景登入，送出時比較快
    slots: async q => { if (q.serviceId && document.body.dataset.view !== 'admin') visitor().catch(() => {}); return (await free(q, q.skip && (seen[q.skip] || live.bookings.find(b => b.code === q.skip)))).slots; },
    heroPhoto: true, fine: () => tick === 10, late: () => late,
    dayOpen: q => dayOpen(q, seen[q.skip] || null),
    book: async q => { const b = await create(q, false); seen[b.code] = b; keep(b); share(b); return withAddress(b); }, pay: async b => b,
    find: async (code, phone) => { seen[code] = await read(code, phone); return withAddress(view(seen[code])); },
    cancel: async (code, phone) => { const b = await commit(idOf(code, phone), x => { if (x?.status !== 'confirmed' || minutesUntil(x.day, x.s, now()) <= 0) throw err('state'); return { ...x, status: 'cancelled' }; }); share(b); return view(b); }, byPhone,
    move: async (code, phone, q) => { await moveTo(idOf(code, phone), await read(code, phone), q, false); share(await read(code, phone)); },
    admin: async day => {
      if (!await asOwner()) return null; await loadShop(); if (!live.shop.reserve) await setReserve(shopData.shop.reserve); await follow(day); followIncome(); await refine(); syncPhones(); tidyPay();
      const [a, z] = monthRange(day), all = live.bookings.map(view).sort((x, y) => x.s - y.s), p = pub();
      return { ...p, shop: { ...p.shop, address: live.address }, bookings: all.filter(b => b.day === day), month: all.filter(b => b.day >= a && b.day <= z), todo: [], tomorrow: all.filter(b => b.day === addDays(now().day, 1) && b.status === 'confirmed'), income: payNow(), incomeErr: live.incomeErr };
    },
    login: async (_, password) => { if (weak(password)) throw err('weak'); await ready; try { await fb.signInWithEmailAndPassword(auth, OWNER, password); } catch (e) { throw /too-many|network/.test(e.code) ? e : err('password'); } },
    addIncome: ({ day, amount, note }) => editIncome(day, l => [...l, { id: `${Date.now()}${codeOf()}`, day, amount, note }]), setPay, delIncome: ({ id, day, no }) => no ? putPay(no, null) : editIncome(day, l => l.filter(x => x.id !== id)),
    logout: async () => { stopBookings?.(); stopIncome?.(); stopIncome = null; live.income = []; live.from = owner = null; live.bookings = []; await fb.signOut(auth); },
    // 記下提醒的是哪一天，客人改期後就會重新變成未提醒
    remind: async no => { const [id, b] = mine(no); await fb.updateDoc(at('bookings', id), { reminded: b.day }); },
    setReserve, setEnd,
    status: async (no, to) => { const [id] = mine(no); await commit(id, b => { if (!nextFor(b, now()).includes(to)) throw err('state'); return { ...b, status: to }; }); },
    adminMove: async (no, q) => moveTo(...mine(no), q, true), adminBook: q => create(q, true), save, remove, deposit: async () => {}, hide: async () => {},
  };
  for (const k of Object.keys(api)) { if (['dayOpen', 'fine', 'late', 'heroPhoto'].includes(k)) continue; const f = api[k]; api[k] = async (...a) => { try { return await f(...a); } catch (e) { if (!e.code || /[/-]/.test(e.code)) console.error(k, e.code, e.message); throw same(e); } }; }
  return Object.assign(api, { split: true, hours: true, live: true, noSignup: true, passwordOnly: true, noDeposit: true, watch: f => listeners.add(f) });
}
