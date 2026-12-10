import Elias, { type EliasBook, type EliasTheme } from './ui/elias-author-hero';

/**
 * Generates high-contrast monochrome editorial cut-out portraits (1072x1336 ratio)
 * so both the base cut-out layer and the SVG duotone spotlight filter render crisply
 * with zero external network dependencies.
 */
function buildEditorialPortrait(variant: 'one' | 'two'): string {
  const isOne = variant === 'one';

  const svg = isOne
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1072 1336" width="1072" height="1336">
  <defs>
    <linearGradient id="coat1" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#2c2c2c"/>
      <stop offset="48%" stop-color="#191919"/>
      <stop offset="100%" stop-color="#0d0d0d"/>
    </linearGradient>
    <linearGradient id="lapel1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5a5a5a"/>
      <stop offset="100%" stop-color="#262626"/>
    </linearGradient>
    <linearGradient id="skin1" x1="0.2" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#d8d8d8"/>
      <stop offset="65%" stop-color="#a8a8a8"/>
      <stop offset="100%" stop-color="#6e6e6e"/>
    </linearGradient>
    <linearGradient id="shirt1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f2f2f2"/>
      <stop offset="100%" stop-color="#b8b8b8"/>
    </linearGradient>
  </defs>
  <!-- Coat shoulders & torso -->
  <path d="M52 1336 C68 1060 120 825 268 725 L398 670 L674 670 L812 732 C956 832 1006 1068 1022 1336 Z" fill="url(#coat1)"/>
  <!-- Coat folds & structured tailoring -->
  <path d="M235 760 C272 955 292 1140 296 1336 L342 1336 C334 1130 318 930 278 732 Z" fill="#101010" opacity="0.65"/>
  <path d="M845 768 C808 960 788 1142 782 1336 L736 1336 C746 1132 762 935 798 738 Z" fill="#3a3a3a" opacity="0.45"/>
  <!-- Inner knit / collar -->
  <path d="M396 672 L536 990 L676 672 L614 644 L458 644 Z" fill="url(#shirt1)"/>
  <!-- Lapels -->
  <path d="M398 670 L306 780 L382 878 L352 930 L512 1030 L536 990 Z" fill="url(#lapel1)"/>
  <path d="M674 670 L768 784 L692 882 L722 934 L562 1030 L536 990 Z" fill="#2f2f2f"/>
  <!-- Neck -->
  <path d="M448 530 C452 605 446 658 430 688 L536 742 L642 688 C624 655 620 605 624 530 Z" fill="#8b8b8b"/>
  <path d="M454 548 C488 600 568 608 622 574 L624 530 L454 530 Z" fill="#5b5b5b" opacity="0.65"/>
  <!-- Ears -->
  <ellipse cx="386" cy="408" rx="22" ry="44" fill="#9c9c9c"/>
  <ellipse cx="688" cy="408" rx="22" ry="44" fill="#848484"/>
  <!-- Head & jawline -->
  <path d="M388 330 C388 205 454 152 538 152 C624 152 686 205 686 330 C686 462 632 586 538 594 C446 586 388 462 388 330 Z" fill="url(#skin1)"/>
  <!-- Subtle cheekbone & brow shadow -->
  <path d="M538 152 C624 152 686 205 686 330 C686 462 632 586 538 594 C575 520 598 432 598 340 C598 242 576 184 538 152 Z" fill="#7c7c7c" opacity="0.32"/>
  <!-- Architectural hair -->
  <path d="M376 348 C362 246 402 128 536 116 C658 106 718 198 698 344 C686 284 656 238 596 226 C512 208 424 238 376 348 Z" fill="#181818"/>
  <path d="M406 232 C464 176 574 172 646 218 C610 198 518 198 406 232 Z" fill="#464646" opacity="0.6"/>
  <!-- Minimalist round glasses -->
  <g fill="none" stroke="#181818" stroke-width="9" stroke-linecap="round">
    <circle cx="476" cy="368" r="46"/>
    <circle cx="600" cy="368" r="46"/>
    <path d="M522 365 C532 356 544 356 554 365"/>
    <path d="M392 356 L430 364"/>
    <path d="M646 364 L684 356"/>
  </g>
  <!-- Facial planes: nose bridge, brows, mouth -->
  <path d="M438 312 Q476 300 508 312" fill="none" stroke="#222" stroke-width="8" stroke-linecap="round"/>
  <path d="M566 312 Q600 300 638 312" fill="none" stroke="#222" stroke-width="8" stroke-linecap="round"/>
  <path d="M538 352 L532 436 L552 442" fill="none" stroke="#5c5c5c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M498 492 Q538 504 578 490" fill="none" stroke="#444" stroke-width="7" stroke-linecap="round"/>
</svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1072 1336" width="1072" height="1336">
  <defs>
    <linearGradient id="coat2" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="#383838"/>
      <stop offset="52%" stop-color="#1e1e1e"/>
      <stop offset="100%" stop-color="#101010"/>
    </linearGradient>
    <linearGradient id="skin2" x1="0.25" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#e4e4e4"/>
      <stop offset="68%" stop-color="#b4b4b4"/>
      <stop offset="100%" stop-color="#767676"/>
    </linearGradient>
    <linearGradient id="turtleneck2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2b2b2b"/>
      <stop offset="100%" stop-color="#141414"/>
    </linearGradient>
  </defs>
  <!-- Structured blazer & shoulders -->
  <path d="M74 1336 C92 1068 136 842 276 742 L408 686 L664 686 L804 748 C938 846 984 1074 1000 1336 Z" fill="url(#coat2)"/>
  <!-- Architectural lapel lines -->
  <path d="M418 686 L342 820 L488 1060 L536 1016 Z" fill="#4f4f4f" opacity="0.72"/>
  <path d="M654 686 L732 820 L584 1060 L536 1016 Z" fill="#2b2b2b" opacity="0.85"/>
  <!-- High collar / turtleneck -->
  <path d="M446 610 C456 592 616 592 626 610 L656 720 L536 980 L416 720 Z" fill="url(#turtleneck2)"/>
  <!-- Neck -->
  <path d="M462 520 L460 618 L612 618 L610 520 Z" fill="#9c9c9c"/>
  <path d="M462 530 C504 590 578 588 612 552 L612 520 L462 520 Z" fill="#686868" opacity="0.6"/>
  <!-- Back hair volume -->
  <path d="M358 360 C346 218 416 128 536 128 C656 128 726 218 714 360 L728 608 C692 642 666 648 632 642 L632 450 L440 450 L440 642 C406 648 380 642 344 608 Z" fill="#171717"/>
  <!-- Ears -->
  <ellipse cx="394" cy="404" rx="18" ry="38" fill="#a8a8a8"/>
  <ellipse cx="678" cy="404" rx="18" ry="38" fill="#8f8f8f"/>
  <!-- Face -->
  <path d="M402 332 C402 214 460 162 536 162 C614 162 670 214 670 332 C670 452 620 572 536 580 C452 572 402 452 402 332 Z" fill="url(#skin2)"/>
  <!-- Cheek light/shadow -->
  <path d="M536 162 C614 162 670 214 670 332 C670 452 620 572 536 580 C574 510 594 424 594 338 C594 244 574 192 536 162 Z" fill="#808080" opacity="0.28"/>
  <!-- Sleek parted hair foreground -->
  <path d="M388 354 C382 222 442 138 538 138 C638 138 692 222 686 354 C670 278 632 228 564 210 C512 248 432 272 388 354 Z" fill="#202020"/>
  <path d="M428 214 C484 176 566 178 618 216" fill="none" stroke="#525252" stroke-width="10" stroke-linecap="round" opacity="0.55"/>
  <!-- Angular editorial eyewear -->
  <g fill="none" stroke="#181818" stroke-width="7.5" stroke-linejoin="round">
    <rect x="434" y="330" width="84" height="58" rx="12"/>
    <rect x="554" y="330" width="84" height="58" rx="12"/>
    <path d="M518 352 L554 352"/>
  </g>
  <!-- Brows, nose, mouth -->
  <path d="M440 310 Q478 298 512 310" fill="none" stroke="#222" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M560 310 Q594 298 632 310" fill="none" stroke="#222" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M536 350 L530 428 L548 434" fill="none" stroke="#626262" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M500 482 Q536 498 572 482" fill="none" stroke="#424242" stroke-width="6.5" stroke-linecap="round"/>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const CRIMSON_DUOTONE = {
  r: '0.094 0.240 0.882 0.973',
  g: '0.094 0.180 0.133 0.973',
  b: '0.094 0.200 0.306 0.965',
};

