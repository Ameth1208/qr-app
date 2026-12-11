const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..', 'src');
const mocks = new Map();
const loaded = new Map();
function load(relative) {
  const file = path.resolve(root, relative);
  if (loaded.has(file)) return loaded.get(file).exports;
  const mod = { exports: {} };
  loaded.set(file, mod);
  const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true } });
  assert.ok(!diagnostics.some(d => d.category === ts.DiagnosticCategory.Error), file);
  function localRequire(name) {
    if (mocks.has(name)) return mocks.get(name);
    if (name.startsWith('@/')) return load(name.slice(2) + '.ts');
    if (name.startsWith('.')) return load(path.relative(root, path.resolve(path.dirname(file), name)) + '.ts');
    return require(name);
  }
  new Function('require', 'module', 'exports', outputText)(localRequire, mod, mod.exports);
  return mod.exports;
}
const c = load('lib/qr/contracts.ts');
const h = load('lib/qr/http.ts');
const key = 'test-key-not-a-real-credential-000000';
process.env.QR_API_KEY = key;
process.env.NEXT_PUBLIC_BASE_URL = 'https://qrz.vercel.app';
const req = (url, body, token = key) => new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(body) });

test('existing QR path is unchanged, including case', () => {
  assert.equal(c.shortLink('aB3kL9'), 'https://qrz.vercel.app/r/aB3kL9');
  assert.equal(c.shortLink('aB3kL9','https://example.org/'), 'https://example.org/r/aB3kL9');
  assert.throws(() => c.shortLink('aB3kL9','https://example.org/foo'), e => e.code === 'INVALID_BASE_URL');
});
test('rejects malformed codes and unsafe destination schemes', () => {
  for (const s of ['javascript:alert(1)', 'data:text/html,hi', 'https://user:password@example.com', 'not-a-url', '']) assert.throws(() => c.validateUrl(s), e => e.code === 'INVALID_URL');
  assert.throws(() => c.validateId('../abc'), e => e.status === 404);
  assert.equal(c.validateUrl('https://example.com/a?x=1#b'), 'https://example.com/a?x=1#b');
});
test('image options validate format and resource limits', () => {
  assert.deepEqual(c.imageOptions(), { format: 'png', size: 512 });
  assert.deepEqual(c.imageOptions('svg', 128), { format: 'svg', size: 128 });
  for (const size of [127, 2049, 129.5, '512']) assert.throws(() => c.imageOptions('png', size), e => e.code === 'INVALID_SIZE');
  assert.throws(() => c.imageOptions('exe'), e => e.code === 'INVALID_FORMAT');
});
test('API authentication accepts correct key, rejects absent or wrong keys', () => {
  assert.doesNotThrow(() => h.authorize(req('https://example.com', {})));
  assert.throws(() => h.authorize(req('https://example.com', {}, 'wrong')), e => e.status === 401);
  assert.throws(() => h.authorize(new Request('https://example.com')), e => e.status === 401);
});
test('API fails closed when no administrative key is configured', () => {
  delete process.env.QR_API_KEY;
  try { assert.throws(() => h.authorize(req('https://example.com', {})), e => e.status === 503); }
  finally { process.env.QR_API_KEY = key; }
});
test('parses JSON object and rejects wrong media type, bad JSON or oversized body', async () => {
  assert.deepEqual(await h.readJson(req('https://example.com', { url: 'https://example.com' })), { url: 'https://example.com' });
  await assert.rejects(h.readJson(req('https://example.com', [])), e => e.code === 'INVALID_BODY');
  await assert.rejects(h.readJson(req('https://example.com', { url: 'x'.repeat(17000) })), e => e.status === 413);
  await assert.rejects(h.readJson(new Request('https://example.com', { method:'POST', body:'text' })), e => e.status === 415);
  await assert.rejects(h.readJson(new Request('https://example.com', { method:'POST', headers:{'content-type':'application/json'},body:'{' })), e => e.code === 'INVALID_JSON');
});

// Test the actual route handlers and shared service with an in-memory persistence/image adapter.
// These are NOT tests against the Firebase or QR encoder libraries.
const records = new Map();
let creates = 0;
mocks.set('../firebase-actions', {
  createShortUrl: async originalUrl => { creates++; const record = { shortId:'aB3kL9', originalUrl, clicks:0 }; records.set(record.shortId, record); return record; },
  getShortUrl: async id => records.get(id) || null,
  updateShortUrl: async (id, originalUrl) => { const record = records.get(id); if (!record) throw new c.QrError(404,'NOT_FOUND','Not found'); record.originalUrl = originalUrl; return record; },
});
mocks.set('@/lib/qr/render', { renderQr: async (data, opts) => `mock:${opts.format}:${data}` });
const create = load('app/api/v1/qr/route.ts');
const item = load('app/api/v1/qr/[id]/route.ts');
const action = load('app/actions/qr-actions.ts');
const url = 'https://example.com/api/v1/qr';
const ctx = { params: Promise.resolve({ id:'aB3kL9' }) };

