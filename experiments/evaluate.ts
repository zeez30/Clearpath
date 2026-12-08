import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { classifyStatement } from '../src/core/detection.ts';
import type { SignalKind } from '../src/core/types.ts';

const path = dirname(fileURLToPath(import.meta.url));
const dataset = process.argv.includes('--challenge') ? 'challenge.json' : 'corpus.json';
const cases: Array<{text:string;expected:SignalKind[]}> = JSON.parse(readFileSync(join(path,dataset),'utf8'));
const categories:SignalKind[] = ['deadline','requirement'];
const aggregate={tp:0,fp:0,fn:0};
const perKind=categories.map(kind=>{
  let tp=0,fp=0,fn=0;
  for(const entry of cases){
    const actual=classifyStatement(entry.text).includes(kind);
    const expected=entry.expected.includes(kind);
    if(actual&&expected) tp++;
    if(actual&&!expected) fp++;
    if(!actual&&expected) fn++;
  }
  aggregate.tp+=tp; aggregate.fp+=fp; aggregate.fn+=fn;
  const precision=tp/(tp+fp||1),recall=tp/(tp+fn||1);
  return {kind,tp,fp,fn,precision,recall,f1:2*precision*recall/(precision+recall||1)};
});
const precision=aggregate.tp/(aggregate.tp+aggregate.fp||1),recall=aggregate.tp/(aggregate.tp+aggregate.fn||1);
const report={
  dataset:`${dataset}: synthetic hand-labelled statements, not real user documents`,
  cases:cases.length,runAt:new Date().toISOString(),perKind,
  micro:{...aggregate,precision,recall,f1:2*precision*recall/(precision+recall||1)},
  falsePositives:cases.filter(entry=>classifyStatement(entry.text).some(k=>!entry.expected.includes(k))),
  falseNegatives:cases.filter(entry=>entry.expected.some(k=>!classifyStatement(entry.text).includes(k)))
};
mkdirSync(join(path,'results'),{recursive:true});
writeFileSync(join(path,'results',dataset.replace('.json','-results.json')),JSON.stringify(report,null,2));
console.log(`Evaluated ${cases.length} labelled statements from ${dataset}`);
for(const row of report.perKind) console.log(`${row.kind}: precision=${(row.precision*100).toFixed(1)}%, recall=${(row.recall*100).toFixed(1)}%, F1=${(row.f1*100).toFixed(1)}% (TP:${row.tp} FP:${row.fp} FN:${row.fn})`);
console.log(`Micro F1: ${(report.micro.f1*100).toFixed(1)}%`);
console.log(`False-positive statements: ${report.falsePositives.length}; false-negative statements: ${report.falseNegatives.length}`);
