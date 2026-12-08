'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeText, analyzeUrl } = require('../public/core.js');

test('高風險投資訊息會辨識多項訊號', () => {
  const result = analyzeText('老師有內線消息，保證獲利，請立即匯款 10 萬元加入 VIP 投資群，不要告訴家人');
  assert.equal(result.ok, true); assert.equal(result.level, '高風險'); assert.ok(result.score >= 70); assert.ok(result.indicators.length >= 4);
});
test('一般訊息不會被宣稱為安全', () => {
  const result = analyzeText('明天下午三點在圖書館見面');
  assert.equal(result.ok, true); assert.equal(result.score, 5); assert.match(result.summary, /不代表.*安全/);
});
test('拒絕空白與過長文字', () => {
  assert.equal(analyzeText('').ok, false); assert.equal(analyzeText('a'.repeat(12001)).ok, false);
});
test('可辨識內建官方網域與子網域', () => {
  const result = analyzeUrl('https://165.npa.gov.tw/');
  assert.equal(result.ok, true); assert.equal(result.official.name, '165 全民防騙網'); assert.equal(result.didFetch, false);
});
test('仿冒品牌與 IP 登入網址提高風險', () => {
  const brand = analyzeUrl('http://esun-secure-login.example.xyz/login/verify');
  assert.equal(brand.ok, true); assert.ok(brand.score >= 60); assert.ok(brand.indicators.some(i => i.id === 'brand-玉山銀行'));
  const ip = analyzeUrl('http://192.0.2.1/login/verify');
  assert.ok(ip.indicators.some(i => i.id === 'ip-host'));
});
test('拒絕非 HTTP(S) 協定', () => assert.equal(analyzeUrl('javascript:alert(1)').ok, false));
