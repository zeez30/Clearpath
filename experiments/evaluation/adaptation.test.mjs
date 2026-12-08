import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { analyseDocument, getEffectiveSettings, suggestAdaptation } from '../../src/core/adaptation.ts';
import { createDocument } from '../../src/core/document.ts';

const baseline = {words:100, headings:2, paragraphs:4, longParagraphs:0, averageParagraphLength:100, signals:[]};
const cases = [
  ['standard fallback', {}, 'standard', /standard layout/],
  ['average equal to threshold', {averageParagraphLength:320}, 'standard', /standard layout/],
  ['average above threshold', {averageParagraphLength:321}, 'guided', /long passages/],
  ['one long paragraph', {longParagraphs:1}, 'standard', /standard layout/],
  ['two long paragraphs', {longParagraphs:2}, 'guided', /long passages/],
  ['600 words and one heading', {words:600,headings:1}, 'standard', /standard layout/],
  ['601 words and one heading', {words:601,headings:1}, 'guided', /limited section headings/],
  ['601 words and two headings', {words:601,headings:2}, 'standard', /standard layout/],
  ['density wins over limited headings', {words:601,headings:1,longParagraphs:2}, 'guided', /long passages/]
];
for (const [name, properties, profile, reason] of cases) {
  test(name, () => {
    const actual = suggestAdaptation({...baseline, ...properties});
    assert.equal(actual.profile, profile);
    assert.match(actual.reason, reason);
  });
}

test('351 characters counts as long while 350 does not', () => {
  const doc = createDocument('boundary','txt', [350,351].map(length => ({kind:'paragraph', text:'x'.repeat(length)})));
  assert.equal(analyseDocument(doc).longParagraphs, 1);
});

test('manual false and zero override guided preset without changing later defaults', () => {
  const guided = getEffectiveSettings('guided');
  const manual = getEffectiveSettings('guided', {focus:false, letterSpacing:0, width:85, theme:'dark'});
  assert.deepEqual(manual, {...guided, focus:false,letterSpacing:0,width:85,theme:'dark'});
  assert.deepEqual(getEffectiveSettings('guided'), guided);
});

test('settings preserve content, profile switches discard overrides, and import and clear reset the reader', async () => {
  const server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
    await page.getByRole('button',{name:'Open sample document'}).click();
    const content = page.locator('.reader-content');
    const before = await content.locator('.text-block').allTextContents();
    await page.getByRole('button',{name:'Guided',exact:true}).click();
    const focus = page.getByRole('checkbox',{name:/Paragraph focus/});
    const mode = page.getByRole('group',{name:'Reading mode'});
    await focus.uncheck();
    await page.getByRole('combobox',{name:'Font family'}).selectOption('Tahoma');
    assert.equal(await focus.isChecked(), false);
    await mode.getByRole('button',{name:'High contrast'}).click();
    await mode.getByRole('button',{name:'Guided'}).click();
    assert.equal(await focus.isChecked(), true);
    assert.equal(await page.getByRole('combobox',{name:'Font family'}).inputValue(), 'Verdana');
    assert.deepEqual(await content.locator('.text-block').allTextContents(), before);
    await page.locator('input[type=file]').setInputFiles({name:'reset.txt', mimeType:'text/plain', buffer:Buffer.from('The ferry leaves the pier at dusk.')});
    await page.getByRole('heading',{name:'reset.txt'}).waitFor();
    assert.equal(await mode.getByRole('button',{name:'Standard'}).getAttribute('aria-pressed'),'true');
    assert.equal(await focus.isChecked(),false);
    await page.getByRole('button',{name:'Clear',exact:true}).click();
    assert.equal(await content.count(),0);
    assert.equal(await focus.isChecked(),false);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.httpServer.close(resolve));
  }
});
