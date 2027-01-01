// 音效：全部用程式合成，不用下載檔案
let ctx = null, out = null, noise = null, on = true;
// iPhone 開著靜音時，預設會連網頁的聲音一起關掉；改成 playback 就照樣有聲音（iOS 17 以上，其他手機沒有這個設定）
function session() { try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; } catch {} }
export function setOn(v) { on = v; session(); if (!v && tts) tts.cancel(); }
export function wake() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    session(); ctx = new A();
    out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
// 來電、切換 App 會把聲音打斷；每次點畫面都確認一下還醒著
for (const e of ['touchend', 'click']) addEventListener(e, wake, { passive: true });
const ready = () => on && ctx && ctx.state === 'running';
function tone(f, t, len, vol, type = 'sine', to = f) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + len);
}
function hiss(t, len, vol, type, freq, to = freq) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = type; f.Q.value = 1.2;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.2, len);
}
let busy = 0;
// 空罐子：幾個不成倍數的高音，敲得越重越響
export function clank(force) {
  if (!ready()) return;
  const t = ctx.currentTime;
  if (t - busy < 0.012) return;
  busy = t;
  const v = Math.min(0.3, 0.035 * force), f = 620 + Math.random() * 380;
  for (const [k, a, l] of [[1, 1, .22], [2.32, .7, .16], [3.87, .5, .11], [5.6, .3, .07]]) tone(f * k, t, l, v * a, k < 2 ? 'triangle' : 'sine');
  hiss(t, 0.03, v * 1.2, 'highpass', 3000);
}
export function thud(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.7, 0.09 * force); tone(150, t, 0.16, v, 'sine', 55); hiss(t, 0.09, v * 0.7, 'lowpass', 700); }
export function whoosh(power) { if (ready()) hiss(ctx.currentTime, 0.32, 0.1 + power * 0.2, 'bandpass', 500 + power * 700, 260); }
export function win() { if (!ready()) return; const t = ctx.currentTime; [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, t + i * 0.11, i === 6 ? 0.8 : 0.24, 0.16, 'triangle'); tone(f * 2, t + i * 0.11, 0.16, 0.05); }); }
export function lose() { if (!ready()) return; const t = ctx.currentTime; [392, 349, 294].forEach((f, i) => tone(f, t + i * 0.2, 0.32, 0.14, 'triangle')); }

// ===== 滾球 =====
let rumble = null;
// 球在木板上滾的聲音，越快越大聲；0 是停
export function roll(speed) {
  if (!ctx) return;
  if (!rumble) {
    if (!speed) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.Q.value = 2; g.gain.value = 0;
    s.connect(f).connect(g).connect(out); s.start();
    rumble = { f, g };
  }
  rumble.g.gain.setTargetAtTime(on ? Math.min(0.22, speed * 0.1) : 0, ctx.currentTime, 0.04);
  rumble.f.frequency.setTargetAtTime(120 + speed * 170, ctx.currentTime, 0.05);
}
export function knock(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.5, 0.2 * force); tone(330, t, 0.07, v, 'triangle', 210); hiss(t, 0.03, v * 0.6, 'bandpass', 1400); }
export function rim(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.35, 0.16 * force); tone(620, t, 0.05, v, 'triangle', 480); }
export function clack(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.5, 0.3 * force); tone(1900, t, 0.04, v, 'sine', 1500); hiss(t, 0.015, v, 'highpass', 4000); }
export function drop(n) { if (!ready()) return; const t = ctx.currentTime; tone(170, t, 0.16, 0.5, 'sine', 80); tone(440 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14][n] / 12), t + 0.05, 0.3, 0.16, 'triangle'); }
export function line() { if (!ready()) return; const t = ctx.currentTime; [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + 0.12 + i * 0.07, 0.3, 0.15, 'triangle')); }

