import test from 'node:test';
import assert from 'node:assert/strict';
import { createDocument, fromPlainText, getDemoDocument } from './document.ts';

test('TXT parsing preserves text and heading order', () => {
  const result = fromPlainText('brief.txt', 'ASSESSMENT BRIEF\n\nOverview\n\nYou must submit the report.\n\n- One extra item');
  assert.equal(result.blocks[0]?.kind, 'heading');
  assert.equal(result.blocks[1]?.text, 'Overview');
  assert.equal(result.blocks[2]?.text, 'You must submit the report.');
  assert.equal(result.blocks[3]?.kind, 'list');
});
test('empty blocks are discarded and stable ids assigned', () => {
  const result = createDocument('file', 'txt', [{kind:'paragraph',text:' '},{kind:'heading',text:'Hello'}]);
  assert.deepEqual(result.blocks.map(b=>b.id), ['block-0']);
});
test('demo document is structured and realistic', () => {
  const result = getDemoDocument();
  assert.ok(result.blocks.length > 5);
  assert.equal(result.format, 'demo');
});
