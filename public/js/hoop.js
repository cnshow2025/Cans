// 夜市投籃機的流程
import * as P from './hoop-physics.js';
import { createHoopScene } from './hoop-scene.js';
import { readSwipe } from './swipe.js';
import * as Snd from './sound.js';
import { autoUpdate } from './pwa.js';
import { createOnline } from './online.js';
import { createTurns } from './turns.js';
import { createRanks } from './ranks.js';
import { TIERS, HOOP, HOOP_TOP, winHoop, hoopGot } from './prizes.js';
import { nameOf } from './toys.js';
import { $, tag, store as shared, addSheets, screens, wireLeave, wireSound, invited } from './ui.js';

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, SHOTS = 300;
const RULE = '進球 2 分，最後 10 秒 3 分，空心和連進有加分。第二回合籃框會左右移動。';
addSheets({ matchText: `同一支手機輪流投。一共兩回合，每人每回合 40 秒。${RULE}`, onlineText: `每個人用自己的手機，大家同時投。2 到 8 個人，兩回合，每回合 40 秒。${RULE}` });
const show = screens('home', 'ranks', 'setup', 'turn', 'online', 'room', 'live', 'hud', 'msg', 'gauge', 'hand', 'coin', 'count', 'result');
let V, W, score, state = 'load', no = 0, stage = P.STAGES[0], left = 0, wait = 0, pts = [], finger = null, hold = { x: 0, y: 0 }, grabbed = 0, from = null, lastBeep = 99, note = 0;
let online = null, turns = null, base = 0, shots = 0, makes = 0;   // base：斷線回來時，這一回合之前已經得的分數
let run = null;   // 自己玩的這一輪：{ cleared: 過了幾關, done: 記錄好的名次和獎品 }

const ranks = createRanks('hoop-ranks');
if (!ranks.list.length && Number(store.get('hoop-best'))) ranks.add(shared.get('myname') || '我', Number(store.get('hoop-best')), { stage: Number(store.get('hoop-stage')) || 0 });   // 還沒有排行榜時的最高分
const total = () => base + score.score;
const buzz = p => { if (navigator.vibrate) navigator.vibrate(p); };
function message(t, keep = 1.2) { $('msg').textContent = t; note = keep; }
function board() {
  const sec = Math.ceil(left), hot = state === 'play' && left <= P.HOT, solo = !online.on && !turns.on;
  $('pts').textContent = total(); $('goal').textContent = stage.goal || 0; $('time').textContent = sec; $('score').classList.toggle('hot', hot); $('score').classList.toggle('solo', solo);
  V.screen({ on: state !== 'menu', time: left, score: total(), hot, stage: stage.theme ?? no, streak: score.streak, label: solo ? '過關分數' : online.on ? '對手最高' : '回合', goal: solo ? stage.goal : online.on ? online.rival : no + 1, tag: solo ? `第 ${no + 1} 關` : `第 ${no + 1} 回合` });
  Snd.music(state === 'play' ? (hot ? 'hot' : 'play') : null);
}
// 停下來，機台留著當背景
function stop() {
  state = 'menu'; finger = null; no = 0; stage = P.STAGES[0]; left = stage.time; score = P.createScore(); base = 0;
  W = P.createHoop(); V.hidePrize(); board();
  for (const d of ['ask', 'rules']) if ($(d).open) $(d).close();
}
function goHome() {
  turns.stop(); run = null; stop();
  $('cabinetBtn').textContent = `獎品櫃 ${Object.keys(hoopGot()).length}／${HOOP.flat().length}`;
  show('home');
}
// 投幣 → 開第一關
function insert() {
  Snd.wake(); turns.stop(); stop(); run = { cleared: 0, done: null };
  state = 'coin'; wait = 1.15;
  show('hud', 'coin'); $('coin').getAnimations().forEach(a => { a.cancel(); a.play(); }); setTimeout(Snd.coin, 650); board();
}
// s：這一關或這一回合；i：第幾個
function begin(s, i) {
  no = i; stage = s; left = s.time; shots = makes = 0; W = P.createHoop(s.move);
  state = 'count'; wait = 2.4; lastBeep = 99; finger = null; hold = { x: 0, y: 0 }; V.hidePrize();
  show('hud', 'msg', 'count', ...(online.on ? ['live'] : []));
  message(run ? `${s.name}：${s.tip}` : turns.on ? `${turns.name}，準備投籃` : s.name, 9); board();
}
const report = done => online.progress(Math.min(SHOTS, shots + (done ? 1 : 0)), total(), done);
function shoot(x, power) {
  const b = W.shoot({ x: P.HAND.x + hold.x, y: P.HAND.y + hold.y, z: P.HAND.z }, P.assist(x, W.hx), power);
  if (!b) return;
  store.set('hoop-thrown', '1'); $('hand').hidden = true; $('gauge').hidden = false; $('gaugeBar').style.height = `${Math.max(5, power * 100)}%`;
  shots++; turns.touch(); report(false);
  hold = { x: 0, y: 0 }; Snd.whoosh(power * 0.5); if (note > 0) message('');
}
function pop(text, three) { const p = V.toScreen(W.hx, P.RIM.y + 0.1, 0), e = document.createElement('b'); e.textContent = text; e.style.left = `${p.x}px`; e.style.top = `${p.y}px`; if (three) e.className = 'three'; $('pops').append(e); setTimeout(() => e.remove(), 950); }
// 這一輪結束（沒過關、全破、或中途離開）：記進排行榜、發獎品。只會做一次
function endRun() {
  if (!run || run.done) return;
  const n = score.score, c = run.cleared, best = Number(store.get('hoop-best')) || 0;
  run.done = { score: n, rank: n > 0 ? ranks.add(shared.get('myname') || '我', n, { stage: c }) : null, prize: c ? winHoop(c === 3 && n >= HOOP_TOP ? 4 : c) : null, tier: c === 3 && n >= HOOP_TOP ? 4 : c, record: n > best && best > 0 };
  if (n > best) store.set('hoop-best', n);
  store.set('hoop-stage', Math.max(c, Number(store.get('hoop-stage')) || 0));
}
const party = () => { Snd.win(); if (!still) V.confetti(); buzz([40, 60, 40, 60, 120]); };
function finish() {
  state = 'end'; board();
  if (online.on) { report(true); message('等其他人投完…', 99); return; }
  if (turns.on) { turns.done(score.score, `投進 ${makes} 球`); return; }
  const pass = score.score >= stage.goal, last = no === P.STAGES.length - 1;
  if (pass) run.cleared = no + 1;
  if (!pass || last) endRun();
  const d = run.done, prize = d && d.prize;
  $('resTitle').textContent = pass ? (last ? '三關全破！' : `${stage.name}過關！`) : '時間到';
  $('resText').textContent = d ? `${pass ? `總分 ${d.score} 分` : `${d.score} 分，差 ${stage.goal - d.score} 分過關`}${d.rank ? `，排第 ${d.rank.place} 名` : ''}${prize ? `。得到${TIERS[d.tier]}：${nameOf(prize.kind)}` : ''}` : `目前 ${score.score} 分，下一關要到 ${P.STAGES[no + 1].goal} 分`;
  $('nextBtn').textContent = pass && !last ? `開始${P.STAGES[no + 1].name}` : '再投 10 元';
  $('nextBtn').onclick = () => { Snd.wake(); if (pass && !last) begin(P.STAGES[no + 1], no + 1); else insert(); };
  $('homeBtn').textContent = d ? '看排行榜' : '先不玩了';
  if (prize) V.prize(prize.kind, 0.16);
  if (pass || prize) party(); else Snd.lose();
  show('hud', 'result');
}

