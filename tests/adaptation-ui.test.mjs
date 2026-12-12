import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
test('redesigned toolbar preserves text, override precedence and session resets', async () => {
  const server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await page.getByRole('button',{name:'Reading settings',exact:true}).press('Enter');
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
    assert.equal(await page.getByRole('region',{name:'Reading settings'}).count(),0);
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await page.getByRole('button',{name:'Reading settings',exact:true}).press('Enter');
    assert.equal(await mode.getByRole('button',{name:'Standard'}).getAttribute('aria-pressed'),'true');
    assert.equal(await focus.isChecked(),false);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.httpServer.close(resolve));
  }
});
