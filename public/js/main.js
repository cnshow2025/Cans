import R from '../vendor/rapier.js';
import * as P from './physics.js';
import { readSwipe } from './swipe.js';
import { createScene } from './scene.js';
import { LEVELS, MATCH } from './levels.js';
import { PLUSH } from './plush.js';
import { createOnline } from './online.js';
import * as Snd from './sound.js';

const $ = id => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem('cans-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('cans-' + k, v); } catch {} } };
const BAGS = 3;
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
let V, W, state = 'load', used = 0, down = 0, flyT = 0, waitT = 0, squash = 0, pts = [], finger = null, hold = { x: 0, y: 0 };
let online = null;   // 手機連線比賽
let level = LEVELS[0], levelNo = 0, match = null;   // match：輪流比賽；null 是自己闖關
// 紀錄：每一關最少用幾個沙包清光（有清光就有娃娃）
let best = {};
try { best = JSON.parse(store.get('best')) || {}; } catch {}
const SIZE = ['', '超大', '大', '小'], SCALE = [0, 0.3, 0.24, 0.18];
const isOpen = i => i === 0 || !!best[i - 1] || !!best[i];
const nextNo = () => { const i = LEVELS.findIndex((_, k) => !best[k]); return i < 0 ? 0 : i; };

// ===== 畫面切換 =====
const SCREENS = ['home', 'levels', 'cabinet', 'setup', 'turn', 'result', 'online', 'room', 'live', 'hud', 'bags', 'msg', 'gauge', 'hand'];
function show(...ids) { for (const id of SCREENS) $(id).hidden = !ids.includes(id); }
function button(html, fn) { const b = document.createElement('button'); b.append(...html); b.onclick = fn; return b; }
const tag = (name, text) => { const e = document.createElement(name); e.textContent = text; return e; };

function goHome() {
  match = null;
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
  show('levels');
}
let drawn = false;
function showCabinet() {
  state = 'menu'; V.hidePrize(); V.bag.visible = false;
  const got = LEVELS.filter((_, i) => best[i]).length;
  $('cabinetNote').textContent = got === LEVELS.length ? '全部收集到了！' : `收集到 ${got} 隻，還有 ${LEVELS.length - got} 隻`;
  if (!drawn) {
    $('prizes').replaceChildren(...LEVELS.map((l, i) => {
      const c = document.createElement('canvas');
      c.width = c.height = 200;
      V.thumb(l.prize, c);
      return button([c, tag('span', ''), tag('small', '')], () => lookAt(i));
    }));
    V.resize();
    drawn = true;
  }
  LEVELS.forEach((l, i) => {
    const b = $('prizes').children[i];
    b.disabled = !best[i];
    b.children[1].textContent = best[i] ? PLUSH[l.prize].name : '？';
    b.children[2].textContent = best[i] ? `${SIZE[best[i]]}隻` : `第 ${i + 1} 關`;
  });
  show('cabinet');
}
function lookAt(i) {   // 從獎品櫃拿一隻出來看
  state = 'look';
  V.cans.forEach(c => { c.visible = false; });
  V.showPrize(SCALE[best[i]], LEVELS[i].prize);
  $('resTitle').textContent = PLUSH[LEVELS[i].prize].name;
  $('resText').textContent = `第 ${i + 1} 關「${LEVELS[i].name}」的獎品`;
  $('nextBtn').hidden = $('againBtn').hidden = true;
  $('backBtn').className = 'gold';
  $('backBtn').textContent = '回獎品櫃';
  $('backBtn').onclick = showCabinet;
  show('result');
}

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
function play(i) { match = null; levelNo = i; start(LEVELS[i]); }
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
  message(used === 0 ? (fresh ? '按住沙包往前滑，放開' : online.on ? `${level.name}，開始丟！` : match ? `${match.names[match.who]}，換你丟` : `第 ${levelNo + 1} 關：${level.tip}`) : used === BAGS - 1 ? '最後一個沙包！' : `還剩 ${W.bodies.length - W.count()} 罐`);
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
  if (match) { matchScore(won); return; }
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
  const last = levelNo === LEVELS.length - 1;
  $('nextBtn').hidden = false;
  $('nextBtn').textContent = !won ? '再丟一次' : last ? '看獎品櫃' : '下一關';
  $('nextBtn').onclick = () => { Snd.wake(); if (!won) play(levelNo); else if (last) showCabinet(); else play(levelNo + 1); };
  $('againBtn').hidden = !won;
  $('againBtn').onclick = () => { Snd.wake(); play(levelNo); };
  $('backBtn').className = '';
  $('backBtn').textContent = '選關卡';
  $('backBtn').onclick = showLevels;
  show('hud', 'result');
}

