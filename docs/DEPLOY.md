# 部署自己的版本

需要：Node.js 22 以上、免費的 Cloudflare 帳號、HenrikDev 的免費 API key（https://api.henrikdev.xyz/dashboard/）。

1. 下載這個專案並跑測試：

   ```
   npm test
   ```

2. 登入 Cloudflare（會開瀏覽器，按允許）：

   ```
   npx wrangler login
   ```

3. 建立資料庫，把輸出的 `database_id` 填進 `wrangler.toml`：

   ```
   npx wrangler d1 create valorant-store
   npx wrangler d1 execute valorant-store --remote --file=schema.sql
   ```

4. 設定三個密鑰（每個指令會要你輸入值）：

   ```
   npx wrangler secret put APP_PASSWORD
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put HENRIK_KEY
   ```

   - `APP_PASSWORD`：進網站用的密碼。
   - `SESSION_SECRET`：一串夠長的隨機字（可以用 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 產生），用來加密權杖和簽 cookie。
   - `HENRIK_KEY`：HenrikDev 的 API key。

5. 部署：

   ```
   npx wrangler deploy
   ```

6. 打開部署後顯示的網址，用 `APP_PASSWORD` 登入，照畫面連結 Riot 帳號。iPhone 上用 Safari 的「加入主畫面」安裝後，到設定開啟通知。

推播金鑰不用自己設定，第一次使用時網站會自動產生並加密存起來。

更新程式時重跑 `npm test`、`npx wrangler d1 execute valorant-store --remote --file=schema.sql`、`npx wrangler deploy` 就好。
