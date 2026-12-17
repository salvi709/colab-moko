import { useEffect, useRef } from 'react';
import { COLLABORATION_MEDIA } from '../data/studioData';
import { StudioImage } from './StudioImage';
import { FloatingStudioMarker } from './StudioMotionPrimitives';
import { gsap } from '../lib/gsap';

export function CollaborationSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaClipRef = useRef<HTMLDivElement>(null);
  const copyColRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          mediaClipRef.current,
          { clipPath: 'inset(0% 14% 0% 0% round 28px)', opacity: 0.45 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 20px)',
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 86%',
              end: 'center 52%',
              scrub: 0.55,
            },
          }
        );

        gsap.fromTo(
          copyColRef.current,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: copyColRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          mediaClipRef.current,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: mediaClipRef.current,
              start: 'top 86%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          copyColRef.current,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: copyColRef.current,
              start: 'top 86%',
              once: true,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="collaboration"
      data-surface-tone="light"
      className="max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl py-14 sm:py-20 lg:py-section-gap border-b border-[#111111]/[0.07] overflow-hidden"
    >
      <div className="grid grid-cols-12 gap-8 sm:gap-unit-xl items-center">
        <div className="col-span-12 lg:col-span-6">
          <div className="rounded-[24px] rounded-tl-[44px] rounded-br-[44px] sm:rounded-[28px] sm:rounded-tl-[68px] sm:rounded-br-[68px] bg-white p-2.5 sm:p-3.5 border border-[#111111]/[0.08] editorial-shadow-soft">
            <div
              ref={mediaClipRef}
              className="overflow-hidden aspect-[4/3] rounded-[18px] rounded-tl-[36px] rounded-br-[36px] sm:rounded-[20px] sm:rounded-tl-[56px] sm:rounded-br-[56px] bg-[#EFEFED] will-change-transform"
            >
              <StudioImage
                src={COLLABORATION_MEDIA.imageUrl}
                alt={COLLABORATION_MEDIA.imageAlt}
                figureLabel={COLLABORATION_MEDIA.caption}
                tone="teal"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div
          ref={copyColRef}
          className="col-span-12 lg:col-span-5 lg:col-start-8 flex flex-col gap-5 sm:gap-unit-lg"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
              [08 — COLLABORATION]
            </span>
            <FloatingStudioMarker
              label="Direct Partnership"
              variant="line"
              className="hidden sm:inline-flex"
            />
          </div>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-[#111111] text-balance">
            Small by design. Direct from first{' '}
            <span
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
              className="italic font-semibold text-[#E11D48]"
            >
              sketch
            </span>{' '}
            to launch.
          </h2>
          <p className="font-body text-body-md text-[#737373] text-pretty">
            You work directly with the designers and developers crafting your project—no account layers, no diluted handoffs, just shared momentum.
          </p>
          <div className="pt-4 border-t border-[#111111]/[0.08] flex items-center gap-3">
            <span className="w-6 h-[2px] rounded-full bg-[#0F766E]" aria-hidden="true" />
            <span className="font-mono text-mono-sm text-[#737373] uppercase">
              Partner-Led Studio Structure
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
