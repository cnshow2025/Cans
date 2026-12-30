import R from '../vendor/rapier.js';
import * as P from './physics.js';
import { readSwipe } from './swipe.js';
import { createScene } from './scene.js';
import { LEVELS, MATCH } from './levels.js';
import { PLUSH } from './plush.js';
import { createOnline } from './online.js';
import { createTurns } from './turns.js';
import { $, store, tag, button, screens, addSheets, wireLeave, wireSound, invited } from './ui.js';
import { createBoard } from './board.js';
import * as Snd from './sound.js';
import { autoUpdate, goTo, onBack } from './pwa.js';

const BAGS = 3;
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
let V, W, state = 'load', used = 0, down = 0, flyT = 0, waitT = 0, squash = 0, pts = [], finger = null, hold = { x: 0, y: 0 };
let online = null, turns = null;   // 手機連線比賽、輪流比賽
let level = LEVELS[0], levelNo = 0;
// 紀錄：每一關最少用幾個沙包清光（有清光就有娃娃）
let best = {};
try { best = JSON.parse(store.get('best')) || {}; } catch {}
const SIZE = ['', '超大', '大', '小'], SCALE = [0, 0.3, 0.24, 0.18];
const isOpen = i => i === 0 || !!best[i - 1] || !!best[i];
const nextNo = () => { const i = LEVELS.findIndex((_, k) => !best[k]); return i < 0 ? 0 : i; };

// ===== 畫面切換 =====
addSheets({
  matchText: '同一支手機輪流丟。一共三回合，每人每回合三個沙包，掉一罐得 1 分；全部清光，每剩一個沙包再加 2 分。',
  onlineText: '每個人用自己的手機，大家同時丟。2 到 8 個人，三回合比總分。',
});
const ladder = createBoard({
  key: 'cans-ranks', who: '這一趟是誰丟的？', again: '再玩一趟', empty: '還沒有成績，丟一關試試看', detail: e => e.levels && `${e.levels} 關`,
  onAgain: () => { Snd.wake(); play(nextNo()); }, onHome: () => goHome(),
});
const show = screens('home', 'ranks', 'levels', 'setup', 'turn', 'result', 'online', 'room', 'live', 'hud', 'bags', 'msg', 'gauge', 'hand');
const points = (n, total, bags) => n + (n === total ? (BAGS - bags) * 2 : 0);

// 自己玩的這一趟：從首頁進來到離開。每一關記最好的一次，加起來就是這一趟的分數
let run = {};
const runScore = () => Object.values(run).reduce((a, b) => a + b, 0);
const keep = () => { run[levelNo] = Math.max(run[levelNo] || 0, points(down, W.bodies.length, used)); };
function endRun() { const r = ladder.add(runScore(), { levels: Object.values(run).filter(Boolean).length }); run = {}; return r; }
function showRanks(rank = null) { state = 'menu'; V.hidePrize(); V.bag.visible = false; ladder.fill(rank); show('ranks'); $('ranks').scrollTop = 0; }
// 離開的時候看看排第幾名
function leave() { const r = endRun(); if (r) showRanks(r); else goHome(); }

function goHome() {
  turns.stop(); run = {};
  state = 'menu';
  V.hidePrize();
  build(LEVELS[nextNo()]);
  V.bag.visible = false;
  const n = nextNo(), got = Object.keys(best).length;
  $('playBtn').textContent = got === LEVELS.length ? '再玩第 1 關' : got ? `繼續第 ${n + 1} 關` : '開始玩';
  $('cabinetBtn').textContent = `獎品櫃 ${got}／${LEVELS.length}`;
  show('home');
}
function showLevels() {
  state = 'menu'; V.hidePrize(); V.bag.visible = false;
  $('levelList').replaceChildren(...LEVELS.map((l, i) => {
    const b = button([tag('span', `${i + 1}　${l.name}`), tag('small', best[i] ? `用 ${best[i]} 個沙包過關` : isOpen(i) ? '還沒過關' : `先過第 ${i} 關`)], () => play(i));
    b.disabled = !isOpen(i);
    if (best[i]) b.className = 'won';
    return b;
  }));
  const n = runScore();
  $('runNote').hidden = !n; $('runNote').textContent = `這一趟 ${n} 分，每關算最好的一次`;
  $('levelsHome').textContent = n ? '不玩了，看排行榜' : '回首頁';
  show('levels');
}
const cabinet = () => { goTo('cabinet.html'); };

