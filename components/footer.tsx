import { ArrowUp, ArrowUpRight, ChevronDown, MapPin } from 'lucide-react';
import { expertises } from '../lib/content';
import { navigation } from '../lib/page-catalog';

function ExpertiseLinks() {
  return <nav className="footer-links" aria-label="Expertises en pied de page">
    {expertises.map(expertise => <a key={expertise.slug} href={'/expertises/' + expertise.slug} target="_blank" rel="noopener noreferrer" aria-label={expertise.title + ' (s’ouvre dans un nouvel onglet)'}>{expertise.title}</a>)}
  </nav>;
}

export function Footer() {
  return <footer className="site-footer">
    <div className="footer-horizon">
      <img className="footer-skyline" src="/images/dakar-skyline.svg" width="1600" height="200" alt="" aria-hidden="true" loading="lazy" decoding="async" />
      <div className="footer-horizon-inner wrap">
        <span className="footer-city"><span aria-hidden="true" />Dakar, Sénégal</span>
        <a className="footer-top" href="#contenu" aria-label="Retour en haut de la page"><ArrowUp size={18} aria-hidden="true" /></a>
      </div>
    </div>

    <div className="footer-layout wrap">
      <div className="footer-identity">
        <a className="footer-logo" href="/" aria-label="INSÛR Sécurité Privée, accueil"><img src="/images/logo-transparent.png" width="180" height="90" loading="lazy" decoding="async" alt="Logo INSÛR Sécurité Privée" /></a>
        <p className="footer-tagline">L’exigence de sécurité,<br />l’excellence opérationnelle.</p>
        <p className="footer-intro">Une approche professionnelle.<br />Un ancrage sénégalais.</p>
        <span className="footer-location"><MapPin size={15} aria-hidden="true" />Dakar, Sénégal</span>
      </div>

      <div className="footer-discover">
        <h2 className="footer-heading">Découvrir INSÛR</h2>
        <nav className="footer-links" aria-label="Navigation en pied de page">
          {navigation.slice(1).map(([label, href]) => <a href={href} key={href}>{label}</a>)}
          <a href="/demande-de-devis">Demander un devis</a>
        </nav>
      </div>

      <div className="footer-expertise-column">
        <div className="footer-expertise-desktop">
          <h2 className="footer-heading">Nos expertises</h2>
          <ExpertiseLinks />
        </div>
        <details className="footer-expertise-mobile">
          <summary>Nos expertises<span className="footer-expertise-count">{String(expertises.length).padStart(2, '0')}</span><ChevronDown size={18} aria-hidden="true" /></summary>
          <ExpertiseLinks />
        </details>
      </div>

      <div className="footer-contact">
        <span className="footer-contact-label">Construisons la confiance</span>
        <h2>Votre sécurité.<br /><span>Notre priorité.</span></h2>
        <p>Parlons de vos besoins et de la protection de ce qui compte pour vous.</p>
        <a className="footer-contact-link" href="/contact">Nous contacter<ArrowUpRight size={18} aria-hidden="true" /></a>
      </div>
    </div>

    <div className="footer-meta wrap">
      <div className="footer-copyright"><span>© {new Date().getFullYear()} INSÛR Sécurité Privée</span><span className="footer-illustration-note">Visuels d’illustration</span></div>
      <nav className="footer-legal" aria-label="Informations légales"><a href="/mentions-legales">Mentions légales</a><a href="/confidentialite">Confidentialité</a></nav>
      <span className="footer-signature">Conçu et développé par <a href="https://die-niang.vercel.app/" target="_blank" rel="noopener noreferrer" aria-label="Portfolio de Dié Niang (s’ouvre dans un nouvel onglet)">Dié Niang<ArrowUpRight size={12} aria-hidden="true" /></a></span>
    </div>
  </footer>;
}
