import { spawn } from 'node:child_process';

export function wrangler(args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn('bunx', ['wrangler', ...args], {
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d;
    });
    child.stderr.on('data', (d) => {
      stderr += d;
    });
    child.on('close', (code) => {
      const text = `${stdout}\n${stderr}`;
      if (code === 0) resolve({ stdout, stderr, text });
      else reject(new Error(`wrangler ${args.join(' ')} failed (${code}): ${stderr || stdout}`));
    });
  });
}

export function parseJsonOutput(stdout) {
  const trimmed = stdout.trim();
  const start = trimmed.indexOf('[') >= 0 ? trimmed.indexOf('[') : trimmed.indexOf('{');
  if (start < 0) throw new Error(`No JSON in wrangler output: ${trimmed.slice(0, 200)}`);
  return JSON.parse(trimmed.slice(start));
}
