import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/roll-physics.js';
const box = {}; globalThis.localStorage = { getItem: k => (k in box ? box[k] : null), setItem: (k, v) => { box[k] = String(v); } };
const { HOOP, winHoop, hoopGot, ROLL, winRoll, rollGot, allPrizes, tierOf } = await import('../public/js/prizes.js');
test('滾球計分：留住 1 分、連線 3 分、全滿 5 分', () => {
  const at = l => P.scoreOf(Array.from({ length: 9 }, (_, i) => (l.includes(i) ? i : null)));
  assert.equal(at([0, 4]), 2); assert.equal(at([0, 1, 2]), 6); assert.equal(at([0, 1, 2, 3, 4, 5, 6, 7, 8]), P.MAX_SCORE);
});
test('獎品等級，先給還沒有的，重複的累計', () => {
  assert.deepEqual([tierOf(0, 5), tierOf(1, 4), tierOf(2, 5), tierOf(6, 8), tierOf(8, 9)], [0, 1, 2, 3, 4]);
  const won = [0, 1, 2].map(() => winRoll(1).kind); assert.deepEqual([...won].sort(), [...ROLL[1]].sort());
  assert.equal(winRoll(1).count, 2); assert.equal(allPrizes()[1].list.filter(p => p.has).length, 3);
});
test('以前只有最佳成績的人，會補一個獎品，而且只補一次', () => {
  delete box['roll-prizes']; box['roll-best'] = '25'; assert.ok(ROLL[2].includes(Object.keys(rollGot())[0])); rollGot(); assert.equal(Object.keys(rollGot()).length, 1);
  delete box['roll-prizes']; box['roll-best'] = '4'; assert.equal(Object.keys(rollGot()).length, 0);
});
test('投籃機的獎品：先給沒有的；以前過過關的人補一個', () => {
  delete box['hoop-prizes']; box['hoop-stage'] = '2'; assert.ok(HOOP[2].includes(Object.keys(hoopGot())[0]));
  const got = [winHoop(2), winHoop(2)].at(-1).got; assert.equal(HOOP[2].every(k => got[k]), true);
  assert.equal(new Set(allPrizes().flatMap(b => b.list.map(p => p.kind))).size, 30);
});
