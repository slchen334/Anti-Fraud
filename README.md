# 守詐零－全民公益防詐平台 v1.0（Netlify 網頁版）

供任何人直接透過瀏覽器網址使用的公益防詐網站。**免費、無廣告、免註冊**；文字與網址基本檢測在瀏覽器本機執行，不需要 Token。AI 進階分析採 BYOK（Bring Your Own Key），由使用者臨時輸入 Gemini、Groq、OpenAI 或 Anthropic API Key。

## 這個版本包含

- 可疑訊息規則型檢測（免 Token、本機執行）
- 可疑網址格式、IP、Punycode、品牌仿冒與敏感路徑檢查（免 Token、不開啟目標網站）
- Gemini、Groq、OpenAI、Anthropic 自備 Key AI 分析
- PNG／JPEG／WebP 聊天截圖選用分析
- 受騙後緊急處理步驟、165 與 110 快速入口
- 手機／平板／桌機響應式介面與 PWA 快取
- Netlify Functions、API 路由、HTTP 安全標頭與部署設定
- 零第三方執行期套件；不需 `npm install` 才能部署

## Netlify 架構

```text
瀏覽器
├─ public/                    靜態網站（Netlify CDN）
│  ├─ core.js                免 Token 規則檢測，直接在瀏覽器執行
│  └─ app.js                 介面與 /api 呼叫
└─ /api/*
   └─ netlify/functions/api.js  Netlify Function
      └─ AI 供應商 API       僅在使用者主動輸入自己的 Key 後呼叫
```

這不是常駐 Node.js 伺服器部署。Netlify 會依 `netlify.toml` 發布 `public/`，並把 `/api/*` 轉送到 Functions。

## 最快部署

完整步驟請見 **[docs/NETLIFY_DEPLOYMENT.md](docs/NETLIFY_DEPLOYMENT.md)**。

1. 將本資料夾推送到一個 GitHub／GitLab／Bitbucket 儲存庫。
2. 登入 Netlify，選擇 **Add new project → Import an existing project**。
3. 選擇該儲存庫。Netlify 會自動讀取 `netlify.toml`：
   - Publish directory：`public`
   - Functions directory：`netlify/functions`
   - Build command：`npm run check`
4. Netlify 會先執行 13 項自動化測試，全部通過後才發布。
5. 部署後開啟：
   - `https://你的網域/`：網站
   - `https://你的網域/api/health`：應回傳 `"ok": true`
6. 測試免 Token 文字／網址檢測，再用測試用 Key 驗證 AI 功能。

## 本機預覽

需 Node.js 20 以上與 Netlify CLI：

```bash
npm install -g netlify-cli
netlify dev
```

開啟 CLI 顯示的本機網址。請用 `netlify dev` 測試 Functions；不要只用雙擊 `index.html` 測試 AI 路由。

## 自動化測試

```bash
npm test
npm run check
```

測試不會呼叫任何外部 AI，也不需要 API Key。

## 隱私與安全

- 基本檢測在瀏覽器中執行；不會把輸入內容送至 Function。
- AI Key 不寫入 Cookie、Local Storage、Session Storage、原始碼或資料庫。
- 使用 AI 時，Key 與分析內容會短暫經過 Netlify Function，並轉送到所選供應商；Function 不主動記錄請求內容。
- 網站營運者在技術上仍控制 Function 程式碼。使用者若不信任營運者，應只使用基本功能或自行部署。
- AI 供應商可能計費、限制額度或依其條款處理資料；介面不宣稱所有 API 都免費。
- 網址檢測不連線至使用者貼上的目標網址，避免惡意頁面與 SSRF 風險。
- 風險分數是提醒，不是犯罪認定；未發現風險也不是安全保證。

## 重要營運事項

正式公開前，請依 [docs/NETLIFY_DEPLOYMENT.md](docs/NETLIFY_DEPLOYMENT.md) 完成自訂網域、HTTPS、測試、隱私文字、事件應變與知識庫定期覆核。若暫不提供 AI，可在 Netlify 環境變數設定：

```text
NO_AI_PROXY=1
```

基本功能仍可正常使用。

## 授權

MIT License。可免費使用、修改與分享；請保留授權文字。平台內容與檢測結果不構成法律、金融或執法判定。
