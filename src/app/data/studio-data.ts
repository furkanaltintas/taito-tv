export type ChannelId = 'home' | 'work' | 'about' | 'lab' | 'contact';

export type DisplayMode = 'crisp' | 'classic' | 'broadcast';

export interface ChannelMeta {
  id: ChannelId;
  number: string;
  label: string;
  route: string;
  accent: string;
  glow: string;
  subtitle: string;
  dialAngle: number;
  /** Which of the three screen colours the channel broadcasts in. */
  ground: 'ember' | 'bone' | 'ink';
}

export type WorkCategory = 'All' | 'Web' | 'Motion' | 'Systems';

export interface CaseStudy {
  id: string;
  index: string;
  title: string;
  client: string;
  year: string;
  category: Exclude<WorkCategory, 'All'>;
  role: string;
  summary: string;
  challenge: string;
  outcome: string;
  metric: string;
  image?: string;
  imageAlt: string;
  accent: string;
  deliverables: string[];
  featured?: boolean;
}

export interface RecognitionItem {
  year: string;
  award: string;
  project: string;
  organization: string;
}

export interface CapabilityItem {
  code: string;
  discipline: string;
  focus: string;
  tools: string;
}

export const CHANNELS: ChannelMeta[] = [
  {
    id: 'home',
    number: '01',
    label: 'Home',
    route: '/',
    accent: '#ff6b2b',
    glow: 'rgba(255, 107, 43, 0.24)',
    subtitle: 'Broadcast Index',
    dialAngle: -56,
    ground: 'ember',
  },
  {
    id: 'work',
    number: '02',
    label: 'Work',
    route: '/work',
    accent: '#f5b731',
    glow: 'rgba(245, 183, 49, 0.22)',
    subtitle: 'Selected Works',
    dialAngle: -28,
    ground: 'ink',
  },
  {
    id: 'about',
    number: '03',
    label: 'About',
    route: '/about',
    accent: '#3fd09d',
    glow: 'rgba(63, 208, 157, 0.20)',
    subtitle: 'Studio Profile',
    dialAngle: 0,
    ground: 'bone',
  },
  {
    id: 'lab',
    number: '04',
    label: 'Lab',
    route: '/lab',
    accent: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.22)',
    subtitle: 'Signal Experiments',
    dialAngle: 28,
    ground: 'ink',
  },
  {
    id: 'contact',
    number: '05',
    label: 'Contact',
    route: '/contact',
    accent: '#ff5a36',
    glow: 'rgba(255, 90, 54, 0.24)',
    subtitle: 'Studio Inquiries',
    dialAngle: 56,
    ground: 'ember',
  },
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'kinetik-biennial',
    index: '01',
    title: 'Kinetik Sound Biennial',
    client: 'Kunsthalle Klang, Zurich',
    year: '2026',
    category: 'Motion',
    role: 'Creative Direction & Live Visuals',
    summary:
      'Spatial identity, architectural projection choreography, and real-time festival guide for an experimental sound biennial.',
    challenge:
      'Translate four evenings of acoustic performances inside a brutalist concrete hall into a calm, legible digital program that never competed with the room.',
    outcome:
      'Delivered a synchronized schedule engine, volumetric amber stage titles, and responsive mobile wayfinding used across the entire four-day run.',
    metric: '18,400 festival attendees navigated via the live program',
    image: '/images/work-kinetik.jpg',
    imageAlt: 'Brutalist concrete exhibition hall lit by a single warm amber light beam',
    accent: '#ff6b2b',
    deliverables: ['Visual Identity', 'Motion System', 'Interactive Schedule', 'Stage Graphics'],
    featured: true,
  },
  {
    id: 'monolith-synth',
    index: '02',
    title: 'Monolith Field Synth',
    client: 'Akira Instruments, Tokyo',
    year: '2025',
    category: 'Systems',
    role: 'Product UI & Interaction Engineering',
    summary:
      'Companion patch editor, hardware display typography, and tactile browser demo for a portable anodized-aluminum synthesizer.',
    challenge:
      'Mirror the precision of physical knurled encoders inside a lightweight browser interface while keeping latency below perceptible thresholds.',
    outcome:
      'Engineered a high-contrast dark studio interface with real-time parameter feedback and MIDI sync that powered the global hardware launch.',
    metric: '64,000 patches shared during the first 90 days',
    image: '/images/work-monolith.jpg',
    imageAlt: 'Minimalist matte graphite hardware synthesizer with knurled aluminum dials on basalt stone',
    accent: '#f5b731',
    deliverables: ['Hardware UI Spec', 'Web Companion App', 'Audio Visualizer', 'Launch Site'],
  },
  {
    id: 'nocturne-transit',
    index: '03',
    title: 'Nocturne Transit OS',
    client: 'Kanto Mobility Lab',
    year: '2025',
    category: 'Systems',
    role: 'Interface Architecture & Motion',
    summary:
      'Low-glare nocturnal display language and platform departure signage crafted for rainy late-evening commuter environments.',
    challenge:
      'Reduce harsh LED screen bloom on wet glass canopies while preserving instant legibility from twelve meters across crowded platforms.',
    outcome:
      'Replaced legacy blue boards with calibrated sodium-amber typography, tabular arrival clocks, and calm micro-transitions.',
    metric: '32% faster departure glance comprehension in field tests',
    image: '/images/work-nocturne.jpg',
    imageAlt: 'Minimalist Japanese railway platform at night with warm golden reflections on wet concrete',
    accent: '#38bdf8',
    deliverables: ['Display Design System', 'Typography Scale', 'Field Prototyping', 'Motion Spec'],
  },
  {
    id: 'forma-foundry',
    index: '04',
    title: 'Forma Type Foundry',
    client: 'Atelier Forma, Basel',
    year: '2024',
    category: 'Web',
    role: 'Art Direction & Frontend Engineering',
    summary:
      'Editorial monograph print companion and interactive type specimen platform built around Swiss geometric rhythm.',
    challenge:
      'Give a newly released neo-grotesque superfamily both the quiet tactile authority of archival print and the immediacy of a live variable tester.',
    outcome:
      'Shipped an ultra-fast specimen showcase with crisp optical sizing previews, licensing workflows, and numbered edition packaging.',
    metric: '2.8× increase in studio license conversions within 4 months',
    image: '/images/work-forma.jpg',
    imageAlt: 'Open minimalist architectural art monograph showing black, ivory, and vermilion geometric compositions',
    accent: '#ff5a36',
    deliverables: ['Web Platform', 'Variable Type Tester', 'Print Direction', 'Checkout UX'],
  },
  {
    id: 'kuro-radio',
    index: '05',
    title: 'Kuro Listening Room',
    client: 'Independent Commission',
    year: '2024',
    category: 'Web',
    role: 'Concept, Design & Engineering',
    summary:
      'A nocturnal vinyl archive and broadcast schedule interface designed with tactile hardware ergonomics and zero visual clutter.',
    challenge:
      'Build a personal radio experience that rewards quiet evening listening rather than algorithmic feed scrolling.',
    outcome:
      'Crafted an intimate deck-inspired web player with archival show notes, smooth queue transitions, and full keyboard control.',
    metric: '14 min average session duration across 11,000 monthly listeners',
    imageAlt: 'Abstract signal grid representing Kuro Listening Room vinyl archive',
    accent: '#3fd09d',
    deliverables: ['Creative Direction', 'Frontend Build', 'Audio UX', 'Editorial Archive'],
  },
];

