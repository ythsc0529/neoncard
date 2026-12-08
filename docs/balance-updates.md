# 玩家版本調整紀錄

玩家可從大廳頂部或底部「版本調整紀錄」進入 `balance.html`。頁面不需登入，支援版本、分類、角色新舊名稱與變更內容搜尋；網址保留篩選條件。

每次有平衡更新時，在 `js/data/balanceUpdates.js` 的 `BALANCE_UPDATES` 最前方加入該版資料，保留已發布版本。每位角色用穩定 ID，分類為 `buff`、`nerf`、`adjustment` 或 `rename`，`changes` 寫清楚舊值與新值；混合增削或機制重做歸平衡調整。更名時填 `previousName`，方便玩家以舊名搜尋。

大廳公告只讀取與 `APP_VERSION` 相符的紀錄。首次進入完成登入與引導的大廳會顯示摘要；關閉或查看完整頁後，以 `neoncard:lastSeenBalanceVersion` 保存已讀版本。後續仍能隨時從大廳查看。更新版本時同步大廳入口文案、四處版本資訊與資源快取參數。

發行時由根目錄同步至 www／Android。Windows feed 的 `StudioLauncher/scripts/build-game.cjs` 白名單必須包含 `balance.html`；未來新增頁面也須確認所有發布管道可開啟。

驗證：執行 `tests/balance-journal.test.js` 與受影響戰鬥回歸；以 4175 本機預覽檢查手機、桌面、首次公告、關閉已讀、分類、舊名搜尋及空結果。
