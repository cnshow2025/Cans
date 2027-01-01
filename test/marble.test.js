import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/marble-physics.js';
function run(layout, power) { const t = P.createTable(layout); t.place(); t.shoot(power); for (let n = 0; n < 15 / P.STEP; n++) { const s = t.step(); if (s.lane !== undefined) return s.lane; if (s.back) return -1; if (t.ball.x < P.LEFT || t.ball.x > P.OUT || t.ball.y > P.TOP || t.ball.y < P.FLOOR) return 'out'; } return 'stuck'; }
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
test('彈珠檯：力道太小會滾回來；每種排法都不會卡住、不會跑出檯面', () => {
  for (let l = 0; l < P.LAYOUTS.length; l++) { assert.equal(run(l, 0), -1); for (let i = 0; i < 250; i++) { const r = run(l, 0.12 + Math.random() * 0.88); assert(r >= 0 && r < P.LANES, `排法 ${l}：${r}`); } }
});
test('彈珠檯：拉越多，落得越左邊', () => {
  for (let l = 0; l < P.LAYOUTS.length; l++) { const at = p => mean(Array.from({ length: 80 }, () => run(l, p + (Math.random() - 0.5) * 0.06))); const a = at(0.15), b = at(0.45), c = at(0.78); assert(a > b + 1 && b > c + 1, `排法 ${l}：${[a, b, c].map(x => x.toFixed(1))}`); }
});
test('彈珠檯：亮的道數和倍數對得上，亮越多倍數越低，後面的關卡比較難', () => {
  for (let n = 0; n < 15; n++) {
    const l = P.levelOf(n); assert(l.goal > 0 && (n === 0 || l.goal >= P.levelOf(n - 1).goal)); assert(l.lit.every(k => l.pay[k]));
    const p = Object.entries(l.pay).sort((a, b) => a[0] - b[0]).map(x => x[1]); assert.deepEqual(p, [...p].sort((a, b) => b - a));
    for (let i = 0; i < 40; i++) { const s = P.spin(l); assert.equal(new Set(s.on).size, s.on.length); assert(s.on.every(x => x >= 0 && x < P.LANES)); assert.equal(s.pay, l.pay[s.on.length]); }
  }
  assert.equal(P.levelOf(2).move, 0); assert(P.levelOf(3).move > P.levelOf(6).move);
});
test('彈珠檯：珠子幾乎都會先撞到釘子，不會直接掉進洞', () => {
  for (let l = 0; l < P.LAYOUTS.length; l++) {
    let few = 0; const N = 500;
    for (let k = 0; k < N; k++) {
      const t = P.createTable(l), body = new Set(); t.place(); t.shoot(0.12 + 0.88 * k / N);
      for (;;) { const s = t.step(); t.pins.forEach((p, i) => { if (!p.cap && Math.hypot(t.ball.x - p.x, t.ball.y - p.y) < P.R + p.r + 0.0006) body.add(i); }); if (s.lane !== undefined || s.back) break; }
      if (body.size < 2) few++;
    }
    assert(few / N < 0.05, `排法 ${l}：${few}`);
  }
});
