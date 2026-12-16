'use client';

import { useEffect, useState, type CSSProperties } from 'react';

const LETTER_INTERVAL = 0.095;
const SUBTITLE_INTERVAL = 0.04;
const SUBTITLE = 'Sécurité privée au Sénégal';
const TITLE_LINES = ['L’exigence de sécurité,', 'l’excellence', 'opérationnelle.'];
// Begin the title as soon as the subtitle's last letter finishes its 0.45s fade.
const TITLE_DELAY = 0.4 + (Array.from(SUBTITLE).length - 1) * SUBTITLE_INTERVAL + 0.45;

/** Reveal letters without changing word wrapping or the reserved text width. */
function LetterReveal({ text, delay, offset = 0, interval = LETTER_INTERVAL }: {
  text: string;
  delay: number;
  offset?: number;
  interval?: number;
}) {
  let position = offset;

  return (
    <span className="letter-reveal" aria-hidden="true">
      {text.split(/(\s+)/).map((word, wordIndex) => {
        if (/^\s+$/.test(word)) {
          position += Array.from(word).length;
          return word;
        }

        return (
          <span className="reveal-word" key={wordIndex}>
            {Array.from(word).map((letter, letterIndex) => {
              const letterDelay = delay + position++ * interval;
              return (
                <span
                  key={letterIndex}
                  className="reveal-letter"
                  style={{ '--letter-delay': `${letterDelay.toFixed(3)}s` } as CSSProperties}
                >
                  {letter}
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

function useLetterAnimation() {
  const [cycle, setCycle] = useState(0);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setInterval> | undefined;

    const schedule = () => {
      setAnimated(!preference.matches);
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
      if (!preference.matches && !document.hidden) {
        timer = setInterval(() => setCycle(current => current + 1), 14000);
      }
    };
    const restart = () => {
      setCycle(current => current + 1);
      schedule();
    };

    schedule();
    preference.addEventListener('change', restart);
    document.addEventListener('visibilitychange', restart);
    return () => {
      if (timer !== undefined) clearInterval(timer);
      preference.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', restart);
    };
  }, []);

  return { animated, cycle };
}

export function HeroTitle() {
  const { animated, cycle } = useLetterAnimation();

  return (
    <>
      <p className="eyebrow" data-animated={animated}>
        <span className="sr-only">{SUBTITLE}</span>
        <span className="gold-line" aria-hidden="true" />
        <LetterReveal key={`subtitle-${cycle}`} text={SUBTITLE} delay={0.4} interval={SUBTITLE_INTERVAL} />
      </p>
      <h1 data-animated={animated}>
        <span className="sr-only">{TITLE_LINES.join(' ')}</span>
        <LetterReveal key={`title-first-${cycle}`} text={TITLE_LINES[0]} delay={TITLE_DELAY} />
        <br />
        <span className="hero-accent">
          <LetterReveal
            key={`title-accent-${cycle}`}
            text={TITLE_LINES[1]}
            delay={TITLE_DELAY}
            offset={TITLE_LINES[0].length + 1}
          />
        </span>
        <br />
        <LetterReveal
          key={`title-last-${cycle}`}
          text={TITLE_LINES[2]}
          delay={TITLE_DELAY}
          offset={TITLE_LINES[0].length + TITLE_LINES[1].length + 2}
        />
      </h1>
    </>
  );
}

export function BannerTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  const { animated, cycle } = useLetterAnimation();
  const titleDelay = 0.4 + Array.from(eyebrow).length * LETTER_INTERVAL + 0.65;

  return (
    <>
      <p className="eyebrow" data-animated={animated}>
        <span className="sr-only">{eyebrow}</span>
        <LetterReveal key={`eyebrow-${cycle}`} text={eyebrow} delay={0.4}/>
      </p>
      <h1 data-animated={animated}>
        <span className="sr-only">{title}</span>
        <LetterReveal key={`title-${cycle}`} text={title} delay={titleDelay}/>
      </h1>
    </>
  );
}
