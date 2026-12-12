import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, totalmem, version } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { analyseDocument, suggestAdaptation } from '../src/core/adaptation.ts';

const fixtures = JSON.parse(readFileSync(new URL('./final-document-manifest.json',import.meta.url)));
const input = resolve(process.env.CLEARPATH_TEST_DOCUMENTS ?? '../Test_Documents');
const output = process.env.CLEARPATH_TEST_RESULTS && resolve(process.env.CLEARPATH_TEST_RESULTS);
const commit = process.env.CLEARPATH_EVALUATED_COMMIT ?? git(['rev-parse','HEAD']);
const rows = [];
let server, browser, origin, environment;

function git(args) {
  try { return execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); }
  catch { return null; }
}
before(async () => {
  server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
  origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch();
  environment = {os:version(),cpu:cpus()[0]?.model.trim(),ramBytes:totalmem(),
    browser:browser.version(),node:process.version,viewport:[1440,900],
    method:'One warm-up and five sequential runs. Time from Playwright setInputFiles to visible first reading block; includes automation and UI rendering.'};
  if (output) mkdirSync(join(output,'screenshots'),{recursive:true});
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve=>server.httpServer.close(resolve));
  if (output) writeFileSync(join(output,'evaluation-results.json'),
    JSON.stringify({commit,environment,documents:rows.map(({blocks,flags,outlineJump,...row})=>({
      ...row, outlineJumpVerified:Boolean(outlineJump),
      ...(flags && {flagCount:flags.length,deadlineFlags:flags.filter(flag=>flag.kind==='deadline').length,
        requirementFlags:flags.filter(flag=>flag.kind==='requirement').length})
    }))},null,2)+'\n');
});

async function capture(page,name) {
  if (!output) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo(0,0);
    await Promise.allSettled(document.getAnimations().map(animation=>animation.finished));
  });
  await page.screenshot({path:join(output,'screenshots',name+'.png')});
}

