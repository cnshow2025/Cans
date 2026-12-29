import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../public/vendor/rapier.js';
import * as P from '../public/js/physics.js';
import { readSwipe } from '../public/js/swipe.js';
await R.init();
const play = (x, power) => {
  const w = P.createWorld(R, P.pyramid(3));
  w.throwBag(P.HOME, P.throwVelocity(P.HOME, x, power));
  let n = 0;
  while (n++ < 720) { w.step(); if (n > 84 && w.calm()) break; }
  return { down: w.count(), steps: n };
};
test('罐子疊好後不會自己倒', () => {
  const w = P.createWorld(R, P.pyramid(3)), at = w.bodies.map(b => b.translation());
  for (let i = 0; i < 2400; i++) w.step();
  w.bodies.forEach((b, i) => { const t = b.translation(); assert.ok(Math.hypot(t.x - at[i].x, t.y - at[i].y, t.z - at[i].z) < 0.005); });
  assert.equal(w.count(), 0);
});
test('太輕丟不到，太偏丟不中，太重會飛過去', () => {
  assert.equal(play(0, 0.05).down, 0);
  assert.equal(play(0.6, 0.3).down, 0);
  assert.equal(play(0, 1).down, 0);
});
test('打中下面偏一邊，比打中上面掉得多', () => assert.ok(play(0.085, 0.27).down > play(0, 0.7).down));
test('每一丟都會在 6 秒內停下來', () => { for (const x of [0, 0.1, 0.2]) for (const p of [0.2, 0.35, 0.5]) assert.ok(play(x, p).steps <= 720); });
test('滑動：越快越用力，方向跟著手指', () => {
  const rest = { x: 200, y: 760 }, target = { x: 200, y: 400 };
  const go = (dx, dy, ms) => readSwipe(Array.from({ length: 9 }, (_, i) => ({ x: 200 + dx * i / 8, y: 760 - dy * i / 8, t: ms * i / 8 })), rest, target, 200);
  assert.ok(go(0, 200, 90).power > go(0, 120, 90).power);
  assert.ok(Math.abs(go(0, 150, 90).x) < 1e-9);
  assert.ok(go(30, 150, 90).x > 0 && go(-30, 150, 90).x < 0);
  assert.equal(go(0, -150, 90), null);
  assert.equal(go(150, 20, 90), null);
  assert.equal(go(0, 20, 400), null);
});
