import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/hoop-physics.js';
const ready = move => { const g = P.createHoop(move); for (let i = 0; i < 240 * 4; i++) g.step(); g.grab(); return g; };
const shot = (x, p) => { const g = ready(); g.shoot(P.HAND, x, p); for (let i = 0; i < 240 * 8; i++) for (const e of g.step()) { if (e.kind === 'score') return e.clean ? 'clean' : 'in'; if (e.kind === 'miss') return 'miss'; } return 'stuck'; };
test('剛好的力道空心進；太小力、太偏不會進', () => { assert.equal(shot(0, P.POWER.perfect), 'clean'); assert.equal(shot(0, 0.1), 'miss'); assert.equal(shot(0.4, 0.3), 'miss'); });
test('球開場會滾到前面，亂投之後都會滾回來，不會卡住或不見', () => {
  const g = ready(P.STAGES[2].move);
  for (let i = 0; i < 120; i++) {
    if (g.held) g.shoot(P.HAND, ((i * 37) % 100 - 50) / 70, ((i * 53) % 100) / 100);
    for (let k = 0; k < 240 * 6 && !(g.grab() || g.held); k++) g.step();
    assert.ok(g.held, `第 ${i} 球之後沒有球可以拿`);
    for (let k = 0; k < 100; k++) g.step();
  }
  for (let i = 0; i < 240 * 8; i++) g.step();
  for (const b of g.balls) assert.ok(Math.abs(b.p.x) < 0.7 && b.p.y > 0.4 && b.p.y < 1.3 && b.p.z < 2.1, JSON.stringify(b.p));
});
test('計分：2 分、三分球、空心、連進加分，沒進就重新算', () => {
  const s = P.createScore();
  assert.deepEqual([s.make(false, false), s.make(true, false), s.make(true, true)], [2, 3, 5]); s.miss(); assert.equal(s.make(false, true), 3); assert.equal(s.score, 13);
});
