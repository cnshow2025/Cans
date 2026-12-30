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
// 按手機的返回鍵時做什麼
export function onBack(fn) { if (swap) new CloseWatcher().onclose = fn; }
