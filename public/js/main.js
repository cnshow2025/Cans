import R from '../vendor/rapier.js';
import * as P from './physics.js';
import { readSwipe } from './swipe.js';
import { createScene } from './scene.js';
import * as Snd from './sound.js';

const $ = id => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem('cans-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('cans-' + k, v); } catch {} } };
const BAGS = 3;
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
let V, W, state = 'load', used = 0, down = 0, flyT = 0, waitT = 0, squash = 0, pts = [], finger = null, hold = { x: 0, y: 0 }, prizeNo = 0;

function message(t) { $('msg').textContent = t; }
function hud() {
  down = W.count();
  $('down').textContent = down;
  $('total').textContent = W.bodies.length;
  $('bags').replaceChildren(...Array.from({ length: BAGS }, (_, i) => { const e = document.createElement('i'); if (i >= BAGS - used) e.className = 'used'; return e; }));
}
function start() {
  if (W) W.free();
  W = P.createWorld(R, P.pyramid(3));
  V.setCans(W.bodies.length);
  V.hidePrize();
  used = 0;
  $('result').hidden = true;
  $('gauge').hidden = true;
  $('msg').hidden = false;
  nextBag();
  hud();
}
function nextBag() {
  W.removeBag();
  state = 'ready'; waitT = 0; squash = 0; hold = { x: 0, y: 0 };
  V.bag.visible = true;
  V.bag.quaternion.identity(); V.bag.rotation.set(-0.5, 0.35, 0.1);
  message(used === 0 ? '按住沙包往前滑，放開就丟出去' : used === BAGS - 1 ? '最後一個沙包！' : `還剩 ${W.bodies.length - W.count()} 罐`);
  $('hand').hidden = !(used === 0 && !store.get('thrown'));
}
function doThrow(x, power) {
  const p = V.bag.position;
  W.throwBag(p, P.throwVelocity(p, x, power));
  state = 'fly'; flyT = 0; used++;
  store.set('thrown', '1');
  $('hand').hidden = true;
  $('gauge').hidden = false;
  $('gaugeBar').style.height = `${Math.max(5, power * 100)}%`;
  message('');
  hud();
  Snd.whoosh(power);
}
function finish() {
  W.removeBag();
  V.bag.visible = false;
  hud();
  const all = W.bodies.length, won = down === all;
  state = 'end';
  $('msg').hidden = true; $('gauge').hidden = true;
  if (won) {
    const size = ['', '超大', '大', '小'][used];
    $('resTitle').textContent = '全倒，得獎！';
    $('resText').textContent = `用了 ${used} 個沙包，送你一隻${size}熊熊`;
    V.showPrize([0, 0.3, 0.24, 0.17][used], prizeNo++);
    if (!calmMotion.matches) V.confetti();
    Snd.win();
    if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 120]);
  } else {
    $('resTitle').textContent = all - down === 1 ? '差一罐！' : `掉了 ${down} 罐`;
    $('resText').textContent = `架子上還有 ${all - down} 罐，全部掉下來才有獎品`;
    Snd.lose();
  }
  $('result').hidden = false;
}

// ===== 手指 =====
const view = $('view');
view.addEventListener('pointerdown', e => {
  Snd.wake();
  if (state !== 'ready' || finger !== null) return;
  finger = e.pointerId;
  try { view.setPointerCapture(finger); } catch {}
  pts = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
  state = 'hold';
  $('hand').hidden = true;
});
view.addEventListener('pointermove', e => {
  if (e.pointerId !== finger) return;
  pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  if (pts.length > 60) pts.shift();
  // 沙包跟著手指動一點
  hold.x = Math.max(-0.16, Math.min(0.16, hold.x + (pts.at(-1).x - pts.at(-2).x) * 0.0007));
  hold.y = Math.max(-0.06, Math.min(0.12, hold.y - (pts.at(-1).y - pts.at(-2).y) * 0.0006));
});
function release(e, ok) {
  if (e.pointerId !== finger) return;
  finger = null;
  if (state !== 'hold') return;
  state = 'ready';
  pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  const mid = V.toScreen(0, P.SHELF.top + 0.25, 0), side = V.toScreen(1, P.SHELF.top + 0.25, 0);
  const s = ok && readSwipe(pts, V.toScreen(P.HOME.x, P.HOME.y, P.HOME.z), mid, side.x - mid.x);
  if (s) doThrow(s.x, s.power);
  else { hold = { x: 0, y: 0 }; if (ok) message('再快一點，往前滑'); }
}
view.addEventListener('pointerup', e => release(e, true));
view.addEventListener('pointercancel', e => release(e, false));

