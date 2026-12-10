import type { Metadata } from 'next';
import './globals.css';
import { GoldCursor } from '../components/gold-cursor';
import { StructuredData } from '../components/seo/structured-data';
import { brand, seoConfig } from '../lib/seo/config';
import { organizationGraph } from '../lib/seo/structured-data';
export const metadata: Metadata = {
 metadataBase: new URL(seoConfig.origin),
 title: { default: 'INSÛR Sécurité Privée | L’exigence de sécurité au Sénégal', template: '%s | INSÛR Sécurité Privée' },
 description: 'INSÛR Sécurité Privée : une approche professionnelle de la protection des biens et des personnes au Sénégal. Découvrez nos sept expertises.',
 applicationName: brand.name,
 icons: { icon: [{ url: '/favicon.ico', sizes: '32x32' }, { url: '/icon.png', type: 'image/png', sizes: '192x192' }], apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }] },
 robots: { index: seoConfig.indexable, follow: true },
};
export default function Layout({children}:{children:React.ReactNode}) {
 return <html lang="fr" suppressHydrationWarning><head><meta name="color-scheme" content="dark light"/><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550;600;650;700&family=Manrope:wght@400;500;550;600;650;700;750;800&display=swap"/><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/><script dangerouslySetInnerHTML={{__html:`try{document.documentElement.dataset.theme=localStorage.getItem('insur-theme')||'dark'}catch(e){document.documentElement.dataset.theme='dark'}`}}/></head><body><StructuredData data={organizationGraph()}/>{children}<GoldCursor/></body></html>;
}
