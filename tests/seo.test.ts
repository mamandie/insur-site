import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getBreadcrumbs, getPage, sitePages } from '../lib/page-catalog';
import { absoluteUrl, createSeoConfig } from '../lib/seo/config';
import { pageMetadata } from '../lib/seo/metadata';
import { robotsRules, sitemapEntries } from '../lib/seo/discovery';
import { organizationGraph, pageGraph, serializeJsonLd } from '../lib/seo/structured-data';
import { normalizedPageUrl, protectIndexing } from '../lib/seo/http';

const preview = createSeoConfig();
const production = createSeoConfig('https://insur.sn', 'true');

test('rejects invalid public domains and ambiguous indexing configuration', () => {
  for (const origin of ['http://insur.sn', 'https://insur.sn/path', 'https://user:pass@insur.sn', 'https://localhost', 'https://insur.test', 'https://insur.sn?x=1']) {
    assert.throws(() => createSeoConfig(origin, 'true'));
  }
  assert.throws(() => createSeoConfig('https://insur.sn', 'yes'));
  assert.throws(() => absoluteUrl('//other.test', production));
  assert.equal(production.origin, 'https://insur.sn');
});

test('all pages have unique metadata, canonical and matching social URL', () => {
  assert.equal(sitePages.length, 16);
  assert.equal(new Set(sitePages.map(page => page.path)).size, 16);
  assert.equal(new Set(sitePages.map(page => page.title)).size, 16);
  assert.equal(new Set(sitePages.map(page => page.description)).size, 16);
  for (const page of sitePages) {
    const metadata = pageMetadata(page, production);
    assert.equal(metadata.alternates?.canonical, absoluteUrl(page.path, production));
    assert.equal(metadata.openGraph?.url, metadata.alternates?.canonical);
    assert.equal(metadata.description, page.description);
    assert.ok(page.description.length >= 80 && page.description.length <= 210, page.path);
    assert.deepEqual((metadata.robots as { index: boolean }).index, page.indexable);
    assert.equal((pageMetadata(page, preview).robots as { index: boolean }).index, false);
  }
});

test('sitemap contains exactly the indexable canonicals and never draft legal pages', () => {
  assert.deepEqual(sitemapEntries(preview), []);
  const entries = sitemapEntries(production);
  assert.equal(entries.length, 14);
  assert.deepEqual(entries.map(entry => entry.url), sitePages.filter(page => page.indexable).map(page => absoluteUrl(page.path, production)));
  assert.equal(robotsRules(preview).sitemap, undefined);
  assert.equal(robotsRules(production).sitemap, 'https://insur.sn/sitemap.xml');
});

test('service breadcrumbs link to home, expertise collection and current page', () => {
  for (const page of sitePages.filter(page => page.kind === 'service')) {
    assert.deepEqual(getBreadcrumbs(page).map(crumb => crumb.path), ['/', '/expertises', page.path]);
    const graph = pageGraph(page, production)['@graph'] as Record<string, any>[];
    const breadcrumb = graph.find(node => node['@type'] === 'BreadcrumbList')!;
    assert.deepEqual(breadcrumb.itemListElement.map((item: any) => item.item), getBreadcrumbs(page).map(crumb => absoluteUrl(crumb.path, production)));
    const service = graph.find(node => node['@type'] === 'Service')!;
    assert.equal(service.provider['@id'], 'https://insur.sn/#organization');
    assert.equal(service.url, absoluteUrl(page.path, production));
  }
});

test('structured data uses confirmed information and escapes HTML parser breakouts', () => {
  const data = organizationGraph(production);
  const organization = (data['@graph'] as Record<string, unknown>[])[0];
  for (const unsupported of ['telephone', 'review', 'aggregateRating', 'openingHours', 'streetAddress']) assert.equal(organization[unsupported], undefined);
  const unsafe = { text: '</script><script>alert(1)</script>\u2028\u2029' };
  const serialized = serializeJsonLd(unsafe);
  assert.equal(serialized.includes('<'), false);
  assert.deepEqual(JSON.parse(serialized), unsafe);
});

test('private builds, alternative hosts, legal pages, errors and APIs stay noindex', () => {
  const response = (url: string, config = production, status = 200) => protectIndexing(new Request(url), new Response('html', { status }), config);
  assert.equal(response('https://insur.sn/', production).headers.get('X-Robots-Tag'), null);
  for (const result of [response('https://insur.sn/', preview), response('https://preview.chatgpt.site/'), response('https://insur.sn/mentions-legales'), response('https://insur.sn/confidentialite'), response('https://insur.sn/absent', production, 404), response('https://insur.sn/api/contact')]) {
    assert.equal(result.headers.get('X-Robots-Tag'), 'noindex, follow');
  }
});

test('trailing slash redirects preserve query parameters and ignore unknown routes and POST', () => {
  const input = 'https://insur.sn/expertises/?utm_source=test';
  assert.equal(normalizedPageUrl(new Request(input))?.href, 'https://insur.sn/expertises?utm_source=test');
  assert.equal(normalizedPageUrl(new Request(input, { method: 'POST' })), undefined);
  for (const path of ['/', '/absent/', '/api/contact/', '/images/']) assert.equal(normalizedPageUrl(new Request('https://insur.sn' + path)), undefined);
  assert.equal(getPage('/absent'), undefined);
  assert.equal(normalizedPageUrl(new Request('http://www.insur.sn/contact?ref=test'), production)?.href, 'https://insur.sn/contact?ref=test');
  assert.equal(normalizedPageUrl(new Request('https://preview.chatgpt.site/contact'), production), undefined);
});
