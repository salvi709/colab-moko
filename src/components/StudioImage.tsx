import { useState } from 'react';

interface StudioImageProps {
  src: string;
  alt: string;
  figureLabel?: string;
  className?: string;
  tone?: 'warm' | 'teal' | 'rose' | 'dark';
  eager?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
  sizes?: string;
  onLoad?: () => void;
}

export function StudioImage({
  src,
  alt,
  figureLabel,
  className = '',
  tone = 'warm',
  eager = false,
  fetchPriority,
  sizes,
  onLoad,
}: StudioImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    const toneStyles = {
      warm: 'bg-gradient-to-br from-[#F7F6F3] via-[#FAFAF9] to-[#EBEAE5] text-[#111111]',
      teal: 'bg-gradient-to-br from-[#E9F1EF] via-[#F5F8F7] to-[#D8E7E4] text-[#111111]',
      rose: 'bg-gradient-to-br from-[#FBF1F3] via-[#FAFAF9] to-[#F4DFE4] text-[#111111]',
      dark: 'bg-gradient-to-br from-[#1A1A19] via-[#141414] to-[#111111] text-[#FAFAF9]',
    }[tone];

    const isDark = tone === 'dark';

    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative w-full h-full flex flex-col justify-between p-6 overflow-hidden ${toneStyles}`}
      >
        {/* Subtle sculptural ambient curve */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-16 -right-12 w-56 h-56 rounded-full blur-2xl ${
            isDark ? 'bg-[#E11D48]/18' : 'bg-[#0F766E]/10'
          }`}
        />

        <div
          className={`relative z-10 flex items-center justify-between border-b pb-3 ${
            isDark ? 'border-white/12' : 'border-[#111111]/10'
          }`}
        >
          <span
            className={`font-mono text-mono-sm uppercase ${
              isDark ? 'text-[#B5DAD5]' : 'text-[#0F766E]'
            }`}
          >
            {figureLabel || 'ARCHIVE PLATE'}
          </span>
          <span
            className="w-2 h-2 rounded-full bg-[#E11D48] inline-block"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 my-auto py-5">
          <svg
            viewBox="0 0 132 84"
            className={`w-24 h-16 mb-4 ${isDark ? 'text-white/75' : 'text-[#111111]/75'}`}
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="6"
              width="124"
              height="72"
              rx="18"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <circle cx="48" cy="42" r="18" stroke="#E11D48" strokeWidth="1.75" />
            <path
              d="M72 58C82 32 98 26 112 24"
              stroke="#0F766E"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
          <p
            className={`font-body text-body-md max-w-sm text-pretty ${
              isDark ? 'text-white/75' : 'text-[#737373]'
            }`}
          >
            {alt}
          </p>
        </div>

        <span
          className={`relative z-10 font-mono text-mono-sm uppercase ${
            isDark ? 'text-white/55' : 'text-[#737373]'
          }`}
        >
          MOKO STUDIO ARCHIVE
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={fetchPriority}
      sizes={sizes}
      referrerPolicy="no-referrer"
      onLoad={() => onLoad?.()}
      onError={() => {
        setHasError(true);
        onLoad?.();
      }}
      className={className}
    />
  );
}
