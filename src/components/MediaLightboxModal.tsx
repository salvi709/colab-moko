import { useEffect } from 'react';
import { X } from 'lucide-react';
import { StudioImage } from './StudioImage';

export interface PlateItem {
  imageUrl: string;
  imageAlt: string;
  caption: string;
  subtitle: string;
}

interface MediaLightboxModalProps {
  plate: PlateItem | null;
  onClose: () => void;
}

export function MediaLightboxModal({ plate, onClose }: MediaLightboxModalProps) {
  useEffect(() => {
    if (!plate) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [plate, onClose]);

  if (!plate) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={plate.caption}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-[#111111]/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-[24px] bg-[#FAFAF9] border border-[#111111]/10 p-5 sm:p-7 shadow-[0_32px_72px_-16px_rgba(17,17,17,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#111111]/[0.08] mb-5">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-mono-sm text-[#E11D48] uppercase">
              {plate.caption}
            </span>
            <span className="font-headline text-title-lg text-[#111111]">
              {plate.subtitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close archive plate"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#111111]/12 bg-white text-[#111111] hover:bg-[#111111] hover:text-[#FAFAF9] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-hidden max-h-[70vh] rounded-[18px] bg-[#EFEFED] border border-[#111111]/[0.07]">
          <StudioImage
            src={plate.imageUrl}
            alt={plate.imageAlt}
            figureLabel={plate.caption}
            className="w-full h-full max-h-[70vh] object-contain mx-auto"
          />
        </div>
      </div>
    </div>
  );
}
