// 彈珠檯的圖案：檯面的畫、上面的燈箱。全部自己畫的
const FONT = '"Noto Sans TC", "PingFang TC", system-ui, sans-serif';
function title(g, text, x, y, size, a = '#ffd800', b = '#ff5a00', edge = '#7a1230') {
  g.save(); g.translate(x, y); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = edge; g.lineWidth = size * 0.26; g.strokeText(text, 0, 0); g.strokeStyle = '#fff'; g.lineWidth = size * 0.1; g.strokeText(text, 0, 0);
  const k = g.createLinearGradient(0, -size / 2, 0, size / 2); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillText(text, 0, 0); g.restore();
}
function cat(g, x, y, s) {   // 招財貓
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 7; g.strokeStyle = '#4a2440'; g.lineJoin = g.lineCap = 'round';
  const blob = (c, f) => { g.beginPath(); f(); g.fillStyle = c; g.fill(); g.stroke(); };
  blob('#fff8ea', () => g.ellipse(0, 150, 120, 118, 0, 0, 7));                                     // 身體
  blob('#fff8ea', () => { g.moveTo(92, 110); g.bezierCurveTo(150, 90, 142, 0, 128, -62); g.bezierCurveTo(120, -104, 190, -104, 186, -56); g.bezierCurveTo(182, 30, 190, 130, 104, 186); });   // 舉起來的手
  g.beginPath(); for (const i of [-1, 1]) { g.moveTo(157 + i * 11, -88); g.lineTo(157 + i * 11, -66); } g.stroke();
  for (const i of [-1, 1]) { blob('#fff8ea', () => { g.moveTo(i * 118, -60); g.lineTo(i * 108, -168); g.lineTo(i * 30, -118); g.closePath(); }); g.beginPath(); g.moveTo(i * 100, -88); g.lineTo(i * 96, -138); g.lineTo(i * 58, -112); g.closePath(); g.fillStyle = '#ff8fa8'; g.fill(); }
  blob('#fff8ea', () => g.ellipse(0, -18, 138, 112, 0, 0, 7));                                     // 頭
  g.fillStyle = '#f5a030'; g.beginPath(); g.ellipse(-78, -84, 38, 26, -0.6, 0, 7); g.fill();
  for (const i of [-1, 1]) { g.beginPath(); g.arc(i * 52, -18, 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.fillStyle = '#ffb3bf'; g.beginPath(); g.ellipse(i * 88, 20, 22, 14, 0, 0, 7); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(i * 104, 2); g.lineTo(i * 150, -8); g.moveTo(i * 106, 22); g.lineTo(i * 152, 26); g.stroke(); g.lineWidth = 7; }
  g.fillStyle = '#e0506a'; g.beginPath(); g.ellipse(0, 8, 11, 8, 0, 0, 7); g.fill(); g.beginPath(); g.arc(-16, 18, 16, 0, Math.PI); g.arc(16, 18, 16, 0, Math.PI); g.stroke();
  blob('#e0261c', () => { g.ellipse(0, 88, 96, 20, 0, 0, 7); }); blob('#ffd21f', () => g.arc(0, 108, 22, 0, 7)); g.beginPath(); g.moveTo(-20, 108); g.lineTo(20, 108); g.stroke();
  blob('#ffd21f', () => g.ellipse(-26, 190, 52, 66, 0.12, 0, 7)); g.save(); g.translate(-26, 190); g.rotate(0.12); g.fillStyle = '#7a3a08'; g.font = `900 58px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 0, 4); g.restore();
  g.restore();
}
// 檯面的畫。四種排法，四種天色
export function drawBoard(g, w, h, n) {
  const [sky, low, hill, hill2] = [['#1687e0', '#bfeaff', '#5cb53a', '#2f8f35'], ['#e8622a', '#ffe08a', '#b5772a', '#8a4a22'], ['#5a2fb8', '#ffb0d8', '#3f9a86', '#1f6f78'], ['#0f2a78', '#5f8fe8', '#3a5aa8', '#1f3878']][n];
  let k = g.createLinearGradient(0, 0, 0, h * 0.85); k.addColorStop(0, sky); k.addColorStop(1, low); g.fillStyle = k; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h * 0.5); g.fillStyle = '#ffffff1c'; for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(h, -90); g.lineTo(h, 90); g.fill(); } g.restore();
  for (const [x, y, c] of [[0.13, 0.3, '#ffe14a'], [0.84, 0.36, '#ff6f9f'], [0.2, 0.55, '#7ff0ff'], [0.78, 0.6, '#c6ff6a']]) { g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(x * w + Math.cos(a) * 26, y * h + Math.sin(a) * 26); g.lineTo(x * w + Math.cos(a) * 66, y * h + Math.sin(a) * 66); g.stroke(); } }
  g.fillStyle = '#ffffffd8'; for (const [x, y, s] of [[0.24, 0.2, 1], [0.7, 0.24, 1.2], [0.5, 0.3, 0.8]]) for (const [a, b, r] of [[-50, 0, 34], [0, -16, 46], [52, 0, 36], [0, 10, 40]]) { g.beginPath(); g.arc(x * w + a * s, y * h + b * s, r * s, 0, 7); g.fill(); }
  g.fillStyle = hill2; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.72); g.bezierCurveTo(w * 0.25, h * 0.6, w * 0.4, h * 0.8, w * 0.6, h * 0.7); g.bezierCurveTo(w * 0.8, h * 0.6, w * 0.9, h * 0.7, w, h * 0.68); g.lineTo(w, h); g.fill();
  cat(g, w * 0.46, h * 0.5, w / 1150);
  g.fillStyle = hill; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.82); g.bezierCurveTo(w * 0.2, h * 0.74, w * 0.35, h * 0.84, w * 0.5, h * 0.79); g.bezierCurveTo(w * 0.7, h * 0.72, w * 0.85, h * 0.85, w, h * 0.77); g.lineTo(w, h); g.fill();
  title(g, '夜市彈珠檯', w * 0.465, h * 0.11, w * 0.115);
}
// 太大的數字縮短：12000 → 1.2萬
const short = n => (n < 10000 ? String(n) : n < 1e6 ? `${Math.floor(n / 1000) / 10}萬` : `${Math.floor(n / 10000)}萬`);
// 七段數字
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcfgd'];
function digit(g, n, x, y, w, h, t) {
  const on = n < 0 ? '' : SEG[n], m = h / 2, L = { a: [x, y, w, t], d: [x, y + h - t, w, t], g: [x, y + m - t / 2, w, t], f: [x, y, t, m], b: [x + w - t, y, t, m], e: [x, y + m, t, m], c: [x + w - t, y + m, t, m] };
  for (const k in L) { const [a, b, c, d] = L[k], flat = c > d; g.fillStyle = on.includes(k) ? '#ff2a2a' : '#4a0c10'; g.beginPath(); g.roundRect(a + (flat ? 4 : 0), b + (flat ? 0 : 4), c - (flat ? 8 : 0), d - (flat ? 0 : 8), 5); g.fill(); }
}
// bet：一次打幾顆，中了就乘幾倍。燈箱：剩幾顆珠子、這次亮幾道中幾顆、這一關的進度
export function drawPanel(g, w, h, s) {
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#0b3fa8'); k.addColorStop(1, '#2a9df0'); g.fillStyle = k; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff14'; for (let i = 0; i < 14; i++) { g.save(); g.translate(w / 2, h * 1.1); g.rotate(-1.5 + i * 0.23); g.fillRect(-18, -w, 36, w); g.restore(); }
  const label = (t, x, y, size, c = '#fff') => { g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
  const box = (x, y, a, b, c, r = 16) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); };
  box(30, 28, 260, h - 56, '#d61f2c'); box(42, 74, 236, h - 142 + 12, '#16060a', 10); label('珠子', 160, 51, 34);
  const ds = String(Math.min(999999, s.balls)).padStart(3, ' '), dw = 219 / ds.length; for (let i = 0; i < ds.length; i++) digit(g, ds[i] === ' ' ? -1 : Number(ds[i]), 58 + i * dw, 88, dw * 0.79, h - 170, dw * 0.18);
  const pays = Object.entries(s.pay).sort((a, b) => b[0] - a[0]), step = (w - 340) / pays.length;
  label(s.on ? `亮 ${s.on} 道，中了得 ${s.pay[s.on] * s.bet} 顆` : s.idle || '按「開始」決定亮幾道', 310 + (w - 340) / 2, 51, 36, s.on ? '#ffe93b' : '#fff');
  pays.forEach(([on, pay], i) => { const x = 318 + step * (i + 0.5), y = h * 0.5, hot = Number(on) === (s.on || s.flash); g.beginPath(); g.arc(x, y, 54, 0, 7); g.fillStyle = hot ? '#fff6a8' : '#0a2f7a'; g.fill(); g.lineWidth = 9; g.strokeStyle = hot ? '#ffb400' : '#8fb8ff'; g.stroke(); const win = short(pay * s.bet); label(win, x, y - 4, [0, 58, 58, 46, 36, 30][Math.min(5, win.length)], hot ? '#c81e1e' : '#dbe8ff'); label(`${on} 道`, x, y + 36, 22, hot ? '#7a3a08' : '#9fc0ff'); });
  const y = h - 74; box(318, y, w - 348, 46, '#06205c', 23); const p = Math.min(1, s.won / s.goal); if (p > 0) box(318, y, Math.max(46, (w - 348) * p), 46, '#ffb400', 23); label(`第 ${s.level + 1} 關　${Math.min(s.won, s.goal)}／${s.goal} 顆`, 318 + (w - 348) / 2, y + 24, 32);
}
