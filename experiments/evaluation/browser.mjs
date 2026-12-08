import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus, totalmem, release, version } from 'node:os';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const base = new URL('./', import.meta.url);
const file = name => readFileSync(new URL('fixtures/' + name, base));
const write = (name, data) => writeFileSync(new URL('results/' + name + '.json', base), JSON.stringify(data, null, 2) + '\n');
const close = server => new Promise(resolve => server.httpServer.close(resolve));
const origin = server => 'http://127.0.0.1:' + server.httpServer.address().port;
const serverOptions = {host:'127.0.0.1', port:0};
const probeBuild = {outDir:'node_modules/.cache/clearpath-evaluation', emptyOutDir:true,
  rollupOptions:{input:resolve('experiments/evaluation/probe.html')}};
const tokenise = text => text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const flatten = blocks => blocks.flatMap(block => tokenise(block.text));
const normalize = text => text.replace(/\s+/gu, ' ').trim();
const ratio = (value, total) => total ? value / total : null;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function overlap(expected, actual) {
  const available = new Map();
  for (const token of actual) available.set(token, (available.get(token) ?? 0) + 1);
  return expected.filter(token => {
    const count = available.get(token) ?? 0;
    if (count) available.set(token, count - 1);
    return count > 0;
  }).length;
}

function extractionMetrics(reference, blocks) {
  const expectedTokens = flatten(reference);
  const actualTokens = flatten(blocks);
  const retained = overlap(expectedTokens, actualTokens);
  const headings = rows => rows.filter(block => block.kind === 'heading').map(block => normalize(block.text));
  const expectedHeadings = headings(reference);
  const actualHeadings = headings(blocks);
  const matchedHeadings = overlap(expectedHeadings, actualHeadings);
  const actualText = ' ' + actualTokens.join(' ') + ' ';
  const located = reference.map(({text}) => ({text, index: actualText.indexOf(' ' + tokenise(text).join(' ') + ' ')}));
  const inversions = located.flatMap((first, index) => located.slice(index + 1)
    .filter(second => first.index >= 0 && second.index >= 0 && first.index > second.index)
    .map(second => [first.text, second.text]));
  return { expectedTokens:expectedTokens.length, actualTokens:actualTokens.length, retained,
    retention:ratio(retained, expectedTokens.length), extraTokens:actualTokens.length - retained,
    matchedHeadings, expectedHeadings, actualHeadings, headingPrecision:ratio(matchedHeadings, actualHeadings.length),
    headingRecall:ratio(matchedHeadings, expectedHeadings.length), inversions,
    missingOrFragmentedPassages:located.filter(row => row.index < 0).map(row => row.text) };
}

function summarize(values) {
  const sorted = values.slice().sort((a,b) => a-b);
  const quantile = p => sorted[Math.ceil(sorted.length * p) - 1];
  const mid = Math.floor(sorted.length / 2);
  return { median:sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
    p95:quantile(.95), iqr:quantile(.75)-quantile(.25), min:sorted[0], max:sorted.at(-1) };
}

async function audit(page, appOrigin) {
  const require = createRequire(import.meta.url);
  const states = [];
  for (const variant of [
    {name:'desktop-welcome', width:1440, height:900},
    {name:'desktop-guided-signals', width:1440, height:900, profile:'Guided'},
    {name:'mobile-high-contrast', width:390, height:844, profile:'High contrast'}
  ]) {
    await page.setViewportSize({width:variant.width,height:variant.height});
    await page.goto(appOrigin);
    if (variant.profile) {
      await page.getByRole('button', {name:'Open sample document'}).click();
      await page.getByRole('button', {name:variant.profile, exact:true}).click();
      if (variant.profile === 'Guided') await page.getByRole('button', {name:/^Flagged/}).click();
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(document.getAnimations().filter(animation =>
        Number.isFinite(animation.effect?.getComputedTiming().endTime)).map(animation => animation.finished));
    });
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const result = await page.evaluate(() => window.axe.run({
      runOnly: {type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
    }));
    states.push({variant, result});
  }
  return states;
}

