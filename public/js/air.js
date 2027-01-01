// 氣墊球的流程：闖關賽、自由對打、一支手機兩個人、兩支手機連線
import * as P from './air-physics.js';
import { createAirScene, LOOKS } from './air-scene.js';
import { createSync } from './air-net.js';
import { createAirRoom } from './air-room.js';
import { createOnline } from './online.js';
import { createBoard } from './board.js';
import { AIR, TIERS, winAir, airTier } from './prizes.js';
import { nameOf } from './toys.js';
import * as Snd from './sound.js';
import { autoUpdate, goTo, onBack, fullScreen } from './pwa.js';
import { $, screens, wireSound, wireLeave, addSheets, invited, button, tag } from './ui.js';

const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
addSheets({ matchText: '', onlineText: '兩個人各用自己的手機，都看到自己在下面。先得 7 分贏。' });
const ladder = createBoard({ key: 'air-ranks', who: '這次是誰打的？', again: '再闖一次', empty: '還沒有成績，去闖關試試看', detail: e => e.stage && `過 ${e.stage} 關`, onAgain: () => stage(0), onHome: () => goHome() });
const buzz = p => { if (navigator.vibrate) navigator.vibrate(p); }, show = screens('home', 'hud', 'levels', 'looks', 'result', 'ranks', 'online', 'room', 'turn', 'live', 'setup'), BURST = 50;   // BURST：幾秒沒有多球就來一次
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, live = () => ['ready', 'play', 'goal'].includes(state);
// mode：stage 闖關、free 自由對打、duo 一支手機兩個人、net 連線
// state：menu 首頁、ready 預備、play 比賽中、goal 剛得分、over 結束
let V, G = P.createTable(), state = 'menu', mode = 'free', level = 'easy', score = [0, 0], goalAt = P.WIN, wait = 0, robots = [], paused = false, clock = 0, nextBurst = BURST, first = true, crazy = false, demo = null, loser = null;
let no = 0, total = 0, done = null, N = null, sync = null;   // no 第幾關、total 闖關總分、done 這一次闖關的結果；N 連線房間的狀態
const fingers = [null, null];   // 哪一根手指在控制哪一邊
const wins = () => { try { return JSON.parse(get('air-wins')) || {}; } catch { return {}; } };

