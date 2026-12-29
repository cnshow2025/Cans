// 連線比賽的規則：在房主的手機裡跑。大家同時丟同一種罐子，三回合比總分
export const MAX = 8, BAGS = 3, ROUND_MS = 60000, REST_MS = 6000;
export const points = (down, total, used) => down + (down === total ? (BAGS - used) * 2 : 0);

// totals：每回合有幾罐；changed：狀態變了要通知大家
export function createRoom({ totals, changed, now = Date.now, later = setTimeout, cancel = clearTimeout }) {
  const players = [];
  let phase = 'lobby', round = 0, until = 0, timer = null;
  const find = id => players.find(p => p.id === id);
  const playing = () => players.filter(p => p.in);
  const wait = (ms, f) => { cancel(timer); until = now() + ms; timer = later(f, ms); };
  function begin(r) {
    for (let i = players.length - 1; i >= 0; i--) if (!players[i].online && !players[i].score) players.splice(i, 1);
    round = r; phase = 'play';
    for (const p of players) Object.assign(p, { in: p.online || p.in, used: 0, down: 0, done: false, gain: 0 });
    wait(ROUND_MS, close);
    changed();
  }
  function close() {   // 這一回合結束：算分，休息一下再開始下一回合
    for (const p of playing()) { p.gain = points(p.down, totals[round], p.used); p.score += p.gain; }
    if (round + 1 < totals.length) { phase = 'rest'; wait(REST_MS, () => begin(round + 1)); }
    else { phase = 'over'; cancel(timer); until = 0; }
    changed();
  }
  // 還在線上的人都丟完了，就不用等時間到
  function check() { if (phase === 'play' && playing().some(p => p.online) && playing().every(p => p.done || !p.online)) close(); }
  return {
    // 加入或斷線後回來。滿了回傳 false
    join(id, name) {
      let p = find(id);
      if (!p) {
        if (players.length >= MAX) { const i = players.findIndex(x => !x.online && phase !== 'play'); if (i < 0) return false; players.splice(i, 1); }
        p = { id, name: '', online: true, in: false, score: 0, used: 0, down: 0, done: false, gain: 0 };
        players.push(p);
      }
      p.online = true;
      const base = String(name || '').trim().slice(0, 6) || `玩家 ${players.indexOf(p) + 1}`;
      let n = base, k = 2;
      while (players.some(x => x !== p && x.name === n)) n = `${base.slice(0, 5)}${k++}`;
      p.name = n;
      changed();
      return true;
    },
    offline(id) { const p = find(id); if (!p) return; p.online = false; if (phase === 'lobby') players.splice(players.indexOf(p), 1); check(); changed(); },
    leave(id) { const p = find(id); if (!p) return; players.splice(players.indexOf(p), 1); check(); changed(); },
    start() { if (phase !== 'lobby' && phase !== 'over') return; if (players.filter(p => p.online).length < 2) return; for (const p of players) { p.score = 0; p.in = false; } begin(0); },
    // 玩家回報：丟了幾個、掉了幾罐
    progress(id, m) {
      const p = find(id);
      if (!p || !p.in || p.done || phase !== 'play' || m.round !== round) return;
      const int = (v, max) => (Number.isInteger(v) ? Math.max(0, Math.min(max, v)) : 0);
      p.used = Math.max(p.used, int(m.used, BAGS));
      p.down = Math.max(p.down, int(m.down, totals[round]));
      p.done = !!m.done && p.used > 0;
      check();
      changed();
    },
    view(id) {
      return { t: 'state', phase, round, left: until ? Math.max(0, until - now()) : 0, you: players.findIndex(p => p.id === id),
        players: players.map(({ name, online, in: on, score, used, down, done, gain }) => ({ name, online, in: on, score, used, down, done, gain })) };
    },
    stop() { cancel(timer); },
  };
}
