import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, points, MAX, ROUND_MS, REST_MS } from '../public/js/room.js';
function make() {
  let t = 0, job = null;
  const r = createRoom({ totals: [6, 10, 6], changed() {}, now: () => t, later: (f, ms) => (job = { f, at: t + ms }), cancel: () => { job = null; } });
  return { r, pass(ms) { t += ms; if (job && job.at <= t) { const f = job.f; job = null; f(); } } };
}
const see = r => r.view('a');
test('清光時，剩下的沙包有加分', () => { assert.equal(points(6, 6, 2), 8); assert.equal(points(5, 6, 2), 5); assert.equal(points(6, 6, 3), 6); });
test('要兩個人才能開始；大家都丟完就馬上算分，三回合後結束', () => {
  const { r, pass } = make();
  r.join('a', '爸爸'); r.start(); assert.equal(see(r).phase, 'lobby');
  r.join('b', '小明'); r.start(); assert.equal(see(r).phase, 'play');
  for (let i = 0; i < 3; i++) {
    r.progress('a', { round: i, used: 2, down: 6, done: true }); assert.equal(see(r).phase, 'play');
    r.progress('b', { round: i, used: 3, down: 2, done: true });
    assert.equal(see(r).phase, i < 2 ? 'rest' : 'over'); pass(REST_MS);
  }
  assert.deepEqual(see(r).players.map(p => p.score), [8 + 6 + 8, 6]);
  r.start(); assert.equal(see(r).phase, 'play'); assert.deepEqual(see(r).players.map(p => p.score), [0, 0]);
});
test('時間到，沒丟完的人用目前掉的罐數算', () => {
  const { r, pass } = make();
  r.join('a', 'A'); r.join('b', 'B'); r.start();
  r.progress('a', { round: 0, used: 1, down: 3, done: false }); pass(ROUND_MS);
  assert.equal(see(r).phase, 'rest'); assert.deepEqual(see(r).players.map(p => p.gain), [3, 0]);
});
test('斷線的人不用等；回來分數還在；中途來的人下一回合加入', () => {
  const { r, pass } = make();
  r.join('a', 'A'); r.join('b', 'B'); r.join('c', 'C'); r.start();
  r.progress('b', { round: 0, used: 3, down: 4, done: true }); r.offline('c');
  r.join('d', 'D'); assert.equal(see(r).players[3].in, false);
  r.progress('a', { round: 0, used: 3, down: 1, done: true }); assert.equal(see(r).phase, 'rest');
  r.offline('b'); r.join('b', 'B'); assert.equal(see(r).players.find(p => p.name === 'B').score, 4);
  pass(REST_MS); assert.equal(see(r).players.find(p => p.name === 'D').in, true);
});
test('亂送的數字、上一回合的回報都不算；最多 8 個人；同名會加號碼', () => {
  const { r } = make();
  for (let i = 0; i < MAX; i++) assert.ok(r.join(i ? 'p' + i : 'a', '小明'));
  assert.equal(r.join('x', 'X'), false);
  assert.equal(new Set(see(r).players.map(p => p.name)).size, MAX);
  r.start(); r.progress('a', { round: 1, used: 1, down: 5 }); assert.equal(see(r).players[0].down, 0);
  r.progress('a', { round: 0, used: 1, down: 999, done: 'x' }); assert.equal(see(r).players[0].down, 6);
});
