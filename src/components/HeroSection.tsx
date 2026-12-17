import { useEffect, useRef } from 'react';
import { SilkMeshShaderHero } from './ui/silk-mesh-shader-hero';
import { CircularStamp, FloatingStudioMarker } from './StudioMotionPrimitives';
import { gsap, prefersReducedMotion } from '../lib/gsap';

interface HeroSectionProps {
  onInspectHeroMedia: () => void;
}

export function HeroSection({ onInspectHeroMedia }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const bgWordRef = useRef<HTMLDivElement>(null);
  const floatTagRef = useRef<HTMLDivElement>(null);
  const stampWrapRef = useRef<HTMLDivElement>(null);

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
        const shift = isDesktop ? 7 : 3;
        const ctx = gsap.context(() => {
          // Oversized background word glides horizontally with scroll
          gsap.fromTo(
            bgWordRef.current,
            { xPercent: -shift },
            {
              xPercent: shift,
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
          { y: 18, opacity: 0.5 },
          {
            y: -18,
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

    // Desktop-only multi-speed parallax & headline divergence on scroll exit
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          stampWrapRef.current,
          { y: 10 },
          {
            y: 44,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );

        const line0 = section.querySelector('[data-smh-line="0"]');
        const line2 = section.querySelector('[data-smh-line="2"]');

        const exitTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'center center',
            end: 'bottom top',
            scrub: 0.65,
          },
        });

        if (line0) exitTl.to(line0, { x: -30, ease: 'none' }, 0);
        if (line2) exitTl.to(line2, { x: 32, ease: 'none' }, 0);
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const handleExploreArchive = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>
  ) => {
    e.preventDefault();
    const workSection = document.getElementById('work');
    if (workSection) {
      const headerEl = document.querySelector('header');
      const headerOffset = headerEl
        ? Math.round(headerEl.getBoundingClientRect().height)
        : window.innerWidth < 768
          ? 64
          : 80;
      const top =
        workSection.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <SilkMeshShaderHero
      id="hero"
      sectionRef={sectionRef}
      palette="mokoDark"
      speed={0.85}
      mesh={0.2}
      rings={true}
      height="min(88svh, 860px)"
      eyebrow="00 — Digital Architecture & Visual Direction"
      title={'Crafting\nquietly *bold*\nsystems.'}
      description="Moko Studio is an independent creative collaboration shaping web experiences, brand identities, and motion systems where editorial discipline meets technical craft."
      primaryCta={{
        label: 'Explore archive',
        href: '#work',
        onClick: handleExploreArchive,
      }}
      secondaryCta={{
        label: 'Inspect studio form',
        onClick: onInspectHeroMedia,
      }}
      caption={'Web · UI/UX · Brand\nGraphic · Video'}
      topSlot={
        <div
          ref={floatTagRef}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-5 md:mb-8 will-change-transform"
        >
          <FloatingStudioMarker
            label="Creative Direction"
            coordinate="00 / 2026"
            tone="dark"
            variant="crosshair"
          />
          <FloatingStudioMarker
            label="Visual Storytelling"
            tone="dark"
            variant="line"
          />
        </div>
      }
      backgroundSlot={
        <div
          ref={bgWordRef}
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-3 sm:-bottom-7 left-0 right-0 z-[1] font-display text-[clamp(3.25rem,16vw,15rem)] sm:text-[clamp(5.5rem,17vw,15rem)] font-bold leading-none tracking-[-0.04em] text-[#FAFAF9]/[0.035] whitespace-nowrap will-change-transform"
        >
          SYSTEMS · FORM · RHYTHM
        </div>
      }
      accentSlot={
        <div
          ref={stampWrapRef}
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute top-32 right-14 z-[2] will-change-transform"
        >
          <CircularStamp size={96} tone="dark" />
        </div>
      }
    />
  );
}
