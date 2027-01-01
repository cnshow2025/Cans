// 夜市彈珠檯的流程
import * as P from './marble-physics.js';
import { createMarbleScene, BUTTON, BET, ALL, STYLES } from './marble-scene.js';
import * as Snd from './sound.js';
import { createBoard } from './board.js';
import { autoUpdate, goTo, onBack } from './pwa.js';
import { $, screens, wireSound } from './ui.js';

const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, buzz = p => { if (navigator.vibrate) navigator.vibrate(p); };
const ladder = createBoard({ key: 'marble-ranks', who: '這次是誰打的？', again: '投 10 元，再來一場', empty: '還沒有成績，打一場試試看', detail: e => e.stage && `過 ${e.stage} 關`, onAgain: () => insert(), onHome: () => goHome() });
const show = screens('home', 'ranks', 'hud', 'msg', 'gauge', 'hand', 'coin', 'spinBtn', 'bet', 'allBtn', 'result', 'pick');
// state：menu 首頁、coin 投幣、ready 等按開始、spin 燈在跑、aim 拉桿、fly 珠子在飛、fall 掉進洞裡、pay 結算、end 結束或過關
let V, G, state = 'menu', wait = 0, lights = { on: [], pay: 0 }, pull = 0, finger = null, startY = 0, room = 1, sink = null, moveIn = 0, beep = 0, note = 0, want = 1, bet = 1, flash = 0;   // want 想一次打幾顆、bet 這一次真的打幾顆
let no = 0, level = P.levelOf(0), balls = 0, won = 0, total = 0, done = null;   // no 第幾關、won 這一關贏到幾顆、total 全部贏到幾顆、done 已經記進排行榜的那一筆

function message(t, keep = 2) { $('msg').textContent = t; $('msg').hidden = !t; note = t ? keep : 0; }
function board() {
  $('pts').textContent = balls; $('lv').textContent = `第 ${no + 1} 關 ${Math.min(won, level.goal)}／${level.goal}`;
  const free = state === 'ready', n = free ? Math.min(want, balls) : bet;
  $('betText').innerHTML = `${n > 99 ? '打' : '一次打'} <b class="${n > 99999 ? 'longer' : n > 999 ? 'long' : ''}">${n}</b> 顆`; $('allBtn').disabled = !free; $('allBtn').setAttribute('aria-pressed', n > 1 && n === (free ? balls : balls + bet)); $('bet').classList.toggle('more', n > 1); $('bet').classList.toggle('off', !free); $('lessBtn').disabled = !free || n <= 1; $('moreBtn').disabled = !free || n >= balls;
  V.panel({ bet: state === 'menu' ? 1 : n, flash, balls, level: no, won, goal: level.goal, pay: level.pay, on: ['aim', 'fly', 'fall', 'pay'].includes(state) ? lights.on.length : 0, idle: state === 'menu' ? '投 10 元，打 10 顆' : state === 'spin' ? '燈在跑…' : '' });
}
function setup(n) { no = n; level = P.levelOf(n); won = 0; G = P.createTable(level.layout); V.layout(level.layout); V.lamps([]); V.ball(null); V.plunger(0); lights = { on: [], pay: 0 }; }
function stop() { state = 'menu'; finger = null; pull = 0; balls = 0; total = 0; want = bet = 1; setup(0); V.heap(0); V.heap(P.COIN); board(); if ($('rules').open) $('rules').close(); message(''); }
function goHome() { stop(); show('home'); }
function insert() {
  Snd.wake(); stop(); done = null; state = 'coin'; wait = 1.15; V.heap(0);
  show('hud', 'coin'); $('coin').getAnimations().forEach(a => { a.cancel(); a.play(); }); setTimeout(Snd.coin, 650); board();
}
function begin(n) { setup(n); show('hud', 'msg', 'spinBtn', 'bet', 'allBtn'); message(`第 ${n + 1} 關：贏 ${level.goal} 顆過關${n === 3 ? '，燈會移動' : ''}`, 5); ready(); }
function ready() { state = 'ready'; $('spinBtn').disabled = false; V.ball(null); V.lamps([]); board(); }
// 按「開始」：拿一顆珠子放進發射道，燈跑一下再停
function spin() {
  if (state !== 'ready') return;
  Snd.wake(); state = 'spin'; wait = performance.now() + 500; beep = 0; bet = Math.min(want, balls); balls -= bet; V.heap(balls); G.place(); V.ball(G.ball); $('spinBtn').disabled = true; message(''); board();
}
function aim() {
  state = 'aim'; flash = 0; lights = P.spin(level); moveIn = level.move; V.lamps(lights.on); Snd.beep(true); message(`中了得 ${lights.pay * bet} 顆，往下拉`, 4); board();
  if (!get('marble-shot')) { $('hand').hidden = false; $('hand').style.cssText = 'left:50%;top:60dvh;margin-left:-23px'; }
}
function shoot(power) {
  if (state !== 'aim') return;
  state = 'fly'; set('marble-shot', '1'); $('hand').hidden = true; G.shoot(power); Snd.spring(power); buzz(15); message('');
}
function pop(text, lane) { const p = V.toScreen(P.laneX(lane), 0.1), e = document.createElement('b'); e.textContent = text; e.style.left = `${Math.max(50, Math.min(innerWidth - 50, p.x))}px`; e.style.top = `${p.y}px`; $('pops').append(e); setTimeout(() => e.remove(), 950); }
function land(lane) {
  state = 'fall'; sink = { x: G.ball.x, y: G.ball.y, t: 0 }; G.remove();
  const hit = lights.on.includes(lane), got = lights.pay * bet; wait = hit ? 1.1 + Math.min(got, 16) * 0.07 : 0.55;
  if (!hit) { Snd.slide(); message(bet > 1 ? `沒中，少了 ${bet} 顆` : '沒中', 0.8); return; }
  balls += got; won += got; total += got; V.hit(lane); V.heap(balls); Snd.payout(Math.min(got, 16)); pop(`+${got}`, lane); message(`中了！得 ${got} 顆`, 1.2); buzz([25, 40, 25]); board();
}
function settle() {
  if (won >= level.goal) { state = 'end'; result(true); }
  else if (!balls) { state = 'end'; result(false); }
  else ready();
}
// 記進排行榜，一場只記一次。一顆珠子一分
function record() { if (!done && total) { done = ladder.add(total, { stage: no }); set('marble-stage', Math.max(no, Number(get('marble-stage')) || 0)); } return done; }
function result(pass) {
  board(); V.lamps([]);
  if (!pass) record();
  $('resTitle').textContent = pass ? `第 ${no + 1} 關過關！` : '珠子用完了';
  $('resText').textContent = pass ? `還有 ${balls} 顆珠子。下一關要贏到 ${P.levelOf(no + 1).goal} 顆` : `過了 ${no} 關，一共贏到 ${total} 顆${done ? `，排第 ${done.place} 名` : ''}`;
  $('nextBtn').textContent = pass ? `開始第 ${no + 2} 關` : '再投 10 元';
  $('nextBtn').onclick = () => { Snd.wake(); if (pass) begin(no + 1); else insert(); };
  $('homeBtn').textContent = pass ? '先不玩了' : done ? '看排行榜' : '回首頁';
  if (pass) { no++; Snd.win(); if (!calm) V.confetti(); buzz([40, 60, 40, 60, 120]); no--; } else Snd.lose();
  passed = pass; show('hud', 'result');
}
let passed = false;
// 離開的時候看看排第幾名
function leave() { if (state === 'end' && passed) no++; passed = false; const r = state === 'menu' ? null : record(); if (r) showRanks(r); else goHome(); }
function showRanks(r = null) { stop(); ladder.fill(r); show('ranks'); $('ranks').scrollTop = 0; }