// ===== 輪流比賽 =====
let people = Math.min(4, Math.max(2, Number(store.get('people')) || 2)), names = [];
try { names = JSON.parse(store.get('names')) || []; } catch {}
function showSetup() {
  $('count').replaceChildren(...[2, 3, 4].map(n => {
    const b = button([`${n} 人`], () => { keepNames(); people = n; store.set('people', n); showSetup(); });
    b.setAttribute('aria-pressed', n === people);
    return b;
  }));
  $('names').replaceChildren(...Array.from({ length: people }, (_, i) => {
    const e = document.createElement('input');
    e.maxLength = 6; e.placeholder = `玩家 ${i + 1}`; e.value = names[i] || ''; e.setAttribute('aria-label', `玩家 ${i + 1} 的名字`);
    return e;
  }));
  show('setup');
}
function keepNames() { [...$('names').children].forEach((e, i) => { names[i] = e.value.trim(); }); store.set('names', JSON.stringify(names)); }
function startMatch() {
  keepNames();
  match = { names: Array.from({ length: people }, (_, i) => names[i] || `玩家 ${i + 1}`), score: Array(people).fill(0), gain: Array(people).fill(null), round: 0, who: 0 };
  showTurn();
}
function matchScore(won) {
  const pts = down + (won ? (BAGS - used) * 2 : 0);
  match.score[match.who] += pts;
  match.gain[match.who] = pts;
  if (won) Snd.win();
  const said = `${match.names[match.who]}${won ? ' 全部清光' : ` 掉了 ${down} 罐`}，得 ${pts} 分`;
  if (++match.who === people) { match.who = 0; match.round++; }
  showTurn(said);
}
function showTurn(said = '') {
  state = 'menu';
  V.bag.visible = false;
  const m = match, over = m.round === MATCH.length;
  const order = m.names.map((_, i) => i);
  if (over) order.sort((a, b) => m.score[b] - m.score[a]);
  table(order.map(i => ({ place: over ? order.findIndex(x => m.score[x] === m.score[i]) + 1 : i + 1, name: m.names[i], gain: !over && m.gain[i] !== null ? `+${m.gain[i]}` : '', score: m.score[i], now: !over && i === m.who })));
  $('turn').classList.toggle('end', over);
  if (over) {
    const top = order.filter(i => m.score[i] === m.score[order[0]]).map(i => m.names[i]);
    $('turnRound').textContent = said;
    $('turnTitle').textContent = top.length > 1 ? `${top.join('、')} 平手！` : `${top[0]} 贏了！`;
    $('turnBtn').textContent = '再比一場';
    $('turnBtn').onclick = () => { Snd.wake(); startAgain(); };
    build(LEVELS[0]);
    celebrate(LEVELS[Math.floor(Math.random() * LEVELS.length)].prize, 0.26, 0.33);
  } else {
    if (m.who === 0) m.gain.fill(null);
    const l = MATCH[m.round];
    $('turnRound').textContent = said || `第 ${m.round + 1} 回合，共 ${MATCH.length} 回合`;
    $('turnTitle').textContent = `輪到 ${m.names[m.who]}`;
    $('turnBtn').textContent = `第 ${m.round + 1} 回合：${l.name}`;
    $('turnBtn').onclick = () => { Snd.wake(); start(l); };
  }
  show('turn');
}
function table(rows) {
  $('table').replaceChildren(...rows.map(r => {
    const li = document.createElement('li');
    if (r.now) li.className = 'now';
    li.append(tag('strong', r.place), tag('span', r.name), tag('em', r.gain), tag('b', `${r.score} 分`));
    return li;
  }));
}
function startAgain() { V.hidePrize(); used = 0; match.score.fill(0); match.gain.fill(null); match.round = match.who = 0; showTurn(); }
const busyMatch = () => match && match.round < MATCH.length && (match.round || match.who || used);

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
let sound = store.get('sound') !== 'off';
function drawSound() { $('soundBtn').textContent = sound ? '聲音 開' : '聲音 關'; $('soundBtn').setAttribute('aria-pressed', sound); Snd.setOn(sound); }
$('soundBtn').onclick = () => { sound = !sound; store.set('sound', sound ? 'on' : 'off'); drawSound(); Snd.wake(); };
$('playBtn').onclick = () => { Snd.wake(); play(nextNo()); };
$('levelsBtn').onclick = showLevels;
$('cabinetBtn').onclick = showCabinet;
$('matchBtn').onclick = showSetup;
$('goMatch').onclick = () => { Snd.wake(); used = 0; startMatch(); };
function ask(text, stay) { $('askText').textContent = text; $('askNo').textContent = stay; $('ask').showModal(); }
const askMatch = () => ask('比賽還沒結束，要離開嗎？分數不會保留。', '繼續比賽');
const askRoom = () => ask(online.host ? '你是房主，離開後房間就會關掉。要離開嗎？' : '要離開房間嗎？', '留下來');
$('onlineBtn').onclick = () => { Snd.wake(); online.open(); };
$('leaveBtn').onclick = () => { if (online.on) askRoom(); else if (busyMatch()) askMatch(); else if (match) showSetupAgain(); else showLevels(); };
$('askNo').onclick = () => $('ask').close();
$('askYes').onclick = () => { $('ask').close(); if (online.on) online.leave(); else goHome(); };
document.querySelectorAll('.toHome').forEach(b => { b.onclick = () => { if (online.on) askRoom(); else if (b.id === 'turnHome' && busyMatch()) askMatch(); else goHome(); }; });
function showSetupAgain() { match = null; state = 'menu'; V.bag.visible = false; showSetup(); }
// 結束遊戲：瀏覽器不一定准網頁關掉自己，關不掉就說明怎麼關
$('quitBtn').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  window.close();
  setTimeout(() => { if (!window.closed && document.visibilityState === 'visible') $('quitBtn').textContent = '請滑掉 App'; }, 500);
};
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
  online = createOnline({
    show, tag, store, message, table, home: goHome,
    // 一回合開始。already：斷線重連回來時，之前已經丟過幾個
    play(l, already = 0) {
      match = null;
      start(l);
      show('hud', 'live', 'bags', 'msg');
      if (already) { used = already; if (used >= BAGS) { state = 'end'; V.bag.visible = false; message('等其他人丟完…'); } else nextBag(); }
      if (!store.get('thrown')) $('hand').hidden = false;
      hud();
    },
    stop() { W.removeBag(); V.bag.visible = false; state = 'menu'; if ($('ask').open) $('ask').close(); },
    celebrate(kind) { build(LEVELS[0]); celebrate(kind, 0.26, 0.33); },
  });
  goHome();
  const code = new URLSearchParams(location.search).get('room');   // 掃 QR code 或點連結進來
  if (code) { history.replaceState(null, '', location.pathname); online.open(/^[1-9]$/.test(code) ? code : ''); }
  requestAnimationFrame(tick);
  $('loading').remove();
  window.__cans = { doThrow, play, online, LEVELS, get match() { return match; }, get state() { return state; }, get down() { return down; }, get used() { return used; }, V, get W() { return W; } };   // 測試用
}
boot();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let had = !!navigator.serviceWorker.controller;   // 第一次安裝不用重新整理
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had) { const go = () => (state !== 'menu' || match || online?.on ? setTimeout(go, 1000) : location.reload()); go(); }
    had = true;
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
}
