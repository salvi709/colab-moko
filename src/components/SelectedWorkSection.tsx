import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  PROJECTS,
  type ProjectDiscipline,
  type ProjectItem,
} from "../data/studioData";
import { ArcGallery, type ArcItem } from "./ui/arc-gallery";
import { StudioImage } from "./StudioImage";
import { Magnetic } from "./Magnetic";
import { FloatingStudioMarker } from "./StudioMotionPrimitives";
import { gsap, ScrollTrigger } from "../lib/gsap";

interface SelectedWorkSectionProps {
  onSelectProject: (project: ProjectItem) => void;
}

const DISCIPLINE_FILTERS: Array<{ id: ProjectDiscipline; label: string }> = [
  { id: "all", label: "All Studies" },
  { id: "web", label: "Web & UI/UX" },
  { id: "brand", label: "Brand & Print" },
  { id: "motion", label: "Film & Motion" },
];

function getAsymmetricFrameStyle(index: number) {
  const shapes = [
    {
      span: "col-span-12 lg:col-span-7",
      aspect: "aspect-[16/10]",
      radius: "rounded-[24px] rounded-tr-[56px]",
      tone: "warm" as const,
    },
    {
      span: "col-span-12 lg:col-span-5",
      aspect: "aspect-[4/4] lg:aspect-[5/4.85]",
      radius: "rounded-tl-[56px] rounded-tr-[20px] rounded-bl-[20px] rounded-br-[56px]",
      tone: "dark" as const,
    },
    {
      span: "col-span-12 md:col-span-5",
      aspect: "aspect-[4/3.6]",
      radius: "rounded-[22px] rounded-bl-[52px]",
      tone: "rose" as const,
    },
    {
      span: "col-span-12 md:col-span-7",
      aspect: "aspect-[16/10]",
      radius: "rounded-[22px] rounded-tl-[52px]",
      tone: "teal" as const,
    },
  ];
  return shapes[index % shapes.length];
}

