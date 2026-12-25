import { spawnSync } from 'node:child_process';
import { mkdir, writeFile, rename, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
const drafts = process.argv.includes('--drafts');
const result = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
  stdio: 'inherit', env: {...process.env, INCLUDE_DRAFTS: drafts ? '1' : '0'},
});
if (result.status !== 0) process.exit(result.status ?? 1);
const out = resolve(drafts ? '.preview-dist' : 'dist');
const manifest = JSON.parse(await readFile('docs/migration-manifest.json', 'utf8'));
// Keep directory indexes and extensionless article files in exactly their legacy locations.
for (const page of manifest.pages) {
  if (!page.file.endsWith('/index.html')) continue;
  const target = resolve(out, page.file);
  await mkdir(dirname(target), {recursive:true});
  await rename(resolve(out, `${page.url.slice(1,-1)}.html`), target);
}
await writeFile(resolve(out, '.nojekyll'), '');
const verified = spawnSync(process.execPath, ['scripts/verify-build.mjs', ...(drafts ? ['--drafts'] : [])], {stdio:'inherit'});
process.exit(verified.status ?? 1);
