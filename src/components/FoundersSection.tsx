import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import Elias, { type EliasBook, type EliasTheme } from './ui/elias-author-hero';
import { FloatingStudioMarker } from './StudioMotionPrimitives';
import { Magnetic } from './Magnetic';
import { gsap, prefersReducedMotion } from '../lib/gsap';

const CRIMSON_DUOTONE = {
  r: '0.094 0.240 0.882 0.973',
  g: '0.094 0.180 0.133 0.973',
  b: '0.094 0.200 0.306 0.965',
};

const TEAL_DUOTONE = {
  r: '0.094 0.140 0.094 0.973',
  g: '0.094 0.280 0.447 0.973',
  b: '0.094 0.270 0.420 0.965',
};

const FOUNDER_ONE_THEME: EliasTheme = {
  page: '#FAFAF9',
  accent: '#E11D48',
  onAccent: '#FFFFFF',
  ink: '#111111',
  muted: '#737373',
  paper: '#EFEFED',
  duotoneTable: CRIMSON_DUOTONE,
};

const FOUNDER_TWO_THEME: EliasTheme = {
  page: '#F4F4F1',
  accent: '#0F766E',
  onAccent: '#FFFFFF',
  ink: '#111111',
  muted: '#737373',
  paper: '#E6E6E1',
  duotoneTable: TEAL_DUOTONE,
};

const FOUNDER_ONE_BOOKS: EliasBook[] = [
  {
    label: 'Brand Monograph',
    title: 'Form & Voice',
    coverLines: ['Form', '& visual', 'voice'],
    topics: ['Identity', 'Grid', 'Print'],
    art: 'sunrise',
    colors: { cover: '#F4ECE8', type: '#111111', spine: '#F2C2CE' },
    chapter: 'Note 01',
    chapterTitle: 'Restraint over noise',
    text: 'An identity earns permanence when every line carries weight. Remove what ornaments the page until only clear conviction and proportion remain.',
  },
  {
    label: 'Design Essay',
    title: 'Editorial Cadence',
    coverLines: ['Editorial', 'cadence', 'systems'],
    topics: ['Typography', 'Layout', 'Scale'],
    art: 'lamp',
    colors: { cover: '#EFEFED', type: '#111111', spine: '#D4DFDC' },
    chapter: 'Note 02',
    chapterTitle: 'Hierarchy is pacing',
    text: 'Type should breathe like architecture. White space is never empty room—it is the quiet structure that lets bold ideas register without shouting.',
  },
  {
    label: 'Field Study',
    title: 'Tactile Marks',
    coverLines: ['Tactile', 'marks', 'in ink'],
    topics: ['Brand', 'Craft', 'Medium'],
    art: 'path',
    colors: { cover: '#F5E8EC', type: '#111111', spine: '#E8CED5' },
    chapter: 'Note 03',
    chapterTitle: 'Honest materials',
    text: 'Whether pressed onto cotton stock or rendered at 60 frames per second, a strong mark stays unmistakable at sixteen pixels and six feet tall.',
  },
  {
    label: 'Studio Almanac',
    title: 'Small Craft Daily',
    coverLines: ['Small', 'craft,', 'held true'],
    topics: ['Direction', 'Habit', 'Detail'],
    art: 'days',
    colors: { cover: '#DCEAE8', type: '#111111', spine: '#C4DBD8' },
    chapter: 'Note 04',
    chapterTitle: 'The third proof',
    text: 'Good visual systems rarely emerge in the first pass. They arrive when two partners challenge every ratio until the answer feels inevitable.',
  },
];