for (const [index, fixture] of fixtures.entries()) {
  const path = join(input,fixture.filename);
  const row = {...fixture,format:fixture.filename.split('.').at(-1).toLowerCase(),status:'missing'};
  rows.push(row);
  test(fixture.title,{skip:existsSync(path) ? false : 'Missing exact input: '+fixture.filename},async () => {
    row.status = 'failed';
    row.timingsMs = [];
    let page;
    try {
      const bytes = readFileSync(path);
      row.bytes = bytes.length;
      assert.equal(createHash('sha256').update(bytes).digest('hex'),fixture.sha256,'Wrong document edition or bytes');
      page = await browser.newPage({viewport:{width:1440,height:900}});
      page.setDefaultTimeout(20000);
      const requests = [], errors = [], sockets = [];
      page.context().on('request',request=>requests.push(request));
      page.on('pageerror',error=>errors.push(error.message));
      page.on('websocket',socket=>sockets.push(socket.url()));
      const reader = page.getByRole('region',{name:'Reading document'});
      await page.goto(origin);
      await page.getByRole('heading',{name:'Open a document'}).waitFor();
      if (index===0) await capture(page,'01-academic-disclaimer');
      for (let trial=0; trial<6; trial++) {
        if (trial) await page.getByRole('button',{name:'Clear',exact:true}).click();
        const started = performance.now();
        await page.locator('input[type=file]').setInputFiles(path);
        await page.getByRole('heading',{name:fixture.filename,exact:true}).waitFor();
        await reader.locator('.text-block').first().waitFor();
        if (trial) row.timingsMs.push(+(performance.now()-started).toFixed(2));
      }
      row.importSucceeded = true;
      row.medianMs = row.timingsMs.slice().sort((a,b)=>a-b)[2];
      row.blocks = await reader.locator('.text-block').evaluateAll(elements=>elements.map(node=>{
        const list = node.classList.contains('list-text');
        return {id:node.id,kind:node.tagName==='H2'?'heading':list?'list':'paragraph',
          text:list?node.textContent.replace(/^• /,''):node.textContent};
      }));
      const analysis = analyseDocument({name:fixture.filename,format:row.format,blocks:row.blocks,warnings:[]});
      row.words = analysis.words;
      assert.match(await page.locator('.document-stats').innerText(),new RegExp(analysis.words.toLocaleString('en-GB')+' words'));
      row.headingCount = analysis.headings;
      row.blockCount = row.blocks.length;
      row.listBlocks = row.blocks.filter(block=>block.kind==='list').length;
      row.extractionWarnings = await page.locator('.reading-workspace .warning-banner').allTextContents();
      row.recommendation = suggestAdaptation(analysis);
      const controls = page.getByRole('button',{name:'Reading settings',exact:true});
      await controls.press('Enter');
      const mode = page.getByRole('group',{name:'Reading mode'});
      const profile = name => mode.getByRole('button',{name,exact:true});
      if (row.recommendation.profile==='standard') await profile('Guided').click();
      await page.getByRole('button',{name:'Apply '+row.recommendation.profile,exact:true}).press('Enter');
      assert.equal(await profile(row.recommendation.profile==='guided'?'Guided':'Standard').getAttribute('aria-pressed'),'true');
      row.suggestionApplied = true;
      for (const name of ['High contrast','Standard','Guided']) {
        await profile(name).click();
        assert.equal(await profile(name).getAttribute('aria-pressed'),'true');
      }
      const size = page.getByRole('slider',{name:'Text size',exact:true});
      await size.press('End');
      assert.equal(await reader.evaluate(node=>node.style.getPropertyValue('--reader-size')),'28px');
      await page.getByRole('combobox',{name:'Font family'}).selectOption('Tahoma');
      assert.match(await reader.evaluate(node=>node.style.getPropertyValue('--reader-font')),/Tahoma/);
      if (index===0) await capture(page,'02-guidance-guided-settings');
      await profile('Standard').click();
      assert.equal(await size.inputValue(),'18');
      assert.equal(await page.getByRole('combobox',{name:'Font family'}).inputValue(),'Arial');
      const rendered = await reader.locator('.text-block').allTextContents();
      assert.deepEqual(rendered,row.blocks.map(block=>(block.kind==='list'?'• ':'')+block.text));
      await controls.press('Enter');
      await page.getByRole('button',{name:'Outline',exact:true}).press('Enter');
      const outline = page.getByRole('navigation',{name:'Document headings'}).getByRole('button');
      assert.equal(await outline.count(),row.headingCount);
      if (row.headingCount) {
        const heading = row.blocks.find(block=>block.kind==='heading');
        await outline.first().press('Enter');
        const source = page.locator('#'+heading.id);
        assert.equal(await source.evaluate(node=>node===document.activeElement&&node.matches(':focus-visible')),true);
        row.outlineJump = heading.text;
      }
      if (index===0) await capture(page,'03-guidance-outline');
      await page.getByRole('button',{name:/^Flagged/}).press('Enter');
      const entries = page.locator('.signal-item');
      row.flags = await entries.evaluateAll(nodes=>nodes.map(node=>({kind:node.querySelector('.signal-tag').classList.contains('deadline')?'deadline':'requirement',
        excerpt:node.querySelector('span:nth-child(2)').textContent,sourceLabel:node.querySelector('small').textContent})));
      row.flaggedBlocks = await reader.locator('.has-signals').count();
      if (row.flags.length) {
        await entries.first().press('Enter');
        const focused = reader.locator('.text-block:focus-visible');
        await focused.waitFor();
        row.flagJump = await focused.getAttribute('id');
      }
      if (index===0) await capture(page,'04-guidance-flagged');
      await page.setViewportSize({width:390,height:844});
      await controls.press('Enter');
      for (const [label,key] of [['Line spacing','--reader-leading'],['Letter spacing','--reader-tracking'],['Line width','--reader-width']]) {
        const current = await reader.evaluate((node,property)=>node.style.getPropertyValue(property),key);
        await page.getByRole('slider',{name:label,exact:true}).press('End');
        assert.notEqual(await reader.evaluate((node,property)=>node.style.getPropertyValue(property),key),current);
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      row.browserErrors = errors;
      row.unexpectedRequests = requests.filter(request=>{
        const url = new URL(request.url());
        return request.method()!=='GET'||request.postData()!==null||url.origin!==origin||
          url.search||!(url.pathname==='/'||url.pathname.startsWith('/assets/'));
      }).map(request=>request.url());
      row.webSockets = sockets;
      row.storage = await page.evaluate(async()=>[localStorage.length,sessionStorage.length,document.cookie,
        (await indexedDB.databases()).length,(await caches.keys()).length]);
      assert.deepEqual([...errors,...row.unexpectedRequests,...sockets],[]);
      assert.deepEqual(row.storage,[0,0,'',0,0]);
      await page.reload();
      await page.getByRole('heading',{name:'Open a document'}).waitFor();
      assert.equal(await reader.count(),0);
      row.status = 'passed';
      console.log(fixture.filename, row.words, row.blockCount, row.headingCount, row.recommendation.profile, row.flags.length, row.medianMs);
    } catch (error) {
      row.error = error.message;
      throw error;
    } finally { await page?.close(); }
  });
}