// ===== 手指：按住往下拉，放開就彈 =====
// 從哪裡開始拉都可以；太靠近畫面下緣，就用剩下的距離當全部力道
const view = $('view'), reach = () => Math.min(innerHeight * 0.3, 230);
function setPull(x) { pull = x; V.plunger(pull); $('gauge').hidden = !pull; $('gaugeBar').style.height = `${pull * 100}%`; }
view.addEventListener('pointerdown', e => {
  Snd.wake();
  if (state !== 'aim' || finger !== null) return;
  finger = e.pointerId; startY = e.clientY; room = Math.max(60, Math.min(reach(), innerHeight - startY - 12)); try { view.setPointerCapture(finger); } catch {}
  $('hand').hidden = true;
});
view.addEventListener('pointermove', e => { if (e.pointerId === finger) setPull(Math.max(0, Math.min(1, (e.clientY - startY) / room))); });
function release(e, ok) { if (e.pointerId !== finger) return; finger = null; const p = pull; setPull(0); if (ok && p > 0.03) shoot(p); }
view.addEventListener('pointerup', e => release(e, true));
view.addEventListener('pointercancel', e => release(e, false));

// ===== 每一格畫面 =====
let last = 0, acc = 0;
function physics(dt) {
  acc += dt;
  const loud = {};
  while (acc >= P.STEP && state === 'fly') {
    acc -= P.STEP;
    const r = G.step();
    for (const h of r.hits) loud[h.kind] = Math.max(loud[h.kind] || 0, h.force);
    if (r.back) { state = 'aim'; message('力道太小，珠子滾回來了，再拉一次', 2.5); break; }
    if (r.lane !== undefined) { V.ball(G.ball); land(r.lane); break; }
  }
  if (loud.pin) Snd.pin(loud.pin); if (loud.rubber) Snd.boing(loud.rubber); if (loud.rail > 0.25) Snd.knock(loud.rail * 0.5);
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (state === 'coin') { if ((wait -= dt) <= 0) { balls = P.COIN; V.heap(balls); Snd.payout(6); begin(0); } }
  else if (state === 'spin') { if ((beep -= dt) <= 0) { beep = 0.05; const s = P.spin(level); flash = s.on.length; V.lamps(s.on); Snd.tick(); board(); } if (now >= wait) aim(); }   // 照時鐘算，手機跑得慢也一樣半秒停
  else if (state === 'fly') physics(dt); else acc = 0;
  if (state === 'fall') { if (sink) { sink.t += dt * 5; if (sink.t >= 1) { sink = null; V.ball(null); } else V.ball({ x: sink.x, y: sink.y - sink.t * 0.012 }, sink.t); } if ((wait -= dt) <= 0) settle(); }
  if (G.ball) V.ball(state === 'aim' ? { x: G.ball.x, y: G.ball.y - pull * 0.032 } : G.ball);
  if (level.move && (state === 'aim' || state === 'fly') && (moveIn -= dt) <= 0) { moveIn += level.move; lights.on = lights.on.map(i => (i + 1) % P.LANES); V.lamps(lights.on); }
  if (note > 0 && (note -= dt) <= 0) message('');
  V.frame(dt); V.render();
}

