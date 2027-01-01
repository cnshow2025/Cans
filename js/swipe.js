// 把手指的滑動換成力道和方向（畫面和測試共用）
export const SPEED = { min: 300, max: 5500 };   // 每秒幾個像素：最輕和最重
// pts：[{x, y, t}]，t 是毫秒。rest：沙包在螢幕上的位置；target：架子中間的位置；scale：架子那裡一公尺有幾個像素
export function readSwipe(pts, rest, target, scale) {
  if (pts.length < 2) return null;
  const end = pts[pts.length - 1];
  let i = pts.length - 1;
  while (i > 0 && end.t - pts[i - 1].t <= 100) i--;   // 只看放開前的 0.1 秒
  if (i === pts.length - 1) return null;               // 停住才放開，不算丟
  const a = pts[i], dt = Math.max(8, end.t - a.t), dx = end.x - a.x, dy = a.y - end.y;
  const speed = Math.hypot(dx, dy) / dt * 1000;
  if (dy < 12 || dy < Math.abs(dx) * 0.5 || speed < SPEED.min) return null;   // 沒有往前滑
  // 沙包會飛向手指指的那條線上
  const x = (rest.x + dx / dy * (rest.y - target.y) - target.x) / scale;
  return { power: Math.min(1, (speed - SPEED.min) / (SPEED.max - SPEED.min)), x: Math.max(-1.3, Math.min(1.3, x)), speed };
}
