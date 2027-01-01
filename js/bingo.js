// 賓果攤位：畫面。牌局在 bingo-room.js
import * as Snd from './sound.js';
import * as B from './bingo-rules.js';
import { createBingoRoom } from './bingo-room.js';
import { createOnline } from './online.js';
import { Faces } from './faces.js';
import { autoUpdate, goTo, onBack } from './pwa.js';
import { $, tag, button, store, table, addSheets, screens, wireLeave, wireSound, invited } from './ui.js';

const RULE = '每人一張盤子，輪流喊號碼，先連成 3 條線的贏。';
addSheets({ matchText: '', onlineText: `每個人用自己的手機，2 到 4 個人，不滿 4 個由電腦補。${RULE}` });
const show = screens('home', 'game', 'hud', 'setup', 'turn', 'online', 'room', 'live');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, get = k => { try { return localStorage.getItem(k); } catch { return null; } };
let S = null, solo = null, ends = 0, tipped = 0, ending = null, warned = new Set();

// 人頭和名字：第一次來就沿用撲克牌那邊選過的
let face = Number(store.get('face') ?? get('bigtwo.face') ?? NaN);
if (!(Number.isInteger(face) && face >= 0 && face < Faces.names.length)) face = Math.floor(Math.random() * Faces.names.length);
store.set('face', face);
if (!store.get('myname') && get('bigtwo.name')) store.set('myname', get('bigtwo.name').slice(0, 6));

const send = m => { if (online.on) online.send(m); else if (solo) solo.act('me', m); };
function stop() { if (solo) solo.stop(); solo = null; S = null; tipped = 0; warned.clear(); clearTimeout(ending); $('confetti').replaceChildren(); }
function goHome() { stop(); drawFaces(); show('home'); }
function play() {
  Snd.wake(); stop();
  const r = solo = createBingoRoom({ min: 1, limit: 0, changed: () => queueMicrotask(() => { if (solo === r) receive(r.view('me')); }) });
  r.join('me', store.get('myname') || '你', { face }); r.start();
}

// ===== 牌局的最新狀態 =====
function receive(m) {
  const was = S, fresh = !was || was.tick !== m.tick, me = m.seats[m.seat];
  S = m; ends = m.left ? performance.now() + m.left : 0;
  if (!was || was.round !== m.round || m.phase !== 'over') clearTimeout(ending);
  if (!was || was.round !== m.round) { warned.clear(); tipped = 0; $('confetti').replaceChildren(); }
  if (m.phase !== 'over' || !was || was.phase !== 'over') show('game', 'hud');
  const call = fresh && was && m.last && m.called.length > was.called.length;
  if (call) {
    tipped = 0;
    const mine = B.count(m.board, m.called) - B.count(m.board, m.called.slice(0, -1));
    if (mine) Snd.line(); else Snd.drop(m.called.length % 9);
    if (m.last.late && m.last.seat === m.seat) toast('時間到，由電腦代喊');
    m.seats.forEach((s, i) => { if (i !== m.seat && s.reach && !warned.has(i) && m.phase === 'play') { warned.add(i); toast(`${s.name} 差一格就贏了！`); } });
  }
  if (m.phase === 'play' && m.turn === m.seat && !m.paused && !(was && was.phase === 'play' && was.turn === m.turn && was.round === m.round) && navigator.vibrate) navigator.vibrate(60);
  draw(call); clock();
  if (m.phase === 'over') {
    if (!was || was.phase !== 'over') {
      const won = m.winners.includes(m.seat);
      ending = setTimeout(() => { if (S !== null && S.phase === 'over') { result(); if (won) party(); } }, was ? 2000 : 0);
      if (was) setTimeout(won ? Snd.win : Snd.lose, 700);
      if (was && won) try { localStorage.setItem('bingo-wins', Number(get('bingo-wins') || 0) + 1); } catch {}
    } else if (!$('turn').hidden) result();
  }
}
function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.id); toast.id = setTimeout(() => { e.hidden = true; }, 2200); }
function clock() {
  const s = ends ? Math.max(0, Math.ceil((ends - performance.now()) / 1000)) : 0;
  $('tick').textContent = !S ? '' : s ? `剩 ${s} 秒` : `第 ${S.round} 局`;
  $('score').classList.toggle('hurry', s > 0 && s <= 10);
}
setInterval(clock, 250);

