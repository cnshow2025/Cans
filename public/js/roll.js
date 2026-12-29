// 九宮格滾球的流程
import * as P from './roll-physics.js';
import { createRollScene, COLORS } from './roll-scene.js';
import { readSwipe } from './swipe.js';
import * as Snd from './sound.js';
import { autoUpdate } from './pwa.js';

const $ = id => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, r = P.BALL.r, EDGE = P.TABLE.half - r - 0.015;
let V, G, state = 'load', no = 0, startX = 0, pts = [], finger = null, wait = 0, lines = 0, shown = new Set(), far = 0;   // far：這顆球滾到多遠

const message = t => { $('msg').textContent = t; };
function hud() {
  $('held').textContent = G.held.filter(h => h !== null).length;
  $('lines').textContent = lines;
  $('balls').replaceChildren(...COLORS.map((c, i) => { const e = document.createElement('i'); e.style.background = c; if (i < no || (i === no && state === 'roll')) e.className = 'used'; return e; }));
}
function start() {
  G = P.createRoll(); V.reset(); no = 0; lines = 0; shown = new Set();
  $('result').hidden = true; $('gauge').hidden = true; $('msg').hidden = false;
  ready();
}
function ready() {
  state = 'ready'; startX = 0;
  V.pose(no); put();
  message(no === 0 ? '按住球往前滑，放開' : no === 8 ? '最後一顆球！' : '');
  const fresh = no === 0 && !store.get('roll-thrown');
  $('hand').hidden = !fresh;
  if (fresh) { const s = V.toScreen(0, r, 0); $('hand').style.left = `${s.x}px`; $('hand').style.top = `${s.y}px`; }
  hud();
}
const put = () => V.place(no, { x: startX, y: r, z: 0 });
function shoot(toX, power) {
  G.shoot(startX, toX, power, no); far = 0;
  state = 'roll'; store.set('roll-thrown', '1');
  $('hand').hidden = true; $('gauge').hidden = false; $('gaugeBar').style.height = `${Math.max(5, power * 100)}%`;
  message(''); hud();
}
function landed(res) {
  Snd.roll(0);
  if (res.hole !== undefined) {
    const h = P.HOLES[res.hole];
    V.place(no, { x: h.x, y: r - P.HOLE.depth, z: h.z });
    V.pose(no);
    V.light(res.hole, false);
    Snd.drop(G.held.filter(x => x !== null).length - 1);
    if (navigator.vibrate) navigator.vibrate(30);
    const now = P.LINES.map((l, i) => [l, i]).filter(([l]) => l.every(i => G.held[i] !== null)), fresh = now.filter(([, i]) => !shown.has(i));
    fresh.forEach(([l, i]) => { shown.add(i); V.bar(i); l.forEach(k => V.light(k, true)); });
    lines = now.length;
    if (fresh.length) { Snd.line(); if (navigator.vibrate) navigator.vibrate([30, 50, 60]); message(fresh.length > 1 ? `一次連成 ${fresh.length} 條線！` : '連成一條線！'); } else message('進洞！');
  } else { V.hide(no); message(far > P.MID + P.GAP * 1.4 ? '太小力，滾回來了' : '沒留住'); }
  no++; state = 'pause'; wait = 0.75; hud();
}
function finish() {
  const n = G.held.filter(x => x !== null).length, tier = n === 9 ? 4 : Math.min(3, lines), name = ['', '小獎', '中獎', '大獎', '特大獎'][tier];
  state = 'end';
  $('resTitle').textContent = tier ? `${name}！` : `留住 ${n} 顆`;
  $('resText').textContent = tier === 4 ? '九個洞全部滾滿了' : tier ? `連成 ${lines} 條線，留住 ${n} 顆球` : '三顆連成一條線就有獎，再試一次';
  const best = store.get('roll-best') === null ? -1 : Number(store.get('roll-best')), value = lines * 10 + n;
  if (value > best) { store.set('roll-best', value); if (best >= 0) $('resText').textContent += '，破紀錄了'; }
  if (tier) { V.celebrate(['', 'pig', 'rabbit', 'bear', 'unicorn'][tier], [0, 0.1, 0.125, 0.15, 0.18][tier], still); Snd.win(); if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 120]); } else Snd.lose();
  $('msg').hidden = true; $('gauge').hidden = true; $('result').hidden = false;
}