let sayLeft = 0;   // 字還要留多久
function say(a, b = a, keep = 1.2) { sayLeft = keep; [a, b].forEach((t, i) => { const e = $(`say${i}`); if (!t && !e.textContent) return; e.textContent = t; e.classList.remove('in'); if (t) { void e.offsetWidth; e.classList.add('in'); } }); }
function draw() { $('p0').textContent = score[0]; $('p1').textContent = score[1]; V.score(score); }
function calmDown() { crazy = false; V.frenzy(false); }
function stop() {
  state = 'menu'; paused = false; N = sync = null; document.body.classList.remove('duo'); fingers[0] = fingers[1] = null; say('', '', 0); Snd.air(0); calmDown(); V.noPrize(); for (const d of ['pause', 'rules', 'ask']) if ($(d).open) $(d).close();
  V.view(false); score = [0, 0]; draw(); G = P.createTable(); G.serve(null); demo = [0, 1].map(i => P.createRobot(G, i, P.LEVELS.normal));   // 首頁的背景讓兩個電腦互打
}
function goHome() { stop(); total = 0; done = null; show('home'); }
// 開始一場。m：哪一種玩法；foe：對手的名字；L：電腦的程度
function start(m, foe, L, text = '預備') {
  Snd.wake(); fullScreen(); mode = m; document.body.classList.toggle('duo', m === 'duo'); V.noPrize(); V.view(m === 'duo'); score = [0, 0]; goalAt = m === 'stage' ? P.STAGE_WIN : P.WIN; clock = 0; nextBurst = BURST; first = true; calmDown(); paused = false; G = P.createTable(m === 'net'); fingers[0] = fingers[1] = null;
  robots = L ? [P.createRobot(G, 1, L)] : []; $('foe').textContent = foe; $('leaveBtn').textContent = m === 'net' ? '離開' : '暫停'; draw(); show('hud'); state = 'ready'; wait = text === '預備' ? 1.3 : 2; loser = null; say(text, text, 9); Snd.beep(false); Snd.air(1);
}
const free = () => start('free', P.LEVELS[level].name, P.LEVELS[level]);
function stage(n) { if (!n) { total = 0; done = null; } no = n; const s = P.STAGES[n]; start('stage', s.name, s, `第 ${n + 1} 關\n${s.name}`); }
function crazyTime() { crazy = true; V.frenzy(true); say('多球時間！', '多球時間！', 1.5); Snd.siren(); buzz([60, 40, 60, 40, 60]); }
function burst() { first = false; nextBurst = clock + BURST; G.burst(); crazyTime(); }
function cheer(side) { const good = mode === 'duo' || side === 0; V.goal(side); Snd.goal(good); buzz(good ? [30, 30, 80] : 120); say(side === 0 ? '得分！' : mode === 'duo' ? '' : '被進球了', side === 1 ? '得分！' : ''); }
function goal(side) {
  score[side]++; draw(); cheer(side);
  if (score[side] >= goalAt) return finish(side);
  loser = 1 - side;
  if (!G.pucks.length) { if (crazy) { calmDown(); nextBurst = clock + BURST; } state = 'goal'; wait = 1.1; }
}
function finish(side) {
  const won = side === 0, duo = mode === 'duo'; state = 'over'; wait = 1.5; G.clear(); calmDown(); Snd.air(0); fingers[0] = fingers[1] = null;
  say(won ? '贏了！' : '輸了', won ? '輸了' : '贏了！', 9);
  if (duo || won) { Snd.win(); if (!calm) V.confetti(won ? -0.3 : 0.3); } else Snd.lose();
  if (mode === 'free' && won) { const w = wins(); w[level] = (w[level] || 0) + 1; set('air-wins', JSON.stringify(w)); }
  if (mode === 'stage') { total += P.stageScore(no, score[0], score[1]); if (won) no++; if (!won || no === P.STAGES.length) record(); }   // no 變成已經過了幾關
}
// 闖關結束（輸了、全破或中途離開）：記進排行榜，過關的人得獎。一次只記一回
function record() {
  if (done || mode !== 'stage' || !total) return done;
  const t = airTier(no); done = { stage: no, score: total, rank: ladder.add(total, { stage: no }), tier: t, prize: t ? winAir(t) : null }; set('air-stage', Math.max(no, Number(get('air-stage')) || 0)); return done;
}
const prizeText = () => (done && done.prize ? `得到${TIERS[done.tier]}：${nameOf(done.prize.kind)}${done.prize.count > 1 ? `（第 ${done.prize.count} 個）` : ''}` : '');
function result() {
  const won = score[0] > score[1], put = (title, text, a, af, b, bf) => { $('resTitle').textContent = title; $('resText').textContent = text; $('againBtn').textContent = a; $('againBtn').disabled = !af; $('againBtn').onclick = af; $('homeBtn').textContent = b; $('homeBtn').onclick = bf; };
  $('result').classList.toggle('low', false);
  if (mode === 'net') {
    const me = N.players[N.you], foe = N.players[1 - N.you], host = online.host;
    put(won ? '你贏了！' : `${foe.name}贏了`, `${score[0]} 比 ${score[1]}。目前 ${me.wins} 勝 ${foe.wins} 敗`, host ? '再打一場' : '等房主再開一場', host ? () => online.send({ t: 'start' }) : null, '離開房間', () => online.leave());
  } else if (mode === 'duo') put(`${Math.max(...score)} 比 ${Math.min(...score)}`, '換邊再打一場，比較公平', '再打一場', () => start('duo', ''), '回首頁', goHome);
  else if (mode === 'free') { const next = { easy: 'normal', normal: 'hard' }[level]; put(won ? '你贏了！' : '電腦贏了', `${score[0]} 比 ${score[1]}${won ? next ? `，可以挑戰「${P.LEVELS[next].name}」了` : '，連高手都打贏了' : ''}`, '再打一場', free, '回首頁', goHome); }
  else if (!done) put(`第 ${no} 關過關！`, `目前 ${total} 分。下一個對手：${P.STAGES[no].name}`, `開始第 ${no + 1} 關`, () => stage(no), '先不玩了', quit);
  else {
    put(no === P.STAGES.length ? '全部打敗了！' : no ? `過了 ${no} 關` : '闖關失敗', `${done.score} 分${done.rank ? `，排第 ${done.rank.place} 名` : ''}${done.prize ? `\n${prizeText()}` : `\n過第 1 關就有獎品`}`, '再闖一次', () => stage(0), '看排行榜', () => ranks(done));
    if (done.prize) { $('result').classList.add('low'); V.prize(done.prize.kind); Snd.win(); if (!calm) V.confetti(0); }
  }
  show('hud', 'result');
}
function ranks(d = null) { const text = prizeText(); stop(); ladder.fill(d && d.rank, d && d.prize ? text : ''); show('ranks'); $('ranks').scrollTop = 0; }
// 闖關中途不玩了：有分數就看看排第幾名，過關的獎品照樣給
function quit() { if (mode !== 'stage' || state === 'menu') return goHome(); if (state !== 'over') total += P.stageScore(no, Math.min(score[0], P.STAGE_WIN - 1), score[1]); const d = record(); if (d) ranks(d); else goHome(); }
function pause() { if (!live() || paused || mode === 'net') return; paused = true; Snd.air(0); fingers[0] = fingers[1] = null; $('pause').showModal(); }
function resume() { paused = false; $('pause').close(); Snd.wake(); Snd.air(1); }

