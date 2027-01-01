// 彈珠檯的圖案：四種機台的檯面、燈箱、背景。全部自己畫的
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
// ===== 招財貓 =====
function catBoard(g, w, h, n) {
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
// ===== 古早味木檯 =====
// 直的木紋。base 底色、dark 紋路的顏色
export function grain(g, w, h, base, dark, n = 90) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const x = (i * 97.3) % w, a = 0.05 + (i % 5) * 0.035; g.strokeStyle = dark; g.globalAlpha = a; g.lineWidth = 1 + (i % 4) * 1.6; g.beginPath(); g.moveTo(x, -10); g.bezierCurveTo(x + 14 * Math.sin(i), h * 0.3, x - 16 * Math.cos(i * 2), h * 0.65, x + 8 * Math.sin(i * 3), h + 10); g.stroke(); }
  g.globalAlpha = 1;
}
function woodBoard(g, w, h, n) {
  const [base, paint, leaf] = [['#e2b779', '#c62a1e', '#2f7d4a'], ['#d9a866', '#1f5f9e', '#c8702a'], ['#e6c189', '#b02a5a', '#2a7f7a'], ['#c99a62', '#7a2a1e', '#3f5f2a']][n];
  for (let i = 0; i < 5; i++) { g.save(); g.beginPath(); g.rect(i * w / 5, 0, w / 5 + 1, h); g.clip(); g.translate(i * 61, 0); grain(g, w, h, base, '#7a4314', 110); g.restore(); g.fillStyle = '#5a300e70'; g.fillRect(i * w / 5 - 2, 0, 4, h); }   // 五片木板
  const k = g.createRadialGradient(w / 2, h * 0.45, h * 0.2, w / 2, h * 0.5, h * 0.75); k.addColorStop(0, '#fff2d000'); k.addColorStop(1, '#4a220a66'); g.fillStyle = k; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.88; g.lineCap = g.lineJoin = 'round';
  // 手寫招牌
  g.fillStyle = paint; g.font = `900 ${w * 0.105}px "DFKai-SB", "BiauKai", "Kaiti TC", "STKaiti", ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('古早味彈珠檯', w * 0.465, h * 0.115);
  g.strokeStyle = paint; g.lineWidth = 7; g.beginPath(); g.moveTo(w * 0.15, h * 0.165); g.quadraticCurveTo(w * 0.46, h * 0.18, w * 0.78, h * 0.163); g.stroke();
  // 大紅圓，中間一個陀螺
  const cx = w * 0.465, cy = h * 0.5, r = w * 0.25; g.fillStyle = paint; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = base; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, r * 0.9, 0, 7); g.stroke();
  g.save(); g.translate(cx, cy); g.rotate(0.16); g.scale(r, r);
  const body = () => { g.beginPath(); g.moveTo(-0.52, -0.16); g.bezierCurveTo(-0.56, 0.2, -0.16, 0.3, -0.05, 0.58); g.lineTo(0.05, 0.58); g.bezierCurveTo(0.16, 0.3, 0.56, 0.2, 0.52, -0.16); g.closePath(); };
  g.fillStyle = '#5a300e'; g.beginPath(); g.moveTo(-0.05, 0.56); g.lineTo(0, 0.74); g.lineTo(0.05, 0.56); g.fill(); g.fillRect(-0.045, -0.58, 0.09, 0.36); g.beginPath(); g.arc(0, -0.58, 0.075, 0, 7); g.fill();
  g.fillStyle = '#f6e3b8'; body(); g.fill(); g.save(); body(); g.clip(); g.fillStyle = leaf; g.fillRect(-1, 0.02, 2, 0.11); g.fillRect(-1, 0.24, 2, 0.08); g.restore();
  g.fillStyle = '#fff3d0'; g.beginPath(); g.ellipse(0, -0.16, 0.52, 0.14, 0, 0, 7); g.fill(); g.strokeStyle = leaf; g.lineWidth = 0.05; g.beginPath(); g.ellipse(0, -0.16, 0.34, 0.085, 0, 0, 7); g.stroke(); g.fillStyle = '#5a300e'; g.fillRect(-0.045, -0.34, 0.09, 0.18); g.restore();
  g.strokeStyle = '#f6e3b8'; g.lineWidth = 6; for (const [a, b] of [[2.5, 3.1], [-0.15, 0.45]]) { g.beginPath(); g.arc(cx, cy, r * 0.74, a, b); g.stroke(); }
  // 梅花
  const plum = (x, y, q, c) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(a) * q * 0.62, y + Math.sin(a) * q * 0.62, q * 0.44, 0, 7); g.fill(); } g.fillStyle = '#f6e3b8'; g.beginPath(); g.arc(x, y, q * 0.24, 0, 7); g.fill(); };
  for (const [x, y, q] of [[0.1, 0.33, 46], [0.17, 0.4, 30], [0.83, 0.34, 46], [0.77, 0.41, 30], [0.11, 0.66, 38], [0.82, 0.67, 38]]) plum(x * w, y * h, q, x < 0.5 ? paint : leaf);
  g.globalAlpha = 1;
  g.fillStyle = '#5a300e'; for (let i = 0; i < 40; i++) g.fillRect((i * 173) % w, (i * 311) % h, 3 + i % 4, 2);   // 用舊的小刮痕
}
// ===== 昭和柏青哥 =====
function retroBoard(g, w, h, n) {
  const [bg, ring, pet, pet2] = [['#f6ead0', '#1f9a96', '#f0702a', '#f7c232'], ['#dff0ea', '#e8632c', '#1f8f9a', '#f5d04a'], ['#fbe3dc', '#5a7fc8', '#e0457a', '#f6b73c'], ['#e9efcf', '#8a4a9a', '#3fa06a', '#f58a3a']][n];
  g.fillStyle = ring; g.fillRect(0, 0, w, h); const cx = w * 0.465, cy = h * 0.47;
  g.fillStyle = '#ffffff26'; for (let y = 0; y < h; y += 46) for (let x = (y / 46) % 2 * 23; x < w; x += 46) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r * w, 0, 7); g.fill(); };
  disc(0.475, '#fff8e8'); disc(0.458, pet); disc(0.436, bg);
  g.save(); g.translate(cx, cy); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = i % 2 ? '#ffffff70' : `${ring}30`; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.43, -w * 0.084); g.arc(0, 0, w * 0.436, -0.194, 0.194); g.closePath(); g.fill(); }
  for (const [num, r, len, wid, c, o] of [[12, 0.15, 0.085, 0.045, pet, 0], [12, 0.12, 0.07, 0.038, pet2, Math.PI / 12], [8, 0.07, 0.05, 0.03, '#fff8e8', 0]]) for (let i = 0; i < num; i++) { g.save(); g.rotate(i * 2 * Math.PI / num + o); g.translate(0, -r * w); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, wid * w, len * w, 0, 0, 7); g.fill(); g.strokeStyle = '#00000020'; g.lineWidth = 4; g.stroke(); g.restore(); }
  g.fillStyle = ring; g.beginPath(); g.arc(0, 0, w * 0.066, 0, 7); g.fill(); g.fillStyle = pet2; g.beginPath(); g.arc(0, 0, w * 0.046, 0, 7); g.fill(); g.restore();
  // 鬱金香
  const tulip = (x, y, s, c) => { g.save(); g.translate(x * w, y * h); g.scale(s, s); g.strokeStyle = '#2f8a4a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 20); g.lineTo(0, 110); g.stroke(); g.fillStyle = '#3fa05a'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 26, 74, 12, 36, d * 0.6, 0, 7); g.fill(); } g.fillStyle = c; g.beginPath(); g.moveTo(-44, -44); g.lineTo(-20, -18); g.lineTo(0, -56); g.lineTo(20, -18); g.lineTo(44, -44); g.bezierCurveTo(56, 20, 24, 40, 0, 40); g.bezierCurveTo(-24, 40, -56, 20, -44, -44); g.fill(); g.strokeStyle = '#00000025'; g.lineWidth = 4; g.stroke(); g.restore(); };
  tulip(0.085, 0.67, 0.8, pet); tulip(0.845, 0.67, 0.8, pet); tulip(0.29, 0.665, 0.62, pet2); tulip(0.64, 0.665, 0.62, pet2);
  g.save(); g.translate(w * 0.465, h * 0.1); g.fillStyle = '#fff8e8'; g.strokeStyle = pet; g.lineWidth = 9; g.beginPath(); g.roundRect(-w * 0.27, -52, w * 0.54, 104, 52); g.fill(); g.stroke(); g.fillStyle = ring; g.font = `900 ${w * 0.072}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('昭和彈珠俱樂部', 0, 4); g.restore();
}
// ===== 霓虹未來 =====
function neonBoard(g, w, h, n) {
  const [a, b, sun] = [['#ff2bd6', '#19e3ff', '#ff8a3c'], ['#19ff9e', '#8a5bff', '#ffe14a'], ['#ffb02b', '#ff2b6a', '#fff07a'], ['#5b7bff', '#ff4bff', '#7affff']][n];
  let k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#05031a'); k.addColorStop(0.55, '#1c0b45'); k.addColorStop(0.72, '#4a1468'); k.addColorStop(0.73, '#0a0524'); k.addColorStop(1, '#07031a'); g.fillStyle = k; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.25 + (i % 5) * 0.14; g.fillRect((i * 197) % w, (i * 89) % (h * 0.5), 2 + i % 3, 2 + i % 3); } g.globalAlpha = 1;
  const glow = (c, blur) => { g.shadowColor = c; g.shadowBlur = blur; };
  // 條紋太陽
  const cx = w * 0.465, cy = h * 0.52, r = w * 0.27; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); glow(a, 60); k = g.createLinearGradient(0, cy - r, 0, cy + r); k.addColorStop(0, sun); k.addColorStop(0.7, a); k.addColorStop(1, '#4a1468'); g.fillStyle = k; g.fill(); g.restore(); g.fillStyle = '#250c50'; for (let i = 0; i < 6; i++) g.fillRect(cx - r, cy + i * r * 0.16, r * 2, 5 + i * 4);
  // 城市
  for (const [hue, base, amp, step] of [['#1a0c44', 0.6, 0.2, 74], ['#0a0524', 0.66, 0.15, 58]]) for (let x = -10, i = 0; x < w; x += step, i++) { const t = h * (base - amp * (0.25 + ((i * 7) % 10) / 13)); g.fillStyle = hue; g.fillRect(x, t, step - 4, h * 0.73 - t); g.fillStyle = i % 3 ? `${b}90` : `${a}90`; for (let y = t + 14; y < h * 0.72; y += 24) for (let q = 10; q < step - 14; q += 16) if ((i * 5 + y * 3 + q) % 7 < 3) g.fillRect(x + q, y, 7, 10); }
  // 地上的格線
  g.strokeStyle = b; g.lineWidth = 3; glow(b, 14); const hz = h * 0.73; for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(cx + i * 30, hz); g.lineTo(cx + i * 190, h); g.stroke(); } for (let i = 0; i < 8; i++) { const y = hz + (h - hz) * (i / 8) ** 1.7; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  // 燈管字
  g.font = `900 ${w * 0.12}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; glow(a, 46); g.strokeStyle = a; g.lineWidth = 12; g.strokeText('霓虹彈珠', cx, h * 0.115); glow('#fff', 8); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeText('霓虹彈珠', cx, h * 0.115); g.shadowBlur = 0;
}
const BOARDS = { cat: catBoard, wood: woodBoard, retro: retroBoard, neon: neonBoard };
export const drawBoard = (style, g, w, h, n) => BOARDS[style](g, w, h, n);

// 機台後面的背景
export function drawSky(style, g, w, h) {
  const [a, b, dots] = { cat: ['#0e0a1e', '#4a2050', ['255,190,80', '255,90,140', '90,210,255', '255,240,205']], wood: ['#2a1508', '#7a3c14', ['255,190,90', '255,150,60', '255,225,160', '230,90,50']], retro: ['#123a3e', '#2f7a78', ['255,240,205', '255,180,110', '190,240,230', '255,210,120']], neon: ['#03020c', '#150a34', ['255,43,214', '25,227,255', '120,80,255', '255,43,214']] }[style];
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(0, 0, w, h);
  if (style === 'retro') { g.strokeStyle = '#ffffff14'; g.lineWidth = 10; for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 * 40; x < w + 40; x += 80) for (const r of [12, 26, 40]) { g.beginPath(); g.arc(x, y + 40, r, Math.PI, 0); g.stroke(); } return; }   // 青海波
  for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${dots[i % 4]},${0.06 + (i % 5) * 0.05})`; g.beginPath(); g.arc((i * 197) % w, (i * 113) % h, 4 + (i % 6) * 3, 0, 7); g.fill(); }
}

