// 兩支手機的飛盤同步。飛盤在誰的半場，就由誰的手機算（own），算的人一直把位置傳給對面
// 過中線就交給對面；在中線附近打到還歸對面算的飛盤，就搶過來算。n 是換手的次數，用來分辨誰的消息比較新
// 傳送的座標都用房主的方向，客人（seat 1）收送時轉 180 度，所以每個人都看到自己在下面
import { A, B, R, GOAL } from './air-physics.js';
const RATE = 1 / 45, r3 = v => Math.round(v * 1000) / 1000;

export function createSync(table, seat, send, clock = () => performance.now()) {
  const s = seat ? -1 : 1, find = id => table.pucks.find(p => p.id === id); let rtt = 40, their = 0, theirAt = 0, acc = 0;
  const pack = p => [p.id, p.n, r3(p.x * s), r3(p.y * s), r3(p.vx * s), r3(p.vy * s)];
  // 換成對面傳來的位置，再補上路上花掉的時間。畫面上慢慢靠過去（ox、oy），才不會跳一下
  function put(p, a) {
    const lag = Math.min(0.12, rtt / 2000), x = p.x + (p.ox || 0), y = p.y + (p.oy || 0), w = A - R;
    [p.n, p.x, p.y, p.vx, p.vy] = [a[1], a[2] * s, a[3] * s, a[4] * s, a[5] * s]; p.x += p.vx * lag; p.y += p.vy * lag;
    if (Math.abs(p.x) > w) { const q = Math.sign(p.x); p.x = q * (2 * w) - p.x; p.vx *= -1; }
    if (Math.abs(p.y) > B - R && Math.abs(p.x) > GOAL - R) p.y = Math.sign(p.y) * (B - R);
    p.ox = x - p.x; p.oy = y - p.y; if (Math.hypot(p.ox, p.oy) > 0.35) p.ox = p.oy = 0;
  }
  const hand = (p, own) => { p.own = own; p.n++; send({ t: 'h', p: pack(p), o: own ? seat : 1 - seat }); };
  return {
    get rtt() { return rtt; },
    receive(m) {
      if (m.t === 'n') { if (!m.more) table.clear(); table.add(m.p.map(a => ({ id: a[0], n: a[1], x: a[2] * s, y: a[3] * s, vx: a[4] * s, vy: a[5] * s, color: a[6], own: a[7] === seat }))); }
      else if (m.t === 'g') table.remove(m.id);
      else if (m.t === 'h') { const p = find(m.p[0]); if (p && (m.p[1] > p.n || m.p[1] === p.n && seat === 1)) { put(p, m.p); p.own = m.o === seat; } }   // 同時搶，算房主的
      else if (m.t === 'f') {
        const t = clock(); their = m.c; theirAt = t; if (m.e) rtt += (Math.max(0, Math.min(400, t - m.e - m.k)) - rtt) * 0.1;
        const q = table.mallets[1], x = m.m[0] * s, y = m.m[1] * s; q.max = Math.max(0.5, Math.min(8, Math.hypot(x - q.x, y - q.y) * 32)); table.aim(1, x, y);
        for (const a of m.p) { const p = find(a[0]); if (p && !p.own && a[1] >= p.n) put(p, a); }
      }
    },
    // 每走一小步之後：換手、回報進球、傳位置
    after(e, dt) {
      for (const h of e.hits) if (h.kind === 'mallet' && h.side === 0) { const p = find(h.id); if (p && !p.own) hand(p, true); }
      for (const p of table.pucks) { if (p.own && p.y > 0 && (p.vy > 0 || p.y > R)) hand(p, false); const k = Math.exp(-dt * 16); if (p.ox) { p.ox *= k; p.oy *= k; } }
      for (const o of e.out) send({ t: 'g', id: o.id, s: o.side ? 1 - seat : seat });
      acc += dt; if (acc < RATE) return; acc %= RATE;
      const me = table.mallets[0], t = clock(); send({ t: 'f', m: [r3(me.x * s), r3(me.y * s)], p: table.pucks.filter(p => p.own).map(pack), c: Math.round(t), e: their, k: Math.round(their ? t - theirAt : 0) });
    },
  };
}
