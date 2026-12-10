import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  PROJECTS,
  type ProjectDiscipline,
  type ProjectItem,
} from "../data/studioData";
import { StudioImage } from "./StudioImage";
import { Magnetic } from "./Magnetic";
import { FloatingStudioMarker } from "./StudioMotionPrimitives";
import { ArcGallery, type ArcItem } from "./ui/arc-gallery";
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

function getStageTone(index: number): "dark" | "rose" | "teal" | "warm" {
  const tones: Array<"dark" | "rose" | "teal" | "warm"> = ["dark", "rose", "teal", "dark"];
  return tones[index % tones.length];
}

export function SelectedWorkSection({ onSelectProject }: SelectedWorkSectionProps) {
  const [discipline, setDiscipline] = useState<ProjectDiscipline>("all");
  const [showFullArchive, setShowFullArchive] = useState(false);

  // Horizontal scroll-scrub stage refs
  const pinStageRef = useRef<HTMLDivElement>(null);
  const arcProgressRef = useRef(0);
  const arcWakeRef = useRef<(() => void) | null>(null);
  const travelDistanceRef = useRef(2800);
  const bgTypeTrackRef = useRef<HTMLDivElement>(null);
  const labelTrackRef = useRef<HTMLDivElement>(null);
  const geoRingRef = useRef<HTMLDivElement>(null);
  const geoCrossRef = useRef<HTMLDivElement>(null);
  const geoLineRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const counterIndexRef = useRef<HTMLSpanElement>(null);
  const statusCueRef = useRef<HTMLSpanElement>(null);
  const refreshTimerRef = useRef<number | null>(null);

  // Archive grid refs
  const archiveSectionRef = useRef<HTMLDivElement>(null);
  const ribbonTrackRef = useRef<HTMLDivElement>(null);
  const indexHeaderRef = useRef<HTMLDivElement>(null);

  const arcItems: ArcItem[] = useMemo(
    () =>
      PROJECTS.map((project, index) => ({
        image: project.imageUrl,
        title: `${String(index + 1).padStart(2, "0")} · ${project.title}`,
        caption: `${project.disciplineTag} — ${project.summary}`,
        href: `#work-${project.id}`,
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

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      ScrollTrigger.refresh();
    }, 100);
  }, []);

  const handleArcMetricsChange = useCallback(
    (travelPx: number) => {
      if (travelPx > 0) {
        travelDistanceRef.current = Math.round(travelPx);
        scheduleRefresh();
      }
    },
    [scheduleRefresh],
  );

  // Pinned horizontal scroll-scrub choreography driving WebGL 3D ArcGallery + parallax accents
  useEffect(() => {
    const pinStage = pinStageRef.current;
    if (!pinStage) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const getTravelDistance = () => Math.max(1200, travelDistanceRef.current);

        let lastActiveIdx = -1;
        let lastCompleted = false;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pinStage,
            start: "top top",
            end: () => `+=${Math.max(800, Math.round(getTravelDistance() * 1.05))}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.65,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const progress = self.progress;
              arcProgressRef.current = progress;
              arcWakeRef.current?.();

              const idx = Math.min(
                PROJECTS.length - 1,
                Math.max(0, Math.round(progress * (PROJECTS.length - 1))),
              );

              if (idx !== lastActiveIdx && counterIndexRef.current) {
                lastActiveIdx = idx;
                counterIndexRef.current.textContent = String(idx + 1).padStart(2, "0");
              }

              const completed = progress >= 0.96;
              if (completed !== lastCompleted && statusCueRef.current) {
                lastCompleted = completed;
                statusCueRef.current.textContent = completed
                  ? "Sequence complete · Continue scrolling ↓"
                  : "Scroll to explore studies";
                statusCueRef.current.classList.toggle("text-[#5EEAD4]", completed);
                statusCueRef.current.classList.toggle("text-[#A3A3A0]", !completed);
              }
            },
          },
        });

        // Progress bar scaleX transform (zero React re-renders)
        if (progressBarRef.current) {
          tl.fromTo(
            progressBarRef.current,
            { scaleX: 1 / PROJECTS.length },
            { scaleX: 1, ease: "none" },
            0,
          );
        }

        // Oversized background typography moving at a distinct parallax speed
        if (bgTypeTrackRef.current) {
          tl.to(
            bgTypeTrackRef.current,
            {
              x: () => -Math.max(240, getTravelDistance() * 0.34),
              ease: "none",
            },
            0,
          );
        }

        // Upper floating editorial labels rail
        if (labelTrackRef.current) {
          tl.to(
            labelTrackRef.current,
            {
              x: () => -Math.max(180, getTravelDistance() * 0.22),
              ease: "none",
            },
            0,
          );
        }

        // Subtle geometric accents responding to scroll progress
        if (geoRingRef.current) {
          tl.to(
            geoRingRef.current,
            {
              rotation: 240,
              x: -90,
              ease: "none",
            },
            0,
          );
        }

        if (geoCrossRef.current) {
          tl.to(
            geoCrossRef.current,
            {
              rotation: -135,
              x: 64,
              ease: "none",
            },
            0,
          );
        }

        if (geoLineRef.current) {
          tl.fromTo(
            geoLineRef.current,
            { scaleX: 0.25 },
            { scaleX: 1, ease: "none" },
            0,
          );
        }
      }, pinStage);

      void document.fonts.ready.then(() => scheduleRefresh());

      return () => {
        ctx.revert();
      };
    });

    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      mm.revert();
    };
  }, [scheduleRefresh]);

  // Archive grid animations below the showcase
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

    scheduleRefresh();
    return () => mm.revert();
  }, [discipline, showFullArchive, scheduleRefresh]);

  return (
    <section id="work" className="relative overflow-x-clip">
      {/* Pinned Horizontal Scroll-Scrub Showcase */}
      <div
        ref={pinStageRef}
        data-surface-tone="dark"
        className="relative bg-[#000000] text-[#FAFAF9] md:h-[100svh] md:min-h-[640px] motion-reduce:h-auto motion-reduce:min-h-0 flex flex-col justify-between overflow-hidden"
      >
        {/* Subtle ambient studio lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(50% 45% at 85% 20%, rgba(225, 29, 72, 0.08), transparent 70%), radial-gradient(45% 45% at 15% 80%, rgba(15, 118, 110, 0.09), transparent 72%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#000000] to-transparent z-[1]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#000000] to-transparent z-[1]"
        />

        {/* Oversized background typography moving horizontally at slower parallax */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:flex items-center absolute inset-0 z-[1] overflow-hidden select-none"
        >
          <div
            ref={bgTypeTrackRef}
            className="flex items-center gap-16 whitespace-nowrap font-display font-bold text-[clamp(5.5rem,11.5vw,10rem)] leading-none tracking-[-0.04em] uppercase text-[#FAFAF9]/[0.035] will-change-transform pl-[6vw]"
          >
            <span>SELECTED WORK</span>
            <span className="text-[#E11D48]/[0.08]">/</span>
            <span>CREATIVE EXPERIMENTS</span>
            <span className="text-[#0F766E]/[0.10]">/</span>
            <span>MOKO ARCHIVE</span>
            <span className="text-[#E11D48]/[0.08]">/</span>
            <span>2026</span>
          </div>
        </div>

        {/* Floating minimal geometric accents */}
        <div
          ref={geoRingRef}
          aria-hidden="true"
          className="pointer-events-none hidden md:flex items-center justify-center absolute top-28 right-12 lg:right-20 w-16 h-16 rounded-full border border-white/[0.12] z-[2] will-change-transform"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48] -translate-y-8" />
          <span className="w-2 h-px bg-white/30" />
        </div>

        <div
          ref={geoCrossRef}
          aria-hidden="true"
          className="pointer-events-none hidden md:flex items-center justify-center absolute bottom-20 left-10 lg:left-16 w-8 h-8 z-[2] will-change-transform"
        >
          <span className="absolute w-full h-px bg-white/25" />
          <span className="absolute h-full w-px bg-[#0F766E]/60" />
        </div>

        {/* Fixed Top Header inside Pinned Stage */}
        <div className="relative z-10 w-full max-w-[1448px] mx-auto px-5 pt-24 md:px-8 md:pt-24 shrink-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-3">
                <span className="font-mono text-mono-sm text-[#FB7185] uppercase tracking-[0.18em]">
                  02 — Selected Work
                </span>
                <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-[#737373]">
                  · Creative Archive
                </span>
              </div>
              <h2 className="font-headline text-[clamp(1.85rem,3.6vw,2.65rem)] leading-[1.08] font-medium tracking-[-0.025em] text-[#FAFAF9]">
                Selected Work.{" "}
                <span className="hidden md:inline motion-reduce:hidden text-[#A3A3A0]">
                  Scroll to Explore.
                </span>
                <span className="md:hidden motion-reduce:inline text-[#A3A3A0]">
                  Curated Studies.
                </span>
              </h2>
            </div>

            {/* Subtle floating editorial annotation rail */}
            <div className="hidden lg:block overflow-hidden max-w-md border-l border-white/10 pl-4">
              <div
                ref={labelTrackRef}
                className="flex items-center gap-5 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.18em] text-[#737373] will-change-transform"
              >
                <span className="text-[#FAFAF9]/80">Selected Work</span>
                <span className="text-[#E11D48]">·</span>
                <span>Creative Experiments</span>
                <span className="text-[#0F766E]">·</span>
                <span>Web &amp; UI/UX</span>
                <span className="text-[#E11D48]">·</span>
                <span>Brand Identity</span>
                <span className="text-[#0F766E]">·</span>
                <span>Kinetic Film</span>
              </div>
            </div>
          </div>
        </div>

        {/* WebGL 3D Scroll-Scrubbed ArcGallery (Desktop & Tablet) */}
        <div className="hidden md:flex motion-reduce:hidden flex-1 min-h-0 relative z-10 flex-col w-full">
          <ArcGallery
            items={arcItems}
            scrollControlled={true}
            loop={false}
            curve={1}
            split={1}
            parallax={1}
            ratio={1.48}
            accent="#FAFAF9"
            ink="rgba(250,250,249,0.72)"
            titleWeight={500}
            captionWeight={400}
            externalProgressRef={arcProgressRef}
            wakeRef={arcWakeRef}
            onMetricsChange={handleArcMetricsChange}
            onSelectItem={(_, index) => {
              const project = PROJECTS[index];
              if (project) onSelectProject(project);
            }}
            className="flex-1 min-h-0 flex flex-col"
            viewportClassName="relative flex-1 min-h-0 overflow-hidden select-none"
            cursor={
              <div className="w-16 h-16 rounded-full bg-[#E11D48] text-white font-label text-xs font-semibold flex items-center justify-center shadow-[0_14px_30px_-10px_rgba(225,29,72,0.7)]">
                View
              </div>
            }
          />
        </div>

        {/* Mobile (<768px) & Reduced-Motion Static Fallback Grid */}
        <div className="relative z-10 grid grid-cols-1 md:hidden motion-reduce:grid md:motion-reduce:grid-cols-2 gap-8 px-5 py-8 motion-reduce:px-8 motion-reduce:py-10">
          {PROJECTS.map((project, index) => (
            <article key={project.id} className="w-full">
              <button
                type="button"
                onClick={() => onSelectProject(project)}
                data-studio-cursor="Case study"
                className="group w-full text-left flex flex-col gap-3.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48]"
              >
                <div className="flex items-center justify-between gap-3 px-0.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FB7185] tabular-nums">
                      PROJECT {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-white/20" aria-hidden="true">
                      /
                    </span>
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#5EEAD4]">
                      {project.disciplineTag}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#737373] tabular-nums">
                    {project.year}
                  </span>
                </div>

                <div className="relative w-full aspect-[16/10] overflow-hidden rounded-[22px] bg-[#121212] border border-white/[0.09] transition-colors duration-300 group-hover:border-white/25">
                  <StudioImage
                    src={project.imageUrl}
                    alt={project.imageAlt}
                    figureLabel={project.figureLabel}
                    tone={getStageTone(index)}
                    onLoad={scheduleRefresh}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-40 group-hover:opacity-80 transition-opacity duration-300"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#E11D48] text-white font-label text-xs font-semibold shadow-[0_14px_30px_-10px_rgba(0,0,0,0.8)] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200"
                  >
                    <span>View</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 pt-0.5 px-0.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-headline text-xl sm:text-2xl font-medium tracking-[-0.015em] text-[#FAFAF9] transition-all duration-200 group-hover:text-[#FB7185] group-hover:translate-x-1">
                      {project.title}
                    </h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373] shrink-0">
                      {project.indexLabel}
                    </span>
                  </div>
                  <p className="font-body text-sm text-[#A3A3A0] leading-relaxed line-clamp-2 text-pretty">
                    {project.summary}
                  </p>
                </div>
              </button>
            </article>
          ))}
        </div>

        {/* Bottom Progress & Sequence Bar inside Pinned Stage */}
        <div className="relative z-10 hidden md:block motion-reduce:hidden w-full max-w-[1448px] mx-auto px-5 pb-6 md:px-8 shrink-0">
          <div className="relative flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-3.5">
            <div
              ref={geoLineRef}
              aria-hidden="true"
              className="pointer-events-none absolute -top-px left-0 h-px w-28 bg-[#0F766E] origin-left will-change-transform"
            />
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A3A3A0] tabular-nums">
                <span ref={counterIndexRef}>01</span> /{" "}
                {String(PROJECTS.length).padStart(2, "0")}
              </span>
              <div className="h-[2px] w-32 sm:w-48 overflow-hidden rounded-full bg-white/15">
                <div
                  ref={progressBarRef}
                  className="h-full w-full rounded-full bg-[#E11D48] origin-left will-change-transform"
                  style={{ transform: `scaleX(${1 / PROJECTS.length})` }}
                />
              </div>
            </div>

            <span
              ref={statusCueRef}
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A3A3A0] transition-colors duration-200"
            >
              Scroll to explore studies
            </span>
          </div>
        </div>
      </div>

      {/* Expressive Asymmetric Archive Grid */}
      <div
        ref={archiveSectionRef}
        data-surface-tone="light"
        className="relative bg-[#FAFAF9] pt-[clamp(360px,40vw,540px)] pb-[clamp(380px,42vw,560px)]"
      >
        {/* Expanded seamless monochromatic Black (#000000) -> White (#FAFAF9) gradient spanning the top boundary */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[clamp(360px,40vw,540px)]"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, #000000 0%, #040404 6%, #0B0B0B 13%, #151515 20%, #222222 27%, #323232 35%, #454545 43%, #5B5B5B 51%, #737373 59%, #8C8C8C 67%, #A6A6A6 74%, #BEBEBD 81%, #D4D4D3 87%, #E6E6E5 92%, #F3F3F2 96%, #FAFAF9 100%)",
          }}
        >
          {/* Upper dark half marker so fixed navbar stays black glass until background lightens */}
          <div
            data-surface-tone="dark"
            className="absolute inset-x-0 top-0 h-[54%]"
          />

          {/* Creative Studio Interlude resting naturally inside the upper dark dissolve */}
          <div className="relative max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl pt-12 sm:pt-16 md:pt-20 flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#5EEAD4]">
                [ INTERLUDE · SHADOW TO PAPER ]
              </span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-[#A3A3A3]">
                TYPOGRAPHY · PROPORTION · CRAFT
              </span>
            </div>
            <p className="font-headline text-lg sm:text-2xl md:text-[1.75rem] leading-[1.32] text-[#FAFAF9]/90 max-w-2xl text-balance">
              Every study begins in{" "}
              <span
                style={{ fontFamily: "var(--font-editorial-serif)" }}
                className="italic font-semibold text-[#FB7185] text-[1.08em]"
              >
                quiet contrast
              </span>
              —where form is stripped to intent—before stepping onto warm studio paper.
            </p>
          </div>
        </div>

        {/* Expanded seamless monochromatic White (#FAFAF9) -> Black (#000000) gradient dissolving into Philosophy */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[clamp(340px,38vw,500px)] flex flex-col justify-end"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, #FAFAF9 0%, #F3F3F2 4%, #E6E6E5 8%, #D4D4D3 13%, #BEBEBD 19%, #A6A6A6 26%, #8C8C8C 33%, #737373 41%, #5B5B5B 49%, #454545 57%, #323232 65%, #222222 73%, #151515 80%, #0B0B0B 87%, #040404 94%, #000000 100%)",
          }}
        >
          {/* Lower dark half marker so fixed navbar returns to black glass as darkness settles */}
          <div
            data-surface-tone="dark"
            className="absolute inset-x-0 bottom-0 h-[52%]"
          />

          {/* Creative Studio Threshold resting naturally inside the lower dark dissolve */}
          <div className="relative max-w-[1440px] w-full mx-auto px-unit-lg lg:px-unit-2xl pb-10 sm:pb-14 md:pb-16 flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#FB7185]">
                [ THRESHOLD · BEYOND THE SURFACE ]
              </span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-[#A3A3A3]">
                INTENT · CLARITY · LONGEVITY
              </span>
            </div>
            <p className="font-headline text-lg sm:text-2xl md:text-[1.75rem] leading-[1.32] text-[#FAFAF9]/90 max-w-2xl text-balance">
              When ornament falls away,{" "}
              <span
                style={{ fontFamily: "var(--font-editorial-serif)" }}
                className="italic font-semibold text-[#5EEAD4] text-[1.08em]"
              >
                only conviction
              </span>{" "}
              remains—the quiet architecture behind every frame we build.
            </p>
          </div>
        </div>

        {/* Scroll-scrubbed editorial divider ribbon resting cleanly as the surface settles into #FAFAF9 */}
        <div
          aria-hidden="true"
          className="relative z-10 overflow-hidden border-y border-[#111111]/[0.08] bg-transparent py-3.5 mb-section-gap"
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

        <div className="relative z-10 max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl flex flex-col gap-unit-xl">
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
                        onLoad={scheduleRefresh}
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
