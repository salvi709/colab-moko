import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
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

const getHeaderOffset = () => (window.innerWidth < 640 ? 64 : 80);

export function Header({ onStartProject }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>('#top');
  const [isDarkSurface, setIsDarkSurface] = useState<boolean>(true);

  const visibleSectionsRef = useRef<Set<string>>(new Set());
  const lockUntilRef = useRef<number>(0);

  const resolveSurfaceTone = useCallback(() => {
    const toneZones = document.querySelectorAll<HTMLElement>('[data-surface-tone]');
    const probeY = window.innerWidth < 640 ? 36 : 44;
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

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileMenuOpen]);

  const navigateToSection = useCallback((href: string) => {
    setMobileMenuOpen(false);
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

  const useDarkGlass = isDarkSurface;

  return (
    <>
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-xs md:hidden"
        />
      )}

      <header
        className={`fixed top-0 inset-x-0 z-40 backdrop-blur-2xl backdrop-saturate-150 transition-colors duration-300 ${
          useDarkGlass
            ? 'bg-black/55 border-b border-white/[0.10] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.85)]'
            : 'bg-white/65 border-b border-[#111111]/[0.08] shadow-[0_10px_28px_-16px_rgba(17,17,17,0.10)]'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl h-16 sm:h-20 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-2 sm:gap-unit-md">
          {/* Left: Studio Wordmark */}
          <div className="flex items-center justify-self-start min-w-0">
            <a
              href="#top"
              aria-label="Moko Studio — Back to top"
              onClick={(e) => {
                e.preventDefault();
                navigateToSection('#top');
              }}
              className={`group inline-flex items-center shrink-0 py-1 rounded-md transition-all duration-300 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 ${
                useDarkGlass
                  ? 'text-[#FAFAF9] focus-visible:outline-[#FAFAF9]'
                  : 'text-[#111111] focus-visible:outline-[#111111]'
              }`}
            >
              <MokoLogo className="h-[22px] sm:h-[26px] w-auto" ariaHidden />
            </a>
          </div>

          {/* Upper Center: Active Section Pill Navigation */}
          <div className="hidden md:flex items-center justify-center justify-self-center">
            <BottomNavBar
              items={DEFAULT_NAV_ITEMS}
              activeHref={activeHref}
              onSelect={handleSelectNavItem}
              tone={useDarkGlass ? 'dark' : 'light'}
            />
          </div>

          {/* Right: Primary CTA & Mobile Menu Toggle */}
          <div className="flex items-center justify-end justify-self-end gap-1.5 sm:gap-unit-sm shrink-0">
            <Magnetic strength={0.22}>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartProject();
                }}
                className={`group inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 min-h-[40px] sm:min-h-0 rounded-full whitespace-nowrap shrink-0 backdrop-blur-md transition-all duration-200 hover:bg-[#E11D48] hover:text-white hover:-translate-y-0.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  useDarkGlass
                    ? 'bg-[#FAFAF9]/92 text-[#111111] shadow-[0_12px_26px_-12px_rgba(0,0,0,0.65)] focus-visible:outline-[#FAFAF9]'
                    : 'bg-[#111111]/95 text-white shadow-[0_12px_26px_-12px_rgba(17,17,17,0.45)] focus-visible:outline-[#111111]'
                }`}
              >
                <span className="font-label text-xs sm:text-label-lg">Start a project</span>
                <ArrowUpRight
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white ${
                    useDarkGlass ? 'text-[#E11D48]' : 'text-white/80'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </Magnetic>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={`md:hidden inline-flex items-center justify-center w-11 h-11 border rounded-xl backdrop-blur-md shadow-xs transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 ${
                useDarkGlass
                  ? 'border-white/18 bg-white/[0.08] text-[#FAFAF9] hover:bg-white/[0.16] focus-visible:outline-[#FAFAF9]'
                  : 'border-[#111111]/12 bg-white/80 text-[#111111] hover:bg-[#F4F4F1] focus-visible:outline-[#111111]'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className={`md:hidden border-t backdrop-blur-2xl px-4 sm:px-unit-lg py-unit-md pb-[max(1rem,env(safe-area-inset-bottom))] max-h-[calc(100dvh-4rem)] overflow-y-auto flex flex-col gap-1.5 ${
              useDarkGlass
                ? 'border-white/[0.10] bg-black/90'
                : 'border-[#111111]/[0.07] bg-white/95'
            }`}
          >
            {DEFAULT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeHref === item.href;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigateToSection(item.href)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-2xl text-left transition-colors cursor-pointer ${
                    isActive
                      ? useDarkGlass
                        ? 'bg-[#FAFAF9] text-[#111111]'
                        : 'bg-[#111111] text-white'
                      : useDarkGlass
                        ? 'text-[#FAFAF9]/85 hover:bg-white/[0.10]'
                        : 'text-[#111111] hover:bg-[#EFEFED]'
                  }`}
                >
                  <Icon
                    size={18}
                    className={
                      isActive
                        ? useDarkGlass
                          ? 'text-[#E11D48]'
                          : 'text-[#E11D48]'
                        : useDarkGlass
                          ? 'text-[#A3A3A3]'
                          : 'text-[#737373]'
                    }
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-lg uppercase tracking-wider">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </header>
    </>
  );
}