// ===== 投籃機 =====
export function ring(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.3, 0.07 * force); for (const [f, a, l] of [[410, 1, .28], [1090, .6, .2], [1760, .35, .12]]) tone(f, t, l, v * a, 'triangle'); }
export function board(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.5, 0.1 * force); tone(210, t, 0.12, v, 'triangle', 130); hiss(t, 0.04, v * 0.7, 'bandpass', 900); }
export function bounce(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.35, 0.07 * force); tone(130, t, 0.1, v, 'sine', 70); }
export function swish(clean, n) { if (!ready()) return; const t = ctx.currentTime; hiss(t, 0.28, 0.32, 'bandpass', 2600, 900); const f = 523 * 2 ** (Math.min(n, 12) / 12); tone(f, t + 0.05, 0.2, 0.15, 'triangle'); if (clean) tone(f * 1.5, t + 0.12, 0.3, 0.15, 'triangle'); }
export function coin() { if (!ready()) return; const t = ctx.currentTime; for (const [f, d] of [[2093, 0], [2637, 0.09]]) { tone(f, t + d, 0.25, 0.16, 'triangle'); tone(f * 2.4, t + d, 0.1, 0.05); } for (let i = 0; i < 4; i++) hiss(t + 0.45 + i * 0.07, 0.03, 0.14, 'highpass', 3500); }
export function beep(high) { if (ready()) tone(high ? 1320 : 880, ctx.currentTime, high ? 0.4 : 0.13, 0.14, 'square'); }
export function buzzer() { if (!ready()) return; const t = ctx.currentTime; tone(196, t, 0.8, 0.2, 'sawtooth'); tone(233, t, 0.8, 0.14, 'square'); }
// 中文喊話：用手機內建的語音，不用下載檔案
const tts = window.speechSynthesis;
const talking = () => !!tts && tts.speaking;
const chinese = () => { const all = tts.getVoices().map(v => [v, v.lang.replace('_', '-').toLowerCase()]); return (all.find(([, l]) => l.startsWith('zh-tw')) || all.find(([, l]) => l.startsWith('cmn') || l.startsWith('zh-cn')) || all.find(([, l]) => l.startsWith('zh')) || [null])[0]; };
export function shout(text, vol = 1) {
  if (!on || !tts || tts.pending) return;   // 上一句還在排隊就不再加，才不會越喊越慢
  const u = new SpeechSynthesisUtterance(text), v = chinese();
  u.lang = v ? v.lang : 'zh-TW'; if (v) u.voice = v;
  u.rate = 1.25; u.pitch = 1.3; u.volume = vol; tts.speak(u);
}
// 先無聲講一次，讓手機把語音準備好，第一球才不會慢半拍
let warmed = false;
export function warmVoice() { if (!warmed && on && tts) { warmed = true; shout('好', 0); } }
// 投籃時的節奏：自己編的 16 拍循環。mode：null 停、'play'、'hot'（更快）
let beat = null, step = 0, next = 0;
export function music(mode) {
  if (beat && beat.mode === mode) return;
  if (!mode) { if (beat) clearInterval(beat.id); beat = null; return; }
  if (beat) { beat.mode = mode; return; }
  step = 0; next = 0;
  const bass = [0, 0, 12, 0, 3, 0, 12, 3, 5, 5, 17, 5, 7, 7, 10, 12], lead = [24, null, 27, 24, null, 31, null, 29, 24, null, 27, null, 34, 31, 29, 27], f = n => 55 * 2 ** (n / 12);
  beat = { mode, id: setInterval(() => {
    if (!ready() || document.hidden) { next = 0; return; }
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.25) {
      const t = next, q = talking() ? 0.4 : 1, i = step % 16, bar = Math.floor(step / 16) % 4;
      if (i % 4 === 0) tone(120, t, 0.14, 0.26 * q, 'sine', 42);
      if (i % 8 === 4) hiss(t, 0.11, 0.12 * q, 'bandpass', 1800);
      if (i % 2) hiss(t, 0.03, 0.035 * q, 'highpass', 7000);
      tone(f(bass[i] + (bar === 3 ? -2 : 0)), t, 0.13, 0.085 * q, 'sawtooth');
      if (bar % 2 && lead[i] !== null) tone(f(lead[i] + (bar === 3 ? -2 : 0)) * 2, t, 0.12, 0.03 * q, 'square');
      next += 60 / (beat.mode === 'hot' ? 164 : 132) / 4; step++;
    }
  }, 60) };
}