async function uiImport(page, name, bytes) {
  return page.evaluate(async ({name, bytes}) => {
    const input = document.querySelector('input[type=file]');
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], name));
    input.files = data.files;
    const start = performance.now();
    const commit = await new Promise((resolve, reject) => {
      const observer = new MutationObserver(() => {
        if (document.querySelector('.document-heading h1')?.textContent === name) {
          observer.disconnect(); clearTimeout(timeout); resolve(performance.now());
        }
      });
      const timeout = setTimeout(() => {observer.disconnect(); reject(new Error('Import timed out: ' + name));}, 15000);
      observer.observe(document.querySelector('main'), {subtree:true, childList:true, characterData:true});
      input.dispatchEvent(new Event('change', {bubbles:true}));
    });
    return commit - start;
  }, {name, bytes});
}

let probeServer, appServer, browser;
try {
  await build({build:probeBuild, logLevel:'error'});
  probeServer = await preview({build:probeBuild, preview:serverOptions, logLevel:'error'});
  appServer = await preview({preview:serverOptions, logLevel:'error'});
  browser = await chromium.launch();
  const probe = await browser.newPage();
  const app = await browser.newPage();
  await probe.goto(origin(probeServer) + '/experiments/evaluation/probe.html');
  await probe.waitForFunction(() => typeof window.inspect === 'function');
  const inspect = (name, bytes) => probe.evaluate(({name,bytes}) => window.inspect(name,bytes), {name,bytes});
  const environment = { runAt:new Date().toISOString(), browser:browser.version(), headless:true,
    platform:process.platform, arch:process.arch, release:release(), os:version(), cpu:cpus()[0]?.model,
    logicalCpus:cpus().length, ramBytes:totalmem(), node:process.version };

  const manifest = JSON.parse(file('reference.json'));
  const extraction = [];
  for (const entry of manifest) {
    const bytes = file(entry.file);
    const result = await inspect(entry.file, [...bytes]);
    extraction.push({...entry, sha256:sha(bytes), ...result,
      metrics: entry.reference && result.doc ? extractionMetrics(entry.reference, result.doc.blocks) : null,
      expectedErrorMatched: entry.expectedError ? !!result.error?.toLowerCase().includes(entry.expectedError) : null});
  }
  write('extraction', {environment, manifestSha256:sha(file('reference.json')), extraction});

  const states = await audit(app, origin(appServer));
  write('accessibility', {environment, states});
  console.log('Extraction and axe runs recorded');

  if (!process.argv.includes('--without-benchmark')) {
    const rows = [];
    await app.setViewportSize({width:1440,height:900});
    await app.goto(origin(appServer));
    for (const size of [1000, 5000, 20000]) {
      for (const format of ['txt','docx','pdf']) {
        const name = 'performance-' + size + '.' + format;
        const buffer = file(name);
        const bytes = [...buffer];
        const repeats = [];
        let metadata;
        for (let trial = 0; trial < 35; trial++) {
          const result = await inspect(name, bytes);
          if (!result.doc) throw new Error(result.error);
          metadata = {words:result.words, blocks:result.doc.blocks.length, warnings:result.doc.warnings,
            pages:Math.max(...result.doc.blocks.map(block => block.page ?? 0)) || null};
          const uiCommit = await uiImport(app, trial + '-' + name, bytes);
          if (trial >= 5) repeats.push({...result.timings, uiCommit});
        }
        rows.push({size,format,bytes:buffer.length,sha256:sha(buffer),...metadata,repeats,
          summary:Object.fromEntries(Object.keys(repeats[0]).map(stage => [stage, summarize(repeats.map(row => row[stage]))]))});
        write('performance', {environment, warmups:5, measuredRuns:30, units:'ms', rows});
        console.log(format, size, 'import median', rows.at(-1).summary.import.median);
      }
    }
  }
} finally {
  await browser?.close();
  if (appServer) await close(appServer);
  if (probeServer) await close(probeServer);
}