export const RECOGNITION: RecognitionItem[] = [
  {
    year: '2026',
    award: 'Digital Craft Shortlist',
    project: 'Kinetik Sound Biennial',
    organization: 'ADC Europe',
  },
  {
    year: '2025',
    award: 'Interaction Design Merit',
    project: 'Monolith Field Synth',
    organization: 'Good Design Tokyo',
  },
  {
    year: '2025',
    award: 'Honorable Mention',
    project: 'Nocturne Transit OS',
    organization: 'Type Directors Club',
  },
  {
    year: '2024',
    award: 'Site of the Day Nominee',
    project: 'Forma Type Foundry',
    organization: 'CSS Design Awards',
  },
];

export const CAPABILITIES: CapabilityItem[] = [
  {
    code: '01',
    discipline: 'Interactive Web',
    focus: 'Custom frontend architecture, editorial portfolios, product launches',
    tools: 'Angular · TypeScript · Tailwind · Motion',
  },
  {
    code: '02',
    discipline: 'Motion & Broadcast',
    focus: 'Kinetic typography, channel transition systems, live canvas visuals',
    tools: 'HTML5 Canvas · CSS Keyframes · Shaders',
  },
  {
    code: '03',
    discipline: 'Product & Hardware UI',
    focus: 'Tactile interfaces, instrument companion apps, low-glare dark systems',
    tools: 'Design Systems · Token Architecture · MIDI',
  },
  {
    code: '04',
    discipline: 'Technical Direction',
    focus: 'Performance tuning, accessibility compliance, SEO & SSR delivery',
    tools: 'WCAG AA · Core Web Vitals · Express SSR',
  },
];

export const CLIENT_ROSTER = [
  'Kunsthalle Klang',
  'Akira Instruments',
  'Atelier Forma',
  'Kanto Mobility Lab',
  'Mono Press Tokyo',
  'Helvetia Audio',
];

export const DISPLAY_MODES: {id: DisplayMode; label: string; dialAngle: number}[] = [
  {id: 'crisp', label: 'Crisp', dialAngle: -45},
  {id: 'classic', label: 'Classic', dialAngle: 0},
  {id: 'broadcast', label: 'Broadcast', dialAngle: 45},
];
