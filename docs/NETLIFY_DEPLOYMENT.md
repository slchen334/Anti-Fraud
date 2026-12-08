# 守詐零 Netlify 部署指南

本指南對應交付包 v1.0.0。部署完成後，其他人不需安裝任何程式，只要開啟 HTTPS 網址即可使用。

## 1. 部署前準備

需要：

- 一個 Netlify 帳號。
- 一個 GitHub、GitLab 或 Bitbucket 儲存庫（推薦方法），或已安裝 Netlify CLI 的電腦。
- 如需自訂網址：你有管理權限的網域名稱。
- 不需要在 Netlify 儲存任何共用 AI API Key；本平台採使用者自備 Key。

交付包內的重要位置：

| 路徑 | 用途 |
|---|---|
| `public/` | Netlify 發布的網站檔案 |
| `netlify/functions/api.js` | Netlify Function 與 `/api/*` API |
| `lib/ai-providers.js` | 多供應商 AI 請求格式與安全驗證 |
| `netlify.toml` | 發布目錄、Functions、路由及安全標頭 |
| `test/` | 規則與 Function 自動化測試 |

## 2. 方法 A：從 Git 儲存庫部署（推薦）

### 2.1 建立儲存庫

在 Git 平台建立空白儲存庫，將**本資料夾內全部檔案**放在儲存庫根目錄。根目錄必須直接看得到 `netlify.toml`、`package.json`、`public/` 與 `netlify/`。

若使用 Git 指令：

```bash
git init
git add .
git commit -m "Deploy 守詐零 v1.0 to Netlify"
git branch -M main
git remote add origin <你的儲存庫網址>
git push -u origin main
```

### 2.2 在 Netlify 匯入

1. 登入 Netlify。
2. 選擇 **Add new project**。
3. 選擇 **Import an existing project**。
4. 連接 Git 供應商並選擇剛建立的儲存庫。
5. 確認 Netlify 讀到以下設定：
   - **Base directory**：留空
   - **Build command**：`npm run check`
   - **Publish directory**：`public`
   - **Functions directory**：`netlify/functions`
6. 選擇部署。

上述值已寫在 `netlify.toml`，通常無需手動輸入。每次推送到主要分支後，Netlify 會依站台設定重新部署。

## 3. 方法 B：使用 Netlify CLI 部署

安裝 CLI：

```bash
npm install -g netlify-cli
netlify login
```

在本專案根目錄執行：

```bash
netlify init
netlify deploy --build
```

確認預覽站正常後再發布正式站：

```bash
netlify deploy --build --prod
```

`--build` 會讓 CLI 套用 `netlify.toml` 並封裝 Functions。不要只把 `public/` 拖到 Netlify Drop，否則 AI Function 與 `/api/*` 路由不會完整部署；若只想提供免 Token 基本功能，才可單獨部署 `public/`。

## 4. 部署後驗證

### 4.1 健康檢查

瀏覽：

```text
https://你的站台網域/api/health
```

預期回傳類似：

```json
{"ok":true,"service":"守詐零","version":"1.0.0","runtime":"netlify-functions"}
```

### 4.2 基本功能

1. 開啟首頁，確認顯示「免費・無廣告・免註冊」。
2. 在訊息檢測貼上測試文字：
   `保證獲利，請立即匯款並提供 OTP 驗證碼。`
3. 結果應列出多項風險訊號。
4. 在網址檢測輸入：
   `http://192.0.2.1/login/verify`
5. 結果應提示 IP 網址、未使用 HTTPS 與敏感路徑；系統不會開啟該網址。

### 4.3 AI Function

1. 選擇供應商。
2. 填入該供應商目前可用的模型名稱與**測試用** API Key。
3. 使用不含真實個資的虛構訊息測試。
4. 成功後，畫面會清空 Key 欄位。
5. 到 Netlify 的 Function 日誌確認程式沒有自行輸出請求內容或 Key。

模型名稱與供應商方案會變動，因此介面允許使用者自行修改；本包不把任何模型標示為永久免費。

## 5. 自訂網址與分享

1. 在 Netlify 站台設定中進入 **Domain management**。
2. 加入自訂網域，依畫面指示設定 DNS。
3. 等待 HTTPS 憑證生效後，確認 `https://你的網域/` 與 `/api/health` 都正常。
4. 使用首頁「分享網站」按鈕，或直接分享 HTTPS 網址與 QR Code。
5. 不要分享 Netlify 管理後台網址、部署權杖或任何 API Key。

建議使用容易辨識、拼字簡單的網域，並在學校／機構官方網站放置反向連結，讓使用者可以交叉確認。

## 6. Netlify 環境變數

這個版本不需要站台共用 AI Key。可選變數：

| 名稱 | 預設 | 用途 |
|---|---:|---|
| `NO_AI_PROXY` | 未設定 | 設為 `1` 可停用 AI Function，只保留基本功能 |
| `AI_TIMEOUT_MS` | `45000` | AI 供應商逾時毫秒數；請勿設得高於平台 Function 限制 |

在 Netlify 站台設定的環境變數區新增後，重新部署才能確保所有執行個體套用新值。

## 7. 安全與成本控制

- 基本檢測完全在瀏覽器執行，不耗用 Function 呼叫。
- AI Function 要求每次請求都帶使用者自己的 Key；平台不提供共用 Key。
- Function 有輸入長度、檔案格式、逾時與每執行個體的簡易頻率限制；Serverless 執行個體可能分散，簡易限制不能取代 Netlify 帳戶層級監控。
- 定期查看 Netlify 使用量與 Function 日誌，設定帳戶可用的通知／限制；若發現異常，可立即設定 `NO_AI_PROXY=1` 後重新部署。
- 不要在程式碼、環境變數或 Git 歷史中加入個人 API Key。
- 維持 HTTPS；不要移除 `netlify.toml` 的安全標頭。
- 更新官方網域名錄前，應由兩人以上核對官方來源，避免把仿冒網域誤列為官方。

## 8. 更新網站

1. 修改檔案後執行：

```bash
npm run check
```

2. 調整 `package.json`、頁尾、健康檢查與 Service Worker 快取名稱的版本號。
3. 提交並推送到 Git；等待 Netlify 部署完成。
4. 在手機與桌機進行冒煙測試。
5. 若需回復，從 Netlify 的 Deploys 頁面選擇上一個已驗證部署重新發布。

## 9. 正式公開前檢查表

- [ ] `/api/health` 回傳成功。
- [ ] 免 Token 訊息檢測可用。
- [ ] 免 Token 網址檢測可用，且不開啟目標網址。
- [ ] 四種 AI 供應商至少以測試帳號驗證所需的選項；未測供應商要明確標示。
- [ ] 沒有把 API Key、真實對話或個資提交到 Git。
- [ ] 自訂網域與 HTTPS 正常。
- [ ] 手機、平板、桌機及鍵盤操作測試完成。
- [ ] 165、110 與官方網站連結正確。
- [ ] 已指定內容覆核、資安事件與申訴窗口。
- [ ] 已確認 Netlify 與 AI 供應商當時的方案、用量與資料條款。

## 10. 限制

- 規則型分析只能找出已知特徵，無法證明安全或詐騙。
- 內建官方網域名錄有限，也可能隨機構調整而變動。
- AI 可能誤判；輸出只可作為輔助提醒。
- Netlify Functions 不是資料保險箱；即使程式不儲存 Key，Key 仍會在當次 HTTPS 請求中經過站台 Function 與 AI 供應商。
- 本版本不含使用者帳號、案件資料庫、電話黑名單或未查證的個人指控功能。
