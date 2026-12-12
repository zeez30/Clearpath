import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
const fixture = name => new URL('../experiments/fixtures/' + name, import.meta.url);
const standard = {type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']};
const records = {runAt:new Date().toISOString(), scans:[], checks:{}};
let browser, server, origin;

before(async () => {
  server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
  origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch();
  records.chromium = browser.version();
});

after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
  if (process.env.CLEARPATH_ACCESSIBILITY_REPORT) {
    writeFileSync(process.env.CLEARPATH_ACCESSIBILITY_REPORT, JSON.stringify(records,null,2)+'\n');
  }
});

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.allSettled(document.getAnimations().filter(animation =>
      Number.isFinite(animation.effect?.getComputedTiming().endTime)).map(animation => animation.finished));
  });
}

async function scan(page, name, runOnly = standard) {
  await settle(page);
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({path:axePath});
  const result = await page.evaluate(runOnly => window.axe.run({runOnly}), runOnly);
  records.scans.push({name, viewport:page.viewportSize(), result});
  assert.deepEqual(result.violations.map(rule => ({rule:rule.id,
    nodes:rule.nodes.map(node => ({target:node.target, detail:node.failureSummary}))})), []);
}

async function openSettings(page) {
  await page.getByRole('button',{name:'Reading settings',exact:true}).press('Enter');
}

async function sample(page) {
  await page.goto(origin);
  await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
  await page.locator('.reader-content').waitFor();
}

function contrast(rgbA, rgbB) {
  function luminance(rgb) {
    const channels = rgb.map(value => {
      const component = value / 255;
      return component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126*channels[0] + 0.7152*channels[1] + 0.0722*channels[2];
  }
  const [low, high] = [luminance(rgbA),luminance(rgbB)].sort((a,b) => a-b);
  return (high + .05)/(low + .05);
}

async function focused(locator) {
  const actual = await locator.evaluate(element => {
    const style = getComputedStyle(element);
    return {active:element === document.activeElement, visible:element.matches(':focus-visible'),
      width:parseFloat(style.outlineWidth), style:style.outlineStyle, color:style.outlineColor};
  });
  assert.equal(actual.active, true);
  assert.equal(actual.visible, true);
  assert.equal(actual.style, 'solid');
  assert.ok(actual.width >= 2);
  return actual;
}

for (const state of [
  {name:'desktop-welcome',width:1440,height:900},
  {name:'desktop-guided-signals',width:1440,height:900,profile:'Guided', flags:true},
  {name:'mobile-high-contrast',width:390,height:844,profile:'High contrast'}
]) {
  test('axe original state: ' + state.name, async () => {
    const page = await browser.newPage({viewport:{width:state.width,height:state.height}});
    try {
      if (state.profile) {
        await sample(page);
        await openSettings(page);
        await page.getByRole('button',{name:state.profile,exact:true}).click();
        if (state.flags) await page.getByRole('button',{name:/^Flagged/}).click();
      } else {
        await page.goto(origin);
      }
      await scan(page,state.name);
      if (!state.profile) {
        await page.getByRole('button',{name:'About Clearpath'}).press('Enter');
        await scan(page,'desktop-about-open');
      }
    } finally { await page.close(); }
  });
}

for (const theme of ['Warm paper','White','Dark','High contrast']) {
  test('reader theme with focus, signals and typography overrides: ' + theme, async () => {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    try {
      await sample(page);
      await openSettings(page);
      await page.getByRole('button',{name:'Guided',exact:true}).click();
      await page.getByRole('combobox',{name:'Background'}).selectOption({label:theme});
      await page.getByRole('combobox',{name:'Font family'}).selectOption({label:'Open Sans'});
      for (const name of ['Text size','Line spacing','Letter spacing','Line width']) {
        await page.getByRole('slider',{name,exact:true}).press('End');
      }
      await settle(page);
      const flagged = page.locator('.reader-content .has-signals.dimmed').first();
      const colors = await flagged.evaluate(element => {
        const rgb = color => color.match(/[\d.]+/g).slice(0,3).map(Number);
        const style = getComputedStyle(element);
        const surface = rgb(getComputedStyle(element.closest('.reader-surface')).backgroundColor);
        const blend = color => rgb(color).map((component,i) => component*Number(style.opacity) +
          surface[i]*(1-Number(style.opacity)));
        return {surface,text:blend(style.color),marker:blend(style.borderLeftColor)};
      });
      const ratios = {dimmedText:contrast(colors.text,colors.surface), dimmedMarker:contrast(colors.marker,colors.surface)};
      assert.ok(ratios.dimmedText >= 4.5, 'Dimmed text: ' + ratios.dimmedText);
      assert.ok(ratios.dimmedMarker >= 3, 'Dimmed flag: ' + ratios.dimmedMarker);
      await page.getByRole('button',{name:/^Flagged/}).click();
      await page.locator('.signal-item').first().press('Enter');
      const selected = page.locator('.reader-content .selected-block.has-signals');
      await settle(page);
      const focus = await focused(selected);
      const selectedColors = await selected.evaluate(element => {
        const rgb = color => color.match(/[\d.]+/g).slice(0,3).map(Number);
        const style = getComputedStyle(element);
        return {text:rgb(style.color),marker:rgb(style.borderLeftColor),background:rgb(style.backgroundColor),
          surface:rgb(getComputedStyle(element.closest('.reader-surface')).backgroundColor),focus:rgb(style.outlineColor),
          markerStyle:style.borderLeftStyle};
      });
      Object.assign(ratios,{selectedText:contrast(selectedColors.text,selectedColors.background),
        selectedMarker:contrast(selectedColors.marker,selectedColors.background),
        focusAgainstBlock:contrast(selectedColors.focus,selectedColors.background),
        focusAgainstSurface:contrast(selectedColors.focus,selectedColors.surface)});
      records.checks[theme] = {...ratios,focus};
      assert.equal(selectedColors.markerStyle,'dashed');
      assert.ok(ratios.selectedText >= 4.5);
      assert.ok(ratios.selectedMarker >= 3);
      assert.ok(ratios.focusAgainstBlock >= 3);
      assert.ok(ratios.focusAgainstSurface >= 3);
      await scan(page,'theme-' + theme);
    } finally { await page.close(); }
  });
}

test('axe covers PDF warning and invalid import error', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    const input = page.locator('input[type=file]');
    await input.setInputFiles(require('node:url').fileURLToPath(fixture('fictional-brief.pdf')));
    await page.locator('.warning-banner').waitFor();
    await scan(page,'pdf-warning');
    await input.setInputFiles({name:'invalid.docx',mimeType:'application/octet-stream',buffer:Buffer.from('bad')});
    await page.getByRole('alert').waitFor();
    await scan(page,'invalid-import-with-document');
  } finally { await page.close(); }
});

