import { useEffect, useRef } from 'react';
import { BEYOND_MEDIA } from '../data/studioData';
import { StudioImage } from './StudioImage';
import { TiltStage } from './TiltStage';
import { CircularStamp, FloatingStudioMarker } from './StudioMotionPrimitives';
import { gsap } from '../lib/gsap';

interface BeyondSectionProps {
  onInspectSpatialStudy: () => void;
}

export function BeyondSection({ onInspectSpatialStudy }: BeyondSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const copyColRef = useRef<HTMLDivElement>(null);
  const mediaClipRef = useRef<HTMLButtonElement>(null);
  const mediaInnerRef = useRef<HTMLDivElement>(null);
  const stampRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          copyColRef.current,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 82%',
              once: true,
            },
          }
        );

        // Scroll-scrubbed architectural clip-path reveal on spatial study frame
        gsap.fromTo(
          mediaClipRef.current,
          { clipPath: 'inset(5% 3% 5% 3% round 22px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 85%',
              end: 'center 52%',
              scrub: 0.6,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Inner image depth parallax on tablet/desktop
        gsap.fromTo(
          mediaInnerRef.current,
          { scale: 1.12, y: -16 },
          {
            scale: 1.02,
            y: 16,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.75,
            },
          }
        );

        gsap.fromTo(
          stampRef.current,
          { y: 24 },
          {
            y: -26,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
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
      id="beyond"
      data-surface-tone="dark"
      className="relative bg-[#111111] text-[#FAFAF9] py-16 sm:py-24 lg:py-section-gap-lg overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/3 w-[400px] h-[400px] sm:w-[560px] sm:h-[560px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(15, 118, 110, 0.16) 0%, rgba(15, 118, 110, 0.04) 45%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 w-[360px] h-[360px] sm:w-[500px] sm:h-[500px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(225, 29, 72, 0.14) 0%, rgba(225, 29, 72, 0.04) 45%, transparent 72%)',
        }}
      />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl">
        <div className="grid grid-cols-12 gap-8 sm:gap-unit-xl items-center">
          <div
            ref={copyColRef}
            className="col-span-12 lg:col-span-5 flex flex-col gap-6 sm:gap-unit-lg z-10"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-mono-sm text-[#E11D48] uppercase">
                [07 — BEYOND THE PIXELS]
              </span>
              <FloatingStudioMarker
                label="Motion Study"
                tone="dark"
                variant="crosshair"
                className="hidden sm:inline-flex"
              />
            </div>
            <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-[#FAFAF9] tracking-tight text-balance">
              Curiosity in{' '}
              <span
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
                className="italic font-semibold text-[#5EEAD4]"
              >
                motion.
              </span>
            </h2>
            <p className="font-body text-body-md sm:text-body-lg text-[#D4D4D0] text-pretty">
              We treat every digital surface as a spatial medium—exploring depth, optical tension, and tactile micro-physics so an interface feels alive without ever overwhelming the message.
            </p>
            <div className="flex items-center gap-unit-lg pt-unit-md border-t border-white/12">
              <span className="font-mono text-mono-sm text-[#5EEAD4] uppercase">
                3D DEPTH / MOTION STUDIES / SOUND PACING
              </span>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-7 relative">
            <div
              ref={stampRef}
              className="hidden sm:block absolute -top-10 -right-5 z-20 will-change-transform"
            >
              <CircularStamp
                text="SPATIAL · MOTION · DEPTH · RHYTHM · "
                size={94}
                tone="dark"
              />
            </div>

            <TiltStage>
              <div className="relative rounded-[22px] sm:rounded-[26px] border border-white/12 p-3 sm:p-5 bg-[#1B1B1A] tactile-navy">
                <button
                  ref={mediaClipRef}
                  type="button"
                  onClick={onInspectSpatialStudy}
                  data-studio-cursor="Inspect plate"
                  aria-label="Inspect spatial study plate in full view"
                  className="relative block w-full overflow-hidden aspect-[16/9] rounded-tl-[12px] rounded-tr-[32px] rounded-bl-[32px] rounded-br-[12px] sm:rounded-tl-[16px] sm:rounded-tr-[48px] sm:rounded-bl-[48px] sm:rounded-br-[16px] cursor-pointer group touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E11D48] will-change-transform"
                >
                  <div ref={mediaInnerRef} className="w-full h-full will-change-transform">
                    <StudioImage
                      src={BEYOND_MEDIA.imageUrl}
                      alt={BEYOND_MEDIA.imageAlt}
                      figureLabel={BEYOND_MEDIA.caption}
                      tone="dark"
                      className="w-full h-full object-cover transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-105"
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/45 via-transparent to-transparent opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity duration-300"
                  />
                  <span className="pointer-events-none absolute bottom-3 right-3 sm:bottom-4 sm:right-5 rounded-full bg-[#111111]/85 backdrop-blur-md text-[#FAFAF9] font-mono text-[10px] sm:text-[11px] uppercase tracking-wider px-3 py-1.5 sm:px-3.5 opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:translate-y-1 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:translate-y-0 transition-all duration-300">
                    Inspect plate
                  </span>
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 sm:pt-4 px-1">
                  <span className="font-mono text-mono-sm text-[#D4D4D0] uppercase">
                    {BEYOND_MEDIA.caption}
                  </span>
                  <span className="font-mono text-mono-sm text-[#5EEAD4] uppercase">
                    {BEYOND_MEDIA.badge}
                  </span>
                </div>
              </div>
            </TiltStage>
          </div>
        </div>
      </div>
    </section>
  );
}
