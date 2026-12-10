import { expertises } from './content';

/** Single source for navigation, metadata, breadcrumbs and sitemap. */
export interface SitePage {
  path: string;
  label: string;
  title: string;
  description: string;
  image: string;
  indexable: boolean;
  kind: 'page' | 'about' | 'contact' | 'collection' | 'service';
  expertise?: (typeof expertises)[number];
}

export const sitePages: readonly SitePage[] = [
  { path: '/', label: 'Accueil', title: 'Sécurité privée à Dakar et au Sénégal', description: 'INSÛR Sécurité Privée à Dakar : gardiennage, surveillance et protection des biens et des personnes au Sénégal. Découvrez nos expertises et présentez votre projet.', image: 'secteurs', indexable: true, kind: 'page' },
  { path: '/a-propos', label: 'À propos', title: 'Notre vision de la sécurité privée au Sénégal', description: 'Découvrez INSÛR, son ancrage à Dakar et sa vision de la sécurité privée au Sénégal : professionnalisme, proximité et protection des biens et des personnes.', image: 'equipe', indexable: true, kind: 'about' },
  { path: '/expertises', label: 'Nos expertises', title: 'Nos expertises en sécurité privée au Sénégal', description: 'Explorez les sept expertises INSÛR : gardiennage, sécurité cynophile, industrielle, portuaire, prévention incendie, protection rapprochée et transport de valeurs.', image: 'gardiennage', indexable: true, kind: 'collection' },
  { path: '/secteurs', label: 'Nos secteurs', title: 'Sécurité des entreprises et des sites au Sénégal', description: 'Entreprises, industries, mines, ports, institutions, commerces et résidences : découvrez les approches de sécurité INSÛR adaptées à chaque environnement.', image: 'secteurs', indexable: true, kind: 'collection' },
  { path: '/engagements', label: 'Nos engagements', title: 'Nos engagements pour votre sécurité au Sénégal', description: 'Professionnalisme, fiabilité, discipline, réactivité et confidentialité : les cinq valeurs qui guident les projets de sécurité privée INSÛR au Sénégal.', image: 'valeurs', indexable: true, kind: 'page' },
  { path: '/contact', label: 'Contact', title: 'Contact à Dakar — Votre projet de sécurité', description: 'Contactez INSÛR Sécurité Privée à Dakar pour étudier vos besoins de surveillance, de gardiennage ou de protection au Sénégal. Présentez-nous votre projet.', image: 'accueil', indexable: true, kind: 'contact' },
  { path: '/demande-de-devis', label: 'Demander un devis', title: 'Devis de sécurité privée à Dakar et au Sénégal', description: 'Présentez votre projet de sécurité à INSÛR : expertise recherchée, localisation et besoins de protection. Demandez une étude adaptée à votre site au Sénégal.', image: 'protection', indexable: true, kind: 'contact' },
  // Draft legal information stays excluded until validated.
  { path: '/mentions-legales', label: 'Mentions légales', title: 'Mentions légales', description: 'Informations sur l’éditeur du site INSÛR Sécurité Privée, l’hébergement, les contenus et le périmètre des activités présentées.', image: 'secteurs', indexable: false, kind: 'page' },
  { path: '/confidentialite', label: 'Confidentialité', title: 'Politique de confidentialité', description: 'Informations sur les données des formulaires INSÛR, leur utilisation pour votre demande et les préférences de navigation sur le site.', image: 'secteurs', indexable: false, kind: 'page' },
  ...expertises.map(expertise => ({
    path: `/expertises/${expertise.slug}`, label: expertise.title,
    title: `${expertise.title} au Sénégal`,
    description: `INSÛR au Sénégal : ${expertise.description} Étudions les besoins de votre projet.`,
    image: expertise.image, indexable: true, kind: 'service' as const, expertise,
  })),
];

export function getPage(path: string): SitePage | undefined {
  return sitePages.find(page => page.path === path);
}

export const navigation = sitePages.slice(0, 6).map(page => [page.label, page.path] as const);

export function getBreadcrumbs(page: SitePage) {
  return [
    { label: 'Accueil', path: '/' },
    ...(page.kind === 'service' ? [{ label: 'Nos expertises', path: '/expertises' }] : []),
    ...(page.path === '/' ? [] : [{ label: page.label, path: page.path }]),
  ];
}
