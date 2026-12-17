import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { CircularStamp, FloatingStudioMarker } from './StudioMotionPrimitives';

interface ApproachPrinciple {
  number: string;
  title: string;
  detail: string;
  disciplineCue: string;
}

const PRINCIPLES: ApproachPrinciple[] = [
  {
    number: '01',
    title: 'Think before creating.',
    detail:
      'Before sketching a grid or writing a line of code, we interrogate the idea—identifying the tension worth solving and stripping away everything decorative.',
    disciplineCue: 'Clarity · Positioning · Intent',
  },
  {
    number: '02',
    title: 'Design with intention.',
    detail:
      'Every typeface, asymmetric crop, and breath of whitespace carries a reason. Beauty emerges naturally from disciplined proportion and contrast.',
    disciplineCue: 'Typography · Rhythm · Space',
  },
  {
    number: '03',
    title: 'Build with purpose.',
    detail:
      'Art direction and front-end engineering unfold together in live browsers—so scroll weight, tactile response, and film pacing feel native rather than bolted on.',
    disciplineCue: 'Code · Interaction · Performance',
  },
  {
    number: '04',
    title: 'Refine every detail.',
    detail:
      'What separates forgettable digital work from lasting craft lives in the final five percent: optical alignment, micro-timing, and effortless accessibility.',
    disciplineCue: 'Polish · Motion · Longevity',
  },
];

export function MokoApproachSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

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
          gsap.fromTo(
            headlineRef.current,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: headlineRef.current,
                start: 'top 86%',
                once: true,
              },
            }
          );

          const rows = section.querySelectorAll<HTMLElement>('[data-approach-row]');
          rows.forEach((row, idx) => {
            gsap.fromTo(
              row,
              isDesktop ? { opacity: 0.35, x: 28 } : { opacity: 0.4, y: 16 },
              {
                opacity: 1,
                x: 0,
                y: 0,
                duration: 0.6,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: row,
                  start: 'top 86%',
                  once: true,
                },
              }
            );

            ScrollTrigger.create({
              trigger: row,
              start: 'top 58%',
              end: 'bottom 42%',
              onEnter: () => setActiveIndex(idx),
              onEnterBack: () => setActiveIndex(idx),
            });
          });
        }, section);

        return () => ctx.revert();
      }
    );

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="approach"
      data-surface-tone="light"
      className="relative overflow-hidden bg-gradient-to-b from-[#FAFAF9] via-[#FAFAF9] to-[#F4F3F0]/75 border-b border-[#111111]/[0.07]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl py-14 sm:py-20 lg:py-section-gap">
        <div className="grid grid-cols-12 gap-8 sm:gap-unit-xl items-start">
          {/* Left Editorial Statement */}
          <div className="col-span-12 lg:col-span-5 flex flex-col gap-6 sm:gap-unit-lg lg:sticky lg:top-28">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                  The Moko Approach
                </span>
                <FloatingStudioMarker
                  label="Methodology"
                  variant="circle"
                  className="hidden sm:inline-flex"
                />
              </div>
              <h2
                ref={headlineRef}
                className="font-display text-display-lg-mobile lg:text-display-lg text-[#111111] tracking-tight text-balance"
              >
                Quiet precision,{' '}
                <span
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                  className="italic font-semibold text-[1.08em] text-[#E11D48]"
                >
                  expressive
                </span>{' '}
                execution.
              </h2>
            </div>

            <p className="font-body text-body-md sm:text-body-lg text-[#737373] max-w-md text-pretty">
              Great studio work is never rushed to look loud. We follow four quiet convictions across every web build, identity system, and film cut.
            </p>

            <div className="pt-4 border-t border-[#111111]/[0.08] flex items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <span className="font-mono text-mono-sm text-[#E11D48] tabular-nums">
                  {PRINCIPLES[activeIndex].number} / 04
                </span>
                <span className="font-mono text-mono-sm text-[#737373] uppercase">
                  {PRINCIPLES[activeIndex].disciplineCue}
                </span>
              </div>
              <CircularStamp
                text="THINK · DESIGN · BUILD · REFINE · "
                size={68}
                tone="light"
                className="hidden sm:inline-flex shrink-0"
              />
            </div>
          </div>

          {/* Right Interactive Editorial Principles */}
          <div className="col-span-12 lg:col-span-7 flex flex-col divide-y divide-[#111111]/[0.08]">
            {PRINCIPLES.map((item, idx) => {
              const isActive = activeIndex === idx;
              return (
                <button
                  key={item.number}
                  type="button"
                  data-approach-row
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  className={`group text-left w-full px-3.5 sm:px-7 py-5 sm:py-7 min-h-[44px] rounded-[20px] transition-all duration-200 touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111] ${
                    isActive
                      ? 'bg-white editorial-shadow-soft -mx-0'
                      : 'bg-transparent [@media(hover:hover)]:hover:bg-white/60'
                  }`}
                >
                  <div className="grid grid-cols-12 gap-3 sm:gap-4 items-start">
                    <div className="col-span-2 pt-0.5 sm:pt-1">
                      <span
                        className={`font-mono text-sm tabular-nums transition-colors duration-200 ${
                          isActive ? 'text-[#E11D48] font-semibold' : 'text-[#737373]'
                        }`}
                      >
                        {item.number}
                      </span>
                    </div>

                    <div className="col-span-10 flex flex-col gap-2">
                      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline justify-between gap-1 sm:gap-2">
                        <h3 className="font-headline text-headline-sm sm:text-headline-md text-[#111111] transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-1">
                          {item.title}
                        </h3>
                        <span className="font-mono text-[11px] text-[#0F766E] uppercase">
                          {item.disciplineCue}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-[#737373] text-pretty max-w-xl">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