// ===== 彈珠檯 =====
let pinAt = 0;
export function tick() { if (ready()) tone(1500, ctx.currentTime, 0.03, 0.07, 'square'); }
let look = 'cat';
export function marbleStyle(id) { look = id; }   // 每種機台的聲音不一樣
export function pin(force) {
  if (!ready()) return;
  const t = ctx.currentTime; if (t - pinAt < 0.01) return; pinAt = t;
  const v = Math.min(0.22, 0.05 + 0.14 * force), r = Math.random();
  if (look === 'wood') { tone(1150 + r * 500, t, 0.05, v * 1.3, 'triangle', 800); hiss(t, 0.02, v * 1.1, 'bandpass', 2200); return; }   // 玻璃珠敲鐵釘，叩叩聲
  if (look === 'neon') { tone([659, 784, 988, 1175, 1319][Math.floor(r * 5)], t, 0.14, v * 0.8, 'square'); tone([1319, 1568, 1976][Math.floor(r * 3)], t + 0.03, 0.18, v * 0.5, 'sine'); return; }
  const f = (look === 'retro' ? 3300 : 2600) + r * 1500; tone(f, t, look === 'retro' ? 0.1 : 0.16, v, 'sine'); tone(f * 2.76, t, 0.07, v * 0.5); hiss(t, 0.012, v * 0.7, 'highpass', 5000);
}
export function boing(force) { if (!ready()) return; const t = ctx.currentTime, v = Math.min(0.3, 0.1 + 0.15 * force); if (look === 'wood') tone(300, t, 0.09, v * 1.3, 'triangle', 190); else if (look === 'neon') tone(196, t, 0.2, v * 0.7, 'sawtooth', 784); else tone(260, t, 0.16, v, 'triangle', 420); }
export function spring(power) { if (!ready()) return; const t = ctx.currentTime; tone(120, t, 0.12, 0.35 + power * 0.2, 'triangle', 60); tone(900, t, 0.25, 0.08 + power * 0.08, 'sawtooth', 380); hiss(t, 0.1, 0.25, 'bandpass', 1600); }
export function slide() { if (!ready()) return; const t = ctx.currentTime; tone(210, t, 0.09, 0.3, 'triangle', 120); hiss(t, 0.05, 0.25, 'bandpass', 900); }
// 贏到的珠子一顆一顆掉進盒子
export function payout(n) { if (!ready()) return; const t = ctx.currentTime; for (let i = 0; i < n; i++) { const a = t + 0.15 + i * 0.07, f = 2100 + Math.random() * 1400; if (look === 'wood') { tone(1500 + Math.random() * 900, a, 0.06, 0.16, 'triangle'); hiss(a, 0.02, 0.2, 'bandpass', 2600); continue; } if (look === 'neon') { tone(523 * 2 ** ([0, 3, 7, 10, 12, 15][i % 6] / 12), a, 0.16, 0.13, 'sawtooth'); continue; } tone(f, a, 0.1, 0.12); hiss(a, 0.03, 0.22, 'highpass', 3200); tone(523 * 2 ** ([0, 4, 7, 12][i % 4] / 12), a, 0.12, 0.09, 'square'); } }

// ===== 氣墊球 =====
let puckAt = 0, blow = null;
export function puck(force, two) { if (!ready()) return; const t = ctx.currentTime; if (t - puckAt < 0.015) return; puckAt = t; const v = Math.min(0.55, 0.12 + 0.14 * force), f = two ? 1900 : 1350; tone(f + Math.random() * 150, t, 0.05, v, 'triangle', f * 0.75); hiss(t, 0.02, v * 0.9, 'highpass', 3200); tone(240, t, 0.05, v * 0.6, 'sine', 140); }
export function cushion(force) { if (!ready()) return; const t = ctx.currentTime; if (t - puckAt < 0.015) return; puckAt = t; const v = Math.min(0.4, 0.06 + 0.11 * force); tone(720, t, 0.045, v, 'triangle', 520); hiss(t, 0.018, v * 0.7, 'bandpass', 2400); }
export function goal(good) { if (!ready()) return; const t = ctx.currentTime; tone(150, t, 0.18, 0.5, 'sine', 60); hiss(t, 0.14, 0.3, 'lowpass', 900); (good ? [659, 880, 1175, 1568] : [440, 349, 262]).forEach((f, i) => tone(f, t + 0.1 + i * 0.09, 0.26, 0.15, 'square')); }
export function siren() { if (!ready()) return; const t = ctx.currentTime; for (let i = 0; i < 4; i++) { tone(620, t + i * 0.3, 0.15, 0.13, 'sawtooth', 1180); tone(1180, t + 0.15 + i * 0.3, 0.15, 0.13, 'sawtooth', 620); } }
// 檯子吹氣的聲音，很小聲。1 開、0 關
export function air(v) {
  if (!ctx) return;
  if (!blow) { if (!v) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); blow = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.5; blow.gain.value = 0; s.connect(f).connect(blow).connect(out); s.start(); }
  blow.gain.setTargetAtTime(v && on ? 0.018 : 0, ctx.currentTime, 0.15);
}
