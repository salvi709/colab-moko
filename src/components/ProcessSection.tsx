import { useEffect, useRef, useState } from 'react';
import { PROCESS_STAGES } from '../data/studioData';
import { gsap } from '../lib/gsap';

export function ProcessSection() {
  const [activeStage, setActiveStage] = useState<string>(PROCESS_STAGES[0].stage);
  const sectionRef = useRef<HTMLElement>(null);
  const leftHeadRef = useRef<HTMLDivElement>(null);
  const rightPromptRef = useRef<HTMLDivElement>(null);
  const stageBadgeRef = useRef<HTMLSpanElement>(null);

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
            leftHeadRef.current,
            isDesktop ? { x: -24, opacity: 0 } : { y: 16, opacity: 0 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: section,
                start: 'top 86%',
                once: true,
              },
            }
          );

          gsap.fromTo(
            rightPromptRef.current,
            isDesktop ? { x: 24, opacity: 0 } : { y: 14, opacity: 0 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: section,
                start: 'top 86%',
                once: true,
              },
            }
          );

          const tabs = section.querySelectorAll<HTMLElement>('[data-process-tab]');
          gsap.fromTo(
            tabs,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.05,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: tabs[0],
                start: 'top 88%',
                once: true,
              },
            }
          );

          gsap.fromTo(
            stageBadgeRef.current,
            { scale: 0.88, rotate: -4 },
            {
              scale: 1,
              rotate: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: stageBadgeRef.current,
                start: 'top 90%',
                end: 'top 55%',
                scrub: 0.45,
              },
            }
          );
        }, section);

        return () => ctx.revert();
      }
    );

    return () => mm.revert();
  }, []);

  const currentStage =
    PROCESS_STAGES.find((item) => item.stage === activeStage) || PROCESS_STAGES[0];

  return (
    <section
      ref={sectionRef}
      id="process"
      data-surface-tone="light"
      className="max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl py-14 sm:py-20 lg:py-section-gap border-b border-[#111111]/[0.07] overflow-hidden"
    >
      <div className="flex flex-col gap-8 sm:gap-unit-xl">
        <div className="grid grid-cols-12 gap-4 sm:gap-unit-lg items-end">
          <div ref={leftHeadRef} className="col-span-12 lg:col-span-6 flex flex-col gap-unit-sm">
            <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
              [06 — HOW WE WORK]
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-[#111111]">
              A deliberate five-stage{' '}
              <span
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
                className="italic font-semibold text-[#E11D48]"
              >
                cadence.
              </span>
            </h2>
          </div>
          <div ref={rightPromptRef} className="col-span-12 lg:col-span-6 flex lg:justify-end">
            <span className="font-mono text-mono-sm text-[#737373] uppercase">
              SELECT A STAGE TO INSPECT
            </span>
          </div>
        </div>

        <div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5 sm:gap-2 rounded-[22px] bg-[#EFEFED] p-1.5 sm:p-2 border border-[#111111]/[0.06]"
          role="tablist"
          aria-label="Studio process stages"
        >
          {PROCESS_STAGES.map((item, idx) => {
            const isActive = item.stage === activeStage;
            const isLast = idx === PROCESS_STAGES.length - 1;
            return (
              <button
                key={item.stage}
                type="button"
                data-process-tab
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveStage(item.stage)}
                className={`text-left px-3.5 py-3 sm:px-5 sm:py-4 min-h-[48px] rounded-[16px] transition-all duration-200 touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E11D48] ${
                  isLast ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  isActive
                    ? 'bg-[#111111] text-[#FAFAF9] shadow-sm'
                    : 'bg-transparent text-[#111111] [@media(hover:hover)]:hover:bg-white/75'
                }`}
              >
                <span
                  className={`font-mono text-mono-sm block mb-1 tabular-nums ${
                    isActive ? 'text-[#E11D48]' : 'text-[#737373]'
                  }`}
                >
                  {item.stage}
                </span>
                <span className="font-headline text-base sm:text-title-lg block">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          className="grid grid-cols-12 gap-6 sm:gap-unit-xl items-center rounded-[24px] bg-white border border-[#111111]/[0.08] p-5 sm:p-10 tactile-surface"
        >
          <div className="col-span-12 lg:col-span-3">
            <span
              ref={stageBadgeRef}
              className="font-display text-display-lg-mobile lg:text-display-lg bg-[#E11D48] text-white rounded-[18px] sm:rounded-[20px] px-5 py-3 sm:px-6 sm:py-4 inline-block tabular-nums shadow-[0_14px_28px_-12px_rgba(225,29,72,0.5)] will-change-transform"
            >
              {currentStage.stage}
            </span>
          </div>
          <div className="col-span-12 lg:col-span-9 flex flex-col gap-4 sm:gap-unit-md">
            <h3 className="font-headline text-headline-sm sm:text-headline-md text-[#111111]">
              {currentStage.title}
            </h3>
            <p className="font-body text-body-md sm:text-body-lg text-[#737373] max-w-prose text-pretty">
              {currentStage.description}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 pt-4 border-t border-[#111111]/[0.08] font-mono text-mono-sm text-[#111111] uppercase">
              <span className="text-[#0F766E]">KEY OUTPUTS:</span>
              {currentStage.artifacts.map((artifact, idx) => (
                <span key={artifact} className="inline-flex items-center gap-2.5 sm:gap-4">
                  <span>{artifact}</span>
                  {idx < currentStage.artifacts.length - 1 && (
                    <span className="text-[#737373]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
