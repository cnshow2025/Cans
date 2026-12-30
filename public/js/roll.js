// 九宮格滾球的流程
import * as P from './roll-physics.js';
import { createRollScene, COLORS } from './roll-scene.js';
import { readSwipe } from './swipe.js';
import * as Snd from './sound.js';
import { autoUpdate, goTo, onBack } from './pwa.js';

import { createOnline } from './online.js';
import { createTurns } from './turns.js';
import { TIERS, ROLL, tierOf, winRoll, rollGot } from './prizes.js';
import { nameOf } from './toys.js';
import { createBoard } from './board.js';
import { $, addSheets, screens, wireLeave, wireSound, invited } from './ui.js';

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, r = P.BALL.r, EDGE = P.TABLE.half - r - 0.015;
let V, G, state = 'load', no = 0, startX = 0, pts = [], finger = null, wait = 0, lines = 0, shown = new Set(), far = 0;   // far：這顆球滾到多遠

const RULE = '留住一顆球 1 分，連成一條線再加 3 分，九個洞全滿再加 5 分。第二回合分數加倍。';
addSheets({ matchText: `同一支手機輪流滾。一共兩回合，每人每回合九顆球。${RULE}`, onlineText: `每個人用自己的手機，大家同時滾。2 到 8 個人，兩回合。${RULE}` });
const ladder = createBoard({ key: 'roll-ranks', who: '這次是誰滾的？', again: '再玩一局', empty: '還沒有成績，滾一局試試看', detail: e => e.lines && `${e.lines} 條線`, onAgain: () => { Snd.wake(); play(); }, onHome: () => goHome() });
const show = screens('home', 'ranks', 'setup', 'turn', 'result', 'online', 'room', 'live', 'hud', 'balls', 'msg', 'gauge', 'hand');
if (!ladder.ranks.list.length && Number(store.get('roll-best'))) {   // 還沒有排行榜時的最好成績
  const b = Number(store.get('roll-best')), l = Math.floor(b / 10), n = b % 10; ladder.add(n + l * 3 + (n === 9 ? 5 : 0), { lines: l });
}
let run = null;   // 自己玩的這一局：{ rank: 記進排行榜的那一筆, extra: 得到什麼獎 }
let online = null, turns = null, times = 1;   // times：這一回合的分數倍數
const points = () => P.scoreOf(G.held) * times;

