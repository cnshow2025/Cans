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
