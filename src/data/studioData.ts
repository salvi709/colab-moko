export type ProjectDiscipline = 'all' | 'web' | 'brand' | 'motion';

export interface ProjectItem {
  id: string;
  indexLabel: string;
  category: Exclude<ProjectDiscipline, 'all'>;
  disciplineTag: string;
  title: string;
  summary: string;
  year: string;
  imageUrl: string;
  imageAlt: string;
  figureLabel: string;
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

export const PROJECTS: ProjectItem[] = [
  {
    id: 'editorial-platform',
    indexLabel: '01 — 08',
    category: 'web',
    disciplineTag: 'WEB DEVELOPMENT · UI/UX',
    title: 'Editorial Platform',
    summary:
      'Custom interactive reading architecture, asymmetric grid system, and bespoke typographic hierarchy.',
    year: '2026',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCk4s9hVIhuTeph5BeXFe-V4_iuhqI0cCuvbdqh5i4Tfukhj7lFSDgmO_dt7_074WHH1SQB8kmyWc3DWquzlNF7FutOzCcUmxf5BfjjM_7gmEvRVm1Y_eAIg9qivAVza3j8oTjY7CujoAbVyjl0x_quTmDRua9bBwRY-pwdqi4_nOX8j6wu65Gpm0qkD8qezsDE872labW5A3LLkSBbNo9qIo4B_8Sr5DuXdUOWNjCL5axG6TJFF0k_ClTZ',
    imageAlt:
      'Editorial paper specimens and architectural ruler on alabaster drafting table',
    figureLabel: 'FIG. 01 — EDITORIAL PLATFORM',
    deliverables: [
      'Interactive Reading Architecture',
      'Asymmetric Grid System',
      'Bespoke Typographic Hierarchy',
    ],
    screenTheme: 'editorial',
  },
  {
    id: 'spatial-identity',
    indexLabel: '02 — 08',
    category: 'brand',
    disciplineTag: 'BRANDING · GRAPHIC DESIGN',
    title: 'Spatial Identity',
    summary:
      'Complete visual identity, print monograph system, and spatial exhibition direction.',
    year: '2026',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAZ5zm5QURq8FbrzD5I8ZLc_gxJcPqkPJdf1EJHVrQ-s321BVLjFIQt8Hot239EyUDk9BDGDbusIM_ALW_43-zUawWaJeZb9DHWZl5Ql0-XHSTDTo44BB-5kySSIuSZFEYKA83vjO8kItLk725q8r17tVwGFpUuh8NiBTjXQWa37znBMIeAGLKKjnAcryfka-JqqDtVNxi3XjO_3K4up6wShtcU0OsRO-nM3cCCZkMeBji3tJwWu3fEiA',
    imageAlt:
      'Minimalist spatial light installation in charcoal concrete gallery',
    figureLabel: 'FIG. 02 — SPATIAL IDENTITY',
    deliverables: [
      'Visual Identity System',
      'Print Monograph Layout',
      'Spatial Exhibition Direction',
    ],
    screenTheme: 'spatial',
  },
  {
    id: 'kinetic-film',
    indexLabel: '03 — 08',
    category: 'motion',
    disciplineTag: 'VIDEO EDITING · MOTION',
    title: 'Kinetic Film',
    summary:
      'Editorial film cut, sound-paced narrative, and kinetic title sequence.',
    year: '2026',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCFUWNSS9mAt0bT_D3o-e19mMsUOysIVzcjVdVXuCDNjkuFvaEFk60RRJk6x-0AleBTI_ZsEkH9tGUT3A-StEncG86eD7Kfqzvf0PB30Cb6Eqxuc8A7sfZ7BXjUNBhsawD_nJj3e1RVrkvd44AovlOgRvpj6Xr9gDAHKOjX7igfpmGtbbM1gXBItHEv5T-6VFlY6wKb2g50E7KCEPWsKDeA-2DSK38IIO0aS3yvUDDo9K8Mq0X7B60H',
    imageAlt:
      'Optical glass blocks refracting warm amber light on matte stone plinth',
    figureLabel: 'FIG. 03 — KINETIC FILM',
    deliverables: [
      'Editorial Film Cut',
      'Sound-Paced Narrative',
      'Kinetic Title Sequence',
    ],
    screenTheme: 'kinetic',
  },
  {
    id: 'placeholder-04',
    indexLabel: '04 — 08',
    category: 'web',
    disciplineTag: 'WEB DEVELOPMENT · PLACEHOLDER',
    title: 'Project 04 [Placeholder]',
    summary:
      'Editable archive slot ready for an upcoming web development and interactive front-end commission.',
    year: '2026',
    imageUrl: HERO_MEDIA.imageUrl,
    imageAlt:
      'Minimalist charred-wood and pale travertine sculptural monolith in warm sunlit gallery',
    figureLabel: 'FIG. 04 — ARCHIVE PLACEHOLDER',
    deliverables: [
      'Front-End Architecture [Placeholder]',
      'Motion Choreography [Placeholder]',
      'Responsive Build [Placeholder]',
    ],
    isPlaceholder: true,
    screenTheme: 'sculpture',
  },
  {
    id: 'placeholder-05',
    indexLabel: '05 — 08',
    category: 'brand',
    disciplineTag: 'GRAPHIC DESIGN · PLACEHOLDER',
    title: 'Project 05 [Placeholder]',
    summary:
      'Editable archive slot reserved for print monograph, campaign direction, and typographic poster work.',
    year: '2026',
    imageUrl: COLLABORATION_MEDIA.imageUrl,
    imageAlt:
      'Dark navy architectural blueprints, amber metal caliper, and off-white paper swatches on stone desk',
    figureLabel: 'FIG. 05 — ARCHIVE PLACEHOLDER',
    deliverables: [
      'Editorial Layout [Placeholder]',
      'Campaign Collateral [Placeholder]',
      'Typographic System [Placeholder]',
    ],
    isPlaceholder: true,
    screenTheme: 'monograph',
  },
  {
    id: 'placeholder-06',
    indexLabel: '06 — 08',
    category: 'web',
    disciplineTag: 'UI/UX DESIGN · PLACEHOLDER',
    title: 'Project 06 [Placeholder]',
    summary:
      'Editable archive slot reserved for design system, wireframing, and digital interface engineering.',
    year: '2026',
    imageUrl: BEYOND_MEDIA.imageUrl,
    imageAlt:
      'Abstract 3D sculpture of floating deep navy rings, amber sphere, and off-white stone planes',
    figureLabel: 'FIG. 06 — ARCHIVE PLACEHOLDER',
    deliverables: [
      'Design System Tokens [Placeholder]',
      'Interactive Prototypes [Placeholder]',
      'Interface Flows [Placeholder]',
    ],
    isPlaceholder: true,
    screenTheme: 'interface',
  },
  {
    id: 'placeholder-07',
    indexLabel: '07 — 08',
    category: 'brand',
    disciplineTag: 'BRANDING · PLACEHOLDER',
    title: 'Project 07 [Placeholder]',
    summary:
      'Editable archive slot reserved for wordmark craft, visual guidelines, and brand architecture.',
    year: '2026',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAZ5zm5QURq8FbrzD5I8ZLc_gxJcPqkPJdf1EJHVrQ-s321BVLjFIQt8Hot239EyUDk9BDGDbusIM_ALW_43-zUawWaJeZb9DHWZl5Ql0-XHSTDTo44BB-5kySSIuSZFEYKA83vjO8kItLk725q8r17tVwGFpUuh8NiBTjXQWa37znBMIeAGLKKjnAcryfka-JqqDtVNxi3XjO_3K4up6wShtcU0OsRO-nM3cCCZkMeBji3tJwWu3fEiA',
    imageAlt:
      'Minimalist spatial light installation in charcoal concrete gallery',
    figureLabel: 'FIG. 07 — ARCHIVE PLACEHOLDER',
    deliverables: [
      'Wordmark & Identity [Placeholder]',
      'Brand Guidelines [Placeholder]',
      'Art Direction [Placeholder]',
    ],
    isPlaceholder: true,
    screenTheme: 'typography',
  },
  {
    id: 'placeholder-08',
    indexLabel: '08 — 08',
    category: 'motion',
    disciplineTag: 'VIDEO EDITING · PLACEHOLDER',
    title: 'Project 08 [Placeholder]',
    summary:
      'Editable archive slot reserved for narrative film editing, color grading, and sound-paced cuts.',
    year: '2026',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCFUWNSS9mAt0bT_D3o-e19mMsUOysIVzcjVdVXuCDNjkuFvaEFk60RRJk6x-0AleBTI_ZsEkH9tGUT3A-StEncG86eD7Kfqzvf0PB30Cb6Eqxuc8A7sfZ7BXjUNBhsawD_nJj3e1RVrkvd44AovlOgRvpj6Xr9gDAHKOjX7igfpmGtbbM1gXBItHEv5T-6VFlY6wKb2g50E7KCEPWsKDeA-2DSK38IIO0aS3yvUDDo9K8Mq0X7B60H',
    imageAlt:
      'Optical glass blocks refracting warm amber light on matte stone plinth',
    figureLabel: 'FIG. 08 — ARCHIVE PLACEHOLDER',
    deliverables: [
      'Narrative Cut [Placeholder]',
      'Color Grade [Placeholder]',
      'Motion Graphics [Placeholder]',
    ],
    isPlaceholder: true,
    screenTheme: 'film',
  },
];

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
