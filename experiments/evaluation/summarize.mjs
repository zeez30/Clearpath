import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL('results/' + name + '.json', import.meta.url)));
const baseline = read('baseline');
const { statements, documentPassages, documentCount } = read('detection');
const { extraction } = read('extraction');
const { environment, warmups, measuredRuns, rows } = read('performance');
const { states } = read('accessibility');
const adaptation = read('adaptation');
const extension = read('extension');
assert.equal(rows.length, 9);
for (const row of rows) {
  assert.equal(row.repeats.length, measuredRuns);
  const bytes = readFileSync(new URL('fixtures/performance-' + row.size + '.' + row.format, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
}
for (const row of extraction) {
  const bytes = readFileSync(new URL('fixtures/' + row.file, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
}
for (const [file, hash] of Object.entries(baseline.sha256)) {
  if (file === 'package.json' || file === 'package-lock.json') continue;
  const bytes = readFileSync(new URL('../../' + file, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, 'Baseline changed: ' + file);
}

const lines = [];
const emit = (...values) => lines.push(...values, '');
const percent = value => value == null ? '—' : (100 * value).toFixed(1) + '%';
const check = row => row.exitCode === 0 ? 'pass' : 'fail (exit ' + row.exitCode + ')';

emit('# Measured engineering results',
  'Method and reproduction commands are in the [evaluation README](README.md).');
emit('## Baseline',
  '- Git commit: ' + (baseline.gitCommit ?? 'unavailable; Git could not locate a repository in this checkout. See the SHA-256 manifest.'),
  ...baseline.checks.map(row => '- `' + row.command + '`: ' + check(row)),
  '- [Full baseline logs and versions](results/baseline.json).');
emit('## Detection',
  `The comparison covers ${statements.rows.length} isolated statements and ${documentPassages.rows.length} passages in ${documentCount} fictional documents.`,
  '',
  '| Track | Label | TP | FP | FN | Precision | Recall | F1 |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...[['Statements', statements], ['Document passages', documentPassages]].flatMap(([name, data]) =>
    [...data.perKind, {kind:'micro',...data.micro}].map(row =>
      '| ' + [name,row.kind,row.tp,row.fp,row.fn,percent(row.precision),percent(row.recall),percent(row.f1)].join(' | ') + ' |')));
emit('Examples from the held-out results:',
  ...[['Statements', statements], ['Document passages', documentPassages]].flatMap(([name, data]) =>
    data.perKind.flatMap(row => [['false positive','falsePositives'],['false negative','falseNegatives']].map(([label,key]) =>
      `- ${name}, ${row.kind} ${label}: “${row[key][0]?.text ?? 'None'}”`))),
  '- [Full predictions and error lists](results/detection.json).');
emit('## Extraction',
  '| Format | Imported | Token retention | Heading P / R | Order inversions | Missing or fragmented passages |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...['txt','docx','pdf'].map(format => {
    const cases = extraction.filter(row => row.reference && row.file.endsWith('.' + format));
    const passed = cases.filter(row => row.metrics);
    const sum = fn => passed.reduce((total,row) => total + fn(row.metrics),0);
    const matches = sum(m => m.matchedHeadings);
    return '| ' + [format.toUpperCase(),passed.length+'/'+cases.length,
      percent(sum(m=>m.retained)/sum(m=>m.expectedTokens)),
      percent(matches/sum(m=>m.actualHeadings.length)) + ' / ' + percent(matches/sum(m=>m.expectedHeadings.length)),
      sum(m=>m.inversions.length),sum(m=>m.missingOrFragmentedPassages.length)].join(' | ') + ' |';
  }));
emit('The two-column PDF merged the headings and interleaved adjacent columns. PDF list items were extracted as paragraphs. Word table rows were flattened to text. The image-only PDF and malformed DOCX produced the expected failures. The malformed DOCX message exposed a low-level ZIP error. [Raw blocks, warnings and errors](results/extraction.json).');
emit('## Performance',
  `Measured in headless Chromium ${environment.browser} on ${environment.os}, ${environment.arch}, ${environment.cpu.trim()}, ${environment.logicalCpus} logical CPUs, ${(environment.ramBytes/2**30).toFixed(1)} GiB RAM. ${warmups} warm-ups and ${measuredRuns} recorded runs per cell.`,
  '',
  'Cells show median / IQR / p95 in milliseconds. “UI” ends at the document heading commit.',
  '',
  '| Format | Words | Import | Read | Extraction residual | Analysis incl. detection | Adaptation | UI |',
  '| --- | ---: | --- | --- | --- | --- | --- | --- |',
  ...rows.map(row => {
    const cell = stage => ['median','iqr','p95'].map(key => row.summary[stage][key].toFixed(2)).join(' / ');
    return '| ' + [row.format.toUpperCase(),row.words,...['import','fileRead','extractionResidual',
      'analysisIncludingDetection','adaptation','uiCommit'].map(cell)].join(' | ') + ' |';
  }),
  '',
  '[Raw trials and all stages](results/performance.json), including stand-alone detection and combined analysis/adaptation overhead.');
emit('## Adaptation correctness',
  'Evaluation suite: ' + check(adaptation) + '. [Full test log](results/adaptation.json).');
emit('## Controlled extension',
  'The variant changed ' + extension.productionModules + ' production modules and added ' + extension.newTests + ' tests.',
  ...extension.changes.map(row => '- `' + row.file + '`: +' + row.added + ' / −' + row.deleted + ' lines'),
  ...extension.commands.map(row => '- `' + row.command + '`: ' + check(row)),
  '- [Patch](extension.patch) and [full run](results/extension.json).');
emit('## Automated accessibility',
  '| State | Contrast findings | Nodes requiring review |',
  '| --- | ---: | ---: |',
  ...states.map(({variant,result}) => '| ' + [variant.name,
    result.violations.filter(row => row.id==='color-contrast').reduce((n,row)=>n+row.nodes.length,0),
    result.incomplete.reduce((n,row)=>n+row.nodes.length,0)].join(' | ') + ' |'),
  '',
  'Counts are per scan and can include the same element across states. See [axe output](results/accessibility.json) and the [manual follow-up checklist](README.md#accessibility).');
writeFileSync(new URL('RESULTS.md', import.meta.url), lines.join('\n') + '\n');
