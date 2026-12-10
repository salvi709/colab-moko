import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../lib/gsap';

export function StudioCursor() {
  const pillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const pill = pillRef.current;
    const labelEl = labelRef.current;
    if (!pill || !labelEl || typeof window === 'undefined') return;
    if (prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    gsap.set(pill, { xPercent: -50, yPercent: -50, scale: 0.65, opacity: 0 });

    const xTo = gsap.quickTo(pill, 'x', { duration: 0.24, ease: 'power3.out' });
    const yTo = gsap.quickTo(pill, 'y', { duration: 0.24, ease: 'power3.out' });

    let activeText = '';
    let isVisible = false;

    const show = (text: string) => {
      if (text !== activeText) {
        activeText = text;
        labelEl.textContent = text;
      }
      if (!isVisible) {
        isVisible = true;
        gsap.to(pill, {
          scale: 1,
          opacity: 1,
          duration: 0.22,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    };

    const hide = () => {
      if (!isVisible) return;
      isVisible = false;
      gsap.to(pill, {
        scale: 0.65,
        opacity: 0,
        duration: 0.18,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      xTo(e.clientX);
      yTo(e.clientY - 22);

      const target = e.target as HTMLElement | null;
      const trigger = target?.closest<HTMLElement>('[data-studio-cursor]');
      const nextLabel = trigger?.getAttribute('data-studio-cursor');
      if (nextLabel) {
        show(nextLabel);
      } else {
        hide();
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', hide);
    window.addEventListener('scroll', hide, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', hide);
      window.removeEventListener('scroll', hide);
    };
  }, []);

  return (
    <div
      ref={pillRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 hidden md:flex items-center gap-2 rounded-full bg-[#111111]/92 text-[#FAFAF9] border border-white/15 px-3.5 py-1.5 shadow-[0_14px_32px_-10px_rgba(0,0,0,0.45)] backdrop-blur-md will-change-transform"
      style={{ opacity: 0 }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
      <span
        ref={labelRef}
        className="font-mono text-[10px] uppercase tracking-[0.16em] whitespace-nowrap"
      >
        Inspect
      </span>
    </div>
  );
}
