// 夜市投籃機的流程
import * as P from './hoop-physics.js';
import { createHoopScene } from './hoop-scene.js';
import { readSwipe } from './swipe.js';
import * as Snd from './sound.js';
import { autoUpdate } from './pwa.js';
import { $, screens, wireSound } from './ui.js';

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const show = screens('home', 'hud', 'msg', 'gauge', 'hand', 'coin', 'count', 'result');
let V, W, score, state = 'load', no = 0, stage = P.STAGES[0], left = 0, wait = 0, pts = [], finger = null, hold = { x: 0, y: 0 }, grabbed = 0, from = null, lastBeep = 99, note = 0;

const buzz = p => { if (navigator.vibrate) navigator.vibrate(p); };
function message(t, keep = 1.2) { $('msg').textContent = t; note = keep; }
function board() {
  const sec = Math.ceil(left), hot = state === 'play' && left <= P.HOT;
  $('pts').textContent = score.score; $('goal').textContent = stage.goal; $('time').textContent = sec; $('score').classList.toggle('hot', hot);
  V.screen({ on: state !== 'menu', time: left, score: score.score, goal: stage.goal, hot, stage: no, streak: score.streak });
  Snd.music(state === 'play' ? (hot ? 'hot' : 'play') : null);
}
function goHome() {
  state = 'menu'; no = 0; stage = P.STAGES[0]; left = stage.time; score = P.createScore();
  W = P.createHoop(); V.hidePrize(); if ($('rules').open) $('rules').close();
  show('home'); board();
}
// 投幣 → 開第一關
function insert() {
  Snd.wake(); score = P.createScore(); W = P.createHoop(); V.hidePrize();
  no = 0; stage = P.STAGES[0]; left = stage.time; state = 'coin'; wait = 1.15;
  show('hud', 'coin'); $('coin').getAnimations().forEach(a => { a.cancel(); a.play(); }); setTimeout(Snd.coin, 650); board();
}
function begin(i) {
  no = i; stage = P.STAGES[i]; left = stage.time; W = P.createHoop(stage.move);
  state = 'count'; wait = 2.4; lastBeep = 99; finger = null; V.hidePrize();
  show('hud', 'msg', 'count'); message(`${stage.name}：${stage.tip}`, 9); board();
}
function shoot(x, power) {
  const b = W.shoot({ x: P.HAND.x + hold.x, y: P.HAND.y + hold.y, z: P.HAND.z }, P.assist(x, W.hx), power);
  if (!b) return;
  store.set('hoop-thrown', '1'); $('hand').hidden = true; $('gauge').hidden = false; $('gaugeBar').style.height = `${Math.max(5, power * 100)}%`;
  hold = { x: 0, y: 0 }; Snd.whoosh(power * 0.5); if (note > 0) message('');
}
function pop(text, three) { const p = V.toScreen(W.hx, P.RIM.y + 0.1, 0), e = document.createElement('b'); e.textContent = text; e.style.left = `${p.x}px`; e.style.top = `${p.y}px`; if (three) e.className = 'three'; $('pops').append(e); setTimeout(() => e.remove(), 950); }
function finish() {
  const pass = score.score >= stage.goal, last = no === P.STAGES.length - 1, best = Number(store.get('hoop-best')) || 0, record = score.score > best;
  state = 'end'; board();
  if (record) store.set('hoop-best', score.score);
  if (pass) store.set('hoop-stage', Math.max(no + 1, Number(store.get('hoop-stage')) || 0));
  const more = record && best ? '，破最高分紀錄！' : '';
  $('resTitle').textContent = pass ? (last ? '三關全破！' : `${stage.name}過關！`) : '時間到';
  $('resText').textContent = pass ? (last ? `總分 ${score.score} 分${more}` : `目前 ${score.score} 分，下一關要到 ${P.STAGES[no + 1].goal} 分`) : `${score.score} 分，差 ${stage.goal - score.score} 分過關${more}`;
  $('nextBtn').textContent = pass && !last ? `開始${P.STAGES[no + 1].name}` : '再投 10 元';
  $('nextBtn').onclick = () => { Snd.wake(); if (pass && !last) begin(no + 1); else insert(); };
  if (pass) { Snd.win(); if (!still) V.confetti(); buzz([40, 60, 40, 60, 120]); } else Snd.lose();
  show('hud', 'result');
}

