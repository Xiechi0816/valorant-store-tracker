# VALORANT Store Tracker

一個個人用的 VALORANT 商店追蹤網站：每天自動抓個人商店和夜市、願望清單造型上架時推播到 iPhone，也能查其他玩家的段位與對戰紀錄。電腦和手機都能用，在 iPhone 上可以加到主畫面當成 App。

**線上展示：** https://Xiechi0816.github.io/valorant-store-tracker/

展示版不用登入，使用假資料，但跑的是跟正式版完全相同的介面程式。

![商店頁](docs/screenshots/store.png)
![夜市](docs/screenshots/night.png)
![玩家查詢](docs/screenshots/player.png)

## 功能

- **首頁**：仿 Apple 官網的大標題與主角大圖，下面依序是錢包（VP、輻能點數、王國點數）、自己的段位卡和 RR 走勢、今日四把、組合包與夜市入口、收藏總覽。
- **今日商店**：4 件造型的中英文名稱、武器、階級、VP 價格與圖片。最貴的一件放成焦點大卡，另外顯示重置倒數和當日進度條。
- **精選組合包與配件商店**：組合包內容、原價、折扣與倒數；配件商店用王國點數兌換的吊飾、噴漆、卡面。
- **造型細節**：配色切換、各階段升級與影片預覽、價格、上次出現在商店的日期、是否已擁有。
- **收藏庫**：已擁有的造型依階級與武器統計、估算總價值，可以搜尋。
- **夜市**：6 件折扣造型可以一張張翻牌，顯示折扣百分比、折後價、原價、省下的 VP 和結束倒數。
- **願望清單**：中英文搜尋全部造型；出現在商店或夜市時卡片會發金光，同時推播到手機。
- **歷史紀錄**：每天的商店與夜市都會存起來，並統計出現最多次的造型；願望清單會標出每件上次出現的日期。
- **每天自動同步**：台灣時間早上 8 點商店重置後，由雲端排程自動抓取。
- **玩家查詢**：輸入 `名稱#標籤` 查段位、RR、本季勝率，以及最近對戰的地圖、特務、K/D/A、ACS、爆頭率和雙方計分板；另外整理出 K/D 走勢、最常用的特務和地圖。
- **主畫面 App（PWA）**：全螢幕、有自己的圖示和開啟畫面，支援 iOS 16.4 以上的網頁推播。

## 架構

```mermaid
flowchart LR
  subgraph Phone["iPhone / 瀏覽器"]
    UI["PWA 介面<br/>app.js · app.css"]
    SW["Service Worker<br/>推播通知"]
  end
  subgraph CF["Cloudflare"]
    W["Worker<br/>API · 網站登入 · 排程"]
    D1[("D1 資料庫<br/>加密的權杖 · 歷史 · 願望清單")]
    Cron["Cron<br/>每天 08:01 / 08:30"]
  end
  Riot["Riot 用戶端 API<br/>storefront v3 · wallet · entitlements"]
  Henrik["HenrikDev API<br/>段位 · 對戰"]
  VA["valorant-api.com<br/>造型名稱 · 圖片"]
  Push["Apple Push Service"]

  UI -- "/api/*" --> W
  UI -- "圖片與資料" --> VA
  Cron --> W
  W --> D1
  W --> Riot
  W --> Henrik
  W -- "VAPID + aes128gcm" --> Push --> SW
```

## 技術重點

- **零相依套件**：後端是單一 Cloudflare Worker（ES modules），前端是原生 JavaScript 與 CSS，沒有任何 npm 套件或打包工具。
- **Riot 連結不經手密碼**：使用者在 Riot 官方頁面登入，網站只解析跳轉網址中的權杖。地區用 `PUT riot-geo` 取得並從回傳 JWT 的 payload 讀出，商店使用 `POST /store/v3/storefront`。
- **加密儲存**：Riot 權杖與 ssid 以 AES-GCM 加密後才存進 D1；網站 session 是 HMAC 簽章的 HttpOnly cookie，加上 CSRF 標頭檢查與登入次數限制。
- **自己實作 Web Push**：用 WebCrypto 完成 VAPID（ES256）簽章與 RFC 8291 的 aes128gcm 內容加密，失效的裝置（410/404）會自動移除。
- **排程同步**：Cron 每天兩次，已同步就跳過，被 Riot 擋下或登入失效時只通知一次。
- **介面**：參考 Apple 官網的排版：大量留白、大標題配短副標、大張主角圖、黑白交替的區塊、捲動時淡入、霧面導覽列與 sticky 副導覽；電腦版是上方分頁，手機與主畫面 App 是底部分頁列，細節頁在手機是底部抽屜、在電腦是置中視窗。尊重「減少動態效果」設定。
- **測試**：59 項，全部在 Node 22 內建功能上執行：
  - 後端 38 項：用 `node:sqlite` 模擬 D1、模擬 Riot 與 Apple 推播伺服器，並實際解密推播內容、驗證 VAPID 簽章。
  - 介面 12 項：用簡易 DOM 把每個頁面、組合包、細節頁、收藏庫畫一次並檢查內容與跳脫。
  - 展示版 9 項：檢查打包結果與假資料 API 的一致性。
