import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  BottomNavBar,
  DEFAULT_NAV_ITEMS,
  type NavBarItem,
} from './ui/bottom-nav-bar';
import { Magnetic } from './Magnetic';
import { MokoLogo } from './MokoLogo';

interface HeaderProps {
  onStartProject: () => void;
}

const SECTION_TRACKING: Array<{ elementId: string; navHref: string }> = [
  { elementId: 'opening', navHref: '#top' },
  { elementId: 'hero', navHref: '#top' },
  { elementId: 'studio', navHref: '#top' },
  { elementId: 'work', navHref: '#work' },
  { elementId: 'philosophy', navHref: '#philosophy' },
  { elementId: 'approach', navHref: '#philosophy' },
  { elementId: 'services', navHref: '#philosophy' },
  { elementId: 'capabilities', navHref: '#capabilities' },
  { elementId: 'process', navHref: '#process' },
  { elementId: 'beyond', navHref: '#process' },
  { elementId: 'collaboration', navHref: '#process' },
  { elementId: 'contact', navHref: '#contact' },
  { elementId: 'founders', navHref: '#founders' },
];

const getHeaderOffset = () => {
  const headerEl = document.querySelector('header');
  if (headerEl) {
    return Math.round(headerEl.getBoundingClientRect().height);
  }
  return window.innerWidth < 768 ? 64 : 80;
};

