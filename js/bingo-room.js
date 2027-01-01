// 賓果的牌局：座位、換盤子、輪流喊、計時、計分。在房主的手機裡跑；和電腦玩的時候就在自己的手機裡跑
import { GOAL, count, reach, newBoard, auto } from './bingo-rules.js';
export const SEATS = 4, FACES = 10;
const BOTS = ['阿福', '小梅', '老陳', '阿珠'];

// min：最少幾個真人才能開始；limit：每次輪到多久（0 是不限時）；bot、away：電腦想多久、斷線的人等多久由電腦代喊
export function createBingoRoom({ changed, min = 2, limit = 30000, bot = 1500, away = 4000, now = Date.now, later = setTimeout, cancel = clearTimeout }) {
  const people = [], bots = BOTS.map((name, i) => ({ name, face: 'b' + i, score: 0, bot: true, online: true }));
  let phase = 'lobby', round = 0, seats = [], called = [], last = null, turn = -1, tick = 0, winners = [], paused = '';
  let timer = null, job = null, until = 0;
  const find = id => people.find(p => p.id === id), seatOf = id => seats.findIndex(s => s.p.id !== undefined && s.p.id === id);
  // 過 ms 之後做 f；human 表示畫面上要倒數
  function arm(ms, f, human) { cancel(timer); job = { ms, f, human }; until = now() + ms; if (!paused) timer = later(() => { job = null; f(); }, ms); }
  function disarm() { cancel(timer); job = null; }

  function start() {
    if (phase === 'pick' || phase === 'play') return;
    const here = people.filter(p => p.online);
    if (here.length < min) return;
    if (phase === 'lobby') { round = 0; for (const p of [...people, ...bots]) p.score = 0; }
    round++; tick++; phase = 'pick'; called = []; last = null; winners = []; turn = -1; paused = '';
    seats = Array.from({ length: SEATS }, (_, i) => ({ p: here[i] || bots[i], board: newBoard(), done: false, gain: 0 }));
    disarm();
    if (limit) arm(limit, () => { for (const s of seats) s.done = true; ready(); changed(); }, true);
    ready();
    changed();
  }
  // 電腦和斷線的人不用等；都好了就開始喊
  function ready() {
    for (const s of seats) if (s.p.bot || !s.p.online) s.done = true;
    if (phase !== 'pick' || !seats.every(s => s.done)) return;
    phase = 'play'; turn = (round - 1) % SEATS; tick++;
    wait();
  }
  function wait() {
    const s = seats[turn], go = late => () => call(turn, auto(s.board, called), late);
    if (s.p.bot) arm(bot * (0.7 + Math.random() * 0.6), go(false));
    else if (!s.p.online) arm(away, go(false));
    else if (limit) arm(limit, go(true), true);
    else disarm();
  }
  function call(seat, n, late = false) {
    if (phase !== 'play' || seat !== turn || !Number.isInteger(n) || n < 1 || n > 25 || called.includes(n)) return;
    called.push(n); last = { seat, n, late }; tick++;
    if (seats.some(s => count(s.board, called) >= GOAL)) {   // 連成 3 條的各得 3 分（可能不只一個人），其他人連幾條得幾分
      disarm(); phase = 'over'; turn = -1;
      seats.forEach((s, i) => { s.gain = Math.min(GOAL, count(s.board, called)); s.p.score += s.gain; if (s.gain === GOAL) winners.push(i); });
    } else { turn = (turn + 1) % SEATS; wait(); }
    changed();
  }
  // 有人斷線、回來或離開之後
  function check(i) { if (phase === 'pick') ready(); else if (phase === 'play' && i === turn && !paused) wait(); }
  function pause(name) {
    if (paused) { paused = ''; if (phase === 'play') wait(); else if (job) arm(limit, job.f, job.human); }
    else { paused = name; cancel(timer); }
    tick++;
    changed();
  }

  return {
    start,
    // 加入或斷線後回來。滿了回傳 false；玩到一半才來的，下一局再一起玩
    join(id, name, extra) {
      let p = find(id);
      if (!p) {
        if (people.length >= SEATS) { const i = people.findIndex(x => !x.online && seatOf(x.id) < 0); if (i < 0) return false; people.splice(i, 1); }
        p = { id, name: '', face: 0, score: 0, bot: false }; people.push(p);
      }
      p.online = true;
      const face = extra && extra.face;
      if (Number.isInteger(face) && face >= 0 && face < FACES) p.face = face;
      const base = String(name || '').trim().slice(0, 6) || `玩家 ${people.indexOf(p) + 1}`;
      let n = base, k = 2;
      while ([...people, ...bots].some(x => x !== p && x.name === n)) n = `${base.slice(0, 5)}${k++}`;
      p.name = n;
      check(seatOf(id));
      changed();
      return true;
    },
    offline(id) { const p = find(id); if (!p) return; p.online = false; if (phase === 'lobby') people.splice(people.indexOf(p), 1); check(seatOf(id)); changed(); },
    // 自己按離開的人，位子交給電腦
    leave(id) {
      const p = find(id), i = seatOf(id); if (!p) return;
      people.splice(people.indexOf(p), 1);
      if (i >= 0) seats[i].p = { name: p.name, face: p.face, score: p.score, bot: true, online: true };
      check(i); changed();
    },
    // 玩家做的事：swap 換一張盤子、ok 準備好了、call 喊號碼、pause 暫停或繼續
    act(id, m) {
      const i = seatOf(id), s = seats[i];
      if (!s) return;
      if (m.t === 'pause') { if (phase === 'pick' || phase === 'play') pause(s.p.name); return; }
      if (paused) return;
      if (phase === 'pick' && !s.done && m.t === 'swap') { s.board = newBoard(); tick++; changed(); }
      if (phase === 'pick' && !s.done && m.t === 'ok') { s.done = true; tick++; ready(); changed(); }
      if (m.t === 'call' && m.turn === called.length) call(i, m.n);
    },
    // 別人的盤子不傳出去，只看得到連了幾條、是不是差一格就贏
    view(id) {
      const seat = seatOf(id), on = phase !== 'lobby';
      return { t: 'state', phase, round, tick, turn, called, last, winners, paused, seat, you: people.findIndex(p => p.id === id),
        left: on && job && job.human && !paused ? Math.max(0, until - now()) : 0,
        players: people.map(({ name, online, face }) => ({ name, online, face })),
        board: seat >= 0 ? seats[seat].board : null,
        seats: seats.map(s => ({ name: s.p.name, face: s.p.face, bot: s.p.bot, online: s.p.online, score: s.p.score, done: s.done, gain: s.gain, lines: count(s.board, called), reach: reach(s.board, called) })) };
    },
    stop() { disarm(); },
  };
}
