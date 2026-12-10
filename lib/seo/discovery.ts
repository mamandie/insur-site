import type { MetadataRoute } from 'next';
import { sitePages } from '../page-catalog';
import { absoluteUrl, seoConfig, type SeoConfig } from './config';

export function sitemapEntries(config: SeoConfig = seoConfig): MetadataRoute.Sitemap {
  if (!config.indexable) return [];
  // Editorial dates are not available; do not fabricate lastmod timestamps.
  return sitePages.filter(page => page.indexable).map(page => ({ url: absoluteUrl(page.path, config) }));
}

export function robotsRules(config: SeoConfig = seoConfig): MetadataRoute.Robots {
  // Permit crawling of previews so robots can read the noindex directive.
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    ...(config.indexable ? { sitemap: absoluteUrl('/sitemap.xml', config) } : {}),
  };
}