// ===== 排行榜 =====
// 離開的時候：這次的成績記進去，看看排第幾名
function leave() {
  endRun();
  const d = run && run.done;
  if (d && d.rank) showRanks(d); else goHome();
}
const day = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
function showRanks(d = null) {
  stop(); Snd.music(null);
  const mine = d && d.rank.e, place = mine && ranks.place(mine), n = ranks.list.length;
  $('rankTitle').textContent = mine ? `你排第 ${place} 名` : '排行榜';
  const above = mine && ranks.list.filter(x => x.score > mine.score).at(-1);
  $('rankNote').textContent = !n ? '還沒有成績，投一場試試看' : !mine ? '這支手機的最高分' : `這次 ${mine.score} 分${d.record ? '，破最高分紀錄！' : above ? `，再多 ${above.score - mine.score + 1} 分就贏過第 ${ranks.place(above)} 名` : ''}${d.prize ? `${d.record ? '' : '。'}得到${TIERS[d.tier]}：${nameOf(d.prize.kind)}` : ''}`;
  $('whoRow').hidden = !mine;
  const top = ranks.list.slice(0, 10), rows = mine && !top.includes(mine) ? [...top.slice(0, 9), mine] : top;
  const draw = () => $('rankList').replaceChildren(...rows.map((e, i) => {
    const li = document.createElement('li'), p = ranks.place(e); if (e === mine) li.className = 'now'; if (i === 9 && !top.includes(e)) li.classList.add('gap');
    li.append(tag('strong', p), tag('span', e.name), tag('em', e.stage ? `過 ${e.stage} 關` : day(e.at)), tag('b', `${e.score} 分`)); return li;
  }));
  draw();
  if (mine) { $('who').value = mine.name === '我' ? '' : mine.name; $('who').oninput = () => { const name = $('who').value.trim(); ranks.rename(mine, name || '我'); shared.set('myname', name); draw(); }; }
  show('ranks');
  $('ranks').scrollTop = 0;   // 名次寫在最上面，一定要看得到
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
        makes++; pop(`+${n}`, hot); V.say(hot ? '三分！' : e.clean ? '空心！' : '進！', hot ? '#ff3b1f' : e.clean ? '#e0218a' : '#ff8a00'); V.swish(); Snd.swish(e.clean, score.streak); buzz(25); board(); report(false);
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
  if (state === 'coin') { if ((wait -= dt) <= 0) begin(P.STAGES[0], 0); }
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
  } else if (state === 'end' && online.on) board();
  else if (state === 'buzzer') { wait -= dt; if (!W.flying || wait <= 0) { if (wait < 2.4) finish(); } }   // 已經出手的球還算分
  if (state === 'play' || state === 'count') { const b = W.grab(); if (b) { from = { ...b.p }; grabbed = 0; } }
  grabbed += dt;
  for (const b of W.balls) {
    if (b.state !== 'hand') V.ball(b.id, b.p, b.v, b.state === 'fly', dt);
    else { const k = Math.min(1, grabbed / 0.16), e = k * (2 - k), h = { x: P.HAND.x + hold.x, y: P.HAND.y + hold.y, z: P.HAND.z }; V.ball(b.id, from ? { x: from.x + (h.x - from.x) * e, y: from.y + (h.y - from.y) * e, z: from.z + (h.z - from.z) * e } : h); }
  }
  V.hoop(W.hx);
  if (note > 0 && (note -= dt) <= 0) $('msg').textContent = '';
  if (state === 'play' || state === 'count' || state === 'buzzer' || (state === 'end' && online.on)) $('msg').hidden = !$('msg').textContent;
  V.frame(dt, state === 'play' && !still ? 1 : 0); V.render();
}