const message = t => { $('msg').textContent = t; };
function hud() {
  $('held').textContent = G.held.filter(h => h !== null).length;
  $('lines').textContent = lines;
  $('balls').replaceChildren(...COLORS.map((c, i) => { const e = document.createElement('i'); e.style.background = c; if (i < no || (i === no && state === 'roll')) e.className = 'used'; return e; }));
}
// extra：比賽時多顯示的東西
function start(...extra) {
  G = P.createRoll(); V.reset(); no = 0; lines = 0; shown = new Set();
  show('hud', 'balls', 'msg', ...extra);
  ready();
}
function stop() {   // 回到選單：檯子留著當背景
  Snd.roll(0); state = 'menu';
  G = P.createRoll(); V.reset();
  for (const d of ['ask', 'rules']) if ($(d).open) $(d).close();
}
function goHome() {
  turns.stop(); run = null; stop();
  $('cabinetBtn').textContent = `獎品櫃 ${Object.keys(rollGot()).length}／${ROLL.flat().length}`;
  show('home');
}
function play() { turns.stop(); times = 1; run = { rank: undefined, extra: '' }; start(); }
// 這一局記進排行榜，只記一次
function endRun() { if (run && run.rank === undefined) run.rank = ladder.add(points(), { lines }); }
function showRanks(r = null) { stop(); ladder.fill(r && r.rank, r ? r.extra : ''); show('ranks'); $('ranks').scrollTop = 0; }
// 離開的時候看看排第幾名
function leave() { endRun(); if (run && run.rank) showRanks(run); else goHome(); }
function ready() {
  state = 'ready'; startX = 0;
  V.pose(no); put();
  message(no === 0 ? (!store.get('roll-thrown') ? '按住球往前滑，放開' : online.on ? `${P.ROUNDS[times - 1].name}，開始滾！` : turns.on ? `${turns.name}，換你滾` : '按住球往前滑，放開') : no === 8 ? '最後一顆球！' : '');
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
  turns.touch(); online.progress(no + 1, points(), false);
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
  online.progress(no, points(), false);
}
const buzz = () => { if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 120]); };
function finish() {
  const n = G.held.filter(x => x !== null).length, tier = tierOf(lines, n);
  state = 'end';
  if (online.on) { $('gauge').hidden = true; if (tier) Snd.win(); online.progress(P.BALL.count, points(), true); return; }
  if (turns.on) { if (tier) Snd.win(); turns.done(points(), lines ? `連成 ${lines} 條線，留住 ${n} 顆` : `留住 ${n} 顆`); return; }
  const best = store.get('roll-best') === null ? -1 : Number(store.get('roll-best')), value = lines * 10 + n;
  endRun();
  if (tier) {
    rollGot();   // 先補以前該得的，再發這一次的
    const p = winRoll(tier);
    $('resTitle').textContent = `${TIERS[tier]}！${nameOf(p.kind)}`;
    $('resText').textContent = `${tier === 4 ? '九個洞全部滾滿了' : `連成 ${lines} 條線，留住 ${n} 顆球`}${p.count > 1 ? `，這是第 ${p.count} 個` : '，放進獎品櫃了'}`;
    run.extra = `得到${TIERS[tier]}：${nameOf(p.kind)}`;
    V.celebrate(p.kind, [0, 0.12, 0.135, 0.155, 0.18][tier], still); Snd.win(); buzz();
  } else { $('resTitle').textContent = `留住 ${n} 顆`; $('resText').textContent = '三顆連成一條線就有獎，再試一次'; Snd.lose(); }
  if (run.rank) $('resText').textContent += `。這局 ${points()} 分，排第 ${run.rank.place} 名`;
  $('homeBtn').textContent = run.rank ? '看排行榜' : '回首頁';
  if (value > best) store.set('roll-best', value);
  show('hud', 'result');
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

wireSound(Snd);
const cabinet = () => { goTo('cabinet.html'); };
$('playBtn').onclick = $('againBtn').onclick = () => { Snd.wake(); play(); };
$('onlineBtn').onclick = () => { Snd.wake(); online.open(); };
$('matchBtn').onclick = () => turns.setup();
$('cabinetBtn').onclick = $('seeBtn').onclick = cabinet;
$('homeBtn').onclick = leave;
$('ranksBtn').onclick = () => showRanks();
$('parkBtn').onclick = () => { goTo('./'); };
onBack(() => goTo('./'));
$('rulesBtn').onclick = () => $('rules').showModal();
$('rulesOk').onclick = () => $('rules').close();
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) Snd.roll(0); });
try {
  V = createRollScene(view); V.resize(); addEventListener('resize', V.resize);
  const kinds = ROLL.flat(), champion = () => { V.celebrate(kinds[Math.floor(Math.random() * kinds.length)], 0.12, still, true); Snd.win(); buzz(); };
  turns = createTurns({ show, rounds: P.ROUNDS, idle: stop, champion, wake: Snd.wake, play: i => { times = P.ROUNDS[i].times; start(); } });
  online = createOnline({
    show, message, champion, stop, home: goHome,
    // already：斷線重連回來時，之前已經滾過幾顆
    play(i, already = 0) {
      turns.stop(); times = P.ROUNDS[i].times; start('live');
      if (already >= P.BALL.count) { V.hide(no); no = already; state = 'end'; message('等其他人滾完…'); hud(); } else if (already) { V.hide(no); no = already; ready(); }
    },
  }, {
    prefix: 'cnshow-roll-', title: '九宮格滾球', invite: '來比九宮格滾球', rounds: P.ROUNDS.map(x => ({ name: x.name, total: P.MAX_SCORE * x.times })), shots: P.BALL.count, roundMs: 100000, points: n => n,
    left: n => `剩 ${n} 球`, waiting: '等其他人滾完…', late: '這回合正在比，下一回合就輪到你一起滾',
  });
  wireLeave({ online, turns, home: goHome, menu: leave });
  goHome();
  const code = invited();
  if (code !== null) online.open(code);
  requestAnimationFrame(tick); $('loading').remove();
  window.__roll = { play, ranks: ladder.ranks, points, shoot(x, toX, p) { startX = x; shoot(toX, p); }, P, get state() { return state; }, get no() { return no; }, get G() { return G; }, V };   // 測試用
} catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => state === 'menu' && !turns?.on && !online?.on);
