// 投籃機的物理。x 左右、y 高度、z 往玩家方向。單位公尺、秒
export const G = 9.81, STEP = 1 / 240;
export const BALL = { r: 0.09, count: 5 };
export const RIM = { r: 0.19, tube: 0.011, y: 1.95 };
export const BOARD = { half: 0.36, low: 1.9, high: 2.42, z: -0.27, thick: 0.02 };
export const CAGE = { half: 0.62, back: -0.55, front: 1.78 };     // 兩側的網子、最後面、前面放球的檔板
export const RAMP = { back: 0.98, front: 0.62 };                   // 球滾回來的斜坡，後面高前面低
export const HAND = { x: 0, y: 0.98, z: 2 };                       // 球拿在手上的位置
export const ANGLE = 66 * Math.PI / 180;
export const POWER = { perfect: 0.3, span: 1.5 };                  // 力道 0.3 剛好進；每差 0.1，落點差 15 公分
export const STAGES = [
  { name: '第一關', time: 45, goal: 40, move: null, tip: '籃框不動，先抓手感' },
  { name: '第二關', time: 40, goal: 90, move: { width: 0.17, time: 6 }, tip: '籃框會慢慢左右移動' },
  { name: '第三關', time: 40, goal: 150, move: { width: 0.24, time: 4 }, tip: '籃框動得更快，要提前量' },
];
export const HOT = 10;   // 最後幾秒是三分球時間

const rampY = z => RAMP.back + (RAMP.front - RAMP.back) * (z - CAGE.back) / (CAGE.front - CAGE.back);
const SL = (RAMP.back - RAMP.front) / (CAGE.front - CAGE.back), NL = Math.hypot(1, SL), NY = 1 / NL, NZ = SL / NL;   // 斜坡的法線

// 往 x 的方向、用 power 的力道投：算出初速
export function shotVelocity(from, x, power) {
  const d = Math.max(0.6, from.z + (power - POWER.perfect) * POWER.span), up = RIM.y - from.y, t = Math.tan(ANGLE), c = Math.cos(ANGLE);
  const v = Math.sqrt(G * d * d / (2 * c * c * (d * t - up))), T = d / (v * c);
  return { x: (x - from.x) / (T * from.z / d), y: v * Math.sin(ANGLE), z: -v * c };
}

