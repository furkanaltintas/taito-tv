export type Lang = 'en' | 'tr';

export interface UiCopy {
  nav: Record<'home' | 'work' | 'about' | 'lab' | 'contact', string>;
  subtitles: Record<'home' | 'work' | 'about' | 'lab' | 'contact', string>;
  inquire: string;
  deck: {
    motionOn: string;
    motionPaused: string;
    degauss: string;
    audioOn: string;
    audioOff: string;
    lampNight: string;
    lampStudio: string;
    help: string;
  };
  footerKeys: string;
  standby: {
    label: string;
    title: string;
    powerOn: string;
  };
  home: {
    kicker: string;
    eyebrow: string;
    headline: string;
    lead: string;
    ctaWork: string;
    ctaLab: string;
  };
  work: {
    kicker: string;
    title: string;
    allWorks: string;
    role: string;
    challenge: string;
    outcome: string;
    impact: string;
    deliverables: string;
    categories: Record<'All' | 'Web' | 'Motion' | 'Systems', string>;
  };
  about: {
    kicker: string;
    headline: string;
    p1: string;
    p2: string;
    years: string;
    shipped: string;
    cities: string;
    collaborators: string;
    availability: string;
    availabilityNote: string;
    discuss: string;
    capabilities: string;
    recognition: string;
  };
  lab: {
    kicker: string;
    title: string;
    resume: string;
    freeze: string;
    reset: string;
    wave: string;
    freq: string;
    depth: string;
    phosphor: string;
    synth: string;
    synthHint: string;
    synthOn: string;
    synthOff: string;
  };
  contact: {
    kicker: string;
    title: string;
    receivedTitle: string;
    receivedBody: string;
    reference: string;
    sendAnother: string;
    name: string;
    email: string;
    scope: string;
    timeline: string;
    brief: string;
    briefPlaceholder: string;
    send: string;
    sending: string;
    directEmail: string;
    copy: string;
    copied: string;
    studios: string;
    elsewhere: string;
    flexible: string;
    errName: string;
    errEmail: string;
    errMessage: string;
  };
  testCard: {
    exitHint: string;
    bootLabel: string;
    calibrationLabel: string;
  };
  help: {
    title: string;
    close: string;
    items: {key: string; desc: string}[];
  };
  osd: {
    powerOn: string;
    powerOff: string;
    tube: string;
    lum: string;
    degauss: string;
    complete: string;
    audio: string;
    muted: string;
    active: string;
    lamp: string;
    night: string;
    studio: string;
    lang: string;
    testCard: string;
  };
}

