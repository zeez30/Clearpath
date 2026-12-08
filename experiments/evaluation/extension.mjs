import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, relative, join } from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd();
const base = resolve('experiments/evaluation');
const baseline = JSON.parse(readFileSync(join(base,'results/baseline.json')));
const inputFiles = ['src/core/adaptation.ts','src/core/types.ts','src/core/adaptation.test.ts'];
for (const file of inputFiles) {
  const actual = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (actual !== baseline.sha256[file]) throw new Error('Baseline changed: ' + file);
}

const cache = resolve('.vite');
mkdirSync(cache,{recursive:true});
const variant = mkdtempSync(join(cache,'clearpath-extension-'));
const start = process.hrtime.bigint();

function modify(file, before, after) {
  const location = join(variant,file);
  const original = readFileSync(location,'utf8');
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  const text = original.replaceAll('\r\n','\n');
  if (!text.includes(before)) throw new Error('Change anchor missing: ' + file);
  writeFileSync(location,text.replace(before,() => after).replaceAll('\n',eol));
}
function command(cmd) {
  const result = spawnSync(cmd,{cwd:variant,shell:true,encoding:'utf8'});
  console.log(cmd,result.status);
  return {command:cmd,exitCode:result.status,stdout:result.stdout,stderr:result.stderr};
}

try {
  for (const path of ['src','tests','index.html','package.json','tsconfig.app.json','tsconfig.json','vite.config.ts']) {
    cpSync(path,join(variant,path),{recursive:true});
  }
  cpSync('experiments/fixtures',join(variant,'experiments/fixtures'),{recursive:true});
  mkdirSync(join(variant,'experiments/evaluation'),{recursive:true});
  cpSync(join(base,'adaptation.test.mjs'),join(variant,'experiments/evaluation/adaptation.test.mjs'));

  modify(inputFiles[1],'  paragraphs: number;', '  paragraphs: number;\n  listItems: number;');
  modify(inputFiles[0],'    paragraphs: paragraphs.length,',
    "    paragraphs: paragraphs.length,\n    listItems: paragraphs.filter(block => block.kind === 'list').length,");
  modify(inputFiles[0],"  return { profile: 'standard', reason:",
    "  if (analysis.listItems >= 6 && analysis.listItems * 2 >= analysis.paragraphs) {\n" +
    "    return { profile: 'guided', reason: 'This document contains many list items. Guided reading can present them one block at a time.' };\n" +
    "  }\n  return { profile: 'standard', reason:");
  modify(inputFiles[2], 'test(\'analysis handles empty documents\'', `function listDocument(items: number, prose: number) {
  return createDocument('checklist', 'txt', [
    ...Array.from({length:items}, () => ({kind:'list' as const, text:'Inspect the item.'})),
    ...Array.from({length:prose}, () => ({kind:'paragraph' as const, text:'Read the note.'}))
  ]);
}
test('list density matches at six items and exactly half the reading blocks', () => {
  const analysis = analyseDocument(listDocument(6, 6));
  assert.equal(analysis.listItems, 6);
  assert.match(suggestAdaptation(analysis).reason, /many list items/);
});
test('list density falls back below either threshold', () => {
  assert.equal(suggestAdaptation(analyseDocument(listDocument(5, 0))).profile, 'standard');
  assert.equal(suggestAdaptation(analyseDocument(listDocument(6, 7))).profile, 'standard');
});
test('existing rules retain precedence over the list rule', () => {
  const analysis = analyseDocument(listDocument(6, 0));
  assert.match(suggestAdaptation({...analysis, longParagraphs:2}).reason, /long passages/);
  assert.match(suggestAdaptation({...analysis, words:601}).reason, /limited section headings/);
});
test('manual overrides apply to the suggested list profile', () => {
  const {profile} = suggestAdaptation(analyseDocument(listDocument(6, 6)));
  assert.equal(getEffectiveSettings(profile, {focus:false, width:85}).focus, false);
  assert.equal(getEffectiveSettings(profile, {focus:false, width:85}).width, 85);
});
test('analysis handles empty documents'`);
  const changes = inputFiles.map(file => {
    const localVariant = relative(root,join(variant,file));
    const diff = spawnSync('git',['diff','--no-index','--no-ext-diff','--',file,localVariant],{encoding:'utf8'});
    if (diff.status !== 1) throw new Error(diff.stderr || 'Expected a patch for ' + file);
    const hunks = diff.stdout.replaceAll('\r\n','\n').split('\n').slice(4);
    return {file, added:hunks.filter(line => line.startsWith('+')).length,
      deleted:hunks.filter(line => line.startsWith('-')).length,
      patch:['diff --git a/'+file+' b/'+file,'--- a/'+file,'+++ b/'+file,...hunks].join('\n')};
  });
  const setupMs = Number(process.hrtime.bigint()-start)/1e6;
  writeFileSync(join(base,'extension.patch'),changes.map(change => change.patch).join(''));
  const commands = ['npm run build','npm test','npm run test:browser',
    'node --test experiments/evaluation/adaptation.test.mjs'].map(command);
  writeFileSync(join(base,'results/extension.json'),JSON.stringify({
    runAt:new Date().toISOString(), setupMs, newTests:4, productionModules:2,
    changes:changes.map(({patch,...change}) => change), commands
  },null,2)+'\n');
  if (commands.some(result => result.exitCode !== 0)) process.exitCode = 1;
} finally {
  if (resolve(variant).startsWith(cache + '\\') || resolve(variant).startsWith(cache + '/')) {
    rmSync(variant,{recursive:true,force:true});
  }
}
