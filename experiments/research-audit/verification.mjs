import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus, totalmem, version } from 'node:os';
import assert from 'node:assert/strict';

const environment = {os:version(),cpu:cpus()[0]?.model,ramBytes:totalmem(),node:process.version};
const directory = 'experiments/research-audit/';
const manifest = JSON.parse(readFileSync(directory+'original-evidence-sha256.json'));
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const originalEvidence = Object.entries(manifest).map(([file, hash]) => ({file, unchanged:sha(file)===hash}));
assert.ok(originalEvidence.every(file => file.unchanged));
const commands = [
  'npm run build','npm test','npm run test:browser',
  'node --test experiments/evaluation/adaptation.test.mjs','npm audit','npm run test:accessibility'
];
const checks = commands.map(command => {
  const result = spawnSync(command,{shell:true,encoding:'utf8',env:{...process.env,
    CLEARPATH_ACCESSIBILITY_REPORT:directory+'accessibility-updated.json'}});
  const counts = Object.fromEntries([...result.stdout.matchAll(/^ℹ (tests|pass|fail|skipped) (\d+)/gm)]
    .map(([,label,count]) => [label,Number(count)]));
  console.log(command, result.status, counts);
  return {command,exitCode:result.status,counts,stdout:result.stdout,stderr:result.stderr};
});
assert.ok(Object.entries(manifest).every(([file, hash]) => sha(file)===hash));
writeFileSync(directory+'verification.json',JSON.stringify({runAt:new Date().toISOString(),environment,
  originalEvidence,checks},null,2)+'\n');
if (checks.some(check => check.exitCode!==0)) process.exitCode = 1;
