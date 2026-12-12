import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cpus, version } from 'node:os';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

const fixture = name => fileURLToPath(new URL('./fixtures/government/' + name, import.meta.url));
const fixtures = [
  [fixture('licensing-scheme.txt'), /You must obtain a licence from your local council/i, 'da72701683f611a0afe75c8d010754c052fde167b4dd58b4a6105e07332b27b9'],
  [fixture('pavement-site-notice.docx'), /for display by an applicant for a Pavement Licence/i, '8f76f45beed351e541fe9f12134979f6c926e253f1cd9c8a17da147e088cfa1d'],
  [fixture('licensing-order-2022-as-made.pdf'), /Licensing of Short-term Lets/i, '1aa7b1612d8b7973489619ec61351ef1b390ec9b28095dcd2bac6d2305b0d1a2']
];
const reference = process.env.CLEARPATH_EVALUATION_PDF;
const referenceHash = process.env.CLEARPATH_EVALUATION_PDF_SHA256;
let browser, server, origin;

before(async () => {
  server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
  origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});

async function evaluate(path, expected, expectedHash) {
  const name = basename(path);
  const bytes = readFileSync(path);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha256,expectedHash.toLowerCase(),name);
  const page = await browser.newPage({viewport:{width:390,height:844}});
  try {
    page.setDefaultTimeout(15000);
    const requests = [], errors = [], sockets = [];
    page.context().on('request', request => requests.push(request));
    page.on('pageerror', error => errors.push(error.message));
    page.on('websocket', socket => sockets.push(socket.url()));
    await page.goto(origin);
    await page.getByRole('heading',{name:'Open a document'}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Open sample document'}).count(),0);
    const samples = [];
    const reader = page.getByRole('region',{name:'Reading document'});
    for (let trial = 0; trial < 6; trial++) {
      if (trial) await page.getByRole('button',{name:'Clear',exact:true}).click();
      const start = performance.now();
      await page.locator('input[type=file]').setInputFiles(path);
      await page.getByRole('heading',{name,exact:true}).waitFor();
      await reader.locator('.text-block').first().waitFor();
      if (trial) samples.push(performance.now()-start);
    }
    const extracted = await reader.innerText();
    if (expected) assert.match(extracted,expected);
    assert.ok(extracted.length > 200);
    if (/\.pdf$/i.test(name)) await page.getByText(/PDF reading order can be incorrect/).waitFor();
    const settings = page.getByRole('button',{name:'Reading settings',exact:true});
    await settings.press('Enter');
    for (const [label,key] of [['Text size','--reader-size'],['Line spacing','--reader-leading'],['Letter spacing','--reader-tracking'],['Line width','--reader-width']]) {
      const current = await reader.evaluate((node,property)=>node.style.getPropertyValue(property),key);
      await page.getByRole('slider',{name:label,exact:true}).press('End');
      assert.notEqual(await reader.evaluate((node,property)=>node.style.getPropertyValue(property),key),current);
    }
    const reflow = await page.evaluate(() => [document.documentElement.scrollWidth,innerWidth]);
    assert.ok(reflow[0] <= reflow[1],String(reflow));
    const headings = await reader.getByRole('heading').allTextContents();
    const flags = await page.getByRole('button',{name:/^Flagged/}).innerText();
    await page.getByRole('button',{name:/^Flagged/}).click();
    const entries = page.locator('.signal-item');
    const signalCount = await entries.count();
    if (signalCount) {
      await entries.first().press('Enter');
      assert.equal(await reader.locator('.text-block:focus').count(),1);
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(sockets,[]);
    assert.deepEqual(requests.map(request => request.url()).filter(url => {
      const target = new URL(url);
      return target.origin !== origin || target.search || !(target.pathname==='/' || target.pathname.startsWith('/assets/'));
    }),[]);
    assert.ok(requests.every(request=>request.method()==='GET' && request.postData()===null));
    assert.deepEqual(await page.evaluate(async () => [localStorage.length,sessionStorage.length,document.cookie,
      (await indexedDB.databases()).length,(await caches.keys()).length]),[0,0,'',0,0]);
    const sorted = samples.slice().sort((a,b)=>a-b);
    console.log(JSON.stringify({name,sha256,bytes:bytes.length,browser:browser.version(),os:version(),
      node:process.version,cpu:cpus()[0]?.model.trim(),viewport:[390,844],
      characters:extracted.length,headings:headings.length,blocks:await reader.locator('.text-block').count(),
      flags,flagPreview:(await entries.allTextContents()).slice(0,4),
      samplesMs:samples.map(n=>+n.toFixed(2)),medianMs:+sorted[2].toFixed(2)}));
    await page.reload();
    await page.getByRole('heading',{name:'Open a document'}).waitFor();
    assert.equal(await reader.count(),0);
  } finally { await page.close(); }
}

for (const [path,expected,sha256] of fixtures) test('official fixture: ' + basename(path), async () => evaluate(path,expected,sha256));

test('original Scottish Government evaluation PDF', {
  skip: !reference || !referenceHash ? 'Set CLEARPATH_EVALUATION_PDF and CLEARPATH_EVALUATION_PDF_SHA256 for the archived edition.' : false
}, async () => {
  assert.match(referenceHash,/^[a-f0-9]{64}$/i);
  await evaluate(reference,/short.term lets/i,referenceHash);
});
