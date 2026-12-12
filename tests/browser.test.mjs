import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const fixture = name => fileURLToPath(new URL('../experiments/fixtures/' + name, import.meta.url));
let server, browser, origin;

before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch();
});

after(async () => {
  try {
    await browser?.close();
  } finally {
    if (server) await new Promise(resolve => server.httpServer.close(resolve));
  }
});

const fixtures = [
  ['fictional-assessment-brief.txt', 'automated unit tests', 'Optional activities', 'TXT'],
  ['fictional-brief.docx', 'automated tests', 'Optional workshop', 'DOCX'],
  ['fictional-brief.pdf', 'Students must attach a test report.', 'Submission deadline', 'PDF']
];

for (const [name, body, heading, format] of fixtures) {
  test(format + ' fixture imports in the production app without uploads', async () => {
    const page = await browser.newPage();
    try {
      page.setDefaultTimeout(5000);
      const requests = [];
      const errors = [];
      const sockets = [];
      page.context().on('request', request => requests.push([request.method(), request.url(), request.postData()]));
      page.on('websocket', socket => sockets.push(socket.url()));
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(origin);
      await page.locator('input[type=file]').setInputFiles(fixture(name));
      await page.getByRole('heading', { name, exact: true }).waitFor();
      const reader = page.getByRole('region', { name: 'Reading document' });
      await reader.getByText(body, { exact: false }).waitFor();
      await reader.getByRole('heading', { name: heading, exact: true }).waitFor();
      const text = await reader.innerText();
      assert.ok(text.indexOf(body) < text.indexOf(heading));
      await page.getByRole('button', { name: /^Flagged/ }).click();
      if (format === 'PDF') {
        await reader.getByRole('heading', { name: 'Requirements', exact: true }).waitFor();
        await page.getByRole('button', { name: /The deadline is 15 January 2027.*Page 1/ }).waitFor();
        assert.equal(await page.getByRole('button', { name: /Submission deadline.*Jump to source/i }).count(), 0);
        assert.ok(requests.some(([, url]) => /\/pdf\.worker\.min-[^/]+\.mjs$/.test(url)));
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(requests.filter(([method, url, body]) => {
        const request = new URL(url);
        return method !== 'GET' || body !== null || request.origin !== origin || request.search ||
          !(request.pathname === '/' || request.pathname.startsWith('/assets/'));
      }), []);
      assert.deepEqual(sockets, []);
      assert.deepEqual(await page.evaluate(async () => [localStorage.length, sessionStorage.length, document.cookie,
        (await indexedDB.databases()).length, (await caches.keys()).length]), [0, 0, '', 0, 0]);
    } finally {
      await page.close();
    }
  });
}

test('welcome, import and About present research, format and privacy guidance', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    await page.getByRole('region', {name:'Reading workspace'}).getByText(/intended for demonstration and evaluation purposes only/).waitFor();
    assert.equal(await page.getByRole('complementary', {name:'Document navigation'}).count(), 0);
    const welcome = page.getByRole('region', {name:'Reading workspace'});
    await welcome.getByRole('heading', {name:'Open a document'}).waitFor();
    const picker = welcome.getByRole('group', {name:'Document import'});
    assert.match(await picker.getAttribute('aria-describedby'), /^import-guidance$/);
    await welcome.getByText(/Scanned PDFs are not currently supported/).waitFor();
    await welcome.getByText(/process documents in your browser without uploading/).waitFor();
    await page.getByRole('button', {name:'About Clearpath'}).press('Enter');
    const about = page.getByRole('region', {name:'About Clearpath'});
    const disclaimer = 'Clearpath is a prototype developed as part of an MEng Software Engineering research project. It is intended for demonstration and evaluation purposes only and should not be relied upon for important decisions.';
    await welcome.getByText(disclaimer,{exact:true}).waitFor();
    await about.getByText(disclaimer,{exact:true}).waitFor();
    await about.getByText('Academic Demonstration',{exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Open sample document'}).count(),0);
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await about.getByRole('heading', {name:'About Clearpath'}).waitFor();
  } finally { await page.close(); }
});

test('flagged warning stays above the scrolling list and entries still focus the source', async () => {
  const page = await browser.newPage({viewport:{width:390,height:500}});
  try {
    await page.goto(origin);
    await page.locator('input[type=file]').setInputFiles(fixture('fictional-assessment-brief.txt'));
    const flagButton = page.getByRole('button', {name:/^Flagged/});
    await flagButton.press('Enter');
    const panel = page.getByRole('region', {name:'Check the original document'});
    const warning = panel.getByText(/may miss important information or highlight something incorrectly/);
    await warning.scrollIntoViewIfNeeded();
    const before = await warning.boundingBox();
    const list = panel.locator('.signals-list');
    const scrollTop = await list.evaluate(element => {
      element.scrollTop = element.scrollHeight;
      return element.scrollTop;
    });
    assert.ok(scrollTop > 0);
    assert.deepEqual(await warning.boundingBox(), before);
    await panel.getByRole('button', {name:/Jump to source/}).last().press('Enter');
    const source = page.locator('.reader-content .text-block:focus');
    assert.equal(await source.count(), 1);
    assert.equal(await flagButton.getAttribute('aria-expanded'), 'true');
    await flagButton.press('Enter');
    assert.equal(await flagButton.getAttribute('aria-expanded'), 'false');
    await warning.waitFor({state:'hidden'});
    await flagButton.press('Enter');
    await warning.waitFor();
    await page.getByRole('button', {name:/^Outline/}).press('Enter');
    await warning.waitFor({state:'hidden'});

    await page.locator('input[type=file]').setInputFiles({name:'no-flags.txt',mimeType:'text/plain',buffer:Buffer.from('The ferry leaves the pier at dusk.')});
    await page.getByRole('heading', {name:'no-flags.txt'}).waitFor();
    await flagButton.press('Enter');
    await warning.waitFor();
    await panel.getByText('No possible deadlines or requirements detected.').waitFor();
  } finally { await page.close(); }
});

test('desktop outline and reading settings can be opened and closed independently', async () => {
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  try {
    await page.goto(origin);
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    const outline = page.getByRole('button', {name:'Outline',exact:true});
    const settings = page.getByRole('button', {name:'Reading settings',exact:true});
    const reader = page.getByRole('region', {name:'Reading document'});
    const navigation = page.getByRole('complementary', {name:'Document navigation'});
    const controls = page.getByRole('region', {name:'Reading settings'});
    assert.equal(await outline.getAttribute('aria-expanded'), 'false');
    assert.equal(await settings.getAttribute('aria-expanded'), 'false');
    const initial = await reader.boundingBox();
    await outline.press('Enter');
    const sidebar = await navigation.boundingBox();
    const withOutline = await reader.boundingBox();
    assert.ok(sidebar.x + sidebar.width < withOutline.x);
    assert.ok(withOutline.width < initial.width);
    await settings.press('Enter');
    await controls.getByRole('slider', {name:'Text size',exact:true}).waitFor();
    await outline.press('Enter');
    await navigation.waitFor({state:'hidden'});
    assert.equal(await settings.getAttribute('aria-expanded'), 'true');
    await settings.press('Enter');
    await controls.waitFor({state:'hidden'});
    assert.equal((await reader.boundingBox()).width, initial.width);
    await page.getByRole('button', {name:'Clear',exact:true}).press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Open a document');
  } finally { await page.close(); }
});

test('uploaded regression fixture opens in dark mode and keeps other themes available', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    const shell = page.locator('.app-shell');
    assert.equal(await shell.getAttribute('data-theme'), 'dark');
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await page.getByRole('heading', {name:'fictional-assessment-brief.txt'}).waitFor();
    const reader = page.getByRole('region', {name:'Reading document'});
    await reader.getByRole('heading',{name:'Background'}).waitFor();
    assert.ok(await reader.evaluate(element => element.classList.contains('reader-dark')));
    await page.getByRole('button', {name:'Reading settings',exact:true}).press('Enter');
    await page.getByRole('button', {name:'Guided',exact:true}).press('Enter');
    await page.getByRole('button', {name:'Reading settings',exact:true}).press('Enter');
    await page.getByRole('group', {name:'Reading focus controls'}).waitFor();
    assert.equal(await shell.getAttribute('data-theme'), 'dark');
    await page.getByRole('button', {name:/^Flagged/}).press('Enter');
    await page.getByText(/may miss important information/).waitFor();
    await page.getByRole('button', {name:/The submission deadline is 15 January 2027/}).press('Enter');
    assert.match(await reader.locator('.text-block:focus').innerText(), /submission deadline/);
    await page.getByRole('button', {name:'Reading settings',exact:true}).press('Enter');
    const background = page.getByRole('combobox', {name:'Background'});
    for (const [label, value] of [['Warm paper','paper'],['White','white'],['High contrast','high-contrast'],['Dark','dark']]) {
      await background.selectOption({label});
      assert.equal(await shell.getAttribute('data-theme'), value);
      assert.ok(await reader.evaluate((element, theme) => element.classList.contains('reader-' + theme), value));
    }
    await page.getByRole('button', {name:'High contrast',exact:true}).press('Enter');
    assert.equal(await background.inputValue(), 'high-contrast');
    await page.getByRole('button', {name:'Reset',exact:true}).press('Enter');
    assert.equal(await background.inputValue(), 'dark');
  } finally { await page.close(); }
});