function seatCard(i) {
  const s = S.seats[i], e = document.createElement('div'), n = tag('b', `${s.lines} 條`), picking = S.phase === 'pick';
  e.className = `seat${S.turn === i || (picking && !s.done) ? ' turn' : ''}${s.reach && S.phase === 'play' ? ' reach' : ''}${S.winners.includes(i) ? ' won' : ''}`;
  const said = S.last && S.last.seat === i && S.phase === 'play';
  e.append(Faces.face(s.face), tag('span', s.name), n, tag('small', !s.online ? '離線，電腦代喊' : picking ? (s.done ? '準備好了' : '看盤子中') : said ? `喊了 ${S.last.n}` : `${s.score} 分`));
  return e;
}
function draw(call) {
  const m = S, me = m.seat, mine = m.phase === 'play' && m.turn === me && !m.paused, wait = m.phase === 'pick' && !m.seats[me].done && !m.paused, g = m.seats[me];
  $('rivals').replaceChildren(...[1, 2, 3].map(k => seatCard((me + k) % 4)));
  $('mine').replaceChildren(seatCard(me));
  // 盤子
  const lines = B.full(m.board, m.called), cells = new Set(lines.flat()), news = new Set(call ? lines.filter(l => l.includes(m.board.indexOf(m.last.n))).flat() : []);
  $('board').className = mine ? 'mine' : '';
  $('board').replaceChildren(...m.board.map((n, i) => {
    const hit = m.called.includes(n), last = !!m.last && m.last.n === n, b = button([String(n)], () => { if (S !== m) return; for (const x of $('board').children) x.disabled = true; Snd.wake(); send({ t: 'call', n, turn: m.called.length }); });
    b.className = `${hit ? 'hit' : ''}${cells.has(i) ? ' line' : ''}${last ? ' last' : ''}${n === tipped && !hit ? ' tip' : ''}${call && last ? ' pop' : call && news.has(i) ? ' flash' : ''}`;
    b.disabled = !mine || hit;
    if (hit) b.setAttribute('aria-label', `${n}，喊過了`);
    return b;
  }));
  // 說明和按鈕
  const said = m.last ? `${m.last.seat === me ? '你' : m.seats[m.last.seat].name}喊 ${m.last.n}，` : '';
  $('say').textContent = m.paused ? `${m.paused} 按了暫停` : m.phase === 'pick' ? (wait ? '這張盤子可以嗎？' : '準備好了，等其他人') : m.phase === 'over' ? `${said}有人連成 ${B.GOAL} 條了！` : mine ? `${said}輪到你點號碼（${g.lines}／${B.GOAL} 條）` : `${said}輪到 ${m.seats[m.turn].name}`;
  $('say').classList.toggle('mine', mine || wait);
  $('swapBtn').hidden = $('okBtn').hidden = m.phase !== 'pick'; $('swapBtn').disabled = $('okBtn').disabled = !wait;
  $('tipBtn').hidden = m.phase === 'pick'; $('tipBtn').disabled = !mine;
  $('pauseBtn').hidden = !online.on || m.phase === 'over'; $('pauseBtn').textContent = m.paused ? '繼續' : '暫停'; $('pauseBtn').classList.toggle('gold', !!m.paused);
}
function result() {
  const m = S, order = m.seats.map((_, i) => i).sort((a, b) => m.seats[b].score - m.seats[a].score), host = !online.on || online.host;
  table(order.map(i => ({ place: order.findIndex(x => m.seats[x].score === m.seats[i].score) + 1, name: m.seats[i].name, gain: `${m.seats[i].lines} 條　+${m.seats[i].gain}`, score: m.seats[i].score, now: i === m.seat })));
  $('turn').classList.add('end');
  $('turnRound').textContent = `第 ${m.round} 局結束，累積分數`;
  $('turnTitle').textContent = `${m.winners.map(i => (i === m.seat ? '你' : m.seats[i].name)).join('、')} 贏了！`;
  $('turnBtn').textContent = host ? '再玩一局' : '等房主開下一局'; $('turnBtn').disabled = !host;
  $('turnBtn').onclick = () => { Snd.wake(); if (online.on) online.send({ t: 'start' }); else solo.start(); };
  $('turnHome').textContent = online.on ? '離開房間' : '回首頁';
  show('game', 'turn');
}
function party() {
  if (calm) return;
  const c = ['#ffd257', '#d8432f', '#3fb0bd', '#7cc47f', '#e58fb0', '#5b8fe0'];
  $('confetti').replaceChildren(...Array.from({ length: 44 }, (_, i) => { const e = document.createElement('i'); e.style.cssText = `left:${Math.random() * 100}%;background:${c[i % 6]};animation-delay:${(Math.random() * 0.9).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.6).toFixed(2)}s;--x:${Math.round(Math.random() * 120 - 60)}px`; return e; }));
}

// ===== 選人頭 =====
function drawFaces() {
  $('faceBtn').replaceChildren(Faces.face(face), tag('span', '換人頭'));
  $('faceList').replaceChildren(...Faces.names.map((name, i) => { const b = button([Faces.face(i), tag('small', name)], () => { face = i; store.set('face', i); drawFaces(); $('faces').close(); }); b.setAttribute('aria-pressed', i === face); return b; }));
}

$('playBtn').onclick = play;
$('onlineBtn').onclick = () => { Snd.wake(); online.open(); };
$('faceBtn').onclick = () => $('faces').showModal();
$('rulesBtn').onclick = () => $('rules').showModal(); $('rulesOk').onclick = () => $('rules').close();
$('parkBtn').onclick = () => goTo('./');
onBack(() => goTo('./'));
$('swapBtn').onclick = () => { Snd.clack(0.6); send({ t: 'swap' }); };
$('okBtn').onclick = () => { Snd.wake(); send({ t: 'ok' }); };
$('tipBtn').onclick = () => { tipped = B.advise(S.board, S.called)[0].n; draw(false); };
$('pauseBtn').onclick = () => send({ t: 'pause' });

const online = createOnline({ show, stop, home: goHome, receive }, {
  prefix: 'cnshow-bingo-', title: '賓果', invite: '來玩賓果', max: 4, rounds: [], extra: () => ({ face }), late: '這一局正在玩，下一局就輪到你一起玩',
  makeRoom: changed => createBingoRoom({ changed }),
});
wireLeave({ online, turns: { on: false, busy: false, setup() {} }, home: goHome, menu: goHome });
wireSound(Snd);
goHome();
const code = invited(); if (code !== null) online.open(code);
$('loading').remove();
window.__bingo = { get S() { return S; }, send, B };
autoUpdate(() => !S && !online.on);
