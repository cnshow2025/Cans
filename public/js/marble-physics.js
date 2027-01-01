// 夜市彈珠檯的物理。檯面是直立的平面：x 左右、y 往上，單位公尺、秒。斜斜的檯面讓珠子掉得比較慢
export const STEP = 1 / 600, G = 2.3;
export const R = 0.0095, PIN = 0.002, RUBBER = 0.005;
export const LANES = 12, PITCH = 0.034, LEFT = -0.204, RIGHT = 0.204, OUT = 0.234;      // RIGHT～OUT 是右邊的發射道
export const TOP = 0.5, FLOOR = -0.03, GATE = 0.335, DIV = 0.085, SENSE = 0.035;         // GATE：發射道隔板的頂端；DIV：隔片的高度；SENSE：掉到這裡就算進了這一道
export const ARC = { l: 0.1, r: 0.14 };                                                  // 上面左右兩個圓角
export const SPEED = { min: 1.41, max: 1.8 };
export const START = { x: (RIGHT + OUT) / 2 + 0.001, y: FLOOR + R };
export const laneX = i => LEFT + PITCH * (i + 0.5);

// 釘子的排法：一排對著隔片、一排對著道的中間，交錯排
const row = (y, half, skip = () => false) => Array.from({ length: half ? 12 : 11 }, (_, i) => ({ x: LEFT + PITCH * (half ? i + 0.5 : i + 1), y, r: PIN })).filter((p, i) => !(half && (i === 0 || i === 11)) && !skip(i));   // 最旁邊不放，才不會夾住珠子
const rubber = list => list.map(([x, y]) => ({ x, y, r: RUBBER, soft: true }));
const EDGE = [[-0.197, 0.318], [-0.187, 0.304], [-0.177, 0.29]];   // 左邊的斜排，不讓珠子沿著牆一路滑下去
const stud = (...ys) => ys.flatMap(y => [LEFT + 0.006, RIGHT - 0.006].map(x => ({ x, y, r: PIN })));
// 兩邊牆上的導釘：沿著牆掉下來的珠子會被推進釘子裡，不會直接進洞
const side = (...ys) => ys.flatMap(y => [[LEFT + 0.006, y + 0.014], [LEFT + 0.016, y], [RIGHT - 0.006, y + 0.014], [RIGHT - 0.016, y]].map(([x, h]) => ({ x, y: h, r: PIN })));
// 橡膠釘的位置用程式試出來的：讓珠子至少撞兩根釘子才進洞（幾乎不會直接掉進去）
export const LAYOUTS = [
  [...row(0.14, true), ...row(0.182, false), ...row(0.224, true), ...row(0.266, false), ...side(0.216, 0.3), ...stud(0.268, 0.184), ...rubber([...EDGE, [-0.162, 0.348], [-0.115, 0.333], [-0.064, 0.345], [-0.012, 0.332], [0.051, 0.35], [0.098, 0.35], [0.134, 0.338]])],
  [...row(0.14, true), ...row(0.18, false), ...row(0.22, true), ...row(0.26, false), ...row(0.3, true, i => i < 3 || i % 2), ...side(0.212, 0.294), ...stud(0.262, 0.182), ...rubber([...EDGE, [-0.154, 0.338], [-0.099, 0.333], [-0.054, 0.352], [0.004, 0.338], [0.046, 0.345], [0.086, 0.334], [0.151, 0.34]])],
  [...row(0.14, true), ...row(0.182, false, i => i === 5), ...row(0.224, true, i => i === 5 || i === 6), ...row(0.266, false), ...side(0.216, 0.3), ...stud(0.268, 0.184), ...rubber([...EDGE, [0, 0.212], [-0.146, 0.336], [-0.103, 0.322], [-0.064, 0.328], [-0.005, 0.342], [0.044, 0.325], [0.097, 0.33], [0.165, 0.339]])],
  [...row(0.14, true), ...row(0.178, false), ...row(0.216, true), ...row(0.254, false), ...row(0.292, true, i => i === 1), ...side(0.208, 0.286), ...stud(0.256, 0.18), ...rubber([...EDGE, [-0.14, 0.333], [-0.08, 0.336], [-0.001, 0.326], [0.088, 0.336], [0.14, 0.331]])],
];

// 每一關：goal 這一關要贏到幾顆；pay 亮幾道 → 中了得幾顆；lit 可能亮幾道（隨機挑一個）；move 燈每隔幾秒往旁邊移一道（0 是不動）
export const COIN = 10, MAX_BET = 5;   // MAX_BET：加碼，一次最多打幾顆
const PAY = [{ 6: 2, 4: 3, 3: 4, 2: 6, 1: 12 }, { 5: 2, 3: 3, 2: 4, 1: 8 }, { 4: 2, 2: 3, 1: 6 }];
const LIT = [[6, 6, 4, 4, 3], [6, 4, 4, 3, 2], [4, 4, 3, 3, 2, 1], [5, 5, 3, 3, 2], [5, 3, 3, 2, 2, 1], [4, 4, 2, 2, 1]];
export function levelOf(n) {
  return { goal: [10, 15, 20, 20, 20][n] || 20 + (n - 4) * 2, pay: PAY[n < 3 ? 0 : n < 5 ? 1 : 2], lit: LIT[Math.min(n, 5)], layout: n % LAYOUTS.length, move: n < 3 ? 0 : Math.max(0.45, 1.4 - (n - 3) * 0.2) };
}
// 亮哪幾道
export function spin(level, random = Math.random) {
  const n = level.lit[Math.floor(random() * level.lit.length)], all = Array.from({ length: LANES }, (_, i) => i), on = [];
  while (on.length < n) on.push(all.splice(Math.floor(random() * all.length), 1)[0]);
  return { on: on.sort((a, b) => a - b), pay: level.pay[n] };
}

