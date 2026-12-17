import { access, lstat, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export function sftpQuote(value) {
  if (/[\r\n\0]/.test(value)) throw new Error('Invalid SFTP path.');
  return '"' + value.replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"';
}
export async function deploymentPlan(localDir) {
  const files = [];
  const directories = [];
  async function visit(directory, relative = '') {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const relativePath = path.posix.join(relative, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Symlink in deploy output: ' + relativePath);
      if ((entry.name.startsWith('.') && entry.name !== '.htaccess')
        || ['node_modules', 'insur-config.php', 'insur-config.php.example'].includes(entry.name)
        || /\.(?:map|ts|tsx|pem|key|md)$/i.test(entry.name)) {
        throw new Error('Unexpected source or private file in deploy output: ' + relativePath);
      }
      if (entry.isDirectory()) {
        directories.push(relativePath);
        await visit(path.join(directory, entry.name), relativePath);
      } else if (entry.isFile()) files.push(relativePath);
      else throw new Error('Unsupported deploy file: ' + relativePath);
    }
  }
  // Refuse a symlink as the root as well as inside the output tree.
  if (!(await lstat(localDir)).isDirectory()) throw new Error('Deploy output must be a directory.');
  await visit(localDir);
  for (const required of ['index.html', '.htaccess', 'api/contact.php', 'robots.txt', 'sitemap.xml']) {
    if (!files.includes(required)) throw new Error('Missing deploy file: ' + required);
  }
  // Upload assets before HTML so existing pages can keep using their old assets.
  // No server-side deletion: old hashed chunks and unrelated files are retained.
  const priority = file => file === '.htaccess' ? 3 : file === 'index.html' ? 2 : file.endsWith('.html') ? 1 : 0;
  files.sort((a, b) => priority(a) - priority(b) || a.localeCompare(b));
  directories.sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
  const commands = ['-mkdir "www"', ...directories.map(directory => '-mkdir ' + sftpQuote('www/' + directory)),
    ...files.map(file => 'put ' + sftpQuote(path.join(localDir, file)) + ' ' + sftpQuote('www/' + file)), 'bye'];
  return { commands: commands.join('\n') + '\n', fileCount: files.length };
}

async function main() {
  const plan = await deploymentPlan(path.join(root, 'outputs/ovh/www'));
  if (process.argv.includes('--plan')) {
    console.log(plan.commands);
    console.log(`Plan only: ${plan.fileCount} files. No connection was made.`);
    return;
  }
  const password = process.env.OVH_SFTP_PASSWORD;
  if (!password) throw new Error('Configure the GitHub Actions secret OVH_SFTP_PASSWORD first.');
  const knownHosts = path.join(root, 'ovh/known_hosts');
  await access(knownHosts);
  console.log(`Uploading ${plan.fileCount} compiled files to the OVH www directory over SFTP.`);
  const result = spawnSync('sshpass', ['-e', 'sftp',
    '-oBatchMode=no', '-oStrictHostKeyChecking=yes', '-oUserKnownHostsFile=' + knownHosts,
    '-oPreferredAuthentications=password', '-oPubkeyAuthentication=no',
    '-oNumberOfPasswordPrompts=1', '-oConnectTimeout=20', '-oServerAliveInterval=15', '-oServerAliveCountMax=3',
    '-P', '22', '-b', '-', 'uebznic@ftp.cluster130.hosting.ovh.net'], {
    input: plan.commands, stdio: ['pipe', 'inherit', 'inherit'],
    env: { ...process.env, SSHPASS: password },
    timeout: 15 * 60 * 1000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('SFTP upload failed; check that SFTP is enabled and the account password is correct.');
  console.log('SFTP transfer finished. Verify https://insur.sn before considering the deployment complete.');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