// ===== 一局 =====
function build(l) {
  level = l;
  if (W) W.free();
  W = P.createWorld(R, l);
  V.setLevel(l);
}
function message(t) { $('msg').textContent = t; }
function hud() {
  down = W.count();
  $('down').textContent = down;
  $('total').textContent = W.bodies.length;
  $('bags').replaceChildren(...Array.from({ length: BAGS }, (_, i) => { const e = document.createElement('i'); if (i >= BAGS - used) e.className = 'used'; return e; }));
}
function play(i) { turns.stop(); levelNo = i; start(LEVELS[i]); }
function start(l) {
  build(l);
  V.hidePrize();
  used = 0;
  show('hud', 'bags', 'msg');
  nextBag();
  hud();
}
function nextBag() {
  W.removeBag();
  state = 'ready'; waitT = 0; squash = 0; hold = { x: 0, y: 0 };
  V.bag.visible = true;
  V.bag.quaternion.identity(); V.bag.rotation.set(-0.5, 0.35, 0.1);
  const fresh = !store.get('thrown');
  message(used === 0 ? (fresh ? '按住沙包往前滑，放開' : online.on ? `${level.name}，開始丟！` : turns.on ? `${turns.name}，換你丟` : `第 ${levelNo + 1} 關：${level.tip}`) : used === BAGS - 1 ? '最後一個沙包！' : `還剩 ${W.bodies.length - W.count()} 罐`);
  $('hand').hidden = !(used === 0 && fresh);
}
function doThrow(x, power) {
  const p = V.bag.position;
  W.throwBag(p, P.throwVelocity(p, x, power, W.far));
  state = 'fly'; flyT = 0; used++;
  store.set('thrown', '1');
  $('hand').hidden = true;
  $('gauge').hidden = false;
  $('gaugeBar').style.height = `${Math.max(5, power * 100)}%`;
  message('');
  hud();
  online.progress(used, down, false);
  turns.touch();
  Snd.whoosh(power);
}
function celebrate(kind, scale, up = 0) {
  V.showPrize(scale, kind, up);
  if (!calmMotion.matches) V.confetti();
  Snd.win();
  if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 120]);
}
function finish() {
  W.removeBag();
  V.bag.visible = false;
  hud();
  const all = W.bodies.length, won = down === all;
  state = 'end';
  if (online.on) { if (won) Snd.win(); $('gauge').hidden = true; online.progress(used, down, true); return; }
  if (turns.on) { if (won) Snd.win(); turns.done(points(down, all, used), won ? '全部清光' : `掉了 ${down} 罐`); return; }
  keep();
  if (won) {
    const first = !best[levelNo], bigger = !first && used < best[levelNo];
    if (first || bigger) { best[levelNo] = used; store.set('best', JSON.stringify(best)); }
    const name = PLUSH[level.prize].name;
    $('resTitle').textContent = '全倒，得獎！';
    $('resText').textContent = first ? `用了 ${used} 個沙包，得到一隻${SIZE[used]}${name}` : bigger ? `只用 ${used} 個沙包，${name}變成${SIZE[used]}隻了` : `用了 ${used} 個沙包，${name}已經在獎品櫃裡`;
    celebrate(level.prize, SCALE[used]);
  } else {
    $('resTitle').textContent = all - down === 1 ? '差一罐！' : `掉了 ${down} 罐`;
    $('resText').textContent = `架子上還有 ${all - down} 罐，再試一次`;
    Snd.lose();
  }
  $('resText').textContent += `。這一趟 ${runScore()} 分`;
  const last = levelNo === LEVELS.length - 1;
  $('nextBtn').hidden = false;
  $('nextBtn').textContent = !won ? '再丟一次' : last ? '看排行榜' : '下一關';
  $('nextBtn').onclick = () => { Snd.wake(); if (!won) play(levelNo); else if (last) leave(); else play(levelNo + 1); };
  $('againBtn').hidden = !won;
  $('againBtn').onclick = () => { Snd.wake(); play(levelNo); };
  $('backBtn').onclick = showLevels;
  show('hud', 'result');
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
  const mid = V.toScreen(0, P.SHELF.top + 0.25, -W.far), side = V.toScreen(1, P.SHELF.top + 0.25, -W.far);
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
    if (loud && (state === 'fly' || state === 'end')) Snd.clank(loud);
    if (hit.bag) { Snd.thud(hit.bag); squash = Math.min(1, hit.bag / 6); if (navigator.vibrate) navigator.vibrate(25); }
  }
  W.bodies.forEach((b, i) => { V.cans[i].position.copy(b.translation()); V.cans[i].quaternion.copy(b.rotation()); });
  V.slide(W.slide);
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
    if (n !== down) { down = n; $('down').textContent = n; online.progress(used, down, false); }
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
wireSound(Snd);
$('playBtn').onclick = () => { Snd.wake(); play(nextNo()); };
$('levelsBtn').onclick = showLevels;
$('levelsHome').onclick = leave;
$('ranksBtn').onclick = () => showRanks();
addEventListener('pagehide', endRun);   // 直接按手機的返回鍵離開，成績也要留下來
$('cabinetBtn').onclick = cabinet;
$('matchBtn').onclick = () => turns.setup();
$('onlineBtn').onclick = () => { Snd.wake(); online.open(); };
$('parkBtn').onclick = () => { goTo('./'); };
onBack(() => goTo('./'));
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
  const champion = () => { build(LEVELS[0]); celebrate(LEVELS[Math.floor(Math.random() * LEVELS.length)].prize, 0.26, 0.33); };
  const stop = () => { W.removeBag(); V.hidePrize(); V.bag.visible = false; state = 'menu'; if ($('ask').open) $('ask').close(); };
  turns = createTurns({ show, rounds: MATCH, idle: stop, champion, wake: Snd.wake, play: i => start(MATCH[i]) });
  online = createOnline({
    show, message, champion, stop, home: goHome,
    // 一回合開始。already：斷線重連回來時，之前已經丟過幾個
    play(i, already = 0) {
      turns.stop();
      start(MATCH[i]);
      show('hud', 'live', 'bags', 'msg');
      if (already) { used = already; if (used >= BAGS) { state = 'end'; V.bag.visible = false; message('等其他人丟完…'); } else nextBag(); }
      if (!store.get('thrown')) $('hand').hidden = false;
      hud();
    },
  }, {
    prefix: 'cnshow-cans-', title: '沙包丟罐子', invite: '來比丟沙包', rounds: MATCH.map(l => ({ name: l.name, total: l.cans.length })), shots: BAGS, roundMs: 60000, points,
    left: n => `剩 ${n} 袋`, waiting: '等其他人丟完…', late: '這回合正在比，下一回合就輪到你一起丟',
  });
  wireLeave({ online, turns, home: goHome, menu: () => { if (state !== 'end') keep(); showLevels(); } });
  goHome();
  const code = invited();
  if (code !== null) online.open(code);
  requestAnimationFrame(tick);
  $('loading').remove();
  window.__cans = { doThrow, play, ranks: ladder.ranks, get run() { return runScore(); }, online, LEVELS, get match() { return turns.on; }, get state() { return state; }, get down() { return down; }, get used() { return used; }, V, get W() { return W; } };   // 測試用
}
boot();

autoUpdate(() => state === 'menu' && !turns?.on && !online?.on);
