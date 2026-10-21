const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const logPath = path.join(root, 'docs', 'test-results.jsonl');
const maxRecords = 50;

const commands = [
  {
    name: 'frontend',
    type: 'interface/regression',
    command: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['--prefix', 'frontend', 'test', '--', '--run'],
    passed: (output) => output.match(/Tests\s+(\d+)\s+passed/)
  },
  {
    name: 'backend',
    type: 'endpoint',
    command: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['--prefix', 'backend', 'test'],
    passed: (output) => output.match(/ℹ pass\s+(\d+)/)
  },
  {
    name: 'frontend-build',
    type: 'build',
    command: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['--prefix', 'frontend', 'run', 'build'],
    passed: (output) => output.includes('built in')
  }
];

function run(command) {
  const result = spawnSync(command.command, command.args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const output = `${result.stdout || ''}\n${result.stderr || ''}`;
  const match = command.passed(output);
  return {
    name: command.name,
    type: command.type,
    command: [command.command, ...command.args].join(' '),
    status: result.status === 0 && match ? 'passed' : 'failed',
    passed: match ? Number(match[1] || 1) : 0,
    failed: result.status === 0 ? 0 : 1
  };
}

const results = commands.map(run);
const record = {
  timestamp: new Date().toISOString(),
  results,
  summary: {
    passed: results.filter((result) => result.status === 'passed').length,
    failed: results.filter((result) => result.status === 'failed').length
  }
};

fs.mkdirSync(path.dirname(logPath), { recursive: true });
const previous = fs.existsSync(logPath)
  ? fs.readFileSync(logPath, 'utf8').split('\n').filter(Boolean)
  : [];
const records = [...previous, JSON.stringify(record)].slice(-maxRecords);
fs.writeFileSync(logPath, `${records.join('\n')}\n`);

console.log(`Recorded ${record.summary.passed} passed checks and ${record.summary.failed} failed checks.`);
process.exitCode = record.summary.failed === 0 ? 0 : 1;