export function createTable(layout = 0) {
  const pins = LAYOUTS[layout].slice();
  for (let i = 0; i <= LANES; i++) pins.push({ x: LEFT + PITCH * i, y: DIV, r: PIN, cap: true });   // 隔片頂端
  let ball = null, inside = false, spot = null, still = 0, out = null;
  function hit(nx, ny, depth, bounce, kind, rub = 0) {
    ball.x += nx * depth; ball.y += ny * depth;
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn >= 0) return;
    const e = vn < -0.08 ? bounce : 0;
    ball.vx -= (1 + e) * vn * nx; ball.vy -= (1 + e) * vn * ny;
    if (rub) { const s = (ball.vx * -ny + ball.vy * nx) * rub; ball.vx += ny * s; ball.vy -= nx * s; }   // 擦過去也會慢一點
    if (vn < -0.1) out.push({ kind, force: -vn, x: ball.x - nx * R, y: ball.y - ny * R });
  }
  // 圓角：珠子在圓弧裡面，貼著弧面滑過去
  function arc(cx, cy, rad) { const dx = ball.x - cx, dy = ball.y - cy, l = Math.hypot(dx, dy); if (l > rad - R) hit(-dx / l, -dy / l, l - rad + R, 0.25, 'rail'); }
  return {
    pins,
    get ball() { return ball; },
    place() { ball = { ...START, vx: 0, vy: 0 }; inside = false; still = 0; spot = null; },
    shoot(power) { ball.vy = SPEED.min + (SPEED.max - SPEED.min) * Math.max(0, Math.min(1, power)); still = 0; },
    remove() { ball = null; },
    // 走一步。hits 撞到什麼；lane = 進了第幾道；back = 力道不夠，滾回發射道
    step() {
      out = [];
      if (!ball) return { hits: out };
      const was = ball.vy;
      ball.vy -= G * STEP; ball.x += ball.vx * STEP; ball.y += ball.vy * STEP;
      const d = 1 - 0.12 * STEP; ball.vx *= d; ball.vy *= d;
      const x = ball.x, y = ball.y;
      if (!inside && x < RIGHT - R) inside = true;
      // 外框
      if (y > TOP - ARC.r && x > OUT - ARC.r) arc(OUT - ARC.r, TOP - ARC.r, ARC.r);
      else if (y > TOP - ARC.l && x < LEFT + ARC.l) arc(LEFT + ARC.l, TOP - ARC.l, ARC.l);
      else {
        if (y > TOP - R) hit(0, -1, y - TOP + R, 0.25, 'rail');
        if (x > OUT - R) hit(-1, 0, x - OUT + R, 0.3, 'rail');
        if (x < LEFT + R) hit(1, 0, LEFT + R - x, 0.2, 'rail');
      }
      // 發射道的隔板（厚 4 公釐）和出口的活門：出去了就回不來
      if (!inside) {
        if (ball.y < GATE && ball.x < RIGHT + 0.004 + R) hit(1, 0, RIGHT + 0.004 + R - ball.x, 0.2, 'rail');
        if (ball.y < FLOOR + R) { hit(0, 1, FLOOR + R - ball.y, 0.15, 'rail'); if (was < 0 && ball.vy < 0.05) { ball.vy = 0; ball.vx = 0; return { hits: out, back: true }; } }
      } else {
        if (ball.y < GATE && ball.x > RIGHT - R) hit(-1, 0, ball.x - RIGHT + R, 0.45, 'rail');
        const ax = RIGHT, ay = GATE, bx = OUT, by = GATE + 0.05, t = Math.max(0, Math.min(1, ((ball.x - ax) * (bx - ax) + (ball.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))), gx = ball.x - ax - t * (bx - ax), gy = ball.y - ay - t * (by - ay), l = Math.hypot(gx, gy);
        if (l < R && l > 1e-7) hit(gx / l, gy / l, R - l, 0.3, 'rail');
      }
      for (const p of pins) {
        const dx = ball.x - p.x, dy = ball.y - p.y, min = R + p.r;
        if (dx > min || dx < -min || dy > min || dy < -min) continue;
        const l = Math.hypot(dx, dy); if (l >= min || l < 1e-7) continue;
        hit(dx / l, dy / l, min - l, p.soft ? 0.45 : 0.28, p.soft ? 'rubber' : 'pin', 0.12);
      }
      if (inside && ball.y < DIV) {   // 在隔片中間
        const i = Math.max(0, Math.min(LANES - 1, Math.floor((ball.x - LEFT) / PITCH))), c = laneX(i), w = PITCH / 2 - 0.0015 - R;
        if (ball.x < c - w) hit(1, 0, c - w - ball.x, 0.3, 'wall'); if (ball.x > c + w) hit(-1, 0, ball.x - c - w, 0.3, 'wall');
        if (ball.y < SENSE) return { hits: out, lane: i };
      }
      // 剛好停在釘子頂端：輕輕推一下
      if (!spot || Math.hypot(ball.x - spot.x, ball.y - spot.y) > 0.004) { spot = { x: ball.x, y: ball.y }; still = 0; }
      else if (inside && (still += STEP) > 0.35) { still = 0; ball.vx += (Math.random() < 0.5 ? -1 : 1) * 0.12; ball.vy += 0.12; }
      return { hits: out };
    },
  };
}
