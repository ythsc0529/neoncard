# 玩家檢舉與管理網站（本機開發）

本批經使用者驗收並授權納入遊戲2.8.29／Android308，與獨立管理後台同步更新。本頁較早的本機／待發布描述為驗證歷史；實際部署與送審結果以本機發布紀錄為準。

## 停權申訴（2026-12-16，本機完成、尚未發布）

暫時與永久停權通知都有「提出申訴」按鈕，申訴原因必填、最多1000字，不能只有空白。填寫期間可捲動手機通知，不提供繼續遊戲入口；申訴不會自動解除停權。每一個由管理員建立的停權版本只能建立一件申訴，不能靠重新開啟、連點、離線重試或刪除收據重設。僅當Firestore線上交易提交成功，或伺服器確認先前收據存在後，才顯示收到；失敗、逾時可以重試，已收件原因不再編輯。

`appeals/{uid}_{version}` 保存申訴原因、UID、當次停權的最小通知快照、伺服器時間、狀態與版本；`appealReceipts` 只保存UID、申訴編號、停權版本與收件時間。停權者可提交自己的有效處分申訴，不能讀私有案件、其他玩家收據或管理員備註；未停權、解除、到期、舊版本及偽造資料由Rules拒絕。每次提交兩份原子寫入，不需Functions、Storage或付費服務。限制依管理員控制的處分版本，無玩家可寫的重設額度。

獨立後台新增「停權申訴」功能，分類待處理／調查中／已結案，每頁20件、游標分頁與count摘要；詳情顯示申訴原因及原處分快照，可保存內部備註、審查結果，結案時結果必填。更新與append-only操作事件原子保存，包含管理員UID／名稱／伺服器時間；一般玩家不可讀寫。若該處分仍為目前版本，可直接開啟原案件；申訴結案不會自行更動停權，解除仍走原案件「確認無違規」。第一版申訴審查結果僅供後台查看，玩家端只確認收件，處分更動仍透過原通知顯示。

本機內建瀏覽器已完成390px手機暫時停權必填／空白拒絕／真正收件、桌面永久停權收件、手機後台收件／詳情與桌面調查／必填結案／兩筆操作紀錄；只使用Emulator虛構資料。352項遊戲測試、24組遊戲側Emulator及25組獨立後台Emulator測試通過。新增六組隔離申訴測試涵蓋未登入、偽造UID／處分／時間、超長、缺收據、重複、舊版本、到期、非管理者、不可覆寫事件，以及真正9.23玩家SDK至11.10後台的確認遺失重試／分頁／審查。Android實機尚未驗證。