wireSound(Snd);
$('playBtn').onclick = insert;
$('homeBtn').onclick = leave;
$('ranksBtn').onclick = () => showRanks();
$('rankAgain').onclick = insert; $('rankHome').onclick = goHome;
$('onlineBtn').onclick = () => { Snd.wake(); online.open(); };
$('matchBtn').onclick = () => turns.setup();
$('cabinetBtn').onclick = () => { location.href = 'cabinet.html'; };
$('parkBtn').onclick = () => { location.href = './'; };
$('rulesBtn').onclick = () => $('rules').showModal();
$('rulesOk').onclick = () => $('rules').close();
addEventListener('contextmenu', e => e.preventDefault());
try {
  V = createHoopScene(view); V.resize(); addEventListener('resize', V.resize);
  const kinds = HOOP.flat(), champion = () => { V.prize(kinds[Math.floor(Math.random() * kinds.length)], 0.13, true); party(); };
  score = P.createScore();
  turns = createTurns({ show, rounds: P.MATCH, idle: stop, champion, wake: Snd.wake, play: i => { run = null; score = P.createScore(); base = 0; begin(P.MATCH[i], i); } });
  online = createOnline({
    show, message: t => message(t, 99), champion, stop, home: goHome,
    // already、info：斷線重連回來時，之前投過幾球、得幾分、剩幾秒
    play(i, already = 0, info = {}) {
      turns.stop(); run = null; score = P.createScore(); base = already ? info.down : 0;
      begin(P.MATCH[i], i);
      if (already >= SHOTS || (already && info.left < 8)) { shots = already; left = 0; state = 'end'; $('count').hidden = true; report(true); message('等其他人投完…', 99); }
      else if (already) { shots = already; left = Math.min(left, info.left - 6); wait = 0.8; }
    },
  }, {
    prefix: 'cnshow-hoop-', title: '夜市投籃機', invite: '來比投籃機', rounds: P.MATCH.map(x => ({ name: x.name, total: 999 })), shots: SHOTS, roundMs: 50000, points: n => n,
    left: n => `投 ${Math.max(0, SHOTS - n)} 球`, waiting: '等其他人投完…', late: '這回合正在比，下一回合就輪到你一起投',
  });
  wireLeave({ online, turns, home: goHome, menu: leave });
  goHome();
  const code = invited(); if (code !== null) online.open(code);
  requestAnimationFrame(tick); $('loading').remove();
  window.__hoop = { shoot, begin: i => begin(P.STAGES[i], i), P, V, set left(x) { left = x; }, get left() { return left; }, get state() { return state; }, get W() { return W; }, get score() { return total(); }, ranks, set points(n) { score = P.createScore(); while (score.score < n) { score.make(false, false); score.miss(); } board(); } };   // 測試用
} catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => state === 'menu' && !turns?.on && !online?.on);
