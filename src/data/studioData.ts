export type ProjectDiscipline = 'all' | 'web' | 'brand' | 'motion';

export interface DemoWebsiteProject {
  id: string;
  number: string;
  title: string;
  category: string;
  discipline: Exclude<ProjectDiscipline, 'all'>;
  description: string;
  /** Preview screenshot path inside /src/assets/images/ or /public/ */
  previewImage: string;
  imageAlt: string;
  /** Paste the deployed website URL here when live (e.g. 'https://example.com') */
  liveUrl: string;
  /** Optional external case study URL; leave undefined if not published yet */
  caseStudyUrl?: string;
  deliverables: string[];
  year: string;
  screenTheme:
    | 'editorial'
    | 'spatial'
    | 'kinetic'
    | 'monograph'
    | 'interface'
    | 'typography'
    | 'sculpture'
    | 'film';
}

export interface ProjectItem {
  id: string;
  number: string;
  indexLabel: string;
  category: Exclude<ProjectDiscipline, 'all'>;
  sectorCategory: string;
  disciplineTag: string;
  title: string;
  summary: string;
  year: string;
  imageUrl: string;
  imageAlt: string;
  figureLabel: string;
  liveUrl: string;
  caseStudyUrl?: string;
  deliverables: string[];
  isPlaceholder?: boolean;
  screenTheme:
    | 'editorial'
    | 'spatial'
    | 'kinetic'
    | 'monograph'
    | 'interface'
    | 'typography'
    | 'sculpture'
    | 'film';
}

export function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export interface ServiceItem {
  id: string;
  number: string;
  code: string;
  title: string;
  summary: string;
  keywords: string;
  description: string;
  deliverables: string[];
}

export interface CapabilityRow {
  id: string;
  discipline: string;
  role: string;
  nodePositionClass: string;
  relatedServiceId: string;
  note: string;
}

export interface ProcessStage {
  stage: string;
  label: string;
  title: string;
  description: string;
  artifacts: string[];
}

export const HERO_MEDIA = {
  imageUrl:
    'https://lh3.googleusercontent.com/aida/ALJJyrCKUfs9Z7n9P7-J9pA1FVkwS3A410zlxJ7kUaJsAM2xt98r68GJji2cQNZIGxbJs3PufFVekhEj5NG1bOw9VfFDD4GYhAE9dxzG8z5_1LpHQgh0jiTBnNzhSvqDvY68CBmra_cmBFvNX0WRv5QiWqeBsXqp7CCwxSzn2mdl2ZdVaNbGV8QxwaF_q60wGuPaFA0XOxd7DLVRF0SWZDUeATX9cNoxl86cxHGk_eg9GcmhBUL8e9wYOMvuew',
  imageAlt:
    'Minimalist charred-wood and pale travertine sculptural monolith in warm sunlit gallery',
  caption: 'FIG. 00 — STUDIO FORM',
  year: '[2026]',
};

export const BEYOND_MEDIA = {
  imageUrl:
    'https://lh3.googleusercontent.com/aida/ALJJyrBjPwjlaBOn5dW4eF7Zf1LxISoHyi8xO87e0MZyFXpJ08mGpNwDjzi42N50F3qvq7XVE73PT-fSlO_3AQIqxxe3svC4jLPZ7KYeMzuJRnnPRgm-21QDJNSlLZ4i5UZ2SJslO1RlVnsjpDJiXqAl8nUI39BDEEbDO_JFIci0weGGeNwAVau5pL42MbAUX73E3USYyIr2uSGHQ95hLdOQf1ZLHQa_jhApCAsXu_CyL7EMQioNGAHIeJxt018',
  imageAlt:
    'Abstract 3D sculpture of floating deep navy rings, amber sphere, and off-white stone planes',
  caption: 'FIG. 04 — SPATIAL STUDY',
  badge: '[INTERACTIVE DEPTH]',
};

