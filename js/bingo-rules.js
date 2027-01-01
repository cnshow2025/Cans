// 賓果：每人一張 5×5 的盤子，1 到 25 各一格。輪流喊號碼，大家一起劃掉，先連成 3 條線的人贏
export const SIZE = 5, GOAL = 3, LINES = [];
const five = [0, 1, 2, 3, 4];
for (const i of five) LINES.push(five.map(j => i * SIZE + j), five.map(j => j * SIZE + i));   // 橫、直
LINES.push(five.map(i => i * 6), five.map(i => i * 4 + 4));   // 兩條斜線

const hits = (board, called, line) => line.filter(c => called.includes(board[c])).length;
export const full = (board, called) => LINES.filter(l => hits(board, called, l) === SIZE);
export const count = (board, called) => full(board, called).length;
// 再喊一個號碼就會贏：把每個還沒喊的號碼試一次
export const reach = (board, called) => count(board, called) < GOAL && board.some(n => !called.includes(n) && count(board, [...called, n]) >= GOAL);
export function newBoard(random = Math.random) {
  const b = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = 24; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
// 每個號碼對自己多有用：越接近連成的線分數越高
const WORTH = [1, 2, 5, 17, 65];
export function advise(board, called) {
  return board.filter(n => !called.includes(n)).map(n => {
    const c = board.indexOf(n);
    return { n, score: LINES.reduce((s, l) => (l.includes(c) ? s + WORTH[hits(board, called, l)] : s), 0) };
  }).sort((a, b) => b.score - a.score);
}
// 電腦喊哪個號碼
export function auto(board, called, random = Math.random) {
  const a = advise(board, called), top = a.filter(x => x.score === a[0].score);
  return top[Math.floor(random() * top.length)].n;
}
