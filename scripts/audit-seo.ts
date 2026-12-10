import assert from 'node:assert/strict';
import { sitePages, getBreadcrumbs, getPage } from '../lib/page-catalog';
import { absoluteUrl, createSeoConfig } from '../lib/seo/config';

const base = new URL(process.argv[2] || 'http://127.0.0.1:8787');
const publicMetadata = process.argv.includes('--public-metadata');
const config = createSeoConfig('https://insur.sn', String(publicMetadata));
const titles = new Set<string>();
const descriptions = new Set<string>();
const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function attributes(tag: string) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(match => [match[1], decode(match[2])]));
}

for (const page of sitePages) {
  const response = await fetch(new URL(page.path, base));
  assert.equal(response.status, 200, page.path);
  const html = await response.text();
  const meta = [...html.matchAll(/<meta\b[^>]*>/g)].map(match => attributes(match[0]));
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(match => attributes(match[0]));
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] || '');
  assert.ok(title.includes(page.title), `Title: ${page.path}`);
  assert.ok(!titles.has(title), `Duplicate title: ${page.path}`); titles.add(title);
  const description = meta.find(tag => tag.name === 'description')?.content;
  assert.equal(description, page.description, `Description: ${page.path}`);
  assert.ok(!descriptions.has(description), `Duplicate description: ${page.path}`); descriptions.add(description);
  assert.equal(links.filter(tag => tag.rel === 'canonical').length, 1, page.path);
  assert.equal(new URL(links.find(tag => tag.rel === 'canonical')!.href).href, absoluteUrl(page.path, config));
  assert.equal(new URL(meta.find(tag => tag.property === 'og:url')!.content).href, absoluteUrl(page.path, config));
  assert.equal(meta.find(tag => tag.name === 'twitter:card')?.content, 'summary_large_image');
  const robots = meta.find(tag => tag.name === 'robots')?.content || '';
  assert.match(robots, publicMetadata && page.indexable ? /(?:^|,\s*)index(?:,|$)/ : /noindex/, page.path);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `One H1: ${page.path}`);
  assert.match(html, /<html[^>]*lang="fr"/);
  assert.match(meta.find(tag => tag.name === 'viewport')?.content || '', /width=device-width/);
  for (const anchor of [...html.matchAll(/<a\b[^>]*>/g)].map(match => attributes(match[0]))) {
    if (anchor.href?.startsWith('/')) assert.ok(getPage(new URL(anchor.href, base).pathname), `Broken internal link on ${page.path}: ${anchor.href}`);
  }
  const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(match => JSON.parse(match[1])['@graph']);
  assert.ok(graphs.some(node => node['@type'] === 'Organization'), page.path);
  assert.ok(graphs.some(node => node['@id'] === absoluteUrl(page.path, config) + '#webpage'), page.path);
  if (page.path !== '/') {
    assert.match(html, /aria-label="Fil d’Ariane"/);
    assert.equal(graphs.find(node => node['@type'] === 'BreadcrumbList')?.itemListElement.length, getBreadcrumbs(page).length);
  }
  if (page.expertise) assert.ok(graphs.some(node => node['@type'] === 'Service'));
  for (const image of [...html.matchAll(/<img\b[^>]*>/g)].map(match => attributes(match[0]))) {
    assert.ok('alt' in image && image.width && image.height, `Image attributes: ${page.path}`);
  }
  console.log(`PASS ${page.path}`);
}

const robots = await fetch(new URL('/robots.txt', base));
assert.equal(robots.status, 200);
const rules = await robots.text();
assert.match(rules, /Disallow: \/api\//);
assert.equal(rules.includes('Sitemap: https://insur.sn/sitemap.xml'), publicMetadata);
const sitemap = await fetch(new URL('/sitemap.xml', base));
assert.equal(sitemap.status, 200);
assert.match(sitemap.headers.get('content-type') || '', /xml/);
const xml = await sitemap.text();
assert.equal((xml.match(/<loc>/g) || []).length, publicMetadata ? 14 : 0);
for (const path of ['/page-introuvable-seo', '/expertises/inconnue', '/contact/route-inconnue']) {
  const missing = await fetch(new URL(path, base));
  assert.equal(missing.status, 404, `Real 404: ${path}`);
  assert.match(missing.headers.get('x-robots-tag') || '', /noindex/);
}
const redirect = await fetch(new URL('/expertises/?utm_source=audit', base), { redirect: 'manual' });
assert.equal(redirect.status, 308);
assert.equal(new URL(redirect.headers.get('location')!).pathname, '/expertises');
assert.equal(new URL(redirect.headers.get('location')!).search, '?utm_source=audit');
for (const path of ['/images/social-insur.jpg', '/favicon.ico', '/icon.png', '/apple-touch-icon.png', '/images/responsive/equipe-480.webp']) {
  assert.equal((await fetch(new URL(path, base))).status, 200, path);
}
console.log(`SEO audit passed: ${sitePages.length} pages, ${publicMetadata ? 'public' : 'preview'} metadata, discovery, assets, redirects and 404s.`);