export const COLLABORATION_MEDIA = {
  imageUrl:
    'https://lh3.googleusercontent.com/aida/ALJJyrAVBE6Un5PgqF9ybrbEEad6rQe24j56ITB2jtbBgxVLjJ3IobTaLIxBcF3NAyHGqAIXfHmftTjj0kjzAPr8d_b6C063pkVs-_563KXaHin7XbQwjo8RL1zkn4v88-dm8r0BclKYDMTxFI562n_L1Q26xp18-1RKJhbuai_A2J9Lhw75heXYAUkPyIZ8VxsDUemlAbGuVJ-zHWeiTghcZC8S5x4wski1HuGnSA2gdYqXRWp4uN0PDg',
  imageAlt:
    'Dark navy architectural blueprints, amber metal caliper, and off-white paper swatches on stone desk',
  caption: 'FIG. 05 — STUDIO CRAFT',
};

/**
 * Editable Selected Work showcase entries (01–06).
 * - Update `title`, `category`, or `description` directly below.
 * - Paste a deployed `https://...` address into `liveUrl` to activate the "View Live Website" link.
 * - Add an optional `caseStudyUrl` if an external case study page exists.
 * - Replace `previewImage` with a new file path in `/src/assets/images/` or `/public/`.
 */
export const DEMO_PROJECTS: DemoWebsiteProject[] = [
  {
    id: 'atelier-real-estate',
    number: '01',
    title: 'ATELIER — Real Estate & Architecture',
    category: 'Real Estate / Luxury Architecture',
    discipline: 'web',
    description:
      'Premium property presentation, architectural imagery, and refined editorial layouts built for calm spatial storytelling.',
    previewImage: '/src/assets/images/atelier_real_estate_preview_1797062244225.jpg',
    imageAlt:
      'ATELIER luxury architectural residence showcase featuring travertine pavilion design and editorial typography',
    liveUrl: '',
    caseStudyUrl: undefined,
    deliverables: [
      'Property Showcase Architecture',
      'Architectural Editorial Grid',
      'Private Viewing Inquiries',
    ],
    year: '2026',
    screenTheme: 'editorial',
  },
  {
    id: 'clinova-healthcare',
    number: '02',
    title: 'CLINOVA — Healthcare & Clinic',
    category: 'Healthcare / Medical',
    discipline: 'web',
    description:
      'Modern clinic website designed around calm clarity, structured appointment booking, and direct patient inquiries.',
    previewImage: '/src/assets/images/clinova_healthcare_preview_1797062244380.jpg',
    imageAlt:
      'CLINOVA medical clinic web experience showing clean patient navigation and appointment scheduling interface',
    liveUrl: '',
    caseStudyUrl: undefined,
    deliverables: [
      'Appointment Booking Flow',
      'Clinical Service Hierarchy',
      'Patient Inquiry System',
    ],
    year: '2026',
    screenTheme: 'interface',
  },
  {
    id: 'the-retreat-hospitality',
    number: '03',
    title: 'THE RETREAT — Resort & Hospitality',
    category: 'Hospitality / Resort',
    discipline: 'brand',
    description:
      'Atmospheric resort experience combining destination photography, suite showcases, and direct booking inquiries.',
    previewImage: '/src/assets/images/retreat_resort_preview_1797062245367.jpg',
    imageAlt:
      'THE RETREAT coastal hospitality website preview with sunlit infinity pool architecture and editorial type',
    liveUrl: '',
    caseStudyUrl: undefined,
    deliverables: [
      'Destination Visual Language',
      'Suite & Sanctuary Showcases',
      'Direct Reservation Inquiries',
    ],
    year: '2026',
    screenTheme: 'spatial',
  },
  {
    id: 'nexora-saas-technology',
    number: '04',
    title: 'NEXORA — SaaS & Technology',
    category: 'SaaS / Technology',
    discipline: 'web',
    description:
      'Modern technology product landing page built around clear feature presentation and conversion-focused design.',
    previewImage: '/src/assets/images/nexora_saas_preview_1797062245841.jpg',
    imageAlt:
      'NEXORA technology platform landing page displaying clean dark product interface and structured telemetry panels',
    liveUrl: '',
    caseStudyUrl: undefined,
    deliverables: [
      'Product Narrative & Positioning',
      'Interactive Feature Presentation',
      'Conversion-Focused Demo Flow',
    ],
    year: '2026',
    screenTheme: 'monograph',
  },
  {
    id: 'noire-fashion-lifestyle',
    number: '05',
    title: 'NOIRÉ — Fashion & Lifestyle',
    category: 'Fashion / E-commerce',
    discipline: 'brand',
    description:
      'Editorial fashion presentation pairing monochrome lookbook photography, product framing, and refined brand storytelling.',
    previewImage: '/src/assets/images/noire_fashion_preview_1797062246343.jpg',
    imageAlt:
      'NOIRÉ luxury fashion e-commerce lookbook featuring tailored editorial silhouette and minimalist garment grid',
    liveUrl: '',
    caseStudyUrl: undefined,
    deliverables: [
      'Editorial Lookbook System',
      'Collection Merchandising Grid',
      'Luxury Brand Storytelling',
    ],
    year: '2026',
    screenTheme: 'typography',
  },
  {
    id: 'fuelhouse-fitness-wellness',
    number: '06',
    title: 'FUELHOUSE — Fitness & Wellness',
    category: 'Fitness / Wellness',
    discipline: 'motion',
    description:
      'High-contrast fitness studio website featuring membership options, structured training programs, and trial inquiries.',
    previewImage: '/src/assets/images/fuelhouse_fitness_preview_1797062246840.jpg',
    imageAlt:
      'FUELHOUSE performance studio web showcase featuring bold kinetic typography and membership overview',
    liveUrl: '',
    caseStudyUrl: undefined,
    deliverables: [
      'Membership & Program Architecture',
      'Kinetic Motion Direction',
      'Studio Trial Inquiry Flow',
    ],
    year: '2026',
    screenTheme: 'kinetic',
  },
];

