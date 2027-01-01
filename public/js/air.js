// 氣墊球的流程：打電腦、一支手機兩個人
import * as P from './air-physics.js';
import { createAirScene, LOOKS } from './air-scene.js';
import * as Snd from './sound.js';
import { autoUpdate, goTo, onBack } from './pwa.js';
import { $, screens, wireSound, button, tag } from './ui.js';

const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const buzz = p => { if (navigator.vibrate) navigator.vibrate(p); }, show = screens('home', 'hud', 'levels', 'looks', 'result'), BURST = 50;   // BURST：幾秒沒有多球就來一次
// state：menu 首頁、ready 預備、play 比賽中、goal 剛得分、over 結束
let V, G = P.createTable(), state = 'menu', duo = false, level = 'easy', score = [0, 0], wait = 0, robots = [], paused = false, clock = 0, nextBurst = BURST, first = true, crazy = false, demo = null, loser = null;
const fingers = [null, null];   // 哪一根手指在控制哪一邊
const wins = () => { try { return JSON.parse(get('air-wins')) || {}; } catch { return {}; } };

let sayLeft = 0;   // 字還要留多久
function say(a, b = a, keep = 1.2) { sayLeft = keep; [a, b].forEach((t, i) => { const e = $(`say${i}`); if (!t && !e.textContent) return; e.textContent = t; e.classList.remove('in'); if (t) { void e.offsetWidth; e.classList.add('in'); } }); }
function draw() { $('p0').textContent = score[0]; $('p1').textContent = score[1]; V.score(score); }
function goHome() {
  state = 'menu'; paused = false; duo = false; document.body.classList.remove('duo'); fingers[0] = fingers[1] = null; say('', '', 0); Snd.air(0); V.frenzy(false); crazy = false; for (const d of ['pause', 'rules']) if ($(d).open) $(d).close();
  V.view(false); score = [0, 0]; draw(); G = P.createTable(); G.serve(null); demo = [0, 1].map(i => P.createRobot(G, i, P.LEVELS.normal)); show('home');   // 首頁的背景讓兩個電腦互打
}
function start(two) {
  Snd.wake(); duo = two; document.body.classList.toggle('duo', duo); V.view(duo); score = [0, 0]; clock = 0; nextBurst = BURST; first = true; crazy = false; V.frenzy(false); G = P.createTable(); fingers[0] = fingers[1] = null;
  robots = duo ? [] : [P.createRobot(G, 1, P.LEVELS[level])]; $('foe').textContent = P.LEVELS[level].name; draw(); show('hud'); state = 'ready'; wait = 1.3; loser = null; say('預備', '預備', 9); Snd.beep(false); Snd.air(1);
}
function burst() { first = false; nextBurst = clock + BURST; crazy = true; G.burst(); V.frenzy(true); say('多球時間！', '多球時間！', 1.5); Snd.siren(); buzz([60, 40, 60, 40, 60]); }
function goal(side) {
  score[side]++; draw(); V.goal(side); Snd.goal(duo || side === 0); buzz(side === 0 || duo ? [30, 30, 80] : 120);
  if (score[side] >= P.WIN) return finish(side);
  say(side === 0 ? '得分！' : duo ? '' : '被進球了', side === 1 ? '得分！' : '');
  loser = 1 - side;
  if (!G.pucks.length) { if (crazy) { crazy = false; V.frenzy(false); nextBurst = clock + BURST; } state = 'goal'; wait = 1.1; }
}
function finish(side) {
  state = 'over'; wait = 1.5; G.clear(); V.frenzy(false); crazy = false; Snd.air(0); fingers[0] = fingers[1] = null;
  say(side === 0 ? '贏了！' : '輸了', side === 1 ? '贏了！' : '輸了', 9);
  if (duo || side === 0) { Snd.win(); V.confetti(side === 0 ? -0.3 : 0.3); } else Snd.lose();
  if (!duo && side === 0) { const w = wins(); w[level] = (w[level] || 0) + 1; set('air-wins', JSON.stringify(w)); }
  const next = { easy: 'normal', normal: 'hard' }[level], won = side === 0;
  $('resTitle').textContent = duo ? `${Math.max(...score)} 比 ${Math.min(...score)}` : won ? '你贏了！' : '電腦贏了'; $('resText').textContent = duo ? '換邊再打一場，比較公平' : `${score[0]} 比 ${score[1]}${won ? next ? `，可以挑戰「${P.LEVELS[next].name}」了` : '，連高手都打贏了' : ''}`;
}
function pause() { if (!['ready', 'play', 'goal'].includes(state) || paused) return; paused = true; Snd.air(0); fingers[0] = fingers[1] = null; $('pause').showModal(); }
function resume() { paused = false; $('pause').close(); Snd.wake(); Snd.air(1); }

