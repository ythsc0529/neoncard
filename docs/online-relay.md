# 免費連線中繼

好友與真人匹配都由 `NetworkManager` 使用 PeerJS / WebRTC 傳送資料。兩端先嘗試直接連線，無法直接連通時可使用 ExpressTURN Free 的 UDP / TCP 3478 中繼；不使用付費 Premium 或需要綁卡的 Cloudflare 服務。

## 帳號設定

ExpressTURN Dashboard 必須顯示 **Free mode**，伺服器為 `free.expressturn.com:3478`。不要按 Purchase、Upgrade 或 Refresh Credentials；重新產生憑證會使原來的設定失效。

在原遊戲的 Netlify 專案 `uptocard` 設定：

| 環境變數 | 內容 | Scope |
|---|---|---|
| `EXPRESSTURN_USERNAME` | Dashboard 的 TURN Username | Functions |
| `EXPRESSTURN_PASSWORD` | Dashboard 的 TURN Password | Functions |

兩項標示為 secret，正式環境使用 production context。免費 Netlify 帳號不能單獨選 Functions scope 時，保留 secret 預設的 Builds / Functions / Runtime 即可，不要為此升級。不能放進 HTML、瀏覽器設定、`www/`、Android assets、Git、測試報告或指南。修改環境變數後需重新部署 Function 才會生效。

`POST /.netlify/functions/turn-credentials` 驗證 Firebase 登入 token 的簽章、專案及期限後才回傳 ICE 設定；只允許既有網頁 / Android / 桌面來源，以 no-store 回應，並限制單一 IP 的請求頻率。不要公開未驗證登入的憑證端點。

**免費帳號提供的是固定 TURN 憑證，不是一次性憑證。** 後端避免把密碼寫進靜態產物，但 WebRTC 用戶端仍需要取得該憑證，不能把它視為只有伺服器看得到的管理金鑰。遊戲僅在記憶體快取五分鐘，不寫 localStorage。疑似遭濫用時，先在供應商停用 / 換發，再更新兩個環境變數及部署。

## 發布與驗證

1. 執行 `npm test -- "tests/*.test.js"`、相關 JS / HTML inline 語法及差異檢查。
2. `node scripts/build-web.cjs` 只將遊戲執行白名單複製至 `artifacts/web`。Netlify Git 建置由 `netlify.toml` 執行此步驟；Function 來源、測試、指南與秘密檔不在靜態產物中。不要從整個工作區直接部署。
3. 頁面引用 `networkManager.js?v=turn2`，避免舊 Service Worker 留住舊版連線流程。憑證端點使用 POST，不會被現有 worker 快取。
4. 依專案發布規範，從已確認來源更新網站 / Windows feed；Android 必須重新同步、打包並安裝新版。只有後端上線不會讓已安裝的舊客戶端自動新增 TURN。
5. 實際測試須檢查 relay ICE candidate，並強制中繼完成兩個 Peer 的雙向資料交換；不能把 STUN 成功、單個 relay candidate 或單元測試通過當成真人跨網路對戰成功。
6. 和 User / 朋友以原本失敗的網路驗證好友、匹配及 Android / Windows / 網頁組合；避免操作真實玩家進度，測試房間用完即清理。

若後端未開通或暫時不可用，客戶端仍允許直接連線；失敗時會明確顯示中繼不可用，不會把 `[object Object]` 顯示給玩家。逾時可重試，離開大廳會取消等待，房主會釋放未完成的握手。

免費流量與超額處理由供應商方案決定，不升級或填付款資料；不能把沒有觀察到的超額行為當成保證。需定期人工確認供應商帳號仍在 Free mode。

## 登入狀態與錯誤恢復

進入新頁面後 Firebase 會非同步還原登入；`currentUser` 暫時為空不能當作登入過期。創房與加入均等待首次登入狀態通知，最多 15 秒；只有確認未登入才要求重新登入，還原失敗／逾時則提供可重試的載入錯誤。

中繼端點回覆 401 時，客戶端使用 `getIdToken(true)` 強制刷新並重試一次，兩次請求共用原本 8 秒上限。帳號切換後不再傳送舊帳號請求。Firebase 明確回覆登入已撤銷時仍停止連線；暫時網路或中繼服務錯誤保留既有 STUN 直連。

後端公鑰查詢斷線、逾時、JSON 損壞或無效回應屬服務暫時不可用（503），不應誤報登入失效（401）。遇到快取中沒有的簽署公鑰時重新查詢，再驗證簽章；專案、期限與 RSA 驗證仍必須通過。