test('Word import keeps inline formatting text and nested items in reading order', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('./nested-list.docx', import.meta.url)));
    await page.getByRole('heading', { name: 'nested-list.docx' }).waitFor();
    assert.deepEqual(await page.locator('.reader-content .list-text').allTextContents(), [
      '• Parent bold text', '• Nested item', '• Second parent'
    ]);
  } finally {
    await page.close();
  }
});

function makePdf(text) {
  const stream = text ? 'BT /F1 12 Tf 25 100 Td (' + text + ') Tj ET\n' : '';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
    return offset;
  });
  const xref = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  pdf += offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('');
  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(pdf, 'ascii');
}

test('PDF import accepts short text and rejects genuinely textless pages', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    const input = page.locator('input[type=file]');
    await input.setInputFiles({ name: 'short.pdf', mimeType: 'application/pdf', buffer: makePdf('Short note') });
    await page.getByRole('region', { name: 'Reading document' }).getByText('Short note').waitFor();
    await input.setInputFiles({ name: 'blank.pdf', mimeType: 'application/pdf', buffer: makePdf('') });
    await page.getByRole('alert').getByText(/no extractable text/i).waitFor();
    await page.getByRole('heading', { name: 'short.pdf' }).waitFor();
  } finally {
    await page.close();
  }
});

