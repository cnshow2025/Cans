// 輪流比賽：同一支手機，2～4 個人輪流玩
import { $, store, tag, button, table } from './ui.js';

// g：{ show, rounds: [{ name }], play(第幾回合), idle(), champion(), wake() }
export function createTurns(g) {
  let people = Math.min(4, Math.max(2, Number(store.get('people')) || 2)), names = [], m = null, playing = false, touched = false;
  try { names = JSON.parse(store.get('names')) || []; } catch {}
  function keep() { [...$('names').children].forEach((e, i) => { names[i] = e.value.trim(); }); store.set('names', JSON.stringify(names)); }
  function setup() {
    m = null; playing = false;
    g.idle();
    $('count').replaceChildren(...[2, 3, 4].map(n => {
      const b = button([`${n} 人`], () => { keep(); people = n; store.set('people', n); setup(); });
      b.setAttribute('aria-pressed', n === people);
      return b;
    }));
    $('names').replaceChildren(...Array.from({ length: people }, (_, i) => {
      const e = document.createElement('input');
      e.maxLength = 6; e.placeholder = `玩家 ${i + 1}`; e.value = names[i] || ''; e.setAttribute('aria-label', `玩家 ${i + 1} 的名字`);
      return e;
    }));
    g.show('setup');
  }
  function start() {
    m = { names: Array.from({ length: people }, (_, i) => names[i] || `玩家 ${i + 1}`), score: Array(people).fill(0), gain: Array(people).fill(null), round: 0, who: 0 };
    touched = false;
    draw();
  }
  // 一個人玩完了。said：這次的成績，例如「掉了 3 罐」
  function done(points, said) {
    m.score[m.who] += points;
    m.gain[m.who] = points;
    const text = `${m.names[m.who]} ${said}，得 ${points} 分`;
    if (++m.who === people) { m.who = 0; m.round++; }
    draw(text);
  }
  function draw(said = '') {
    playing = false;
    g.idle();
    const over = m.round === g.rounds.length, order = m.names.map((_, i) => i);
    if (over) order.sort((a, b) => m.score[b] - m.score[a]);
    table(order.map(i => ({ place: over ? order.findIndex(x => m.score[x] === m.score[i]) + 1 : i + 1, name: m.names[i], gain: !over && m.gain[i] !== null ? `+${m.gain[i]}` : '', score: m.score[i], now: !over && i === m.who })));
    $('turn').classList.toggle('end', over);
    if (over) {
      const top = order.filter(i => m.score[i] === m.score[order[0]]).map(i => m.names[i]);
      $('turnRound').textContent = said;
      $('turnTitle').textContent = top.length > 1 ? `${top.join('、')} 平手！` : `${top[0]} 贏了！`;
      $('turnBtn').textContent = '再比一場';
      $('turnBtn').onclick = () => { g.wake(); start(); };
      g.champion();
    } else {
      if (m.who === 0) m.gain.fill(null);
      $('turnRound').textContent = said || `第 ${m.round + 1} 回合，共 ${g.rounds.length} 回合`;
      $('turnTitle').textContent = `輪到 ${m.names[m.who]}`;
      $('turnBtn').textContent = `第 ${m.round + 1} 回合：${g.rounds[m.round].name}`;
      $('turnBtn').onclick = () => { g.wake(); playing = true; g.play(m.round); };
    }
    g.show('turn');
  }
  $('goMatch').onclick = () => { g.wake(); keep(); start(); };
  return {
    setup, done,
    stop() { m = null; playing = false; },
    touch() { touched = true; },   // 有人出手了，之後離開要先問
    get on() { return !!m; }, get playing() { return playing; }, get name() { return m ? m.names[m.who] : ''; }, get round() { return m ? m.round : 0; },
    get busy() { return !!m && m.round < g.rounds.length && (m.round > 0 || m.who > 0 || touched); },
  };
}
