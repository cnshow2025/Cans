// 每一關：罐子怎麼疊、攤位多遠、架子會不會動、獎品是什麼
import { CAN, SHELF } from './physics.js';

const GAP = CAN.r * 2 + 0.006;
const at = (x, row, heavy) => ({ x, y: SHELF.top + CAN.h * (row + 0.5) + 0.0005 * row, z: 0, heavy: !!heavy });
// 金字塔：rows 層，中心在 cx。heavy：第幾罐是鐵罐（從最下面左邊開始數）
function pyramid(rows, cx = 0, heavy = []) {
  const list = [];
  for (let row = 0; row < rows; row++) for (let i = 0; i < rows - row; i++) list.push(at(cx + (i - (rows - row - 1) / 2) * GAP, row, heavy.includes(list.length)));
  return list;
}
function wall(cols, rows) {
  const list = [];
  for (let row = 0; row < rows; row++) for (let i = 0; i < cols; i++) list.push(at((i - (cols - 1) / 2) * GAP, row));
  return list;
}
export const LEVELS = [
  { name: '小金字塔', tip: '打下面，掉得比較多', cans: pyramid(3), prize: 'bear' },
  { name: '兩座塔', tip: '一座一座來', cans: [...pyramid(2, -0.32), ...pyramid(2, 0.32)], prize: 'rabbit' },
  { name: '城牆', tip: '九罐排成一面牆', cans: wall(3, 3), prize: 'pig' },
  { name: '站遠一點', tip: '攤位變遠了，要用力一點', cans: pyramid(3), far: 0.7, prize: 'frog' },
  { name: '鐵罐', tip: '黑色的鐵罐比較重', cans: pyramid(3, 0, [1]), prize: 'cat' },
  { name: '會動的架子', tip: '抓準時機再丟', cans: pyramid(3), move: { width: 0.28, time: 6 }, prize: 'penguin' },
  { name: '大金字塔', tip: '十罐，三個沙包', cans: pyramid(4), prize: 'panda' },
  { name: '遠方的鐵罐', tip: '又遠又重', cans: pyramid(3, 0, [0, 2]), far: 0.7, prize: 'lion' },
  { name: '跑來跑去', tip: '兩座塔一起動', cans: [...pyramid(2, -0.3), ...pyramid(2, 0.3)], move: { width: 0.3, time: 5 }, prize: 'unicorn' },
  { name: '攤位之王', tip: '最後一關，加油！', cans: pyramid(4, 0, [0]), move: { width: 0.22, time: 6 }, prize: 'dino' },
];
// 輪流比賽用的三回合
export const MATCH = [0, 6, 5].map(i => LEVELS[i]);
