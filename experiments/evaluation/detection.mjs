import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { classifyStatement, detectSignals } from '../../src/core/detection.ts';
import { createDocument } from '../../src/core/document.ts';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');
const statementSource = read('holdout-statements.txt');
const documentSource = read('holdout-documents.json');
const decode = row => {
  const [label, text] = row.split('|');
  assert.match(label, /^(D|R|DR|-)$/);
  assert.ok(text);
  return { text, expected: [...(label.includes('D') ? ['deadline'] : []), ...(label.includes('R') ? ['requirement'] : [])] };
};
const statements = statementSource.trim().split(/\r?\n/).map(decode);
const documents = JSON.parse(documentSource).map(({title, rows}) => ({title, passages: rows.map(decode)}));
const training = ['corpus.json', 'challenge.json', 'diagnostic-cases.json']
  .flatMap(file => JSON.parse(read('../' + file)).map(row => row.text));
const normalize = text => text.replace(/\s+/g, ' ').trim().toLowerCase();
const seen = new Set(training.map(normalize));
for (const {text} of [...statements, ...documents.flatMap(doc => doc.passages)]) {
  assert.ok(!seen.has(normalize(text)), 'Duplicate text: ' + text);
  seen.add(normalize(text));
}
function metrics(tp, fp, fn) {
  return { tp, fp, fn, precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp + fn ? tp / (tp + fn) : null, f1: 2 * tp + fp + fn ? 2 * tp / (2 * tp + fp + fn) : null };
}
function score(rows) {
  const perKind = ['deadline', 'requirement'].map(kind => {
    const tp = rows.filter(row => row.actual.includes(kind) && row.expected.includes(kind)).length;
    const fp = rows.filter(row => row.actual.includes(kind) && !row.expected.includes(kind));
    const fn = rows.filter(row => !row.actual.includes(kind) && row.expected.includes(kind));
    return { kind, ...metrics(tp, fp.length, fn.length), falsePositives: fp, falseNegatives: fn };
  });
  const sum = key => perKind.reduce((total, row) => total + row[key], 0);
  return { perKind, micro: metrics(sum('tp'), sum('fp'), sum('fn')), rows };
}
const passageRows = documents.flatMap(({title, passages}) => {
  const doc = createDocument(title, 'txt', [
    {kind:'heading', text:title}, ...passages.map(({text}) => ({kind:'paragraph', text}))
  ]);
  const signals = detectSignals(doc.blocks);
  return passages.map((passage, index) => {
    const blockId = doc.blocks[index + 1].id;
    const matches = signals.filter(signal => signal.blockId === blockId);
    return {title, blockId, ...passage, actual:[...new Set(matches.map(signal => signal.kind))], matches};
  });
});
const report = {
  runAt: new Date().toISOString(), detectorSha256: sha(read('../../src/core/detection.ts')),
  datasetSha256: {statements:sha(statementSource), documents:sha(documentSource)},
  documentCount: documents.length,
  statements: score(statements.map(row => ({...row, actual:classifyStatement(row.text)}))),
  documentPassages: score(passageRows)
};
writeFileSync(new URL('results/detection.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
for (const name of ['statements', 'documentPassages']) {
  console.log(name, report[name].perKind.map(({kind,tp,fp,fn,precision,recall,f1}) => ({kind,tp,fp,fn,precision,recall,f1})));
}
