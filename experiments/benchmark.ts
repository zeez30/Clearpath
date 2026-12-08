import { performance } from 'node:perf_hooks';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { analyseDocument, suggestAdaptation } from '../src/core/adaptation.ts';
import { createDocument } from '../src/core/document.ts';

const path=dirname(fileURLToPath(import.meta.url));
const sizes=[1000,5000,20000];
const results=[];
for(const words of sizes){
  const base='The report must include the evaluation. The deadline is Monday. This section discusses document reading accessibility and software engineering. ';
  const targetText=Array(Math.ceil(words/23)).fill(base).join(' ');
  const chunks=targetText.match(/.{1,450}(?:\s|$)/g) ?? [targetText];
  const doc=createDocument(`synthetic-${words}.txt`,'txt',chunks.map(text=>({kind:'paragraph' as const,text})));
  const runs:number[]=[];
  for(let i=0;i<35;i++){
    const start=performance.now();
    const data=analyseDocument(doc);
    suggestAdaptation(data);
    if(i>=5) runs.push(performance.now()-start);
  }
  runs.sort((a,b)=>a-b);
  const medianMs=runs[Math.floor(runs.length/2)] ?? 0;
  const p95Ms=runs[Math.floor(runs.length*.95)] ?? 0;
  results.push({targetWords:words,actualWords:analyseDocument(doc).words,blocks:doc.blocks.length,medianMs,p95Ms,repeats:30});
}
mkdirSync(join(path,'results'),{recursive:true});
writeFileSync(join(path,'results','benchmark-results.json'),JSON.stringify({platform:process.platform,node:process.version,runs:results,note:'Measures in-memory analysis and rules only, excludes PDF/DOCX parsing, browser rendering and user benefits.'},null,2));
for(const row of results) console.log(`${row.actualWords} words, ${row.blocks} blocks: median ${row.medianMs.toFixed(2)} ms, p95 ${row.p95Ms.toFixed(2)} ms`);
