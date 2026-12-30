// 排行榜的畫面，三個攤位共用。資料在 ranks.js
import { $, store, tag } from './ui.js';
import { createRanks } from './ranks.js';

const day = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
// key：存在哪裡；who：「這次是誰投的？」；again：再玩一次的按鈕；empty：還沒有成績時寫什麼；detail(e)：每一列名字後面的小字
// 要在 screens() 之前呼叫，畫面的 id 是 ranks
export function createBoard({ key, who, again, empty, detail, onAgain, onHome }) {
  $('loading').insertAdjacentHTML('beforebegin', `
<section id="ranks" class="screen sheet" hidden>
  <h2 id="rankTitle"></h2>
  <p id="rankNote"></p>
  <label id="whoRow" for="who">${who}<input id="who" maxlength="6" placeholder="打上名字" autocomplete="off"></label>
  <ol id="rankList" class="table"></ol>
  <button id="rankAgain" class="gold">${again}</button>
  <button id="rankHome">回首頁</button>
</section>`);
  $('rankAgain').onclick = onAgain; $('rankHome').onclick = onHome;
  const ranks = createRanks(key), myname = () => store.get('myname') || '我';
  return {
    ranks,
    // 記一筆成績，回傳 { e, place, record: 是不是破了紀錄 }；0 分不記
    add(score, more) {
      if (!(score > 0)) return null;
      const top = ranks.list.length ? ranks.list[0].score : Infinity;
      return { ...ranks.add(myname(), score, more), record: score > top };
    },
    // rank：剛剛記的那一筆（沒有就只看榜）；extra：後面多寫的話
    fill(rank = null, extra = '') {
      const mine = rank && rank.e, place = mine && ranks.place(mine), above = mine && ranks.list.filter(x => x.score > mine.score).at(-1);
      $('rankTitle').textContent = mine ? `你排第 ${place} 名` : '排行榜';
      $('rankNote').textContent = !ranks.list.length ? empty : !mine ? '這支手機的最高分' : `這次 ${mine.score} 分${rank.record ? '，破最高分紀錄！' : above ? `，再多 ${above.score - mine.score + 1} 分就贏過第 ${ranks.place(above)} 名` : ''}${extra ? `${rank.record ? '' : '。'}${extra}` : ''}`;
      $('whoRow').hidden = !mine;
      const top = ranks.list.slice(0, 10), rows = mine && !top.includes(mine) ? [...top.slice(0, 9), mine] : top;
      const draw = () => $('rankList').replaceChildren(...rows.map((e, i) => {
        const li = document.createElement('li'); if (e === mine) li.className = 'now'; if (i === 9 && !top.includes(e)) li.classList.add('gap');
        li.append(tag('strong', ranks.place(e)), tag('span', e.name), tag('em', detail(e) || day(e.at)), tag('b', `${e.score} 分`)); return li;
      }));
      draw();
      if (mine) { $('who').value = mine.name === '我' ? '' : mine.name; $('who').oninput = () => { const name = $('who').value.trim(); ranks.rename(mine, name || '我'); store.set('myname', name); draw(); }; }
    },
  };
}