const FOUNDER_TWO_BOOKS: EliasBook[] = [
  {
    label: 'Systems Monograph',
    title: 'Motion & Code',
    coverLines: ['Motion', '& clean', 'code'],
    topics: ['Web', 'UI/UX', 'Rhythm'],
    art: 'days',
    colors: { cover: '#DCEAE8', type: '#111111', spine: '#B9D4D0' },
    chapter: 'Chapter 01',
    chapterTitle: 'Interfaces that answer',
    text: 'Engineering is not the translation layer after design—it is where tactility lives. Every hover, scroll curve, and focus state is part of the story.',
  },
  {
    label: 'Field Journal',
    title: 'Kinetic Pacing',
    coverLines: ['Kinetic', 'pacing', '& cut'],
    topics: ['Film', 'Timing', 'Sound'],
    art: 'path',
    colors: { cover: '#F5E8EC', type: '#111111', spine: '#E8CED5' },
    chapter: 'Chapter 02',
    chapterTitle: 'Frames with weight',
    text: 'A film cut and a web transition obey the same law: enter only when curiosity peaks, move with physical momentum, and settle cleanly.',
  },
  {
    label: 'Architecture Notes',
    title: 'Quiet Systems',
    coverLines: ['Quiet', 'digital', 'systems'],
    topics: ['Tokens', 'Access', 'Speed'],
    art: 'lamp',
    colors: { cover: '#EFEFED', type: '#111111', spine: '#D4DFDC' },
    chapter: 'Chapter 03',
    chapterTitle: 'Built to outlast trends',
    text: 'Fast websites feel calm. When semantic structure, crisp typography, and zero-jank rendering align, the visitor trusts the craft instantly.',
  },
  {
    label: 'Studio Handbook',
    title: 'Shared Prototypes',
    coverLines: ['Shared', 'live', 'builds'],
    topics: ['Collab', 'UX', 'Shipping'],
    art: 'sunrise',
    colors: { cover: '#F4ECE8', type: '#111111', spine: '#E3D9D3' },
    chapter: 'Chapter 04',
    chapterTitle: 'In the browser early',
    text: 'Static mocks never tell the full truth. Testing typography, scroll tension, and interaction live in code keeps every decision grounded.',
  },
];

type FounderKey = 'one' | 'two';

const MARQUEE_REPEATS = Array.from({ length: 6 });

