import test from 'node:test';
import assert from 'node:assert/strict';
const box = {}; globalThis.localStorage = { getItem: k => (k in box ? box[k] : null), setItem: (k, v) => { box[k] = String(v); } };
const { createRanks } = await import('../public/js/ranks.js');
test('排行榜：高分在前，同分同名次，重開還在，最多 50 筆', () => {
  const r = createRanks('t'); r.add('A', 50); assert.equal(r.add('B', 80).place, 1); assert.equal(r.add('C', 50).place, 2); assert.deepEqual(r.list.map(x => x.name), ['B', 'A', 'C']);
  assert.equal(r.add('D', 10).place, 4); r.rename(r.list[0], '爸爸'); assert.equal(createRanks('t').list[0].name, '爸爸');
  for (let i = 0; i < 60; i++) r.add('x', 60); assert.equal(r.list.length, 50); assert.equal(r.add('E', 5).place, 51);
});
