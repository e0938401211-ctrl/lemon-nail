import { hm, isDay, addDays, weekday, nowIn, minutesUntil, nextFor, LIVE, DEFAULT_MINUTES, parsePrice } from './core.js?v=4f9c3502';
import { makeT } from './i18n.js?v=4f9c3502';
import { heroArt } from './art.js?v=4f9c3502';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const $ = q => document.querySelector(q);
const COLORS = ['#ffd72e', '#ffe98a', '#fff0d9', '#f3b48f', '#ffa38f', '#ff9ebb', '#ffb8c9', '#fbdde6', '#e3b5f0', '#cdbcf7', '#b9cdf6', '#9fd8f5', '#8fe0dc', '#a9dcc3', '#cbe58e', '#e2d3bf', '#dcdcdc'];
const mix = (...c) => `linear-gradient(120deg, ${c.join(', ')})`;
const BLENDS = [mix('#ffb3ba', '#ffdfa8', '#fdfbb0', '#b9f3c4', '#b3dcff', '#dcc0ff'), mix('#ffd1e8', '#d9c8ff', '#bfe3ff'), mix('#ffd72e', '#ffa38f', '#ff9ebb'), mix('#ff9ebb', '#cdbcf7'), mix('#9fd8f5', '#a9dcc3', '#fff0a8'), mix('#a9dcc3', '#cbe58e', '#ffe98a'), mix('#ffd6c2', '#ffb8c9', '#fbdde6'), mix('#cfd9ff', '#f3e3ff', '#ffe3ef')];
// 自己挑的顏色太深時會調淺，上面的深色字才看得清楚
function readable(hex) {
  const lin = v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), lum = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
  let c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); while (lum(c) < .36) c = c.map(v => Math.min(255, Math.ceil(v + (255 - v) * .08))); return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

