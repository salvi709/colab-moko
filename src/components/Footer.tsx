import { useMemo, type MouseEvent } from 'react';
import { RidgelineDitherFooter, type RidgelineColumn } from './ui/ridgeline-dither-footer';
import { prefersReducedMotion } from '../lib/gsap';
import { useStudioContactConfig } from '../lib/contactConfig';
import { MokoLogo } from './MokoLogo';

const BASE_FOOTER_COLUMNS: RidgelineColumn[] = [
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
];

export function Footer() {
  const contactConfig = useStudioContactConfig();

  const columns = useMemo<RidgelineColumn[]>(() => {
    const studioLinks: RidgelineColumn['links'] = [
      { label: 'Founders', href: '#founders' },
      { label: 'Start a project', href: '#contact' },
    ];

    if (contactConfig.email) {
      studioLinks.push({
        label: contactConfig.email,
        href: `mailto:${contactConfig.email}`,
      });
    }

    for (const founder of contactConfig.founders) {
      if (founder.whatsappUrl) {
        studioLinks.push({
          label: founder.whatsappLabel,
          href: founder.whatsappUrl,
        });
      }
      if (founder.telUrl) {
        studioLinks.push({
          label: founder.callLabel,
          href: founder.telUrl,
        });
      }
    }

    studioLinks.push({ label: 'Back to top ↑', href: '#top' });

    return [
      ...BASE_FOOTER_COLUMNS,
      {
        title: 'Studio',
        links: studioLinks,
      },
    ];
  }, [contactConfig]);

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
      const headerOffset = window.innerWidth < 640 ? 64 : 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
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
        logo={<MokoLogo className="h-7 sm:h-8 w-auto text-[#111111]" ariaHidden />}
        name=""
        brandHref="#top"
        tagline="Independent creative studio for web, identity, graphic design, and motion. Tokyo · Zurich · Remote."
        columns={columns}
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
