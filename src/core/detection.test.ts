import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyStatement, detectSignals } from './detection.ts';

test('detects an explicit deadline and requirement', () => {
  assert.deepEqual(classifyStatement('Students must submit by 30 November 2026.'), ['deadline','requirement']);
});
test('optional and negated requirements do not trigger', () => {
  assert.deepEqual(classifyStatement('The optional seminar is not required.'), []);
  assert.deepEqual(classifyStatement('You do not need to attend.'), []);
});
test('optional wording does not suppress a requirement in a separate clause', () => {
  assert.deepEqual(classifyStatement('The workshop is optional, but the report must include the final tests.'), ['requirement']);
});
test('recognises application closing dates and excludes cancelled or unannounced deadlines', () => {
  assert.deepEqual(classifyStatement('Applications close on 14 January 2027.'), ['deadline']);
  assert.deepEqual(classifyStatement('The deadline was cancelled on 21 October 2026.'), []);
  assert.deepEqual(classifyStatement('No submission deadline has been announced.'), []);
});
test('ordinary dates alone do not trigger a deadline', () => {
  assert.deepEqual(classifyStatement('This document was published in 2026.'), []);
});
test('links signals to their source block', () => {
  const result = detectSignals([{id:'b1',kind:'paragraph',text:'Your report must contain tests. The deadline is Monday.'}]);
  assert.equal(result.length, 2);
  assert.ok(result.every(x=>x.blockId==='b1'));
});
