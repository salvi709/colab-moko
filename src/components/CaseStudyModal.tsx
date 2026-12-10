import { useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { type ProjectItem } from '../data/studioData';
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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-[#111111]/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[24px] bg-[#FAFAF9] text-[#111111] border border-[#111111]/10 shadow-[0_32px_72px_-16px_rgba(17,17,17,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-unit-md px-6 sm:px-8 py-4 bg-[#FAFAF9]/90 backdrop-blur-lg border-b border-[#111111]/[0.08]">
          <div className="flex items-center gap-unit-md">
            <span className="font-mono text-mono-sm text-[#E11D48] uppercase tabular-nums">
              {project.indexLabel}
            </span>
            <span className="text-[#737373]" aria-hidden="true">
              /
            </span>
            <span className="font-mono text-mono-sm text-[#111111] uppercase">
              {project.disciplineTag}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#111111]/12 bg-white text-[#111111] hover:bg-[#111111] hover:text-[#FAFAF9] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 md:p-10 flex flex-col gap-unit-xl">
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
              {project.isPlaceholder && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0F766E]">EDITABLE PLACEHOLDER</span>
                </>
              )}
            </div>
          </div>

          <div className="overflow-hidden aspect-[16/9] rounded-[20px] border border-[#111111]/[0.08] bg-[#EFEFED] shadow-sm">
            <StudioImage
              src={project.imageUrl}
              alt={project.imageAlt}
              figureLabel={project.figureLabel}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-unit-xl pt-4 border-t border-[#111111]/[0.08]">
            <div className="md:col-span-7 flex flex-col gap-unit-md">
              <div>
                <span className="font-mono text-mono-sm text-[#0F766E] uppercase block mb-2">
                  PROJECT OVERVIEW
                </span>
                <p className="font-body text-body-lg text-[#111111] text-pretty">
                  {project.summary}
                </p>
              </div>
              {project.isPlaceholder && (
                <p className="font-body text-body-md text-[#737373] text-pretty">
                  This archive slot is a structured placeholder ready to be populated with your final project imagery, scope, and credits.
                </p>
              )}
            </div>

            <div className="md:col-span-5 flex flex-col justify-between gap-6 rounded-[20px] bg-white border border-[#111111]/[0.07] p-6 editorial-shadow-soft">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-mono-sm text-[#0F766E] uppercase mb-2">
                  DISCIPLINES &amp; SCOPE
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
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#E11D48] text-white rounded-full font-label text-label-lg uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer"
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
