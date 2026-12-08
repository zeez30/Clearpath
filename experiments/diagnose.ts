/** Diagnostic stress cases developed after code review. NOT an independent test set. */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyStatement } from '../src/core/detection.ts';
import type { SignalKind } from '../src/core/types.ts';

const dir = dirname(fileURLToPath(import.meta.url));
const cases: Array<{id:string;text:string;expected:SignalKind[];scenario:string}> = JSON.parse(readFileSync(join(dir,'diagnostic-cases.json'),'utf8'));
const categories:SignalKind[]=['deadline','requirement'];
const rows=cases.map(entry=>{
  const actual=classifyStatement(entry.text);
  return {...entry,actual, correct: categories.every(kind=>actual.includes(kind)===entry.expected.includes(kind))};
});
const totals=categories.map(kind=>{
  const tp=rows.filter(row=>row.actual.includes(kind)&&row.expected.includes(kind)).length;
  const fp=rows.filter(row=>row.actual.includes(kind)&&!row.expected.includes(kind)).length;
  const fn=rows.filter(row=>!row.actual.includes(kind)&&row.expected.includes(kind)).length;
  const precision=tp/(tp+fp||1),recall=tp/(tp+fn||1);
  return {kind,tp,fp,fn,precision,recall,f1:2*precision*recall/(precision+recall||1)};
});
const report={description:'Adversarial diagnostic stress cases written after inspection of the rules, NOT independent validation.',
  runAt:new Date().toISOString(),caseCount:rows.length,exactMatches:rows.filter(r=>r.correct).length,totals,failures:rows.filter(r=>!r.correct)};
mkdirSync(join(dir,'results'),{recursive:true});
writeFileSync(join(dir,'results','diagnostic-results.json'),JSON.stringify(report,null,2));
console.log(`${report.exactMatches}/${report.caseCount} statements labelled correctly in post-review diagnostic cases.`);
for(const x of totals) console.log(`${x.kind}: TP ${x.tp}, FP ${x.fp}, FN ${x.fn}; P ${(x.precision*100).toFixed(1)}%, R ${(x.recall*100).toFixed(1)}%, F1 ${(x.f1*100).toFixed(1)}%`);
for(const row of report.failures) console.log(`${row.id} [${row.scenario}] expected ${row.expected.join(',')||'none'}; got ${row.actual.join(',')||'none'}`);
