import {Lang} from './copy';

type Localized<T = string> = Record<Lang, T>;

/** Anything that fits in the deck. */
export interface Tape {
  id: string;
  title: string;
  year: string;
  /** Base name in /images, or the drawing that stands in for a photograph. */
  still: string | null;
  drawing?: 'record' | 'court';
  kind: Localized;
  alt: Localized;
  summary: Localized;
}

export interface Project extends Tape {
  question: Localized;
  answer: Localized;
  parts: Localized<string[]>;
}

/** Self-initiated concept studies. Label them as such wherever they are shown. */
export const PROJECTS: readonly Project[] = [
  {
    id: 'kinetik-biennial',
    title: 'Kinetik',
    year: '2026',
    still: 'work-kinetik',
    kind: {en: 'Sound biennial', tr: 'Ses bienali'},
    alt: {
      en: 'Concrete hall crossed by a single beam of amber light',
      tr: 'Tek bir kehribar ışık hüzmesinin kestiği beton salon',
    },
    summary: {
      en: 'Identity, projections and a live programme for four nights of sound in a concrete hall.',
      tr: 'Beton bir salonda dört gece süren ses programı için kimlik, projeksiyon ve canlı akış.',
    },
    question: {
      en: 'How do you guide people through a dark room without lighting it up?',
      tr: 'Karanlık bir salonda insanlara ortalığı aydınlatmadan nasıl yol gösterirsin?',
    },
    answer: {
      en: 'One beam does all the work. It carries the stage titles on the wall, and the same amber line marks the current set on the phone programme, so eyes never have to adjust.',
      tr: 'Bütün işi tek bir ışık hüzmesi yapar. Duvarda sahne adlarını taşır, telefondaki programda da o anki seti aynı kehribar çizgi gösterir. Göz hiç yeniden alışmak zorunda kalmaz.',
    },
    parts: {
      en: ['Identity', 'Stage projections', 'Live programme'],
      tr: ['Kimlik', 'Sahne projeksiyonu', 'Canlı program'],
    },
  },
  {
    id: 'monolith-synth',
    title: 'Monolith',
    year: '2025',
    still: 'work-monolith',
    kind: {en: 'Synthesizer companion', tr: 'Synthesizer yazılımı'},
    alt: {
      en: 'Graphite synthesizer with knurled aluminium dials on a slab of stone',
      tr: 'Taş bir blok üzerinde, tırtıklı alüminyum düğmeli grafit rengi synthesizer',
    },
    summary: {
      en: 'A patch editor in the browser that copies the panel of a portable synthesizer, dial for dial.',
      tr: 'Taşınabilir bir synthesizer’ın panelini düğmesi düğmesine tarayıcıya taşıyan ses editörü.',
    },
    question: {
      en: 'Can a dial on glass feel as sure as one made of metal?',
      tr: 'Camdaki bir düğme, metal olanı kadar güven verebilir mi?',
    },
    answer: {
      en: 'Every dial has a detent, a number and a sound. Turn one on the instrument and its twin turns on screen, so the editor needs no manual of its own.',
      tr: 'Her düğmenin bir kademesi, bir sayısı ve bir sesi var. Enstrümanda birini çevirince ekrandaki eşi de döner, bu yüzden editör ayrı bir kılavuz istemez.',
    },
    parts: {
      en: ['Panel typography', 'Patch editor', 'Launch page'],
      tr: ['Panel tipografisi', 'Ses editörü', 'Tanıtım sayfası'],
    },
  },
  {
    id: 'nocturne-transit',
    title: 'Nocturne',
    year: '2025',
    still: 'work-nocturne',
    kind: {en: 'Station signage', tr: 'İstasyon yönlendirmesi'},
    alt: {
      en: 'Empty railway platform at night, station lights reflected on wet concrete',
      tr: 'Gece vakti boş tren peronu, ıslak betona yansıyan istasyon ışıkları',
    },
    summary: {
      en: 'Departure boards for the last trains of the night, drawn for tired eyes and wet glass.',
      tr: 'Gecenin son trenleri için, yorgun gözlere ve ıslak cama göre çizilmiş kalkış panoları.',
    },
    question: {
      en: 'What should a departure board look like at half past midnight?',
      tr: 'Gece yarısını geçmişken bir kalkış panosu nasıl görünmeli?',
    },
    answer: {
      en: 'Quieter than by day. The board drops to amber on black, shows only trains you can still catch, and sets the minutes larger than the destination.',
      tr: 'Gündüzden daha sakin. Pano siyah üstünde kehribara iner, yalnızca hâlâ yetişebileceğin trenleri gösterir ve dakikayı varış yerinden büyük yazar.',
    },
    parts: {
      en: ['Display typography', 'Night palette', 'Motion rules'],
      tr: ['Pano tipografisi', 'Gece paleti', 'Hareket kuralları'],
    },
  },
  {
    id: 'forma-foundry',
    title: 'Forma',
    year: '2024',
    still: 'work-forma',
    kind: {en: 'Type foundry', tr: 'Yazı tipi dökümhanesi'},
    alt: {
      en: 'Open book with black, ivory and vermilion geometric compositions',
      tr: 'Siyah, fildişi ve kızıl geometrik kompozisyonlar içeren açık kitap',
    },
    summary: {
      en: 'A printed specimen and a website that share one grid, so a typeface reads the same in both.',
      tr: 'Aynı ızgarayı paylaşan basılı bir katalog ve web sitesi. Yazı tipi ikisinde de aynı okunur.',
    },
    question: {
      en: 'How do you try on a typeface before you buy it?',
      tr: 'Bir yazı tipini satın almadan önce nasıl denersin?',
    },
    answer: {
      en: 'You type your own words. The page is the tester: every heading can be edited, and the weight and size you choose go straight into the licence.',
      tr: 'Kendi kelimelerini yazarak. Sayfanın kendisi deneme alanıdır: her başlık düzenlenebilir, seçtiğin kalınlık ve boyut doğrudan lisansa geçer.',
    },
    parts: {
      en: ['Specimen book', 'Type tester', 'Licensing flow'],
      tr: ['Katalog', 'Deneme alanı', 'Lisans akışı'],
    },
  },
  {
    id: 'kuro-radio',
    title: 'Kuro',
    year: '2024',
    still: null,
    drawing: 'record',
    kind: {en: 'Listening room', tr: 'Dinleme odası'},
    alt: {
      en: 'Drawing of a record with a glowing centre label',
      tr: 'Ortası parlayan bir plak çizimi',
    },
    summary: {
      en: 'A radio with one station and no feed. It plays a single record side, then stops.',
      tr: 'Tek istasyonlu, akışsız bir radyo. Plağın bir yüzünü çalar ve durur.',
    },
    question: {
      en: 'What if a music player knew when to be quiet?',
      tr: 'Bir müzik çalar ne zaman susacağını bilseydi?',
    },
    answer: {
      en: 'Each evening has one side of one record and a page of notes. When the side ends the light goes out. To hear more, you turn the record over yourself.',
      tr: 'Her akşam bir plağın tek yüzü ve bir sayfa not var. Yüz bitince ışık söner. Devamını dinlemek için plağı kendin çevirirsin.',
    },
    parts: {
      en: ['Player', 'Record notes', 'Keyboard control'],
      tr: ['Oynatıcı', 'Plak notları', 'Klavye kontrolü'],
    },
  },
];

/** The last tape on the shelf is not a project: it plays you. */
export const GAME: Tape = {
  id: 'nokta',
  title: 'Nokta',
  year: '2026',
  still: null,
  drawing: 'court',
  kind: {en: 'Game for one', tr: 'Tek kişilik oyun'},
  alt: {
    en: 'Drawing of two paddles and an orange ball between them',
    tr: 'İki raket ve aralarında turuncu bir top çizimi',
  },
  summary: {
    en: 'A paddle game against the television. The ball is the dot.',
    tr: 'Televizyona karşı bir raket oyunu. Top, logodaki nokta.',
  },
};

export const TAPES: readonly Tape[] = [...PROJECTS, GAME];
