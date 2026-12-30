// 排行榜：存在這支手機裡，最多留 50 筆
const KEEP = 50;
const load = key => { try { const a = JSON.parse(localStorage.getItem(key)); return Array.isArray(a) ? a : []; } catch { return []; } };
const save = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)); } catch {} };
export function createRanks(key) {
  let list = load(key);
  const sort = () => list.sort((a, b) => b.score - a.score || a.id - b.id);   // 同分的，先打的在前面
  return {
    get list() { return list; },
    add(name, score, more = {}) {
      const e = { id: Math.max(0, ...list.map(x => x.id)) + 1, name, score, at: Date.now(), ...more };
      list.push(e); sort(); const place = this.place(e); if (list.length > KEEP) list.pop(); save(key, list);
      return { e, place };
    },
    rename(e, name) { e.name = name; save(key, list); },
    place: e => list.filter(x => x.score > e.score).length + 1,   // 同分同名次
  };
}
