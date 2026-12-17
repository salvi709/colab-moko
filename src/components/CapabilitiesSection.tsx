import { useEffect, useRef, useState } from 'react';
import { CAPABILITY_ROWS } from '../data/studioData';
import { gsap } from '../lib/gsap';

interface CapabilitiesSectionProps {
  onFocusService: (serviceId: string) => void;
}

export function CapabilitiesSection({ onFocusService }: CapabilitiesSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(CAPABILITY_ROWS[0].id);
  const sectionRef = useRef<HTMLElement>(null);
  const matrixRef = useRef<HTMLDivElement>(null);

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
          const tracks = section.querySelectorAll<HTMLElement>('[data-cap-track]');
          const nodes = section.querySelectorAll<HTMLElement>('[data-cap-node]');

          gsap.fromTo(
            tracks,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              stagger: 0.08,
              ease: 'none',
              scrollTrigger: {
                trigger: matrixRef.current,
                start: 'top 84%',
                end: 'center 52%',
                scrub: 0.55,
              },
            }
          );

          gsap.fromTo(
            nodes,
            { x: isDesktop ? -34 : -14, opacity: 0.25 },
            {
              x: 0,
              opacity: 1,
              stagger: 0.08,
              ease: 'none',
              scrollTrigger: {
                trigger: matrixRef.current,
                start: 'top 82%',
                end: 'center 50%',
                scrub: 0.55,
              },
            }
          );
        }, section);

        return () => ctx.revert();
      }
    );

    return () => mm.revert();
  }, []);

  const selectedCapability =
    CAPABILITY_ROWS.find((row) => row.id === selectedId) || CAPABILITY_ROWS[0];

  return (
    <section
      ref={sectionRef}
      id="capabilities"
      data-surface-tone="light"
      className="max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl py-14 sm:py-20 lg:py-section-gap border-b border-[#111111]/[0.07] overflow-hidden"
    >
      <div className="grid grid-cols-12 gap-8 sm:gap-unit-xl items-start">
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-unit-md">
          <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
            [05 — OUR CAPABILITIES]
          </span>
          <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-[#111111] tracking-tight">
            Interconnected{' '}
            <span
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
              className="italic font-semibold text-[#E11D48]"
            >
              ecosystem.
            </span>
          </h2>
          <p className="font-body text-body-md sm:text-body-lg text-[#737373] text-pretty max-w-prose">
            None of our disciplines operate in isolation. Branding informs interface rhythm; motion shapes how a web layout breathes.
          </p>
        </div>

        <div
          ref={matrixRef}
          className="col-span-12 lg:col-span-7 rounded-[24px] bg-white border border-[#111111]/[0.08] p-4 sm:p-8 tactile-surface overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-unit-sm pb-4 border-b border-[#111111]/[0.08] mb-3 sm:mb-4">
            <span className="font-mono text-mono-sm text-[#111111] uppercase">
              SYSTEM CONVERGENCE
            </span>
            <span className="font-mono text-mono-sm text-[#0F766E] uppercase tabular-nums">
              5 INTERLOCKED DISCIPLINES
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            {CAPABILITY_ROWS.map((row) => {
              const isSelected = row.id === selectedId;
              return (
                <button
                  key={row.id}
                  type="button"
                  onMouseEnter={() => setSelectedId(row.id)}
                  onClick={() => {
                    setSelectedId(row.id);
                    onFocusService(row.relatedServiceId);
                  }}
                  className={`flex flex-col gap-2.5 sm:grid sm:grid-cols-12 sm:items-center sm:gap-4 py-3.5 px-3 min-[360px]:px-3.5 sm:px-4 min-h-[48px] rounded-xl text-left transition-all duration-200 touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111] ${
                    isSelected
                      ? 'bg-[#FAFAF9] shadow-xs ring-1 ring-[#111111]/[0.06]'
                      : '[@media(hover:hover)]:hover:bg-[#FAFAF9]/65'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 min-[360px]:gap-3 w-full sm:contents">
                    <span className="sm:col-span-4 sm:order-1 font-headline text-[15px] min-[360px]:text-base sm:text-title-lg text-[#111111]">
                      {row.discipline}
                    </span>
                    <span className="sm:col-span-4 sm:order-3 font-mono text-[9.5px] min-[360px]:text-[10px] sm:text-mono-sm text-[#737373] text-right uppercase shrink-0">
                      {row.role}
                    </span>
                  </div>
                  <div className="w-full sm:col-span-4 sm:order-2 h-[2px] rounded-full relative overflow-visible">
                    <div
                      data-cap-track
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#0F766E]/30 via-[#111111]/20 to-[#E11D48]/35 will-change-transform"
                    />
                    <span
                      data-cap-node
                      className={`w-3 h-3 rounded-full absolute -top-[5px] transition-all duration-200 will-change-transform ${
                        row.nodePositionClass
                      } ${
                        isSelected
                          ? 'bg-[#E11D48] scale-115 shadow-[0_0_0_4px_rgba(225,29,72,0.16)]'
                          : 'bg-[#0F766E]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 sm:mt-6 pt-5 border-t border-[#111111]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <p className="font-body text-body-md text-[#737373]">
              <span className="font-mono text-mono-sm text-[#E11D48] uppercase mr-2">
                {selectedCapability.discipline}:
              </span>
              {selectedCapability.note}
            </p>
            <a
              href="#services"
              onClick={() => onFocusService(selectedCapability.relatedServiceId)}
              className="kinetic-link inline-flex items-center min-h-[44px] self-start sm:self-auto font-mono text-mono-sm text-[#111111] uppercase whitespace-nowrap shrink-0 touch-manipulation"
            >
              Inspect service →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
