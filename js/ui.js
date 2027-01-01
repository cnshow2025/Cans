// 每個攤位共用的畫面零件：比賽設定、房間、名次表、離開前的確認
export const $ = id => document.getElementById(id);
export const store = { get(k) { try { return localStorage.getItem('cans-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('cans-' + k, v); } catch {} } };
export const tag = (name, text) => { const e = document.createElement(name); e.textContent = text; return e; };
export function button(html, fn) { const b = document.createElement('button'); b.append(...html); b.onclick = fn; return b; }
export const screens = (...all) => (...ids) => { for (const id of all) $(id).hidden = !ids.includes(id); };

// matchText、onlineText：這個攤位的比賽說明
export function addSheets({ matchText, onlineText }) {
  $('loading').insertAdjacentHTML('beforebegin', `
<div id="live" hidden><div id="others"></div><b id="clock"></b></div>
<p id="lost" role="status" hidden></p>
<section id="setup" class="screen sheet" hidden>
  <h2>輪流比賽</h2>
  <p>${matchText}</p>
  <div id="count" role="group" aria-label="幾個人玩"></div>
  <div id="names"></div>
  <button id="goMatch" class="gold">開始比賽</button>
  <button class="toHome">回首頁</button>
</section>
<section id="online" class="screen sheet" hidden>
  <h2>手機連線比賽</h2>
  <p>${onlineText}</p>
  <label for="onlineName">你的名字</label>
  <input id="onlineName" maxlength="6" placeholder="最多 6 個字" autocomplete="off">
  <button id="hostBtn" class="gold">開房間</button>
  <div class="pair"><input id="roomInput" inputmode="numeric" maxlength="2" placeholder="房號（1～9）" aria-label="朋友的房號" autocomplete="off"><button id="joinBtn">加入</button></div>
  <p id="onlineNote" class="note" role="status" hidden></p>
  <button id="onlineHome">回首頁</button>
</section>
<section id="room" class="screen sheet" hidden>
  <h2 id="roomTitle"></h2>
  <div id="invite"><div id="qr"></div><div><p>朋友掃 QR code，或到同一個攤位的「手機連線比賽」輸入房號。大家連同一個 Wi-Fi 最穩。</p><button id="shareBtn">傳連結給朋友</button></div></div>
  <div id="roomPeople"></div>
  <p id="roomNote" class="note" role="status" hidden></p>
  <p id="roomWait"></p>
  <button id="startBtn" class="gold"></button>
  <button id="roomLeave">離開房間</button>
</section>
<section id="turn" class="screen sheet" hidden>
  <p id="turnRound"></p>
  <h2 id="turnTitle"></h2>
  <ol id="table" class="table"></ol>
  <button id="turnBtn" class="gold"></button>
  <button id="turnHome" class="toHome">回首頁</button>
</section>
<dialog id="ask">
  <p id="askText"></p>
  <div><button id="askNo" class="gold"></button><button id="askYes">離開</button></div>
</dialog>`);
}

export function table(rows) {
  $('table').replaceChildren(...rows.map(r => {
    const li = document.createElement('li');
    if (r.now) li.className = 'now';
    li.append(tag('strong', r.place), tag('span', r.name), tag('em', r.gain), tag('b', `${r.score} 分`));
    return li;
  }));
}

// menu：自己玩的時候按「離開」要回哪裡；home：回攤位首頁
export function wireLeave({ online, turns, home, menu }) {
  const ask = (text, stay) => { $('askText').textContent = text; $('askNo').textContent = stay; $('ask').showModal(); };
  const askMatch = () => ask('比賽還沒結束，要離開嗎？分數不會保留。', '繼續比賽');
  const askRoom = () => ask(online.host ? '你是房主，離開後房間就會關掉。要離開嗎？' : '要離開房間嗎？', '留下來');
  $('leaveBtn').onclick = () => { if (online.on) askRoom(); else if (turns.busy) askMatch(); else if (turns.on) turns.setup(); else menu(); };
  $('askNo').onclick = () => $('ask').close();
  $('askYes').onclick = () => { $('ask').close(); if (online.on) online.leave(); else home(); };
  document.querySelectorAll('.toHome').forEach(b => { b.onclick = () => { if (online.on) askRoom(); else if (b.id === 'turnHome' && turns.busy) askMatch(); else home(); }; });
}

export function wireSound(Snd) {
  let on = store.get('sound') !== 'off';
  const draw = () => { $('soundBtn').textContent = on ? '聲音 開' : '聲音 關'; $('soundBtn').setAttribute('aria-pressed', on); Snd.setOn(on); };
  $('soundBtn').onclick = () => { on = !on; store.set('sound', on ? 'on' : 'off'); draw(); Snd.wake(); };
  draw();
}

// 掃 QR code 或點連結進來：把房號拿出來，網址清乾淨
export function invited() {
  const code = new URLSearchParams(location.search).get('room');
  if (code === null) return null;
  history.replaceState(null, '', location.pathname);
  return /^[1-9]$/.test(code) ? code : '';
}
