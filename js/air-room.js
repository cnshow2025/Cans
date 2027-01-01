// 氣墊球連線比賽的規則：誰跟誰打、比分、發球、多球時間。在房主的手機裡跑
// 飛盤的位置不在這裡算：飛盤在誰的半場，就由誰的手機算，這裡只負責轉送
import { R, A, EXTRA, WIN } from './air-physics.js';
const READY = 1400, REST = 1100, BURST = 50000;

// changed：狀態變了；push(訊息)：傳給客人；local(訊息)：傳給房主自己的畫面
export function createAirRoom({ changed, push, local, now = Date.now, later = setTimeout, cancel = clearTimeout }) {
  const people = []; let phase = 'lobby', round = 0, score = [0, 0], goals = 0, last = null, paused = '', timer = null, fuse = null, live = new Set(), id = 0, first = true, left = BURST, since = 0, crazy = false;
  const find = k => people.find(p => p.id === k), seat = k => people.findIndex(p => p.id === k), all = m => { push(m); local(m); };
  const stop = () => { cancel(timer); cancel(fuse); };
  const puck = (x, y, vx, vy, color, o) => { live.add(id); return [id++, 0, x, y, vx, vy, color, o]; };   // o：現在由誰的手機算
  function start() {
    if (phase !== 'lobby' && phase !== 'over' || people.filter(p => p.online).length < 2) return;
    score = [0, 0]; goals = 0; last = null; round++; first = true; left = BURST; paused = ''; ready();
  }
  function ready() { stop(); phase = 'ready'; crazy = false; live.clear(); all({ t: 'n', p: [] }); timer = later(serve, READY); changed(); }
  function serve() {
    phase = 'play'; crazy = false; live.clear(); const to = last === null ? (round + goals) % 2 : 1 - last, s = to ? 1 : -1;
    all({ t: 'n', p: [puck(0, s * 0.3, 0, 0, 0, to)] }); since = now();
    fuse = later(burst, first && Math.max(...score) >= 3 ? 900 : Math.max(900, left)); changed();
  }
  function burst() {
    first = false; left = BURST; since = now(); crazy = true;
    all({ t: 'n', more: true, p: Array.from({ length: EXTRA }, (_, i) => { const s = i % 2 ? 1 : -1, y = (i - (EXTRA - 1) / 2) * 0.13; return puck(-s * (A - R - 0.01), y, s * (0.9 + i * 0.1), s * (0.3 + 0.12 * i), 1 + i % 3, y > 0 ? 1 : 0); }) });
  }
  function goal(k, side) {
    if (phase !== 'play' || paused || !live.delete(k) || side !== 0 && side !== 1) return;
    score[side]++; goals++; last = side;
    if (score[side] >= WIN) { stop(); phase = 'over'; people[side].wins++; live.clear(); all({ t: 'n', p: [] }); }
    else if (!live.size) { cancel(fuse); if (!crazy) left -= now() - since; phase = 'goal'; timer = later(serve, REST); }
    changed();
  }
  const busy = () => ['ready', 'play', 'goal'].includes(phase);
  function hold(why) { if (!busy()) return; stop(); paused = why; changed(); }
  function resume() { if (!paused || people.some(p => !p.online || p.away)) return; paused = ''; ready(); }   // 回來以後重新發球
  return {
    start,
    join(k, name) {
      let p = find(k);
      if (!p) { if (people.length >= 2) { const i = people.findIndex(x => !x.online && !busy()); if (i < 0) return false; people.splice(i, 1); } p = { id: k, name: '', wins: 0 }; people.push(p); if (phase === 'over') { phase = 'lobby'; } }
      p.online = true; p.away = false; const base = String(name || '').trim().slice(0, 6) || `玩家 ${people.indexOf(p) + 1}`; p.name = people.some(x => x !== p && x.name === base) ? `${base.slice(0, 5)}2` : base;
      resume(); changed(); return true;
    },
    offline(k) { const p = find(k); if (!p) return; p.online = false; if (busy()) hold(`${p.name}斷線了\n等他回來`); else { people.splice(people.indexOf(p), 1); phase = 'lobby'; changed(); } },
    leave(k) { const p = find(k); if (!p) return; stop(); people.splice(people.indexOf(p), 1); people.forEach(x => { x.wins = 0; }); phase = 'lobby'; paused = ''; live.clear(); changed(); },
    // f 位置、h 換人算、g 進球、away／back 離開畫面和回來
    act(k, m) {
      const i = seat(k); if (i < 0) return;
      if (m.t === 'f' || m.t === 'h') { if (busy() && !paused) (i ? local : push)(m); }
      else if (m.t === 'g') { if (live.has(m.id)) { (i ? local : push)({ t: 'g', id: m.id }); goal(m.id, m.s); } }
      else if (m.t === 'away') { people[i].away = true; hold(`${people[i].name}離開一下\n等他回來`); }
      else if (m.t === 'back') { people[i].away = false; resume(); }
    },
    view(k) { return { t: 'state', phase, round, score, goals, last, paused, crazy, seat: phase === 'lobby' ? -1 : seat(k), you: seat(k), left: 0, players: people.map(({ name, online, wins }) => ({ name, online, wins })) }; },
    stop,
  };
}
