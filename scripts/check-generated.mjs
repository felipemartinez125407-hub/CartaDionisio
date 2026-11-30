import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function assertNoPublicOnlyChanges(changedPaths) {
  if (!changedPaths.includes('public/menu.json')) return;
  if (changedPaths.includes('src/menu.json')) return;
  throw new Error('Editaste public/menu.json: es generado. Cambiá src/menu.json y ejecutá npm run build.');
}

function gitPaths(args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n')
      .map(path => path.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const explicit = process.argv[2] === '--paths' ? process.argv.slice(3) : null;
  const changed = new Set(explicit ?? [
    ...gitPaths(['diff', '--name-only']),
    ...gitPaths(['diff', '--cached', '--name-only']),
    ...gitPaths(['ls-files', '--others', '--exclude-standard']),
    ...gitPaths(['show', '--pretty=format:', '--name-only', 'HEAD'])
  ]);
  assertNoPublicOnlyChanges([...changed]);
}
