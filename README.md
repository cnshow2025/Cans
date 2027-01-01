# 歡樂遊樂園

手機上的遊樂園，一個攤位一種遊戲。

線上版：https://cnshow2025.github.io/Cans/ （可以安裝成 App，沒有網路也能玩）

## 攤位

**沙包丟罐子**（`cans.html`）：手指往前滑丟沙包，三個沙包內把罐子全部打下架子就得獎。

- 十個關卡：遠近不同、有鐵罐、有會左右移動的架子，過關才開下一關
- 每關一隻不同的娃娃，用越少沙包越大隻，收在獎品櫃
- 手機連線比賽：2～8 人各用自己的手機，用房號或 QR code 加入，大家同時丟，三回合比總分
- 輪流比賽：2～4 人同一支手機輪流丟

**九宮格滾球**（`roll.html`）：把球滾上斜的檯子，掉進洞裡又沒跳出來就留住。九顆球，三顆連成一線就得獎。

- 十種玩具獎品，依連線數分小獎、中獎、大獎、特大獎
- 手機連線比賽（2～8 人）和輪流比賽（2～4 人）：兩回合，第二回合分數加倍

**夜市投籃機**（`hoop.html`）：投 10 元（遊戲裡的假錢），限時投籃，最後 10 秒是三分球，分數累積到標準就過關，一共三關。

**獎品櫃**（`cabinet.html`）：全園共用，紀錄只存在這支手機。

## 檔案

- `public/index.html`、`js/park.js`：園區入口
- `public/js/roll-physics.js`：滾球的物理（自己寫的，不用 Rapier）；`TABLE`、`HOLE`、`SPEED` 可以調手感
- `public/js/roll-scene.js`、`roll.js`：滾球檯的畫面和流程
- `public/js/hoop-physics.js`、`hoop-scene.js`（霓虹燈和機台）、`hoop-screen.js`（大螢幕動畫）、`hoop.js`：投籃機；`STAGES` 是每一關的時間、過關分數和籃框移動，`POWER`、`ANGLE` 調手感
- `public/js/ui.js`、`turns.js`、`online.js`、`room.js`、`net.js`：各攤位共用的比賽設定、輪流比賽、連線比賽
- `public/js/prizes.js`、`toys.js`、`plush.js`、`cabinet.js`：獎品和獎品櫃
- `public/js/party.js`：得獎的娃娃和彩帶；`pwa.js`：離線和自動更新
- `public/js/physics.js`：罐子、架子、沙包的物理，力道和拋物線
- `public/js/swipe.js`：手指滑動換算成力道和方向
- `public/js/levels.js`：十個關卡和比賽的三回合
- `public/js/scene.js`：攤位的 3D 畫面、彩帶
- `public/js/plush.js`：十種娃娃
- `public/js/sound.js`：音效（程式合成）
- `public/js/main.js`：遊戲流程、選單、比賽
- `public/js/net.js`：手機互連（PeerJS／WebRTC），房主的手機當中心
- `public/js/room.js`：連線比賽的規則和計分，在房主的手機裡跑
- `public/js/online.js`：連線比賽的畫面
- `public/vendor/`：three.js（MIT）、Rapier 物理引擎（Apache-2.0）、PeerJS（MIT）、qrcode-generator（MIT）

## 調手感

- `swipe.js` 的 `SPEED`：手指滑多快算最輕、最重
- `physics.js` 的 `POWER`：沙包最慢、最快的速度和丟出去的角度
- `physics.js` 的 `CAN.mass`、`BAG.mass`：罐子和沙包多重

## 測試與上線

`npm test`；commit 之後執行 `sh scripts/deploy.sh`，會把 `public/` 推到 `gh-pages` 分支。

## 投籃機的比賽、獎品和排行榜

- 排行榜（資料 `js/ranks.js`，畫面 `js/board.js`，三個攤位共用）存在各自的手機裡，最多 50 筆；自己玩的成績才會記進去。丟罐子算「這一趟」：每一關取最好的一次，加起來。
- 獎品照過關數給：小獎、中獎、大獎，三關全破又到 220 分給特大獎（`js/prizes.js`）。
- 輪流比賽和手機連線比賽是兩回合，每回合 40 秒（`js/hoop-physics.js` 的 `MATCH`）。

## 賓果

- 從撲克牌 App 搬過來的攤位。每人一張 5×5 的盤子，輪流喊號碼，先連成 3 條線的贏，贏的人得 3 分，其他人連幾條得幾分。
- `js/bingo-rules.js` 是規則和電腦的喊法；`js/bingo-room.js` 是牌局（座位、輪流、計時、斷線、暫停），在房主的手機裡跑；`js/bingo.js` 是畫面；`js/faces.js` 是人頭。
- 可以和三個電腦玩，也可以 2 到 4 支手機連線，不滿四個由電腦補。別人的盤子不會傳出去。

## 氣墊球

- `air-physics.js`：飛盤、推盤、球門的物理，還有電腦對手（`LEVELS` 調三種程度）。`test/air.test.js` 會讓電腦互打，確認高手比普通強、普通比簡單強。
- `air-scene.js`：立體檯子和四種檯面（海浪、迷宮、復古、未來）。`air.js`：流程，闖關賽（連打五個對手，有獎品和排行榜）、練習、同機對打、兩支手機連線。
- 連線：`air-room.js` 在房主手機裡管比分和發球；`air-net.js` 同步飛盤，飛盤在誰的半場就由誰的手機算，所以自己打到的瞬間不會延遲。
- 先得 7 分贏。有人先得 3 分，或 50 秒沒有多球，就開始「多球時間」。

## 夜市彈珠檯

機台有四種造型：招財貓、古早味木檯、昭和柏青哥、霓虹未來。首頁按「換機台」切換，會記住。只有外觀和聲音不同，釘子位置和倍數都一樣。造型寫在 `marble-scene.js`（機身）和 `marble-art.js`（圖案）。

- 投 10 元得 10 顆珠子。按「開始」決定亮哪幾道，往下拉再放開，把珠子彈上去；掉進亮燈的道就贏珠子。每一關要贏滿一定的顆數，珠子用完就結束。
- `js/marble-physics.js`：檯面、釘子的排法、關卡和倍數（`levelOf`）。力道 0～1 大致對應從右到左的落點，釘子帶來左右一兩道的運氣。
- `js/marble-scene.js` 是立體機台，`js/marble-art.js` 是圖案和燈箱，`js/marble.js` 是流程。
- 加碼：按「開始」前可以決定一次打幾顆，沒有上限，可以全押，中了乘幾倍。橡膠釘的位置是程式搜尋出來的，讓珠子至少先撞兩根釘子；改排法後要跑 `npm test` 確認。