export const UI_COPY: Record<Lang, UiCopy> = {
  en: {
    nav: {home: 'Home', work: 'Work', about: 'About', lab: 'Lab', contact: 'Contact'},
    subtitles: {
      home: 'Broadcast Index',
      work: 'Selected Works',
      about: 'Studio Profile',
      lab: 'Signal Experiments',
      contact: 'Studio Inquiries',
    },
    inquire: 'Inquire',
    deck: {
      motionOn: 'Motion On',
      motionPaused: 'Motion Off',
      degauss: 'Degauss',
      audioOn: 'Audio On',
      audioOff: 'Audio Off',
      lampNight: 'Night',
      lampStudio: 'Studio',
      help: 'Keys',
    },
    footerKeys: 'Keys · 1–5 channels · 0 test card · L light · ? help · P power · M audio',
    standby: {
      label: 'Standby',
      title: 'Monitor powered down',
      powerOn: 'Power On',
    },
    home: {
      kicker: 'Channel 01 · Tokyo & Zurich',
      eyebrow: 'Independent Creative Direction & Engineering',
      headline: 'TAITO builds tactile digital worlds with broadcast precision.',
      lead: 'Interactive web systems, kinetic typography, and hardware-inspired interfaces engineered to feel unmistakable inside every frame.',
      ctaWork: 'Explore Work',
      ctaLab: 'Open Signal Lab',
    },
    work: {
      kicker: 'Channel 02 · Archive',
      title: 'Selected Works',
      allWorks: 'All Works',
      role: 'Role',
      challenge: 'Challenge',
      outcome: 'Outcome',
      impact: 'Impact',
      deliverables: 'Deliverables',
      categories: {All: 'All', Web: 'Web', Motion: 'Motion', Systems: 'Systems'},
    },
    about: {
      kicker: 'Channel 03 · Studio Profile',
      headline: 'Crafted like an instrument, built for modern screens.',
      p1: 'TAITO is the independent studio practice of Taito, a creative director and interactive engineer working across Tokyo and Zurich. Over the past decade, the practice has partnered with cultural institutions, hardware makers, and independent founders to ship digital work that ages well.',
      p2: 'Drawing from mid-century industrial electronics, Swiss editorial grids, and Japanese broadcast typography, every engagement pairs sharp engineering discipline with tactile warmth.',
      years: 'Years active',
      shipped: 'Shipped systems',
      cities: 'Studio cities',
      collaborators: 'Selected Collaborators',
      availability: 'Availability',
      availabilityNote: 'Booking selective Q1 & Q2 commissions',
      discuss: 'Discuss a Project',
      capabilities: 'Capabilities',
      recognition: 'Selected Recognition',
    },
    lab: {
      kicker: 'Channel 04 · Interactive Playground',
      title: 'Signal Lab',
      resume: 'Resume',
      freeze: 'Freeze',
      reset: 'Reset',
      wave: 'Waveform',
      freq: 'Freq',
      depth: 'Depth',
      phosphor: 'Phosphor',
      synth: 'Analog Keys',
      synthHint: 'Tap keys to play a soft tone',
      synthOn: 'Sound On',
      synthOff: 'Sound Off',
    },
    contact: {
      kicker: 'Channel 05 · Inquiries',
      title: 'Start a Conversation',
      receivedTitle: 'Message received',
      receivedBody: 'Thank you for reaching out. Your project brief has been logged and Taito will respond within two business days.',
      reference: 'Reference',
      sendAnother: 'Send Another Note',
      name: 'Name',
      email: 'Email',
      scope: 'Project Scope',
      timeline: 'Target Timeline',
      brief: 'Project Brief',
      briefPlaceholder: 'Share goals, context, and what you would like to build together.',
      send: 'Send Message',
      sending: 'Sending...',
      directEmail: 'Direct Email',
      copy: 'Copy',
      copied: 'Copied',
      studios: 'Studios',
      elsewhere: 'Elsewhere',
      flexible: 'Flexible',
      errName: 'Please enter your name (min 2 characters).',
      errEmail: 'Please enter a valid email address.',
      errMessage: 'Please write at least 12 characters about your project.',
    },
    testCard: {
      exitHint: 'Press 0 or 1–5 to return',
      bootLabel: 'SIGNAL LOCK',
      calibrationLabel: 'SMPTE · 60 Hz',
    },
    help: {
      title: 'Teletext Keyboard Guide',
      close: 'Close',
      items: [
        {key: '1 – 5', desc: 'Switch directly to Home, Work, About, Lab, Contact'},
        {key: '← / →', desc: 'Step through previous or next channel'},
        {key: '0', desc: 'Toggle hidden CH 00 broadcast color test card'},
        {key: 'P', desc: 'Power CRT tube on or off'},
        {key: 'M', desc: 'Toggle dial and hardware audio cues'},
        {key: 'L', desc: 'Switch Night / Studio ambient lighting'},
        {key: '?', desc: 'Open or close this keyboard guide'},
        {key: 'ESC', desc: 'Close active overlay or case study'},
      ],
    },
    osd: {
      powerOn: 'ON',
      powerOff: 'OFF',
      tube: 'TUBE',
      lum: 'LUM',
      degauss: 'DEGAUSS',
      complete: 'Complete',
      audio: 'AUDIO',
      muted: 'Muted',
      active: 'Active',
      lamp: 'LIGHT',
      night: 'Night',
      studio: 'Studio',
      lang: 'LANG',
      testCard: 'TEST CARD',
    },
  },
  tr: {
    nav: {home: 'Ana Sayfa', work: 'İşler', about: 'Hakkında', lab: 'Lab', contact: 'İletişim'},
    subtitles: {
      home: 'Yayın Dizini',
      work: 'Seçili İşler',
      about: 'Stüdyo Profili',
      lab: 'Sinyal Deneyleri',
      contact: 'Stüdyo İletişim',
    },
    inquire: 'Teklif Al',
    deck: {
      motionOn: 'Hareket Açık',
      motionPaused: 'Duraklatıldı',
      degauss: 'Degauss',
      audioOn: 'Ses Açık',
      audioOff: 'Ses Kapalı',
      lampNight: 'Gece',
      lampStudio: 'Atölye',
      help: 'Tuşlar',
    },
    footerKeys: 'Tuşlar · 1–5 kanal · 0 test kartı · L ışık · ? yardım · P güç · M ses',
    standby: {
      label: 'Bekleme',
      title: 'Monitör kapatıldı',
      powerOn: 'Gücü Aç',
    },
    home: {
      kicker: 'Kanal 01 · Tokyo & Zürih',
      eyebrow: 'Bağımsız Kreatif Direktörlük & Mühendislik',
      headline: 'TAITO, yayın hassasiyetiyle dokunsal dijital dünyalar üretir.',
      lead: 'Etkileşimli web sistemleri, kinetik tipografi ve donanım hissiyatlı arayüzler; her karede net, hızlı ve özgün.',
      ctaWork: 'İşleri İncele',
      ctaLab: 'Sinyal Labını Aç',
    },
    work: {
      kicker: 'Kanal 02 · Arşiv',
      title: 'Seçili İşler',
      allWorks: 'Tüm İşler',
      role: 'Rol',
      challenge: 'Problem',
      outcome: 'Sonuç',
      impact: 'Etki',
      deliverables: 'Teslimatlar',
      categories: {All: 'Tümü', Web: 'Web', Motion: 'Hareket', Systems: 'Sistem'},
    },
    about: {
      kicker: 'Kanal 03 · Stüdyo Profili',
      headline: 'Bir enstrüman gibi işlenmiş, modern ekranlar için üretilmiş.',
      p1: 'TAITO, Tokyo ve Zürih arasında çalışan kreatif direktör ve etkileşim mühendisi Taito’nun bağımsız stüdyo pratiğidir. Son on yıldır kültür kurumları, donanım üreticileri ve bağımsız kurucularla zamansız dijital işler üretiyor.',
      p2: 'Yirminci yüzyıl ortası endüstriyel elektroniklerden, İsviçre editoryal ızgaralarından ve Japon yayın tipografisinden beslenen her proje, keskin mühendislik disiplinini dokunsal sıcaklıkla birleştirir.',
      years: 'Yıl deneyim',
      shipped: 'Tamamlanan sistem',
      cities: 'Stüdyo şehri',
      collaborators: 'Seçili İş Ortakları',
      availability: 'Müsaitlik',
      availabilityNote: 'Q1 & Q2 seçili projeler için rezervasyon açık',
      discuss: 'Proje Konuşalım',
      capabilities: 'Yetenekler',
      recognition: 'Ödül ve Seçkiler',
    },
    lab: {
      kicker: 'Kanal 04 · Etkileşimli Deney',
      title: 'Sinyal Lab',
      resume: 'Devam',
      freeze: 'Dondur',
      reset: 'Sıfırla',
      wave: 'Dalga',
      freq: 'Frekans',
      depth: 'Derinlik',
      phosphor: 'Fosfor',
      synth: 'Analog Tuşlar',
      synthHint: 'Ses çalmak için tuşlara dokun',
      synthOn: 'Ses Açık',
      synthOff: 'Ses Kapalı',
    },
    contact: {
      kicker: 'Kanal 05 · İletişim',
      title: 'Bir Proje Başlat',
      receivedTitle: 'Mesaj alındı',
      receivedBody: 'Ulaştığınız için teşekkürler. Proje özetiniz kaydedildi; iki iş günü içinde dönüş yapılacaktır.',
      reference: 'Referans',
      sendAnother: 'Yeni Mesaj Gönder',
      name: 'Ad Soyad',
      email: 'E-posta',
      scope: 'Proje Kapsamı',
      timeline: 'Hedef Takvim',
      brief: 'Proje Özeti',
      briefPlaceholder: 'Hedeflerinizi, kapsamı ve birlikte üretmek istediğiniz yapıyı kısaca paylaşın.',
      send: 'Mesaj Gönder',
      sending: 'Gönderiliyor...',
      directEmail: 'Doğrudan E-posta',
      copy: 'Kopyala',
      copied: 'Kopyalandı',
      studios: 'Stüdyolar',
      elsewhere: 'Bağlantılar',
      flexible: 'Esnek',
      errName: 'Lütfen adınızı girin (en az 2 karakter).',
      errEmail: 'Lütfen geçerli bir e-posta adresi girin.',
      errMessage: 'Lütfen proje hakkında en az 12 karakter yazın.',
    },
    testCard: {
      exitHint: 'Çıkmak için 0 veya 1–5 tuşuna bas',
      bootLabel: 'SİNYAL KİLİDİ',
      calibrationLabel: 'SMPTE · 60 Hz',
    },
    help: {
      title: 'Teletekst Klavye Rehberi',
      close: 'Kapat',
      items: [
        {key: '1 – 5', desc: 'Ana Sayfa, İşler, Hakkında, Lab, İletişim kanallarına geç'},
        {key: '← / →', desc: 'Önceki veya sonraki kanala ilerle'},
        {key: '0', desc: 'Gizli CH 00 yayın renk test kartını aç / kapat'},
        {key: 'P', desc: 'CRT monitör gücünü aç veya kapat'},
        {key: 'M', desc: 'Düğme ve donanım ses efektlerini aç / kapat'},
        {key: 'L', desc: 'Gece / Atölye ortam ışığı arasında geç'},
        {key: '?', desc: 'Bu kısayol rehberini aç veya kapat'},
        {key: 'ESC', desc: 'Açık paneli veya proje detayını kapat'},
      ],
    },
    osd: {
      powerOn: 'AÇIK',
      powerOff: 'KAPALI',
      tube: 'TÜP',
      lum: 'PARL',
      degauss: 'DEGAUSS',
      complete: 'Tamam',
      audio: 'SES',
      muted: 'Kapalı',
      active: 'Açık',
      lamp: 'IŞIK',
      night: 'Gece',
      studio: 'Atölye',
      lang: 'DİL',
      testCard: 'TEST KARTI',
    },
  },
};
