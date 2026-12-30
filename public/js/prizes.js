// 全園的獎品：每個攤位有哪些、這支手機收集到哪些
import { LEVELS } from './levels.js';

const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
export const TIERS = ['', '小獎', '中獎', '大獎', '特大獎'];
export const tierOf = (lines, held) => (held === 9 ? 4 : Math.min(3, lines));
export const ROLL = [[], ['lollipop', 'ball', 'windmill'], ['duck', 'train', 'robot'], ['rocket', 'crown', 'castle'], ['trophy']];

export function rollGot() {
  const got = read('roll-prizes');
  // 還沒有獎品收藏的時候就連過線的人，補一個那時候該得的
  if (!Object.keys(got).length) { let best = 0; try { best = Number(localStorage.getItem('roll-best')) || 0; } catch {} const t = tierOf(Math.floor(best / 10), best % 10); if (t && t < 4 || best >= 80) return winRoll(t).got; }
  return got;
}
// 得到一個 tier 等級的獎品：先給還沒有的
export function winRoll(tier) {
  const got = read('roll-prizes'), pool = ROLL[tier], fresh = pool.filter(k => !got[k]), from = fresh.length ? fresh : pool, kind = from[Math.floor(Math.random() * from.length)];
  got[kind] = (got[kind] || 0) + 1;
  try { localStorage.setItem('roll-prizes', JSON.stringify(got)); } catch {}
  return { kind, count: got[kind], got };
}
const SIZE = ['', '超大', '大', '小'];
export function allPrizes() {
  const cans = read('cans-best'), roll = rollGot();
  return [
    { booth: '沙包丟罐子', list: LEVELS.map((l, i) => ({ kind: l.prize, has: !!cans[i], note: cans[i] ? `${SIZE[cans[i]]}隻` : `第 ${i + 1} 關`, from: `第 ${i + 1} 關「${l.name}」的獎品`, size: [0, 1, 0.85, 0.7][cans[i] || 0] })) },
    { booth: '九宮格滾球', list: ROLL.flatMap((ks, t) => ks.map(k => ({ kind: k, has: !!roll[k], note: roll[k] > 1 ? `${roll[k]} 個` : TIERS[t], from: `九宮格滾球的${TIERS[t]}`, size: 0.85 }))) },
  ];
}
