import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const args = ['--test', 'experiments/evaluation/adaptation.test.mjs'];
const { status, stdout, stderr } = spawnSync(process.execPath, args, {encoding:'utf8'});
process.stdout.write(stdout);
process.stderr.write(stderr);
writeFileSync(new URL('results/adaptation.json', import.meta.url),
  JSON.stringify({command:['node',...args].join(' '),exitCode:status,stdout,stderr},null,2) + '\n');
process.exitCode = status ?? 1;
