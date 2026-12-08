import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importFile } from '../parsers/importFile.ts';

test('TXT fixture import preserves short section labels as headings', async () => {
  const bytes = readFileSync(new URL('../../experiments/fixtures/fictional-assessment-brief.txt',import.meta.url));
  const doc = await importFile(new File([bytes], 'fictional-assessment-brief.txt'));
  assert.equal(doc.format, 'txt');
  assert.deepEqual(doc.blocks.filter(block => block.kind === 'heading').map(block => block.text), [
    'FICTIONAL ASSESSMENT BRIEF', 'Background', 'Requirements', 'Submission date', 'Optional activities'
  ]);
  assert.match(doc.blocks.find(block=>block.kind === 'paragraph' && block.text.startsWith('Students'))?.text ?? '', /automated unit tests/);
});

test('rejects empty or unsupported documents before parsing', async () => {
  await assert.rejects(importFile(new File([], 'empty.txt')), /empty/i);
  await assert.rejects(importFile(new File(['sample'], 'not-supported.exe')), /Unsupported file/);
  await assert.rejects(importFile(new File(['sample'], 'txt')), /Unsupported file/);
});
