// 全園的獎品：每個攤位有哪些、這支手機收集到哪些
import { LEVELS } from './levels.js';

const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
export const TIERS = ['', '小獎', '中獎', '大獎', '特大獎'];
export const tierOf = (lines, held) => (held === 9 ? 4 : Math.min(3, lines));
export const ROLL = [[], ['lollipop', 'ball', 'windmill'], ['duck', 'train', 'robot'], ['rocket', 'crown', 'castle'], ['trophy']];

export const HOOP = [[], ['boba', 'tanghulu', 'goldfish'], ['gacha', 'boombox', 'lantern'], ['skateboard', 'guitar', 'minihoop'], ['goldball']];
export const HOOP_TOP = 220;   // 三關全破又到這個分數，得特大獎

export const AIR = [[], ['puck', 'soda', 'shades'], ['mallet', 'headphone', 'surfboard'], ['ufo', 'neonstar', 'minitable'], ['goldmallet']];
export const airTier = cleared => [0, 1, 1, 2, 3, 4][cleared];   // 過幾關，得哪一級的獎品

const best = k => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
// 得到一個 tier 等級的獎品：先給還沒有的
function win(key, pools, tier) {
  const got = read(key), pool = pools[tier], fresh = pool.filter(k => !got[k]), from = fresh.length ? fresh : pool, kind = from[Math.floor(Math.random() * from.length)];
  got[kind] = (got[kind] || 0) + 1;
  try { localStorage.setItem(key, JSON.stringify(got)); } catch {}
  return { kind, count: got[kind], got };
}
export const winRoll = tier => win('roll-prizes', ROLL, tier);
export const winHoop = tier => win('hoop-prizes', HOOP, tier);
export const winAir = tier => win('air-prizes', AIR, tier);
// 還沒有獎品收藏的時候就玩出成績的人，補一個那時候該得的
export function rollGot() {
  const got = read('roll-prizes'), b = best('roll-best'), t = tierOf(Math.floor(b / 10), b % 10);
  return !Object.keys(got).length && t ? winRoll(t).got : got;
}
export function hoopGot() {
  const got = read('hoop-prizes'), t = Math.min(3, best('hoop-stage'));
  return !Object.keys(got).length && t ? winHoop(t).got : got;
}
const SIZE = ['', '超大', '大', '小'];
export function allPrizes() {
  const cans = read('cans-best'), roll = rollGot(), hoop = hoopGot(), toys = (booth, pools, got) => ({ booth, list: pools.flatMap((ks, t) => ks.map(k => ({ kind: k, has: !!got[k], note: got[k] > 1 ? `${got[k]} 個` : TIERS[t], from: `${booth}的${TIERS[t]}`, size: 0.85 }))) });
  return [
    { booth: '沙包丟罐子', list: LEVELS.map((l, i) => ({ kind: l.prize, has: !!cans[i], note: cans[i] ? `${SIZE[cans[i]]}隻` : `第 ${i + 1} 關`, from: `第 ${i + 1} 關「${l.name}」的獎品`, size: [0, 1, 0.85, 0.7][cans[i] || 0] })) },
    toys('九宮格滾球', ROLL, roll),
    toys('夜市投籃機', HOOP, hoop),
    toys('氣墊球', AIR, read('air-prizes')),
  ];
}