// ===== 手指 =====
const view = $('view');
view.addEventListener('pointerdown', e => {
  Snd.wake();
  if (state !== 'play' || finger !== null) return;
  finger = e.pointerId; try { view.setPointerCapture(finger); } catch {}
  pts = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }]; $('hand').hidden = true;
});
view.addEventListener('pointermove', e => {
  if (e.pointerId !== finger) return;
  const a = pts.at(-1); pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (pts.length > 60) pts.shift();
  hold.x = Math.max(-0.12, Math.min(0.12, hold.x + (e.clientX - a.x) * 0.0006)); hold.y = Math.max(-0.05, Math.min(0.1, hold.y - (e.clientY - a.y) * 0.0005));
});
function release(e, ok) {
  if (e.pointerId !== finger) return;
  finger = null; pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  const mid = V.toScreen(0, P.RIM.y, 0), side = V.toScreen(1, P.RIM.y, 0), s = ok && state === 'play' && W.held && readSwipe(pts, V.toScreen(P.HAND.x, P.HAND.y, P.HAND.z), mid, side.x - mid.x);
  if (s) shoot(s.x, s.power); else hold = { x: 0, y: 0 };
}
view.addEventListener('pointerup', e => release(e, true));
view.addEventListener('pointercancel', e => release(e, false));

// ===== 每一格畫面 =====
let last = 0, acc = 0;
function physics(dt) {
  acc += dt;
  const loud = {};
  while (acc >= P.STEP) {
    acc -= P.STEP;
    for (const e of W.step()) {
      if (e.kind === 'score') {
        const hot = left <= P.HOT, n = score.make(hot, e.clean);
        pop(`+${n}`, hot); V.say(hot ? '三分！' : e.clean ? '空心！' : '進！', hot ? '#ff3b1f' : e.clean ? '#e0218a' : '#ff8a00'); V.swish(); Snd.swish(e.clean, score.streak); buzz(25); board();
      } else if (e.kind === 'miss') { score.miss(); board(); }
      else loud[e.kind] = Math.max(loud[e.kind] || 0, e.force);
    }
  }
  if (state === 'menu') return;
  if (loud.rim) { Snd.ring(loud.rim); V.clank(loud.rim); } if (loud.board) { Snd.board(loud.board); V.clank(loud.board); } if (loud.floor > 0.9) Snd.bounce(loud.floor);
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (state !== 'coin') physics(dt);
  if (state === 'coin') { if ((wait -= dt) <= 0) begin(0); }
  else if (state === 'count') {
    wait -= dt; const n = Math.ceil(wait / 0.8);
    if (n !== lastBeep && n > 0) { lastBeep = n; $('count').textContent = n; Snd.beep(false); }
    if (wait <= 0) { state = 'play'; lastBeep = 99; Snd.beep(true); $('count').hidden = true; note = 1.6; if (!store.get('hoop-thrown')) { const s = V.toScreen(P.HAND.x, P.HAND.y, P.HAND.z); $('hand').style.left = `${s.x}px`; $('hand').style.top = `${s.y}px`; $('hand').hidden = false; message('按住球往前滑，放開', 6); } }
  } else if (state === 'play') {
    const was = left; left = Math.max(0, left - dt);
    if (was > P.HOT && left <= P.HOT) { V.say('三分球', '#ff3b1f'); Snd.beep(true); }
    const s = Math.ceil(left); if (s <= 5 && s > 0 && s !== lastBeep) { lastBeep = s; Snd.beep(false); }
    if (left <= 0) { state = 'buzzer'; wait = 3; finger = null; Snd.buzzer(); message('時間到！', 3); }
    board();
  } else if (state === 'buzzer') { wait -= dt; if (!W.flying || wait <= 0) { if (wait < 2.4) finish(); } }   // 已經出手的球還算分
  if (state === 'play' || state === 'count') { const b = W.grab(); if (b) { from = { ...b.p }; grabbed = 0; } }
  grabbed += dt;
  for (const b of W.balls) {
    if (b.state !== 'hand') V.ball(b.id, b.p, b.v, b.state === 'fly', dt);
    else { const k = Math.min(1, grabbed / 0.16), e = k * (2 - k), h = { x: P.HAND.x + hold.x, y: P.HAND.y + hold.y, z: P.HAND.z }; V.ball(b.id, from ? { x: from.x + (h.x - from.x) * e, y: from.y + (h.y - from.y) * e, z: from.z + (h.z - from.z) * e } : h); }
  }
  V.hoop(W.hx);
  if (note > 0 && (note -= dt) <= 0) $('msg').textContent = '';
  if (state === 'play' || state === 'count' || state === 'buzzer') $('msg').hidden = !$('msg').textContent;
  V.frame(dt, state === 'play' && !still ? 1 : 0); V.render();
}

wireSound(Snd);
$('playBtn').onclick = insert;
$('homeBtn').onclick = $('leaveBtn').onclick = goHome;
$('parkBtn').onclick = () => { location.href = './'; };
$('rulesBtn').onclick = () => $('rules').showModal();
$('rulesOk').onclick = () => $('rules').close();
addEventListener('contextmenu', e => e.preventDefault());
try {
  V = createHoopScene(view); V.resize(); addEventListener('resize', V.resize);
  goHome(); requestAnimationFrame(tick); $('loading').remove();
  window.__hoop = { shoot, begin, P, V, set left(x) { left = x; }, get left() { return left; }, get state() { return state; }, get W() { return W; }, get score() { return score.score; } };   // 測試用
} catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => state === 'menu');