- **CI/CD**：GitHub Actions 每次推送都會跑測試、打包展示版並發佈到 GitHub Pages。

## 展示版怎麼做的

`demo/demo-api.js` 會攔截瀏覽器對 `/api/*` 的請求，改用以日期與玩家名稱為種子的假資料回應；造型、特務、地圖都是從 valorant-api.com 取得的真實編號，所以畫面跟正式版一模一樣。`demo/build.mjs` 會把 `public/` 複製一份、把路徑改成相對路徑，並關掉推播與 Service Worker。

```
npm run build:demo   # 輸出到 dist-demo/
```

## 自己部署

步驟寫在 [docs/DEPLOY.md](docs/DEPLOY.md)。需要一個免費的 Cloudflare 帳號，以及 HenrikDev 的免費 API key（玩家查詢用）。

## 專案結構

```
src/worker.js     路由、網站登入、排程
src/riot.js       Riot 登入網址解析、權杖、地區、商店
src/sync.js       同步、自動重新登入、願望清單通知
src/push.js       Web Push（VAPID 簽章、內容加密）
src/db.js         D1 讀寫與加密存放
src/crypto.js     AES-GCM、HMAC、雜湊
public/           前端（app.js、app.css、sw.js、圖示、開啟畫面）
demo/             展示版的假資料 API 與打包腳本
test/             後端、介面、展示版測試
schema.sql        資料表
```

## 聲明

這是個人作品，與 Riot Games 無關，也未經 Riot Games 認可。商店與夜市使用的是 Riot 遊戲用戶端的非官方介面，Riot 可能隨時變更；使用時請自行承擔 Riot 服務條款的風險。網站只讀取資料，不會購買或修改任何東西。展示版的所有玩家、商店與對戰資料都是假的。VALORANT 與相關圖像為 Riot Games 的商標與著作。

---

## English

A personal VALORANT store tracker. It syncs the daily store and night market every morning, sends an iPhone push notification when a wishlisted skin shows up, and looks up any player's rank and match history. Works on desktop and mobile, and installs to the iPhone home screen as a PWA.

**Live demo:** https://Xiechi0816.github.io/valorant-store-tracker/ (no login, fake data, same UI code as production)

**Highlights**

- Single Cloudflare Worker plus D1, zero npm dependencies, vanilla JS front end.
- Riot linking never touches the password: the user signs in on Riot's page and pastes the redirect URL. Region comes from `PUT riot-geo` (read from the JWT payload) and the store from `POST /store/v3/storefront`.
- Riot tokens sealed with AES-GCM at rest; HMAC-signed HttpOnly session cookie, CSRF header and login rate limiting.
- Web Push implemented from scratch with WebCrypto: VAPID (ES256) and RFC 8291 aes128gcm payload encryption.
- Daily cron sync with idempotency and single-shot failure alerts.
- Apple-style layout: big headlines, hero product shots, alternating dark and light sections, scroll reveals, frosted navigation, bottom sheet detail view on phones, honouring reduced-motion.
- Wallet, featured bundle, accessory store, owned collection with stats, skin detail (chromas, levels, video), RR trend, and per-agent and per-map player stats.
- 59 tests on plain Node 22 (`node:sqlite` as a D1 stand-in, mocked Riot and push services with real decryption and signature checks, DOM smoke tests, demo build checks), run in GitHub Actions before every Pages deploy.

**Disclaimer:** Not affiliated with or endorsed by Riot Games. Uses Riot's unofficial client API, which may change at any time. Read-only. The demo uses entirely fake data.
