import { Header, Footer } from '../components/site';
export const metadata = { title: 'Page introuvable', robots: { index: false, follow: true } };
export default function NotFound(){return <><Header/><main id="contenu" className="not-found wrap"><p className="eyebrow">Page introuvable · 404</p><h1>Retrouvons<br/>le bon chemin.</h1><p>Cette page n’existe pas ou a été déplacée.</p><a className="button primary" href="/">Revenir à l’accueil</a></main><Footer/></>}
