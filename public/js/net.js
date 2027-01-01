// 手機互連：房主的手機當中心，朋友用房號（1～9）直接連過來，資料不經過伺服器
export const VERSION = '__VERSION__';   // 上線時由 scripts/deploy.sh 換掉
const BEAT = 4000, LOST = 13000;   // 每 4 秒互相報到，13 秒沒消息就當作斷線
const options = () => ({ debug: 0, ...(window.CANS_PEER || {}) });

// 網路塞住的時候，氣墊球的即時畫面（t 是 f）可以少傳幾張，才不會越積越慢
const jam = (c, m) => m.t === 'f' && c.dataChannel && c.dataChannel.bufferedAmount > 6000;

// cb：{ room(房號, 連上了沒, 1～9 是不是都有人用), join(link) }
// link：{ send, close, onMessage, onClose }，由上層填 onMessage 和 onClose
// prefix：每個攤位的房號分開，不會連到別的遊戲
export function host(prefix, cb) {
  let room = 1, peer = null, stopped = false, mine = false, tried = 0, lastBeat = Date.now();
  const links = new Set();
  function drop(l) { if (l.dead) return; l.dead = true; links.delete(l); try { l.c.close(); } catch {} if (!stopped) l.onClose(); }
  function accept(c) {
    const l = { c, last: Date.now(), dead: false, onMessage() {}, onClose() {}, send(m) { try { if (!l.dead && c.open && !jam(c, m)) c.send(m); } catch { drop(l); } }, close() { setTimeout(() => drop(l), 300); } };
    c.on('open', () => links.add(l));
    c.on('data', m => { l.last = Date.now(); if (stopped || !m) return; if (m.t === 'ping') l.send({ t: 'pong' }); else l.onMessage(m); });
    c.on('close', () => drop(l));
    c.on('error', () => drop(l));
    cb.join(l);
  }
  (function open() {
    if (stopped) return;
    const p = peer = new window.Peer(prefix + room, options());
    p.on('open', () => { mine = true; tried = 0; cb.room(room, true, false); });
    p.on('connection', accept);
    p.on('error', e => { if (e.type === 'unavailable-id' && !mine) { room = room % 9 + 1; tried++; } });   // 房號有人用，換下一個
    // 和配對服務斷線不影響已經連上的朋友，只是新的人暫時進不來
    p.on('disconnected', () => { if (stopped) return; cb.room(mine ? room : null, false, false); setTimeout(() => { if (!stopped && !p.destroyed && p.disconnected) p.reconnect(); }, 3000); });
    p.on('close', () => { if (p === peer && !stopped) { cb.room(mine ? room : null, false, tried >= 9); setTimeout(open, tried % 9 ? 150 : 3000); } });
  })();
  const beat = setInterval(() => {
    const now = Date.now(), slept = now - lastBeat > BEAT * 2;   // 剛從背景回來：先給大家時間報到
    lastBeat = now;
    for (const l of [...links]) { if (slept) l.last = now; else if (now - l.last > LOST) drop(l); }
  }, BEAT);
  return { leave() { for (const l of links) l.send({ t: 'bye' }); stopped = true; clearInterval(beat); const p = peer; setTimeout(() => p.destroy(), 400); } };
}

// cb：{ message(訊息), status(文字或 null), end(原因) }
export function guest(prefix, room, hello, cb) {
  let peer = null, conn = null, last = 0, ever = false, stopped = false, started = 0, retry = null;
  const end = why => { if (!stopped) { leave(); cb.end(why); } };
  function again() { if (stopped || retry) return; conn = null; if (ever) cb.status('連線中斷，正在重新連線…'); retry = setTimeout(open, ever ? 1500 : 800); }
  function open() {
    retry = null;
    if (peer) peer.destroy();
    started = Date.now();
    const p = peer = new window.Peer(options());
    p.on('open', () => {
      const c = conn = p.connect(prefix + room, { reliable: true, serialization: 'json' });
      c.on('open', () => { if (c === conn) { last = Date.now(); c.send(hello()); } });
      c.on('data', m => {
        if (c !== conn || stopped) return;
        last = Date.now();
        if (m.t === 'pong') return;
        if (m.t === 'bye') return end(m.why || '房主關閉了房間');
        ever = true;
        cb.status(null);
        cb.message(m);
      });
      c.on('close', () => { if (c === conn) again(); });
    });
    p.on('error', e => {
      if (p !== peer || (last && Date.now() - last < BEAT)) return;
      if (e.type === 'peer-unavailable' && !ever) return end(`找不到房間 ${room}，請確認房號，並請房主開著 App`);
      if (!ever && e.type === 'network') return end('連不上配對服務，請確認手機可以上網');
      again();
    });
  }
  const born = Date.now(), beat = setInterval(() => {
    const now = Date.now();
    if (conn && conn.open && last) { if (now - last > LOST) again(); else conn.send({ t: 'ping' }); }
    else if (ever) { if (!retry && now - started > 20000) again(); }
    else if (now - born > 26000) end('連不上房主的手機。請大家改連同一個 Wi-Fi 或熱點再試一次');
    else if (!retry && now - started > 7000) again();   // 偶爾第一次會卡住，重新連一次就好
  }, BEAT);
  function leave() { stopped = true; clearInterval(beat); clearTimeout(retry); if (peer) peer.destroy(); }
  open();
  return { send(m) { if (conn && conn.open && !jam(conn, m)) conn.send(m); }, leave };
}
