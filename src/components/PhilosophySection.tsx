import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { FloatingStudioMarker } from './StudioMotionPrimitives';

const PHILOSOPHY_PILLARS = [
  {
    index: '01',
    heading: 'Beyond deliverables',
    copy: 'We do not ship disconnected templates. We architect cohesive visual and technical ecosystems where typography, rhythm, and code reinforce one another.',
  },
  {
    index: '02',
    heading: 'Built for conviction',
    copy: 'Surface ornament ages quickly. Clarity, deliberate contrast, and calm pacing stay memorable long after visual trends rotate.',
  },
  {
    index: '03',
    heading: 'Direct partnership',
    copy: 'Every decision passes straight between founders and partners—keeping creative intent sharp from first conversation through release.',
  },
];

export function PhilosophySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgWordRef = useRef<HTMLDivElement>(null);
  const topBarRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const isDesktop = Boolean(context.conditions?.desktop);
        const shift = isDesktop ? 8 : 3;
        const ctx = gsap.context(() => {
          gsap.fromTo(
            bgWordRef.current,
            { xPercent: shift },
            {
              xPercent: -shift,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            }
          );

          gsap.fromTo(
            topBarRef.current,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: topBarRef.current,
                start: 'top 86%',
                once: true,
              },
            }
          );

          gsap.fromTo(
            headlineRef.current,
            { opacity: 0.35, y: isDesktop ? 30 : 18, scale: isDesktop ? 0.96 : 1 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: headlineRef.current,
                start: 'top 88%',
                end: isDesktop ? 'top 46%' : 'top 62%',
                scrub: 0.55,
              },
            }
          );

          gsap.fromTo(
            cardRef.current,
            isDesktop ? { opacity: 0, x: 28 } : { opacity: 0, y: 18 },
            {
              opacity: 1,
              x: 0,
              y: 0,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: cardRef.current,
                start: 'top 86%',
                once: true,
              },
            }
          );

        gsap.fromTo(
          ruleRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: ruleRef.current,
              start: 'top 88%',
              end: 'top 62%',
              scrub: 0.45,
            },
          }
        );

        const pillars = section.querySelectorAll<HTMLElement>('[data-pillar-card]');
        gsap.fromTo(
          pillars,
          { opacity: 0, y: 38 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: pillars[0],
              start: 'top 85%',
              once: true,
            },
          }
        );
        }, section);

        return () => ctx.revert();
      }
    );

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="philosophy"
      data-surface-tone="dark"
      className="relative overflow-hidden bg-[#000000] text-[#FAFAF9] py-16 sm:py-24 lg:py-section-gap-lg border-b border-white/10"
    >
      {/* Subtle Studio Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-24 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(225, 29, 72, 0.14) 0%, rgba(225, 29, 72, 0.04) 45%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(15, 118, 110, 0.15) 0%, rgba(15, 118, 110, 0.04) 45%, transparent 72%)',
        }}
      />

      {/* Oversized scroll-scrubbed background display word */}
      <div
        ref={bgWordRef}
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-14 sm:top-16 left-0 font-display text-[clamp(3.25rem,17vw,15rem)] sm:text-[clamp(5.5rem,17vw,15rem)] font-bold leading-none tracking-[-0.04em] text-white/[0.03] whitespace-nowrap will-change-transform"
      >
        CONVICTION · CLARITY
      </div>

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl flex flex-col gap-10 sm:gap-unit-2xl">
        <div
          ref={topBarRef}
          className="flex flex-wrap items-center justify-between gap-2 sm:gap-unit-md border-b border-white/12 pb-unit-md"
        >
          <span className="font-mono text-mono-sm text-[#E11D48] uppercase">
            [03 — OUR PHILOSOPHY]
          </span>
          <div className="flex items-center gap-6">
            <FloatingStudioMarker
              label="Design · Development"
              tone="dark"
              variant="crosshair"
              className="hidden sm:inline-flex"
            />
            <span className="font-mono text-mono-sm text-[#A3A3A3] uppercase">
              MORE THAN DELIVERABLES
            </span>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-7 sm:gap-unit-xl items-end">
          <div className="col-span-12 lg:col-span-8">
            <h2
              ref={headlineRef}
              className="font-display text-display-lg-mobile md:text-display-lg text-[#FAFAF9] tracking-tight text-balance origin-left will-change-transform"
            >
              Good work lives where{' '}
              <span
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
                className="italic font-semibold text-[#E11D48] text-[1.06em]"
              >
                thoughtful design
              </span>
              , crisp technology &amp; relentless craft meet.
            </h2>
          </div>

          <div
            ref={cardRef}
            className="col-span-12 lg:col-span-4 rounded-[22px] border border-white/12 bg-white/[0.04] backdrop-blur-sm p-5 sm:p-7 flex flex-col gap-3"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5EEAD4]">
              Studio Conviction
            </span>
            <p className="font-body text-body-md text-[#D4D4D0] text-pretty">
              We reject surface ornament. Every surface earns its place through clarity, human pacing, and quiet technical precision.
            </p>
          </div>
        </div>

        <div>
          <div
            ref={ruleRef}
            className="h-px w-full bg-white/15 origin-left mb-5 sm:mb-6 will-change-transform"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {PHILOSOPHY_PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                data-pillar-card
                className="group rounded-[20px] p-5 sm:p-6 bg-white/[0.025] [@media(hover:hover)]:hover:bg-white/[0.055] border border-white/[0.07] [@media(hover:hover)]:hover:border-white/15 transition-all duration-200 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#E11D48] tabular-nums">
                    {pillar.index}
                  </span>
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#0F766E] [@media(hover:hover)]:group-hover:bg-[#E11D48] transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-headline text-title-lg text-[#FAFAF9] transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-0.5">
                  {pillar.heading}
                </h3>
                <p className="font-body text-body-md text-[#A3A3A3] text-pretty">
                  {pillar.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
