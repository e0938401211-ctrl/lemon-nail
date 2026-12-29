import { start } from './app.js?v=c3263c50';
import { makeFire } from './fire.js?v=c3263c50';

// 這段只用來識別專案，可以公開；真正的權限由 firestore.rules 控制
const api = makeFire({ apiKey: 'AIzaSyCXTWL3EuEAhOYKGQDNgdqHuUIVQ8vF_dY', authDomain: 'lemon-nail.firebaseapp.com', projectId: 'lemon-nail', storageBucket: 'lemon-nail.firebasestorage.app', messagingSenderId: '937329110897', appId: '1:937329110897:web:cb2dccd03393cad9c010d0' });
start(api, { view: document.body.dataset.view || 'book' }).catch(e => {
  const p = document.createElement('p'); p.style.cssText = 'padding:40px 20px;text-align:center;font-size:18px';
  p.textContent = e.code === 'net' ? '連線失敗，請重新整理。Lỗi kết nối, vui lòng tải lại.' : '線上預約準備中，請稍後再來。Trang đặt lịch đang được chuẩn bị.';
  document.getElementById('app').replaceChildren(p);
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('./sw.js', import.meta.url)).catch(() => {});