test('creation returns code, original URL and image rendered from short URL, not destination', async () => {
  const response = await create.POST(req(url, { url:'https://example.com/long/path', size:256, format:'svg' }));
  assert.equal(response.status,201);
  const { data } = await response.json();
  assert.equal(data.shortId,'aB3kL9');
  assert.equal(data.qrData,'https://qrz.vercel.app/r/aB3kL9');
  assert.equal(data.qrImage,'mock:svg:https://qrz.vercel.app/r/aB3kL9');
});
test('invalid or unauthorized creation does not write a record', async () => {
  const previous = creates;
  assert.equal((await create.POST(req(url, {url:'https://example.com'},'bad'))).status,401);
  assert.equal((await create.POST(req(url, {url:'javascript:alert(1)'}))).status,400);
  assert.equal((await create.POST(req(url, {url:'https://example.com',format:'invalid'}))).status,400);
  assert.equal(creates,previous);
});
test('GET can regenerate an SVG without changing the destination', async () => {
  const response = await item.GET(new Request(`${url}/aB3kL9?format=svg&size=1024`,{headers:{authorization:`Bearer ${key}`}}),ctx);
  assert.equal(response.status,200);
  const { data } = await response.json();
  assert.equal(data.size,1024);
  assert.equal(data.originalUrl,'https://example.com/long/path');
});
test('PATCH changes only destination and preserves the short URL', async () => {
  const response = await item.PATCH(req(`${url}/aB3kL9`,{url:'https://example.org/new'}),ctx);
  assert.equal(response.status,200);
  const { data } = await response.json();
  assert.equal(data.originalUrl,'https://example.org/new');
  assert.equal(data.qrData,'https://qrz.vercel.app/r/aB3kL9');
});
test('missing code returns 404 and private responses are not cached', async () => {
  const response = await item.GET(new Request(`${url}/XXXXXX`,{headers:{authorization:`Bearer ${key}`}}),{params:Promise.resolve({id:'XXXXXX'})});
  assert.equal(response.status,404);
  assert.equal(response.headers.get('cache-control'),'no-store');
});
test('existing server action uses the same service and preserves response fields', async () => {
  const form = new FormData(); form.set('longUrl','https://example.com/from-ui');
  const response = await action.createDynamicQR(form);
  assert.equal(response.success,true);
  assert.equal(response.data.qrData,'https://qrz.vercel.app/r/aB3kL9');
  assert.equal(response.data.originalUrl,'https://example.com/from-ui');
});

const studio = load('lib/qr/studio-content.ts');
const fields = { type:'website',url:'https://example.com/catalogue',text:'',wifi:{ssid:'',password:'',encryption:'WPA'},card:{firstName:'',lastName:'',phone:'',email:''} };
test('studio normalizes web destinations without changing the public redirect contract', () => {
 assert.equal(studio.contentPayload({...fields,url:' https://example.com '},'dynamic'),'https://example.com/');
 assert.throws(()=>studio.contentPayload({...fields,url:'javascript:alert(1)'},'dynamic'));
});
test('studio keeps text and private Wi-Fi/vCard data static', () => {
 for(const type of ['text','wifi','vcard']) assert.throws(()=>studio.contentPayload({...fields,type},'dynamic'));
 assert.equal(studio.contentPayload({...fields,type:'text',text:'Hello QR'},'static'),'Hello QR');
 assert.equal(studio.contentPayload({...fields,type:'wifi',wifi:{ssid:'My;Net',password:'p;a',encryption:'WPA'}},'static'),'WIFI:T:WPA;S:My\\;Net;P:p\\;a;;');
 assert.equal(studio.contentPayload({...fields,type:'wifi',wifi:{ssid:'Public',password:'do-not-encode',encryption:'nopass'}},'static'),'WIFI:T:nopass;S:Public;P:;;');
 assert.match(studio.contentPayload({...fields,type:'vcard',card:{firstName:'Ana',lastName:'Pérez',phone:'123',email:'a@example.com'}},'static'),/FN:Ana Pérez/);
});
test('studio rejects empty and oversized static content by UTF-8 byte length', () => {
 assert.throws(()=>studio.contentPayload({...fields,type:'text',text:'   '},'static'));
 assert.throws(()=>studio.contentPayload({...fields,type:'text',text:'é'.repeat(501)},'static'));
 assert.equal(studio.contentPayload({...fields,type:'text',text:'é'.repeat(500)},'static').length,500);
 assert.throws(()=>studio.contentPayload({...fields,type:'wifi'},'static'));
 assert.throws(()=>studio.contentPayload({...fields,type:'vcard'},'static'));
});
