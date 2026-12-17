import { useEffect, useId, useRef } from 'react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { cn } from '../lib/utils';

export function ScrollProgressRule() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' });
      const tween = gsap.to(bar, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.15,
        },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 inset-x-0 z-50 h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-[#E11D48] via-[#E11D48] to-[#0F766E] will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}

interface CircularStampProps {
  text?: string;
  size?: number;
  tone?: 'light' | 'dark';
  className?: string;
}

export function CircularStamp({
  text = 'MOKO STUDIO · DESIGN · MOTION · CODE · ',
  size = 96,
  tone = 'light',
  className = '',
}: CircularStampProps) {
  const pathId = useId();
  const ringRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ringRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tween = gsap.to(el, {
        rotation: 220,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.8,
        },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => mm.revert();
  }, []);

  const strokeColor = tone === 'dark' ? '#FAFAF9' : '#111111';
  const accentColor = '#E11D48';
  const hasDisplayClass = /(?:^|\s)(?:hidden|block|flex|inline-flex|grid|inline-block)(?:\s|$)/.test(
    className
  );

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none select-none items-center justify-center relative',
        !hasDisplayClass && 'inline-flex',
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        ref={ringRef}
        viewBox="0 0 120 120"
        width={size}
        height={size}
        className="will-change-transform"
      >
        <defs>
          <path
            id={pathId}
            d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
          />
        </defs>
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.14"
          strokeWidth="0.75"
        />
        <text
          fill={strokeColor}
          fillOpacity="0.62"
          fontSize="8.3"
          fontFamily="var(--font-mono)"
          letterSpacing="2.1"
        >
          <textPath href={`#${pathId}`}>{text}</textPath>
        </text>
      </svg>
      <svg
        viewBox="0 0 24 24"
        width={18}
        height={18}
        className="absolute"
      >
        <line x1="12" y1="3" x2="12" y2="21" stroke={accentColor} strokeWidth="1.25" />
        <line x1="3" y1="12" x2="21" y2="12" stroke={accentColor} strokeWidth="1.25" />
        <circle cx="12" cy="12" r="2.2" fill={strokeColor} />
      </svg>
    </div>
  );
}

interface FloatingStudioMarkerProps {
  label: string;
  coordinate?: string;
  tone?: 'light' | 'dark';
  className?: string;
  variant?: 'crosshair' | 'circle' | 'line';
}

export function FloatingStudioMarker({
  label,
  coordinate,
  tone = 'light',
  className = '',
  variant = 'crosshair',
}: FloatingStudioMarkerProps) {
  const fg = tone === 'dark' ? 'text-[#FAFAF9]/55' : 'text-[#111111]/55';
  const stroke = tone === 'dark' ? '#E11D48' : '#0F766E';
  const lineBg = tone === 'dark' ? 'bg-white/20' : 'bg-[#111111]/18';
  const hasDisplayClass = /(?:^|\s)(?:hidden|block|flex|inline-flex|grid|inline-block)(?:\s|$)/.test(
    className
  );

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none select-none items-center gap-2.5',
        !hasDisplayClass && 'inline-flex',
        fg,
        className
      )}
    >
      {variant === 'crosshair' && (
        <svg viewBox="0 0 16 16" width="12" height="12" className="shrink-0">
          <line x1="8" y1="1" x2="8" y2="15" stroke={stroke} strokeWidth="1.2" />
          <line x1="1" y1="8" x2="15" y2="8" stroke={stroke} strokeWidth="1.2" />
        </svg>
      )}
      {variant === 'circle' && (
        <svg viewBox="0 0 16 16" width="12" height="12" className="shrink-0">
          <circle cx="8" cy="8" r="5" fill="none" stroke={stroke} strokeWidth="1.2" />
          <circle cx="8" cy="8" r="1.5" fill={stroke} />
        </svg>
      )}
      {variant === 'line' && (
        <span className={`w-5 h-px ${lineBg} shrink-0`} />
      )}
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] whitespace-nowrap">
        {label}
      </span>
      {coordinate && (
        <span className="font-mono text-[10px] opacity-65 tabular-nums whitespace-nowrap">
          {coordinate}
        </span>
      )}
    </div>
  );
}

// Keep ScrollTrigger exported for consumers importing from one place if needed
export { ScrollTrigger };