export function SelectedWorkSection({ onSelectProject }: SelectedWorkSectionProps) {
  const [discipline, setDiscipline] = useState<ProjectDiscipline>("all");
  const [showFullArchive, setShowFullArchive] = useState(false);
  const [reelState, setReelState] = useState<{ index: number; progress: number }>({
    index: 0,
    progress: 0,
  });

  const archiveSectionRef = useRef<HTMLDivElement>(null);
  const ribbonTrackRef = useRef<HTMLDivElement>(null);
  const indexHeaderRef = useRef<HTMLDivElement>(null);

  const items: ArcItem[] = useMemo(
    () =>
      PROJECTS.map((project) => ({
        image: project.imageUrl,
        title: project.title,
        caption: project.summary,
      })),
    [],
  );

  const filteredProjects = useMemo(() => {
    const base =
      discipline === "all"
        ? PROJECTS
        : PROJECTS.filter((p) => p.category === discipline);
    return discipline === "all" && !showFullArchive ? base.slice(0, 4) : base;
  }, [discipline, showFullArchive]);

  useEffect(() => {
    const wrap = archiveSectionRef.current;
    if (!wrap) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        if (ribbonTrackRef.current) {
          gsap.fromTo(
            ribbonTrackRef.current,
            { xPercent: 0 },
            {
              xPercent: -18,
              ease: "none",
              scrollTrigger: {
                trigger: ribbonTrackRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.5,
              },
            },
          );
        }

        if (indexHeaderRef.current) {
          gsap.fromTo(
            indexHeaderRef.current,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              ease: "power3.out",
              scrollTrigger: {
                trigger: indexHeaderRef.current,
                start: "top 86%",
                once: true,
              },
            },
          );
        }

        const cards = wrap.querySelectorAll<HTMLElement>("[data-work-card]");
        cards.forEach((card, i) => {
          const media = card.querySelector<HTMLElement>("[data-work-media]");
          gsap.fromTo(
            card,
            { y: 34, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.72,
              delay: (i % 2) * 0.08,
              ease: "power3.out",
              scrollTrigger: {
                trigger: card,
                start: "top 88%",
                once: true,
              },
            },
          );

          if (media) {
            gsap.fromTo(
              media,
              { clipPath: "inset(10% 0% 0% 0% round 22px)" },
              {
                clipPath: "inset(0% 0% 0% 0% round 22px)",
                duration: 0.85,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: card,
                  start: "top 86%",
                  once: true,
                },
              },
            );
          }
        });
      }, wrap);

      return () => ctx.revert();
    });

    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const cards = wrap.querySelectorAll<HTMLElement>("[data-work-card]");
        cards.forEach((card, i) => {
          const isOdd = i % 2 === 1;
          gsap.fromTo(
            card,
            { y: isOdd ? 26 : 0 },
            {
              y: isOdd ? -18 : 6,
              ease: "none",
              scrollTrigger: {
                trigger: card,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.8,
              },
            },
          );
        });
      }, wrap);

      return () => ctx.revert();
    });

    ScrollTrigger.refresh();
    return () => mm.revert();
  }, [discipline, showFullArchive]);

  const atReelEnd = reelState.progress >= 0.975;

  return (
    <section id="work" className="relative overflow-hidden">
      {/* Interactive 3D Arc Stage */}
      <div
        style={{ fontFamily: "'Host Grotesk', sans-serif" }}
        className="relative overflow-hidden bg-[#111111] text-[#FAFAF9]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(50% 45% at 85% 20%, rgba(225, 29, 72, 0.08), transparent 70%), radial-gradient(45% 45% at 15% 80%, rgba(15, 118, 110, 0.09), transparent 72%)",
          }}
        />
        <ArcGallery
          items={items}
          loop={false}
          curve={1}
          split={1}
          parallax={1}
          accent="#FAFAF9"
          ink="rgba(250,250,249,0.72)"
          titleWeight={400}
          captionWeight={300}
          onProgress={(index, progress) => setReelState({ index, progress })}
          onSelectItem={(_, index) => {
            const project = PROJECTS[index];
            if (project) onSelectProject(project);
          }}
          cursor={
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E11D48] text-[12px] font-semibold text-white shadow-[0_16px_36px_-12px_rgba(0,0,0,0.7)]">
              View
            </span>
          }
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto max-w-[1448px] px-5 pt-7 md:px-8 md:pt-9">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-mono-sm text-[#FB7185] uppercase">
                02 — Selected Work
              </span>
              <h2 className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.09] font-medium tracking-[-0.025em] text-[#FAFAF9]">
                Selected Work.{" "}
                <span className="text-[#A3A3A0] pointer-coarse:hidden">
                  Scroll or Drag.
                </span>
                <span className="hidden text-[#A3A3A0] pointer-coarse:inline">
                  Swipe to Browse.
                </span>
              </h2>
            </div>
          </div>

          {/* Minimal finite reel progress & end-of-reel continuation cue */}
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 mx-auto max-w-[1448px] px-5 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-3.5 sm:pr-44">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A3A3A0] tabular-nums">
                  {String(reelState.index + 1).padStart(2, "0")} /{" "}
                  {String(PROJECTS.length).padStart(2, "0")}
                </span>
                <div className="h-[2px] w-28 sm:w-44 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#E11D48] transition-[width] duration-150"
                    style={{
                      width: `${Math.max(12.5, Math.round(reelState.progress * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A3A3A0] transition-colors duration-200">
                {atReelEnd ? (
                  <span className="text-[#5EEAD4]">
                    Reel complete · Continue scrolling ↓
                  </span>
                ) : (
                  <span>Scroll to browse studies</span>
                )}
              </span>
            </div>
          </div>
        </ArcGallery>
      </div>

      {/* Expressive Asymmetric Archive Grid */}
      <div
        ref={archiveSectionRef}
        className="bg-[#FAFAF9] border-b border-[#111111]/[0.07] pb-section-gap"
      >
        {/* Scroll-scrubbed editorial divider ribbon connecting dark reel to light archive */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-b border-[#111111]/[0.08] bg-[#F4F4F1] py-3.5 mb-section-gap"
        >
          <div
            ref={ribbonTrackRef}
            className="flex items-center gap-8 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.2em] text-[#737373] will-change-transform"
          >
            <span>Selected Studies</span>
            <span className="text-[#E11D48]">·</span>
            <span>Web Architecture</span>
            <span className="text-[#0F766E]">·</span>
            <span>Brand Identity</span>
            <span className="text-[#E11D48]">·</span>
            <span>Graphic Systems</span>
            <span className="text-[#0F766E]">·</span>
            <span>Kinetic Film</span>
            <span className="text-[#E11D48]">·</span>
            <span>Selected Studies</span>
            <span className="text-[#0F766E]">·</span>
            <span>Web Architecture</span>
            <span className="text-[#E11D48]">·</span>
            <span>Brand Identity</span>
            <span className="text-[#0F766E]">·</span>
            <span>Kinetic Film</span>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl flex flex-col gap-unit-xl">
          <div ref={indexHeaderRef}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-unit-lg pb-unit-lg border-b border-[#111111]/[0.08]">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-4">
                  <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                    Curated Index
                  </span>
                  <FloatingStudioMarker
                    label="01 — 08"
                    variant="crosshair"
                    className="hidden sm:inline-flex"
                  />
                </div>
                <h3 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-[#111111] text-balance">
                  Studies in proportion, motion, and{" "}
                  <span
                    style={{ fontFamily: "var(--font-editorial-serif)" }}
                    className="italic font-semibold text-[1.1em] text-[#E11D48]"
                  >
                    craft
                  </span>
                  .
                </h3>
              </div>

              <div
                role="tablist"
                aria-label="Filter projects by discipline"
                className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-[#F0F0EC] border border-[#111111]/[0.06]"
              >
                {DISCIPLINE_FILTERS.map((tab) => {
                  const active = discipline === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDiscipline(tab.id)}
                      className={`px-3.5 py-2 rounded-xl font-label text-xs transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111] ${
                        active
                          ? "bg-[#111111] text-white shadow-xs"
                          : "text-[#737373] hover:text-[#111111] hover:bg-white/70"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-unit-lg lg:gap-unit-xl items-stretch">
            {filteredProjects.map((project, index) => {
              const frame = getAsymmetricFrameStyle(index);
              return (
                <article
                  key={project.id}
                  data-work-card
                  className={`${frame.span} flex flex-col will-change-transform`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    data-studio-cursor="Case study"
                    className="group text-left flex flex-col gap-4 h-full rounded-[24px] p-3.5 bg-white border border-[#111111]/[0.07] editorial-shadow-soft transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-[#111111]/15 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111]"
                  >
                    <div
                      data-work-media
                      className={`relative w-full overflow-hidden ${frame.aspect} ${frame.radius} bg-[#EFEFED]`}
                    >
                      <StudioImage
                        src={project.imageUrl}
                        alt={project.imageAlt}
                        figureLabel={project.figureLabel}
                        tone={frame.tone}
                        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#111111] font-label text-xs shadow-sm opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200"
                      >
                        <span>Case study</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#E11D48]" />
                      </span>
                    </div>

                    <div className="px-2 pb-1.5 flex flex-col gap-1.5 flex-1 justify-between">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                          {project.disciplineTag}
                        </span>
                        <span className="font-mono text-mono-sm text-[#737373] tabular-nums">
                          {project.year}
                        </span>
                      </div>
                      <h4 className="font-headline text-headline-md text-[#111111] transition-all duration-200 group-hover:text-[#E11D48] group-hover:translate-x-1">
                        {project.title}
                      </h4>
                      <p className="font-body text-body-md text-[#737373] text-pretty">
                        {project.summary}
                      </p>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>

          {discipline === "all" && PROJECTS.length > 4 && (
            <div className="flex justify-center pt-2">
              <Magnetic strength={0.2}>
                <button
                  type="button"
                  onClick={() => setShowFullArchive((prev) => !prev)}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white border border-[#111111]/12 text-[#111111] font-label text-label-lg editorial-shadow-soft hover:bg-[#111111] hover:text-white hover:border-[#111111] transition-all duration-200 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111111]"
                >
                  <span>
                    {showFullArchive
                      ? "Show featured studies"
                      : `View all ${PROJECTS.length} archive studies`}
                  </span>
                </button>
              </Magnetic>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
