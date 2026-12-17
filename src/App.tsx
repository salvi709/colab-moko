import { lazy, Suspense, useState } from 'react';
import { Header } from './components/Header';
import { OpeningSection } from './components/OpeningSection';
import { HeroSection } from './components/HeroSection';
import { StudioIntroSection } from './components/StudioIntroSection';
import { SelectedWorkSection } from './components/SelectedWorkSection';
import { PhilosophySection } from './components/PhilosophySection';
import { MokoApproachSection } from './components/MokoApproachSection';
import { ServicesSection } from './components/ServicesSection';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ProcessSection } from './components/ProcessSection';
import { BeyondSection } from './components/BeyondSection';
import { CollaborationSection } from './components/CollaborationSection';
import { ContactSection } from './components/ContactSection';
import { FoundersSection } from './components/FoundersSection';
import { Footer } from './components/Footer';
import type { PlateItem } from './components/MediaLightboxModal';
import { ScrollProgressRule } from './components/StudioMotionPrimitives';
import { StudioCursor } from './components/StudioCursor';
import { HERO_MEDIA, BEYOND_MEDIA, type ProjectItem } from './data/studioData';

const CaseStudyModal = lazy(() =>
  import('./components/CaseStudyModal').then((m) => ({ default: m.CaseStudyModal }))
);
const MediaLightboxModal = lazy(() =>
  import('./components/MediaLightboxModal').then((m) => ({ default: m.MediaLightboxModal }))
);
const MokoAssistant = lazy(() =>
  import('./components/MokoAssistant').then((m) => ({ default: m.MokoAssistant }))
);

export default function App() {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedPlate, setSelectedPlate] = useState<PlateItem | null>(null);
  const [focusedServiceId, setFocusedServiceId] = useState<string | null>(null);
  const [preselectedDiscipline, setPreselectedDiscipline] = useState<string | null>(null);
  const [openComposerSignal, setOpenComposerSignal] = useState(0);

  const scrollToContact = () => {
    const el = document.getElementById('contact');
    if (el) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  const handleStartProject = () => {
    setOpenComposerSignal((prev) => prev + 1);
    scrollToContact();
  };

  const handleEnquireSimilar = (project: ProjectItem) => {
    const disciplineMap: Record<ProjectItem['category'], string> = {
      web: 'Web Development',
      brand: 'Branding',
      motion: 'Video Editing',
    };
    setPreselectedDiscipline(disciplineMap[project.category]);
    setSelectedProject(null);
    setOpenComposerSignal((prev) => prev + 1);
    setTimeout(scrollToContact, 80);
  };

  const handleOpenBriefFromAssistant = (suggestedDiscipline?: string) => {
    if (suggestedDiscipline) {
      setPreselectedDiscipline(suggestedDiscipline);
    }
    setOpenComposerSignal((prev) => prev + 1);
    setTimeout(scrollToContact, 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ScrollProgressRule />
      <StudioCursor />
      <Header onStartProject={handleStartProject} />

      <main id="top" className="flex-1">
        <OpeningSection />

        <HeroSection
          onInspectHeroMedia={() =>
            setSelectedPlate({
              imageUrl: HERO_MEDIA.imageUrl,
              imageAlt: HERO_MEDIA.imageAlt,
              caption: HERO_MEDIA.caption,
              subtitle: 'Charred-wood & travertine spatial monograph study',
            })
          }
        />

        <StudioIntroSection />

        <SelectedWorkSection onSelectProject={setSelectedProject} />

        <PhilosophySection />

        <MokoApproachSection />

        <ServicesSection focusedServiceId={focusedServiceId} />

        <CapabilitiesSection onFocusService={setFocusedServiceId} />

        <ProcessSection />

        <BeyondSection
          onInspectSpatialStudy={() =>
            setSelectedPlate({
              imageUrl: BEYOND_MEDIA.imageUrl,
              imageAlt: BEYOND_MEDIA.imageAlt,
              caption: BEYOND_MEDIA.caption,
              subtitle: 'Floating navy rings, amber sphere & stone planes',
            })
          }
        />

        <CollaborationSection />

        <ContactSection
          preselectedDiscipline={preselectedDiscipline}
          openComposerSignal={openComposerSignal}
        />

        <FoundersSection />
      </main>

      <Footer />

      <Suspense fallback={null}>
        {selectedProject && (
          <CaseStudyModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
            onEnquireSimilar={handleEnquireSimilar}
          />
        )}

        {selectedPlate && (
          <MediaLightboxModal
            plate={selectedPlate}
            onClose={() => setSelectedPlate(null)}
          />
        )}

        <MokoAssistant onOpenProjectBrief={handleOpenBriefFromAssistant} />
      </Suspense>
    </div>
  );
}
