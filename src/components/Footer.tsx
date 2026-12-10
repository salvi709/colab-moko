import type { MouseEvent } from 'react';
import { RidgelineDitherFooter } from './ui/ridgeline-dither-footer';
import { prefersReducedMotion } from '../lib/gsap';

const MOKO_FOOTER_COLUMNS = [
  {
    title: 'Index',
    links: [
      { label: 'Work', href: '#work' },
      { label: 'Philosophy', href: '#philosophy' },
      { label: 'Approach', href: '#approach' },
      { label: 'Process', href: '#process' },
      { label: 'Capabilities', href: '#capabilities' },
    ],
  },
  {
    title: 'Disciplines',
    links: [
      { label: 'Web Development', href: '#services' },
      { label: 'UI/UX Design', href: '#services' },
      { label: 'Branding', href: '#services' },
      { label: 'Video Editing', href: '#services' },
    ],
  },
  {
    title: 'Studio',
    links: [
      { label: 'Founders', href: '#founders' },
      { label: 'Start a project', href: '#contact' },
      { label: 'hello@mokostudio.example', href: 'mailto:hello@mokostudio.example' },
      { label: 'Back to top ↑', href: '#top' },
    ],
  },
];

export function Footer() {
  const handleAnchorClick = (e: MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href) return;

    e.preventDefault();
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';

    if (href === '#top' || href === '#') {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const target = document.getElementById(href.slice(1));
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: Math.max(0, top), behavior });
    }
  };

  return (
    <div
      data-surface-tone="light"
      onClick={handleAnchorClick}
      className="border-t border-[#111111]/[0.08]"
    >
      <RidgelineDitherFooter
        preset="moko"
        seed={14}
        ridges={6}
        pixel={2}
        mist={0.78}
        drift={0.9}
        name="Moko Studio"
        brandHref="#top"
        tagline="Independent creative studio for web, identity, graphic design, and motion. Tokyo · Zurich · Remote."
        columns={MOKO_FOOTER_COLUMNS}
        socials={[]}
        copyright="© 2026 Moko Studio. All rights reserved."
        credit={{ label: 'Prajwal & Sarthak', href: '#founders' }}
        maxWidth="1440px"
        height="640px"
        sceneMinHeight="260px"
        fontFamily='"Plus Jakarta Sans", sans-serif'
        monoFamily='"JetBrains Mono", monospace'
      />
    </div>
  );
}