const TEAL_DUOTONE = {
  r: '0.094 0.140 0.094 0.973',
  g: '0.094 0.280 0.447 0.973',
  b: '0.094 0.270 0.420 0.965',
};

const FOUNDER_ONE_THEME: EliasTheme = {
  page: '#FAFAF9',
  accent: '#E11D48',
  onAccent: '#FFFFFF',
  ink: '#111111',
  muted: '#737373',
  paper: '#EFEFED',
  duotoneTable: CRIMSON_DUOTONE,
};

const FOUNDER_TWO_THEME: EliasTheme = {
  page: '#F4F4F1',
  accent: '#0F766E',
  onAccent: '#FFFFFF',
  ink: '#111111',
  muted: '#737373',
  paper: '#E6E6E1',
  duotoneTable: TEAL_DUOTONE,
};

const FOUNDER_ONE_BOOKS: EliasBook[] = [
  {
    label: 'Brand Monograph',
    title: 'Form & Voice',
    coverLines: ['Form', '& visual', 'voice'],
    topics: ['Identity', 'Grid', 'Print'],
    art: 'sunrise',
    colors: { cover: '#F4ECE8', type: '#111111', spine: '#F2C2CE' },
    chapter: 'Note 01',
    chapterTitle: 'Restraint over noise',
    text: 'An identity earns permanence when every line carries weight. Remove what ornaments the page until only clear conviction and proportion remain.',
  },
  {
    label: 'Design Essay',
    title: 'Editorial Cadence',
    coverLines: ['Editorial', 'cadence', 'systems'],
    topics: ['Typography', 'Layout', 'Scale'],
    art: 'lamp',
    colors: { cover: '#EFEFED', type: '#111111', spine: '#D4DFDC' },
    chapter: 'Note 02',
    chapterTitle: 'Hierarchy is pacing',
    text: 'Type should breathe like architecture. White space is never empty room—it is the quiet structure that lets bold ideas register without shouting.',
  },
  {
    label: 'Field Study',
    title: 'Tactile Marks',
    coverLines: ['Tactile', 'marks', 'in ink'],
    topics: ['Brand', 'Craft', 'Medium'],
    art: 'path',
    colors: { cover: '#F5E8EC', type: '#111111', spine: '#E8CED5' },
    chapter: 'Note 03',
    chapterTitle: 'Honest materials',
    text: 'Whether pressed onto cotton stock or rendered at 60 frames per second, a strong mark stays unmistakable at sixteen pixels and six feet tall.',
  },
  {
    label: 'Studio Almanac',
    title: 'Small Craft Daily',
    coverLines: ['Small', 'craft,', 'held true'],
    topics: ['Direction', 'Habit', 'Detail'],
    art: 'days',
    colors: { cover: '#DCEAE8', type: '#111111', spine: '#C4DBD8' },
    chapter: 'Note 04',
    chapterTitle: 'The third proof',
    text: 'Good visual systems rarely emerge in the first pass. They arrive when two partners challenge every ratio until the answer feels inevitable.',
  },
];

