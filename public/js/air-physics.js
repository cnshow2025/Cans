// 氣墊球的物理和電腦對手。x 是左右、y 是前後，單位是檯面寬度
// 0 號玩家守下面（y 是負的），1 號玩家守上面
export const A = 0.5, B = 0.95, C = 0.14, GOAL = 0.18;   // 半寬、半長、圓角半徑、球門半寬
export const R = 0.05, M = 0.078;   // 飛盤、推盤的半徑
export const STEP = 1 / 240, MAX = 3.3, WIN = 7, EXTRA = 3;   // MAX 飛盤最快；WIN 先得幾分贏；EXTRA 多球時間多放幾顆
const SLIDE = 0.22, WALL = 0.9, HIT = 0.78, REACH = 8, PUSH = 2.6;   // 摩擦、撞牆和撞推盤的彈性、推盤最快速度、算力道時的推盤速度上限
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;

// 推盤只能待在自己的半場，也進不了圓角
export function home(side, x, y) {
  const s = side ? -1 : 1; x = clamp(x, -A + M, A - M); y = clamp(y * s, -B + M, -M);
  const cx = A - C, cy = -B + C, dx = Math.abs(x) - cx, dy = y - cy;
  if (dx > 0 && dy < 0) { const d = hyp(dx, dy), m = C - M; if (d > m) { x = Math.sign(x) * (cx + dx / d * m); y = cy + dy / d * m; } }
  return { x, y: y * s };
}

