'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { handler } = require('../netlify/functions/api.js');
function event(method, path, body) { return { httpMethod: method, path, headers: { 'x-nf-client-connection-ip': '127.0.0.1' }, body: body === undefined ? null : JSON.stringify(body), isBase64Encoded: false }; }
test('Netlify health route', async () => { const r = await handler(event('GET','/.netlify/functions/api/health')); assert.equal(r.statusCode, 200); assert.equal(JSON.parse(r.body).runtime, 'netlify-functions'); });
test('Netlify config route', async () => { const r = await handler(event('GET','/api/config')); assert.equal(r.statusCode, 200); assert.ok(JSON.parse(r.body).providers.includes('gemini')); });
test('basic text API does not require a token', async () => { const r = await handler(event('POST','/.netlify/functions/api/basic/text',{text:'請立刻提供 OTP 驗證碼'})); const data=JSON.parse(r.body); assert.equal(r.statusCode,200); assert.ok(data.score>=35); });
test('basic URL API never fetches target URL', async () => { const r = await handler(event('POST','/.netlify/functions/api/basic/url',{url:'http://192.0.2.1/login'})); const data=JSON.parse(r.body); assert.equal(data.didFetch,false); assert.ok(data.indicators.some(i=>i.id==='ip-host')); });
test('AI endpoint refuses missing API key without provider call', async () => { const r = await handler(event('POST','/.netlify/functions/api/ai',{provider:'gemini',model:'gemini-2.0-flash',message:'測試'})); assert.equal(r.statusCode,400); assert.match(JSON.parse(r.body).error,/API Key/); });
test('invalid JSON is rejected', async () => { const e=event('POST','/.netlify/functions/api/basic/text'); e.body='{'; const r=await handler(e); assert.equal(r.statusCode,400); });
test('unknown API route returns 404', async () => { const r=await handler(event('POST','/.netlify/functions/api/missing',{})); assert.equal(r.statusCode,404); });
