'use client';

import { useEffect, useRef } from 'react';

const nativeCursor = 'input, textarea, select, iframe, [contenteditable]:not([contenteditable="false"]), [data-native-cursor]';
const interactive = 'a[href], button, summary, [role="button"], [role="link"]';

export function GoldCursor() {
  const cursor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = cursor.current;
    if (!element) return;

    const root = document.documentElement;
    const supported = window.matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)');
    let frame = 0;
    let x = 0;
    let y = 0;

    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      delete root.dataset.goldCursor;
      delete element!.dataset.visible;
      delete element!.dataset.pressed;
    }

    function paint() {
      frame = 0;
      element!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      element!.dataset.visible = 'true';
      // Only replace the native pointer once its replacement is positioned.
      root.dataset.goldCursor = 'active';
    }

    function move(event: PointerEvent) {
      const target = event.target instanceof Element ? event.target : null;
      if (!supported.matches || event.pointerType !== 'mouse' || target?.closest(nativeCursor)) {
        hide();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      element!.dataset.hover = String(Boolean(target?.closest(interactive)));
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function press(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return hide();
      if (element!.dataset.visible) element!.dataset.pressed = 'true';
    }

    function release() { delete element!.dataset.pressed; }
    function leave(event: PointerEvent) { if (!event.relatedTarget) hide(); }
    function visibility() { if (document.hidden) hide(); }
    function keyboard(event: KeyboardEvent) { if (event.key === 'Tab') hide(); }

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerover', move, { passive: true });
    window.addEventListener('pointerdown', press, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', hide);
    window.addEventListener('blur', hide);
    window.addEventListener('contextmenu', hide);
    document.addEventListener('pointerout', leave);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('keydown', keyboard);
    supported.addEventListener('change', hide);

    return () => {
      hide();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', move);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', hide);
      window.removeEventListener('blur', hide);
      window.removeEventListener('contextmenu', hide);
      document.removeEventListener('pointerout', leave);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('keydown', keyboard);
      supported.removeEventListener('change', hide);
    };
  }, []);

  return (
    <div ref={cursor} className="gold-cursor" aria-hidden="true">
      <span className="gold-cursor-ring" />
      <span className="gold-cursor-dot" />
    </div>
  );
}