wireSound(Snd);
$('playBtn').onclick = insert; $('spinBtn').onclick = spin;
const change = d => { if (state !== 'ready') return; Snd.wake(); want = Math.max(1, Math.min(balls, Math.min(want, balls) + d)); Snd.beep(d > 0); board(); };
// 按一下加減 1 顆，按住就一直加，越按越快
for (const [id, d] of [['moreBtn', 1], ['lessBtn', -1]]) {
  let timer = 0, n = 0; const b = $(id), stop = () => { clearTimeout(timer); timer = 0; };
  const go = () => { change(d * (n < 8 ? 1 : Math.max(1, Math.round(balls / 40)))); n++; timer = b.disabled ? 0 : setTimeout(go, n === 1 ? 380 : 90); };
  b.onpointerdown = e => { if (e.button) return; stop(); n = 0; go(); }; for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, stop);
  b.onclick = e => { if (!e.detail) change(d); };   // 鍵盤
}
// 全押；再按一次回到 1 顆
$('allBtn').onclick = () => { if (state !== 'ready') return; Snd.wake(); want = want >= balls && balls > 1 ? 1 : balls; Snd.beep(want > 1); board(); }; $('homeBtn').onclick = leave; $('leaveBtn').onclick = leave; $('ranksBtn').onclick = () => showRanks();
$('parkBtn').onclick = () => goTo('./'); onBack(() => goTo('./'));

// 按鈕要對準機台上的位置
function place() { const p = V.toScreen(BUTTON.x, BUTTON.y); $('spinBtn').style.left = `${p.x}px`; $('spinBtn').style.top = `${p.y}px`; const a = V.toScreen(BET.l, BET.y), b = V.toScreen(BET.r, BET.y); $('bet').style.cssText = `left:${a.x}px;top:${a.y}px;width:${b.x - a.x}px`; const c = V.toScreen(ALL.l, ALL.y), d = V.toScreen(ALL.r, ALL.y); $('allBtn').style.cssText = `left:${c.x}px;top:${c.y}px;width:${d.x - c.x}px`; $('msg').style.top = innerWidth < innerHeight ? `${V.toScreen(0, 0.452).y - 18}px` : ''; }

// ===== 換機台：左右滑，或按兩邊的箭頭 =====
const ids = Object.keys(STYLES); let look = '';
function wear(id, dir = 0) {
  look = V.style(id, dir); Snd.marbleStyle(look); document.body.dataset.style = look; place();
  $('pickName').textContent = STYLES[look].name; $('pickText').textContent = STYLES[look].text;
  $('pickDots').replaceChildren(...ids.map(i => { const e = document.createElement('i'); if (i === look) e.className = 'on'; return e; }));
}
function turn(d) { Snd.wake(); wear(ids[(ids.indexOf(look) + d + ids.length) % ids.length], d); Snd.pin(0.8); }
function closePick() { set('marble-style', look); show('home'); }
$('styleBtn').onclick = () => { Snd.wake(); show('pick'); };
$('prevBtn').onclick = () => turn(-1); $('nextStyle').onclick = () => turn(1); $('pickOk').onclick = closePick;
let swipeX = null;
$('pick').addEventListener('pointerdown', e => { swipeX = e.clientX; });
$('pick').addEventListener('pointerup', e => { if (swipeX !== null && Math.abs(e.clientX - swipeX) > 45) turn(e.clientX < swipeX ? 1 : -1); swipeX = null; });
$('rulesBtn').onclick = () => $('rules').showModal(); $('rulesOk').onclick = () => $('rules').close();
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pagehide', () => { if (state !== 'menu') record(); });   // 直接按手機的返回鍵離開，成績也要留下來
try {
  V = createMarbleScene(view); wear(get('marble-style') || 'cat'); addEventListener('resize', () => { V.resize(); place(); });
  goHome(); requestAnimationFrame(tick); $('loading').remove();
  window.__marble = { P, V, shoot, spin, ranks: ladder.ranks, get G() { return G; }, get state() { return state; }, get lights() { return lights; }, set lights(x) { lights = x; V.lamps(x.on); }, get info() { return { no, balls, won, total, goal: level.goal }; }, give(n) { balls = n; V.heap(n); board(); }, land };   // 測試用
} catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => state === 'menu');