const FOUNDER_TWO_BOOKS: EliasBook[] = [
  {
    label: 'Systems Monograph',
    title: 'Motion & Code',
    coverLines: ['Motion', '& clean', 'code'],
    topics: ['Web', 'UI/UX', 'Rhythm'],
    art: 'days',
    colors: { cover: '#DCEAE8', type: '#111111', spine: '#B9D4D0' },
    chapter: 'Chapter 01',
    chapterTitle: 'Interfaces that answer',
    text: 'Engineering is not the translation layer after design—it is where tactility lives. Every hover, scroll curve, and focus state is part of the story.',
  },
  {
    label: 'Field Journal',
    title: 'Kinetic Pacing',
    coverLines: ['Kinetic', 'pacing', '& cut'],
    topics: ['Film', 'Timing', 'Sound'],
    art: 'path',
    colors: { cover: '#F5E8EC', type: '#111111', spine: '#E8CED5' },
    chapter: 'Chapter 02',
    chapterTitle: 'Frames with weight',
    text: 'A film cut and a web transition obey the same law: enter only when curiosity peaks, move with physical momentum, and settle cleanly.',
  },
  {
    label: 'Architecture Notes',
    title: 'Quiet Systems',
    coverLines: ['Quiet', 'digital', 'systems'],
    topics: ['Tokens', 'Access', 'Speed'],
    art: 'lamp',
    colors: { cover: '#EFEFED', type: '#111111', spine: '#D4DFDC' },
    chapter: 'Chapter 03',
    chapterTitle: 'Built to outlast trends',
    text: 'Fast websites feel calm. When semantic structure, crisp typography, and zero-jank rendering align, the visitor trusts the craft instantly.',
  },
  {
    label: 'Studio Handbook',
    title: 'Shared Prototypes',
    coverLines: ['Shared', 'live', 'builds'],
    topics: ['Collab', 'UX', 'Shipping'],
    art: 'sunrise',
    colors: { cover: '#F4ECE8', type: '#111111', spine: '#E3D9D3' },
    chapter: 'Chapter 04',
    chapterTitle: 'In the browser early',
    text: 'Static mocks never tell the full truth. Testing typography, scroll tension, and interaction live in code keeps every decision grounded.',
  },
];

