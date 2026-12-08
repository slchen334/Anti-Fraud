'use strict';
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || 45000);
const SYSTEM_PROMPT = `你是臺灣公益防詐分析助手。只做風險辨識與安全建議，不宣稱對方犯罪，也不保證安全。請用繁體中文，依序輸出：1. 風險等級（高／中／需留意）；2. 可疑訊號與引用內容；3. 立即可做的三項安全措施；4. 仍需查證之處。提醒勿匯款、勿交付 OTP／密碼、改由自行找到的官方管道查證，必要時撥 165 或 110。不得要求使用者提供更多敏感個資。`;

function validateAiBody(body) {
  const provider = String(body.provider || '').toLowerCase();
  const apiKey = String(body.apiKey || '').trim();
  const model = String(body.model || '').trim();
  const message = String(body.message || '').trim();
  const image = body.image || null;
  if (!['gemini', 'groq', 'openai', 'anthropic'].includes(provider)) throw Object.assign(new Error('請選擇支援的 AI 供應商。'), { status: 400 });
  if (!apiKey || apiKey.length > 512) throw Object.assign(new Error('請輸入有效的 API Key。'), { status: 400 });
  if (!/^[A-Za-z0-9._:/-]{1,120}$/.test(model)) throw Object.assign(new Error('模型名稱格式不正確。'), { status: 400 });
  if (!message || message.length > 12000) throw Object.assign(new Error('分析內容不可空白，且須在 12,000 字元內。'), { status: 400 });
  if (image) {
    if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(String(image))) throw Object.assign(new Error('只接受 PNG、JPEG 或 WebP 圖片。'), { status: 400 });
    if (String(image).length > 5.5 * 1024 * 1024) throw Object.assign(new Error('圖片過大，請縮小至 4 MB 以內。'), { status: 400 });
  }
  return { provider, apiKey, model, message, image };
}
function splitDataUrl(dataUrl) {
  if (!dataUrl) return null;
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(dataUrl);
  return match ? { mediaType: match[1], data: match[2] } : null;
}
async function providerRequest({ provider, apiKey, model, message, image }) {
  const imageData = splitDataUrl(image);
  let url, headers, payload, extract;
  if (provider === 'gemini') {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    headers = { 'Content-Type': 'application/json' };
    const parts = [{ text: `${SYSTEM_PROMPT}\n\n待分析內容：\n${message}` }];
    if (imageData) parts.push({ inlineData: { mimeType: imageData.mediaType, data: imageData.data } });
    payload = { contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2, maxOutputTokens: 1200 } };
    extract = data => data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
  } else if (provider === 'anthropic') {
    url = 'https://api.anthropic.com/v1/messages';
    headers = { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' };
    const content = [];
    if (imageData) content.push({ type: 'image', source: { type: 'base64', media_type: imageData.mediaType, data: imageData.data } });
    content.push({ type: 'text', text: message });
    payload = { model, max_tokens: 1200, temperature: 0.2, system: SYSTEM_PROMPT, messages: [{ role: 'user', content }] };
    extract = data => data?.content?.map(p => p.text || '').join('\n').trim();
  } else {
    url = provider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
    headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` };
    const userContent = imageData ? [{ type: 'text', text: message }, { type: 'image_url', image_url: { url: image } }] : message;
    payload = { model, temperature: 0.2, max_tokens: 1200, messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userContent }] };
    extract = data => data?.choices?.[0]?.message?.content?.trim();
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload), signal: controller.signal });
    if (!response.ok) {
      const requestId = response.headers.get('x-request-id') || response.headers.get('request-id') || null;
      const error = new Error(response.status === 401 || response.status === 403 ? 'API Key 無效或沒有此模型的權限。' : response.status === 429 ? '供應商目前已達使用額度或速率限制。' : 'AI 供應商暫時無法完成請求。');
      error.status = response.status >= 500 ? 502 : 400; error.providerStatus = response.status; error.requestId = requestId; throw error;
    }
    const data = await response.json();
    const text = extract(data);
    if (!text) throw Object.assign(new Error('AI 供應商沒有回傳可顯示的分析內容。'), { status: 502 });
    return text;
  } catch (error) {
    if (error.name === 'AbortError') throw Object.assign(new Error('AI 供應商回應逾時，請稍後再試。'), { status: 504 });
    throw error;
  } finally { clearTimeout(timer); }
}
module.exports = { validateAiBody, providerRequest };