// remote：連線比賽用。對面的推盤在別支手機上，這裡不算它撞到什麼；own 是 false 的飛盤由對面那支手機算
export function createTable(remote = false) {
  const mallets = [0, 1].map(i => ({ x: 0, y: (i ? 1 : -1) * 0.66, vx: 0, vy: 0, tx: 0, ty: (i ? 1 : -1) * 0.66, max: REACH }));
  let pucks = [], id = 0, hits = [];
  const bump = (kind, p, force, side) => { if (force > 0.05) hits.push({ kind, x: p.x, y: p.y, force, side, id: p.id }); };
  // 撞到固定的東西：n 是朝外的方向
  function bounce(p, nx, ny, e, kind) { const v = p.vx * nx + p.vy * ny; if (v < 0) { p.vx -= (1 + e) * v * nx; p.vy -= (1 + e) * v * ny; bump(kind, p, -v); } }
  function walls(p) {
    const ax = Math.abs(p.x), ay = Math.abs(p.y), sx = p.x < 0 ? -1 : 1, sy = p.y < 0 ? -1 : 1;
    if (ay > B - R && ax < GOAL) {   // 球門口
      if (ay < B) { const dx = p.x - sx * GOAL, dy = p.y - sy * B, d = hyp(dx, dy); if (d < R) { const nx = dx / d, ny = dy / d; p.x = sx * GOAL + nx * R; p.y = sy * B + ny * R; bounce(p, nx, ny, WALL, 'wall'); } }
      else if (ax > GOAL - R) { p.x = sx * (GOAL - R); bounce(p, -sx, 0, 0.5, 'wall'); }
      return;
    }
    const cx = A - C, cy = B - C;
    if (ax > cx && ay > cy) { const dx = ax - cx, dy = ay - cy, d = hyp(dx, dy), m = C - R; if (d > m) { const nx = -sx * dx / d, ny = -sy * dy / d; p.x = sx * cx - nx * m; p.y = sy * cy - ny * m; bounce(p, nx, ny, WALL, 'wall'); } return; }
    if (ax > A - R) { p.x = sx * (A - R); bounce(p, -sx, 0, WALL, 'wall'); }
    if (ay > B - R) { p.y = sy * (B - R); bounce(p, 0, -sy, WALL, 'wall'); }
  }
  return {
    mallets, get pucks() { return pucks; },
    aim(side, x, y) { const h = home(side, x, y); mallets[side].tx = h.x; mallets[side].ty = h.y; },
    clear() { pucks = []; },
    add(list) { pucks.push(...list); },
    remove(k) { pucks = pucks.filter(p => p.id !== k); },
    // 放一顆飛盤。side：放在誰的半場等他打；null 是放在中間
    serve(side) { const a = Math.random() * 6.283; pucks = [{ id: id++, x: 0, y: side === null ? 0 : (side ? 0.3 : -0.3), vx: side === null ? 0.25 * Math.cos(a) : 0, vy: side === null ? (Math.random() < 0.5 ? -0.45 : 0.45) : 0, color: 0 }]; },
    // 多球時間：從中線兩邊放出好幾顆
    burst(n = EXTRA) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; pucks.push({ id: id++, x: -s * (A - R - 0.01), y: (i - (n - 1) / 2) * 0.13, vx: s * (0.9 + i * 0.1), vy: (i % 2 ? 1 : -1) * (0.3 + 0.12 * i), color: 1 + i % 3 }); } },
    // 走一小步，回傳撞到什麼、誰得分
    step(dt = STEP) {
      hits = []; const goals = [], out = [];
      for (const m of mallets) { const dx = m.tx - m.x, dy = m.ty - m.y, d = hyp(dx, dy), g = Math.min(d * 0.45, m.max * dt); m.ox = m.x; m.oy = m.y; if (d > 1e-6) { m.x += dx / d * g; m.y += dy / d * g; } }
      for (const p of pucks) {
        const k = Math.exp(-SLIDE * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt;
        mallets.forEach((m, side) => {
          if (remote && side) return;
          let dx = p.x - m.x, dy = p.y - m.y, d = hyp(dx, dy); if (d >= R + M) return;
          if (d < 1e-6) { dx = 0; dy = side ? -1 : 1; d = 1; }
          const nx = dx / d, ny = dy / d; let mx = (m.x - m.ox) / dt, my = (m.y - m.oy) / dt; const q = Math.min(1, PUSH / (hyp(mx, my) || 1)); mx *= q; my *= q;
          p.x = m.x + nx * (R + M); p.y = m.y + ny * (R + M);
          const v = (p.vx - mx) * nx + (p.vy - my) * ny; if (v < 0) { p.vx -= (1 + HIT) * v * nx; p.vy -= (1 + HIT) * v * ny; bump('mallet', p, -v, side); }
        });
      }
      for (let i = 0; i < pucks.length; i++) for (let j = i + 1; j < pucks.length; j++) {
        const a = pucks[i], b = pucks[j], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d >= 2 * R || d < 1e-6) continue;
        const nx = dx / d, ny = dy / d, o = (2 * R - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const q = v * 0.975; a.vx += q * nx; a.vy += q * ny; b.vx -= q * nx; b.vy -= q * ny; bump('puck', a, -v); }
      }
      for (const p of pucks) {
        const s = hyp(p.vx, p.vy); if (s > MAX) { p.vx *= MAX / s; p.vy *= MAX / s; }
        walls(p);
        // 飛盤被夾在牆和推盤中間：推盤讓開
        mallets.forEach((m, side) => { if (remote && side) return; const dx = m.x - p.x, dy = m.y - p.y, d = hyp(dx, dy); if (d < R + M && d > 1e-6) { const h = home(side, p.x + dx / d * (R + M), p.y + dy / d * (R + M)); m.x = h.x; m.y = h.y; } });
        if (Math.abs(p.y) > B + R) { if (p.own === false) { p.vx = p.vy = 0; continue; } p.out = true; goals.push(p.y > 0 ? 0 : 1); out.push({ id: p.id, side: p.y > 0 ? 0 : 1 }); }
      }
      for (const m of mallets) { m.vx = (m.x - m.ox) / dt; m.vy = (m.y - m.oy) / dt; }
      if (goals.length) pucks = pucks.filter(p => !p.out);
      return { hits, goals, out };
    },
  };
}