// ===== 手指：按在哪個半場，就控制哪一邊的推盤 =====
const view = $('view'), LEAD = 0.055;   // 推盤比手指前面一點，才不會被手指擋住
function move(e, side) { const p = V.toTable(e.clientX, e.clientY); G.aim(side, p.x, p.y + (side ? -LEAD : LEAD)); }
view.addEventListener('pointerdown', e => { Snd.wake(); if (!['ready', 'play', 'goal'].includes(state) || paused) return; const side = duo && V.toTable(e.clientX, e.clientY).y > 0 ? 1 : 0; if (fingers[side] !== null) return; fingers[side] = e.pointerId; try { view.setPointerCapture(e.pointerId); } catch {} move(e, side); });
view.addEventListener('pointermove', e => { const side = fingers.indexOf(e.pointerId); if (side >= 0) move(e, side); });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { const side = fingers.indexOf(e.pointerId); if (side >= 0) fingers[side] = null; });
for (const n of ['touchstart', 'touchmove']) view.addEventListener(n, e => e.preventDefault(), { passive: false });

let before = performance.now(), rest = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - before) / 1000); before = now; requestAnimationFrame(tick);
  if (!paused) {
    if (wait > 0 && state !== 'menu') { wait -= dt; if (wait <= 0) { if (state === 'over') { say('', '', 0); show('hud', 'result'); } else { const go = state === 'ready'; state = 'play'; G.serve(loser); if (go) { say('開始！', '開始！', 0.6); Snd.beep(true); } } } }
    if (sayLeft > 0 && (sayLeft -= dt) <= 0) say('', '', 0);
    rest += dt;
    while (rest >= P.STEP) {
      rest -= P.STEP;
      if (state === 'menu') { demo.forEach(f => f(P.STEP)); if (G.step().goals.length && !G.pucks.length) G.serve(null); continue; }
      if (state !== 'over') robots.forEach(f => f(P.STEP));
      const e = G.step(); for (const h of e.hits) { V.hit(h); if (h.kind === 'wall') Snd.cushion(h.force); else Snd.puck(h.force, h.kind === 'puck'); if (h.kind === 'mallet' && h.force > 1 && (h.side === 0 || duo)) buzz(12); }
      for (const s of e.goals) if (state === 'play') goal(s);
      if (state === 'play') { clock += P.STEP; if (!crazy && G.pucks.length && ((first && Math.max(...score) >= 3) || clock > nextBurst)) burst(); }
    }
    V.sync(G, dt);
  }
  V.frame(dt); V.render();
}

// ===== 按鈕 =====
const HINT = { easy: '慢慢來，適合小朋友', normal: '會打反彈球', hard: '又快又準' };
function pickLevel() { Snd.wake(); const w = wins(); $('levelBtns').replaceChildren(...Object.keys(P.LEVELS).map(k => button([tag('b', P.LEVELS[k].name), tag('small', w[k] ? `贏過 ${w[k]} 次` : HINT[k])], () => { level = k; start(false); }))); show('levels'); }
function wear(id) { const k = V.style(id); drawLook(k); draw(); return k; }
function drawLook(k) { const all = Object.keys(LOOKS); $('lookName').textContent = `${LOOKS[k].name}　${all.indexOf(k) + 1}／${all.length}`; $('lookText').textContent = LOOKS[k].text; }
$('soloBtn').onclick = pickLevel; $('duoBtn').onclick = () => start(true); $('levelBack').onclick = goHome;
$('lookBtn').onclick = () => { Snd.wake(); show('looks'); }; $('otherLook').onclick = () => { const all = Object.keys(LOOKS); wear(all[(all.indexOf(V.id) + 1) % all.length]); }; $('lookOk').onclick = () => { set('air-look', V.id); show('home'); };
$('againBtn').onclick = () => start(duo); $('homeBtn').onclick = goHome;
$('leaveBtn').onclick = pause; $('goOn').onclick = resume; $('quitGame').onclick = goHome; $('pause').addEventListener('cancel', e => { e.preventDefault(); resume(); });
$('rulesBtn').onclick = () => $('rules').showModal(); $('rulesOk').onclick = () => $('rules').close();
$('parkBtn').onclick = () => goTo('./'); onBack(() => goTo('./')); wireSound(Snd);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('contextmenu', e => e.preventDefault());
try {
  V = createAirScene(view); wear(get('air-look') || 'wave'); addEventListener('resize', () => { V.resize(); V.score(score); });
  goHome(); requestAnimationFrame(tick); $('loading').remove();
  window.__air = { P, V, get G() { return G; }, get state() { return state; }, get score() { return score; }, get paused() { return paused; }, get crazy() { return crazy; }, goal, burst };   // 測試用
} catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => state === 'menu');
