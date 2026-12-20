'use client';

import { useEffect, useRef, useState } from 'react';

/** Previous / next (and pause) for the slides; the slides themselves stay server-rendered. */
export function SlidesControls({ autoplay, labels }: { autoplay: boolean; labels: { prev: string; next: string; pause: string; play: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPlaying(autoplay && !reduced);
    ref.current?.parentElement?.classList.add('is-enhanced');
  }, [autoplay]);
  useEffect(() => {
    const slides = ref.current?.parentElement?.querySelectorAll<HTMLElement>('.uni-slide') ?? [];
    slides.forEach((s, k) => { s.hidden = k !== index; });
  }, [index]);
  useEffect(() => {
    if (!playing) return;
    const count = ref.current?.parentElement?.querySelectorAll('.uni-slide').length ?? 1;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 7000);
    return () => clearInterval(id);
  }, [playing]);
  const go = (step: number) => {
    const count = ref.current?.parentElement?.querySelectorAll('.uni-slide').length ?? 1;
    setPlaying(false);
    setIndex((i) => (i + step + count) % count);
  };
  return (
    <div className="uni-slides-controls" ref={ref}>
      <button type="button" onClick={() => go(-1)}>{labels.prev}</button>
      <button type="button" onClick={() => go(1)}>{labels.next}</button>
      {autoplay && <button type="button" aria-pressed={!playing} onClick={() => setPlaying((p) => !p)}>{playing ? labels.pause : labels.play}</button>}
    </div>
  );
}