// ===== 燈箱 =====
// 太大的數字縮短：12000 → 1.2萬
const short = n => (n < 10000 ? String(n) : n < 1e6 ? `${Math.floor(n / 1000) / 10}萬` : `${Math.floor(n / 10000)}萬`);
// 七段數字
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcfgd'];
function segment(g, n, x, y, w, h, c) {
  const t = w * 0.22, on = n < 0 ? '' : SEG[n], m = h / 2, L = { a: [x, y, w, t], d: [x, y + h - t, w, t], g: [x, y + m - t / 2, w, t], f: [x, y, t, m], b: [x + w - t, y, t, m], e: [x, y + m, t, m], c: [x + w - t, y + m, t, m] };
  for (const k in L) { const [a, b, q, d] = L[k], flat = q > d; g.fillStyle = on.includes(k) ? c.on : c.off; g.beginPath(); g.roundRect(a + (flat ? 4 : 0), b + (flat ? 0 : 4), q - (flat ? 8 : 0), d - (flat ? 0 : 8), 5); g.fill(); }
}
// 翻牌數字、手寫數字
function card(g, n, x, y, w, h, c) { g.fillStyle = c.card; g.beginPath(); g.roundRect(x - w * 0.1, y, w * 1.2, h, 8); g.fill(); if (n >= 0) { g.fillStyle = c.on; g.font = `900 ${Math.min(h * 0.86, w * 1.6)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + w / 2, y + h * 0.54); } if (c.split) { g.fillStyle = c.split; g.fillRect(x - w * 0.1, y + h / 2 - 2, w * 1.2, 4); } }
const LOOK = {
  cat: { bg: ['#0b3fa8', '#2a9df0'], ray: '#ffffff14', box: '#d61f2c', boxIn: '#16060a', label: '#fff', hint: '#fff', hot: '#ffe93b', on: '#ff2a2a', off: '#4a0c10', digit: segment, off1: '#0a2f7a', line1: '#8fb8ff', text1: '#dbe8ff', sub1: '#9fc0ff', on1: '#fff6a8', lineOn: '#ffb400', textOn: '#c81e1e', subOn: '#7a3a08', bar: '#06205c', fill: '#ffb400', barText: '#fff' },
  wood: { wood: true, box: '#8a2a18', boxIn: '#3a1a0a', label: '#ffe9c0', hint: '#4a220a', hot: '#b3121f', on: '#8a1a10', card: '#f0d9a8', digit: card, off1: '#e8c68c', line1: '#7a4314', text1: '#5a300e', sub1: '#8a5a2a', on1: '#c62a1e', lineOn: '#5a1008', textOn: '#fff3d0', subOn: '#ffd9a8', bar: '#6a3a14', fill: '#c62a1e', barText: '#fff3d0' },
  retro: { bg: ['#fff6e0', '#f3dcae'], ray: '#1f9a9614', box: '#1f9a96', boxIn: '#0f4a4a', label: '#fff8e8', hint: '#7a4a2a', hot: '#d6401c', on: '#2a2018', card: '#fff8e8', split: '#00000038', digit: card, off1: '#fff', line1: '#1f9a96', text1: '#1f7a78', sub1: '#5a9a96', on1: '#f0702a', lineOn: '#b8400c', textOn: '#fff', subOn: '#ffe6c8', bar: '#c9a876', fill: '#f0702a', barText: '#3a2010' },
  neon: { bg: ['#05031a', '#1a0a3c'], ray: '#19e3ff0c', box: '#19e3ff', boxIn: '#020812', label: '#02121a', hint: '#9fefff', hot: '#ff6be6', on: '#19e3ff', off: '#08303c', digit: segment, off1: '#0a0626', line1: '#5a3ab8', text1: '#b9a5ff', sub1: '#7a68c8', on1: '#ff2bd6', lineOn: '#fff', textOn: '#fff', subOn: '#ffd0f6', bar: '#120a34', fill: '#ff2bd6', barText: '#e6fbff' },
};
// s.bet：一次打幾顆，中了就乘幾倍。顯示剩幾顆珠子、這次亮幾道中幾顆、這一關的進度
export function drawPanel(style, g, w, h, s) {
  const c = LOOK[style];
  if (c.wood) grain(g, w, h, '#d9a866', '#7a4314', 70);
  else { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, c.bg[0]); k.addColorStop(1, c.bg[1]); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = c.ray; for (let i = 0; i < 14; i++) { g.save(); g.translate(w / 2, h * 1.1); g.rotate(-1.5 + i * 0.23); g.fillRect(-18, -w, 36, w); g.restore(); } }
  const label = (t, x, y, size, f) => { g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(t, x, y); };
  const box = (x, y, a, b, f, r = 16) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); };
  box(30, 28, 260, h - 56, c.box); box(42, 74, 236, h - 130, c.boxIn, 10); label('珠子', 160, 51, 34, c.label);
  const ds = String(Math.min(999999, s.balls)).padStart(3, ' '), dw = 219 / ds.length; for (let i = 0; i < ds.length; i++) c.digit(g, ds[i] === ' ' ? -1 : Number(ds[i]), 58 + i * dw, 88, dw * 0.79, h - 170, c);
  const pays = Object.entries(s.pay).sort((a, b) => b[0] - a[0]), step = (w - 340) / pays.length;
  label(s.on ? `亮 ${s.on} 道，中了得 ${s.pay[s.on] * s.bet} 顆` : s.idle || '按「開始」決定亮幾道', 310 + (w - 340) / 2, 51, 36, s.on ? c.hot : c.hint);
  pays.forEach(([on, pay], i) => { const x = 318 + step * (i + 0.5), y = h * 0.5, hot = Number(on) === (s.on || s.flash); g.beginPath(); g.arc(x, y, 54, 0, 7); g.fillStyle = hot ? c.on1 : c.off1; g.fill(); g.lineWidth = 9; g.strokeStyle = hot ? c.lineOn : c.line1; g.stroke(); const win = short(pay * s.bet); label(win, x, y - 4, [0, 58, 58, 46, 36, 30][Math.min(5, win.length)], hot ? c.textOn : c.text1); label(`${on} 道`, x, y + 36, 22, hot ? c.subOn : c.sub1); });
  const y = h - 74; box(318, y, w - 348, 46, c.bar, 23); const p = Math.min(1, s.won / s.goal); if (p > 0) box(318, y, Math.max(46, (w - 348) * p), 46, c.fill, 23); label(`第 ${s.level + 1} 關　${Math.min(s.won, s.goal)}／${s.goal} 顆`, 318 + (w - 348) / 2, y + 24, 32, c.barText);
}
