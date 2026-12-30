/** Anything that fits in the deck. */
export interface Tape {
  id: string;
  title: string;
  year: string;
  /** Base name in /images, or the drawing that stands in for a photograph. */
  still: string | null;
  drawing?: 'record' | 'court';
  kind: string;
  alt: string;
  summary: string;
}

export interface Project extends Tape {
  question: string;
  answer: string;
  parts: string[];
}

/** Self-initiated concept studies. Label them as such wherever they are shown. */
export const PROJECTS: readonly Project[] = [
  {
    id: 'kinetik-biennial',
    title: 'Kinetik',
    year: '2026',
    still: 'work-kinetik',
    kind: 'Sound biennial',
    alt: 'Concrete hall crossed by a single beam of amber light',
    summary: 'Identity, projections and a live programme for four nights of sound in a concrete hall.',
    question: 'How do you guide people through a dark room without lighting it up?',
    answer: 'One beam does all the work. It carries the stage titles on the wall, and the same amber line marks the current set on the phone programme, so eyes never have to adjust.',
    parts: ['Identity', 'Stage projections', 'Live programme'],
  },
  {
    id: 'monolith-synth',
    title: 'Monolith',
    year: '2025',
    still: 'work-monolith',
    kind: 'Synthesizer companion',
    alt: 'Graphite synthesizer with knurled aluminium dials on a slab of stone',
    summary: 'A patch editor in the browser that copies the panel of a portable synthesizer, dial for dial.',
    question: 'Can a dial on glass feel as sure as one made of metal?',
    answer: 'Every dial has a detent, a number and a sound. Turn one on the instrument and its twin turns on screen, so the editor needs no manual of its own.',
    parts: ['Panel typography', 'Patch editor', 'Launch page'],
  },
  {
    id: 'nocturne-transit',
    title: 'Nocturne',
    year: '2025',
    still: 'work-nocturne',
    kind: 'Station signage',
    alt: 'Empty railway platform at night, station lights reflected on wet concrete',
    summary: 'Departure boards for the last trains of the night, drawn for tired eyes and wet glass.',
    question: 'What should a departure board look like at half past midnight?',
    answer: 'Quieter than by day. The board drops to amber on black, shows only trains you can still catch, and sets the minutes larger than the destination.',
    parts: ['Display typography', 'Night palette', 'Motion rules'],
  },
  {
    id: 'forma-foundry',
    title: 'Forma',
    year: '2024',
    still: 'work-forma',
    kind: 'Type foundry',
    alt: 'Open book with black, ivory and vermilion geometric compositions',
    summary: 'A printed specimen and a website that share one grid, so a typeface reads the same in both.',
    question: 'How do you try on a typeface before you buy it?',
    answer: 'You type your own words. The page is the tester: every heading can be edited, and the weight and size you choose go straight into the licence.',
    parts: ['Specimen book', 'Type tester', 'Licensing flow'],
  },
  {
    id: 'kuro-radio',
    title: 'Kuro',
    year: '2024',
    still: null,
    drawing: 'record',
    kind: 'Listening room',
    alt: 'Drawing of a record with a glowing centre label',
    summary: 'A radio with one station and no feed. It plays a single record side, then stops.',
    question: 'What if a music player knew when to be quiet?',
    answer: 'Each evening has one side of one record and a page of notes. When the side ends the light goes out. To hear more, you turn the record over yourself.',
    parts: ['Player', 'Record notes', 'Keyboard control'],
  },
];

/** The last tape on the shelf is not a project: it plays you. */
export const GAME: Tape = {
  id: 'nokta',
  title: 'Nokta',
  year: '2026',
  still: null,
  drawing: 'court',
  kind: 'Game for one',
  alt: 'Drawing of two paddles and an orange ball between them',
  summary: 'A paddle game against the television. The ball is the dot.',
};

export const TAPES: readonly Tape[] = [...PROJECTS, GAME];
