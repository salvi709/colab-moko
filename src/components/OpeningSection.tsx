import { useEffect, useRef } from 'react';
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
  const wordLeftRef = useRef<HTMLSpanElement>(null);
  const wordRightRef = useRef<HTMLSpanElement>(null);
  const eyebrowRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        tl.fromTo(
          eyebrowRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.65 }
        )
          .fromTo(
            section.querySelectorAll('[data-open-char]'),
            { yPercent: 110, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.75,
              stagger: 0.025,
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
          .to(wordLeftRef.current, { x: -42, y: -30, opacity: 0.25, ease: 'none' }, 0)
          .to(wordRightRef.current, { x: 42, y: -30, opacity: 0.25, ease: 'none' }, 0)
          .to(
            [eyebrowRef.current, subtitleRef.current, ctaWrapRef.current],
            { y: -44, opacity: 0, ease: 'none' },
            0
          )
          .to(scrollCueRef.current, { y: 18, opacity: 0, ease: 'none' }, 0);
      }, section);

      return () => ctx.revert();
    });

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
      className="relative w-full min-h-[100svh] h-[100svh] overflow-hidden bg-[#000000] text-[#FAFAF9]"
    >
      <div ref={arcsWrapRef} className="w-full h-full will-change-transform">
        <ChromeArcs
          className="h-full min-h-[100svh] w-full"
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
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 sm:h-56 z-[3]"
            style={{
              backgroundImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.16) 24%, rgba(0, 0, 0, 0.48) 52%, rgba(0, 0, 0, 0.82) 78%, #000000 100%)',
            }}
          />

          {/* Art-directed corner markers */}
          <FloatingStudioMarker
            label="Design · Direction"
            coordinate="35.6762° N"
            tone="dark"
            variant="crosshair"
            className="hidden lg:inline-flex absolute bottom-8 left-10 z-10"
          />
          <FloatingStudioMarker
            label="Motion · Systems"
            coordinate="00 / 2026"
            tone="dark"
            variant="circle"
            className="hidden lg:inline-flex absolute bottom-8 right-10 z-10"
          />

          <div
            ref={contentRef}
            className="relative z-10 w-full max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl pt-20 pb-14 text-center flex flex-col items-center justify-center"
          >
            <div className="max-w-4xl mx-auto flex flex-col items-center">
              <div
                ref={eyebrowRef}
                className="inline-flex items-center gap-3 mb-6"
              >
                <span className="w-6 h-px bg-[#2DD4BF]" aria-hidden="true" />
                <span className="font-mono text-mono-sm text-[#E5E5E2] uppercase tracking-[0.2em]">
                  Independent Creative Collaboration
                </span>
                <span className="w-6 h-px bg-[#FB7185]" aria-hidden="true" />
              </div>

              <h1 className="font-display text-[clamp(3.25rem,9.5vw,6.75rem)] leading-[1.02] font-bold mb-6 tracking-tighter text-balance">
                <span ref={wordLeftRef} className="inline-block mr-3 sm:mr-5 overflow-hidden align-bottom will-change-transform">
                  {'Moko'.split('').map((ch, idx) => (
                    <span
                      key={idx}
                      data-open-char
                      className="inline-block text-[#FAFAF9] will-change-transform"
                    >
                      {ch}
                    </span>
                  ))}
                </span>
                <span ref={wordRightRef} className="inline-block overflow-hidden align-bottom will-change-transform">
                  {'Studio'.split('').map((ch, idx) => (
                    <span
                      key={idx}
                      data-open-char
                      className="inline-block text-[#E11D48] will-change-transform"
                    >
                      {ch}
                    </span>
                  ))}
                </span>
              </h1>

              <p
                ref={subtitleRef}
                className="font-body text-body-lg text-[#E5E5E2]/90 max-w-xl mb-10 text-pretty"
              >
                Shaping thoughtful web experiences, enduring brand identities, and expressive motion systems.
              </p>

              <div ref={ctaWrapRef}>
                <Magnetic strength={0.28}>
                  <button
                    type="button"
                    onClick={handleAction}
                    className="group inline-flex items-center gap-3 px-7 py-3.5 rounded-full bg-[#FAFAF9] text-[#111111] font-label text-label-lg whitespace-nowrap shrink-0 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)] transition-all duration-200 hover:bg-[#E11D48] hover:text-white hover:-translate-y-0.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAF9]"
                  >
                    <span>Discover our craft</span>
                    <ArrowRight
                      className="w-4 h-4 text-[#E11D48] transition-all duration-200 group-hover:translate-x-1 group-hover:text-white"
                      aria-hidden="true"
                    />
                  </button>
                </Magnetic>
              </div>
            </div>
          </div>

          {/* Quiet scroll cue anchored to bottom center */}
          <div
            ref={scrollCueRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E5E5E2]/70">
              Scroll
            </span>
            <span className="w-px h-6 bg-gradient-to-b from-[#FB7185] to-transparent" />
          </div>
        </ChromeArcs>
      </div>
    </section>
  );
}