預覽：[手機申訴畫面](http://127.0.0.1:4175/preview/account-notice.html?mobile&example=permanent)（虛構示意，不送件）；實際隔離送件用 `/preview/account-notice.html?mobile`，後台 `/preview/report-admin.html`。本次未部署規則、索引、遊戲或後台網站，也未提交／推送、同步www或打包Android。正式啟用時先重新取得最新雲端規則合併本輪新增集合及權限、部署新索引並等待Ready，再發布後台及遊戲；既有正式後台尚未包含申訴。`firebase/reporting.indexes.json` 現有10個複合索引（新增appeals.status + submittedAt），申訴長文不建立不必要索引。原正式部署紀錄仍是9個索引，不代表本輪已部署。

## 遊戲端完整接線與驗證（2026-12-16）

檢舉表單初始不預選原因，顯示「請選擇檢舉原因」，選取後才能送出；補充說明由玩家自行填寫，沒有固定拖延文字。同場關閉後重開保留本人草稿，不跨對局帶入。停權畫面可用本機 `/preview/account-notice.html?mobile&example=temporary` 或 `example=permanent` 查看，僅虛構畫面資料，不寫入 Firebase 或處分任何玩家。

遊戲結算的真人排位、排位NPC、真人休閒、休閒NPC fallback及好友對戰皆已接同一份檢舉表單，四種原因、500字說明、線上交易及伺服器收據。去重、失敗重試、倒數暫停、名稱／對局快照與切換模式重設仍保留。案件會真正保存，後台才顯示真人／NPC／無法確認；不因NPC自動結案。後台處分的最小通知會在玩家登入／進遊戲前查核，顯示原因、期限與解除。

本輪補齊遊戲Web App專用reCAPTCHA Enterprise公開接線（獨立於管理站key，僅uptocard.netlify.app、TTL86400s、門檻0.5、billingEnabled=false）。12個Auth登入入口在Auth／Firestore之前載入SDK與公開設定，Auth只初始化一次，檢舉共用同一個驗證實例。原生及Windows／自訂protocol不誤套Web key，保留各平台現行流程；沒有新增原生插件、綁卡或修改全站App Check政策。正式Web attestation與Android實機需在各平台發布後再確認，不能以Emulator或原生初始化推定JS驗證成功。

修正帳號切換的停權通知競態：切換帳號或登出會關閉前帳號通知並清除舊請求；同UID重新登入建立新查核，舊回應不能彈出通知或刪掉新請求的去重紀錄。

驗證結果：352項遊戲測試、18組Emulator測試全通過。新增player-flow.test.mjs用真正玩家SDK9.23.0及後台11.10.0在獨立demo-neoncard-player-flow驗證五種檢舉、離線不收件、連點、commit已成功但確認遺失的重試、後台分類／歷史、暫時／永久／解除、通知隱私與一般玩家拒絕。4175／Codex內建瀏覽器實際完成五種收件、NPC重開表單同一收據、桌面及390px手機表單、後台真人/NPC分類、三種處分二次確認及玩家手機通知／解除後繼續。所有寫入驗證僅demo Emulator，未新增正式案件或處分。

本機入口：[玩家檢舉手機](http://127.0.0.1:4175/preview/reporting.html?mobile&mode=ranked_bot)、[管理後台](http://127.0.0.1:4175/preview/report-admin.html)、[玩家通知手機](http://127.0.0.1:4175/preview/account-notice.html?mobile)。依指南先啟動4175預覽與Auth9098／Firestore8085 Emulator；管理帳號需依下文用stdin建立。`npm test --prefix tools/reporting`已包含新整合測試。build-web產物及JS／HTML語法／diff檢查通過，公開候選目錄沒有後台、規則、工具或指南。遊戲來源仍未提交／推送、發版、同步www或打包；原好友選卡及www草稿保留。下方「尚缺遊戲接線」狀態以本節為準，正式遊戲上線仍按原發布流程處理。

目前狀態（2026-12-16）：依User「直接處理Firebase登入跟後台設定」完成正式啟用。網站https://neoncardmanager.netlify.app可用指定三組員工帳密登入，顯示各自管理者名稱並查詢正式玩家。CLI授權、Email/Password、域名、管理Web App、App Check、受保護UID名單、最新規則合併部署、9個READY索引及50個NPC名單均完成；未綁付款或升Blaze。20組Emulator與正式IAB三帳號、44玩家20+20+4分頁/詳情、三分類空收件匣、NPC及改密碼入口驗證通過；沒有正式測試案件、停權或玩家進度寫入。正式AppCheck實查UNENFORCED，本輪保留原全站政策，管理站取得/攜帶Enterprise token，不能宣稱全站已強制。最新應用6d89427、deploy6b2166f7623d83078639a2d3，維護以獨立倉庫docs/activation-2026-12-16.md為準。下文12月15日「正式設定尚缺」屬歷史狀態；遊戲新檢舉入口/停權通知及既有後端接線仍待遊戲自己的正式發布，沒有同步www或打包Android。

## 獨立遊戲管理網站（2026-12-15）

使用者已另行授權將後台上傳至 `https://github.com/ythsc0529/neoncardmanager` 並部署獨立網站。唯一來源已移至 `D:/專案/neoncardmanager`，原 `admin-site` 是受忽略的本機 junction，僅供原遊戲預覽與回歸使用，不再於遊戲倉庫維護第二份後台來源。遊戲、www、Android及遊戲雲端規則仍未發布。

已發布 `https://neoncardmanager.netlify.app`，應用提交 `1aa861bcaf85943a2543a8b46c803c3d46d93991`；Netlify `6b210534b241965527c35c01` production/ready，臺北2026-12-15 17:15:32建立。公開四份JS/CSS/配置與dist完全相同，HTML結構確認，六條私有來源路徑404，正式內建瀏覽器顯示預期的App Check未設定拒絕提示。靜態站已上線，正式資料功能尚未啟用；完整紀錄在獨立倉庫docs/publication-2026-12-15.md。

網站標題為「霓虹牌管理後台」，移除原英文刊頭及使用者指定的長篇案件提示；資料中的來源與驗證程度仍保留。新增「玩家管理」功能：以文件UID穩定排序，涵蓋所有users（含無暱稱舊資料），每頁20位且可上下頁；總數使用一次count聚合。點選查看等級、EXP、角色數、稱號、排位、五種模式勝敗與勝率、通行證及七種持有資源，同時保留處分與檢舉歷史。缺欄位顯示「—」，不補寫玩家、不臆造最後上線時間。此清單指有遊戲users資料的玩家，不是前端列出Authentication使用者。

獨立倉庫17組Emulator測試通過，全玩家目錄驗證缺名稱、缺欄位、UID欄位偽造不影響真正文件識別、20筆游標與完整統計；4175內建瀏覽器桌面及390px手機實際檢查清單兩頁、完整數據及缺欄位詳情，無水平溢出。正式Firebase CLI仍無授權、App Check公開key及正式帳密／UID名單待設定；靜態網站發布不等於正式資料功能已啟用，維持拒絕。獨立站的啟動、設定及維護以該倉庫README為準，下文初次開發的未發布紀錄屬當時狀態。

## 帳密登入與玩家查詢（2026-12-15，本機完成）

開啟 `http://127.0.0.1:4175/preview/report-admin.html`，使用已提供的管理員帳號密碼登入。三個指定帳號已在本機 Auth Emulator 建立，顯示各自管理者名稱；未建立正式帳號。舊預覽若顯示權限不足，先登出再登入。右上「修改密碼」輸入目前密碼及兩次新密碼，Firebase 重新驗證本人後更新，成功即登出。只能改自己的密碼，其他管理員不能代改。密碼不存入前端、Firestore、文件或日誌。

帳號以小寫映射為 `帳號@admin.neoncard.invalid` 的內部 Auth 識別信箱，並非收信信箱，不使用寄信重設；忘記密碼需由具 IAM 權限的人透過 Firebase Console 重設。規則同時要求 password provider 與受保護 `reportAdmins/{UID}` 的 enabled=true；一般帳密帳號、舊 Google 管理員均無案件權限。玩家遊戲仍沿用 Google 登入。

「玩家查詢」可輸入名稱開頭（區分大小寫）或完整 UID／NPC 識別碼，結果每頁20筆、游標載入更多。點選玩家查看累計檢舉、待處理／調查中／已結案、成立／不成立數量、處分狀態與原因，及跨分類歷史案件；歷史每次20件，以 UID 關聯，改名仍保留案件當時名稱。名稱查詢使用現有 users.displayName；NPC 用完整識別碼查詢。若帳號已不存在但 UID 有歷史，顯示歷史名稱及無法確認。檢舉數量不等於違規成立，也不自動停權。統計每次四個 count 聚合，不下載全部案件，新增 opponentId+status 索引，總計九個索引。

最新驗證：17組 Emulator 測試全通過（15組規則、收件匣及真實帳密／本人改密碼／玩家查詢各1組）。包括錯誤目前密碼拒絕、改密碼後舊密碼失效、一般使用者與 Google 管理員拒絕、偽造管理者名稱拒絕、21位玩家20+1分頁、25筆歷史20+5分頁及UID統計。三個指定帳號也已用 Codex 內建瀏覽器實際登入，檢查4175桌面及390px手機的登入、查詢、玩家詳情與改密碼表單，手機無橫向溢出。改密碼實際寫入使用隨機隔離測試帳號，未更改指定帳號的初始密碼。帳密改動後另重跑獨立 demo-neoncard-browser 的7組端對端回歸，15張手機／桌面截圖、無pageerror；未清除指定帳號所在的Firestore資料。先前344項遊戲測試紀錄仍適用；本輪未修改遊戲執行碼。

收件匣提供「待處理／調查中／已結案」三個分類，預設待處理。已結案含成立與不成立，另可篩選結案結果；原因、對手類型與日期篩選仍可搭配使用。切換分類重設游標至第一頁，每頁最多20件，由伺服器按狀態查詢，不下載全部案件再分類。更改狀態後案件移到對應分類；同對象歷史仍跨分類保留。分類查詢與結案結果沿用既有status複合索引，不增加新索引。

## 帳號處置與玩家通知（2026-12-15，本機完成）

開啟管理網站的案件詳情，往下到「帳號處置」，填寫 **處置原因**，再按「暫時停權」、「永久停權」或「確認無違規」。三種操作都有第二次確認，會列出目標、UID、原因及期限；只有按「確認執行」才保存。原因為必填、上限 500 字，玩家會看到此欄，內部備註仍只有管理員可看。載入新案件時處置區暫時隱藏，避免對舊目標誤操作。

暫時停權預設可選 1／6 小時、1／3／7／30 天，也能自訂分鐘／小時／天，範圍 1 分鐘至 365 天。期限使用 `serverTimestamp` 的處分時間加上受規則驗證的秒數，到期以 `request.time` 自動恢復，無需 Cloud Functions、TTL、排程或升級 Spark。永久停權沒有到期時間，需人工撤回。

「確認無違規」將本案結為不成立；若目前停權是此案件造成，一起撤回並傳送解除原因。其他案件造成的停權不會被解除。停權僅能套用已確認為真人、存在 users 帳號且不在受保護 NPC 名單的對象；NPC 與未知對象仍可完整審查及確認無違規，不會因分類自動結案。

每次停權以單一交易更新案件、不可改寫的事件、`accountRestrictions/{uid}` 私有處分及 `accountNotices/{uid}` 玩家通知。規則驗證處分種類、原因、時長、操作者、revision／version、伺服器時間與通知一致；缺少其中一份、時間偽造、超長時長、對 NPC 停權及玩家自行解除都會被拒絕。玩家通知只含種類、原因、時長、處分時間及版本，不含案件編號、檢舉人或管理員 UID。

玩家下次登入或進入遊戲前，`accountModeration.js` 從伺服器讀取自己的通知。停權時顯示原因、台灣時間的到期日或「永久」，不能按 Escape／繼續略過；暫停權另讀取受規則約束的 `accountAccess/{uid}` 以確認伺服器是否已到期，修改裝置時鐘不能解鎖。連線失敗會要求重新檢查。解除／到期通知可按繼續，本次 session 已讀後不會每次換頁重複跳出；有效停權永遠不能用已讀標記略過。

Firestore 規則會拒絕有效停權帳號讀寫遊戲 users 資料與新增檢舉。原有 Netlify 賭場在交易中讀取處分，拒絕停權帳號查詢、結算或發獎；原有中繼服務也在回傳憑證前核對處分，查核失敗拒絕服務。沿用既有 Firestore IAM 憑證，不增加服務帳戶或付費服務；部署時兩支既有函式都必須保有原先 `CASINO_FIREBASE_CLIENT_EMAIL`／`CASINO_FIREBASE_KEY_PKCS8` 私密環境設定，不能缺少時略過查核。每次賭場交易及新中繼請求增加一次處分文件讀取。

**能力邊界：** 這是遊戲服務的停權，不是停用 Google 帳號或刪除 Firebase Authentication 使用者。玩家仍能完成身分驗證，才能讀取自己的通知。既有 RTDB 與 Firestore 規則不能跨資料庫查核；正常遊戲配對／創房入口已有帳號檢查，但尚無可信的全程 P2P 對戰授權伺服器，不能承諾全面阻止修改過的客戶端、已取得的連線憑證或純離線玩法。沒有放寬 RTDB 規則，也沒有操作正式玩家。

本輪 **344 項遊戲測試、14 組 Emulator 規則測試通過**。Codex 內建瀏覽器本次已恢復，依指定 4175 流程實際完成桌面暫停權、手機永久停權／確認無違規，以及玩家手機通知和解除後繼續；包含二次確認、原因、期限、原子保存、通知隱私、到期、偽造解除、其他案件不得誤解除、賭場／中繼限制及斷線拒絕放行。所有資料是 demo Emulator 假帳號；未部署、同步 www 或打包 Android。先前 338／11 的數字為首版檢舉驗證紀錄。

示範方式：跑 `node tools/reporting/seed-preview.cjs`，在管理預覽找「處置測試玩家」，實際套用處分後開 `http://127.0.0.1:4175/preview/account-notice.html?mobile` 查看玩家畫面。回後台若還原為玩家帳號，先登出，再以指定帳號密碼登入；正式遊戲與管理站使用各自網域。正式發布必須先合併並部署新增規則，再部署既有後端與玩家來源；先發布玩家檢查、雲端仍是舊規則時會拒絕登入狀態查核。正式管理帳號／最新雲端規則／App Check 設定仍待完成。

本功能在 `D:/專案/neoncard-main` 根目錄開發。尚未提交、推送、部署、同步 www、升版或打包 Android。沒有建立新 Firebase 專案、Hosting 網站、付費資源或服務帳戶。所有驗證資料只寫入 `demo-neoncard-reporting` Emulator。

## 實作與資料

- 玩家端：`js/core/reporting.js`、`js/ui/reportDialog.js`、`css/reporting.css`；結算的真人排位、ranked_bot、真人休閒、休閒 NPC fallback 與好友連線共用同一表單、原因及成功訊息。練習人機、教學與劇情維持原流程。
- 每局使用 Web Crypto 的 128-bit 隨機 ID。新版真人連線透過既有 seed 封包共享 ID；舊版對手未提供 ID 時保留本機唯一 ID，可能無法自動關聯雙方案件。每次初始化清空快照，每次連線重設對手 UID；重賽與重新整理開始新局。房間四碼不作為對局 ID。
- `reports/{reporterUid}_{matchId}` 保存名稱、UID／NPC ID、模式、原因、限 500 字說明、開始／結束時間、serverTimestamp 收件時間、版本、平台、分類與驗證程度、狀態。快照不依賴 recentMatches，不隨改名或最近五場覆蓋而變動。未保存戰鬥紀錄、圖片或附件。
- `reportReceipts/{caseId}` 僅保存案件 ID、檢舉人 UID、收件時間。玩家只能讀取自己的收據，不能讀取案件、分類、內部備註或操作紀錄。
- `reportLimits/{uid}` 是不可由玩家刪除／任意重設的限流紀錄。規則強制同 UID 至少間隔 60 秒，每個 24 小時視窗最多 10 件；第一件開始該視窗，並非曆日歸零。交易一起建立案件、收據、更新限流；`getAfter` 要求三者一致。相同 UID＋對局 ID 只能建立一件，原因變更不建立新案件。
- 玩家使用原 Firebase compat SDK 的線上交易，離線不排隊。先讀伺服器收據以處理前次提交已成功但確認遺失，再提交交易；只有伺服器提交完成或讀到伺服器收據才顯示「已收到檢舉」。20 秒未確認會顯示可重試，仍保留同一筆進行中請求及相同案件 ID。
- 開啟表單及送出期間暫停好友退出、對手離開、重賽倒數；遠端重賽通知延後到關閉表單後執行，含已排入的重新載入計時器。關閉後恢復原倒數。

## 身分分類與信任邊界

`reportNpcRegistry/{NPC_暱稱}` 是受保護的正式名單，客戶端包括管理員網站都不能寫入，一般玩家不能讀取。`firebase/reporting-npc-registry.json` 由目前全部 50 個 NPC 產生，只是待匯入的資料，不會自動上傳。

客戶端依現有名單準備分類，Security Rules 再核對受保護文件：名單存在為 NPC（`protected_npc_registry_v1`）；非名單且存在既有 users 文件為真人（`existing_account`，只證明有帳號資料）；兩者皆無為無法確認（`no_registry_or_account`）。偽造 isBot、分類、分類依據會被拒絕。NPC_ 前綴本身不能證明是已知 NPC。

**目標是已知 NPC 或已存在帳號，不代表檢舉人參與過該場。** 所有案件固定 `participation: client_claim_only`、`source: client_snapshot`。既有配對用 RTDB，真人戰鬥為 P2P，沒有可由 Firestore Rules 信任的伺服器對戰簽章；不能跨資料庫核對 RTDB 參戰，也不能防止惡意客戶端捏造新 matchId、對手、名稱、合理範圍內時間。規則能保證提交者登入 UID、欄位／收件時間、去重、每 UID 限流及管理員權限，不能保證作弊指控真實或防止多帳號濫用。第一版人工審查，不自動停權、依次數處分或對 NPC 自動結案。

免費替代方式是維持此明確標示的人工受理流程；若日後需要可信參戰證明，需另設由可信對戰協調者寫入的唯讀參戰名冊，不能把玩家可寫的對戰文件當成證明。本次沒有新增付費後端。

名單採加法維護。新增／改名 NPC 時先加入新的受保護識別碼，再讓玩家取得新版名單；保留歷史 ID，避免舊版客戶端被拒絕。案件自身分類快照不可由後台修改；名單後續變動不回寫舊案件。

## 獨立管理專案

已檢查本機 D 槽專案與現有遊戲來源，沒有既有管理網站；新增獨立 `admin-site/` package，擁有自己的靜態建置與 Hosting 目標。它不在遊戲白名單、不隨根目錄 HTML 同步到 www，也不沿用玩家 AuthManager 的原生權限請求。Firebase 專案仍為同一個 `neoncard-c4e2c`；未新建 Firebase 專案或雲端網站。

網站使用帳號密碼登入，Security Rules 同時檢查 password provider 與 `reportAdmins/{Firebase UID}.enabled == true`。名單含 username、displayName，操作紀錄保存並核對操作者名稱及 UID。只有 Firebase Console／受 IAM 保護的管理工具能維護名單；玩家與正常後台操作均不能寫入。`users.admin`、信箱或網址不授權。移除／停用名單立即讓後續資料請求被拒絕。

後台有四種狀態、三項摘要、每頁 20 件的伺服器游標分頁，以及狀態／原因／台灣日期／真人、NPC、無法確認篩選。詳情、同對象歷史及操作紀錄均有限制筆數及「載入更多」。摘要使用四次官方 `runAggregationQuery count`，以當前 Firebase ID token 與 App Check token 呼叫，仍受 Security Rules 約束，不下載所有案件。沒有無限即時監聽。

每次保存用交易同步更新案件與 `reports/{id}/events/{revision}`，規則強制 revision 遞增、操作者 UID、serverTimestamp、前後狀態、備註、結果及結案原因吻合；事件只能新增，不能覆寫或刪除。成立／不成立必填結果及結案原因；同時編輯的舊 revision 會顯示衝突，需重新開啟。所有玩家文字與管理員備註使用 textContent／表單 value，不當成 HTML。

## 本機啟動與重跑

在根目錄執行（使用既有 Java 17 與 Firebase CLI）：

```powershell
npm ci --prefix tools/reporting
node tools/reporting/prepare.cjs
$env:FIREBASE_EMULATORS_PATH = (Join-Path (Get-Location) 'artifacts/reporting/emulators')
firebase emulators:start --only 'firestore,auth' --project demo-neoncard-reporting --config firebase.reporting.json
```

另一個終端機啟動指南指定預覽：

```powershell
node scratch/preview-server.cjs
```

Emulator 重啟後可執行 `node tools/reporting/seed-preview.cjs` 建立示範玩家與案件，不建立或重設管理帳號，也不覆寫已處理的示範案件。管理帳號只在本機 Emulator 記憶體；重啟後執行 `node tools/reporting/provision-admins.cjs`，在互動終端機貼入一行 JSON 陣列，每項包含 username、password、displayName。終端機不回顯密碼，不要把輸入存為檔案、命令列參數或 shell 歷史。工具僅連線固定 localhost demo，已存在帳號保留修改後密碼，不重設。不要匯出含密碼雜湊的 Auth Emulator 資料；正式 Auth 依 Firebase 正常管理，並非記憶體儲存。

4175 已使用時，先辨認既有服務；不要任意終止其他專案。測試工具需要連到本機服務；受限沙箱可能必須允許 localhost 連線。若 Windows 憑證鏈有問題，可對該命令設定 `NODE_USE_SYSTEM_CA=1`，不得停用 TLS。

```powershell
npm test -- 'tests/*.test.js'
node --test tools/reporting/rules.test.mjs
node --test tools/reporting/inbox.test.mjs
node --test tools/reporting/admin-access.test.mjs
node tools/reporting/browser-check.mjs
npm run build --prefix admin-site
git diff --check
```

瀏覽器回歸工具只清空獨立 **demo-neoncard-browser** 的 Firestore 資料，預覽帶 suite=browser；不清除指定管理員所在 demo-neoncard-reporting。以本機 SDK 9.23.0 測玩家端、11.10.0 測後台，玩家用假 Google 憑證，管理者用隨機產生的隔離帳密，不使用指定密碼。需本機 Chrome，路徑在測試工具內可調整。規則及收件匣測試也使用各自隔離專案；admin-access 只移除自己建立的 Firestore 測試文件。

本機預覽入口：

- 玩家：`http://127.0.0.1:4175/preview/reporting.html?mobile&mode=ranked_bot`；`mode=ranked`、`mode=casual`、`mode=casual&npc=1`、`mode=friend` 可換情境；移除 mobile 看桌面。
- 管理：`http://127.0.0.1:4175/preview/report-admin.html?mobile`；移除 mobile 看桌面。使用已建立的指定本機管理員帳密；若還原為玩家帳號先登出。
- `scratch/reporting-preview.cjs` 僅本機讀取實際 UI，移除正式線上腳本，替換 Firebase 配置為 demo Emulator；沒有正式 Firebase 寫入路由，不在任何發布清單。玩家示範直接顯示實際結算的操作步驟，不模擬整場戰鬥。

首輪 Codex 內建瀏覽器因 kernel assets 路徑失敗，經使用者允許改用同一4175服務的本機 Chromium；後續內建瀏覽器已恢復，停權、收件匣與帳密／查詢畫面依指南使用內建瀏覽器。沒有宣稱 Android 實機、正式雙人對戰或正式 App Check 驗證。

## 正式設定與部署步驟（本次不執行）

本機驗證結果：遊戲測試 **338 項通過**；Emulator 安全規則 **11 組通過**（含全部 50 個 NPC 的兩種模式）；瀏覽器 **7 組端到端情境通過、15 張手機／桌面截圖**，無 pageerror。涵蓋真實 SDK 收件、重複提交、離線重試、非管理員拒絕、摘要、案件及歷史分頁、狀態／備註／結案、手機保存、空清單、查詢失敗及腳本字串安全呈現。新來源 JS 與 HTML inline 語法、管理站建置、差異檢查通過。

1. 同一 Firebase 專案的 Authentication 啟用 Email/Password，依指定的三個帳號建立內部識別信箱 `帳號@admin.neoncard.invalid`，透過安全介面設定使用者提供的初始密碼，不存入檔案。取得各自新生成的 Firebase UID，在 Console 建立 `reportAdmins/{UID}`：enabled=true（boolean）、username=指定帳號、displayName=指定管理者名稱。不沿用 Google UID，也不要建立公開可寫名單。目前只有本機帳號，正式名單仍保持未授權。
2. 重新授權本機 Firebase CLI，或提供已去除機密的最新 Firestore Rules。本次唯讀查核因 CLI 授權過期失敗；本機 `artifacts/release-firestore-rules-original.json` 僅是先前匯出，**未確認仍等於雲端現況**。`firebase/reporting.rules` 保留該匯出的 users 權限及其他集合預設拒絕。發布前必須比對最新規則，逐項合併遊戲仍需要的權限；不得直接覆蓋未知雲端規則。特別檢查全域／遞迴／重疊 allow，因 allow 以 OR 合併，其他寬鬆 allow 會繞過新限制。
3. 確認現有 Firebase Hosting site，若已有管理站就重用。需建立靜態站時也只在原 Firebase 專案內建立 Hosting site。把確定的 site ID 綁定 `neoncard-admin` target，不把遊戲根目錄設為 Hosting public。
4. 玩家既有 Google provider 保留，管理站啟用 Email/Password 並加入授權網域。在同一 Firebase 專案註冊管理網頁 App／App Check，將公開 Web 配置及 reCAPTCHA v3 公開 site key 填入 `admin-site/config.js`；未填 key 時管理站直接拒絕資料存取。沒有服務帳戶、密碼、debug token 或管理 UID 寫在前端。
5. 玩家 JS 查核未見既有 Web App Check 初始化，新增可選公開 key 接線 `js/data/reportingConfig.js`，不改動原生 Play Integrity。請提供／確認遊戲 Web App Check 公開 site key 與允許網域，設定後玩家 SDK 自動攜帶 App Check token；保留 Console enforcement。原生 App Check 與 JS Firestore 是否確實取得有效 attestation 必須另在 Android 實機確認，不能由 MainActivity 有原生初始化就推定 JS 請求已受保護；本次未停用 enforcement，也未繞過驗證。
6. 使用 Firebase Console／可信 IAM 工具依 `firebase/reporting-npc-registry.json` 建立全部 `reportNpcRegistry/{id}` 文件（欄位 registryVersion:1、source）。只需文件存在即由規則認定為 NPC；不可讓玩家或正常管理站寫此名單。之後保留歷史 ID。
7. 管理員設定、名單、規則與索引就緒後，才發布玩家入口。待獲明確發布授權後，從根目錄執行以下命令；這些是文件範例，本次未執行：

```powershell
firebase target:apply hosting neoncard-admin <已確認的管理站SiteID> --project neoncard-c4e2c
node tools/reporting/prepare.cjs
# 先完成人工合併及 Emulator 回歸，再部署已確認的規則及索引：
firebase deploy --only 'firestore:rules,firestore:indexes' --config firebase.reporting.json --project neoncard-c4e2c
npm run build --prefix admin-site
firebase deploy --only hosting:neoncard-admin --config firebase.reporting.json --project neoncard-c4e2c
```

Hosting 只上傳 `admin-site/dist` 的五份靜態執行檔。遊戲仍走原發布流程；root `scripts/build-web.cjs` 會產生版本快照及資料準備，沒有把 admin、測試、規則、指南或 artifacts 加到遊戲公開目錄。日後若手動同步 Android，先跑 prepare 更新 `reportingVersion.js`，再遵守原指南的發布／sync 流程；本次未同步。

Emulator 不完整驗證 production 複合索引是否已建立，正式查詢仍須等待九個索引 Ready。部署後再以指定帳號人工驗證帳密登入、本人改密碼、App Check、權限撤除及各查詢；不使用真玩家案件進行寫入測試。

## Spark 額度與維護

本功能只使用 Authentication、Firestore、App Check 與靜態 Hosting；沒有 Cloud Functions、Cloud Storage、附件、排程工作或付費依賴。Spark 不需要付款方式；App Check 仍受驗證供應商額度限制。[Firebase 定價](https://firebase.google.com/pricing)

Firestore 免費資料庫額度為 1 GiB、每日 50,000 讀取／20,000 寫入／20,000 刪除，以及每月 10 GiB 傳出；與現有遊戲共用，日額度約太平洋午夜重置，不是台灣曆日。超出免費額度時功能可能暫時不可用，本版以失敗及重試狀態處理，沒有自動升級。[Firestore 限制](https://firebase.google.com/docs/firestore/quotas)

每次新收件至少三次文件寫入，還有伺服器收據讀取、分類核對、交易讀取及規則依賴讀取；衝突重試增加讀取。每次管理員處理兩次寫入，涉及帳號處分時再加私有處分及玩家通知兩次。全站摘要及每位玩家統計各四次聚合，依索引掃描量計讀取；玩家搜尋與歷史各最多20件一頁，不是完全免費。不要頻繁自動重新整理，留意案件量增加後的讀取成本。[Firestore 計費](https://firebase.google.com/docs/firestore/pricing)

Hosting 免費儲存 10 GB、每月傳輸 10 GB，專案內各 Hosting site 共用；Spark 超量會阻擋新部署或暫停服務直到額度重置，不能承諾無限使用。[Hosting 額度](https://firebase.google.com/docs/hosting/usage-quotas-pricing)

定期人工檢查 Firebase Usage、管理員名單與 NPC 名單。案件與不可覆寫歷史沒有自動 TTL；Spark 不使用需計費的 TTL、雲端排程或備份功能。若需保存期限或匯出，先決定人工保存政策，再以受 IAM 保護的工具離線匯出並依明確授權維護；不要在玩家或管理網站加任意刪除事件功能。多帳號刷讀／濫用仍可能耗盡共用額度，App Check 與每 UID 限流只能降低風險。