test('invalid PDF shows an error and a later import can succeed', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    const input = page.locator('input[type=file]');
    await input.setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a PDF') });
    await page.getByRole('alert').waitFor();
    await input.setInputFiles(fixture('fictional-brief.pdf'));
    await page.getByRole('heading', { name: 'fictional-brief.pdf' }).waitFor();
    assert.equal(await page.getByRole('alert').count(), 0);
  } finally {
    await page.close();
  }
});

test('clearing the reader supersedes a pending replacement import', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await page.getByRole('heading',{name:'fictional-assessment-brief.txt'}).waitFor();
    await page.evaluate(() => {
      File.prototype.text = () => new Promise(resolve => { window.finishImport = resolve; });
    });
    await page.locator('input[type=file]').setInputFiles(fixture('fictional-assessment-brief.txt'));
    await page.waitForFunction(() => typeof window.finishImport === 'function');
    await page.getByRole('button',{name:'Clear',exact:true}).click();
    await page.evaluate(() => window.finishImport('Stale document text.'));
    await page.getByRole('heading',{name:'Open a document'}).waitFor();
    assert.equal(await page.getByText('Stale document text.').count(),0);
  } finally { await page.close(); }
});

test('keyboard outline navigation focuses the source without adding paragraph tab stops', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await page.getByRole('button', { name: 'Reading settings' }).press('Enter');
    await page.getByRole('button', { name: 'Guided', exact: true }).click();
    await page.getByRole('button', { name: 'Outline', exact: true }).press('Enter');
    await page.getByRole('button', { name: 'Background', exact: true }).press('Enter');
    const reader = page.getByRole('region', { name: 'Reading document' });
    assert.equal(await reader.getByRole('heading', { name: 'Background' }).evaluate(el => el === document.activeElement), true);
    assert.equal(await reader.locator('.text-block[tabindex="0"]').count(), 0);
    await page.getByRole('checkbox', { name: /Show outline/ }).uncheck();
    assert.equal(await page.getByRole('button', { name: /^Flagged/ }).getAttribute('aria-expanded'), 'true');
  } finally {
    await page.close();
  }
});