test('keyboard skip link, outline jump and settings show visible focus', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    await page.keyboard.press('Tab');
    await focused(page.getByRole('link',{name:'Skip to reader'}));
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id),'main-content');
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await page.getByRole('button',{name:'Outline',exact:true}).press('Enter');
    await page.getByRole('button',{name:'Background',exact:true}).press('Enter');
    await focused(page.getByRole('region',{name:'Reading document'}).getByRole('heading',{name:'Background'}));
    const filter = page.getByRole('button',{name:/^Outline/});
    await filter.focus();
    await page.keyboard.press('Tab');
    await focused(page.getByRole('button',{name:/^Flagged/}));
    await openSettings(page);
    const setting = page.getByRole('checkbox',{name:/Paragraph focus/});
    await setting.press('Space');
    assert.equal(await setting.isChecked(),true);
    await focused(setting);
    const next = page.getByRole('button',{name:'Next reading block'});
    await next.press('Enter');
    await focused(next);
    await page.locator('.reader-content .selected-block').waitFor();
    records.checks.keyboard = 'pass';
  } finally { await page.close(); }
});

test('icon and switch colours remain distinguishable in enabled states', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(origin);
    const check = (selector, foreground, background, pseudo) => page.locator(selector).first().evaluate((element, config) => {
      const rgb = color => color.match(/[0-9.]+/g).slice(0,3).map(Number);
      return [rgb(getComputedStyle(element,config.pseudo)[config.foreground]),
        rgb(getComputedStyle(element)[config.background])];
    },{foreground,background,pseudo});
    const ratios = {};
    ratios['primary upload action'] = contrast(...await check('.welcome .button.primary','color','backgroundColor',null));
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    await openSettings(page);
    const setting = page.getByRole('checkbox',{name:/Paragraph focus/});
    for (const checked of [false,true]) {
      await setting.setChecked(checked);
      ratios['switch thumb '+checked] = contrast(...await check('.switch-row .switch','backgroundColor','backgroundColor','::after'));
    }
    records.checks.iconsAndSwitches = ratios;
    for (const [label,ratio] of Object.entries(ratios)) assert.ok(ratio>=3,label+': '+ratio);
  } finally { await page.close(); }
});

test('default dark chrome has readable text, visible control boundaries and focus', async () => {
  const page = await browser.newPage();
  async function measure(locator, foreground, backgroundFrom = null) {
    await locator.waitFor();
    const colors = await locator.evaluate((element, config) => {
      const rgb = color => color.match(/[0-9.]+/g).slice(0, 3).map(Number);
      let surface = config.backgroundFrom ? element.closest(config.backgroundFrom) : element;
      while (getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') {
        surface = surface.parentElement;
      }
      return [rgb(getComputedStyle(element)[config.foreground]), rgb(getComputedStyle(surface).backgroundColor)];
    }, {foreground, backgroundFrom});
    return contrast(...colors);
  }

  try {
    await page.goto(origin);
    const ratios = {
      uploadText: await measure(page.getByRole('button',{name:'Choose document'}),'color'),
      uploadBorder: await measure(page.getByRole('button',{name:'Choose document'}),'borderTopColor','.upload-zone'),
      formatNotice: await measure(page.getByText(/Scanned PDFs are not currently supported/),'color')
    };
    await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
    const flags = page.getByRole('button',{name:/^Flagged/});
    await flags.press('Enter');
    await focused(flags);
    const select = page.getByRole('combobox',{name:'Background'});
    await openSettings(page);
    Object.assign(ratios,{
      flagControlText: await measure(flags,'color'),
      flagControlBorder: await measure(flags,'borderTopColor','.toolbar-controls'),
      flagControlFocus: await measure(flags,'outlineColor','.toolbar-controls'),
      warningText: await measure(page.getByText(/may miss important information/),'color'),
      optionText: await measure(select,'color'),
      selectBorder: await measure(select,'borderTopColor','.reading-settings')
    });
    records.checks.darkChrome = ratios;
    for (const [label,ratio] of Object.entries(ratios)) {
      const threshold = /Border|Focus/.test(label) ? 3 : 4.5;
      assert.ok(ratio >= threshold,label + ': ' + ratio);
    }
  } finally { await page.close(); }
});

