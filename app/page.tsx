import { Home } from '../components/site';
import { StructuredData } from '../components/seo/structured-data';
import { getPage } from '../lib/page-catalog';
import { pageMetadata } from '../lib/seo/metadata';
import { pageGraph } from '../lib/seo/structured-data';

const home = getPage('/')!;
export const metadata = pageMetadata(home);
export default function Page() { return <><StructuredData data={pageGraph(home)} /><Home /></>; }
