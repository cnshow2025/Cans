import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../public/js/bingo-rules.js';
import { createBingoRoom } from '../public/js/bingo-room.js';
const range = Array.from({ length: 25 }, (_, i) => i + 1);

test('賓果：12 條線、連線數、差一格、盤子不重複', () => {
  assert.equal(B.LINES.length, 12); assert.equal(B.count(range, range), 12);
  for (const l of [[1, 2, 3, 4, 5], [1, 7, 13, 19, 25], [5, 9, 13, 17, 21], [1, 6, 11, 16, 21]]) assert.equal(B.count(range, l), 1);
  assert.equal(B.count(range, [1, 2, 3, 4, 6]), 0);
  const two = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.deepEqual([B.count(range, two), B.reach(range, two), B.reach(range, [...two, 11, 12, 13, 14])], [2, false, true]);
  assert.deepEqual(B.newBoard().sort((a, b) => a - b), range);
});
// 假的時鐘：把排好的事一件一件往前跑
function setup(opt) {
  let t = 0, id = 0; const jobs = new Map(), log = { changed: 0 };
  const r = createBingoRoom({ changed: () => log.changed++, now: () => t, later: (f, ms) => { jobs.set(++id, { f, at: t + ms }); return id; }, cancel: i => jobs.delete(i), ...opt });
  const step = () => { const [k, j] = [...jobs].sort((a, b) => a[1].at - b[1].at)[0] || []; if (!j) return false; jobs.delete(k); t = j.at; j.f(); return true; };
  return { r, step, get t() { return t; }, jobs };
}
test('賓果：兩個人加兩個電腦玩完一局，看不到別人的盤子，再開一局分數累積', () => {
  const { r, step } = setup(), v = id => r.view(id);
  r.join('a', '爸', { face: 3 }); r.start(); assert.equal(v('a').phase, 'lobby', '連線要兩個人');
  r.join('b', '爸', { face: 99 }); r.start();
  assert.deepEqual([v('a').phase, v('b').players[1].name, v('a').seats.map(s => s.done), v('a').seats[0].face, v('a').seats[1].face], ['pick', '爸2', [false, false, true, true], 3, 0]);
  assert(!('boards' in v('a')) && v('a').seats.every(s => !('board' in s))); assert.notDeepEqual(v('a').board, v('b').board);
  const old = v('a').board, other = v('b').board; r.act('a', { t: 'swap' }); assert.notDeepEqual(v('a').board, old); assert.deepEqual(v('b').board, other);
  r.act('a', { t: 'ok' }); const kept = v('a').board; r.act('a', { t: 'swap' }); assert.deepEqual(v('a').board, kept, '準備好就不能換'); r.act('b', { t: 'ok' });
  assert.deepEqual([v('a').phase, v('a').turn], ['play', 0]);
  r.act('b', { t: 'call', n: 5, turn: 0 }); assert.equal(v('a').called.length, 0, '沒輪到不能喊');
  for (const n of [0, 26, 1.5, '3', null]) r.act('a', { t: 'call', n, turn: 0 }); assert.equal(v('a').called.length, 0);
  r.act('a', { t: 'call', n: 7, turn: 0 }); r.act('b', { t: 'call', n: 7, turn: 1 }); assert.deepEqual([v('b').called, v('b').turn], [[7], 1]);
  let guard = 0;
  while (v('a').phase === 'play' && guard++ < 60) { const m = v('a'), id = ['a', 'b'][m.turn]; if (id) r.act(id, { t: 'call', n: B.auto(v(id).board, m.called), turn: m.called.length }); else step(); }
  const e = v('a'); assert.equal(e.phase, 'over'); assert(e.winners.length && e.winners.every(i => e.seats[i].lines >= 3 && e.seats[i].gain === 3)); assert(e.seats.every(s => s.gain === Math.min(3, s.lines) && s.score === s.gain));
  r.start(); assert.deepEqual([v('a').round, v('a').seats.map(s => s.score)], [2, e.seats.map(s => s.score)]); r.act('a', { t: 'ok' }); r.act('b', { t: 'ok' }); assert.equal(v('a').turn, 1, '輪流先喊');
});
test('賓果：時間到代喊、斷線代喊、回來接著玩、離開由電腦接手、暫停不計時', () => {
  const h = setup(), { r, step } = h, v = id => r.view(id);
  r.join('a', '甲'); r.join('b', '乙'); r.start(); step(); assert.deepEqual([h.t, v('a').phase], [30000, 'play'], '沒按開始也會開始');
  step(); assert.deepEqual([v('a').last.seat, v('a').last.late, h.t], [0, true, 60000]);
  r.offline('b'); step(); assert.deepEqual([h.t, v('a').last.seat, v('a').last.late, v('a').seats[1].online], [64000, 1, false, false]);
  r.join('b', '乙'); assert.deepEqual([v('b').seat, v('b').seats[1].online, v('b').called.length], [1, true, 2]);
  r.join('c', '丙'); assert.deepEqual([v('c').seat, v('c').board], [-1, null], '中途來的等下一局');
  r.act('a', { t: 'pause' }); assert.deepEqual([v('b').paused, h.jobs.size, v('b').left], ['甲', 0, 0]); r.act('b', { t: 'pause' }); assert.deepEqual([v('b').paused, h.jobs.size], ['', 1]);
  r.leave('b'); assert.deepEqual([v('a').seats[1].bot, v('a').seats[1].name], [true, '乙']);
  for (let i = 0; i < 60 && v('a').phase === 'play'; i++) step(); assert.equal(v('a').phase, 'over');
  r.start(); assert.deepEqual([v('c').seat, v('a').seats.map(s => s.name)], [1, ['甲', '丙', '老陳', '阿珠']]);
});
test('賓果：自己和電腦玩不限時；房間最多四個人；電腦比亂喊強', () => {
  const h = setup({ min: 1, limit: 0 }); h.r.join('me', '我'); h.r.start(); assert.equal(h.jobs.size, 0); h.r.act('me', { t: 'ok' }); assert.deepEqual([h.r.view('me').turn, h.jobs.size, h.r.view('me').left], [0, 0, 0]);
  const f = setup().r; for (const i of [1, 2, 3, 4]) assert(f.join('p' + i, '')); assert.equal(f.join('p5', ''), false);
  let mine = 0; const N = 1500;
  for (let k = 0; k < N; k++) { const b = Array.from({ length: 4 }, () => B.newBoard()), c = []; let t = k % 4; while (!b.some(x => B.count(x, c) >= 3)) { const left = range.filter(n => !c.includes(n)); c.push(t === 0 ? B.auto(b[0], c) : left[Math.floor(Math.random() * left.length)]); t = (t + 1) % 4; } const w = b.filter(x => B.count(x, c) >= 3); if (w.includes(b[0])) mine += 1 / w.length; }
  assert(mine / N > 0.4);
});
