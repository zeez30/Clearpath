import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const directory = 'experiments/research-audit/';
const label = process.argv[2] ?? 'redesign';
assert.match(label, /^[a-z][a-z-]*$/);
const manifest = JSON.parse(readFileSync(directory+'original-evidence-sha256.json'));
const baseline = JSON.parse(readFileSync('experiments/evaluation/results/baseline.json'));
const core = Object.fromEntries(Object.entries(baseline.sha256)
  .filter(([file])=>file.startsWith('src/core/')||file.startsWith('src/parsers/')));
function verify(files) {
  for (const [file, hash] of Object.entries(files)) {
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),hash,file);
  }
}
verify({...manifest,...core});
const commands = [
  'npm run build','npm test','npm run test:browser','npm run test:adaptation','npm run test:accessibility'
];
const checks = commands.map(command => {
  const {status,stdout,stderr} = spawnSync(command,{shell:true,encoding:'utf8',env:{...process.env,
    CLEARPATH_ACCESSIBILITY_REPORT:directory+label+'-accessibility.json'}});
  const counts = Object.fromEntries([...stdout.matchAll(/^ℹ (tests|pass|fail|skipped) (\d+)/gm)]
    .map(([,label,count])=>[label,Number(count)]));
  console.log(command,status,counts);
  if (status !== 0) console.log(stdout,stderr);
  return {command,exitCode:status,counts,stdout,stderr};
});
verify({...manifest,...core});
writeFileSync(directory+label+'-verification.json',JSON.stringify({runAt:new Date().toISOString(),
  node:process.version,unchangedOriginalEvaluationFiles:Object.keys(manifest).length,unchangedCoreAndParserFiles:core,checks},null,2)+'\n');
if (checks.some(check=>check.exitCode!==0)) process.exitCode = 1;