// api 由 mock.js（示範）或 http.js（正式）提供，畫面程式碼完全相同
export async function start(api, saved) {
  const S = { lang: 'zh', view: 'book', menu: 'schedule', sel: {}, form: {}, slots: [], ...saved };
  let t = makeT(S.lang), shop, data = { services: [], staff: [], styles: [] }, A = null, dlg = null;
  const now = () => nowIn(shop?.tz || 'Asia/Taipei');
  const nt = n => `NT$${Number(n).toLocaleString('en-US')}`;
  const cost = x => (x?.price_text ? `${/^\d/.test(x.price_text) ? 'NT$' : ''}${esc(x.price_text)}` : x?.price ? nt(x.price) : ''); // 服務或預約的價格文字
  const svc = id => (A || data).services.find(x => x.id === id) || data.services.find(x => x.id === id);
  const per = id => (A || data).staff.find(x => x.id === id) || data.staff.find(x => x.id === id);
  const sty = id => (A || data).styles.find(x => x.id === id) || data.styles.find(x => x.id === id);
  const dayText = d => (S.lang === 'vi' ? `${t.wd(weekday(d))} ${+d.slice(8)}/${+d.slice(5, 7)}` : `${+d.slice(5, 7)}/${+d.slice(8)}（${t.wd(weekday(d))}）`);
  const reserve = () => (A?.shop || shop)?.reserve || DEFAULT_MINUTES; // 服務沒填時間時，每位客人先保留多久
  const dur = m => [Math.floor(m / 60) && t('hr', { n: Math.floor(m / 60) }), m % 60 && `${m % 60} ${t('mins')}`].filter(Boolean).join(' ');
  const he = m => (m > 1440 ? hm(m - 1440) : hm(m)); // 做到半夜以後，顯示隔天的時間
  const when = b => `${dayText(b.day)} ${hm(b.s)}${svc(b.service_id)?.duration || S.view === 'admin' ? `–${he(b.e)}` : ''}`; // 沒填時間的服務不顯示結束時間
  const btn = (a, v, label, c = '', extra = '') => `<button type="button" class="${c}" data-a="${a}" data-v="${esc(v)}" ${extra}>${label}</button>`;
  const on = x => `aria-pressed="${!!x}"`;
  const field = (id, label, val, attr = '') => `<label for="${id}">${label}<input id="${id}" name="${id}" value="${esc(val)}" ${attr}></label>`;
  // IG 連結：只接受 instagram 網址或 @帳號，其他一律不當成連結
  const igUrl = v => { v = String(v || '').trim(); if (!v) return ''; if (/^@?[\w.]{1,30}$/.test(v) && !/instagram\.com$/i.test(v)) return `https://www.instagram.com/${v.replace('@', '')}/`; try { const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return /(^|\.)(instagram\.com|instagr\.am)$/i.test(u.hostname) ? `https://${u.hostname}${u.pathname}` : null; } catch { return null; } };
  const ad = x => { const u = igUrl(x.url), img = x.image ? `<img src="${esc(x.image)}" alt="${esc((A?.shop || shop).name)}" loading="lazy">` : ''; return u ? `<a class="ad" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${img}<span>${t('seeIG')}</span></a>` : `<div class="ad">${img}</div>`; };
  const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); };
  const errText = e => t(`e_${e.code || 'net'}`, { x: e.x });
  const fail = (code, x) => Object.assign(new Error(code), { code, x });

  /* ---------- 客人端 ---------- */
  const active = () => data.services.filter(x => x.active);
  // 月曆：固定六週，月底也看得到下個月初；過去與 90 天後不能選
  const months = {};
  const calendar = (cur, a, open = () => true) => {
    const today = now().day, last = addDays(today, 90), m = months[a] || cur.slice(0, 7), first = `${m}-01`, start = addDays(first, -weekday(first));
    const shift = n => addDays(first, n < 0 ? -1 : 31).slice(0, 7), nav = (n, label, off) => btn('cmonth', `${a}:${shift(n)}`, label, 'sw', `aria-label="${t(n < 0 ? 'prevM' : 'nextM')}" ${off ? 'disabled' : ''}`);
    return `<div class="month"><div class="row sp">${nav(-1, '←', m <= today.slice(0, 7))}<b aria-live="polite">${t('ym', { y: m.slice(0, 4), m: +m.slice(5) })}</b>${nav(1, '→', m >= last.slice(0, 7))}</div>
      <div class="wks">${[0, 1, 2, 3, 4, 5, 6].map(d => `<span>${t.wd(d)}</span>`).join('')}${Array.from({ length: 42 }, (_, k) => addDays(start, k)).map(d =>
      btn(a, d, d.slice(0, 7) === m ? +d.slice(8) : `${S.lang === 'vi' ? `${+d.slice(8)}/${+d.slice(5, 7)}` : `${+d.slice(5, 7)}/${+d.slice(8)}`}`, `day${d.slice(0, 7) === m ? '' : ' out'}${d === today ? ' today' : ''}`, `${on(d === cur)} aria-label="${dayText(d)}" ${d < today || d > last || !open(d) ? 'disabled' : ''}`)).join('')}</div></div>`;
  };
  const times = (slots, cur, a) => slots.length ? `<div class="times">${slots.map(x => btn(a, x.s, hm(x.s), '', on(x.s === cur))).join('')}</div>` : `<p class="soft">${t(api.hours ? 'noSlotsDay' : 'noSlots')}</p>`;

  const hoursOf = d => { const p = api.hours && data.staff.find(x => x.active), h = p && !p.off.includes(d) && p.shifts[weekday(d)]; return h ? `<p style="margin-bottom:10px"><b>${dayText(d)}</b> <span class="soft">${t('mHours')} ${hm(h[0])}–${hm(h[1])}</span></p>` : ''; };

  function bookView() {
    const ads = data.styles.filter(x => x.image).reverse(); // 新的排前面
    const s = S.sel, sv = svc(s.service), dep = sv ? Math.min(shop.deposit, sv.price) : 0;
    return `<div class="hero"><div class="wrap"><div><h1>${esc(shop.name)}</h1><p>${esc((S.lang === 'vi' && shop.tagline_vi) || shop.tagline)}</p>${btn('jump', 'book', t('bookNow'), 'go')}</div>${data.hero ? `<img src="${esc(data.hero)}" alt="${esc(shop.name)}">` : heroArt()}</div></div>
    ${ads.length ? `<section><div class="wrap"><h2>${t('news')}</h2><div class="styles">${ads.map(ad).join('')}</div></div></section>` : ''}
    <section class="book" id="book"><div class="wrap cols"><div class="steps">
      <div><h2>${t('pickService')}</h2><div class="svc">${active().map(x => btn('service', x.id, `<span>${esc(t.nm(x))}${x.duration ? `<small>${dur(x.duration)}</small>` : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span><b>${cost(x)}</b>`, 'opt', on(s.service === x.id))).join('')}</div></div>
      ${solo() ? '' : `<div><h2>${t('pickTech')}</h2><div class="row">${btn('staff', '', t('anyTech'), '', on(!s.staff))}${data.staff.filter(p => p.active && (!s.service || p.service_ids.includes(s.service))).map(p => btn('staff', p.id, esc(t.nm(p)), '', on(s.staff === p.id))).join('')}</div></div>`}
      <div><h2>${t('pickTime')}</h2>${api.dayOpen ? `<p class="soft">${t('openOnly')}</p>` : ''}${calendar(s.day, 'day', d => !api.dayOpen || api.dayOpen({ serviceId: s.service, staffId: s.staff, day: d }))}${sv || api.dayOpen ? `${hoursOf(s.day)}${times(S.slots, s.s, 'time')}` : `<p class="soft">${t('e_required', { x: t('service') })}</p>`}</div>
      <div><h2>${t('yourInfo')}</h2><div class="form">${field('f-name', t('igName'), S.form['f-name'], `autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" placeholder="${t('igNamePh')}"`)}${field('f-phone', t('phone'), S.form['f-phone'], 'type="tel" autocomplete="tel" maxlength="20"')}<label class="full" for="f-note">${t('note')}<textarea id="f-note" rows="2" maxlength="300" placeholder="${t('notePh')}">${esc(S.form['f-note'])}</textarea></label></div></div>
    </div><aside class="sum"><h2>${t('summary')}</h2><dl>
      <dt>${t('service')}</dt><dd>${sv ? esc(t.nm(sv)) : t('notPicked')}</dd>
      ${solo() ? '' : `<dt>${t('tech')}</dt><dd>${s.staff ? esc(t.nm(per(s.staff))) : t('anyTech')}</dd>`}<dt>${t('time')}</dt><dd>${s.s != null ? `${dayText(s.day)} ${hm(s.s)}` : t('notPicked')}</dd></dl>
      ${sv && (cost(sv) || dep) ? `<hr><dl><dt>${t('price')}</dt><dd>${cost(sv)}</dd>${dep ? `<dt>${t('deposit')}</dt><dd>${nt(dep)}</dd><dt>${t('rest')}</dt><dd>${sv.price_text ? t('restVar') : nt(sv.price - dep)}</dd>` : ''}</dl>` : ''}
      ${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}${btn('submit', '', t(dep ? 'submitDep' : 'submit'), 'go', S.busy ? 'disabled' : '')}
      ${shop.deposit ? `<p class="soft">${t('rule', { h: shop.free_hours })}</p>` : ''}</aside></div></section>`;
  }
  const solo = () => data.staff.filter(p => p.active).length <= 1; // 只有一位美甲師時，客人不必選
  const facts = b => `<dl><dt>${t('time')}</dt><dd>${when(b)}</dd><dt>${t('service')}</dt><dd>${esc(t.nm(svc(b.service_id)))}</dd>${b.style_id && sty(b.style_id) ? `<dt>${t('style')}</dt><dd>${esc(t.nm(sty(b.style_id)))}</dd>` : ''}${api.hours || (solo() && S.view !== 'admin') ? '' : `<dt>${t('tech')}</dt><dd>${esc(t.nm(per(b.staff_id)))}</dd>`}${b.address ? `<dt>${t('address')}</dt><dd>${esc(b.address)}</dd>` : ''}${cost(b) ? `<dt>${t('price')}</dt><dd>${cost(b)}</dd>` : ''}${b.deposit ? `<dt>${t('d_' + b.deposit_status)}</dt><dd>${nt(b.deposit)}</dd>` : ''}</dl>`;
  // 只用手機查詢；這支手機自己約的可以改期、取消，別支手機查到的只看得到時間和服務
  // 加到行事曆：iPhone 用行事曆檔（內建前一天提醒）；其他用 Google 日曆，它不能指定提醒時間，所以直接記在前一天同一時間
  const stamp = (day, m) => `${day.replaceAll('-', '')}T${hm(m).replace(':', '')}00`;
  function addToCalendar(b) {
    const name = shop.name, title = t('calTitle', { n: name });
    if (isIOS) {
      const safe = v => String(v).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'), utc = (day, m) => new Date(Date.parse(`${day}T00:00:00Z`) + (m - 480) * 60000).toISOString().replace(/[-:]|\.\d+/g, '');
      const alarm = v => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(title)}`, `TRIGGER:${v}`, 'END:VALARM'];
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lemon Nail Art//Booking//ZH', 'BEGIN:VEVENT', `UID:${b.id}@lemon-nail`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${utc(b.day, b.s)}`, `DTEND:${utc(b.day, b.e)}`, `SUMMARY:${safe(title)}`, ...(b.address ? [`LOCATION:${safe(b.address)}`] : []), ...alarm('-P1D'), ...alarm('-PT2H'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })); a.href = u; a.download = 'lemon-nail.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return;
    }
    const eve = minutesUntil(b.day, b.s, now()) > 1440, day = eve ? addDays(b.day, -1) : b.day;
    const q = new URLSearchParams({ action: 'TEMPLATE', text: eve ? t('calEve', { h: hm(b.s), n: name }) : title, dates: `${stamp(day, b.s)}/${stamp(day, Math.min(b.s + 30, 1439))}`, ctz: shop.tz || 'Asia/Taipei', details: `${dayText(b.day)} ${hm(b.s)} ${name}\n${location.origin}${location.pathname}#mine` });
    window.open(`https://calendar.google.com/calendar/render?${q}`, '_blank', 'noopener');
  }
  const calBtn = v => (api.byPhone ? btn('cal', v, t('calAdd')) : '');
  function phoneView() {
    const list = S.list || [], live = b => ['pending', 'confirmed'].includes(b.status) && minutesUntil(b.day, b.s, now()) > 0;
    return `<section><div class="wrap"><div class="mine steps"><div><h2>${t('findTitle')}</h2><div class="form">${field('q-phone', t('phone'), S.form['q-phone'], 'type="tel" autocomplete="tel" maxlength="20"')}<div style="align-self:end">${btn('find', '', t('find'), 'go')}</div></div></div>
    ${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}${list.map((b, i) => `<div class="card"><div class="row sp"><span class="big">${dayText(b.day)} ${hm(b.s)}</span><b>${t('s_' + b.status)}</b></div>${facts(b)}
      ${b.lite ? `<p class="soft">${t('liteTip')}</p>` : live(b) ? `<div class="row">${calBtn(i)}${btn('moveOpen', i, t('move'))}${btn('cancelAsk', i, t('cancel'), 'warn')}</div>` : ''}</div>`).join('')}</div></div></section>`;
  }
  function mineView() {
    if (api.byPhone) return phoneView();
    const b = S.found, live = b && ['pending', 'confirmed'].includes(b.status) && minutesUntil(b.day, b.s, now()) > 0;
    return `<section><div class="wrap"><div class="mine steps"><div><h2>${t('findTitle')}</h2><div class="form">${field('q-code', t('code'), S.form['q-code'], 'autocapitalize="characters" autocomplete="off" maxlength="8"')}${field('q-phone', t('phone'), S.form['q-phone'], 'type="tel" autocomplete="tel" maxlength="20"')}${btn('find', '', t('find'), 'go')}</div></div>
    ${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}${b ? `<div class="card"><div class="row sp"><span class="big">${esc(b.code)}</span><b>${t('s_' + b.status)}</b></div>${facts(b)}
      ${live ? `<div class="row">${b.status === 'pending' ? btn('payOpen', '', t('payBtn'), 'go') : ''}${btn('moveOpen', '', t('move'))}${btn('cancelAsk', '', t('cancel'), 'warn')}</div>` : ''}</div>` : ''}</div></div></section>`;
  }

  /* ---------- 店家端 ---------- */
  const PX = 1.2; // 每分鐘幾個像素（72px = 1 小時）
  const todoBox = () => `${A.todo.length ? `<div class="todo"><div class="row sp"><b>${t('todo')}（${A.todo.length}）</b>${btn('hideAsk', '', t('delAll'), 'warn')}</div><div class="list">${A.todo.map(b => `<div class="row sp"><span>${esc(b.name)} · ${dayText(b.day)} · ${nt(b.deposit)} · ${t('d_' + b.deposit_status)}</span><span class="row">${b.deposit_status === 'refund_due' ? btn('dep', `${b.id}:refunded`, t('markRefunded')) : btn('dep', `${b.id}:used`, t('markUsed')) + btn('dep', `${b.id}:refund_due`, t('toRefund'))}${btn('hideAsk', b.id, t('delete'), 'warn')}</span></div>`).join('')}</div></div>` : ''}`;
  const clearBox = () => `${api.clear ? `<div style="margin-top:20px">${btn('clearAsk', '', t('clearBtn'), 'warn')}</div>` : ''}`;
  const payOf = b => A.income?.find(x => x.no === b.id);
  // 每筆預約的實收金額，只有店家看得到，會自動算進營收
  const payBox = list => (!api.setPay || !list.length ? '' : `<div class="pays"><b>${t('payTitle')}</b><p class="soft">${t('payTip')}</p>${list.map(b => { const v = payOf(b)?.amount; return `<form class="row" data-save="pay" data-id="${b.id}"><span>${hm(b.s)} · ${esc(b.name)}</span><input id="pay-${b.id}" data-f="amount" value="${v ?? ''}" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="${t('payPh')}" aria-label="${hm(b.s)} ${esc(b.name)} ${t('amount')}"><button class="go">${t('save')}</button></form>`; }).join('')}</div>`);
  const kpi = live => `<div class="row kpi"><span><b>${live.length}</b>${t('booked')}</span><span><b>${nt(api.setPay ? live.reduce((x, b) => x + (payOf(b)?.amount || 0), 0) : live.reduce((x, b) => x + b.price, 0))}</b>${t(api.setPay ? 'mIncome' : 'expected')}</span>${btn('walkOpen', '', t('addWalk'), 'go')}</div>`;
  /* ---------- 前一天提醒 ---------- */
  const handle = n => n.match(/@([\w.]{1,30})/)?.[1];
  const remText = b => { const l = b.lang === 'vi' ? 'vi' : 'zh', keep = S.lang, k = makeT(l); S.lang = l; const old = t; t = k; const day = dayText(b.day); t = old; S.lang = keep; return k('remMsg', { d: day, h: hm(b.s), n: A.shop.name }); };
  const remindBox = () => { if (!A.tomorrow) return ''; const list = A.tomorrow, phone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || isIOS;
    if (!list.length) return `<p class="soft" style="margin-bottom:14px">${t('remNone')}</p>`;
    return `<div class="todo" style="margin-bottom:18px"><b>${t('remTitle', { n: list.length })}</b>${phone ? '' : `<p class="soft">${t('remDesk')}</p>`}<div class="list">${list.map(b => { const ig = handle(b.name); return `<div class="row sp"><span>${hm(b.s)} · ${esc(b.name)} · ${esc(b.phone)}${b.reminded === b.day ? ` · <b>${t('remDone')}</b>` : ''}</span><span class="row">${phone ? `<a class="btn go" href="sms:${esc(b.phone)}?&body=${encodeURIComponent(remText(b))}" data-a="remind" data-v="${b.id}">${t('remSms')}</a>` : ''}${btn('remCopy', b.id, t('remCopy'))}${ig ? `<a class="btn" href="https://ig.me/m/${esc(ig)}" target="_blank" rel="noopener noreferrer">${t('remIG')}</a>` : ''}</span></div>`; }).join('')}</div></div>`; };
  const schedule = () => remindBox() + (S.sched === 'day' ? daySchedule() : monthSchedule());
  function monthSchedule() {
    const m = A.day.slice(0, 7), first = `${m}-01`, start = addDays(first, -weekday(first)), today = now().day, team = A.staff.filter(p => p.active);
    const go = n => { const d = `${addDays(first, n < 0 ? -1 : 31).slice(0, 7)}-01`; return d.slice(0, 7) === today.slice(0, 7) ? today : d; };
    const cells = Array.from({ length: 42 }, (_, k) => addDays(start, k)), weeks = cells[35].slice(0, 7) === m ? 42 : 35; // 用不到第六週就不畫
    const live = A.month.filter(b => LIVE.includes(b.status));
    return `<div class="row sp" style="margin-bottom:14px"><div class="row">${btn('aday', go(-1), '←', '', `aria-label="${t('prevM')}"`)}<h2>${t('ym', { y: m.slice(0, 4), m: +m.slice(5) })}</h2>${btn('aday', go(1), '→', '', `aria-label="${t('nextM')}"`)}${m === today.slice(0, 7) ? '' : btn('aday', today, t('thisM'))}</div>${kpi(live.filter(b => b.day.slice(0, 7) === m))}</div>
      <div class="mcal">${[0, 1, 2, 3, 4, 5, 6].map(d => `<span>${t.wd(d)}</span>`).join('')}${cells.slice(0, weeks).map(d => {
        const list = live.filter(b => b.day === d), off = !team.some(p => p.shifts[weekday(d)] && !p.off.includes(d));
        return btn('openDay', d, `<b>${d.slice(0, 7) === m ? +d.slice(8) : dayText(d).replace(/（.*|^\S+ /, '')}</b>${list.length ? `<em>${list.length}</em>` : off ? `<small>${t('dayoff')}</small>` : ''}${list.slice(0, 3).map(b => `<i class="${b.status}">${hm(b.s)} ${esc(b.name)}</i>`).join('')}${list.length > 3 ? `<small class="more">+${list.length - 3}</small>` : ''}`, `mc${d.slice(0, 7) === m ? '' : ' out'}${d === today ? ' today' : d < today && !list.length ? ' past' : ''}`, `aria-label="${dayText(d)}，${list.length} ${t('booked')}"`);
      }).join('')}</div><div style="margin-top:20px">${todoBox()}</div>${clearBox()}`;
  }
  function daySchedule() {
    const list = A.bookings, team = A.staff.filter(p => p.active || list.some(b => b.staff_id === p.id)), wd = weekday(A.day), n = now();
    const shifts = team.map(p => (p.off.includes(A.day) ? null : p.shifts[wd])), open = shifts.filter(Boolean);
    const lo = Math.min(...open.map(x => x[0]), ...list.map(b => b.s), 660), hi = Math.max(...open.map(x => x[1]), ...list.map(b => b.e), 1080);
    const from = Math.floor(lo / 60) * 60, to = Math.ceil(hi / 60) * 60, y = m => (m - from) * PX, live = list.filter(b => LIVE.includes(b.status));
    const block = (a, b, label = '') => (b > a ? `<div class="closed" style="top:${y(a)}px;height:${(b - a) * PX}px">${label}</div>` : '');
    return `<div class="row sp" style="margin-bottom:14px"><div class="row">${btn('monthView', '', t('wholeM'))}${btn('aday', addDays(A.day, -1), '←', '', 'aria-label="−1"')}<h2>${dayText(A.day)}</h2>${btn('aday', addDays(A.day, 1), '→', '', 'aria-label="+1"')}${A.day === n.day ? '' : btn('aday', n.day, t('today'))}</div>
      ${kpi(live)}</div>
      ${todoBox()}${payBox(live)}
      <div class="cal" style="--n:${team.length || 1};--h:${(to - from) * PX}"><div class="hd"></div>${team.map(p => `<div class="hd">${esc(t.nm(p))}</div>`).join('')}
      <div class="hrs">${Array.from({ length: (to - from) / 60 - 1 }, (_, i) => `<span style="top:${(i + 1) * 60 * PX}px">${hm(from + (i + 1) * 60)}</span>`).join('')}</div>
      ${team.map((p, i) => `<div class="lane">${shifts[i] ? block(from, shifts[i][0]) + block(shifts[i][1], to) : block(from, to, t('dayoff'))}${A.day === n.day && n.min > from && n.min < to ? `<div class="nowl" style="top:${y(n.min)}px"></div>` : ''}
        ${list.filter(b => b.staff_id === p.id && [...LIVE, 'no_show'].includes(b.status)).map(b => btn('open', b.id, `<b>${hm(b.s)} ${esc(b.name)}</b><span>${esc(t.nm(svc(b.service_id)))}</span>${t('s_' + b.status)}${payOf(b) ? ` · ${nt(payOf(b).amount)}` : ''}`, `bk ${b.status}`, `style="top:${y(b.s) + 1}px;height:${(b.e - b.s) * PX - 3}px"`)).join('')}</div>`).join('')}</div>${clearBox()}`;
  }
  const half = (attr, v) => `<select ${attr}>${Array.from({ length: 37 }, (_, i) => 360 + i * 30).map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${hm(m)}</option>`).join('')}</select>`;
  // 營業時間：全店共用一份班表，存成一位「店裡」的美甲師，客人與店家都不會看到這個名字
  const seat = () => A.staff.find(p => p.active) || A.staff.find(p => !p.deleted) || A.staff[0];
  // 手動輸入的時間：14:00、1400、14 都可以，用頓號、逗號或空白隔開
  const parseTimes = v => [...new Set(v.normalize('NFKC').split(/[、,;\s]+/).filter(Boolean).map(x => { const m = x.match(/^(\d{1,2})(?::?([0-5]\d))?$/), n = m && +m[1] < 24 ? +m[1] * 60 + +(m[2] || 0) : -1; if (n < 0) throw fail('time', x); if (n % 10) throw fail('half', x); if (n % 30 && !api.fine?.()) throw fail('newrules'); return n; }))].sort((a, b) => a - b);
  // 沒指定時，客人看到的是「營業時間內每半小時」；列出來讓店家直接改
  const usual = sh => { const h = Object.values(sh); if (!h.length) return []; const need = api.late?.() ? 30 : Math.min(...A.services.filter(x => x.active).map(x => x.duration || reserve())), lo = Math.min(...h.map(x => x[0])), hi = Math.max(...h.map(x => x[1])), l = []; for (let m = lo; m + need <= hi; m += 30) l.push(m); return l; };
  const hoursView = () => { const p = seat() || { shifts: {}, off: [] }, open = p.active, def = Object.keys(p.shifts).length ? p.shifts : Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, [600, 1200]])), sh = open ? p.shifts : def; return `${open ? '' : `<p class="err" role="alert">${t('hoursTodo')}</p>`}<form class="ed" data-save="hours" data-id="${p.id || 0}">
    <div><h3>${t('mHours')}</h3><p class="soft">${t('hoursTip')}</p><div class="wk">${[1, 2, 3, 4, 5, 6, 0].map(d => `<div><label class="ck"><input type="checkbox" data-wd="${d}" ${sh[d] ? 'checked' : ''}>${t.wd(d)}</label>${half(`data-ws="${d}" aria-label="${t.wd(d)} ${t('from')}"`, sh[d]?.[0] ?? 600)}${half(`data-we="${d}" aria-label="${t.wd(d)} ${t('to')}"`, sh[d]?.[1] ?? 1200)}</div>`).join('')}</div></div>
    <div><h3>${t('reserve')}</h3><p class="soft">${t('reserveTip')}</p><select id="h-re" aria-label="${t('reserve')}" style="max-width:220px">${Array.from({ length: 16 }, (_, i) => (i + 1) * 30).map(m => `<option value="${m}" ${m === reserve() ? 'selected' : ''}>${dur(m)}</option>`).join('')}</select></div>
    <div><h3>${t('starts')}</h3><p class="soft">${t('startsTip')}</p><textarea id="h-st" rows="3" placeholder="10:00、14:40、20:40" aria-label="${t('starts')}" maxlength="900" style="max-width:760px">${(p.starts?.length ? p.starts : usual(sh)).map(hm).join('、')}</textarea></div>
    <div><h3>${t('closedDays')}</h3><div class="row">${p.off.filter(d => d >= now().day).sort().map(d => `<label class="ck"><input type="checkbox" data-off="${d}" checked>${dayText(d)}</label>`).join('')}<label>${t('closedPh')}<input type="date" data-offnew min="${now().day}"></label></div></div>
    <div><button class="go">${t('save')}</button></div></form>`; };
  const staffView = () => A.staff.filter(p => !p.deleted).map(p => `<form class="ed" data-save="staff" data-id="${p.id}"><div class="form">${field(`n${p.id}`, t('nameZh'), p.name, 'data-f="name" required maxlength="40"')}${field(`v${p.id}`, t('nameVi'), p.name_vi, 'data-f="name_vi" maxlength="40"')}<label class="ck"><input type="checkbox" data-f="active" ${p.active ? 'checked' : ''}>${t('active')}</label></div>
    <div><h3>${t('shift')}</h3><div class="wk">${[1, 2, 3, 4, 5, 6, 0].map(d => `<div><label class="ck"><input type="checkbox" data-wd="${d}" ${p.shifts[d] ? 'checked' : ''}>${t.wd(d)}</label>${half(`data-ws="${d}" aria-label="${t.wd(d)} ${t('from')}"`, p.shifts[d]?.[0] ?? 660)}${half(`data-we="${d}" aria-label="${t.wd(d)} ${t('to')}"`, p.shifts[d]?.[1] ?? 1200)}</div>`).join('')}</div></div>
    <div><h3>${t('skills')}</h3><div class="row">${A.services.filter(x => !x.deleted).map(x => `<label class="ck"><input type="checkbox" data-sk="${x.id}" ${p.service_ids.includes(x.id) ? 'checked' : ''}>${esc(t.nm(x))}</label>`).join('')}</div></div>
    <div><h3>${t('offDays')}</h3><div class="row">${p.off.filter(d => d >= now().day).map(d => `<label class="ck"><input type="checkbox" data-off="${d}" checked>${dayText(d)}</label>`).join('')}<label>${t('offPh')}<input type="date" data-offnew min="${now().day}"></label></div></div>
    <div class="row sp"><button class="go">${t('save')}</button>${btn('delAsk', `staff:${p.id}`, t('delete'), 'warn')}</div></form>`).join('') + adder('staff');
  const durations = cur => `<option value="">${t('noDur', { x: dur(reserve()) })}</option>${[...new Set([...Array.from({ length: 16 }, (_, i) => (i + 1) * 30), ...(cur ? [cur] : [])])].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === cur ? 'selected' : ''}>${dur(m)}</option>`).join('')}`;
  const serviceView = () => A.services.filter(x => !x.deleted).map(x => `<form class="ed" data-save="service" data-id="${x.id}"><div class="form">${field(`sn${x.id}`, t('nameZh'), x.name, 'data-f="name" required maxlength="60"')}${field(`sv${x.id}`, t('svcNote'), x.note, 'data-f="note" maxlength="100"')}<label for="sd${x.id}">${t('minutes')}<select id="sd${x.id}" data-f="duration">${durations(x.duration)}</select></label>${field(`sp${x.id}`, t('priceNt'), x.price_text || x.price || '', `data-f="price" maxlength="30" autocomplete="off" placeholder="${t('pricePh')}"`)}</div><div class="row"><label class="ck"><input type="checkbox" data-f="active" ${x.active ? 'checked' : ''}>${t('active')}</label><button class="go">${t('save')}</button>${btn('delAsk', `service:${x.id}`, t('delete'), 'warn')}</div></form>`).join('') + adder('service');
  const adder = k => `<div class="ed"><div>${btn('new', k, `+ ${t('add')}`)}</div></div>`;
  const stylesView = () => `<form class="ed" data-save="style"><div class="form"><label for="st-p">${t('photo')}<input id="st-p" type="file" accept="image/*" required></label>${field('st-u', t('igIn'), '', 'data-f="url" maxlength="300" placeholder="https://www.instagram.com/…" autocapitalize="off" spellcheck="false"')}</div><div><button class="go">${t('add')}</button></div></form>
    <div class="styles">${A.styles.map(x => `<div>${ad(x)}<div style="margin-top:8px">${btn('delAsk', `style:${x.id}`, t('delete'), 'warn')}</div></div>`).join('')}</div>`;
  const swatch = (c, i) => btn('color', c, '', 'sw', `${on(A.shop.color === c)} aria-label="${c[0] === '#' ? c : `${t('blend')} ${i + 1}`}" style="background:${c}"`);
  const heroForm = () => (api.heroPhoto ? `<form class="ed" data-save="hero"><div><h3>${t('heroT')}</h3><p class="soft">${t('heroTip')}</p></div>${A.hero ? `<img class="hpic" src="${esc(A.hero)}" alt="${t('heroT')}">` : ''}<div class="form"><label for="hero-p">${t(A.hero ? 'heroNew' : 'photo')}<input id="hero-p" type="file" accept="image/*" required></label></div><div class="row"><button class="go">${t('save')}</button>${A.hero ? btn('heroAsk', '', t('heroOff'), 'warn') : ''}</div></form>` : '');
  const shopView = () => `${api.exportData ? `<div class="todo"><b>${t('expTitle')}</b><p>${t('expTip')}</p><div>${btn('exportData', '', t('expBtn'), 'go')}</div></div>` : ''}<form class="ed" data-save="shop"><div class="form">${field('sh-n', t('shopName'), A.shop.name, 'data-f="name" required maxlength="60"')}${field('sh-a', t(api.demo ? 'address' : 'addressIn'), A.shop.address, 'data-f="address" maxlength="120"')}${field('sh-t', t('tagline'), A.shop.tagline, 'data-f="tagline" maxlength="120"')}${field('sh-u', t('taglineVi'), A.shop.tagline_vi, 'data-f="tagline_vi" maxlength="160"')}${api.noDeposit ? '' : `${field('sh-d', t('depAmt'), A.shop.deposit, 'data-f="deposit" type="number" min="0" max="10000" required')}${field('sh-h', t('freeH'), A.shop.free_hours, 'data-f="free_hours" type="number" min="0" max="168" required')}`}${field('sh-l', t('leadM'), A.shop.lead, 'data-f="lead" type="number" min="0" max="10080" step="30" required')}</div>
    <div><h3 style="margin-bottom:8px">${t('color')}</h3><div class="row">${COLORS.map(swatch).join('')}</div><h3 style="margin:16px 0 8px">${t('blend')}</h3><div class="row">${BLENDS.map(swatch).join('')}</div>
    <h3 style="margin:16px 0 8px">${t('ownColor')}</h3><div class="row">${/^#[0-9a-f]{6}$/i.test(A.shop.color) && !COLORS.includes(A.shop.color) ? swatch(A.shop.color) : ''}<input type="color" class="pick" data-ch="color" value="${/^#[0-9a-f]{6}$/i.test(A.shop.color) ? A.shop.color : '#ffb8c9'}" aria-label="${t('ownColor')}"><span class="soft">${t('ownTip')}</span></div></div>
    ${api.noDeposit ? '' : `<p class="soft">${t('legal')}</p>`}<div><button class="go">${t('save')}</button></div></form>${heroForm()}${api.split ? `<div class="ed"><p><a href="../">${t('publicLink')}</a></p>${api.demo ? '' : `<div>${btn('logout', '', t('logout'))}</div>`}</div>` : ''}${api.demo || api.split ? '' : `<div class="ed"><p>${t('publicLink')}：<a href="/s/${esc(A.shop.slug)}">/s/${esc(A.shop.slug)}</a></p><div>${btn('logout', '', t('logout'))}</div></div>`}`;
  const loginView = () => `<section><div class="wrap"><div class="mine steps"><form class="card" data-save="login"><h2>${t('login')}</h2>${api.passwordOnly ? '' : field('l-e', t('email'), '', 'type="email" autocomplete="username" required')}${field('l-p', t('password'), '', 'type="password" autocomplete="current-password" required')}<button class="go">${t('login')}</button></form>
    ${api.noSignup ? '' : `<form class="card" data-save="signup"><h2>${t('signup')}</h2>${field('g-n', t('shopName'), '', 'data-f="name" required maxlength="60"')}${field('g-s', t('slug'), '', 'data-f="slug" required pattern="[a-z0-9\\-]{3,40}"')}${field('g-e', t('email'), '', 'data-f="email" type="email" autocomplete="username" required')}${field('g-p', t('password'), '', 'data-f="password" type="password" minlength="10" autocomplete="new-password" required')}${field('g-i', t('invite'), '', 'data-f="invite" autocomplete="off"')}<button>${t('signup')}</button></form>`}${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}</div></div></section>`;
  // 營收：店家手動記帳，這裡只做加總
  const sum = l => l.reduce((n, x) => n + x.amount, 0);
  function incomeView() {
    const today = now().day, m = S.inc || today.slice(0, 7), y = m.slice(0, 4), first = `${m}-01`, mon = addDays(today, -((weekday(today) + 6) % 7)), all = A.income.filter(x => x.day <= today), later = A.income.filter(x => x.day > today);
    const list = all.filter(x => x.day.slice(0, 7) === m).sort((a, b) => (a.day === b.day ? (a.id < b.id ? 1 : -1) : a.day < b.day ? 1 : -1));
    const days = Array.from({ length: 31 }, (_, i) => addDays(first, i)).filter(d => d.slice(0, 7) === m).map(d => ({ d, v: sum(list.filter(x => x.day === d)) })), top = Math.max(1, ...days.map(x => x.v)), open = days.filter(x => x.v).length;
    const year = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`).map(k => ({ k, v: sum(all.filter(x => x.day.slice(0, 7) === k)) })), ytop = Math.max(1, ...year.map(x => x.v));
    const box = (label, l) => `<div><span>${label}</span><b>${nt(sum(l))}</b></div>`, go = n => addDays(first, n < 0 ? -1 : 31).slice(0, 7);
    if (A.incomeErr) return `<p class="err" role="alert">${t(`e_${A.incomeErr}`)}</p>`;
    return `<form class="ed" data-save="income" data-id="0"><div class="form">${field('in-d', t('date'), S.incDay || today, `type="date" data-f="day" required max="${today}"`)}${field('in-a', t('amount'), '', 'data-f="amount" required inputmode="numeric" maxlength="14" autocomplete="off"')}${field('in-n', t('note'), '', 'data-f="note" maxlength="100" autocomplete="off"')}</div><div><button class="go">${t('add')}</button></div></form>
      <div class="sums">${box(t('today'), all.filter(x => x.day === today))}${box(t('thisWeek'), all.filter(x => x.day >= mon && x.day <= today))}${box(t('thisM'), all.filter(x => x.day.slice(0, 7) === today.slice(0, 7)))}${box(t('thisYear'), all.filter(x => x.day.slice(0, 4) === today.slice(0, 4)))}</div>${later.length ? `<p class="soft">${t('payLater', { n: later.length, x: nt(sum(later)) })}</p>` : ''}
      <div class="row sp"><div class="row">${btn('imonth', go(-1), '←', '', `aria-label="${t('prevM')}"`)}<h2>${t('ym', { y, m: +m.slice(5) })}</h2>${btn('imonth', go(1), '→', '', `aria-label="${t('nextM')}" ${m >= today.slice(0, 7) ? 'disabled' : ''}`)}</div><div class="row kpi"><span><b>${nt(sum(list))}</b>${t('entries', { n: list.length })}</span>${open ? `<span><b>${nt(Math.round(sum(list) / open))}</b>${t('perDay', { n: open })}</span>` : ''}</div></div>
      ${list.length ? `<div class="bars" aria-hidden="true">${days.map(x => `<i title="${dayText(x.d)} ${nt(x.v)}"><u style="height:${x.v / top * 100}%"></u><s>${+x.d.slice(8) % 5 && x.d !== first ? '' : +x.d.slice(8)}</s></i>`).join('')}</div>
      <div class="ilist">${days.filter(x => x.v).reverse().map(({ d, v }) => `<div class="iday"><div class="row sp"><b>${dayText(d)}</b><b>${nt(v)}</b></div>${list.filter(x => x.day === d).map(x => `<div class="row sp"><span>${nt(x.amount)}${x.note ? ` · ${esc(x.note)}` : ''}</span>${btn('incAsk', x.id, t('delete'), 'warn')}</div>`).join('')}</div>`).join('')}</div>` : `<p class="soft">${t('noIncome')}</p>`}
      <h2>${t('yearOf', { y })}　${nt(sum(all.filter(x => x.day.slice(0, 4) === y)))}</h2><div class="yr">${year.map(({ k, v }) => btn('imonth', k, `<span>${t('mo', { m: +k.slice(5) })}</span><u><i style="width:${v / ytop * 100}%"></i></u><b>${nt(v)}</b>`, '', `${on(k === m)} ${k > today.slice(0, 7) ? 'disabled' : ''}`)).join('')}</div>`;
  }
  const VIEWS = { income: incomeView, schedule, staff: api.hours ? hoursView : staffView, services: serviceView, styles: stylesView, shop: shopView };
  const adminView = () => (!A ? loginView() : `<div class="wrap admin"><div class="scroll menu" id="menu">${[['schedule', 'mSchedule'], ['staff', api.hours ? 'mHours' : 'mStaff'], ['services', 'mServices'], ['styles', 'mStyles'], ...(A.income ? [['income', 'mIncome']] : []), ['shop', 'mShop']].map(([k, l]) => btn('menu', k, t(l), '', on(S.menu === k))).join('')}${installBtn()}</div>${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}${VIEWS[S.menu]()}</div>`);

  /* ---------- 對話框 ---------- */
  const ua = navigator.userAgent, isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), inApp = /\bLine\/|FBAN|FBAV|Instagram/i.test(ua);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let prompter = null; // Android Chrome 允許安裝時會給這個事件，可直接跳出系統安裝視窗
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompter = e; });
  const installBtn = () => (standalone ? '' : btn('install', '', t('install')));
  const steps = (title, keys) => `<div><h3>${t(title)}</h3><ol>${keys.map(k => `<li>${t(k)}</li>`).join('')}</ol></div>`;
  const bookingOf = id => [...A.bookings, ...A.todo].find(b => b.id === id);
  const DLG = {
    install() {
      const list = [steps('ios', ['ios1', 'ios2', 'ios3', 'ios4']), steps('android', ['and1', 'and2', 'and3'])]; if (/Android/.test(ua)) list.reverse(); if (isIOS || /Android/.test(ua)) list.length = 1;
      const out = new URL(location.href); out.searchParams.set('openExternalBrowser', '1'); // LINE 內建瀏覽器看到這個參數會改用外部瀏覽器
      return `<h2>${t('install')}</h2><p>${t('installSub')}</p>${api.demo && !api.installable ? `<p class="soft">${t('installDemo')}</p>` : ''}${inApp ? `<p class="err">${t('inapp')}</p>${/\bLine\//i.test(ua) ? `<p><a href="${esc(out)}">${t('openOut')}</a></p>` : ''}` : ''}${prompter ? `<div>${btn('installNow', '', t('installNow'), 'go')}</div>` : list.join('')}${S.view === 'admin' ? `<p class="soft">${t('reLogin')}</p>` : ''}<div>${btn('close', '', t('close'))}</div>`;
    },
    pay: b => `<h2>${t('payTitle')}</h2><p class="big">${nt(b.deposit)}</p><p>${t('payHold')}</p>${api.demo ? `<p class="soft">${t('payDemo')}</p>` : ''}<div class="row">${btn('pay', '', t('payBtn'), 'go')}${btn('close', '', t('later'))}</div>`,
    done: b => `<h2>${t('doneTitle')}</h2>${api.byPhone ? '' : `<div><span class="soft">${t('code')}</span><p class="big">${esc(b.code)}</p></div>`}${facts(b)}<p class="soft">${t(api.byPhone ? 'donePhone' : 'doneTip')}${shop.has_line ? ` ${t('lineTip')}` : ''}</p>${api.byPhone ? `${minutesUntil(b.day, b.s, now()) > 1440 ? `<p>${t('calTip')}</p>` : ''}${inApp ? `<p class="soft">${t('calInApp')}</p>` : ''}` : ''}<div class="row">${calBtn('')}${btn('see', '', t('see'), 'go')}${btn('again', '', t('again'))}</div>`,
    hide: b => `<h2>${b ? t('delAsk', { x: esc(b.name) }) : t('hideAllAsk', { n: A.todo.length })}</h2><p>${t('hideTip')}</p><div class="row">${btn('hide', b ? b.id : '', t(b ? 'delete' : 'delAll'), 'warn')}${btn('close', '', t('keep'))}</div>`,
    clear: () => `<h2>${t('clearAsk')}</h2><p>${t('clearTip')}</p><div class="row">${btn('clear', '', t('clearBtn'), 'warn')}${btn('close', '', t('keep'))}</div>`,
    force: ({ kind, item }) => `<h2>${t('forceAsk', { x: esc(t.nm(item)) })}</h2><p>${t('forceTip')}</p><div class="row">${btn('del', `${kind}:${item.id}:1`, t('forceBtn'), 'warn')}${btn('close', '', t('keep'))}</div>`,
    heroDel: () => `<h2>${t('heroAsk')}</h2><p>${t('heroAskTip')}</p><div class="row">${btn('heroDel', '', t('heroOff'), 'warn')}${btn('close', '', t('keep'))}</div>`,
    incDel: x => `<h2>${t('incAsk')}</h2><p>${dayText(x.day)} · ${nt(x.amount)}${x.note ? ` · ${esc(x.note)}` : ''}</p><div class="row">${btn('incDel', '', t('delete'), 'warn')}${btn('close', '', t('keep'))}</div>`,
    del: ({ kind, item }) => `<h2>${kind === 'style' ? t('delAd') : t('delAsk', { x: esc(t.nm(item)) })}</h2><p>${t(`del_${kind}`)}</p><div class="row">${btn('del', `${kind}:${item.id}`, t('delete'), 'warn')}${btn('close', '', t('keep'))}</div>`,
    cancel: b => `<h2>${t('cancelAsk')}</h2>${b.deposit_status === 'paid' ? `<p>${t(minutesUntil(b.day, b.s, now()) >= shop.free_hours * 60 ? 'cancelRefund' : 'cancelCredit')}</p>` : ''}<div class="row">${btn('cancel', '', t('cancel'), 'warn')}${btn('close', '', t('keep'))}</div>`,
    move: d => `<h2>${t('moveTitle')}</h2>${calendar(d.day, 'mday', x => d.shop || !api.dayOpen || api.dayOpen({ serviceId: d.b.service_id, staffId: d.b.staff_id, day: x, skip: d.b.code }))}${times(d.slots, null, 'mtime')}${d.shop ? `<div class="form">${field('w-mtime', t('typeTime'), S.form['w-mtime'], 'placeholder="20:40" autocomplete="off" maxlength="5"')}<div style="align-self:end">${btn('mtyped', '', t('move'), 'go')}</div></div>` : ''}<div>${btn('close', '', t('keep'))}</div>`,
    booking: b => `<div class="row sp"><h2>${esc(b.name)}</h2><b>${t('s_' + b.status)}</b></div><p>${esc(b.phone)}</p>${facts(b)}${api.setEnd && ['confirmed', 'arrived'].includes(b.status) ? `<label for="b-end">${t('until')}<select id="b-end" data-ch="end" data-id="${b.id}">${Array.from({ length: 24 }, (_, i) => b.s + (i + 1) * 30).map(m => `<option value="${m}" ${m === b.e ? 'selected' : ''}>${he(m)}（${dur(m - b.s)}）</option>`).join('')}</select></label>` : ''}${b.note ? `<p>${esc(b.note)}</p>` : ''}${nextFor(b, now()).length ? `<div><h3 style="margin-bottom:8px">${t('nextStep')}</h3><div class="row">${nextFor(b, now()).map((k, i) => btn('status', `${b.id}:${k}`, t('a_' + k), i ? (['cancelled', 'no_show'].includes(k) ? 'warn' : '') : ['cancelled', 'no_show'].includes(k) ? 'warn' : 'go')).join('')}${['pending', 'confirmed'].includes(b.status) ? btn('amove', b.id, t('move')) : ''}</div></div>` : ''}<div>${btn('close', '', t('close'))}</div>`,
    walk: d => `<h2>${t('addWalk')}</h2><div class="form">${field('w-name', t('name'), S.form['w-name'], 'maxlength="60"')}${field('w-phone', t('phone'), S.form['w-phone'], 'type="tel" maxlength="20"')}<label class="full" for="w-service">${t('service')}<select id="w-service" data-ch="walk">${A.services.filter(x => x.active).map(x => `<option value="${x.id}" ${x.id === d.service ? 'selected' : ''}>${esc(t.nm(x))}${x.duration ? ` · ${dur(x.duration)}` : ''}</option>`).join('')}</select></label></div>${calendar(d.day, 'wday')}${times(d.slots, d.s, 'wtime')}${field('w-time', t('typeTime'), S.form['w-time'], 'placeholder="20:40" autocomplete="off" maxlength="5"')}${d.err ? `<p class="err" role="alert">${esc(d.err)}</p>` : ''}<div class="row">${btn('walk', '', t('add'), 'go')}${btn('close', '', t('keep'))}</div>`,
  };
  function dialog(kind, arg) {
    const e = $('#dlg'); dlg = kind ? { kind, arg } : null;
    if (!kind) return e.open && e.close();
    e.innerHTML = `<div>${DLG[kind](arg)}</div>`;
    if (!e.open) e.showModal();
  }

  /* ---------- 繪製 ---------- */
  // 重畫時保留其他表單還沒儲存的內容；剛存好的那張除外
  let savedForm = '';
  const inputs = f => [...f.querySelectorAll('input:not([type=file]),select,textarea')];
  const dirty = e => (e.type === 'checkbox' ? e.checked !== e.defaultChecked : e.tagName === 'SELECT' ? e.value !== ([...e.options].find(o => o.defaultSelected) || e.options[0])?.value : e.value !== e.defaultValue);
  const formKey = f => `${f.dataset.save}:${f.dataset.id}`;
  const keepEdits = () => {
    const old = [...document.querySelectorAll('form[data-id]')].filter(f => formKey(f) !== savedForm && inputs(f).some(dirty)).map(f => [formKey(f), inputs(f).map(e => (dirty(e) ? (e.type === 'checkbox' ? e.checked : e.value) : undefined))]);
    savedForm = '';
    return () => document.querySelectorAll('form[data-id]').forEach(f => { const v = old.find(x => x[0] === formKey(f))?.[1], now = inputs(f); if (v?.length === now.length) now.forEach((e, i) => { if (v[i] !== undefined) e[e.type === 'checkbox' ? 'checked' : 'value'] = v[i]; }); });
  };
  function render() {
    const putBack = keepEdits();
    t = makeT(S.lang); document.documentElement.lang = S.lang === 'vi' ? 'vi' : 'zh-Hant';
    const cur = (A && S.view === 'admin' ? A.shop : shop) || {}; if (cur.color) document.documentElement.style.setProperty('--brand', cur.color);
    const keep = document.activeElement?.dataset?.a && [document.activeElement.dataset.a, document.activeElement.dataset.v], sx = [...document.querySelectorAll('#app .scroll')].map(e => [e.id, e.scrollLeft]);
    const tabs = api.demo && !api.split ? ['book', 'mine', 'admin'] : S.view === 'admin' ? [] : ['book', 'mine'];
    $('#app').innerHTML = `${api.installable ? `<p class="demo">${t('demoBar')}</p>` : ''}<header class="top"><div class="wrap"><b>${esc(cur.name || '美甲預約')}</b><nav>${tabs.map(v => btn('view', v, t({ book: 'tabBook', mine: 'tabMine', admin: 'tabAdmin' }[v]), '', S.view === v ? 'aria-current="page"' : '')).join('')}</nav>${btn('lang', S.lang === 'vi' ? 'zh' : 'vi', S.lang === 'vi' ? '中文' : 'Tiếng Việt')}</div></header>
      <main>${{ book: bookView, mine: mineView, admin: adminView }[S.view]()}</main>${S.view === 'admin' ? '' : `<footer><div class="wrap row sp"><span>${esc(cur.name)}${cur.address ? ` · ${esc(cur.address)}` : ''}</span>${api.demo ? `<span>${t('sample')}</span>` : ''}${installBtn()}</div></footer>`}`;
    putBack(); sx.forEach(([id, x]) => id && document.getElementById(id)?.scrollTo(x, 0));
    if (keep) [...document.querySelectorAll('#app [data-a]')].find(e => e.dataset.a === keep[0] && e.dataset.v === keep[1])?.focus({ preventScroll: true });
  }
  async function loadSlots() {
    const s = S.sel; S.slots = s.service || api.dayOpen ? await api.slots({ serviceId: s.service || undefined, staffId: s.staff || null, day: s.day }) : [];
    if (!S.slots.some(x => x.s === s.s)) s.s = null;
  }
  async function loadAdmin(day = A?.day || now().day) { A = await api.admin(day); if (A) A.day = day; }
  const reload = async () => { const d = await api.load(); if (d) { shop = d.shop; data = d; } };
  const relist = () => { S.list = S.list?.map(x => (x.code && x.code === S.found.code ? S.found : x)); };
  const refound = async () => { S.found = await api.find(S.found.code, S.found.phone); relist(); };

  const ACT = {
    install() { dialog('install'); }, async installNow() { const p = prompter; prompter = null; p.prompt(); await p.userChoice; dialog(); },
    lang(v) { S.lang = v; }, async view(v) { S.err = ''; S.view = v; if (v === 'admin') await loadAdmin(); else { await reload(); await loadSlots(); if (v === 'mine' && api.byPhone) S.list = await api.byPhone('').catch(() => []); } if (location.hash.slice(1) !== v) history.replaceState(null, '', `#${v}`); scrollTo(0, 0); },
    jump(v) { document.getElementById(v).scrollIntoView({ behavior: 'smooth' }); },
    async service(v) { S.sel.service = +v; if (S.sel.staff && !per(S.sel.staff).service_ids.includes(+v)) S.sel.staff = null; await loadSlots(); },
    async staff(v) { S.sel.staff = +v || null; await loadSlots(); }, async day(v) { delete months.day; S.sel.day = v; await loadSlots(); }, time(v) { S.sel.s = +v; S.err = ''; },
    async submit() {
      const s = S.sel, f = S.form, miss = [[s.service, 'service'], [s.s != null, 'time'], [f['f-name']?.trim(), 'igShort'], [f['f-phone']?.trim(), 'phone']].filter(x => !x[0]).map(x => t(x[1]));
      if (miss.length) throw fail('required', miss.join('、'));
      try { S.found = await api.book({ serviceId: s.service, styleId: null, staffId: s.staff || null, day: s.day, s: s.s, name: f['f-name'].trim(), phone: f['f-phone'].trim(), note: (f['f-note'] || '').trim(), lang: S.lang }); }
      catch (e) { if (e.code === 'slot_taken') await loadSlots(); throw e; }
      S.err = ''; S.sel = { day: s.day }; S.form = { 'q-code': S.found.code, 'q-phone': S.found.phone }; await loadSlots().catch(() => { S.slots = []; });
      dialog(S.found.status === 'pending' ? 'pay' : 'done', S.found);
    },
    payOpen() { dialog('pay', S.found); },
    async pay() { const b = await api.pay(S.found); if (b) { S.found = b; dialog('done', b); } },
    close() { dialog(); }, async see() { dialog(); await ACT.view('mine'); }, async again() { dialog(); await ACT.view('book'); },
    async find() { if (api.byPhone) { const p = (S.form['q-phone'] || '').trim(); S.list = []; if (!p) throw fail('required', t('phone')); S.list = await api.byPhone(p); S.err = ''; return; } S.found = null; S.found = await api.find((S.form['q-code'] || '').trim().toUpperCase(), (S.form['q-phone'] || '').trim()); S.err = ''; },
    cancelAsk(v) { if (v) S.found = S.list[+v]; dialog('cancel', S.found); }, async cancel() { S.found = await api.cancel(S.found.code, S.found.phone); relist(); dialog(); },
    async moveOpen(v) { if (v) S.found = S.list[+v]; await ACT.mday(S.found.day, { b: S.found, shop: false }); }, async amove(v) { const b = bookingOf(+v); await ACT.mday(b.day, { b, shop: true }); },
    cmonth(v) { const [a, m] = v.split(':'); months[a] = m; if (a !== 'day') dialog(dlg.kind, dlg.arg); },
    async mday(v, ctx = dlg.arg) { delete months.mday; dialog('move', { b: ctx.b, shop: ctx.shop, day: v, slots: await api.slots({ serviceId: ctx.b.service_id, staffId: ctx.b.staff_id, day: v, skip: ctx.b.code }) }); },
    async mtime(v) { const { b, shop: byShop, day } = dlg.arg; if (byShop) { await api.adminMove(b.id, { day, s: +v }); await loadAdmin(day); } else { await api.move(b.code, b.phone, { day, s: +v }); await refound(); } dialog(); toast(t('saved')); },
    async mtyped() { const s = parseTimes(S.form['w-mtime'] || '')[0]; if (s == null) throw fail('required', t('time')); await ACT.mtime(s); S.form['w-mtime'] = ''; },
    monthView() { S.sched = 'month'; }, async openDay(v) { S.sched = 'day'; await loadAdmin(v); scrollTo(0, 0); }, async menu(v) { S.err = ''; S.menu = v; S.sched = 'month'; await loadAdmin(); }, async aday(v) { await loadAdmin(v); }, open(v) { dialog('booking', bookingOf(+v)); },
    async end(id, v) { await api.setEnd(id, v); await loadAdmin(); dialog(); toast(t('saved')); },
    async status(v) { const [id, k] = v.split(':'); await api.status(+id, k); await loadAdmin(); dialog(); }, async dep(v) { const [id, k] = v.split(':'); await api.deposit(+id, k); await loadAdmin(); },
    async walkOpen() { const s = A.services.find(x => x.active); if (s) await ACT.wday(A.day < now().day ? now().day : A.day, { service: s.id }); },
    async wday(v, d = dlg.arg) { delete months.wday; dialog('walk', { ...d, day: v, s: null, err: '', slots: await api.slots({ serviceId: d.service, staffId: null, day: v, shop: true }) }); }, wtime(v) { dialog('walk', { ...dlg.arg, s: +v }); },
    async walk() { const d = dlg.arg, name = S.form['w-name']?.trim(), phone = S.form['w-phone']?.trim(); try { const typed = parseTimes(S.form['w-time'] || '')[0]; if (typed != null) d.s = typed; if (!name || !phone || d.s == null) throw fail('required', [t('name'), t('phone'), t('time')].join('、')); await api.adminBook({ serviceId: d.service, staffId: null, styleId: null, day: d.day, s: d.s, name, phone, note: '', lang: 'zh' }); } catch (e) { return dialog('walk', { ...d, err: errText(e) }); } S.form['w-name'] = S.form['w-phone'] = S.form['w-time'] = ''; await loadAdmin(d.day); dialog(); toast(t('saved')); },
    async new(k) { await api.save(k, k === 'staff' ? { name: '新美甲師', name_vi: 'Thợ mới', active: false, shifts: {}, off: [], service_ids: [] } : { name: '新服務', note: '', duration: 60, price: 0, active: false }); await loadAdmin(); },
    exportData() { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(api.exportData())], { type: 'application/json' })); a.href = u; a.download = 'lemon-settings.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
    hideAsk(v) { dialog('hide', v ? bookingOf(+v) : null); }, async hide(v) { await api.hide(v ? [+v] : A.todo.map(b => b.id)); dialog(); await loadAdmin(); toast(t('deleted')); },
    clearAsk() { dialog('clear'); }, async clear() { await api.clear(); dialog(); await loadAdmin(); toast(t('deleted')); },
    cal(v) { addToCalendar(v ? S.list[+v] : S.found); },
    async remind(v) { await api.remind(+v); await loadAdmin(); },
    async remCopy(v) { const x = remText(A.tomorrow.find(b => b.id === +v)); try { await navigator.clipboard.writeText(x); } catch { const e = document.createElement('textarea'); e.value = x; document.body.append(e); e.select(); document.execCommand('copy'); e.remove(); } await api.remind(+v); await loadAdmin(); toast(t('remCopied')); },
    imonth(v) { S.inc = v; }, incAsk(v) { const x = A.income.find(i => i.id === v); if (x) dialog('incDel', x); }, async incDel() { await api.delIncome(dlg.arg); dialog(); await loadAdmin(); toast(t('deleted')); },
    delAsk(v) { const [kind, id] = v.split(':'); dialog('del', { kind, item: A[{ staff: 'staff', service: 'services', style: 'styles' }[kind]].find(x => x.id === +id) }); },
    async del(v) { const [kind, id, force] = v.split(':'); try { await api.remove(kind, +id, !!force); } catch (e) { if (e.code === 'has_bookings' && !force) return dialog('force', dlg.arg); throw e; } S.err = ''; dialog(); await loadAdmin(); toast(t('deleted')); }, heroAsk() { dialog('heroDel'); }, async heroDel() { await api.remove('hero'); dialog(); await loadAdmin(); toast(t('deleted')); }, async color(v) { A.shop.color = v; await ACT.saveForm($('form[data-save=shop]')); }, async logout() { await api.logout(); A = null; },
  };
  let pressed = null;
  async function run(a, ...v) {
    if (S.busy) return; S.busy = true;
    // 超過 0.3 秒還沒好，就在按下的按鈕上顯示處理中
    const btn = pressed, label = btn?.innerHTML; pressed = null;
    const slow = setTimeout(() => { if (!btn?.isConnected) return; btn.classList.add('wait'); if (['submit', 'find', 'cancel', 'walk', 'saveForm', 'del', 'incDel', 'status'].includes(a)) btn.textContent = t('wait'); }, 300);
    try { await ACT[a](...v); } catch (e) { if (!e.code) console.error(e); S.err = errText(e); if (dlg) { toast(S.err); if (!['pay', 'move', 'walk'].includes(dlg.kind)) dialog(); } }
    clearTimeout(slow); if (btn?.classList.contains('wait')) { btn.classList.remove('wait'); btn.innerHTML = label; }
    S.busy = false; if (!['cal', 'install', 'installNow', 'jump', 'open', 'close', 'mday', 'wday', 'wtime', 'walkOpen', 'moveOpen', 'cancelAsk', 'incAsk', 'heroAsk', 'delAsk', 'hideAsk', 'clearAsk', 'amove'].includes(a) || S.err) render();
  }
  const shrink = (file, size = 1000) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onerror = () => no(fail('bad')); i.onload = () => { const k = Math.min(1, size / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); /* 去背圖補白底，不然會變黑 */ URL.revokeObjectURL(u); let q = .84, out = c.toDataURL('image/jpeg', q); while (out.length > 880000 && q > .3) out = c.toDataURL('image/jpeg', q -= .12); ok(out); }; i.src = u; });
  const NUM = ['duration', 'deposit', 'free_hours', 'lead', 'service_id'];
  ACT.saveForm = async f => {
    const o = {}; f.querySelectorAll('[data-f]').forEach(e => { o[e.dataset.f] = e.type === 'checkbox' ? e.checked : NUM.includes(e.dataset.f) ? +e.value : e.value.trim(); });
    const k = f.dataset.save; if (f.dataset.id) o.id = +f.dataset.id;
    if (k === 'login') { await api.login(f.querySelector('#l-e')?.value, f.querySelector('#l-p').value); S.err = ''; return loadAdmin(); }
    if (k === 'signup') { await api.signup(o); S.err = ''; S.menu = 'shop'; return loadAdmin(); }
    if (k === 'pay') {
      const a = o.amount.normalize('NFKC').replace(/NT\$?|[$,\s元]/gi, ''); if (!/^\d{0,8}$/.test(a)) throw fail('amount');
      await api.setPay(o.id, +a); S.err = ''; savedForm = formKey(f); await loadAdmin(); return toast(t(+a ? 'saved' : 'payOff'));
    }
    if (k === 'income') { // 金額可打 1,200 或 NT$1200
      const a = o.amount.normalize('NFKC').replace(/NT\$?|[$,\s元]/gi, ''); if (!/^\d{1,8}$/.test(a) || !+a) throw fail('amount'); if (!isDay(o.day) || o.day > now().day) throw fail('bad');
      await api.addIncome({ day: o.day, amount: +a, note: o.note }); S.incDay = o.day; S.inc = o.day.slice(0, 7); S.err = ''; savedForm = formKey(f); await loadAdmin(); return toast(t('saved'));
    }
    if (k === 'service') { o.duration ||= null; Object.assign(o, parsePrice(o.price)); if (o.price > 100000) throw fail('bad'); }
    if (k === 'shop') o.color = A.shop.color;
    if (k === 'hero') o.image = await shrink(f.querySelector('[type=file]').files[0], 1400);
    if (k === 'style') { o.url = igUrl(o.url); if (o.url == null) throw fail('ig'); o.image = await shrink(f.querySelector('[type=file]').files[0]); }
    if (k === 'staff' || k === 'hours') {
      o.shifts = {}; f.querySelectorAll('[data-wd]:checked').forEach(e => { const d = e.dataset.wd; o.shifts[d] = [+f.querySelector(`[data-ws="${d}"]`).value, +f.querySelector(`[data-we="${d}"]`).value]; });
      o.service_ids = [...f.querySelectorAll('[data-sk]:checked')].map(e => +e.dataset.sk); const nd = f.querySelector('[data-offnew]').value;
      o.off = [...f.querySelectorAll('[data-off]:checked')].map(e => e.dataset.off).concat(nd || []);
    }
    if (k === 'hours') {
      if (Object.values(o.shifts).some(([a, z]) => z <= a)) throw fail('hours');
      const box = f.querySelector('#h-st'), same = !seat()?.starts?.length && box.value === box.defaultValue; o.starts = same ? [] : parseTimes(box.value); if (o.starts.join() === usual(o.shifts).join()) o.starts = []; const hrs = Object.values(o.shifts), odd = o.starts.filter(m => !hrs.some(([a, z]) => m >= a && m < z)); if (hrs.length && odd.length) throw fail('outside', odd.map(hm).join('、'));
      await api.save('staff', { ...o, id: seat()?.id, name: A.shop.name, name_vi: '', active: true, deleted: false, service_ids: A.services.filter(x => !x.deleted).map(x => x.id) }); const re = +f.querySelector('#h-re').value; if (re !== reserve()) await api.setReserve(re); S.err = ''; savedForm = formKey(f); await loadAdmin(); return toast(t('saved'));
    }
    await api.save(k, o); S.err = ''; savedForm = formKey(f); await loadAdmin(); toast(t('saved'));
  };

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && !S.busy) { pressed = b; run(b.dataset.a, b.dataset.v); } });
  document.addEventListener('input', e => { if (/^[fqw]-/.test(e.target.id)) S.form[e.target.id] = e.target.value; });
  document.addEventListener('change', e => { if (e.target.dataset.ch === 'walk') run('wday', dlg.arg.day, { service: +e.target.value }); else if (e.target.dataset.ch === 'color') { const c = readable(e.target.value); run('color', c).then(() => { if (c !== e.target.value.toLowerCase()) toast(t('lighter')); }); } else if (e.target.dataset.ch === 'end') run('end', +e.target.dataset.id, +e.target.value); });
  document.addEventListener('submit', e => { if (e.target.dataset.save) { e.preventDefault(); if (!S.busy) pressed = e.submitter; run('saveForm', e.target); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && /^q-/.test(e.target.id)) run('find'); });
  $('#dlg').addEventListener('close', () => { dlg = null; });
  const fromHash = () => { const v = location.hash.slice(1); if (['book', 'mine', ...(api.demo && !api.split ? ['admin'] : [])].includes(v) && v !== S.view) run('view', v); };
  addEventListener('hashchange', fromHash);

  await reload(); S.sel.day ||= addDays(now().day, 1); if (S.sel.day < now().day) S.sel.day = now().day;
  if (api.dayOpen && S.view !== 'admin') S.sel.day = Array.from({ length: 91 }, (_, i) => addDays(now().day, i)).find(d => api.dayOpen({ day: d })) || S.sel.day; // 直接停在最近有空的一天
  if (S.view === 'admin') await loadAdmin(); else await loadSlots();
  render(); fromHash();
  // 其他裝置改了資料就重畫；正在打字、開著對話框或處理中時先不動
  const refresh = async () => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName); if (dlg || S.busy || typing) return;
    try {
      if (S.view === 'admin') { if (!A || (S.menu !== 'schedule' && !api.live)) return; await loadAdmin(); }
      else if (api.live && S.view === 'book') { await reload(); await loadSlots(); } else return;
      render();
    } catch { /* 下次再試 */ }
  };
  if (api.watch) api.watch(refresh);
  else if (S.view === 'admin' && !api.demo) { setInterval(() => document.hidden || refresh(), 60000); document.addEventListener('visibilitychange', () => document.hidden || refresh()); }
  return () => ({ lang: S.lang, view: S.view, menu: S.menu, sel: S.sel, form: S.form, found: S.found });
}
