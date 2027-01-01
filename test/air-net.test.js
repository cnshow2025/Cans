import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/air-physics.js';
import { createSync } from '../public/js/air-net.js';
import { createAirRoom } from '../public/js/air-room.js';

// 兩支假手機，中間的網路要花 ms 毫秒（會忽快忽慢）；兩邊都用電腦代打
function play(ms, seconds, L) {
  let t = 0; const jobs = [], later = (f, d) => { const j = { f, at: t + d }; jobs.push(j); return j; }, cancel = j => { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); };
  const last = [0, 0], wire = (to, f) => { last[to] = Math.max(last[to], t + ms * (0.6 + Math.random() * 0.8)); jobs.push({ f, at: last[to] }); };   // 照順序到
  const ph = [0, 1].map(seat => { const G = P.createTable(true); return { seat, G, bot: P.createRobot(G, 0, L) }; }); let split = 0, far = 0, frames = 0, rounds = 0, lost = 0; const gap = new Map();   // gap：飛盤連續多久沒有人算
  const room = createAirRoom({ changed() {}, push: m => { const c = JSON.parse(JSON.stringify(m)); wire(1, () => ph[1].sync.receive(c)); }, local: m => ph[0].sync.receive(JSON.parse(JSON.stringify(m))), now: () => t, later, cancel });
  ph[0].sync = createSync(ph[0].G, 0, m => room.act('a', m), () => t); ph[1].sync = createSync(ph[1].G, 1, m => { const c = JSON.parse(JSON.stringify(m)); wire(0, () => room.act('b', c)); }, () => t + 5000);
  room.join('a', '阿明'); room.join('b', '小華'); room.start(); assert.equal(room.view('a').phase, 'ready');
  for (let i = 0; i < seconds / P.STEP; i++) {
    t += P.STEP * 1000; for (let k = 0; k < jobs.length; k++) if (jobs[k].at <= t) { const j = jobs.splice(k--, 1)[0]; j.f(); }
    for (const p of ph) { p.bot(P.STEP); p.sync.after(p.G.step(), P.STEP); }
    const a = ph[0].G.pucks, b = ph[1].G.pucks; for (const p of a) { const q = b.find(x => x.id === p.id); if (q) { frames++; if (p.own === q.own) split++; gap.set(p.id, p.own || q.own ? 0 : (gap.get(p.id) || 0) + P.STEP); lost = Math.max(lost, gap.get(p.id)); if (Math.hypot(p.x + q.x, p.y + q.y) > 0.25) far++; assert.ok(Number.isFinite(p.x + q.x)); } }
    if (room.view('a').phase === 'over') { rounds++; room.start(); }
  }
  return { split: split / frames, far: far / frames, lost, rounds, view: room.view('b'), rtt: ph[1].sync.rtt, ph };
}
test('兩支手機的飛盤對得起來，比賽打得完', () => {
  for (const ms of [8, 40, 90]) { const r = play(ms, 900, P.LEVELS.hard); assert.ok(r.rounds >= 1, `${ms}ms 打完 ${r.rounds} 場`); assert.ok(r.split < 0.2, `${ms}ms 同時都說是自己算 ${r.split}`); assert.ok(r.lost < 0.3, `${ms}ms 有 ${r.lost} 秒沒人算`); assert.ok(r.far < 0.12, `${ms}ms 位置差很多 ${r.far}`); assert.ok(Math.abs(r.rtt - ms * 2) < ms + 10, `${ms} 量到 ${r.rtt}`); }
});
test('房間：只收兩個人、斷線暫停、回來重新發球、離開就散場', () => {
  const jobs = [], sent = []; let t = 0; const r = createAirRoom({ changed() {}, push: m => sent.push(m), local() {}, now: () => t, later: (f, d) => { jobs.push(f); return f; }, cancel: f => { const i = jobs.indexOf(f); if (i >= 0) jobs.splice(i, 1); } });
  assert.ok(r.join('a', '阿明')); r.start(); assert.equal(r.view('a').phase, 'lobby'); assert.ok(r.join('b', '阿明')); assert.equal(r.view('b').players[1].name, '阿明2'); assert.equal(r.join('c', '路人'), false);
  r.start(); jobs.shift()(); assert.equal(r.view('a').phase, 'play'); const id = sent.filter(m => m.t === 'n').at(-1).p[0][0];
  r.act('b', { t: 'g', id, s: 0 }); r.act('b', { t: 'g', id, s: 0 }); assert.deepEqual(r.view('b').score, [1, 0]); assert.equal(r.view('b').seat, 1);
  r.offline('b'); assert.match(r.view('a').paused, /斷線/); assert.equal(r.join('c', '路人'), false); r.join('b', '小華'); assert.equal(r.view('a').paused, ''); assert.equal(r.view('a').phase, 'ready'); assert.deepEqual(r.view('a').score, [1, 0]);
  r.act('b', { t: 'away' }); assert.match(r.view('a').paused, /離開/); r.act('b', { t: 'back' }); assert.equal(r.view('a').paused, '');
  r.leave('b'); assert.equal(r.view('a').phase, 'lobby'); assert.equal(r.view('a').players.length, 1);
});
