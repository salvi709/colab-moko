import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { FloatingStudioMarker } from './StudioMotionPrimitives';

const STATEMENT_WORDS = [
  'We',
  'partner',
  'closely',
  'with',
  'founders,',
  'cultural',
  'teams,',
  'and',
  'ambitious',
  'brands',
  'to',
  'build',
  'digital',
  'work',
  'that',
];

const HIGHLIGHT_WORDS = ['feels', 'authored'];

export function StudioIntroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const bridgeLineRef = useRef<HTMLSpanElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const proseGridRef = useRef<HTMLDivElement>(null);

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
        const ctx = gsap.context(() => {
          // Connected hairline bridge growing down from Hero boundary
          gsap.fromTo(
            bridgeLineRef.current,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top 92%',
                end: 'top 55%',
                scrub: 0.4,
              },
            }
          );

          // Word-by-word scroll-scrubbed reading sweep
          const words = section.querySelectorAll('[data-studio-word]');
          gsap.fromTo(
            words,
            { opacity: isDesktop ? 0.22 : 0.48 },
            {
              opacity: 1,
              stagger: 0.04,
              ease: 'none',
              scrollTrigger: {
                trigger: statementRef.current,
                start: isDesktop ? 'top 82%' : 'top 88%',
                end: isDesktop ? 'bottom 58%' : 'bottom 72%',
                scrub: 0.5,
              },
            }
          );

        // Supporting prose columns fade in cleanly
        gsap.fromTo(
          proseGridRef.current,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: proseGridRef.current,
              start: 'top 86%',
              once: true,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          leftColRef.current,
          { y: 28 },
          {
            y: -18,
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
      id="studio"
      data-surface-tone="dark"
      className="relative bg-[#000000] text-[#FAFAF9] overflow-hidden"
    >
      {/* Vertical hairline bridge connecting Hero to Studio */}
      <span
        ref={bridgeLineRef}
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute top-0 left-12 w-px h-20 origin-top bg-gradient-to-b from-[#E11D48] to-[#5EEAD4]/50"
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl py-14 sm:py-20 lg:py-section-gap relative">
        <div className="grid grid-cols-12 gap-8 sm:gap-unit-lg items-start">
          <div
            ref={leftColRef}
            className="col-span-12 lg:col-span-4 flex flex-col gap-unit-md will-change-transform"
          >
            <span className="font-mono text-mono-sm text-[#5EEAD4] uppercase">
              01 — The Studio
            </span>
            <h2 className="font-headline text-headline-sm text-[#FAFAF9]">
              An independent practice, not an agency factory.
            </h2>
            <div className="w-10 h-0.5 rounded-full bg-[#E11D48]/90 mt-1" aria-hidden="true" />
            <FloatingStudioMarker
              label="Design · Craft"
              coordinate="01 / 11"
              tone="dark"
              variant="circle"
              className="mt-2 sm:mt-4"
            />
          </div>

          <div className="col-span-12 lg:col-span-7 lg:col-start-6 flex flex-col gap-8 sm:gap-unit-xl">
            <p
              ref={statementRef}
              className="font-headline text-headline-lg-mobile md:text-headline-md lg:text-headline-lg text-[#FAFAF9] text-balance"
            >
              {STATEMENT_WORDS.map((word, idx) => (
                <span key={idx} data-studio-word className="inline-block mr-[0.26em]">
                  {word}
                </span>
              ))}
              <span
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
                className="italic font-semibold text-[1.12em] text-[#5EEAD4]"
              >
                {HIGHLIGHT_WORDS.map((word, idx) => (
                  <span key={idx} data-studio-word className="inline-block mr-[0.22em]">
                    {word}
                  </span>
                ))}
              </span>
              <span data-studio-word className="inline-block">
                —never templated.
              </span>
            </p>
            <div
              ref={proseGridRef}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-unit-xl pt-6 sm:pt-unit-lg border-t border-white/12"
            >
              <p className="font-body text-body-md text-[#A3A3A3] text-pretty">
                Every commission begins from first principles: typography, rhythm, spatial tension, and how a visitor moves through an idea.
              </p>
              <p className="font-body text-body-md text-[#A3A3A3] text-pretty">
                By keeping our collaboration intentionally small, art direction and front-end engineering happen in the same room.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
