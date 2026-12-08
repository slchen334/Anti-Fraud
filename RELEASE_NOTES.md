# v1.0.0 發布說明

## 交付內容

- Netlify 靜態網站與 PWA
- Netlify Functions `/api/health`、`/api/config`、`/api/basic/text`、`/api/basic/url`、`/api/ai`
- Gemini、Groq、OpenAI、Anthropic BYOK 轉送
- 免 Token 瀏覽器端訊息／網址檢測
- Netlify redirects、安全標頭、建置測試與部署文件

## 驗證

- 13 項自動化測試通過
- JavaScript 語法檢查通過
- Netlify TOML 設定解析通過
- 前端本機資源引用完整
- 常見 API Key 格式掃描未發現祕密

## 已知限制

- 未隨包附帶任何真實 API Key，也未對外部 AI 供應商做付費帳號整合測試。
- 供應商模型名稱、額度與條款會改變，使用者可在介面修改模型名稱。
- 內建規則與官方網域名錄需由營運者持續覆核；結果不是安全認證或犯罪認定。
