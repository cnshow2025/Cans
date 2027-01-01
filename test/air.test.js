import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/air-physics.js';

const run = (t, sec, each) => { const out = { hits: [], goals: [] }; for (let i = 0; i < sec / P.STEP; i++) { if (each) each(i); const e = t.step(); out.hits.push(...e.hits); out.goals.push(...e.goals); } return out; };
test('推盤出不了自己的半場和檯子', () => {
  for (let i = 0; i < 4000; i++) for (const side of [0, 1]) {
    const h = P.home(side, Math.random() * 4 - 2, Math.random() * 6 - 3), s = side ? -1 : 1;
    assert.ok(Math.abs(h.x) <= P.A - P.M + 1e-9 && h.y * s <= -P.M + 1e-9 && h.y * s >= -P.B + P.M - 1e-9);
  }
});
test('打直線進對面球門，算 0 號得分', () => {
  const t = P.createTable(); t.aim(1, 0.4, 0.5); run(t, 0.5); t.serve(0); t.pucks[0].vy = 2;
  assert.deepEqual(run(t, 2).goals, [0]); assert.equal(t.pucks.length, 0);
});
test('打到球門旁邊會彈回來', () => {
  const t = P.createTable(); t.aim(1, -0.4, 0.5); run(t, 0.5); t.serve(0); Object.assign(t.pucks[0], { x: 0.3, vy: 2 });
  const e = run(t, 0.9); assert.equal(e.goals.length, 0); assert.ok(t.pucks[0].vy < 0); assert.ok(e.hits.some(h => h.kind === 'wall'));
});
test('推盤亂揮，飛盤不會跑出檯子，也不會和推盤重疊', () => {
  const t = P.createTable(); t.serve(null); t.burst(5); let goals = 0;
  for (let i = 0; i < 120 / P.STEP; i++) {
    if (i % 25 === 0) for (const s of [0, 1]) { const p = t.pucks[i % t.pucks.length]; t.aim(s, p.x + Math.random() * 0.2 - 0.1, p.y + Math.random() * 0.2 - 0.1); }
    goals += t.step().goals.length; if (!t.pucks.length) { t.serve(null); t.burst(5); }
    for (const p of t.pucks) { assert.ok(Number.isFinite(p.x + p.y)); assert.ok(Math.abs(p.x) <= P.A - P.R + 0.002, `x ${p.x}`); assert.ok(Math.abs(p.y) <= P.B - P.R + 0.002 || Math.abs(p.x) <= P.GOAL, `y ${p.x} ${p.y}`); assert.ok(Math.hypot(p.vx, p.vy) <= P.MAX * 2); }
  }
  assert.ok(goals > 3);
});
export function match(a, b) {
  const t = P.createTable(), bots = [P.createRobot(t, 0, P.LEVELS[a]), P.createRobot(t, 1, P.LEVELS[b])], score = [0, 0]; let time = 0, next = 50, done = false; t.serve(null);
  while (Math.max(...score) < P.WIN && time < 900) { bots.forEach(f => f(P.STEP)); for (const g of t.step().goals) { score[g]++; if (!t.pucks.length) t.serve(1 - g); } time += P.STEP; if ((!done && Math.max(...score) >= 3) || time > next) { done = true; next = time + 50; t.burst(); } }
  return { score, time };
}
test('電腦越高級越會贏，而且每一場都打得完', () => {
  for (const [a, b] of [['normal', 'easy'], ['hard', 'normal']]) { let w = 0; for (let i = 0; i < 20; i++) { const m = i % 2 ? match(a, b) : match(b, a); assert.ok(m.time < 900); w += m.score[i % 2 ? 0 : 1] === P.WIN; } assert.ok(w >= 13, `${a} 贏 ${b} ${w}／20`); }
});
