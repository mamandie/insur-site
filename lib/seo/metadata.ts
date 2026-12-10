import type { Metadata } from 'next';
import type { SitePage } from '../page-catalog';
import { absoluteUrl, brand, seoConfig, type SeoConfig } from './config';

export function pageMetadata(page: SitePage, config: SeoConfig = seoConfig): Metadata {
  const title = `${page.title} | INSÛR`;
  const index = config.indexable && page.indexable;
  const url = absoluteUrl(page.path, config);
  const image = { url: absoluteUrl(brand.socialImage, config), width: 1200, height: 630, alt: brand.socialImageAlt };
  return {
    title: { absolute: title }, description: page.description, alternates: { canonical: url },
    robots: { index, follow: true, googleBot: { index, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
    openGraph: { type: 'website', locale: brand.locale, siteName: brand.name, title, description: page.description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description: page.description, images: [image] },
  };
}
