'use strict';
const core = require('../../public/core.js');
const { validateAiBody, providerRequest } = require('../../lib/ai-providers.js');

const MAX_BODY_BYTES = 6 * 1024 * 1024;
const rateBuckets = new Map();
const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};
function reply(statusCode, body) { return { statusCode, headers, body: JSON.stringify(body) }; }
function routeFromEvent(event) {
  const path = String(event.path || event.rawPath || '');
  const marker = '/.netlify/functions/api';
  if (path.startsWith(marker)) return path.slice(marker.length) || '/';
  if (path.startsWith('/api')) return path.slice(4) || '/';
  return path || '/';
}
function parseBody(event) {
  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : String(event.body || '');
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) throw Object.assign(new Error('請求內容過大。'), { status: 413 });
  try { return JSON.parse(raw || '{}'); } catch { throw Object.assign(new Error('請求內容不是有效的 JSON。'), { status: 400 }); }
}
function clientIp(event) { return String(event.headers?.['x-nf-client-connection-ip'] || event.headers?.['x-forwarded-for'] || 'unknown').split(',')[0].trim(); }
function allowAiRequest(event) {
  const key = clientIp(event), now = Date.now();
  const fresh = (rateBuckets.get(key) || []).filter(time => now - time < 10 * 60 * 1000);
  if (fresh.length >= 30) return false;
  fresh.push(now); rateBuckets.set(key, fresh); return true;
}
exports.handler = async event => {
  const route = routeFromEvent(event);
  try {
    if (event.httpMethod === 'GET' && route === '/health') return reply(200, { ok: true, service: '守詐零', version: '1.0.0', runtime: 'netlify-functions' });
    if (event.httpMethod === 'GET' && route === '/config') return reply(200, { ok: true, aiProxy: process.env.NO_AI_PROXY !== '1', providers: ['gemini', 'groq', 'openai', 'anthropic'] });
    if (event.httpMethod !== 'POST') return reply(405, { ok: false, error: '不支援此請求方式。' });
    const body = parseBody(event);
    if (route === '/basic/text') return reply(200, core.analyzeText(body.text));
    if (route === '/basic/url') return reply(200, core.analyzeUrl(body.url));
    if (route === '/ai') {
      if (process.env.NO_AI_PROXY === '1') return reply(503, { ok: false, error: '此部署未啟用 AI 代理；免 Token 基本功能仍可使用。' });
      if (!allowAiRequest(event)) return reply(429, { ok: false, error: '請求過於頻繁，請稍後再試。' });
      const input = validateAiBody(body);
      const analysis = await providerRequest(input);
      return reply(200, { ok: true, analysis });
    }
    return reply(404, { ok: false, error: '找不到此 API。' });
  } catch (error) {
    return reply(error.status || 500, { ok: false, error: error.message || '系統暫時無法處理請求。', providerStatus: error.providerStatus || undefined, requestId: error.requestId || undefined });
  }
};
