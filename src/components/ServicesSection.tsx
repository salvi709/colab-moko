import { useState, useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from 'motion/react';
import { SERVICES } from '../data/studioData';
import { gsap } from '../lib/gsap';

interface ServicesSectionProps {
  focusedServiceId?: string | null;
}

export function ServicesSection({ focusedServiceId }: ServicesSectionProps) {
  const [activeServiceId, setActiveServiceId] = useState<string>(SERVICES[0].id);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    [SERVICES[0].id]: true,
  });
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const leftCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusedServiceId) {
      setActiveServiceId(focusedServiceId);
      setOpenIds((prev) => ({ ...prev, [focusedServiceId]: true }));
    }
  }, [focusedServiceId]);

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
          const rows = section.querySelectorAll<HTMLElement>('[data-service-row]');
          gsap.fromTo(
            rows,
            isDesktop ? { x: 32, opacity: 0 } : { y: 16, opacity: 0 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.08,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: rows[0],
                start: 'top 86%',
                once: true,
              },
            }
          );

          gsap.fromTo(
            leftCardRef.current,
            { y: isDesktop ? 24 : 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: leftCardRef.current,
                start: 'top 86%',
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

  const activeService =
    SERVICES.find((service) => service.id === activeServiceId) || SERVICES[0];

  const handleToggle = (id: string) => {
    setActiveServiceId(id);
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      ref={sectionRef}
      id="services"
      data-surface-tone="light"
      className="max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl py-14 sm:py-20 lg:py-section-gap border-b border-[#111111]/[0.07] overflow-hidden"
    >
      <LazyMotion features={domAnimation}>
        <div className="grid grid-cols-12 gap-8 sm:gap-unit-xl items-start">
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-6 sm:gap-unit-lg lg:sticky lg:top-28">
            <div className="flex flex-col gap-unit-sm">
              <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                [04 — SERVICES]
              </span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-[#111111] text-balance">
                Focused craft across five{' '}
                <span
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                  className="italic font-semibold text-[#0F766E]"
                >
                  mediums.
                </span>
              </h2>
            </div>

            <div
              ref={leftCardRef}
              className="rounded-[24px] bg-white border border-[#111111]/[0.08] p-5 sm:p-7 tactile-surface flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-mono-sm text-[#E11D48] uppercase tabular-nums">
                  {activeService.code}
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48] inline-block" aria-hidden="true" />
              </div>
              <p className="font-headline text-title-lg text-[#111111]">
                {activeService.title}
              </p>
              <p className="font-body text-body-md text-[#737373] text-pretty">
                {activeService.summary}
              </p>
              <div className="pt-4 mt-2 border-t border-[#111111]/[0.08] flex flex-col gap-2">
                {activeService.deliverables.map((item) => (
                  <span
                    key={item}
                    className="font-mono text-mono-sm text-[#111111] uppercase"
                  >
                    — {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-8 flex flex-col gap-2">
            {SERVICES.map((service) => {
              const isOpen = !!openIds[service.id];
              const isFocused = activeServiceId === service.id;
              return (
                <div
                  key={service.id}
                  data-service-row
                  onMouseEnter={() => setActiveServiceId(service.id)}
                  className={`rounded-[20px] border transition-all duration-200 px-4 sm:px-7 py-4 sm:py-6 ${
                    isFocused || isOpen
                      ? 'bg-white border-[#111111]/[0.09] editorial-shadow-soft'
                      : 'bg-transparent border-transparent border-b-[#111111]/[0.07] [@media(hover:hover)]:hover:bg-white/65'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(service.id)}
                    aria-expanded={isOpen}
                    className="group w-full min-h-[44px] flex items-center justify-between gap-3 sm:gap-unit-md text-left touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded-xl"
                  >
                    <div className="flex items-center gap-3.5 sm:gap-7 min-w-0">
                      <span
                        className={`font-mono text-mono-sm tabular-nums shrink-0 transition-colors ${
                          isFocused ? 'text-[#E11D48] font-semibold' : 'text-[#0F766E]'
                        }`}
                      >
                        {service.number}
                      </span>
                      <span className="font-headline text-headline-sm sm:text-headline-md text-[#111111] transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-1">
                        {service.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-unit-md shrink-0">
                      <span className="hidden md:inline font-mono text-mono-sm text-[#737373] uppercase">
                        {service.keywords}
                      </span>
                      <span
                        className={`w-11 h-11 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors duration-200 ${
                          isOpen
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-[#F4F4F1] text-[#111111] [@media(hover:hover)]:group-hover:bg-[#111111] [@media(hover:hover)]:group-hover:text-white'
                        }`}
                      >
                        <Plus
                          className={`w-4 h-4 transition-transform duration-300 ${
                            isOpen ? 'rotate-45' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.div
                        key="content"
                        initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="pt-3 sm:pt-4 pl-2 sm:pl-14 pr-1 sm:pr-12"
                      >
                        <p className="font-body text-body-md text-[#737373] max-w-prose text-pretty">
                          {service.description}
                        </p>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </LazyMotion>
    </section>
  );
}
