import assert from 'node:assert/strict';
const base = process.env.QR_TEST_BASE_URL?.replace(/\/$/, '');
const key = process.env.QR_TEST_API_KEY;
if (!base || !key || process.env.QR_TEST_ALLOW_WRITE !== '1') throw new Error('Set QR_TEST_BASE_URL, QR_TEST_API_KEY and QR_TEST_ALLOW_WRITE=1. Use isolated Firebase. This creates a persistent test record.');
const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
const api = `${base}/api/v1/qr`;
async function call(url, opts, expected) {
  const r = await fetch(url, { ...opts, headers });
  const body = await r.json();
  assert.equal(r.status, expected, JSON.stringify(body).slice(0,400));
  assert.equal(body.success, true);
  return body.data;
}
const first = await call(api, { method:'POST', body:JSON.stringify({ url:'https://example.com/qr-smoke', format:'png', size:512 }) }, 201);
assert.match(first.shortId, /^[A-Za-z0-9]{6}$/);
assert.equal(first.qrData, `${base}/r/${first.shortId}`, 'Configure NEXT_PUBLIC_BASE_URL to this isolated test origin.');
assert.match(first.qrImage, /^data:image\/png;base64,/);
assert.equal(Buffer.from(first.qrImage.split(',')[1],'base64').subarray(0,8).toString('hex'), '89504e470d0a1a0a');
const read = await call(`${api}/${first.shortId}?format=svg&size=512`, {}, 200);
assert.match(Buffer.from(read.qrImage.split(',')[1],'base64').toString('utf8'), /<svg\b/);
const changed = await call(`${api}/${first.shortId}`, { method:'PATCH', body:JSON.stringify({url:'https://example.org/qr-smoke-updated'}) }, 200);
assert.equal(changed.qrData,first.qrData);
const r = await fetch(first.qrData, {redirect:'manual'});
assert.equal(r.status,307);
assert.equal(r.headers.get('location'),'https://example.org/qr-smoke-updated');
console.log('Smoke test passed. Test record:', first.shortId);