// ===== 兩支手機連線 =====
const frame = m => { if (!sync) return; if (m.t === 'n' && m.more) crazyTime(); sync.receive(m); };
function receive(m) {
  const was = N && state !== 'menu' ? N : null; N = m; const me = m.seat, foe = m.players[1 - me]; if (!foe) return;
  if (!was || was.round !== m.round) { start('net', foe.name); const table = G; sync = createSync(table, me, x => { if (G === table && online.on) online.send(x); }); }
  $('foe').textContent = foe.name; score = [m.score[me], m.score[1 - me]]; draw();
  if (was && was.round === m.round && m.goals > was.goals && m.phase !== 'over') cheer(m.last === me ? 0 : 1);
  if (crazy && !m.crazy) calmDown();
  if (m.paused) { if (!paused) { paused = true; Snd.air(0); fingers[0] = null; } say(m.paused, '', 999); return; }
  if (paused) { paused = false; Snd.air(1); say('預備', '', 9); }
  if (m.phase === state || m.phase === 'over' && state === 'over') return;
  if (m.phase === 'play') { if (state === 'ready') { say('開始！', '', 0.6); Snd.beep(true); } state = 'play'; }
  else if (m.phase === 'over') { finish(score[0] > score[1] ? 0 : 1); } else state = m.phase;
}
const online = createOnline({ show, stop: () => { if (V) stop(); }, home: goHome, receive, frame, message() {}, champion() {} }, { prefix: 'cans-air-', title: '氣墊球', invite: '來跟我打氣墊球', max: 2, late: '比賽進行中', makeRoom: (changed, push) => createAirRoom({ changed, push, local: m => frame(m) }) });

// ===== 手指：按在哪個半場，就控制哪一邊的推盤 =====
const view = $('view'), LEAD = 0.055;   // 推盤比手指前面一點，才不會被手指擋住
function move(e, side) { const p = V.toTable(e.clientX, e.clientY); G.aim(side, p.x, p.y + (side ? -LEAD : LEAD)); }
view.addEventListener('pointerdown', e => { Snd.wake(); if (!live() || paused) return; const side = mode === 'duo' && V.toTable(e.clientX, e.clientY).y > 0 ? 1 : 0; if (fingers[side] !== null) return; fingers[side] = e.pointerId; try { view.setPointerCapture(e.pointerId); } catch {} move(e, side); });
view.addEventListener('pointermove', e => { const side = fingers.indexOf(e.pointerId); if (side >= 0) move(e, side); });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { const side = fingers.indexOf(e.pointerId); if (side >= 0) fingers[side] = null; });
for (const n of ['touchstart', 'touchmove']) view.addEventListener(n, e => e.preventDefault(), { passive: false });

