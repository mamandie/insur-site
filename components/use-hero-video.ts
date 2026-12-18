'use client';

import { useEffect, useRef, useState } from 'react';

export function useHeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [paused, setPaused] = useState(true);
  const [needsPlay, setNeedsPlay] = useState(false);

  function play() {
    const element = video.current;
    if (!element) return;
    // Set the properties before play(), including after a Safari page restore.
    element.muted = true;
    element.defaultMuted = true;
    element.playsInline = true;
    return element.play().catch(() => {
      setPaused(true);
      setNeedsPlay(true);
    });
  }

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function resume() {
      if (document.visibilityState === 'visible' && !userPaused.current && !motion.matches) {
        void play();
      }
    }
    function preferenceChanged() {
      if (motion.matches) {
        element!.pause();
        setPaused(true);
        setNeedsPlay(true);
      } else resume();
    }
    preferenceChanged();
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    motion.addEventListener('change', preferenceChanged);
    return () => {
      window.removeEventListener('pageshow', resume);
      document.removeEventListener('visibilitychange', resume);
      motion.removeEventListener('change', preferenceChanged);
    };
  }, []);

  function playback() {
    const element = video.current;
    if (!element) return;
    if (element.paused) {
      userPaused.current = false;
      // Keep this call directly in the click handler: iOS may require a gesture.
      void play();
    } else {
      userPaused.current = true;
      element.pause();
    }
  }

  function playing() {
    setPaused(false);
    setNeedsPlay(false);
  }

  return { video, paused, needsPlay, playback, playing, onPause: () => setPaused(true) };
}
