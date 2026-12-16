'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

const WORD_INTERVAL = 0.24;

function Words({ text, delay, offset = 0 }: { text: string; delay: number; offset?: number }) {
  let position = offset;
  return text.split(/(\s+)/).map((word, index) => /^\s+$/.test(word) ? word : (
    <span
      className="section-reveal-word"
      key={index}
      style={{ '--word-delay': `${delay + position++ * WORD_INTERVAL}s` } as CSSProperties}
    >{word}</span>
  ));
}

export function SectionTitle({ eyebrow, lines, id }: {
  eyebrow: string;
  lines: [string, string];
  id: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'static' | 'waiting' | 'playing'>('static');
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!container.current || !('IntersectionObserver' in window)) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    function refresh() {
      clearInterval(timer);
      timer = undefined;
      setState(motion.matches ? 'static' : inView ? 'playing' : 'waiting');
      if (motion.matches || !inView || document.hidden) return;
      setCycle(current => current + 1);
      timer = setInterval(() => setCycle(current => current + 1), 14000);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      refresh();
    }, { threshold: 0.15 });
    refresh();
    observer.observe(container.current);
    motion.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      motion.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const titleDelay = 0.2 + eyebrow.split(/\s+/).length * WORD_INTERVAL + 0.3;

  return (
    <div ref={container} className="section-heading-reveal" data-reveal={state}>
      <p className="eyebrow">
        <span className="sr-only">{eyebrow}</span>
        <span className="section-word-sequence" aria-hidden="true" key={`eyebrow-${cycle}`}>
          <Words text={eyebrow} delay={0.2}/>
        </span>
      </p>
      <h2 id={id}>
        <span className="sr-only">{lines.join(' ')}</span>
        <span className="section-word-sequence" aria-hidden="true" key={`title-${cycle}`}>
          <Words text={lines[0]} delay={titleDelay}/>
          <br/>
          <em><Words text={lines[1]} delay={titleDelay} offset={lines[0].split(/\s+/).length}/></em>
        </span>
      </h2>
    </div>
  );
}