export function Header({ onStartProject }: HeaderProps) {
  const [activeHref, setActiveHref] = useState<string>('#top');
  const [isDarkSurface, setIsDarkSurface] = useState<boolean>(true);

  const visibleSectionsRef = useRef<Set<string>>(new Set());
  const lockUntilRef = useRef<number>(0);

  const resolveSurfaceTone = useCallback(() => {
    const toneZones = document.querySelectorAll<HTMLElement>('[data-surface-tone]');
    const headerEl = document.querySelector('header');
    const probeY = headerEl
      ? Math.round(headerEl.getBoundingClientRect().height * 0.5)
      : window.innerWidth < 768
        ? 32
        : 44;
    for (let i = toneZones.length - 1; i >= 0; i--) {
      const zone = toneZones[i];
      const rect = zone.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        setIsDarkSurface(zone.dataset.surfaceTone === 'dark');
        return;
      }
    }
    setIsDarkSurface(window.scrollY < 48);
  }, []);

  const resolveActiveSection = useCallback(() => {
    if (performance.now() < lockUntilRef.current) return;

    if (window.scrollY < 48) {
      setActiveHref('#top');
      return;
    }

    const doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 40) {
      setActiveHref('#founders');
      return;
    }

    const visible = visibleSectionsRef.current;
    for (let i = SECTION_TRACKING.length - 1; i >= 0; i--) {
      const entry = SECTION_TRACKING[i];
      if (visible.has(entry.elementId)) {
        setActiveHref(entry.navHref);
        return;
      }
    }
  }, []);

  useEffect(() => {
    const elements = SECTION_TRACKING.map(({ elementId }) => ({
      elementId,
      el: document.getElementById(elementId),
    })).filter((item): item is { elementId: string; el: HTMLElement } => item.el !== null);

    const observer =
      elements.length > 0
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) {
                  visibleSectionsRef.current.add(entry.target.id);
                } else {
                  visibleSectionsRef.current.delete(entry.target.id);
                }
              }
              resolveActiveSection();
            },
            {
              rootMargin: '-30% 0px -58% 0px',
              threshold: 0,
            }
          )
        : null;

    if (observer) {
      for (const { el } of elements) {
        observer.observe(el);
      }
    }

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        resolveActiveSection();
        resolveSurfaceTone();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    resolveActiveSection();
    resolveSurfaceTone();

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [resolveActiveSection, resolveSurfaceTone]);

  const navigateToSection = useCallback((href: string) => {
    setActiveHref(href);

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

    lockUntilRef.current = performance.now() + (prefersReducedMotion ? 50 : 750);

    if (href === '#top') {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const target = document.getElementById(href.slice(1));
    if (target) {
      const top =
        target.getBoundingClientRect().top + window.scrollY - getHeaderOffset();
      window.scrollTo({ top: Math.max(0, top), behavior });
    }
  }, []);

  const handleSelectNavItem = useCallback(
    (item: NavBarItem) => {
      navigateToSection(item.href);
    },
    [navigateToSection]
  );

  // Mobile (<768px): 3 navigation buttons — Studio, Work, and the 3rd button dynamically tracking current section
  const mobileNavItems = useMemo<NavBarItem[]>(() => {
    const studioItem = DEFAULT_NAV_ITEMS[0];
    const workItem = DEFAULT_NAV_ITEMS[1];
    const contextualThird =
      activeHref !== '#top' && activeHref !== '#work'
        ? DEFAULT_NAV_ITEMS.find((item) => item.href === activeHref) ??
          DEFAULT_NAV_ITEMS[2]
        : DEFAULT_NAV_ITEMS[2];
    return [studioItem, workItem, contextualThird];
  }, [activeHref]);

  const useDarkGlass = isDarkSurface;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 backdrop-blur-2xl backdrop-saturate-150 transition-colors duration-300 ${
        useDarkGlass
          ? 'bg-black/55 border-b border-white/[0.10] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.85)]'
          : 'bg-white/65 border-b border-[#111111]/[0.08] shadow-[0_10px_28px_-16px_rgba(17,17,17,0.10)]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-2 min-[375px]:px-2.5 sm:px-unit-lg lg:px-unit-2xl h-16 md:h-20 flex lg:grid lg:grid-cols-[1fr_auto_1fr] items-center justify-between gap-1 min-[375px]:gap-1.5 sm:gap-unit-md">
        {/* Left: Studio Wordmark */}
        <div className="flex items-center justify-self-start shrink-0">
          <a
            href="#top"
            aria-label="Moko Studio — Back to top"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection('#top');
            }}
            className={`group inline-flex items-center shrink-0 min-h-[44px] py-1 rounded-md transition-all duration-300 [@media(hover:hover)]:hover:opacity-90 touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 ${
              useDarkGlass
                ? 'text-[#FAFAF9] focus-visible:outline-[#FAFAF9]'
                : 'text-[#111111] focus-visible:outline-[#111111]'
            }`}
          >
            <MokoLogo
              className="h-[15px] min-[375px]:h-[17px] sm:h-[22px] md:h-[26px] w-auto"
              ariaHidden
            />
          </a>
        </div>

        {/* Center (Mobile <768px): Compact 3-button Pill Nav inline on the same row */}
        <div className="md:hidden flex items-center justify-center min-w-0">
          <BottomNavBar
            items={mobileNavItems}
            activeHref={activeHref}
            onSelect={handleSelectNavItem}
            tone={useDarkGlass ? 'dark' : 'light'}
            compact
          />
        </div>

        {/* Center (Tablet & Desktop >=768px): Full 7-button Pill Navigation */}
        <div className="hidden md:flex items-center justify-center justify-self-center">
          <BottomNavBar
            items={DEFAULT_NAV_ITEMS}
            activeHref={activeHref}
            onSelect={handleSelectNavItem}
            tone={useDarkGlass ? 'dark' : 'light'}
          />
        </div>

        {/* Right: Primary CTA */}
        <div className="flex items-center justify-end justify-self-end shrink-0">
          <Magnetic strength={0.22}>
            <button
              type="button"
              onClick={onStartProject}
              className={`group inline-flex items-center justify-center gap-1 min-[375px]:gap-1.5 sm:gap-2 px-2 min-[375px]:px-2.5 sm:px-3.5 md:px-4 lg:px-5 py-1.5 sm:py-2 min-h-[40px] md:min-h-[44px] rounded-full whitespace-nowrap shrink-0 backdrop-blur-md transition-all duration-200 [@media(hover:hover)]:hover:bg-[#E11D48] [@media(hover:hover)]:hover:text-white [@media(hover:hover)]:hover:-translate-y-0.5 touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                useDarkGlass
                  ? 'bg-[#FAFAF9]/92 text-[#111111] shadow-[0_12px_26px_-12px_rgba(0,0,0,0.65)] focus-visible:outline-[#FAFAF9]'
                  : 'bg-[#111111]/95 text-white shadow-[0_12px_26px_-12px_rgba(17,17,17,0.45)] focus-visible:outline-[#111111]'
              }`}
            >
              <span className="font-label text-[10px] min-[375px]:text-[11px] sm:text-xs md:text-label-lg min-[480px]:hidden">
                Start project
              </span>
              <span className="font-label text-xs md:text-label-lg hidden min-[480px]:inline">
                Start a project
              </span>
              <ArrowUpRight
                className={`w-3 h-3 min-[375px]:w-3.5 min-[375px]:h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-0.5 [@media(hover:hover)]:group-hover:-translate-y-0.5 [@media(hover:hover)]:group-hover:text-white ${
                  useDarkGlass ? 'text-[#E11D48]' : 'text-white/80'
                }`}
                aria-hidden="true"
              />
            </button>
          </Magnetic>
        </div>
      </div>
    </header>
  );
}
