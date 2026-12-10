import { Magnetic } from './Magnetic';
import { prefersReducedMotion } from '../lib/gsap';

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <footer className="bg-[#F4F4F1] py-unit-2xl border-t border-[#111111]/[0.08]">
      <div className="max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl flex flex-col gap-unit-2xl">
        <div className="grid grid-cols-12 gap-unit-lg items-start">
          <div className="col-span-12 md:col-span-4 flex flex-col gap-unit-sm">
            <span className="font-display text-xl font-bold tracking-tight text-[#111111]">
              Moko Studio
            </span>
            <p className="font-body text-body-md text-[#737373] max-w-xs text-pretty">
              Independent creative studio for web, identity, graphic design, and motion.
            </p>
          </div>

          <div className="col-span-6 md:col-span-2 flex flex-col gap-unit-sm">
            <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
              Index
            </span>
            <a href="#work" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Work
            </a>
            <a href="#philosophy" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Philosophy
            </a>
            <a href="#approach" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Approach
            </a>
            <a href="#process" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Process
            </a>
            <a href="#capabilities" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Capabilities
            </a>
          </div>

          <div className="col-span-6 md:col-span-3 flex flex-col gap-unit-sm">
            <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
              Disciplines
            </span>
            <a href="#services" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Web Development
            </a>
            <a href="#services" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              UI/UX Design
            </a>
            <a href="#services" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Branding
            </a>
            <a href="#services" className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]">
              Video Editing
            </a>
          </div>

          <div className="col-span-12 md:col-span-3 flex flex-col gap-unit-sm">
            <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
              Location
            </span>
            <span className="font-body text-body-md text-[#737373]">
              Tokyo · Zurich · Remote
            </span>
            <a
              href="mailto:hello@mokostudio.example"
              className="kinetic-link self-start font-body text-body-md font-medium text-[#111111]"
            >
              hello@mokostudio.example
            </a>
          </div>
        </div>

        <div className="pt-unit-lg sm:pr-36 border-t border-[#111111]/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-unit-md">
          <span className="font-mono text-mono-sm text-[#737373] uppercase">
            © 2026 Moko Studio. All rights reserved.
          </span>
          <Magnetic strength={0.22}>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-2 rounded-full bg-white border border-[#111111]/10 px-4 py-2 font-mono text-mono-sm text-[#111111] uppercase hover:bg-[#111111] hover:text-[#FAFAF9] transition-all duration-200 cursor-pointer"
            >
              Back to top ↑
            </button>
          </Magnetic>
        </div>
      </div>
    </footer>
  );
}
