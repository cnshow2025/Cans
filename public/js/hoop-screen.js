// 籃框後面那一整片大螢幕：倒數、分數、動畫。每秒重畫約 20 次
import * as T from '../vendor/three.js';

const W = 400, H = 720, FONT = '"Noto Sans TC", "PingFang TC", system-ui, sans-serif', NUM = '"Arial Black", "Roboto", system-ui, sans-serif';
// 每一關的配色：[底色, 光芒, 點綴]
const LOOK = [['#1b0f6b', '#3d2be0', '#22e0ff'], ['#06405a', '#0c8f9c', '#6dff8a'], ['#5a0a4e', '#c21f86', '#ffd93b']], HOT = ['#7a0d06', '#f0471c', '#ffe14a'];

// every：多久重畫一次（秒）
export function createScreen(every) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
  let s = { on: false, time: 45, score: 0, goal: 40, hot: false, stage: 0, streak: 0, label: '過關分數', tag: '第 1 關' }, wait = 0, t = 0, say = null;
  const text = (str, x, y, size, fill, edge, font = FONT, tilt = 0, w = 0.16) => {
    g.save(); g.translate(x, y); g.rotate(tilt); g.font = `900 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (edge) { g.strokeStyle = edge; g.lineWidth = size * w; g.strokeText(str, 0, 0); }
    g.fillStyle = fill; g.fillText(str, 0, 0); g.restore();
  };
  const ball = (x, y, r, a) => {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#ff8a2b'; g.fill(); g.strokeStyle = '#2a0f08'; g.lineWidth = r * 0.09; g.stroke();
    g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke();
    for (const k of [-1, 1]) { g.beginPath(); g.arc(k * r * 1.25, 0, r * 0.9, k > 0 ? Math.PI * 0.72 : -Math.PI * 0.28, k > 0 ? Math.PI * 1.28 : Math.PI * 0.28); g.stroke(); }
    g.restore();
  };
  function star(x, y, r, n, fill, a) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const k = i % 2 ? r * 0.72 : r, q = a + i * Math.PI / n; g.lineTo(x + Math.cos(q) * k * 1.25, y + Math.sin(q) * k); } g.closePath(); g.fillStyle = fill; g.fill(); }
  function flame(y, h, col, sp, n) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= n; i++) { const x = i * W / n; g.lineTo(x - W / n / 2, y + h * 0.45); g.lineTo(x, y - Math.abs(Math.sin(i * 2.3 + t * sp)) * h); } g.lineTo(W, H); g.fill(); }

  function draw() {
    const [base, ray, pop] = s.hot ? HOT : LOOK[s.stage] || LOOK[0], cx = W / 2, cy = H * 0.5;
    const k = g.createRadialGradient(cx, cy, 20, cx, cy, H * 0.62); k.addColorStop(0, ray); k.addColorStop(1, base); g.fillStyle = k; g.fillRect(0, 0, W, H);
    // 轉動的光芒和往外衝的線
    g.fillStyle = `${pop}2e`; const spin = t * (s.hot ? 0.9 : 0.35);
    for (let i = 0; i < 12; i++) { const a = spin + i * Math.PI / 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 800, cy + Math.sin(a) * 800); g.lineTo(cx + Math.cos(a + 0.24) * 800, cy + Math.sin(a + 0.24) * 800); g.fill(); }
    g.lineCap = 'round'; for (let i = 0; i < 22; i++) { const a = i * 2.4, d = ((t * (0.5 + i % 3 * 0.25) + i * 0.37) % 1), r = 60 + d * 420; g.strokeStyle = i % 2 ? '#ffffffb0' : pop; g.lineWidth = 1 + d * 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r + 20 + d * 60), cy + Math.sin(a) * (r + 20 + d * 60)); g.stroke(); }
    // 城市和看台
    if (s.hot) { flame(H * 0.72, 90, '#ff7a1a', 5, 9); flame(H * 0.8, 80, '#ffd23e', 7, 8); }
    else { g.fillStyle = '#0b0730'; for (let i = 0; i < 11; i++) { const h = 60 + (i * 53) % 90; g.fillRect(i * 38 - 6, H - 130 - h, 34, h + 140); } g.fillStyle = pop; for (let i = 0; i < 46; i++) if ((i + Math.floor(t * 2)) % 5) g.fillRect((i * 61) % W, H - 150 - (i * 37) % 80, 5, 7); }

    if (!s.on) {   // 沒人玩：招攬客人
      const y = 330 - Math.abs(Math.sin(t * 2.6)) * 90; ball(cx, y, 62, t * 2);
      text('來投籃！', cx, 118 + Math.sin(t * 3) * 6, 78, '#fff', '#e0218a', FONT, -0.06);
      text('連進加分', cx, 545, 50, pop, '#12063c', FONT, 0.05);
      if (t % 1.2 < 0.8) text('請投 10 元', cx, 640, 56, '#ffe14a', '#8a1200');
    } else {
      // 上面的計分列
      g.fillStyle = '#080418e8'; g.fillRect(0, 0, W, 178); g.fillStyle = pop; g.fillRect(0, 178, W, 6);
      text(s.label, 66, 24, 25, '#fff'); text(s.goal, 66, 78, 60, '#4dd8ff', null, NUM); text('目前分數', W - 66, 24, 25, '#fff'); text(s.score, W - 66, 78, 60, s.score >= s.goal ? '#ffe14a' : '#6dff9a', null, NUM);
      const sec = Math.floor(s.time), dec = String(Math.floor(s.time * 100) % 100).padStart(2, '0');
      text(sec, cx - 2, 78, 104, s.hot ? '#ff5a3c' : '#fff', '#2a0f6b', NUM, 0, 0.1); text(`.${dec}`, cx + 40, 146, 30, s.hot ? '#ff8a6a' : '#cfd4ff', null, NUM);
      g.fillStyle = '#ffffff30'; g.fillRect(14, 124, 116, 14); g.fillStyle = s.score >= s.goal ? '#ffe14a' : '#6dff9a'; g.fillRect(14, 124, 116 * Math.min(1, s.score / Math.max(1, s.goal)), 14);
      text(s.tag, W - 66, 134, 28, pop);
      if (s.hot) text('三分球時間', cx, H - 58, 60, '#fff', '#b01200', FONT, Math.sin(t * 8) * 0.03);
      else if (s.streak >= 2) { text(`${s.streak} 連進`, cx, H - 76, 62, '#fff', '#e0218a', FONT, -0.05); for (let i = 0; i < 8; i++) { g.fillStyle = i < s.streak ? pop : '#ffffff30'; g.fillRect(cx - 116 + i * 29, H - 30, 24, 14); } }
      else ball(cx, H - 78, 40, t * 2);
    }
    if (say) { const p = Math.min(1, say.t / 0.12), out = Math.max(0, say.t - 0.75) * 4, z = (0.4 + p * 0.6 + (p === 1 ? 0 : 0.25)); if (out < 1) { g.globalAlpha = 1 - out; star(cx, 320, 128 * z, 13, say.color, t * 0.6); star(cx, 320, 104 * z, 13, '#fff', -t * 0.6); text(say.text, cx, 324, say.size * z, say.color, '#1b0633', FONT, -0.08, 0.2); g.globalAlpha = 1; } }
    tex.needsUpdate = true;
  }
  return {
    tex,
    set(v) { Object.assign(s, v); },
    say(str, color) { say = { text: str, color, t: 0, size: str.length > 3 ? 74 : 100 }; },
    frame(dt) { t += dt; if (say) say.t += dt; if ((wait -= dt) <= 0) { wait = every; draw(); } },
  };
}
