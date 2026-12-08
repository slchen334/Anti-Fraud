'use strict';
const $ = selector => document.querySelector(selector);
const modelDefaults = { gemini: 'gemini-2.0-flash', groq: 'llama-3.3-70b-versatile', openai: 'gpt-4o-mini', anthropic: 'claude-3-5-haiku-latest' };
let imageDataUrl = null;

function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' }[ch])); }
function riskClass(level) { return level === '高風險' ? 'high' : level === '中度風險' ? 'medium' : 'low'; }
function showError(element, message) { element.hidden = false; element.className = 'result high'; element.innerHTML = `<h3>無法完成</h3><p>${escapeHtml(message)}</p>`; element.focus?.(); }
function renderRisk(element, data, isUrl) {
  element.hidden = false; element.className = `result ${riskClass(data.level)}`;
  const official = isUrl && data.official ? `<p><strong>內建名錄比對：</strong>${escapeHtml(data.official.name)}（${escapeHtml(data.official.domain)}）</p>` : '';
  const items = data.indicators.length ? `<h4>發現的訊號</h4><ul class="indicator-list">${data.indicators.map(i => `<li><strong>${escapeHtml(i.label)}</strong><br>${escapeHtml(i.advice)}</li>`).join('')}</ul>` : '<p>規則檢測沒有找到明顯訊號；請勿因此省略官方查證。</p>';
  const noFetch = isUrl ? '<p class="muted">本次只分析網址文字，沒有開啟或連線至該網站。</p>' : '';
  element.innerHTML = `<h3>${escapeHtml(data.level)}</h3><div class="score">${data.score} / 100</div><p>${escapeHtml(data.summary)}</p>${official}${items}${noFetch}<p><strong>提醒：</strong>此結果是風險提醒，不是安全認證或犯罪認定。</p>`;
  element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

$('#messageInput').addEventListener('input', e => $('#messageCount').textContent = `${e.target.value.length.toLocaleString()} / 12,000`);
$('#sampleMessage').addEventListener('click', () => { const value = '老師有內線消息，保證每天獲利 5%，請立即匯款 10 萬元加入 VIP 投資群組，不要告訴家人。'; $('#messageInput').value = value; $('#messageCount').textContent = `${value.length} / 12,000`; });
$('#textForm').addEventListener('submit', event => { event.preventDefault(); const data = ShouZhaLingCore.analyzeText($('#messageInput').value); data.ok ? renderRisk($('#textResult'), data, false) : showError($('#textResult'), data.error); });
$('#urlForm').addEventListener('submit', event => { event.preventDefault(); const data = ShouZhaLingCore.analyzeUrl($('#urlInput').value); data.ok ? renderRisk($('#urlResult'), data, true) : showError($('#urlResult'), data.error); });

$('#provider').addEventListener('change', event => $('#model').value = modelDefaults[event.target.value]);
$('#toggleKey').addEventListener('click', event => { const input = $('#apiKey'); const showing = input.type === 'text'; input.type = showing ? 'password' : 'text'; event.currentTarget.textContent = showing ? '顯示' : '隱藏'; event.currentTarget.setAttribute('aria-pressed', String(!showing)); });
$('#imageInput').addEventListener('change', event => {
  imageDataUrl = null; const file = event.target.files[0]; if (!file) return $('#imageStatus').textContent = '';
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024) { event.target.value = ''; return $('#imageStatus').textContent = '圖片格式不支援或超過 4 MB。'; }
  const reader = new FileReader(); reader.onload = () => { imageDataUrl = reader.result; $('#imageStatus').textContent = `已選擇：${file.name}（${(file.size/1024/1024).toFixed(1)} MB）`; }; reader.readAsDataURL(file);
});

$('#aiForm').addEventListener('submit', async event => {
  event.preventDefault(); const result = $('#aiResult'); const button = event.submitter; button.disabled = true; button.textContent = '分析中…';
  result.hidden = false; result.className = 'result'; result.innerHTML = '<p>正在等待 AI 供應商回應，請勿關閉頁面…</p>';
  try {
    const response = await fetch('api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: $('#provider').value, model: $('#model').value, apiKey: $('#apiKey').value, message: $('#aiMessage').value, image: imageDataUrl }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || 'AI 服務暫時無法使用。');
    result.className = 'result low'; result.innerHTML = `<h3>AI 輔助分析</h3><pre>${escapeHtml(data.analysis)}</pre><p><strong>提醒：</strong>AI 可能誤判；付款或提供資料前仍須透過官方管道查證。</p>`;
    $('#apiKey').value = '';
  } catch (error) { showError(result, error.message); }
  finally { button.disabled = false; button.textContent = '執行 AI 分析'; result.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
});

$('#shareButton').addEventListener('click', async () => {
  const payload = { title: '守詐零｜全民公益防詐平台', text: '可疑訊息先查再行動：免費、無廣告、免 Token 的防詐工具', url: location.href };
  try { if (navigator.share) await navigator.share(payload); else { await navigator.clipboard.writeText(location.href); $('#shareButton').textContent = '網址已複製'; setTimeout(() => $('#shareButton').textContent = '分享網站', 1800); } } catch (error) { if (error.name !== 'AbortError') alert('無法自動分享，請複製瀏覽器網址。'); }
});

(async function init() {
  try { const response = await fetch('api/config', { headers: { Accept: 'application/json' } }); const data = await response.json(); if (!data.aiProxy) throw new Error(); $('#aiAvailability').textContent = 'AI 代理已啟用'; $('#aiAvailability').className = 'status-dot ok'; }
  catch { $('#aiAvailability').textContent = '此站為純靜態版：基本功能可用，AI 需改用完整部署版'; $('#aiAvailability').className = 'status-dot off'; }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('service-worker.js').catch(() => {});
})();
