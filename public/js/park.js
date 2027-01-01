// 園區入口：畫摩天輪、顯示各攤位的紀錄
import { allPrizes } from './prizes.js';
import { autoUpdate, goTo } from './pwa.js';

const $ = id => document.getElementById(id);
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
// 以前丟罐子的邀請連結是首頁加房號，直接帶過去
if (new URLSearchParams(location.search).has('room')) location.replace(`cans.html${location.search}`);

const COLORS = ['#d8432f', '#f0b429', '#2f9a8a', '#5b8fc9', '#e88fa6', '#7a5bc0'];
let wheel = '<g fill="none" stroke="#b9a5ec" stroke-width="4"><circle cx="200" cy="235" r="112"/><circle cx="200" cy="235" r="98" stroke-width="2"/></g>', cars = '';
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 6, x = 200 + Math.cos(a) * 112, y = 235 + Math.sin(a) * 112;
  wheel += `<path d="M200 235L${x} ${y}" stroke="#8f7cc8" stroke-width="2"/>`;
  cars += `<g transform="translate(${x} ${y})"><g class="car"><path d="M-11 5h22v9q0 9-11 9t-11-9z" fill="${COLORS[i % 6]}"/><path d="M-12 5q12-10 24 0z" fill="#fff1d6"/></g><circle r="3.500" fill="#ffe9ae"/></g>`;
}
$('wheel').innerHTML = wheel + cars;
$('stars').innerHTML = Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 137) % 1100 - 350}" cy="${(i * 71) % 220 - 60}" r="${0.7 + (i % 3) * 0.5}" opacity="${0.4 + (i % 4) * 0.15}"/>`).join('');

const [cans, roll, hoop, air] = allPrizes().map(b => ({ got: b.list.filter(p => p.has).length, all: b.list.length }));
if (cans.got) $('cansBest').textContent = `獎品 ${cans.got}／${cans.all}`;
$('cabinetLink').textContent = `獎品櫃 ${cans.got + roll.got + hoop.got + air.got}／${cans.all + roll.all + hoop.all + air.all}`;
const best = Number(get('roll-best'));
if (get('roll-best') !== null) $('rollBest').textContent = best >= 10 ? `最佳：連 ${Math.floor(best / 10)} 條線` : `最佳：留住 ${best} 顆`;

if (Number(get('hoop-best'))) $('hoopBest').textContent = `最高 ${get('hoop-best')} 分${Number(get('hoop-stage')) ? `，過了 ${get('hoop-stage')} 關` : ''}`;

document.querySelectorAll('a[href]').forEach(a => { a.onclick = e => { e.preventDefault(); goTo(a.getAttribute('href')); }; });
if (Number(get('marble-stage'))) $('marbleBest').textContent = `最多過 ${get('marble-stage')} 關`;
if (Number(get('air-stage'))) $('airBest').textContent = `闖關過了 ${get('air-stage')} 關`;
else try { const w = JSON.parse(get('air-wins')) || {}, k = ['hard', 'normal', 'easy'].find(x => w[x]); if (k) $('airBest').textContent = `贏過${{ hard: '高手', normal: '普通', easy: '簡單' }[k]}電腦 ${w[k]} 次`; } catch {}
if (Number(get('bingo-wins'))) $('bingoBest').textContent = `贏過 ${get('bingo-wins')} 局`;

// 結束遊戲：瀏覽器不一定准網頁關掉自己，關不掉就說明怎麼關
$('quitBtn').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  window.close();
  setTimeout(() => { if (!window.closed && document.visibilityState === 'visible') $('quitBtn').textContent = '這裡關不掉，請直接滑掉 App'; }, 500);
};
autoUpdate();
