'use client';

import type { PointerEvent as ReactPointerEvent } from 'react';
import { ShieldCheck, CircleCheck, ClipboardCheck, Zap, LockKeyhole } from 'lucide-react';
import { values } from '../lib/content';
import { SectionTitle } from './section-title';

const icons = [ShieldCheck, CircleCheck, ClipboardCheck, Zap, LockKeyhole];

function animateTouch(event: ReactPointerEvent<HTMLLIElement>) {
  if (event.pointerType === 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const card = event.currentTarget;
  card.getAnimations().filter(animation => animation.id === 'value-touch').forEach(animation => animation.cancel());
  const shadow = getComputedStyle(card).boxShadow;
  card.animate([
    { transform: 'translateY(0) scale(1)', boxShadow: shadow },
    { transform: 'translateY(-8px) scale(1.015)', boxShadow: '0 16px 34px rgb(0 0 0 / .25), 0 0 24px rgb(252 194 4 / .2)', offset: 0.4 },
    { transform: 'translateY(0) scale(1)', boxShadow: shadow },
  ], { id: 'value-touch', duration: 550, easing: 'cubic-bezier(.2,.7,.2,1)' });
}

export function HomeValues() {
  return (
    <section className="home-values-section" aria-labelledby="home-values-title">
      <div className="wrap">
        <div className="home-values-heading">
          <SectionTitle
            eyebrow="Nos engagements"
            lines={['La confiance se construit', 'par l’exigence.']}
            id="home-values-title"
          />
          <div className="home-values-intro">
            <p>Au-delà d’une présence, une manière d’agir.<br/>Cinq valeurs guident notre approche.</p>
            <a className="text-link" href="/engagements">Ce qui nous engage <span className="link-line"/></a>
          </div>
        </div>
        <ul className="home-value-cards" aria-label="Les cinq valeurs d’INSÛR">
          {values.map(([title, description], index) => {
            const ValueIcon = icons[index];
            return (
              <li className="home-value-card" key={title} onPointerDown={animateTouch}>
                <ValueIcon size={32} strokeWidth={1.5} aria-hidden="true"/>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
