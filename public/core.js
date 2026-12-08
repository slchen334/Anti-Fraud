(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ShouZhaLingCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const textRules = [
    { id: 'guaranteed-profit', label: '保證獲利或不合理報酬', category: '投資詐騙', weight: 28, re: /(保證|穩賺|零風險|內線|高報酬|獲利)\s*(獲利|賺|收益|\d+%|翻倍)?/i, advice: '投資一定有風險；不要因保證獲利而匯款。' },
    { id: 'urgent', label: '刻意製造緊急感', category: '社交工程', weight: 15, re: /(立即|立刻|馬上|限時|最後通知|今天內|否則.{0,8}(停權|凍結|失效|逮捕)|緊急)/i, advice: '先停下來，改用官方公開管道查證。' },
    { id: 'otp', label: '索取密碼或驗證碼', category: '帳號盜用', weight: 32, re: /(OTP|一次性密碼|驗證碼|簡訊碼|密碼|帳號.{0,8}密碼)/i, advice: '任何人都不應向你索取密碼或簡訊驗證碼。' },
    { id: 'transfer', label: '要求匯款、轉帳或購買點數', category: '金錢詐騙', weight: 25, re: /(匯款|轉帳|ATM|網銀|購買.{0,6}(點數|禮物卡)|虛擬貨幣|USDT|保證金|手續費)/i, advice: '不要依陌生指示操作 ATM、網銀、虛擬貨幣或購買點數。' },
    { id: 'remote-control', label: '要求安裝遠端控制軟體或共享畫面', category: '假客服', weight: 30, re: /(AnyDesk|TeamViewer|QuickSupport|遠端.{0,5}(控制|協助)|共享.{0,4}畫面|螢幕共享)/i, advice: '不要讓陌生人遠端操作裝置或觀看銀行畫面。' },
    { id: 'authority', label: '冒充公務機關、警察或金融機構施壓', category: '假檢警／假客服', weight: 24, re: /(檢察官|地檢署|警察|法院|監管帳戶|安全帳戶|金管會|銀行客服|健保署).{0,24}(涉案|洗錢|凍結|監管|配合|匯款|轉帳)/i, advice: '公務機關不會以電話要求把錢轉入監管或安全帳戶。' },
    { id: 'private-contact', label: '要求轉到私訊或陌生群組', category: '社群詐騙', weight: 12, re: /(加LINE|加賴|私訊|Telegram|TG群|投資群|VIP群|老師帶單)/i, advice: '陌生投資群組與私訊容易隔離查證，請提高警覺。' },
    { id: 'personal-data', label: '索取敏感個資或金融資料', category: '個資竊取', weight: 24, re: /(身分證|信用卡號|卡片背面|安全碼|銀行帳號|網銀帳密|出生年月日|個人資料).{0,16}(提供|輸入|回覆|核對|驗證)/i, advice: '不要透過訊息或陌生頁面提供完整個資與金融資料。' },
    { id: 'prize-refund', label: '中獎、退款或補助前先付費', category: '假中獎／假補助', weight: 23, re: /(中獎|退款|退稅|補助|包裹|解除分期).{0,20}(手續費|保證金|匯款|轉帳|驗證帳戶)/i, advice: '先從官方網站自行查電話，不要使用訊息中的聯絡方式。' },
    { id: 'secrecy', label: '要求保密或阻止向親友查證', category: '心理操控', weight: 18, re: /(不要告訴|不得告知|保密|不能跟家人說|不要報警|保持通話)/i, advice: '要求保密是常見控制手法，請立刻找可信任的人一起查證。' },
    { id: 'job', label: '可疑高薪工作或代收款項', category: '求職詐騙', weight: 22, re: /(高薪|輕鬆賺|在家工作|家庭代工|代收款|提供帳戶|出租帳戶|領錢轉交)/i, advice: '勿交付存摺、提款卡或帳戶，也不要替陌生人收付款。' },
    { id: 'romance', label: '交友後談投資、借款或包裹費', category: '交友詐騙', weight: 20, re: /(交友|戀愛|寶貝|親愛的).{0,30}(投資|借錢|匯款|包裹|海關|手續費)/i, advice: '未曾見面的人若談金錢，應停止付款並向親友查證。' }
  ];

  const officialDomains = Object.freeze({
    '165.npa.gov.tw': '165 全民防騙網',
    'npa.gov.tw': '內政部警政署',
    'gov.tw': '中華民國政府入口網',
    'moda.gov.tw': '數位發展部',
    'fsc.gov.tw': '金融監督管理委員會',
    'post.gov.tw': '中華郵政',
    'bot.com.tw': '臺灣銀行',
    'landbank.com.tw': '臺灣土地銀行',
    'esunbank.com': '玉山銀行',
    'ctbcbank.com': '中國信託商業銀行',
    'cathaybk.com.tw': '國泰世華銀行',
    'taishinbank.com.tw': '台新銀行'
  });

  const brandHints = [
    { brand: '165', terms: ['165'], domains: ['165.npa.gov.tw'] },
    { brand: '中華郵政', terms: ['post', '郵局'], domains: ['post.gov.tw'] },
    { brand: '臺灣銀行', terms: ['bot', 'taiwanbank'], domains: ['bot.com.tw'] },
    { brand: '玉山銀行', terms: ['esun'], domains: ['esunbank.com'] },
    { brand: '中國信託', terms: ['ctbc'], domains: ['ctbcbank.com'] },
    { brand: '國泰世華', terms: ['cathay'], domains: ['cathaybk.com.tw'] },
    { brand: '台新銀行', terms: ['taishin'], domains: ['taishinbank.com.tw'] }
  ];

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function levelFor(score) { return score >= 70 ? '高風險' : score >= 35 ? '中度風險' : '需留意'; }

  function analyzeText(input) {
    const text = String(input || '').trim();
    if (!text) return { ok: false, error: '請先貼上要檢查的訊息。' };
    if (text.length > 12000) return { ok: false, error: '文字過長，請縮短至 12,000 字元以內。' };
    const indicators = [];
    let score = 0;
    for (const rule of textRules) {
      if (rule.re.test(text)) {
        score += rule.weight;
        indicators.push({ id: rule.id, label: rule.label, category: rule.category, weight: rule.weight, advice: rule.advice });
      }
    }
    if (/https?:\/\/|www\./i.test(text)) {
      score += 8;
      indicators.push({ id: 'embedded-link', label: '訊息包含連結，請另外檢查網址', category: '釣魚風險', weight: 8, advice: '不要直接點擊；可複製網址到本平台的網址檢測。' });
    }
    score = clamp(score, indicators.length ? 15 : 5, 100);
    return {
      ok: true,
      score,
      level: levelFor(score),
      indicators,
      summary: indicators.length
        ? `發現 ${indicators.length} 項常見詐騙訊號；請先停止付款、點擊或提供資料。`
        : '未發現明顯的規則型訊號，但不代表內容一定安全；仍應透過官方管道查證。',
      nextSteps: ['先停止匯款、點擊連結或提供資料', '自行查找官方電話或官網，不使用對方提供的聯絡方式', '與可信任的親友共同查證；在臺灣可撥 165 諮詢']
    };
  }

  function normalizeUrl(input) {
    const raw = String(input || '').trim();
    if (!raw) throw new Error('請先輸入網址。');
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  }

  function hostMatches(hostname, domain) {
    const host = hostname.toLowerCase().replace(/\.$/, '');
    const base = domain.toLowerCase();
    return host === base || host.endsWith(`.${base}`);
  }

  function findOfficial(hostname) {
    const entries = Object.entries(officialDomains).sort((a, b) => b[0].length - a[0].length);
    return entries.find(([domain]) => hostMatches(hostname, domain)) || null;
  }

  function isIp(hostname) {
    return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(':');
  }

  function analyzeUrl(input) {
    let url;
    try { url = normalizeUrl(input); } catch (error) { return { ok: false, error: error.message || '網址格式不正確。' }; }
    if (!['http:', 'https:'].includes(url.protocol)) return { ok: false, error: '只支援 http 或 https 網址。' };
    const host = url.hostname.toLowerCase();
    const indicators = [];
    let score = 0;
    const add = (id, label, weight, advice) => { score += weight; indicators.push({ id, label, weight, advice }); };
    if (url.protocol !== 'https:') add('no-https', '未使用 HTTPS 加密連線', 15, '不要在此頁輸入帳號、密碼或付款資料。');
    if (url.username || url.password) add('credentials', '網址內嵌帳號資訊，可能用來混淆真正網域', 28, '確認 @ 符號後方才是真正連線的網域。');
    if (isIp(host)) add('ip-host', '以 IP 位址取代一般網域名稱', 25, '官方服務通常使用可辨識的正式網域。');
    if (host.includes('xn--')) add('punycode', '網址含 Punycode，外觀可能仿冒其他文字', 22, '逐字核對網域，勿只看頁面標誌。');
    const labels = host.split('.');
    if (labels.length > 5) add('many-subdomains', '子網域層級過多，可能刻意混淆', 12, '從最右側往左辨認註冊網域。');
    if (/\.(top|xyz|click|work|support|live|shop|vip|loan|win)$/i.test(host)) add('risky-tld', '使用常被濫用的網域結尾', 14, '網域結尾本身不能定罪，但應提高警覺並查證。');
    if (/(login|verify|secure|account|payment|wallet|otp|update|signin|bank)/i.test(url.pathname + url.search)) add('sensitive-path', '路徑含登入、付款或驗證字樣', 10, '先從官方 App 或自行輸入的官網入口進入。');
    if (/(%00|%0d|%0a)/i.test(url.href)) add('encoded-control', '網址含異常控制字元編碼', 25, '不要開啟此網址。');

    const official = findOfficial(host);
    for (const item of brandHints) {
      const mentions = item.terms.some(term => host.includes(term));
      const valid = item.domains.some(domain => hostMatches(host, domain));
      if (mentions && !valid) add(`brand-${item.brand}`, `網域疑似使用「${item.brand}」相關字樣，但不是內建名錄中的官方網域`, 28, '請自行搜尋官方網站，勿從訊息連結進入。');
    }
    score = clamp(score, indicators.length ? 15 : 5, 100);
    return {
      ok: true,
      normalizedUrl: url.href,
      hostname: host,
      score,
      level: levelFor(score),
      official: official ? { domain: official[0], name: official[1] } : null,
      indicators,
      didFetch: false,
      summary: official && score < 35
        ? `網域符合內建官方名錄：${official[1]}。仍請核對完整網址與頁面內容。`
        : indicators.length
          ? `發現 ${indicators.length} 項可疑網址特徵；請勿直接登入、付款或提供資料。`
          : '未發現明顯的網址格式風險，但這不等於網站一定安全。'
    };
  }

  return { analyzeText, analyzeUrl, officialDomains };
});