export function createHoop(move = null) {
  const balls = Array.from({ length: BALL.count }, (_, i) => ({ id: i, state: 'rack', p: { x: (i - 2) * 0.2, y: 1.15 + i * 0.02, z: CAGE.back + 0.2 }, v: { x: 0, y: 0, z: 0 }, clean: true, in: false, scored: false, still: 0 }));
  const r = BALL.r;
  let clock = 0, hx = 0, hv = 0, events = [];
  // 碰到固定的東西：n 往球心；vx 是那個東西左右移動的速度
  function hit(b, nx, ny, nz, depth, bounce, kind, vx = 0) {
    b.p.x += nx * depth; b.p.y += ny * depth; b.p.z += nz * depth;
    const vn = (b.v.x - vx) * nx + b.v.y * ny + b.v.z * nz;
    if (vn >= 0) return;
    const j = -(1 + (vn < -0.35 ? bounce : 0)) * vn;
    b.v.x += nx * j; b.v.y += ny * j; b.v.z += nz * j;
    if (vn < -0.4) events.push({ kind, force: -vn, ball: b.id });
    if (kind === 'rim' || kind === 'board') b.clean = false;
  }
  function one(b) {
    const { p, v } = b;
    v.y -= G * STEP;
    p.x += v.x * STEP; p.y += v.y * STEP; p.z += v.z * STEP;
    if (b.state === 'fly') {
      const dx = p.x - hx, dz = p.z, flat = Math.hypot(dx, dz), dy = p.y - RIM.y;
      // 籃框
      if (Math.abs(dy) < r + RIM.tube && flat > 1e-6) {
        const ex = dx - dx / flat * RIM.r, ez = dz - dz / flat * RIM.r, l = Math.hypot(ex, dy, ez);
        if (l < r + RIM.tube && l > 1e-6) hit(b, ex / l, dy / l, ez / l, r + RIM.tube - l, 0.5, 'rim', hv);
      }
      // 籃板
      const cx = Math.max(hx - BOARD.half, Math.min(hx + BOARD.half, p.x)), cy = Math.max(BOARD.low, Math.min(BOARD.high, p.y)), cz = Math.max(BOARD.z - BOARD.thick, Math.min(BOARD.z, p.z));
      const qx = p.x - cx, qy = p.y - cy, qz = p.z - cz, q = Math.hypot(qx, qy, qz);
      if (q < r && q > 1e-6) hit(b, qx / q, qy / q, qz / q, r - q, 0.55, 'board', hv);
      // 從上面穿過籃框
      if (!b.in && v.y < 0 && dy < 0 && dy > -0.1 && flat < RIM.r) b.in = true;
      if (b.in && !b.scored) {   // 籃網：減速、往中間帶
        if (dy < -0.16) { b.scored = true; events.push({ kind: 'score', clean: b.clean, ball: b.id }); }
        else if (dy > 0.02) b.in = false;
        v.x += (hv - v.x) * 9 * STEP; v.z -= v.z * 9 * STEP;
      }
      if (b.in && dy > -0.3 && v.y < -1.6) v.y *= 1 - 7 * STEP;
      // 卡在籃框和籃板中間：推一下
      if (p.y > 1.5 && Math.hypot(v.x - hv, v.y, v.z) < 0.25) { if ((b.still += STEP) > 0.4) { v.z += 0.7; v.y += 0.5; b.still = 0; } } else b.still = 0;
    }
    const h = CAGE.half - r;
    if (p.x > h) hit(b, -1, 0, 0, p.x - h, 0.35, 'net'); if (p.x < -h) hit(b, 1, 0, 0, -h - p.x, 0.35, 'net');
    if (p.z < CAGE.back + r) hit(b, 0, 0, 1, CAGE.back + r - p.z, 0.3, 'net');
    if (p.z > CAGE.front - r && p.y < 1.15 && (b.state === 'rack' || v.z > 0)) hit(b, 0, 0, -1, p.z - CAGE.front + r, 0.2, 'net');
    const low = (p.y - rampY(p.z)) * NY - r;
    if (low < 0) {
      hit(b, 0, NY, NZ, -low, 0.45, 'floor');
      if (b.state === 'fly') { b.state = 'rack'; if (!b.scored) events.push({ kind: 'miss', ball: b.id }); }
      v.x *= 1 - 0.8 * STEP; v.z *= 1 - 0.35 * STEP;
    }
    if (p.z > 2.6) { p.z = 1.5; p.y = 0.9; v.x = v.y = v.z = 0; if (b.state === 'fly') events.push({ kind: 'miss', ball: b.id }); b.state = 'rack'; }   // 飛出機台：放回來
  }
  return {
    balls,
    get hx() { return hx; },
    get held() { return balls.find(b => b.state === 'hand') || null; },
    get flying() { return balls.some(b => b.state === 'fly'); },
    // 手上沒球就拿一顆已經滾回來的
    grab() { if (this.held) return null; let best = null; for (const b of balls) if (b.state === 'rack' && b.p.z > 1.35 && (!best || b.p.z - Math.abs(b.p.x) * 0.5 > best.p.z - Math.abs(best.p.x) * 0.5)) best = b; if (best) { best.state = 'hand'; best.v = { x: 0, y: 0, z: 0 }; } return best; },
    shoot(from, x, power) {
      const b = this.held;
      if (!b) return null;
      b.p = { ...from }; b.v = shotVelocity(from, x, power);
      b.state = 'fly'; b.clean = true; b.in = b.scored = false; b.still = 0;
      return b;
    },
    step() {
      events = [];
      clock += STEP;
      if (move) { const w = 2 * Math.PI / move.time, k = Math.min(1, clock / 1.5), x = move.width * Math.sin(clock * w) * k; hv = (x - hx) / STEP; hx = x; }
      for (const b of balls) if (b.state !== 'hand') one(b);
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        if (a.state === 'hand' || b.state === 'hand') continue;
        const x = b.p.x - a.p.x, y = b.p.y - a.p.y, z = b.p.z - a.p.z, l = Math.hypot(x, y, z);
        if (l >= 2 * r || l < 1e-6) continue;
        const nx = x / l, ny = y / l, nz = z / l, push = (2 * r - l) / 2;
        a.p.x -= nx * push; a.p.y -= ny * push; a.p.z -= nz * push; b.p.x += nx * push; b.p.y += ny * push; b.p.z += nz * push;
        const vn = (b.v.x - a.v.x) * nx + (b.v.y - a.v.y) * ny + (b.v.z - a.v.z) * nz;
        if (vn < 0) { const k = -(1.4) * vn / 2; a.v.x -= nx * k; a.v.y -= ny * k; a.v.z -= nz * k; b.v.x += nx * k; b.v.y += ny * k; b.v.z += nz * k; }
      }
      return events;
    },
  };
}

// 計分：進球 2 分，最後 10 秒 3 分；空心 +1；連進第 3 球起每球再 +1
export function createScore() {
  let score = 0, streak = 0;
  return {
    get score() { return score; }, get streak() { return streak; },
    make(hot, clean) { streak++; const pts = (hot ? 3 : 2) + (clean ? 1 : 0) + (streak >= 3 ? 1 : 0); score += pts; return pts; },
    miss() { streak = 0; },
  };
}
// 方向幫一點點忙：投向籃框附近時，偏差縮小三成
export const assist = (x, hx) => (Math.abs(x - hx) < 0.35 ? hx + (x - hx) * 0.7 : x);

// 比賽：兩回合，每回合一樣長，第二回合籃框會動。theme：大螢幕和燈光用第幾關的顏色
export const MATCH = [
  { name: '固定籃框', time: 40, move: null, theme: 0 },
  { name: '籃框會動', time: 40, move: { width: 0.17, time: 6 }, theme: 1 },
];
