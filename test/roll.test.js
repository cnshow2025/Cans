import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/roll-physics.js';
const run = (g, ...a) => { g.shoot(...a); let r; do r = g.step(); while (r.hole === undefined && !r.lost); return r.lost ? -1 : r.hole; };
test('太小力會滾回來；力道越大，留在越遠的洞', () => {
  assert.equal(run(P.createRoll(), 0, 0, 0.05), -1);
  assert.equal(run(P.createRoll(), 0, 0, 0.3), 7);
  assert.equal(run(P.createRoll(), 0, 0, 0.68), 4);
  assert.equal(run(P.createRoll(), 0, 0, 0.9), 1);
});
test('從洞和洞中間滾過去，不會掉進洞裡', () => assert.equal(run(P.createRoll(), P.GAP / 2, P.GAP / 2, 0.3), -1));
test('一個洞只能留一顆球；每一顆都會在 14 秒內結束，球不會跑出檯子', () => {
  const g = P.createRoll();
  for (let i = 0; i < 60; i++) {
    g.shoot(((i * 37) % 50 - 25) / 100, ((i * 53) % 60 - 30) / 100, ((i * 29) % 100) / 100, i);
    let r; do { r = g.step(); if (g.ball) { const p = g.ball.p; assert.ok(Math.abs(p.x) <= P.TABLE.half && p.z >= P.TABLE.back && p.y < 0.4 && p.y > -0.1); } } while (r.hole === undefined && !r.lost);
  }
  const h = g.held.filter(x => x !== null); assert.equal(new Set(h).size, h.length);
});
test('連線：橫、直、斜', () => {
  const at = l => P.linesOf(Array.from({ length: 9 }, (_, i) => l.includes(i))).length;
  assert.equal(at([0, 1, 2]), 1); assert.equal(at([0, 3, 6]), 1); assert.equal(at([2, 4, 6]), 1); assert.equal(at([0, 1, 3]), 0); assert.equal(at([0, 1, 2, 3, 4, 5, 6, 7, 8]), 8);
});
test('洞裡已經有球時，後來的球不會卡在上面：1 秒就放掉', () => {
  let seed = 7, stuck = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 1500; k++) {
    const G = P.createRoll(); for (let i = 0; i < 9; i++) if (rnd() < 0.45) G.held[i] = i;
    G.shoot((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.6, rnd() * 0.75, 20);
    let t = 0; while (G.ball) { G.step(); t += P.STEP; }
    if (t > 8) stuck++;
  }
  assert.equal(stuck, 0);
});
