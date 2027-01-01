// 離線和自動更新。idle()：現在可以重新整理嗎（遊戲進行中不行）
export function autoUpdate(idle = () => true) {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  let had = !!navigator.serviceWorker.controller;   // 第一次安裝不用重新整理
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had) { const go = () => (idle() ? location.reload() : setTimeout(go, 1000)); go(); }
    had = true;
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
}

// 換頁。瀏覽器只准「沒有換過頁紀錄」的網頁關掉自己，所以換頁不留紀錄，「結束遊戲」才關得掉。
// 不留紀錄，手機的返回鍵就要自己接（CloseWatcher）；太舊的瀏覽器沒有它，就照一般方式換頁
const swap = 'CloseWatcher' in window;
export const goTo = url => { if (swap) location.replace(url); else location.href = url; };
// 按手機的返回鍵時做什麼。
// 玩的時候手指滑出螢幕再滑回來，手機會當成「返回」，所以比賽中（playing() 是 true）第一次返回不離開，只提示；2.5 秒內再一次才等於按左上角的按鈕
const inGame = () => { const h = document.getElementById('hud'); return !!h && !h.hidden; };
export function onBack(fn, playing = inGame) {
  let last = -1e9, held = false;
  const back = leave => {
    if (!playing()) return leave();
    const now = performance.now(), again = now - last < 2500; last = again ? -1e9 : now;
    if (again) { const b = document.getElementById('leaveBtn'); if (b) b.click(); } else hint(`再返回一次就${(document.getElementById('leaveBtn') || {}).textContent || '離開'}`);
  };
  if (swap) { const arm = () => { new CloseWatcher().onclose = () => { arm(); back(fn); }; }; arm(); return; }
  // 沒有 CloseWatcher 的手機（iPhone、舊版瀏覽器）：比賽中多墊一頁紀錄，返回時只會退掉那一頁
  const hold = () => { if (!held && playing()) { held = true; history.pushState({ hold: 1 }, ''); } };
  addEventListener('pointerup', () => setTimeout(hold, 0));
  addEventListener('popstate', () => { if (!held) return; held = false; hold(); back(() => history.back()); });
}
let note = null, gone = 0;
function hint(text) {
  if (!note) { note = document.createElement('div'); note.setAttribute('role', 'status'); note.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;padding:10px 20px;border-radius:24px;background:#000c;color:#fff;font-size:18px;font-weight:700;white-space:nowrap;pointer-events:none'; document.body.append(note); }
  note.textContent = text; note.hidden = false; clearTimeout(gone); gone = setTimeout(() => { note.hidden = true; }, 1800);
}
// 全螢幕時，手機的邊緣手勢比較不會誤觸。要在按按鈕的時候呼叫；已經是全螢幕或手機不支援就不做事
export function fullScreen() {
  const e = document.documentElement;
  if (document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches || !matchMedia('(pointer: coarse)').matches || !e.requestFullscreen) return;
  e.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}
