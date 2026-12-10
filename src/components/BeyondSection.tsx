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
          { y: 30, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );

        // Scroll-scrubbed architectural clip-path reveal on spatial study frame
        gsap.fromTo(
          mediaClipRef.current,
          { clipPath: 'inset(7% 5% 7% 5% round 28px)' },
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

        // Inner image depth parallax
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
      className="relative bg-[#111111] text-[#FAFAF9] py-section-gap-lg overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/3 w-[520px] h-[520px] rounded-full bg-[#0F766E]/[0.11] blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 w-[440px] h-[440px] rounded-full bg-[#E11D48]/[0.1] blur-[140px]"
      />

      <div className="relative max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl">
        <div className="grid grid-cols-12 gap-unit-xl items-center">
          <div
            ref={copyColRef}
            className="col-span-12 lg:col-span-5 flex flex-col gap-unit-lg z-10"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-mono-sm text-[#FB7185] uppercase">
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
            <p className="font-body text-body-lg text-[#D4D4D0] text-pretty">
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
              <div className="relative rounded-[26px] border border-white/12 p-4 sm:p-5 bg-[#1B1B1A] tactile-navy">
                <button
                  ref={mediaClipRef}
                  type="button"
                  onClick={onInspectSpatialStudy}
                  data-studio-cursor="Inspect plate"
                  aria-label="Inspect spatial study plate in full view"
                  className="relative block w-full overflow-hidden aspect-[16/9] rounded-tl-[16px] rounded-tr-[48px] rounded-bl-[48px] rounded-br-[16px] cursor-pointer group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E11D48] will-change-transform"
                >
                  <div ref={mediaInnerRef} className="w-full h-full will-change-transform">
                    <StudioImage
                      src={BEYOND_MEDIA.imageUrl}
                      alt={BEYOND_MEDIA.imageAlt}
                      figureLabel={BEYOND_MEDIA.caption}
                      tone="dark"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                  <span className="pointer-events-none absolute bottom-4 right-5 rounded-full bg-[#111111]/85 backdrop-blur-md text-[#FAFAF9] font-mono text-[11px] uppercase tracking-wider px-3.5 py-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                    Inspect plate
                  </span>
                </button>
                <div className="flex items-center justify-between pt-4 px-1">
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