test('forced colours preserve focus, flag markers and switch state', async () => {
  const page = await browser.newPage({forcedColors:'active',colorScheme:'dark'});
  try {
    await sample(page);
    await openSettings(page);
    const setting = page.getByRole('checkbox',{name:/Paragraph focus/});
    const thumb = () => setting.evaluate(element => {
      const style = getComputedStyle(element,'::after');
      return {color:style.backgroundColor, left:style.left};
    });
    const off = await thumb();
    await setting.press('Space');
    await settle(page);
    const on = await thumb();
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches),true);
    assert.equal(await setting.isChecked(),true);
    assert.notEqual(on.left,off.left);
    await focused(setting);
    const marker = await page.locator('.reader-content .has-signals').first().evaluate(element => {
      const style = getComputedStyle(element);
      return {border:style.borderLeftColor, markerStyle:style.borderLeftStyle, opacity:style.opacity};
    });
    assert.equal(marker.markerStyle,'dashed');
    assert.equal(marker.opacity,'1');
    assert.notEqual(marker.border,'rgba(0, 0, 0, 0)');
    records.checks.forcedColors = {on,off,marker};
  } finally { await page.close(); }
});

for (const zoom of [2,4]) {
  test('Chromium browser zoom and WCAG text-spacing overrides at ' + zoom*100 + '%', async () => {
    const directory = mkdtempSync(join(tmpdir(),'clearpath-zoom-'));
    let context;
    try {
      writeFileSync(join(directory,'manifest.json'), JSON.stringify({manifest_version:3, name:'Clearpath zoom test',version:'1',
        permissions:['tabs'],background:{service_worker:'zoom.js'}}));
      writeFileSync(join(directory,'zoom.js'), 'chrome.runtime.onInstalled.addListener(() => {});');
      context = await chromium.launchPersistentContext('', {channel:'chromium',headless:true,
        viewport:null,args:['--window-size=1280,900','--disable-extensions-except='+directory,'--load-extension='+directory]});
      const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker',{timeout:10000});
      const page = context.pages()[0];
      await page.goto(origin);
      const before = await page.evaluate(() => ({width:innerWidth,dpr:devicePixelRatio}));
      const actual = await worker.evaluate(async ({url,zoom}) => {
        const tabs = await chrome.tabs.query({});
        const tab = tabs.find(candidate => candidate.url?.startsWith(url));
        await chrome.tabs.setZoom(tab.id,zoom);
        return chrome.tabs.getZoom(tab.id);
      },{url:origin,zoom});
      assert.ok(Math.abs(actual - zoom) < .001);
      await page.waitForFunction(dpr => Math.abs(devicePixelRatio - dpr) < .05,before.dpr*zoom);
      await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../experiments/fixtures/fictional-assessment-brief.txt', import.meta.url)));
      await page.addStyleTag({content:`
        * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }
        p { margin-bottom: 2em !important; }
      `});
      await openSettings(page);
      await page.getByRole('button',{name:'Guided',exact:true}).click();
      await page.getByRole('button',{name:'Outline',exact:true}).press('Enter');
      await page.getByRole('button',{name:'Background',exact:true}).press('Enter');
      await focused(page.getByRole('region',{name:'Reading document'}).getByRole('heading',{name:'Background'}));
      const sizes = await page.evaluate(() => {
        const heading = document.querySelector('.reader-content h2');
        const style = getComputedStyle(heading);
        return {viewport:innerWidth, scroll:document.documentElement.scrollWidth,
          dpr:devicePixelRatio, letterSpacing:parseFloat(style.letterSpacing),
          fontSize:parseFloat(style.fontSize), lineHeight:parseFloat(style.lineHeight), wordSpacing:parseFloat(style.wordSpacing)};
      });
      records.checks['zoom'+zoom] = {requested:zoom,actual,before,...sizes};
      assert.ok(sizes.scroll <= sizes.viewport + 1, JSON.stringify(sizes));
      assert.ok(sizes.letterSpacing >= sizes.fontSize*.119);
      assert.ok(sizes.wordSpacing >= sizes.fontSize*.159);
      assert.ok(sizes.lineHeight >= sizes.fontSize*1.499);
    } finally {
      await context?.close();
      rmSync(directory,{recursive:true,force:true});
    }
  });
}
