import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { deploymentPlan, sftpQuote } from '../scripts/deploy-ovh.mjs';

test('SFTP quoting rejects command injection and preserves spaces and Unicode', () => {
  assert.equal(sftpQuote('images/Équipe "INSÛR".png'), '"images/Équipe \\"INSÛR\\".png"');
  for (const invalid of ['x\nrm www/index.html', 'x\ry', 'x\0y']) assert.throws(() => sftpQuote(invalid));
});

test('deployment ships compiled files and .htaccess, assets first, without deleting remote files', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'ovh-plan-'));
  try {
    await mkdir(path.join(root, 'api'));
    await mkdir(path.join(root, '_next/static'), { recursive: true });
    for (const file of ['index.html', '.htaccess', 'api/contact.php', 'robots.txt', 'sitemap.xml', '_next/static/chunk.js']) {
      await writeFile(path.join(root, file), 'test');
    }
    const plan = await deploymentPlan(root);
    assert.equal(plan.fileCount, 6);
    assert.match(plan.commands, /"www\/api\/contact.php"/);
    assert.match(plan.commands, /"www\/\.htaccess"/);
    assert.ok(plan.commands.indexOf('chunk.js') < plan.commands.indexOf('index.html'));
    assert.doesNotMatch(plan.commands, /^(?:rm|rmdir|!)/m);
    await writeFile(path.join(root, 'insur-config.php'), 'private');
    await assert.rejects(deploymentPlan(root), /private/);
    await rm(path.join(root, 'insur-config.php'));
    await symlink('/etc/passwd', path.join(root, 'external'));
    await assert.rejects(deploymentPlan(root), /Symlink/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
