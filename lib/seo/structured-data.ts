import { getBreadcrumbs, sitePages, type SitePage } from '../page-catalog';
import { absoluteUrl, brand, seoConfig, type SeoConfig } from './config';

type JsonLd = Record<string, unknown>;

export function organizationGraph(config: SeoConfig = seoConfig): JsonLd {
  return {
    '@context': 'https://schema.org', '@graph': [
      {
        // No invented phone, street address, opening hours, reviews or licences.
        '@type': 'Organization', '@id': absoluteUrl('/#organization', config), name: brand.name,
        url: absoluteUrl('/', config), logo: absoluteUrl('/images/logo-transparent.png', config),
        address: { '@type': 'PostalAddress', addressLocality: 'Dakar', addressCountry: 'SN' },
      },
      {
        '@type': 'WebSite', '@id': absoluteUrl('/#website', config), url: absoluteUrl('/', config),
        name: brand.name, inLanguage: brand.language, publisher: { '@id': absoluteUrl('/#organization', config) },
      },
    ],
  };
}

export function pageGraph(page: SitePage, config: SeoConfig = seoConfig): JsonLd {
  const url = absoluteUrl(page.path, config);
  const graph: JsonLd[] = [{
    '@type': page.kind === 'about' ? 'AboutPage' : page.kind === 'contact' ? 'ContactPage' : page.kind === 'collection' ? 'CollectionPage' : 'WebPage',
    '@id': `${url}#webpage`, url, name: page.title, description: page.description, inLanguage: brand.language,
    isPartOf: { '@id': absoluteUrl('/#website', config) }, about: { '@id': absoluteUrl('/#organization', config) },
    primaryImageOfPage: { '@type': 'ImageObject', url: absoluteUrl(`/images/${page.image}.webp`, config) },
    ...(page.path !== '/' ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    ...(page.expertise ? { mainEntity: { '@id': `${url}#service` } } : {}),
  }];
  if (page.path !== '/') graph.push({
    '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
    itemListElement: getBreadcrumbs(page).map((crumb, index) => ({
      '@type': 'ListItem', position: index + 1, name: crumb.label, item: absoluteUrl(crumb.path, config),
    })),
  });
  if (page.expertise) graph.push({
    '@type': 'Service', '@id': `${url}#service`, url, name: page.expertise.title,
    serviceType: page.expertise.title, description: page.expertise.description,
    provider: { '@id': absoluteUrl('/#organization', config) }, areaServed: { '@type': 'Country', name: 'Sénégal' },
    mainEntityOfPage: { '@id': `${url}#webpage` },
  });
  if (page.path === '/expertises') graph.push({
    '@type': 'ItemList', '@id': `${url}#expertises`, name: 'Nos expertises en sécurité privée',
    itemListElement: sitePages.filter(item => item.kind === 'service').map((item, index) => ({
      '@type': 'ListItem', position: index + 1, name: item.label, url: absoluteUrl(item.path, config),
    })),
  });
  return { '@context': 'https://schema.org', '@graph': graph };
}

/** Prevent HTML parser breakouts if editorial text contains script markup. */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}