let before = performance.now(), rest = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - before) / 1000); before = now; requestAnimationFrame(tick);
  if (!paused) {
    if (wait > 0 && state !== 'menu' && (mode !== 'net' || state === 'over')) { wait -= dt; if (wait <= 0) { if (state === 'over') { say('', '', 0); result(); } else { const go = state === 'ready'; state = 'play'; G.serve(loser); if (go) { say('開始！', '開始！', 0.6); Snd.beep(true); } } } }
    if (sayLeft > 0 && (sayLeft -= dt) <= 0) say('', '', 0);
    rest += dt;
    while (rest >= P.STEP) {
      rest -= P.STEP;
      if (state === 'menu') { demo.forEach(f => f(P.STEP)); if (G.step().goals.length && !G.pucks.length) G.serve(null); continue; }
      if (state !== 'over') robots.forEach(f => f(P.STEP));
      const e = G.step(); for (const h of e.hits) { V.hit(h); if (h.kind === 'wall') Snd.cushion(h.force); else Snd.puck(h.force, h.kind === 'puck'); if (h.kind === 'mallet' && h.force > 1 && (h.side === 0 || mode === 'duo')) buzz(12); }
      if (mode === 'net') { if (sync) sync.after(e, P.STEP); continue; }
      for (const s of e.goals) if (state === 'play') goal(s);
      if (state === 'play') { clock += P.STEP; if (!crazy && G.pucks.length && ((first && Math.max(...score) >= 3) || clock > nextBurst)) burst(); }
    }
  }
  V.sync(G, dt); V.frame(dt); V.render();
}

// ===== 按鈕 =====
const HINT = { easy: '慢慢來，適合小朋友', normal: '會打反彈球', hard: '又快又準' };
function pickLevel() { Snd.wake(); const w = wins(); $('levelBtns').replaceChildren(...Object.keys(P.LEVELS).map(k => button([tag('b', P.LEVELS[k].name), tag('small', w[k] ? `贏過 ${w[k]} 次` : HINT[k])], () => { level = k; free(); }))); show('levels'); }
function wear(id) { const k = V.style(id); drawLook(k); draw(); return k; }
function drawLook(k) { const all = Object.keys(LOOKS); $('lookName').textContent = `${LOOKS[k].name}　${all.indexOf(k) + 1}／${all.length}`; $('lookText').textContent = LOOKS[k].text; }
$('stageBtn').onclick = () => stage(0); $('soloBtn').onclick = pickLevel; $('duoBtn').onclick = () => start('duo', ''); $('onlineBtn').onclick = () => { Snd.wake(); online.open(); }; $('levelBack').onclick = goHome;
$('ranksBtn').onclick = () => { Snd.wake(); ranks(); }; $('cabinetBtn').onclick = () => goTo('cabinet.html');
$('lookBtn').onclick = () => { Snd.wake(); show('looks'); }; $('otherLook').onclick = () => { const all = Object.keys(LOOKS); wear(all[(all.indexOf(V.id) + 1) % all.length]); }; $('lookOk').onclick = () => { set('air-look', V.id); show('home'); };
$('goOn').onclick = resume; $('quitGame').onclick = quit; $('pause').addEventListener('cancel', e => { e.preventDefault(); resume(); });
$('rulesBtn').onclick = () => $('rules').showModal(); $('rulesOk').onclick = () => $('rules').close();
$('parkBtn').onclick = () => goTo('./'); onBack(() => goTo('./'), () => live() && !paused); wireSound(Snd);
wireLeave({ online, turns: { on: false, busy: false, setup() {} }, home: goHome, menu: pause });
document.addEventListener('visibilitychange', () => { if (mode === 'net' && N && state !== 'menu') online.send({ t: document.hidden ? 'away' : 'back' }); else if (document.hidden) pause(); });
addEventListener('pagehide', () => { if (mode === 'stage' && state !== 'menu' && !done) { if (state !== 'over') total += P.stageScore(no, Math.min(score[0], P.STAGE_WIN - 1), score[1]); record(); } });   // 直接按手機的返回鍵離開，成績也要留下來
addEventListener('contextmenu', e => e.preventDefault());
try {
  V = createAirScene(view); wear(get('air-look') || 'wave'); addEventListener('resize', () => { V.resize(); V.score(score); });
  goHome(); requestAnimationFrame(tick); $('loading').remove();
  const code = invited(); if (code !== null) online.open(code);
  window.__air = { P, V, get G() { return G; }, get state() { return state; }, get score() { return score; }, get paused() { return paused; }, get crazy() { return crazy; }, get sync() { return sync; }, get no() { return no; }, get total() { return total; }, goal, burst, AIR, ranks: ladder.ranks };   // 測試用
} catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => state === 'menu' && !online.on);
