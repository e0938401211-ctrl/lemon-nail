// 客人頁與店家後台共用。資料只存在同一個瀏覽器，不會自動重置
import { start } from './app.js?v=4e03bed0';
import { makeMock } from './mock.js?v=4e03bed0';
import shopData from './shop-data.js?v=4e03bed0';
import { nowIn } from './core.js?v=4e03bed0';
const KEY = 'lemon-demo-2', today = nowIn('Asia/Taipei').day;
let memory; // 瀏覽器不允許儲存時，改放記憶體
const read = () => { try { memory = JSON.parse(localStorage.getItem(KEY)) || memory; } catch { /* 用記憶體 */ } return memory?.db; };
const write = db => { memory = { today, db }; try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* 用記憶體 */ } };
const base = makeMock(read() || shopData); write(base.dump());
const api = { demo: true, installable: true, split: true, watch: fn => addEventListener('storage', e => { if (e.key === KEY) fn(); }) };
// 每次都先讀最新資料再執行，兩個分頁同時開著也會一致
for (const k of Object.keys(base)) if (!['demo', 'dump'].includes(k)) api[k] = async (...a) => { const m = makeMock(read()), r = await m[k](...a); write(m.dump()); return r; };
api.exportData = () => { const { bookings, ...rest } = read(); return rest; }; // 不含客人資料
start(api, { view: document.body.dataset.view || 'book' });
if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('./sw.js', import.meta.url)).catch(() => {});
