import { useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { getSafeExternalUrl, type ProjectItem } from '../data/studioData';
import { StudioImage } from './StudioImage';

interface CaseStudyModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onEnquireSimilar: (project: ProjectItem) => void;
}

export function CaseStudyModal({
  project,
  onClose,
  onEnquireSimilar,
}: CaseStudyModalProps) {
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const liveHref = getSafeExternalUrl(project.liveUrl);
  const caseStudyHref = getSafeExternalUrl(project.caseStudyUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 md:p-8 bg-[#111111]/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl bg-[#FAFAF9] text-[#111111] border border-[#111111]/10 shadow-[0_32px_72px_-16px_rgba(17,17,17,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-8 py-3 sm:py-4 bg-[#FAFAF9]/90 backdrop-blur-lg border-b border-[#111111]/[0.08]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-mono text-mono-sm text-[#E11D48] uppercase tabular-nums shrink-0">
              {project.indexLabel}
            </span>
            <span className="text-[#737373]" aria-hidden="true">
              /
            </span>
            <span className="font-mono text-mono-sm text-[#111111] uppercase truncate">
              {project.sectorCategory}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project preview"
            className="inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-full border border-[#111111]/12 bg-white text-[#111111] [@media(hover:hover)]:hover:bg-[#111111] [@media(hover:hover)]:hover:text-[#FAFAF9] transition-colors touch-manipulation cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-8 md:p-10 flex flex-col gap-6 sm:gap-unit-xl">
          <div className="flex flex-col gap-unit-sm">
            <h2
              id="case-study-title"
              className="font-display text-headline-lg-mobile md:text-headline-lg text-[#111111] uppercase"
            >
              {project.title}
            </h2>
            <div className="flex flex-wrap items-center gap-unit-md font-mono text-mono-sm text-[#737373] uppercase">
              <span>{project.figureLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.year}</span>
            </div>
          </div>

          <div className="overflow-hidden aspect-[16/9] rounded-xl border border-[#111111]/[0.08] bg-[#EFEFED] shadow-sm">
            <StudioImage
              src={project.imageUrl}
              alt={project.imageAlt}
              figureLabel={project.figureLabel}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-unit-xl pt-4 border-t border-[#111111]/[0.08]">
            <div className="md:col-span-7 flex flex-col justify-between gap-6">
              <div>
                <span className="font-mono text-mono-sm text-[#0F766E] uppercase block mb-2">
                  PROJECT OVERVIEW
                </span>
                <p className="font-body text-body-lg text-[#111111] text-pretty">
                  {project.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-4 border-t border-[#111111]/[0.08]">
                {liveHref ? (
                  <a
                    href={liveHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#111111] text-[#FAFAF9] font-label text-xs uppercase tracking-[0.12em] [@media(hover:hover)]:hover:bg-[#E11D48] transition-colors touch-manipulation"
                  >
                    <span>View Live Website</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="inline-flex items-center min-h-[44px] font-mono text-xs uppercase tracking-[0.12em] text-[#737373]">
                    Live website preview coming soon
                  </span>
                )}

                {caseStudyHref && (
                  <a
                    href={caseStudyHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-full border border-[#111111]/15 text-[#111111] font-label text-xs uppercase tracking-[0.12em] [@media(hover:hover)]:hover:border-[#0F766E] [@media(hover:hover)]:hover:text-[#0F766E] transition-colors touch-manipulation"
                  >
                    <span>View Case Study</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col justify-between gap-6 rounded-xl bg-white border border-[#111111]/[0.07] p-4 sm:p-6 editorial-shadow-soft">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-mono-sm text-[#0F766E] uppercase mb-2">
                  FOCUS &amp; SCOPE
                </span>
                {project.deliverables.map((item) => (
                  <span
                    key={item}
                    className="font-mono text-mono-sm text-[#111111] py-2 border-b border-[#111111]/[0.07] last:border-b-0"
                  >
                    — {item}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onEnquireSimilar(project)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] w-full sm:w-auto px-6 py-3.5 bg-[#E11D48] text-white rounded-full font-label text-label-lg uppercase tracking-wider [@media(hover:hover)]:hover:bg-[#111111] transition-colors touch-manipulation cursor-pointer"
              >
                <span>Enquire about similar work</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
