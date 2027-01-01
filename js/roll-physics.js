// 九宮格滾球的物理。座標跟著檯面走：x 左右、y 離檯面多高、z 往玩家方向（往上滾是 -z）。單位公尺、秒
export const G = 9.81, STEP = 1 / 480;
export const BALL = { r: 0.036, count: 9 };
export const HOLE = { r: 0.05, lip: 0.012, depth: 0.062 };   // lip：洞口磨圓的圓弧，球太快時會從這裡彈起來
export const TABLE = { half: 0.34, back: -1.52, front: 0.12, slope: 9 * Math.PI / 180, wall: 0.35 };
export const GAP = 0.19, MID = -1.04;                    // 洞和洞的距離、中間那一排的位置
export const HOLES = Array.from({ length: 9 }, (_, i) => ({ x: (i % 3 - 1) * GAP, z: MID + (Math.floor(i / 3) - 1) * GAP }));   // 0～2 是最遠的一排
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const SPEED = { min: 0.95, max: 3.25 };          // 力道 0～1 對應的球速
export const linesOf = held => LINES.filter(l => l.every(i => held[i]));

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

export function createRoll() {
  const r = BALL.r, R = HOLE.r, q = HOLE.lip, M = R + q, held = Array(9).fill(null);   // held[洞] = 第幾顆球
  const gy = -G * Math.cos(TABLE.slope), gz = G * Math.sin(TABLE.slope);
  let ball = null, calm = 0, age = 0, out = null;
  let spot = null, where = -1, still = 0, free = -1;   // still：在同一個地方多久了；where：在哪個有球的洞上；free：正從哪個洞口被放掉
  // 球碰到一個固定的點或面：n 是往球心的方向，depth 是陷進去多少。一般的彈性＋摩擦，球會因此滾動
  function touch(n, depth, bounce, grip, kind) {
    const p = ball.p, v = ball.v, w = ball.w;
    p.x += n.x * depth; p.y += n.y * depth; p.z += n.z * depth;
    const vn = dot(v, n);
    if (vn >= 0) return;
    const e = vn < -0.12 ? bounce : 0, jn = -(1 + e) * vn;
    v.x += n.x * jn; v.y += n.y * jn; v.z += n.z * jn;
    if (vn < -0.18) out.push({ kind, force: -vn });
    // 接觸點的滑動速度 = v + w × (-n r)
    const c = cross(w, { x: -n.x * r, y: -n.y * r, z: -n.z * r }), s = { x: v.x + c.x, y: v.y + c.y, z: v.z + c.z }, sn = dot(s, n);
    s.x -= n.x * sn; s.y -= n.y * sn; s.z -= n.z * sn;
    const len = Math.hypot(s.x, s.y, s.z);
    if (len < 1e-7) return;
    const j = Math.min(grip * jn, len / 3.5), t = { x: -s.x / len * j, y: -s.y / len * j, z: -s.z / len * j };   // 實心球：1/m + r²/I = 3.5/m
    v.x += t.x; v.y += t.y; v.z += t.z;
    const a = cross({ x: -n.x, y: -n.y, z: -n.z }, t), k = 2.5 / r;
    w.x += a.x * k; w.y += a.y * k; w.z += a.z * k;
  }
  return {
    held,
    get ball() { return ball; },
    get lines() { return linesOf(held.map(h => h !== null)); },
    // 從 (x, 0) 往 (toX, MID) 的方向滾出去
    shoot(x, toX, power, id = 0) {
      const v = SPEED.min + (SPEED.max - SPEED.min) * power, d = Math.hypot(toX - x, MID), vx = (toX - x) / d * v, vz = MID / d * v;
      ball = { id, p: { x, y: r, z: 0 }, v: { x: vx, y: 0, z: vz }, w: { x: vz / r, y: 0, z: -vx / r } };
      calm = age = still = 0; spot = null; where = free = -1;
    },
    // 走一步。回傳撞擊 hits；球留在洞裡 hole = 0～8；滾回來或掉出去 lost = true
    step() {
      out = [];
      if (!ball) return { hits: out };
      const { p, v, w } = ball;
      age += STEP;
      v.y += gy * STEP; v.z += gz * STEP;
      p.x += v.x * STEP; p.y += v.y * STEP; p.z += v.z * STEP;
      let hole = -1, near = null, d = 9;
      HOLES.forEach((h, i) => { const k = Math.hypot(p.x - h.x, p.z - h.z); if (k < M && k < d) { d = k; hole = i; near = h; } });
      if (free >= 0 && hole !== free) free = -1;
      if (hole < 0 || free >= 0) { if (p.y < r && (hole < 0 || v.y < 0)) touch({ x: 0, y: 1, z: 0 }, r - p.y, 0.25, 0.35, 'table'); }
      else {
        const ux = d > 1e-6 ? (p.x - near.x) / d : 1, uz = d > 1e-6 ? (p.z - near.z) / d : 0;   // 從洞中心往外
        if (p.y >= -q) {   // 洞口的圓弧邊
          const dx = d - M, dy = p.y + q, l = Math.hypot(dx, dy);
          if (l < r + q && l > 1e-6) touch({ x: ux * dx / l, y: dy / l, z: uz * dx / l }, r + q - l, 0.35, 0.25, 'rim');
        } else if (d + r > R) touch({ x: -ux, y: 0, z: -uz }, d + r - R, 0.3, 0.2, 'rim');      // 洞的內壁
        if (p.y - r < -HOLE.depth) touch({ x: 0, y: 1, z: 0 }, -HOLE.depth - (p.y - r), 0.2, 0.4, 'cup');
      }
      // 已經留在洞裡的球：露出一點點，會擋路
      held.forEach((id, i) => {
        if (id === null) return;
        const h = HOLES[i], a = p.x - h.x, b = p.y - (r - HOLE.depth), c = p.z - h.z, l = Math.hypot(a, b, c);
        if (l < 2 * r && l > 1e-6) touch({ x: a / l, y: b / l, z: c / l }, 2 * r - l, 0.5, 0.1, 'ball');
      });
      if (p.x > TABLE.half - r) touch({ x: -1, y: 0, z: 0 }, p.x - TABLE.half + r, 0.6, 0.12, 'rail');
      if (p.x < -TABLE.half + r) touch({ x: 1, y: 0, z: 0 }, -TABLE.half + r - p.x, 0.6, 0.12, 'rail');
      if (p.z < TABLE.back + r) touch({ x: 0, y: 0, z: 1 }, TABLE.back + r - p.z, TABLE.wall, 0.12, 'rail');
      // 卡住了：在已經有球的洞上面晃，或停在檯面上不動，滿 1 秒就輕輕彈起來，往下滾回去
      const on = hole >= 0 && held[hole] !== null, moved = !spot || Math.hypot(p.x - spot.x, p.z - spot.z) > 0.012;
      if (on ? where !== hole : hole >= 0 || moved) { still = 0; spot = { ...p }; }
      where = on ? hole : -1;
      if ((still += STEP) > 1) { still = 0; free = hole; v.x = 0; v.y = 0.8; v.z = 0.35; w.x = 0.35 / r; w.y = w.z = 0; }
      const drag = 1 - 0.1 * STEP;
      v.x *= drag; v.z *= drag; w.x *= drag; w.y *= 1 - STEP; w.z *= drag;
      if (hole >= 0 && p.y < 0) { v.x *= 1 - 3 * STEP; v.z *= 1 - 3 * STEP; }
      // 在洞裡慢下來：留住了
      if (hole >= 0 && p.y < r - HOLE.depth + 0.006 && Math.hypot(v.x, v.y, v.z) < 0.12) calm += STEP; else calm = 0;
      if (calm > 0.12 && held[hole] === null) { held[hole] = ball.id; const last = ball; ball = null; return { hits: out, hole, last }; }
      if ((v.z > 0 && p.z > TABLE.front) || age > 14) { const last = ball; ball = null; return { hits: out, lost: true, last }; }
      return { hits: out };
    },
  };
}

// 比賽計分：留住一顆 1 分，連成一條線 3 分，九個洞全滿再加 5 分
export const scoreOf = held => { const on = held.map(h => h !== null), n = on.filter(Boolean).length; return n + linesOf(on).length * 3 + (n === 9 ? 5 : 0); };
export const MAX_SCORE = 9 + 8 * 3 + 5;
export const ROUNDS = [{ name: '九顆球', times: 1 }, { name: '分數加倍', times: 2 }];
