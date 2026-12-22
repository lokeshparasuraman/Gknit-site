import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const procs = [
  spawn(`${npmCmd} --workspace @gknit/api run dev`, {
    stdio: 'inherit',
    shell: true,
  }),
  spawn(`${npmCmd} --workspace @gknit/web run dev`, {
    stdio: 'inherit',
    shell: true,
  }),
];

function shutdown(signal) {
  for (const p of procs) {
    if (!p.killed) {
      p.kill(signal);
    }
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const p of procs) {
  p.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown('SIGTERM');
      process.exit(code);
    }
  });
}
