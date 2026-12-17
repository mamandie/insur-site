import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temp = await mkdtemp(path.join(tmpdir(), 'insur-ovh-test-'));
const www = path.join(temp, 'www');
let server;
try {
  await cp(path.join(root, 'outputs/ovh/www'), www, { recursive: true });
  const lint = spawnSync('php', ['-l', path.join(www, 'api/contact.php')], { encoding: 'utf8' });
  assert.equal(lint.status, 0, lint.stdout + lint.stderr);
  // No email or external network request is possible: PHP's cURL execution and
  // status functions are replaced in this test process, never in the package.
  await writeFile(path.join(temp, 'provider.php'), `<?php
function curl_exec($handle) { return file_get_contents(__DIR__ . '/provider-body.json'); }
function curl_getinfo($handle, $option = null) { return (int) file_get_contents(__DIR__ . '/provider-status.txt'); }
`);
  await writeFile(path.join(temp, 'provider-body.json'), '{"id":"local-test"}');
  await writeFile(path.join(temp, 'provider-status.txt'), '200');
  const port = await new Promise((resolve, reject) => {
    const socket = net.createServer();
    socket.once('error', reject);
    socket.listen(0, '127.0.0.1', () => {
      const port = socket.address().port;
      socket.close(() => resolve(port));
    });
  });
  const base = `http://127.0.0.1:${port}`;
  server = spawn('php', ['-d', 'disable_functions=curl_exec,curl_getinfo', '-S', `127.0.0.1:${port}`,
    '-t', www, path.join(root, 'tests/fixtures/ovh-router.php')], { stdio: ['ignore', 'ignore', 'pipe'] });
  let logs = '';
  server.stderr.on('data', data => { logs = (logs + data).slice(-5000); });
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error(logs);
    try { if ((await fetch(base)).status === 200) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(ready, 'Local PHP server did not start.');

  const home = await readFile(path.join(www, 'index.html'), 'utf8');
  const publicMetadata = !/<meta name="robots" content="noindex/.test(home);
  const audit = spawnSync(process.execPath, ['--import', 'tsx', path.join(root, 'scripts/audit-seo.ts'),
    base, ...(publicMetadata ? ['--public-metadata'] : [])], { cwd: root, encoding: 'utf8' });
  process.stdout.write(audit.stdout);
  assert.equal(audit.status, 0, audit.stderr);

  const valid = { nom: 'Demande locale', email: 'test@example.com', telephone: '+221 77 000 00 00',
    expertise: 'securite-cynophile', message: 'Demande locale sans aucun envoi réel.',
    consent: 'on', type: 'contact', started: Date.now() - 5000, website: '' };
  async function request(body = valid, headers = {}, method = 'POST') {
    const payload = typeof body === 'string' ? body : JSON.stringify(body);
    const response = await new Promise((resolve, reject) => {
      const req = http.request(base + '/api/contact', { method,
        headers: { Host: 'insur.sn', Origin: 'https://insur.sn', 'Content-Type': 'application/json',
          ...(method === 'POST' ? { 'Content-Length': Buffer.byteLength(payload) } : {}), ...headers },
      }, incoming => {
        const chunks = [];
        incoming.on('data', chunk => chunks.push(chunk));
        incoming.on('end', () => resolve(new Response(Buffer.concat(chunks), {
          status: incoming.statusCode, headers: incoming.headers,
        })));
      });
      req.on('error', reject);
      req.end(method === 'POST' ? payload : undefined);
    });
    const result = await response.json();
    assert.equal(typeof result.message, 'string');
    assert.match(response.headers.get('cache-control'), /no-store/);
    return { response, message: result.message };
  }
  assert.equal((await request(valid, {}, 'GET')).response.status, 405);
  assert.equal((await request(valid, { Origin: 'https://other.example' })).response.status, 403);
  assert.equal((await request(valid, { 'Content-Type': 'text/plain' })).response.status, 415);
  for (const body of ['invalid', '[]', 'null', { ...valid, website: 'spam' }, { ...valid, consent: '' },
    { ...valid, email: 'invalid' }, { ...valid, type: 'devis', localisation: '' },
    { ...valid, started: Date.now() }, { ...valid, started: String(Date.now() - 5000) },
    { ...valid, expertise: 'inconnue' }]) {
    assert.equal((await request(body)).response.status, 400, JSON.stringify(body));
  }
  assert.equal((await request({ ...valid, message: 'x'.repeat(15000) })).response.status, 413);
  const disabled = await request();
  assert.equal(disabled.response.status, 503);
  assert.match(disabled.message, /n’a pas été transmise/);

  // Load the test-only function replacements through PHP's per-directory config
  // using a router prepend, as auto_prepend_file does not run before routers.
  const routerPath = path.join(temp, 'router.php');
  await writeFile(routerPath, `<?php require __DIR__ . '/provider.php'; require ${JSON.stringify(path.join(root, 'tests/fixtures/ovh-router.php'))};`);
  server.kill();
  await new Promise(resolve => server.once('exit', resolve));
  server = spawn('php', ['-d', 'disable_functions=curl_exec,curl_getinfo', '-S', `127.0.0.1:${port}`,
    '-t', www, routerPath], { stdio: 'ignore' });
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(base)).status === 200) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  await writeFile(path.join(temp, 'insur-config.php'), `<?php return [
    'RESEND_API_KEY' => 'local-unit-test-no-network',
    'CONTACT_TO' => 'recipient@example.com', 'CONTACT_FROM' => 'sender@example.com'];`);
  assert.equal((await request()).response.status, 200, 'Mocked provider success');
  assert.equal((await request(valid, { 'X-Forwarded-For': '192.0.2.10' })).response.status, 429, 'Rate limit cannot be bypassed by forwarded headers');
  for (const [status, body] of [[500, '{"message":"upstream error"}'], [200, '{}']]) {
    await rm(path.join(temp, '.insur-contact-rate-limit'), { recursive: true, force: true });
    await writeFile(path.join(temp, 'provider-status.txt'), String(status));
    await writeFile(path.join(temp, 'provider-body.json'), body);
    assert.equal((await request()).response.status, 502, 'Provider error must not return success');
  }
  console.log('OVH checks passed: 16 pages, discovery/assets/404s, PHP validation, disabled sending, mocked provider success/failure, persistent rate limiting. No email was sent.');
} finally {
  if (server && server.exitCode === null) {
    server.kill();
    await new Promise(resolve => server.once('exit', resolve));
  }
  await rm(temp, { recursive: true, force: true });
}
