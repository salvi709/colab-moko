import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { HERO_MEDIA } from '../data/studioData';
import { StudioImage } from './StudioImage';
import { TiltStage } from './TiltStage';
import { Magnetic } from './Magnetic';
import { CircularStamp, FloatingStudioMarker } from './StudioMotionPrimitives';
import { gsap } from '../lib/gsap';

interface HeroSectionProps {
  onInspectHeroMedia: () => void;
}

export function HeroSection({ onInspectHeroMedia }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const bgWordRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const line3Ref = useRef<HTMLSpanElement>(null);
  const boldBadgeRef = useRef<HTMLSpanElement>(null);
  const plateWrapRef = useRef<HTMLDivElement>(null);
  const plateClipRef = useRef<HTMLButtonElement>(null);
  const floatTagRef = useRef<HTMLDivElement>(null);
  const stampWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Entrance mask reveal for headline lines
        gsap.fromTo(
          section.querySelectorAll('[data-hero-line]'),
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.09,
            ease: 'power4.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 82%',
              once: true,
            },
          }
        );

        // Clip-path curtain reveal on hero architectural plate
        gsap.fromTo(
          plateClipRef.current,
          { clipPath: 'inset(14% 0% 0% 0% round 28px)', opacity: 0.4 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 18px)',
            opacity: 1,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
            },
          }
        );

        // Oversized background word glides horizontally with scroll
        gsap.fromTo(
          bgWordRef.current,
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );

        // Floating creative annotation drift
        gsap.fromTo(
          floatTagRef.current,
          { y: 24, opacity: 0.4 },
          {
            y: -26,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    // Desktop-only multi-speed parallax & headline divergence
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          plateWrapRef.current,
          { y: 42 },
          {
            y: -42,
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
          stampWrapRef.current,
          { y: 28 },
          {
            y: -34,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );

        const exitTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'center center',
            end: 'bottom top',
            scrub: 0.65,
          },
        });

        exitTl
          .to(line1Ref.current, { x: -32, ease: 'none' }, 0)
          .to(line3Ref.current, { x: 34, ease: 'none' }, 0)
          .to(boldBadgeRef.current, { scale: 1.06, ease: 'none' }, 0);
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative overflow-hidden border-b border-[#111111]/[0.07]"
    >
      {/* Subtle tonal studio wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 88% 18%, rgba(225, 29, 72, 0.045), transparent 70%), radial-gradient(50% 50% at 12% 88%, rgba(15, 118, 110, 0.045), transparent 72%)',
        }}
      />

      {/* Oversized scroll-scrubbed architectural word moving independently */}
      <div
        ref={bgWordRef}
        aria-hidden="true"
        className="pointer-events-none select-none absolute -bottom-8 left-0 right-0 font-display text-[clamp(6rem,18vw,16rem)] font-bold leading-none tracking-[-0.04em] text-[#111111]/[0.03] whitespace-nowrap will-change-transform"
      >
        SYSTEMS · FORM · RHYTHM
      </div>

      <div className="relative max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl pt-28 lg:pt-32 pb-section-gap">
        {/* Art-directed margin markers */}
        <div
          ref={floatTagRef}
          className="hidden md:flex items-center justify-between mb-6 will-change-transform"
        >
          <FloatingStudioMarker
            label="Creative Direction"
            coordinate="00 / 2026"
            variant="crosshair"
          />
          <FloatingStudioMarker
            label="Visual Storytelling"
            variant="line"
          />
        </div>

        <div className="grid grid-cols-12 gap-unit-lg lg:gap-unit-xl items-center">
          <div className="col-span-12 lg:col-span-8 min-w-0 pr-0 lg:pr-unit-lg flex flex-col gap-unit-xl z-10">
            <div className="flex items-center gap-3">
              <span className="w-6 h-px bg-[#0F766E]" aria-hidden="true" />
              <span className="font-mono text-mono-sm text-[#737373] uppercase">
                00 — Digital Architecture &amp; Visual Direction
              </span>
            </div>

            <h1 className="font-display text-display-xl-mobile md:text-display-lg lg:text-display-xl text-[#111111] tracking-tight text-balance">
              <span className="block overflow-hidden pb-1">
                <span ref={line1Ref} data-hero-line className="inline-block will-change-transform">
                  Crafting
                </span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span ref={line2Ref} data-hero-line className="inline-block will-change-transform">
                  quietly{' '}
                  <span
                    ref={boldBadgeRef}
                    className="inline-block rounded-[18px] bg-[#E11D48] text-white px-4 py-0.5 shadow-[0_14px_32px_-12px_rgba(225,29,72,0.42)] will-change-transform"
                  >
                    bold
                  </span>
                </span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span ref={line3Ref} data-hero-line className="inline-block will-change-transform">
                  systems.
                </span>
              </span>
            </h1>

            <div className="grid grid-cols-8 gap-unit-lg pt-unit-lg border-t border-[#111111]/[0.09]">
              <div className="col-span-8 md:col-span-5">
                <p className="font-body text-body-lg text-[#111111]/85 text-pretty max-w-prose">
                  Moko Studio is an independent creative collaboration shaping web experiences, brand identities, and motion systems where editorial discipline meets technical craft.
                </p>
              </div>
              <div className="col-span-8 md:col-span-3 flex flex-col justify-between items-start md:items-end gap-unit-md">
                <span className="font-mono text-mono-sm text-[#737373] uppercase text-left md:text-right leading-relaxed">
                  Web · UI/UX · Brand
                  <br />
                  Graphic · Video
                </span>

                <Magnetic strength={0.25}>
                  <a
                    href="#work"
                    className="group inline-flex items-center gap-3 px-6 py-3.5 bg-white text-[#111111] border border-[#111111]/15 rounded-full editorial-shadow-soft transition-all duration-200 hover:bg-[#111111] hover:text-white hover:border-[#111111] hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                  >
                    <span className="font-label text-label-lg">Explore archive</span>
                    <ArrowUpRight
                      className="w-4 h-4 text-[#E11D48] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                      aria-hidden="true"
                    />
                  </a>
                </Magnetic>
              </div>
            </div>
          </div>

          <div
            ref={plateWrapRef}
            className="col-span-12 lg:col-span-4 lg:mt-unit-sm relative will-change-transform"
          >
            {/* Rotating Circular Studio Stamp */}
            <div
              ref={stampWrapRef}
              className="hidden sm:block absolute -top-10 -left-8 z-20 will-change-transform"
            >
              <CircularStamp size={92} tone="light" />
            </div>

            <TiltStage>
              <figure className="bg-white p-4 rounded-[24px] border border-[#111111]/[0.07] editorial-shadow-soft">
                <button
                  ref={plateClipRef}
                  type="button"
                  onClick={onInspectHeroMedia}
                  data-studio-cursor="Inspect plate"
                  aria-label="Inspect studio form plate in full view"
                  className="block w-full overflow-hidden aspect-[3/4] rounded-tl-[18px] rounded-tr-[56px] rounded-bl-[56px] rounded-br-[18px] bg-[#EFEFED] relative cursor-pointer group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111] will-change-transform"
                >
                  <StudioImage
                    src={HERO_MEDIA.imageUrl}
                    alt={HERO_MEDIA.imageAlt}
                    figureLabel={HERO_MEDIA.caption}
                    tone="warm"
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-3.5 right-3.5 px-3 py-1.5 rounded-full bg-white/92 backdrop-blur-md text-[#111111] font-mono text-[10px] uppercase tracking-wider shadow-sm opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200"
                  >
                    Inspect plate
                  </span>
                </button>
                <figcaption className="pt-3.5 px-1.5 flex items-center justify-between gap-unit-md">
                  <span className="font-mono text-mono-sm text-[#111111] uppercase">
                    {HERO_MEDIA.caption}
                  </span>
                  <span className="font-mono text-mono-sm text-[#0F766E] uppercase tabular-nums">
                    {HERO_MEDIA.year}
                  </span>
                </figcaption>
              </figure>
            </TiltStage>
          </div>
        </div>
      </div>
    </section>
  );
}
