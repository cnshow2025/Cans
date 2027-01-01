// 連線比賽的畫面和流程
import * as Net from './net.js';
import { createRoom } from './room.js';
import { $, store, tag, table } from './ui.js';

// 賓果這種輪流玩的攤位自己帶規則：game.makeRoom(changed) 建房間、game.max 最多幾人、game.extra() 加入時多傳的資料，g.receive(狀態) 自己畫牌局
// 氣墊球要即時傳位置：房間用 push(訊息) 直接傳給客人，客人收到後交給 g.frame(訊息)
// g：攤位提供的功能 { show, play(第幾回合, 已經出手幾次, { left: 剩幾秒, down: 已經得幾分 }), stop(), message, champion(), home }
// game：這個攤位的比賽 { prefix, title, invite, rounds: [{ name, total }], shots, roundMs, points, left(還剩幾次), waiting, late }
export function createOnline(g, game) {
  let link = null, isHost = false, S = null, room = null, sig = '', endsAt = 0, ticking = null, sent = '', wake = null, shownRound = -1;
  let token = store.get('token');
  if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); store.set('token', token); }
  const awake = async on => { try { if (on && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } else if (!on && wake) wake.release(); } catch {} };
  document.addEventListener('visibilitychange', () => { if (link && document.visibilityState === 'visible') awake(true); });

  // ===== 進房間之前 =====
  function open(code = '') {
    $('onlineName').value = store.get('myname') || '';
    $('roomInput').value = code;
    note('');
    busy(false);
    g.show('online');
  }
  function note(t) { $('onlineNote').textContent = t; $('onlineNote').hidden = !t; }
  function busy(on) { for (const id of ['hostBtn', 'joinBtn']) $(id).disabled = on; }
  const myName = () => { const n = $('onlineName').value.trim(); store.set('myname', n); return n; };

  function hostRoom() {
    const name = myName();
    isHost = true; room = null; S = null; sig = ''; shownRound = -1;
    const links = new Map();   // token → link
    const changed = () => queueMicrotask(tell), push = m => { for (const l of links.values()) l.send(m); }, r = game.makeRoom ? game.makeRoom(changed, push) : createRoom({ totals: game.rounds.map(l => l.total), shots: game.shots, roundMs: game.roundMs, points: game.points, changed });
    let gone = false;
    function tell() { if (gone) return; for (const [id, l] of links) l.send(r.view(id)); receive(r.view(token)); }
    const net = Net.host(game.prefix, {
      room(code, ok, full) { room = code; status(ok ? '' : full ? '1 到 9 號房都有人用，正在再試…' : '正在開房間…'); draw(true); },
      join(l) {
        let id = null;
        l.onMessage = m => {
          if (m.t === 'join') {
            if (m.token === token) return l.send({ t: 'bye', why: '這支手機就是房主，請回到原本的畫面' });
            if (m.v !== Net.VERSION) { l.send({ t: 'bye', why: '兩支手機的版本不同。請都把 App 完全關掉，再打開一次' }); status(`${String(m.name || '朋友').slice(0, 6)} 的版本不同，請兩支手機都重開 App`); return l.close(); }
            id = String(m.token).slice(0, 40);
            const old = links.get(id);
            links.set(id, l);
            if (old && old !== l) old.close();
            if (!r.join(id, m.name, m.extra)) { links.delete(id); id = null; l.send({ t: 'bye', why: '房間已經滿了（最多 ' + (game.max || 8) + ' 個人）' }); l.close(); }
          } else if (id && m.t === 'p') r.progress(id, m);
          else if (id && m.t === 'leave') { links.delete(id); r.leave(id); id = null; }
          else if (id && r.act) r.act(id, m);
        };
        l.onClose = () => { if (id && links.get(id) === l) { links.delete(id); r.offline(id); } };
      },
    });
    link = { send(m) { if (m.t === 'p') r.progress(token, m); else if (m.t === 'start') r.start(); else if (r.act) r.act(token, m); }, leave() { gone = true; r.stop(); net.leave(); } };
    awake(true);
    status('正在開房間…');
    r.join(token, name, game.extra && game.extra());
  }
  function joinRoom() {
    const code = $('roomInput').value.trim();
    if (!/^[1-9]$/.test(code)) { note('請輸入房號，1 到 9 的一個數字'); return; }
    const name = myName();
    isHost = false; room = code; S = null; sig = ''; shownRound = -1;
    note('連線中…'); busy(true);
    link = Net.guest(game.prefix, code, () => ({ t: 'join', token, name, extra: game.extra && game.extra(), v: Net.VERSION }), {
      message(m) { if (m.t === 'state') receive(m); else if (link && g.frame) g.frame(m); },
      status(t) { status(t || ''); },
      end(why) { close(); open(code); note(why); if (/版本/.test(why)) navigator.serviceWorker?.getRegistration().then(r => r && r.update()).catch(() => {}); },
    });
  }
  function status(t) { $('roomNote').textContent = t; $('roomNote').hidden = !t; $('lost').textContent = t; $('lost').hidden = !t || !S || S.phase === 'lobby' || isHost; }

  // ===== 房主送來的最新狀態 =====
  function receive(m) {
    if (!link) return;
    const was = S;
    S = m;
    if (g.receive) { if (m.phase === 'lobby' || m.seat < 0) { g.stop(); draw(); } else g.receive(m); return; }
    endsAt = m.left ? performance.now() + m.left : 0;
    const me = m.players[m.you];
    if (m.phase === 'play' && me && me.in) {
      if (!was || was.phase !== 'play' || shownRound !== m.round) {
        shownRound = m.round; sent = '';
        g.play(m.round, me.done ? game.shots : me.used, { left: m.left / 1000, down: me.down });
      } else if (sent && !me.done && sent !== `${m.round},${me.used},${me.down},${me.done}`) resend(me);
      strip();
    } else { if (was && was.phase === 'play') g.stop(); draw(); }
    clearInterval(ticking);
    ticking = setInterval(clock, 250);
    clock();
  }
  let mine = null;
  // 斷線時沒送到的進度，連回來後補送
  function resend(me) { if (mine && mine.round === S.round && (mine.used > me.used || mine.down > me.down || mine.done && !me.done)) link.send(mine); }
  function progress(used, down, done) {
    if (!link || !S || S.phase !== 'play') return;
    const k = `${S.round},${used},${down},${done}`;
    if (k === sent) return;
    sent = k;
    mine = { t: 'p', round: S.round, used, down, done };
    link.send(mine);
    if (done) g.message(game.waiting);
  }

  function clock() {
    if (!S) return;
    const s = Math.max(0, Math.ceil((endsAt - performance.now()) / 1000));
    if (S.phase === 'play') { $('clock').textContent = `剩 ${s} 秒`; $('clock').classList.toggle('hurry', s <= 10); }
    if (S.phase === 'rest') $('turnBtn').textContent = `${s} 秒後開始第 ${S.round + 2} 回合`;
  }
  // 牌子：比賽的時候，上面一排看得到每個人的成績
  function strip() {
    $('others').replaceChildren(...S.players.filter(p => p.in).map(p => {
      const e = tag('span', '');
      e.className = `${p === S.players[S.you] ? 'me' : ''}${p.done ? ' done' : ''}${p.online ? '' : ' off'}`;
      e.append(tag('i', p.name), tag('b', p.down), tag('small', p.online ? (p.done ? '完成' : game.left(game.shots - p.used)) : '斷線'));
      return e;
    }));
  }

  function draw(force) {
    if (!S) return;
    const m = S, me = m.players[m.you], k = JSON.stringify([m, room].map(x => (x === m ? { ...m, left: 0 } : x)));
    if (!force && k === sig) return;
    sig = k;
    if (m.phase === 'rest' || m.phase === 'over') {
      const over = m.phase === 'over', order = m.players.filter(p => p.in).sort((a, b) => b.score - a.score);
      table(order.map(p => ({ place: order.findIndex(x => x.score === p.score) + 1, name: p.name + (p.online ? '' : '（斷線）'), gain: over ? '' : `+${p.gain}`, score: p.score, now: p === me })));
      $('turn').classList.toggle('end', over);
      const top = order.filter(p => p.score === order[0].score).map(p => p.name);
      $('turnRound').textContent = over ? '比賽結束' : `第 ${m.round + 1} 回合結束，共 ${game.rounds.length} 回合`;
      $('turnTitle').textContent = !over ? `下一回合：${game.rounds[m.round + 1].name}` : top.length > 1 ? `${top.join('、')} 平手！` : `${top[0]} 贏了！`;
      $('turnBtn').disabled = !over || !isHost;
      if (over) { $('turnBtn').textContent = isHost ? '再比一場' : '等房主再開一場'; $('turnBtn').onclick = () => link.send({ t: 'start' }); }
      $('turnHome').textContent = '離開房間';
      const fresh = $('turn').dataset.at !== `${m.phase}${m.round}`;
      $('turn').dataset.at = `${m.phase}${m.round}`;
      g.show('turn');
      if (over && fresh) g.champion();
      return;
    }
    // 大廳；比賽中途進來的人也先在這裡等
    $('turn').dataset.at = '';
    const n = m.players.filter(p => p.online).length, late = m.phase !== 'lobby';
    $('roomTitle').textContent = room ? `房間 ${room}` : '正在開房間…';
    $('roomPeople').replaceChildren(...m.players.map((p, i) => { const e = tag('span', p.name); if (i === m.you) e.className = 'me'; return e; }));
    $('startBtn').hidden = !isHost;
    $('startBtn').disabled = n < 2;
    $('startBtn').textContent = n < 2 ? '等朋友加入' : `開始比賽（${n} 人）`;
    $('roomWait').hidden = isHost;
    $('roomWait').textContent = late ? game.late : '等房主按開始…';
    $('invite').hidden = !room || !isHost;
    if (room && isHost && $('qr').dataset.room !== String(room)) {
      const qr = window.qrcode(0, 'M');
      qr.addData(inviteUrl()); qr.make();
      $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true });
      $('qr').dataset.room = room;
    }
    g.show('room');
  }
  const inviteUrl = () => `${location.origin}${location.pathname}?room=${room}`;
  async function share() {
    const url = inviteUrl();
    try {
      if (navigator.share) await navigator.share({ title: game.title, text: `${game.invite}，房號 ${room}`, url });
      else { await navigator.clipboard.writeText(url); status('連結複製好了，貼給朋友就可以'); }
    } catch {}
  }
  function close() {
    if (!link) return;
    const l = link;
    link = null; S = null; sig = ''; mine = null;
    clearInterval(ticking);
    $('turnBtn').disabled = false; $('turnHome').textContent = '回首頁'; $('turn').dataset.at = ''; $('lost').hidden = true; $('qr').dataset.room = '';
    awake(false);
    g.stop();
    l.leave();
  }
  function leave() { if (link && !isHost) link.send({ t: 'leave' }); const l = link; if (l && !isHost) { const f = l.leave; l.leave = () => setTimeout(f, 250); } close(); g.home(); }

  $('hostBtn').onclick = hostRoom;
  $('joinBtn').onclick = joinRoom;
  $('startBtn').onclick = () => link && link.send({ t: 'start' });
  $('shareBtn').onclick = share;
  $('roomLeave').onclick = leave;
  $('roomInput').oninput = () => { $('roomInput').value = $('roomInput').value.replace(/[^1-9]/g, '').slice(-1); };
  $('onlineHome').onclick = () => { close(); g.home(); };
  return { open, leave, progress, send(m) { if (link) link.send(m); }, get on() { return !!link; }, get host() { return isHost; },
    // 這一回合其他人裡面最高的
    get rival() { return S ? Math.max(0, ...S.players.filter((p, i) => p.in && i !== S.you).map(p => p.down)) : 0; } };
}