export const PROJECTS: ProjectItem[] = DEMO_PROJECTS.map((project, _, list) => ({
  id: project.id,
  number: project.number,
  indexLabel: `${project.number} — ${String(list.length).padStart(2, '0')}`,
  category: project.discipline,
  sectorCategory: project.category,
  disciplineTag: project.category,
  title: project.title,
  summary: project.description,
  year: project.year,
  imageUrl: project.previewImage,
  imageAlt: project.imageAlt,
  figureLabel: `FIG. ${project.number} — ${project.title.split(' — ')[0]}`,
  liveUrl: project.liveUrl,
  caseStudyUrl: project.caseStudyUrl,
  deliverables: project.deliverables,
  screenTheme: project.screenTheme,
}));

export const SERVICES: ServiceItem[] = [
  {
    id: 'web-dev',
    number: '01',
    code: '[FOCUS — 01]',
    title: 'Web Development',
    summary:
      'Bespoke front-end engineering, fluid motion choreography, and responsive architecture built for longevity.',
    keywords: 'CODE / MOTION / PERFORMANCE',
    description:
      'Hand-crafted web platforms, interactive portfolios, custom micro-interactions, and clean semantic builds across desktop, tablet, and mobile.',
    deliverables: [
      'React & TypeScript Architecture',
      'Motion & Scroll Choreography',
      'Accessible Interactive Systems',
    ],
  },
  {
    id: 'ui-ux',
    number: '02',
    code: '[FOCUS — 02]',
    title: 'UI/UX Design',
    summary:
      'Human-centered interface systems with editorial clarity, deliberate pacing, and tactile feedback.',
    keywords: 'SYSTEMS / FLOWS / PROTOTYPES',
    description:
      'Information architecture, interactive wireframes, design systems, and high-fidelity digital product interfaces.',
    deliverables: [
      'Design Token Systems',
      'Interactive Prototypes',
      'Editorial Product Interfaces',
    ],
  },
  {
    id: 'graphic-design',
    number: '03',
    code: '[FOCUS — 03]',
    title: 'Graphic Design',
    summary:
      'Print-inspired layouts, typographic posters, editorial publications, and sharp visual artifacts.',
    keywords: 'EDITORIAL / PRINT / CAMPAIGN',
    description:
      'Art direction for campaigns, editorial layouts, custom typography treatments, and physical or digital collateral.',
    deliverables: [
      'Editorial Publications',
      'Campaign Art Direction',
      'Typographic Posters & Print',
    ],
  },
  {
    id: 'branding',
    number: '04',
    code: '[FOCUS — 04]',
    title: 'Branding',
    summary:
      'Distinctive identity systems built to hold character across every medium and scale.',
    keywords: 'IDENTITY / GUIDELINES / VOICE',
    description:
      'Wordmarks, visual languages, color and type systems, and cohesive brand worlds that refuse to blend in.',
    deliverables: [
      'Visual Identity & Wordmarks',
      'Brand Architecture Manuals',
      'Art Direction & Packaging',
    ],
  },
  {
    id: 'video-editing',
    number: '05',
    code: '[FOCUS — 05]',
    title: 'Video Editing',
    summary:
      'Rhythm-driven film editing, color grading, and narrative pacing for brand and creative films.',
    keywords: 'CUT / GRADE / SOUND PACING',
    description:
      'Editorial cuts, title design, motion graphics integration, and atmospheric post-production for digital stories.',
    deliverables: [
      'Narrative & Commercial Cuts',
      'Kinetic Title Sequences',
      'Color Grading & Sound Pacing',
    ],
  },
];