// ===== 每一格畫面 =====
let last = 0, acc = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  const flying = state === 'fly';
  acc += dt;
  while (acc >= P.STEP) {
    acc -= P.STEP;
    const hit = W.step();
    let loud = 0;
    for (const c of hit.cans) loud = Math.max(loud, c.force);
    if (loud && state !== 'ready') Snd.clank(loud);
    if (hit.bag) { Snd.thud(hit.bag); squash = Math.min(1, hit.bag / 6); if (navigator.vibrate) navigator.vibrate(25); }
  }
  W.bodies.forEach((b, i) => { V.cans[i].position.copy(b.translation()); V.cans[i].quaternion.copy(b.rotation()); });
  const bag = V.bag;
  if (W.bag) { bag.position.copy(W.bag.translation()); bag.quaternion.copy(W.bag.rotation()); }
  else if (state === 'ready' || state === 'hold') {
    const k = Math.min(1, dt * 14), bob = state === 'ready' && !calmMotion.matches ? Math.sin(now / 420) * 0.006 : 0;
    waitT += dt;
    const rise = Math.max(0, 1 - waitT / 0.25);
    bag.position.x += (P.HOME.x + hold.x - bag.position.x) * k;
    bag.position.y = rise ? P.HOME.y - rise * 0.35 : bag.position.y + (P.HOME.y + hold.y + bob - bag.position.y) * k;
    bag.position.z = P.HOME.z;
  }
  squash *= Math.exp(-dt * 7);
  const s = P.BAG.r;
  bag.soft.scale.set(s * (1 + squash * 0.22), s * (1 + squash * 0.22), s * (1 - squash * 0.35));
  if (flying) {
    flyT += dt;
    const n = W.count();
    if (n !== down) { down = n; $('down').textContent = n; }
    // 停穩了，或全部掉光了，才換下一個沙包
    if ((flyT > 0.7 && W.calm()) || flyT > 6 || (n === W.bodies.length && flyT > 1.6)) {
      hud();
      if (n === W.bodies.length || used >= BAGS) finish(); else nextBag();
    }
  }
  V.frame(dt, flying && !calmMotion.matches ? 1 : 0);
  V.render();
}

// ===== 開始 =====
let sound = store.get('sound') !== 'off';
function drawSound() { $('soundBtn').textContent = sound ? '聲音 開' : '聲音 關'; $('soundBtn').setAttribute('aria-pressed', sound); Snd.setOn(sound); }
$('soundBtn').onclick = () => { sound = !sound; store.set('sound', sound ? 'on' : 'off'); drawSound(); Snd.wake(); };
$('againBtn').onclick = () => { Snd.wake(); start(); };
drawSound();
addEventListener('contextmenu', e => e.preventDefault());

async function boot() {
  try {
    await R.init();
    V = createScene(view);
  } catch (e) {
    console.error(e);
    $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。';
    return;
  }
  V.resize();
  addEventListener('resize', V.resize);
  start();
  requestAnimationFrame(tick);
  $('loading').remove();
  window.__cans = { doThrow, get state() { return state; }, get down() { return down; }, get used() { return used; }, V, get W() { return W; } };   // 測試用
}
boot();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let had = !!navigator.serviceWorker.controller;   // 第一次安裝不用重新整理
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had) { const go = () => (state === 'fly' || state === 'hold' || (used && state !== 'end') ? setTimeout(go, 1000) : location.reload()); go(); }
    had = true;
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
}
