import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseDocument, getEffectiveSettings, suggestAdaptation, PROFILE_SETTINGS } from './adaptation.ts';
import { createDocument } from './document.ts';

test('long document suggests guided mode', () => {
  const doc = createDocument('dense','txt', Array.from({length:3}, () => ({kind:'paragraph' as const,text:'This is a very long paragraph. '.repeat(24)})));
  const suggestion = suggestAdaptation(analyseDocument(doc));
  assert.equal(suggestion.profile,'guided');
});
test('manual overrides take priority over preset', () => {
  const selected = getEffectiveSettings('guided', {width:90,fontSize:23,focus:false});
  assert.equal(selected.width,90);
  assert.equal(selected.fontSize,23);
  assert.equal(selected.focus,false);
});
test('default preset is not mutated by changes', () => {
  const original = PROFILE_SETTINGS.guided.width;
  getEffectiveSettings('guided',{width:99});
  assert.equal(PROFILE_SETTINGS.guided.width,original);
});
test('analysis handles empty documents', () => {
  const analysis = analyseDocument(createDocument('empty','txt',[]));
  assert.equal(analysis.averageParagraphLength,0);
  assert.equal(analysis.words,0);
});
