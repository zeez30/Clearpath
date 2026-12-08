import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { analyseDocument, suggestAdaptation } from '../../src/core/adaptation.ts';
import { getWorkshopSample } from '../../src/sample.ts';

// These labels describe the display sample only. They are separate from the evaluation datasets.
const expected = [
  ['deadline', 'The registration deadline is 17 May 2027 at 6 pm.'],
  ['requirement', 'To reserve a place, you must complete the workshop booking form.'],
  ['requirement', 'Places are only available to people aged 16 or over.'],
  ['requirement', 'Everyone must check in with a host before using the studio.'],
  ['requirement', 'Access to the printing table is conditional on attending the safety demonstration.'],
  ['requirement', 'You must wear closed-toe shoes in the studio because there are heavy tools and wet surfaces near the tables.'],
  ['requirement', 'Please keep food and drinks in the courtyard or meeting room so the work surfaces stay clear.'],
  ['requirement', 'At the end of the session, you must return shared tools to the marked trays.'],
  ['deadline', 'Lunch orders are accepted until noon on 19 May.']
];
const doc = getWorkshopSample();
const analysis = analyseDocument(doc);
const headings = doc.blocks.filter(block => block.kind === 'heading').map(block => block.text);
const listItems = doc.blocks.filter(block => block.kind === 'list').length;
assert.ok(analysis.words >= 800 && analysis.words <= 1000);
assert.equal(headings.length, 6);
assert.equal(listItems, 12);
for (const [,text] of expected) assert.ok(doc.blocks.some(block => block.text.includes(text)), text);
const signals = analysis.signals.map(signal => ({
  ...signal, matchesExpected: expected.some(([kind,text]) => signal.kind === kind && signal.excerpt === text)
}));
const missed = expected.filter(([kind,text]) => !signals.some(signal => signal.kind === kind && signal.excerpt === text))
  .map(([kind,text]) => ({kind,text}));
const report = {
  title:doc.name, words:analysis.words, headings, listItems, suggestion:suggestAdaptation(analysis),
  context:'One manually reviewed fictional UI sample. Excluded from previously reported evaluation results.',
  signals, missed
};
writeFileSync(new URL('workshop-sample-review.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(`${report.words} words, ${report.headings.length} headings, ${signals.length} flags, ${missed.length} missed reviewed items`);
