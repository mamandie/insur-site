import { getPage } from '../page-catalog';
import { seoConfig, type SeoConfig } from './config';

/** Normalize known page URLs, preserving preview hosts and query parameters. */
export function normalizedPageUrl(request: Request, config: SeoConfig = seoConfig): URL | undefined {
  if (!['GET', 'HEAD'].includes(request.method)) return;
  const url = new URL(request.url);
  const path = url.pathname === '/' ? '/' : url.pathname.replace(/\/+$/, '');
  if (!getPage(path)) return;
  const canonical = new URL(config.origin);
  const officialHost = url.hostname === canonical.hostname || url.hostname === `www.${canonical.hostname}`;
  const changeOrigin = officialHost && url.origin !== canonical.origin;
  if (path === url.pathname && !changeOrigin) return;
  if (changeOrigin) { url.protocol = canonical.protocol; url.host = canonical.host; }
  url.pathname = path;
  return url;
}

export function protectIndexing(request: Request, response: Response, config: SeoConfig = seoConfig): Response {
  const url = new URL(request.url);
  const page = getPage(url.pathname);
  const headers = new Headers(response.headers);
  if (!config.indexable || url.origin !== config.origin || response.status >= 400 || page?.indexable === false || url.pathname.startsWith('/api/')) {
    headers.set('X-Robots-Tag', 'noindex, follow');
  }
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
