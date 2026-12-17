import { useEffect, useId, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../lib/gsap';
import { ChromeArcs } from './ui/chrome-arcs';
import { Magnetic } from './Magnetic';
import { FloatingStudioMarker } from './StudioMotionPrimitives';

interface OpeningSectionProps {
  onExplore?: () => void;
}

export function OpeningSection({ onExplore }: OpeningSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const arcsWrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const logoClipId = useId();
  const wordLeftRef = useRef<SVGGElement>(null);
  const wordRightRef = useRef<SVGCircleElement>(null);
  const eyebrowRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        desktop: '(min-width: 640px) and (prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 639px) and (prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const isDesktop = Boolean(context.conditions?.desktop);
        const horizontalOffset = isDesktop ? 42 : 14;
        const ctx = gsap.context(() => {
          const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

          tl.fromTo(
            eyebrowRef.current,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.65 }
          )
            .fromTo(
              section.querySelectorAll('[data-open-char]'),
              { y: isDesktop ? 34 : 24, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.78,
                stagger: 0.075,
                ease: 'power4.out',
              },
              '-=0.45'
            )
            .fromTo(
              subtitleRef.current,
              { opacity: 0, y: 16 },
              { opacity: 1, y: 0, duration: 0.6 },
              '-=0.45'
            )
            .fromTo(
              ctaWrapRef.current,
              { opacity: 0, y: 14 },
              { opacity: 1, y: 0, duration: 0.55 },
              '-=0.4'
            )
            .fromTo(
              scrollCueRef.current,
              { opacity: 0 },
              { opacity: 1, duration: 0.6 },
              '-=0.35'
            );

          // Scroll-scrubbed exit choreography connecting Opening -> Hero
          const exitTl = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          });

          exitTl
            .to(arcsWrapRef.current, { scale: 1.07, opacity: 0.55, ease: 'none' }, 0)
            .to(wordLeftRef.current, { x: -horizontalOffset, y: -28, opacity: 0.25, ease: 'none' }, 0)
            .to(wordRightRef.current, { x: horizontalOffset, y: -28, opacity: 0.25, ease: 'none' }, 0)
            .to(
              [eyebrowRef.current, subtitleRef.current, ctaWrapRef.current],
              { y: -44, opacity: 0, ease: 'none' },
              0
            )
            .to(scrollCueRef.current, { y: 18, opacity: 0, ease: 'none' }, 0);
        }, section);

        return () => ctx.revert();
      }
    );

    return () => mm.revert();
  }, []);

  const handleAction = () => {
    if (onExplore) {
      onExplore();
      return;
    }
    const nextSection = document.getElementById('hero');
    if (nextSection) {
      nextSection.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="opening"
      data-surface-tone="dark"
      aria-label="Moko Studio Introduction"
      className="relative w-full min-h-[100svh] flex flex-col overflow-hidden bg-[#000000] text-[#FAFAF9]"
    >
      <div ref={arcsWrapRef} className="w-full flex-1 flex flex-col min-h-[100svh] will-change-transform">
        <ChromeArcs
          className="flex-1 min-h-[100svh] w-full"
          speed={1}
          rings={1}
          intensity={1}
          interactive={true}
          label="Glossy black chrome rings with iridescent light streaks"
        >
          {/* Subtle center contrast scrim so editorial typography stays legible over iridescent glints */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(54% 48% at 50% 50%, rgba(0, 0, 0, 0.56) 0%, rgba(0, 0, 0, 0.22) 58%, rgba(0, 0, 0, 0) 100%)',
            }}
          />

          {/* Smooth bottom dissolve so ChromeArcs light streaks melt seamlessly into the black Hero section below */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48 sm:h-60 z-[3]"
            style={{
              backgroundImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.18) 28%, rgba(0, 0, 0, 0.52) 58%, rgba(0, 0, 0, 0.86) 82%, #000000 100%)',
            }}
          />

          {/* Art-directed corner markers (desktop & wide tablet) */}
          <div className="hidden lg:block">
            <FloatingStudioMarker
              label="Design · Direction"
              coordinate="35.6762° N"
              tone="dark"
              variant="crosshair"
              className="inline-flex absolute bottom-8 left-10 z-10"
            />
            <FloatingStudioMarker
              label="Motion · Systems"
              coordinate="00 / 2026"
              tone="dark"
              variant="circle"
              className="inline-flex absolute bottom-8 right-10 z-10"
            />
          </div>

          <div
            ref={contentRef}
            className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl pt-28 sm:pt-32 lg:pt-20 pb-24 sm:pb-24 lg:pb-16 text-center flex flex-col items-center justify-center"
          >
            <div className="max-w-4xl mx-auto flex flex-col items-center">
              <div
                ref={eyebrowRef}
                className="inline-flex items-center gap-2 sm:gap-3 mb-5 sm:mb-6 max-w-full"
              >
                <span className="w-3 min-[375px]:w-4 sm:w-6 h-px bg-[#2DD4BF] shrink-0" aria-hidden="true" />
                <span className="font-mono text-[9.5px] min-[375px]:text-[10px] sm:text-mono-sm text-[#E5E5E2] uppercase tracking-[0.12em] min-[375px]:tracking-[0.16em] sm:tracking-[0.2em]">
                  Independent Creative Collaboration
                </span>
                <span className="w-3 min-[375px]:w-4 sm:w-6 h-px bg-[#E11D48] shrink-0" aria-hidden="true" />
              </div>

              <h1 className="mb-6 sm:mb-7 flex flex-col items-center">
                <span className="sr-only">Moko Studio</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 344 110"
                  fill="none"
                  aria-hidden="true"
                  className="w-[clamp(14rem,62vw,31rem)] h-auto text-[#FAFAF9] overflow-visible select-none drop-shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
                >
                  <defs>
                    <clipPath id={logoClipId}>
                      <rect x="195" y="0" width="60" height="110" />
                    </clipPath>
                  </defs>
                  <g ref={wordLeftRef} className="will-change-transform">
                    <path
                      data-open-char
                      d="M6.5 107V42.75A17.25 17.25 0 0 1 41 42.75V107M41 42.75A17.25 17.25 0 0 1 75.5 42.75V107"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="butt"
                      strokeLinejoin="miter"
                      className="will-change-transform"
                    />
                    <circle
                      data-open-char
                      cx="135"
                      cy="66"
                      r="34.5"
                      stroke="currentColor"
                      strokeWidth="12"
                      className="will-change-transform"
                    />
                    <g data-open-char className="will-change-transform">
                      <g clipPath={`url(#${logoClipId})`}>
                        <line
                          x1="201"
                          y1="0.5"
                          x2="201"
                          y2="107"
                          stroke="currentColor"
                          strokeWidth="12"
                          strokeLinecap="butt"
                        />
                        <line
                          x1="240.5"
                          y1="29.5"
                          x2="201"
                          y2="74"
                          stroke="currentColor"
                          strokeWidth="12"
                          strokeLinecap="butt"
                        />
                        <line
                          x1="214.5"
                          y1="59"
                          x2="243"
                          y2="107"
                          stroke="currentColor"
                          strokeWidth="12"
                          strokeLinecap="butt"
                        />
                      </g>
                    </g>
                  </g>
                  <circle
                    ref={wordRightRef}
                    data-open-char
                    cx="302.5"
                    cy="66"
                    r="34.5"
                    stroke="#E11D48"
                    strokeWidth="12"
                    fill="none"
                    className="will-change-transform"
                  />
                </svg>
              </h1>

              <p
                ref={subtitleRef}
                className="font-body text-body-md sm:text-body-lg text-[#E5E5E2]/90 max-w-xl mb-8 sm:mb-10 text-pretty"
              >
                Shaping thoughtful web experiences, enduring brand identities, and expressive motion systems.
              </p>

              <div ref={ctaWrapRef}>
                <Magnetic strength={0.28}>
                  <button
                    type="button"
                    onClick={handleAction}
                    className="group inline-flex items-center gap-3 px-6 sm:px-7 min-h-[48px] py-3 sm:py-3.5 rounded-full bg-[#FAFAF9] text-[#111111] font-label text-label-lg whitespace-nowrap shrink-0 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)] transition-all duration-200 [@media(hover:hover)]:hover:bg-[#E11D48] [@media(hover:hover)]:hover:text-white [@media(hover:hover)]:hover:-translate-y-0.5 touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAF9]"
                  >
                    <span>Discover our craft</span>
                    <ArrowRight
                      className="w-4 h-4 text-[#E11D48] transition-all duration-200 [@media(hover:hover)]:group-hover:translate-x-1 [@media(hover:hover)]:group-hover:text-white"
                      aria-hidden="true"
                    />
                  </button>
                </Magnetic>
              </div>

              {/* Separated studio markers for mobile & tablet (<1024px) */}
              <div className="lg:hidden mt-7 sm:mt-8 w-full max-w-lg flex flex-col min-[460px]:flex-row items-center justify-center min-[460px]:justify-between gap-2.5 min-[460px]:gap-6">
                <FloatingStudioMarker
                  label="Design · Direction"
                  coordinate="35.6762° N"
                  tone="dark"
                  variant="crosshair"
                />
                <FloatingStudioMarker
                  label="Motion · Systems"
                  coordinate="00 / 2026"
                  tone="dark"
                  variant="circle"
                />
              </div>
            </div>
          </div>

          {/* Quiet scroll cue anchored to bottom center */}
          <div
            ref={scrollCueRef}
            aria-hidden="true"
            className="pointer-events-none hidden [@media(min-height:680px)]:flex sm:[@media(min-height:600px)]:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex-col items-center gap-2"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E5E5E2]/70">
              Scroll
            </span>
            <span className="w-px h-6 bg-gradient-to-b from-[#E11D48] to-transparent" />
          </div>
        </ChromeArcs>
      </div>
    </section>
  );
}
