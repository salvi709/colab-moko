import { useId } from 'react';

interface MokoLogoProps {
  className?: string;
  dotClassName?: string;
  dotColor?: string;
  /** Render purely decorative SVG when an enclosing link/heading already provides an accessible name. */
  ariaHidden?: boolean;
  label?: string;
}

/**
 * Pixel-faithful geometric vector wordmark for Moko Studio.
 * Letterforms ("mok") inherit `currentColor` so they switch cleanly between dark and light glass surfaces;
 * the circular final "o" matches the first "o" in geometry using the studio crimson accent (#E11D48).
 */
export function MokoLogo({
  className = 'h-7 w-auto',
  dotClassName = '',
  dotColor = '#E11D48',
  ariaHidden = false,
  label = 'Moko Studio',
}: MokoLogoProps) {
  const clipId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 344 110"
      fill="none"
      className={`block select-none overflow-visible ${className}`}
      role={ariaHidden ? undefined : 'img'}
      aria-label={ariaHidden ? undefined : label}
      aria-hidden={ariaHidden || undefined}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="195" y="0" width="60" height="110" />
        </clipPath>
      </defs>

      {/* m — twin circular geometric arches */}
      <path
        d="M6.5 107V42.75A17.25 17.25 0 0 1 41 42.75V107M41 42.75A17.25 17.25 0 0 1 75.5 42.75V107"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />

      {/* o — monoline geometric ring */}
      <circle cx="135" cy="66" r="34.5" stroke="currentColor" strokeWidth="12" />

      {/* k — tall stem with clean diagonal arm and leg */}
      <g clipPath={`url(#${clipId})`}>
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

      {/* o — circular geometric ring in studio crimson (#E11D48), matching the first "o" */}
      <circle
        cx="302.5"
        cy="66"
        r="34.5"
        stroke={dotColor}
        strokeWidth="12"
        fill="none"
        className={`transition-transform duration-300 ease-out origin-[302.5px_66px] [@media(hover:hover)]:group-hover:scale-[1.06] ${dotClassName}`}
      />
    </svg>
  );
}
