import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus, totalmem, release, version } from 'node:os';
import { join } from 'node:path';

function run(command) {
  const result = spawnSync(command, { shell: true, encoding: 'utf8' });
  console.log(command, result.status);
  return { command, exitCode: result.status, stdout: result.stdout, stderr: result.stderr };
}
const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const contents = dir => readdirSync(dir, { withFileTypes: true })
  .flatMap(entry => entry.isDirectory() ? contents(join(dir, entry.name)) : join(dir, entry.name));
const files = [...contents('src'), ...contents('tests'), 'package.json', 'package-lock.json',
  'index.html', 'tsconfig.app.json', 'tsconfig.json', 'vite.config.ts'].sort();
const git = run('git rev-parse HEAD');
const report = {
  runAt: new Date().toISOString(),
  gitCommit: git.exitCode === 0 ? git.stdout.trim() : null,
  git, gitStatus: run('git status --short'), node: process.version, npm: run('npm --version').stdout.trim(),
  dependencies: JSON.parse(run('npm ls --depth=0 --json').stdout).dependencies,
  environment: { platform: process.platform, arch: process.arch, release: release(), os: version(),
    cpu: cpus()[0]?.model, logicalCpus: cpus().length, ramBytes: totalmem() },
  sha256: Object.fromEntries(files.map(file => [file.replaceAll('\\', '/'), sha256(file)])),
  checks: ['npm run build', 'npm test', 'npm run test:browser'].map(run)
};
const target = process.argv[2] ?? 'experiments/evaluation/results/baseline.json';
writeFileSync(target, JSON.stringify(report, null, 2) + '\n');
if (report.checks.some(check => check.exitCode !== 0)) process.exitCode = 1;