export function FoundersSection() {
  return (
    <div id="founders" className="border-t border-[#111111]/[0.08]">
      {/* Founder One */}
      <div className="border-b border-[#111111]/[0.08]">
        <Elias
          sectionId="founder-one"
          embedded
          eyebrowTag="[10 — FOUNDER ONE · CREATIVE & BRAND]"
          theme={FOUNDER_ONE_THEME}
          navStatus={{ label: 'Co-Founder 01', detail: 'Brand & Graphic Systems' }}
          navCta={{ label: 'Collaborate', href: '#contact' }}
          name={{ first: 'Prajwal', last: 'Khandve' }}
          intro={{
            roles: ['Co-Founder', 'Brand Direction', 'Graphic Design'],
            headline: ['Visual systems built', 'to hold conviction', 'across every surface.'],
            description:
              'Leads brand architecture, typographic direction, and editorial print/campaign systems—pairing bold geometry with calm precision.',
          }}
          portrait={{
            src: buildEditorialPortrait('one'),
            width: 1072,
            height: 1336,
            alt: 'Monochrome editorial cut-out portrait of Prajwal Khandve, Co-Founder of Moko Studio',
          }}
          books={FOUNDER_ONE_BOOKS}
          bookCard={{
            href: '#work',
            open: 'Open monograph',
            close: 'Close and advance to next monograph',
            folio: '01',
          }}
          letter={{
            eyebrow: 'Studio manifesto · Founder 01',
            greeting: 'To our next partner,',
            stamp: 'Studio note',
            postmark: 'Moko',
            seal: 'P',
            sealing: 'Sealed for tomorrow',
            messages: [
              'We strip away ornament until the brand voice stands clear on its own.',
              'Every grid, typeface, and mark should feel deliberate decades from now.',
              'Two partners stay hands-on from the first sketch to the final press proof.',
              'Good design makes complex ideas legible in a single glance.',
            ],
            counter: 'Note',
          }}
          socialLinks={[
            { label: 'Selected Work', href: '#work' },
            { label: 'Disciplines', href: '#services' },
            { label: 'Start a Project', href: '#contact' },
          ]}
        />
      </div>

      {/* Founder Two */}
      <div>
        <Elias
          sectionId="founder-two"
          embedded
          eyebrowTag="[11 — FOUNDER TWO · WEB, UI/UX & MOTION]"
          theme={FOUNDER_TWO_THEME}
          navStatus={{ label: 'Co-Founder 02', detail: 'Web Engineering & Motion' }}
          navCta={{ label: 'Collaborate', href: '#contact' }}
          name={{ first: 'Sarthak', last: 'Salvi' }}
          intro={{
            roles: ['Co-Founder', 'Web Engineering', 'UI/UX & Video'],
            headline: ['Interactive code and', 'kinetic pacing that', 'bring brands alive.'],
            description:
              'Leads front-end architecture, tactile interface systems, and editorial video editing—turning clear visual direction into responsive craft.',
          }}
          portrait={{
            src: buildEditorialPortrait('two'),
            width: 1072,
            height: 1336,
            alt: 'Monochrome editorial cut-out portrait of Sarthak Salvi, Co-Founder of Moko Studio',
          }}
          books={FOUNDER_TWO_BOOKS}
          bookCard={{
            href: '#work',
            open: 'Open monograph',
            close: 'Close and advance to next monograph',
            folio: '02',
          }}
          letter={{
            eyebrow: 'Studio manifesto · Founder 02',
            greeting: 'To our next partner,',
            stamp: 'Studio note',
            postmark: 'Moko',
            seal: 'S',
            sealing: 'Sealed for tomorrow',
            messages: [
              'Motion should clarify intent and rhythm—never slow down the visitor.',
              'We prototype early in real browsers so interaction and copy grow together.',
              'Accessible structure and crisp performance are part of visual quality.',
              'When film pacing meets clean engineering, digital work becomes memorable.',
            ],
            counter: 'Note',
          }}
          socialLinks={[
            { label: 'Capabilities', href: '#capabilities' },
            { label: 'Process', href: '#process' },
            { label: 'Start a Project', href: '#contact' },
          ]}
        />
      </div>
    </div>
  );
}