export function FoundersSection() {
  const [activeFounder, setActiveFounder] = useState<FounderKey | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const f1WrapRef = useRef<HTMLDivElement>(null);
  const marqueeStageRef = useRef<HTMLDivElement>(null);
  const marqueeTrackOneRef = useRef<HTMLDivElement>(null);
  const marqueeTrackTwoRef = useRef<HTMLDivElement>(null);
  const f2WrapRef = useRef<HTMLDivElement>(null);
  const f1ButtonRef = useRef<HTMLButtonElement>(null);
  const f2ButtonRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<FounderKey | null>(null);

  const openFounderProfile = (founder: FounderKey) => {
    lastTriggerRef.current = founder;
    setActiveFounder(founder);
  };

  const closeFounderProfile = useCallback(() => {
    const trigger = lastTriggerRef.current;
    setActiveFounder(null);
    window.requestAnimationFrame(() => {
      if (trigger === 'one') f1ButtonRef.current?.focus();
      if (trigger === 'two') f2ButtonRef.current?.focus();
    });
  }, []);

  // Diagonal entrance reveal & opposite-direction scroll-scrubbed X-marquee
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            once: true,
          },
        });

        tl.fromTo(
          f1WrapRef.current,
          { x: -36, y: 20, opacity: 0 },
          { x: 0, y: 0, opacity: 1, duration: 0.85, ease: 'power3.out' }
        )
          .fromTo(
            marqueeStageRef.current,
            { opacity: 0 },
            { opacity: 1, duration: 0.75, ease: 'power2.out' },
            '-=0.55'
          )
          .fromTo(
            f2WrapRef.current,
            { x: 36, y: 20, opacity: 0 },
            { x: 0, y: 0, opacity: 1, duration: 0.85, ease: 'power3.out' },
            '-=0.58'
          );
      }, section);

      return () => ctx.revert();
    });

    // Desktop scroll-scrubbed double marquee (opposite directions) & subtle founder drift
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          marqueeTrackOneRef.current,
          { xPercent: -4 },
          {
            xPercent: -36,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          marqueeTrackTwoRef.current,
          { xPercent: -38 },
          {
            xPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          f1WrapRef.current,
          { x: -16 },
          {
            x: 16,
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
          f2WrapRef.current,
          { x: 16 },
          {
            x: -16,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.75,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    // Mobile scroll-scrubbed double marquee (tailored travel distance, zero horizontal overflow)
    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          marqueeTrackOneRef.current,
          { xPercent: -4 },
          {
            xPercent: -22,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.55,
            },
          }
        );

        gsap.fromTo(
          marqueeTrackTwoRef.current,
          { xPercent: -24 },
          {
            xPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.55,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  // Lock body scroll & handle Escape while an existing founder profile window is open
  useEffect(() => {
    if (!activeFounder) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Let an expanded hardcover book inside Elias handle Escape first
      const openBook = document.querySelector('.ea-book-frame[aria-expanded="true"]');
      if (openBook) return;
      closeFounderProfile();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeFounder, closeFounderProfile]);

  // Close the profile window smoothly if a visitor clicks an internal section link inside Elias
  const handleModalAnchorClick = (e: MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;

    e.preventDefault();
    setActiveFounder(null);

    window.setTimeout(() => {
      const target = document.getElementById(href.slice(1));
      if (target) {
        const headerOffset = window.innerWidth < 640 ? 64 : 80;
        const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
        window.scrollTo({
          top: Math.max(0, top),
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
      }
    }, 60);
  };

  const renderTrackOneUnit = (keyPrefix: string) =>
    MARQUEE_REPEATS.map((_, idx) => (
      <span
        key={`${keyPrefix}-${idx}`}
        className={`inline-flex items-center gap-4 sm:gap-5 pr-4 sm:pr-5 shrink-0 ${
          idx > 0 ? 'motion-reduce:hidden' : 'motion-reduce:pr-0'
        }`}
      >
        <span className="font-mono font-medium text-[#111111]/75">
          TWO MINDS
        </span>
        <span aria-hidden="true" className="text-[#0F766E] font-light">
          —
        </span>
        <span className="font-mono font-normal text-[#111111]/65">
          ONE STUDIO
        </span>
        <span aria-hidden="true" className="text-[#E11D48]/80 font-light">
          —
        </span>
        <span className="font-mono font-normal text-[#111111]/65">
          CREATIVE COLLABORATION
        </span>
        <span
          aria-hidden="true"
          className="text-[#111111]/30 font-light motion-reduce:hidden"
        >
          —
        </span>
      </span>
    ));

  const renderTrackTwoUnit = (keyPrefix: string) =>
    MARQUEE_REPEATS.map((_, idx) => (
      <span
        key={`${keyPrefix}-${idx}`}
        className={`inline-flex items-center gap-4 sm:gap-5 pr-4 sm:pr-5 shrink-0 ${
          idx > 0 ? 'motion-reduce:hidden' : 'motion-reduce:pr-0'
        }`}
      >
        <span className="font-mono font-medium text-[#111111]/90">
          DESIGN
        </span>
        <span aria-hidden="true" className="text-[#E11D48] font-light">
          —
        </span>
        <span className="font-mono font-medium text-[#111111]/90">
          DEVELOPMENT
        </span>
        <span aria-hidden="true" className="text-[#0F766E] font-light">
          —
        </span>
        <span className="font-mono font-normal text-[#111111]/75">
          VISUAL STORYTELLING
        </span>
        <span aria-hidden="true" className="text-[#E11D48] font-light">
          —
        </span>
        <span className="font-title font-semibold text-[#111111]">
          MOKO STUDIO
        </span>
        <span
          aria-hidden="true"
          className="text-[#111111]/30 font-light motion-reduce:hidden"
        >
          —
        </span>
      </span>
    ));

  return (
    <>
      <section
        ref={sectionRef}
        id="founders"
        data-surface-tone="light"
        aria-label="Moko Studio Founders"
        className="relative overflow-hidden bg-[#FAFAF9] text-[#111111] border-t border-[#111111]/[0.08]"
      >
        {/* Soft horizontal viewport-edge fades so the diagonal strips dissolve cleanly without clipping */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 md:w-28 z-[25] bg-gradient-to-r from-[#FAFAF9] via-[#FAFAF9]/75 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 md:w-28 z-[25] bg-gradient-to-l from-[#FAFAF9] via-[#FAFAF9]/75 to-transparent"
        />

        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl py-14 sm:py-20 md:py-28 lg:py-32 min-h-[54svh] sm:min-h-[60svh] md:min-h-[72svh] flex flex-col justify-between gap-6 sm:gap-8 md:gap-10">
          {/* Top editorial index bar */}
          <div className="relative z-30 flex items-center justify-between gap-4">
            <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
              [10 — THE FOUNDERS]
            </span>
            <FloatingStudioMarker
              label="Two Minds · One Practice"
              coordinate="01 — 02"
              variant="crosshair"
              className="hidden sm:inline-flex"
            />
          </div>

          {/* Diagonal Typography Composition: FOUNDER 01 (upper-left) — [Shallow X Double Marquee] — FOUNDER 02 (lower-right) */}
          <div className="flex-1 flex flex-col justify-center gap-6 sm:gap-8 md:gap-10 py-3 sm:py-4 md:py-6">
            {/* Upper-Left: FOUNDER 01 */}
            <div ref={f1WrapRef} className="relative z-30 self-start max-w-full will-change-transform">
              <Magnetic strength={0.12}>
                <button
                  ref={f1ButtonRef}
                  type="button"
                  onClick={() => openFounderProfile('one')}
                  data-studio-cursor="Open profile"
                  aria-label="Open Founder 01 profile"
                  className="group relative flex flex-col items-start text-left py-1.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#E11D48]"
                >
                  <span className="font-mono text-mono-sm text-[#737373] uppercase tracking-[0.14em] mb-1.5 transition-colors duration-300 group-hover:text-[#E11D48]">
                    Open profile · 01
                  </span>

                  <span className="inline-flex items-baseline gap-2.5 sm:gap-5 font-display text-[clamp(1.95rem,8.8vw,6.25rem)] font-bold leading-[0.9] tracking-[-0.04em] text-[#111111] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-2">
                    <span>FOUNDER</span>
                    <span
                      style={{ fontFamily: 'var(--font-editorial-serif)' }}
                      className="italic font-semibold text-[#E11D48] text-[1.06em]"
                    >
                      01
                    </span>
                    <ArrowUpRight
                      className="w-[0.42em] h-[0.42em] self-center text-[#111111]/40 transition-all duration-300 group-hover:text-[#E11D48] group-hover:translate-x-1.5 group-hover:-translate-y-1.5"
                      aria-hidden="true"
                    />
                  </span>

                  {/* Animated editorial underline */}
                  <span
                    aria-hidden="true"
                    className="mt-2.5 block h-[2px] w-full bg-[#E11D48] origin-left scale-x-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
                  />
                </button>
              </Magnetic>
            </div>

            {/* Center: Shallow X-Shaped Scroll-Scrubbed Double Marquee */}
            <div
              ref={marqueeStageRef}
              aria-hidden="true"
              className="relative left-1/2 -translate-x-1/2 w-screen h-[175px] sm:h-[210px] md:h-[270px] lg:h-[310px] flex items-center justify-center select-none pointer-events-none"
            >
              {/* Track 1 — shallow ascending diagonal (-10deg mobile / -10.5deg md+), subtle #FAFAF9 strip */}
              <div className="absolute z-10 w-[145vw] sm:w-[138vw] md:w-[132vw] overflow-hidden -rotate-[10deg] md:-rotate-[10.5deg] origin-center border-y border-[#111111]/[0.11] bg-[#FAFAF9]/95 py-2 sm:py-2.5">
                <div
                  ref={marqueeTrackOneRef}
                  className="flex w-max items-center whitespace-nowrap text-[10px] sm:text-[11px] md:text-[12px] tracking-[0.2em] sm:tracking-[0.25em] uppercase leading-none will-change-transform motion-reduce:w-full motion-reduce:justify-center"
                >
                  <div className="flex shrink-0 items-center motion-reduce:justify-center">
                    {renderTrackOneUnit('t1-a')}
                  </div>
                  <div className="flex shrink-0 items-center motion-reduce:hidden">
                    {renderTrackOneUnit('t1-b')}
                  </div>
                </div>
              </div>

              {/* Track 2 — shallow descending diagonal (+10deg mobile / +10.5deg md+), crossing cleanly over Track 1 */}
              <div className="absolute z-20 w-[145vw] sm:w-[138vw] md:w-[132vw] overflow-hidden rotate-[10deg] md:rotate-[10.5deg] origin-center border-y border-[#111111]/[0.18] bg-[#F3F3EF]/[0.97] py-2 sm:py-2.5 shadow-[0_10px_28px_-14px_rgba(17,17,17,0.16)]">
                <div
                  ref={marqueeTrackTwoRef}
                  className="flex w-max items-center whitespace-nowrap text-[10px] sm:text-[11px] md:text-[12px] tracking-[0.2em] sm:tracking-[0.25em] uppercase leading-none will-change-transform motion-reduce:w-full motion-reduce:justify-center"
                >
                  <div className="flex shrink-0 items-center motion-reduce:justify-center">
                    {renderTrackTwoUnit('t2-a')}
                  </div>
                  <div className="flex shrink-0 items-center motion-reduce:hidden">
                    {renderTrackTwoUnit('t2-b')}
                  </div>
                </div>
              </div>
            </div>

            {/* Lower-Right: FOUNDER 02 */}
            <div ref={f2WrapRef} className="relative z-30 self-end max-w-full text-right will-change-transform">
              <Magnetic strength={0.12}>
                <button
                  ref={f2ButtonRef}
                  type="button"
                  onClick={() => openFounderProfile('two')}
                  data-studio-cursor="Open profile"
                  aria-label="Open Founder 02 profile"
                  className="group relative flex flex-col items-end text-right py-1.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#0F766E]"
                >
                  <span className="font-mono text-mono-sm text-[#737373] uppercase tracking-[0.14em] mb-1.5 transition-colors duration-300 group-hover:text-[#0F766E]">
                    02 · Open profile
                  </span>

                  <span className="inline-flex items-baseline gap-2.5 sm:gap-5 font-display text-[clamp(1.95rem,8.8vw,6.25rem)] font-bold leading-[0.9] tracking-[-0.04em] text-[#111111] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-2">
                    <ArrowUpRight
                      className="w-[0.42em] h-[0.42em] self-center text-[#111111]/40 transition-all duration-300 group-hover:text-[#0F766E] group-hover:translate-x-1.5 group-hover:-translate-y-1.5"
                      aria-hidden="true"
                    />
                    <span>FOUNDER</span>
                    <span
                      style={{ fontFamily: 'var(--font-editorial-serif)' }}
                      className="italic font-semibold text-[#0F766E] text-[1.06em]"
                    >
                      02
                    </span>
                  </span>

                  {/* Animated editorial underline */}
                  <span
                    aria-hidden="true"
                    className="mt-2.5 block h-[2px] w-full bg-[#0F766E] origin-right scale-x-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
                  />
                </button>
              </Magnetic>
            </div>
          </div>

          {/* Quiet footer cue */}
          <div className="relative z-30 flex items-center justify-between gap-4 pt-4 border-t border-[#111111]/[0.07]">
            <span className="font-mono text-mono-sm text-[#737373] uppercase">
              Select either signature to inspect profile
            </span>
            <span className="font-mono text-mono-sm text-[#111111]/55 uppercase tabular-nums hidden sm:inline">
              01 — 02
            </span>
          </div>
        </div>
      </section>

      {/* Existing Founder Profile Window / Modal (reusing Elias component & existing content verbatim) */}
      {activeFounder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            activeFounder === 'one'
              ? 'Founder 01 Profile — Prajwal Khandve'
              : 'Founder 02 Profile — Sarthak Salvi'
          }
          className="fixed inset-0 z-50 overflow-y-auto bg-[#111111]/75 backdrop-blur-md"
          onClick={handleModalAnchorClick}
        >
          {/* Sticky top bar to close or switch cleanly above Elias InkCursor (z-[60]) */}
          <div className="sticky top-0 z-[70] flex items-center justify-between gap-2 sm:gap-4 px-3.5 sm:px-8 py-2.5 sm:py-3 bg-[#FAFAF9]/92 backdrop-blur-xl border-b border-[#111111]/[0.08]">
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-[#111111] shrink-0">
                {activeFounder === 'one' ? '01' : '02'}
              </span>
              <span aria-hidden="true" className="text-[#737373] shrink-0">
                /
              </span>
              <span
                className={`font-mono text-mono-sm uppercase truncate ${
                  activeFounder === 'one' ? 'text-[#E11D48]' : 'text-[#0F766E]'
                }`}
              >
                {activeFounder === 'one' ? 'Prajwal Khandve' : 'Sarthak Salvi'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActiveFounder(activeFounder === 'one' ? 'two' : 'one')
                }
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 rounded-full border border-[#111111]/12 bg-white px-3 sm:px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[#111111] hover:bg-[#EFEFED] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <span className="sm:hidden">
                  Switch · {activeFounder === 'one' ? '02' : '01'}
                </span>
                <span className="hidden sm:inline">
                  View {activeFounder === 'one' ? 'Founder 02' : 'Founder 01'}
                </span>
              </button>

              <button
                type="button"
                onClick={closeFounderProfile}
                aria-label="Close founder profile"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[40px] sm:min-h-0 rounded-full bg-[#111111] text-[#FAFAF9] px-3 sm:px-4 py-2 font-mono text-[11px] uppercase tracking-wider hover:bg-[#E11D48] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <span className="hidden xs:inline sm:inline">Close</span>
                <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Existing Elias Profile Instances */}
          {activeFounder === 'one' ? (
            <Elias
              key="founder-one"
              sectionId="founder-one"
              embedded
              eyebrowTag="[10 — FOUNDER ONE · CREATIVE & BRAND]"
              theme={FOUNDER_ONE_THEME}
              navStatus={{
                label: 'Co-Founder 01',
                detail: 'Brand & Graphic Systems',
              }}
              navCta={{ label: 'Collaborate', href: '#contact' }}
              name={{ first: 'Prajwal', last: 'Khandve' }}
              intro={{
                roles: ['Co-Founder', 'Brand Direction', 'Graphic Design'],
                headline: [
                  'Visual systems built',
                  'to hold conviction',
                  'across every surface.',
                ],
                description:
                  'Leads brand architecture, typographic direction, and editorial print/campaign systems—pairing bold geometry with calm precision.',
              }}
              books={FOUNDER_ONE_BOOKS}
              bookCard={{
                href: '#work',
                open: 'Open monograph',
                close: 'Close and advance to next monograph',
                folio: '01',
              }}
              letter={{
                eyebrow: 'Studio manifesto · Founder 01',
                greeting: 'To our next partner,',
                stamp: 'Studio note',
                postmark: 'Moko',
                seal: 'P',
                sealing: 'Sealed for tomorrow',
                messages: [
                  'We strip away ornament until the brand voice stands clear on its own.',
                  'Every grid, typeface, and mark should feel deliberate decades from now.',
                  'Two partners stay hands-on from the first sketch to the final press proof.',
                  'Good design makes complex ideas legible in a single glance.',
                ],
                counter: 'Note',
              }}
              socialLinks={[
                { label: 'Selected Work', href: '#work' },
                { label: 'Disciplines', href: '#services' },
                { label: 'Start a Project', href: '#contact' },
              ]}
            />
          ) : (
            <Elias
              key="founder-two"
              sectionId="founder-two"
              embedded
              eyebrowTag="[11 — FOUNDER TWO · WEB, UI/UX & MOTION]"
              theme={FOUNDER_TWO_THEME}
              navStatus={{
                label: 'Co-Founder 02',
                detail: 'Web Engineering & Motion',
              }}
              navCta={{ label: 'Collaborate', href: '#contact' }}
              name={{ first: 'Sarthak', last: 'Salvi' }}
              intro={{
                roles: ['Co-Founder', 'Web Engineering', 'UI/UX & Video'],
                headline: [
                  'Interactive code and',
                  'kinetic pacing that',
                  'bring brands alive.',
                ],
                description:
                  'Leads front-end architecture, tactile interface systems, and editorial video editing—turning clear visual direction into responsive craft.',
              }}
              books={FOUNDER_TWO_BOOKS}
              bookCard={{
                href: '#work',
                open: 'Open monograph',
                close: 'Close and advance to next monograph',
                folio: '02',
              }}
              letter={{
                eyebrow: 'Studio manifesto · Founder 02',
                greeting: 'To our next partner,',
                stamp: 'Studio note',
                postmark: 'Moko',
                seal: 'S',
                sealing: 'Sealed for tomorrow',
                messages: [
                  'Motion should clarify intent and rhythm—never slow down the visitor.',
                  'We prototype early in real browsers so interaction and copy grow together.',
                  'Accessible structure and crisp performance are part of visual quality.',
                  'When film pacing meets clean engineering, digital work becomes memorable.',
                ],
                counter: 'Note',
              }}
              socialLinks={[
                { label: 'Capabilities', href: '#capabilities' },
                { label: 'Process', href: '#process' },
                { label: 'Start a Project', href: '#contact' },
              ]}
            />
          )}
        </div>
      )}
    </>
  );
}
