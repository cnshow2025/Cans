// 音效：全部用程式合成，不用下載檔案
let ctx = null, out = null, noise = null, on = true;
export function setOn(v) { on = v; }
export function wake() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ctx = new A();
    out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume();
}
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