// ===== 電腦對手 =====
// move 平常移動多快、hit 打多大力、think 多久想一次、miss 看錯多少、can 飛盤多快以內敢出手、bank 打牆反彈的機率
export const LEVELS = {
  easy: { name: '簡單', move: 0.62, hit: 0.62, think: 0.3, miss: 0.26, can: 0.6, bank: 0 },
  normal: { name: '普通', move: 1.15, hit: 1.15, think: 0.16, miss: 0.19, can: 1.1, bank: 0.25 },
  hard: { name: '高手', move: 2.3, hit: 1.9, think: 0.07, miss: 0.14, can: 1.9, bank: 0.45 },
};
// 闖關賽的對手，一個比一個強。每關先得 5 分
export const STAGE_WIN = 5;
export const STAGES = [
  { name: '隔壁弟弟', move: 0.6, hit: 0.6, think: 0.32, miss: 0.28, can: 0.6, bank: 0 },
  { name: '夜市老闆', move: 0.9, hit: 0.95, think: 0.22, miss: 0.23, can: 0.9, bank: 0.1 },
  { name: '衝浪教練', move: 1.3, hit: 1.3, think: 0.15, miss: 0.18, can: 1.2, bank: 0.3 },
  { name: '電玩少女', move: 1.8, hit: 1.6, think: 0.1, miss: 0.16, can: 1.6, bank: 0.45 },
  { name: '氣墊球王', move: 2.4, hit: 2, think: 0.06, miss: 0.135, can: 2, bank: 0.5 },
];
// 一關的分數：進一球 10 分，過關加 50 × 第幾關，一球都沒被進再加 30
export const stageScore = (no, mine, foe) => mine * 10 + (mine >= STAGE_WIN ? 50 * (no + 1) + (foe ? 0 : 30) : 0);
// 飛盤到那個位置時，左右會在哪裡（算進牆壁反彈）
function fold(x) { const w = A - R, t = ((x + w) % (4 * w) + 4 * w) % (4 * w); return t < 2 * w ? t - w : 3 * w - t; }
export function createRobot(table, side, L) {
  const s = side ? -1 : 1, me = table.mallets[side]; let wait = 0, err = 0, aimX = 0, tries = 0, strike = 0, last = null;
  const go = (x, y, v) => { table.aim(side, x * s, y * s); me.max = v; };
  return dt => {
    strike = Math.max(0, strike - dt); wait -= dt; if (wait > 0) return; wait = L.think * (0.7 + Math.random() * 0.6);
    const mx = me.x * s, my = me.y * s; let best = null, low = 1e9;
    for (const q of table.pucks) { const p = { id: q.id, x: q.x * s, y: q.y * s, vx: q.vx * s, vy: q.vy * s }; p.v = hyp(p.vx, p.vy); const t = p.vy < -0.15 ? (p.y + B) / -p.vy : p.y < 0.02 ? 1 + hyp(p.x - mx, p.y - my) : 9 - p.vy; if (t < low) { low = t; best = p; } }
    const rest = () => { tries = 0; go(best ? best.x * 0.3 : 0, -B + 0.24, L.move * 0.7); };
    if (!best) return rest();
    const p = best, key = `${p.id}${p.vy < 0}`; if (key !== last) { last = key; err = (Math.random() * 2 - 1) * L.miss; const r = Math.random(); aimX = (Math.random() * 2 - 1) * (GOAL - R + L.miss); if (r < L.bank) aimX = (r < L.bank / 2 ? 1 : -1) * (2 * (A - R)) - aimX; tries = 0; }
    if (p.y < 0.03 && p.v < L.can && p.vy < 0.6) {   // 飛盤在我這邊而且不快：繞到後面，打出去
      tries += L.think; const d = hyp(aimX - p.x, B - p.y), ux = (aimX - p.x) / d, uy = (B - p.y) / d, px = p.x + p.vx * 0.06, py = p.y + p.vy * 0.06; let bx = px - ux * (R + M + 0.05), by = py - uy * (R + M + 0.05);
      if (by < -B + M) { bx = px + (px > 0 ? -1 : 1) * (R + M + 0.04); by = -B + M; }   // 貼著底線，只能從旁邊撥
      if (strike || hyp(mx - bx, my - by) < 0.05 || tries > 1.4) { if (!strike) strike = 0.3; tries = 0; return go(px + ux * 0.08, py + uy * 0.08, L.hit); }
      if (my > py - 0.03 && Math.abs(mx - px) < R + M + 0.02) bx = px + (mx < px ? -1 : 1) * (R + M + 0.05);   // 不要把飛盤推進自己的球門
      return go(bx, by, L.move);
    }
    if (p.vy < -0.1) {   // 衝過來了：到防守線上等
      const line = -B + 0.2; if (p.y > line + 0.02) { const t = (p.y - line) / -p.vy; return go(clamp(fold(p.x + p.vx * t) + err, -0.3, 0.3), line, L.move); }
      return go(p.x * 0.6, -B + M, L.move);
    }
    rest();
  };
}
