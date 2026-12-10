import { notFound } from 'next/navigation';
import { InnerPage } from '../../components/site';
import { StructuredData } from '../../components/seo/structured-data';
import { getPage, sitePages } from '../../lib/page-catalog';
import { pageMetadata } from '../../lib/seo/metadata';
import { pageGraph } from '../../lib/seo/structured-data';

type Props = { params: Promise<{ slug: string[] }> };

async function resolvePage({ params }: Props) {
  const { slug } = await params;
  const page = getPage('/' + slug.join('/'));
  if (!page) notFound();
  return page;
}

export function generateStaticParams() {
  return sitePages.filter(page => page.path !== '/').map(page => ({ slug: page.path.slice(1).split('/') }));
}

export async function generateMetadata(props: Props) { return pageMetadata(await resolvePage(props)); }

export default async function Page(props: Props) {
  const page = await resolvePage(props);
  return <><StructuredData data={pageGraph(page)} /><InnerPage path={page.path.slice(1)} /></>;
}
