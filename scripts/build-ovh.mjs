import { cp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// A separate Next.js static export leaves the Vinext/Sites preview unchanged.
const root = fileURLToPath(new URL('../', import.meta.url));
const work = path.join(root, 'outputs/ovh-build');
const delivery = path.join(root, 'outputs/ovh');
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', SITE_URL: 'https://insur.sn',
  SEO_INDEXABLE: process.env.SEO_INDEXABLE ?? 'false' };
await rm(work, { recursive: true, force: true });
await mkdir(work, { recursive: true });
for (const item of ['app', 'components', 'hooks', 'lib', 'public', 'package.json', 'postcss.config.mjs']) {
  await cp(path.join(root, item), path.join(work, item), { recursive: true });
}
await symlink(path.join(root, 'node_modules'), path.join(work, 'node_modules'), 'dir');
const tsconfig = JSON.parse(await readFile(path.join(root, 'tsconfig.json'), 'utf8'));
tsconfig.include = ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'];
tsconfig.exclude = ['node_modules', 'out'];
await writeFile(path.join(work, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2) + '\n');
await writeFile(path.join(work, 'next.config.mjs'), `export default {
  output: 'export',
  images: { unoptimized: true },
  experimental: { cpus: 2, useTypeScriptCli: false },
};\n`);
for (const item of ['robots.ts', 'sitemap.ts']) {
  const target = path.join(work, 'app', item);
  await writeFile(target, "export const dynamic = 'force-static';\n" + await readFile(target, 'utf8'));
}
const build = spawnSync(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'build', '--webpack'], {
  cwd: work, env, stdio: 'inherit',
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

await rm(delivery, { recursive: true, force: true });
await mkdir(delivery, { recursive: true });
await cp(path.join(work, 'out'), path.join(delivery, 'www'), { recursive: true });
await cp(path.join(root, 'ovh/public'), path.join(delivery, 'www'), { recursive: true });
await writeFile(path.join(delivery, 'www/deployment.json'), JSON.stringify({
  revision: /^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '') ? env.GITHUB_SHA : null,
  indexable: env.SEO_INDEXABLE === 'true',
}) + '\n');
await cp(path.join(root, 'ovh/insur-config.php.example'), path.join(delivery, 'insur-config.php.example'));
await cp(path.join(root, 'ovh/DEPLOIEMENT.md'), path.join(delivery, 'LISEZ-MOI.md'));

// Explicitly preserve Apache's no-trailing-slash canonical URLs for every page.
const { sitePages } = await import('../lib/page-catalog.ts');
const escaped = sitePages.filter(p => p.path !== '/').map(p => p.path.slice(1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const htaccess = await readFile(path.join(delivery, 'www/.htaccess'), 'utf8');
await writeFile(path.join(delivery, 'www/.htaccess'), htaccess.replaceAll('__PAGE_PATHS__', escaped));
// Do not ship source maps, checkout files, dependencies, or secrets.
async function checkFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const location = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git', '.openai', '.sites-runtime'].includes(entry.name)) throw new Error('Unexpected directory: ' + location);
      await checkFiles(location);
    } else if (/\.map$/.test(entry.name)) await rm(location);
    else if (entry.name.startsWith('.env') || entry.name === 'insur-config.php') throw new Error('Secret/config file in package: ' + location);
  }
}
await checkFiles(delivery);
const archive = path.join(root, 'outputs/insur-ovh.zip');
await rm(archive, { force: true });
const zip = spawnSync('zip', ['-qr', archive, 'www', 'insur-config.php.example', 'LISEZ-MOI.md'], { cwd: delivery, stdio: 'inherit' });
if (zip.error) throw zip.error;
if (zip.status !== 0) throw new Error('ZIP packaging failed.');
console.log(`OVH package: ${archive}\nIndexing: ${env.SEO_INDEXABLE}\nUpload only the contents of outputs/ovh/www to the hosting www directory.`);
