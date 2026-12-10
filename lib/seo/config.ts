export interface SeoConfig {
  readonly origin: string;
  readonly indexable: boolean;
}

export const brand = {
  name: 'INSÛR Sécurité Privée', locale: 'fr_SN', language: 'fr',
  socialImage: '/images/social-insur.jpg', socialImageAlt: 'INSÛR Sécurité Privée — Dakar, Sénégal',
} as const;

/** Only these public settings are embedded by Vite; never expose all of env. */
export function createSeoConfig(origin = 'https://insur.sn', allowIndexing = 'false'): SeoConfig {
  const url = new URL(origin);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('SITE_URL doit être une origine HTTPS, sans chemin, identifiants ni paramètres.');
  }
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || /\.(?:example|test|invalid|localhost)$/.test(url.hostname)) {
    throw new Error('SITE_URL doit désigner le domaine public officiel.');
  }
  if (!['true', 'false'].includes(allowIndexing)) throw new Error('SEO_INDEXABLE doit valoir true ou false.');
  return Object.freeze({ origin: url.origin, indexable: allowIndexing === 'true' });
}

// Enable indexing for the public build; the private preview remains noindex.
export const seoConfig = createSeoConfig(process.env.SITE_URL, process.env.SEO_INDEXABLE);

export function absoluteUrl(path: string, config: SeoConfig = seoConfig): string {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Une URL interne absolue est requise.');
  return new URL(path, config.origin).href;
}
