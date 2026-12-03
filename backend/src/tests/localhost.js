import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));

export function headersLocais(origem, headers = {}) {
  // A fixture gets an isolated test IP. Workerd receives the same header used
  // by Cloudflare and Better Auth still applies its real authentication limits.
  const prefixo = randomBytes(4).toString('hex');
  return {
    'Content-Type': 'application/json',
    Origin: origem,
    'cf-connecting-ip': `2001:db8:${prefixo.slice(0, 4)}:${prefixo.slice(4)}::1`,
    ...headers,
  };
}

export function executarD1Local(sql) {
  return execFileSync(process.execPath, [
    root + 'backend/node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'organizador-tarefas', '--local', '--command', sql,
  ], { cwd: root, env: { ...process.env, WRANGLER_LOG_PATH: root + '/.wrangler/logs' }, stdio: 'pipe' });
}
