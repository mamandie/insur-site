'use client';

import { cloneElement, useEffect, useRef, useState, type ReactElement } from 'react';
import { SectionTitle } from './section-title';

type Card = ReactElement<{ duplicate?: boolean }>;

export function ExpertiseGallery({ cards }: { cards: Card[] }) {
  const section = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const firstGroup = useRef<HTMLDivElement>(null);
  const nextGroup = useRef<HTMLDivElement>(null);
  const resume = useRef<() => void>(() => {});
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const container = section.current;
    const track = rail.current;
    const first = firstGroup.current;
    const next = nextGroup.current;
    if (!container || !track || !first || !next) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hasKeyboardFocus = () => container.contains(document.activeElement)
      && document.activeElement instanceof Element && document.activeElement.matches(':focus-visible');
    let focused = hasKeyboardFocus();
    let touching = false;
    let inView = false;
    let settling = false;
    let timer = 0;
    let frame = 0;
    let previous = 0;
    let position = track.scrollLeft;
    let distance = 0;

    function stop() { cancelAnimationFrame(frame); frame = 0; previous = 0; }
    function tick(time: number) {
      // Carry fractional pixels so the speed stays smooth on high-refresh screens.
      if (previous) position += Math.min(time - previous, 64) * 0.03;
      previous = time;
      position = ((position % distance) + distance) % distance;
      track!.scrollLeft = position;
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      stop();
      if (paused || motion.matches || focused || touching || settling || !inView || document.hidden || distance <= 0) return;
      position = track!.scrollLeft;
      frame = requestAnimationFrame(tick);
    }
    function measure() {
      distance = next!.offsetLeft - first!.offsetLeft;
      refresh();
    }
    function settle(delay: number) {
      stop();
      settling = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { settling = false; refresh(); }, delay);
    }
    function interact() { settle(500); }
    resume.current = interact;
    // Clicking a card can leave it focused; only keyboard focus should pause it.
    function focus() { focused = hasKeyboardFocus(); refresh(); }
    function blur(event: FocusEvent) {
      focused = event.relatedTarget instanceof Element && container!.contains(event.relatedTarget)
        && event.relatedTarget.matches(':focus-visible');
      refresh();
    }
    function down(event: PointerEvent) {
      focused = false;
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        touching = true;
        stop();
      } else refresh();
    }
    function up() { if (touching) { touching = false; settle(200); } }

    const resize = new ResizeObserver(measure);
    resize.observe(track);
    resize.observe(first);
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; refresh(); });
    observer.observe(container);
    container.addEventListener('focusin', focus);
    container.addEventListener('focusout', blur);
    container.addEventListener('pointerdown', down, { passive: true });
    track.addEventListener('wheel', interact, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    window.addEventListener('pointercancel', up, { passive: true });
    window.addEventListener('blur', up);
    document.addEventListener('visibilitychange', refresh);
    motion.addEventListener('change', measure);
    measure();

    return () => {
      stop();
      window.clearTimeout(timer);
      resume.current = () => {};
      resize.disconnect();
      observer.disconnect();
      container.removeEventListener('focusin', focus);
      container.removeEventListener('focusout', blur);
      container.removeEventListener('pointerdown', down);
      track.removeEventListener('wheel', interact);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', up);
      document.removeEventListener('visibilitychange', refresh);
      motion.removeEventListener('change', measure);
    };
  }, [paused]);

  function step(direction: number) {
    const track = rail.current;
    const first = firstGroup.current;
    const next = nextGroup.current;
    if (!track || !first || !next) return;
    resume.current();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const distance = next.offsetLeft - first.offsetLeft;
    const card = first.firstElementChild as HTMLElement | null;
    const amount = card ? card.offsetWidth + parseFloat(getComputedStyle(first).gap) : 380;
    if (!reduced && distance > 0) {
      const position = ((track.scrollLeft % distance) + distance) % distance;
      track.scrollLeft = position + (direction < 0 && position < amount ? distance : 0);
    }
    track.scrollBy({ left: amount * direction, behavior: reduced ? 'auto' : 'smooth' });
  }

  return (
    <section ref={section} className="expertise-section continuous-gallery" aria-labelledby="expertise-gallery-title">
      <div className="wrap section-top">
        <SectionTitle
          eyebrow="Nos domaines d’intervention"
          lines={['Sept métiers.', 'Une même exigence.']}
          id="expertise-gallery-title"
        />
        <div className="gallery-controls">
          <a className="text-link" href="/expertises">Toutes nos expertises</a>
          <div>
            <button className="gallery-autoplay" onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? 'Relancer le défilement des expertises' : 'Mettre le défilement des expertises en pause'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">{paused ? <path d="m8 5 11 7-11 7V5Z"/> : <path d="M9 5v14M15 5v14"/>}</svg>
            </button>
            <button aria-label="Expertises précédentes" onClick={() => step(-1)}><Chevron reverse/></button>
            <button aria-label="Expertises suivantes" onClick={() => step(1)}><Chevron/></button>
          </div>
        </div>
      </div>
      <div ref={rail} className="expertise-rail" aria-label="Découvrir nos sept expertises" aria-live="off">
        <div ref={firstGroup} className="expertise-track-group">{cards}</div>
        {[0, 1].map(copy => <div ref={copy === 0 ? nextGroup : undefined} key={copy} className="expertise-track-group expertise-track-copy" aria-hidden="true">{cards.map(card => cloneElement(card, { duplicate: true }))}</div>)}
      </div>
      <div className="rail-foot wrap"><span>Prévenir. Protéger. Rassurer.</span><span>Explorez nos savoir-faire</span></div>
    </section>
  );
}

function Chevron({ reverse = false }: { reverse?: boolean }) {
  return <svg className={reverse ? 'reverse' : undefined} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>;
}