// ===== 手指：按哪裡，球就從哪裡出發；往前滑出去 =====
const view = $('view');
const fingerX = x => { const a = V.toScreen(-0.2, r, 0), b = V.toScreen(0.2, r, 0); return Math.max(-EDGE, Math.min(EDGE, (x - a.x) / (b.x - a.x) * 0.4 - 0.2)); };
view.addEventListener('pointerdown', e => {
  Snd.wake();
  if (state !== 'ready' || finger !== null) return;
  finger = e.pointerId; try { view.setPointerCapture(finger); } catch {}
  pts = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
  state = 'hold'; $('hand').hidden = true; startX = fingerX(e.clientX); put();
});
view.addEventListener('pointermove', e => {
  if (e.pointerId !== finger) return;
  pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (pts.length > 60) pts.shift();
  if (state === 'hold' && !pts.up) { if (pts[0].y - e.clientY > 22) pts.up = true; else { startX = fingerX(e.clientX); put(); } }   // 開始往前滑之後，出發的位置就固定
});
function release(e, ok) {
  if (e.pointerId !== finger) return;
  finger = null;
  if (state !== 'hold') return;
  state = 'ready';
  pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  const mid = V.toScreen(0, r, P.MID), side = V.toScreen(0.2, r, P.MID), s = ok && readSwipe(pts, V.toScreen(startX, r, 0), mid, (side.x - mid.x) / 0.2);
  if (s) shoot(s.x, s.power); else if (ok) message('再快一點，往前滑');
}
view.addEventListener('pointerup', e => release(e, true));
view.addEventListener('pointercancel', e => release(e, false));

let last = 0, acc = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (state === 'roll') {
    acc += dt;
    const loud = {};
    let res = null;
    while (acc >= P.STEP && !res) {
      acc -= P.STEP;
      const q = G.step();
      for (const h of q.hits) loud[h.kind] = Math.max(loud[h.kind] || 0, h.force);
      if (q.hole !== undefined || q.lost) res = q;
    }
    if (loud.rail) Snd.knock(loud.rail); if (loud.rim) Snd.rim(loud.rim); if (loud.ball) Snd.clack(loud.ball); if (loud.cup) Snd.knock(loud.cup * 0.7);
    if (res) landed(res);
    else { const b = G.ball; far = Math.min(far, b.p.z); V.place(no, b.p, b.w, dt); Snd.roll(b.p.y < r + 0.004 && b.p.y > r - 0.01 ? Math.hypot(b.v.x, b.v.z) : 0.01); }
  } else if (state === 'pause' && (wait -= dt) <= 0) { if (no >= P.BALL.count) finish(); else ready(); }
  V.frame(dt); V.render();
}

let sound = store.get('cans-sound') !== 'off';
const drawSound = () => { $('soundBtn').textContent = sound ? '聲音 開' : '聲音 關'; $('soundBtn').setAttribute('aria-pressed', sound); Snd.setOn(sound); };
$('soundBtn').onclick = () => { sound = !sound; store.set('cans-sound', sound ? 'on' : 'off'); drawSound(); Snd.wake(); };
$('againBtn').onclick = () => { Snd.wake(); start(); };
$('leaveBtn').onclick = $('parkBtn').onclick = () => { location.href = './'; };
$('rulesBtn').onclick = () => $('rules').showModal();
$('rulesOk').onclick = () => $('rules').close();
drawSound();
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) Snd.roll(0); });
try {
  V = createRollScene(view); V.resize(); addEventListener('resize', V.resize);
  start(); requestAnimationFrame(tick); $('loading').remove();
  window.__roll = { shoot(x, toX, p) { startX = x; shoot(toX, p); }, P, get state() { return state; }, get no() { return no; }, get G() { return G; }, V };   // 測試用
} catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => state === 'end' || (state === 'ready' && no === 0));