export const CAPABILITY_ROWS: CapabilityRow[] = [
  {
    id: 'cap-branding',
    discipline: 'Branding',
    role: 'SETS VISUAL VOICE',
    nodePositionClass: 'left-1/2',
    relatedServiceId: 'branding',
    note: 'Establishes the foundational mark, proportion system, and tonal posture.',
  },
  {
    id: 'cap-graphic',
    discipline: 'Graphic Design',
    role: 'SHAPES COMPOSITION',
    nodePositionClass: 'left-1/3',
    relatedServiceId: 'graphic-design',
    note: 'Translates identity rules into asymmetric grids, print tension, and hierarchy.',
  },
  {
    id: 'cap-uiux',
    discipline: 'UI/UX Design',
    role: 'STRUCTURES FLOW',
    nodePositionClass: 'left-2/3',
    relatedServiceId: 'ui-ux',
    note: 'Organizes information architecture, states, and intuitive user cadence.',
  },
  {
    id: 'cap-web',
    discipline: 'Web Development',
    role: 'BRINGS IT TO LIFE',
    nodePositionClass: 'left-1/2',
    relatedServiceId: 'web-dev',
    note: 'Builds responsive, tactile interfaces with precision timing and craft.',
  },
  {
    id: 'cap-video',
    discipline: 'Video Editing',
    role: 'PACES EMOTION',
    nodePositionClass: 'left-1/4',
    relatedServiceId: 'video-editing',
    note: 'Weaves rhythm, sound, and kinetic framing into memorable narrative momentum.',
  },
];

export const PROCESS_STAGES: ProcessStage[] = [
  {
    stage: '01',
    label: 'Discover',
    title: '01 — Discover',
    description:
      'We immerse ourselves in your brand, audience, and ambitions—defining the real problem before sketching a single frame.',
    artifacts: ['Stakeholder Workshops', 'Positioning Audit', 'Technical Scope'],
  },
  {
    stage: '02',
    label: 'Concept',
    title: '02 — Concept',
    description:
      'We establish the creative direction, visual language, and architectural narrative that sets the project apart.',
    artifacts: ['Creative Territories', 'Typographic Studies', 'Narrative Architecture'],
  },
  {
    stage: '03',
    label: 'Design',
    title: '03 — Design',
    description:
      'Typography, layout rhythm, motion studies, and interactive systems come together in high-craft detail.',
    artifacts: ['Design System', 'Responsive Layouts', 'Motion Prototypes'],
  },
  {
    stage: '04',
    label: 'Build',
    title: '04 — Build',
    description:
      'Clean, responsive front-end engineering and fluid transitions bring the design system to life across every viewport.',
    artifacts: ['Semantic Front-End', 'Micro-Interactions', 'Accessibility Review'],
  },
  {
    stage: '05',
    label: 'Deliver',
    title: '05 — Deliver',
    description:
      'Thorough QA, performance tuning, and thoughtful handover ensure your digital experience ships with confidence.',
    artifacts: ['Cross-Device QA', 'Performance Tuning', 'Team Handover'],
  },
];
