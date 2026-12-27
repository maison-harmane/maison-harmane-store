import type {
  AssetSlotKey,
  AssetSlotMeta,
  BottleColor,
  BottleSize,
  BrandLiveConfig,
  DynamicPerfumeRecord,
  PackPreset,
  Perfume,
  ScentFamily,
  Theme,
  TrilingualText,
} from '../types/store';

export const STORE_CONFIG = {
  brandName: 'Maison Harmane',
  brandNameAr: 'دار حرمن',
  website: 'https://www.maisonharman.com',
  websiteDisplay: 'www.maisonharman.com',
  whatsappPrimary: '212750110111',
  whatsappPrimaryDisplay: '+212 750 110 111',
  /** Direct WhatsApp group invite links (paste https://chat.whatsapp.com/... once created). When empty, falls back to a pre-filled WhatsApp join request. */
  whatsappClubMenUrl: 'https://chat.whatsapp.com/LZ0FBPS9UFA7kYTCJMhGpN?s=cl&p=a&iam=2',
  whatsappClubWomenUrl: 'https://chat.whatsapp.com/FHvBfGI7jc5IQgyciMI4mE?s=cl&p=a&iam=2',
  phonePrimary: '+212750110111',
  phonePrimaryDisplay: '+212 750 110 111',
  email: 'contact@maisonharman.com',
  ordersEmail: 'commandes@maisonharman.com',
  freeShippingThreshold: 200,
  prices: {
    '30ml': 50,
    '50ml': 80,
    '100ml': 120,
  } as Record<BottleSize, number>,
  pack4Prices: {
    '30ml': {
      price: 200,
      regular: 200,
      badge: {
        ar: 'الأكثر طلباً + توصيل مجاني',
        fr: 'Best-Seller + Livraison Gratuite',
        en: 'Best-Seller + Free Shipping',
      },
    },
    '50ml': {
      price: 280,
      regular: 320,
      badge: {
        ar: 'وفّر 40 درهم + توصيل مجاني',
        fr: 'Économisez 40 MAD + Livraison Gratuite',
        en: 'Save 40 MAD + Free Shipping',
      },
    },
    '100ml': {
      price: 420,
      regular: 480,
      badge: {
        ar: 'وفّر 60 درهم + توصيل مجاني',
        fr: 'Économisez 60 MAD + Livraison Gratuite',
        en: 'Save 60 MAD + Free Shipping',
      },
    },
  } as Record<BottleSize, { price: number; regular: number; badge: TrilingualText }>,
  discoveryBox: {
    count: 10,
    vialSize: '5ml',
    price: 130,
    regular: 130,
    shippingFee: 40,
    casablancaShippingFee: 20,
  },
  rewardTiers: {
    freeShipping: 200,
    freeSample: 300,
    royalGiftWrap: 450,
  },
};

export function syncBrandLiveConfigIntoStore(cfg: BrandLiveConfig): void {
  const top = cfg.brandNameTop?.trim() || 'MAISON';
  const main = cfg.brandNameMain?.trim() || 'HARMANE';
  const combinedLatin = [top, main]
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
  if (combinedLatin) {
    STORE_CONFIG.brandName = combinedLatin;
  }
  const ar = cfg.brandNameAr?.trim();
  if (ar && ar !== 'ميزون حرمن' && ar !== 'دار الحرمن') {
    STORE_CONFIG.brandNameAr = ar;
  }
  const waNum = cfg.whatsappNumber?.replace(/[^0-9]/g, '');
  if (waNum && waNum.length >= 8) {
    STORE_CONFIG.whatsappPrimary = waNum;
  }
  if (cfg.whatsappDisplay?.trim()) {
    STORE_CONFIG.whatsappPrimaryDisplay = cfg.whatsappDisplay.trim();
  }
  if (cfg.phoneDisplay?.trim()) {
    STORE_CONFIG.phonePrimaryDisplay = cfg.phoneDisplay.trim();
    const cleanedPhone = cfg.phoneDisplay.replace(/[^+0-9]/g, '');
    if (cleanedPhone.length >= 8) {
      STORE_CONFIG.phonePrimary = cleanedPhone;
    }
  }
}

export function isCasablancaCity(city?: string): boolean {
  if (!city) return false;
  const norm = city.trim().toLowerCase();
  return (
    norm.includes('الدار البيضاء') ||
    norm.includes('الدارالبيضاء') ||
    norm.includes('كازا') ||
    norm.includes('casablanca') ||
    norm === 'casa'
  );
}

export function getDiscoveryBoxShippingFee(city?: string): number {
  return isCasablancaCity(city)
    ? STORE_CONFIG.discoveryBox.casablancaShippingFee
    : STORE_CONFIG.discoveryBox.shippingFee;
}

export function getCityShippingFee(city?: string, fallbackFee = 40): number {
  if (!city || !city.trim()) {
    return fallbackFee;
  }
  return isCasablancaCity(city)
    ? STORE_CONFIG.discoveryBox.casablancaShippingFee
    : STORE_CONFIG.discoveryBox.shippingFee;
}

export const USER_IMGBB_LIBRARY: Array<{ id: string; shortName: string; url: string }> = [
  {
    id: 'img-mono-official',
    shortName: 'المونوغرام الرسمي الشفاف',
    url: '/assets/hero/monogram.webp',
  },
  {
    id: 'img-1',
    shortName: 'ChatGPT-05-16-47',
    url: 'https://i.ibb.co/KjM7qCdV/Chat-GPT-20-2026-05-16-47.png',
  },
  {
    id: 'img-2',
    shortName: 'ChatGPT-05-16-21',
    url: 'https://i.ibb.co/LhqN0Tsc/Chat-GPT-20-2026-05-16-21.png',
  },
  {
    id: 'img-3',
    shortName: '16-bbe0d23b (2K)',
    url: 'https://i.ibb.co/jvbCRChQ/16-png-bbe0d23b-2-K.jpg',
  },
  {
    id: 'img-4',
    shortName: '16-7ce5c088 (2K)',
    url: 'https://i.ibb.co/YB5Lhgkz/16-png-7ce5c088-2-K.jpg',
  },
  {
    id: 'img-5',
    shortName: 'download-1.png',
    url: 'https://i.ibb.co/zhQjCV29/download-1.png',
  },
  {
    id: 'img-6',
    shortName: 'download.png',
    url: 'https://i.ibb.co/gMMWvcMD/download.png',
  },
  {
    id: 'img-7',
    shortName: '11.png',
    url: 'https://i.ibb.co/8nfzsSbr/11.png',
  },
  {
    id: 'img-8',
    shortName: '12.png',
    url: 'https://i.ibb.co/F4V3Ff7P/12.png',
  },
  {
    id: 'img-9',
    shortName: 'Gemini-20260804',
    url: 'https://i.ibb.co/WNp9g1G6/Gemini-Generated-Image-mvmvwtmvmvwtmvmv-png-202608041853.jpg',
  },
];

export const OFFICIAL_MONOGRAM_URL = '/assets/hero/monogram.webp';
export const OFFICIAL_BOTTLE_BLACK_DARK = '/assets/bottles/bottle-black-dark.webp';
export const OFFICIAL_BOTTLE_BEIGE_DARK = '/assets/bottles/bottle-beige-dark.webp';
export const OFFICIAL_BOTTLE_BLACK_LIGHT = '/assets/bottles/bottle-black-light.webp';
export const OFFICIAL_BOTTLE_BEIGE_LIGHT = '/assets/bottles/bottle-beige-light.webp';
export const OFFICIAL_BOTTLE_BLACK_CUTOUT = OFFICIAL_BOTTLE_BLACK_DARK;
export const OFFICIAL_BOTTLE_BEIGE_CUTOUT = OFFICIAL_BOTTLE_BEIGE_DARK;

export const OFFICIAL_HERO_DARK_URL = '/assets/hero/hero-dark.webp';
export const OFFICIAL_HERO_LIGHT_URL = '/assets/hero/hero-light.webp';
export const OFFICIAL_LOGO_CREST_URL = '/assets/hero/logo-crest.webp';

export const DEFAULT_BRAND_ASSETS: Partial<Record<AssetSlotKey, string>> = {
  heroDark: OFFICIAL_HERO_DARK_URL,
  heroLight: OFFICIAL_HERO_LIGHT_URL,
  bottleBlackDark: OFFICIAL_BOTTLE_BLACK_DARK,
  bottleBeigeDark: OFFICIAL_BOTTLE_BEIGE_DARK,
  bottleBlackLight: OFFICIAL_BOTTLE_BLACK_LIGHT,
  bottleBeigeLight: OFFICIAL_BOTTLE_BEIGE_LIGHT,
  monogramDark: OFFICIAL_MONOGRAM_URL,
  monogramLight: OFFICIAL_MONOGRAM_URL,
  logoFullDark: OFFICIAL_LOGO_CREST_URL,
  logoFullLight: OFFICIAL_LOGO_CREST_URL,
  wordmarkDark: OFFICIAL_MONOGRAM_URL,
};

export const ASSET_SLOT_META: AssetSlotMeta[] = [
  {
    key: 'heroDark',
    theme: 'dark',
    defaultPathLabel: OFFICIAL_HERO_DARK_URL,
    label: {
      ar: 'بانر الواجهة الرئيسية — 4 عطور (داكن)',
      fr: 'Bannière Hero — 4 Parfums (Sombre)',
      en: 'Hero Banner — 4 Bottles (Dark)',
    },
  },
  {
    key: 'heroLight',
    theme: 'light',
    defaultPathLabel: OFFICIAL_HERO_LIGHT_URL,
    label: {
      ar: 'بانر الواجهة الرئيسية — 4 عطور (فاتح)',
      fr: 'Bannière Hero — 4 Parfums (Clair)',
      en: 'Hero Banner — 4 Bottles (Light)',
    },
  },
  {
    key: 'heroVideo',
    theme: 'dark',
    defaultPathLabel: 'MP4 / WebM URL (اختياري لفيديو سينمائي صامت في الواجهة)',
    label: {
      ar: 'فيديو سينمائي للواجهة الأولى (MP4 / WebM — اختياري)',
      fr: 'Vidéo Cinéma Hero (MP4 / WebM — Optionnel)',
      en: 'Hero Cinema Video Loop (MP4 / WebM — Optional)',
    },
  },
  {
    key: 'bottleBlackDark',
    theme: 'dark',
    defaultPathLabel: OFFICIAL_BOTTLE_BLACK_DARK,
    label: {
      ar: 'قارورة عطر سوداء مفرّغة (ليل / داكن)',
      fr: 'Flacon Noir Détouré (Nuit / Sombre)',
      en: 'Cutout Black Bottle (Night / Dark)',
    },
  },
  {
    key: 'bottleBeigeDark',
    theme: 'dark',
    defaultPathLabel: OFFICIAL_BOTTLE_BEIGE_DARK,
    label: {
      ar: 'قارورة عطر بيج مفرّغة (ليل / داكن)',
      fr: 'Flacon Beige Détouré (Nuit / Sombre)',
      en: 'Cutout Beige Bottle (Night / Dark)',
    },
  },
  {
    key: 'bottleBlackLight',
    theme: 'light',
    defaultPathLabel: OFFICIAL_BOTTLE_BLACK_LIGHT,
    label: {
      ar: 'قارورة عطر سوداء مفرّغة (نهار / فاتح)',
      fr: 'Flacon Noir Détouré (Jour / Clair)',
      en: 'Cutout Black Bottle (Day / Light)',
    },
  },
  {
    key: 'bottleBeigeLight',
    theme: 'light',
    defaultPathLabel: OFFICIAL_BOTTLE_BEIGE_LIGHT,
    label: {
      ar: 'قارورة عطر بيج مفرّغة (نهار / فاتح)',
      fr: 'Flacon Beige Détouré (Jour / Clair)',
      en: 'Cutout Beige Bottle (Day / Light)',
    },
  },
  {
    key: 'monogramDark',
    theme: 'dark',
    defaultPathLabel: OFFICIAL_MONOGRAM_URL,
    label: {
      ar: 'المونوغرام MH للواجهة (داكن)',
      fr: 'Monogramme MH (Sombre)',
      en: 'MH Monogram (Dark)',
    },
  },
  {
    key: 'monogramLight',
    theme: 'light',
    defaultPathLabel: OFFICIAL_MONOGRAM_URL,
    label: {
      ar: 'المونوغرام MH للواجهة (فاتح)',
      fr: 'Monogramme MH (Clair)',
      en: 'MH Monogram (Light)',
    },
  },
  {
    key: 'logoFullDark',
    theme: 'dark',
    defaultPathLabel: OFFICIAL_LOGO_CREST_URL,
    label: {
      ar: 'الشعار الكامل (داكن — احتياطي)',
      fr: 'Logo Complet (Sombre)',
      en: 'Full Logo (Dark)',
    },
  },
  {
    key: 'logoFullLight',
    theme: 'light',
    defaultPathLabel: OFFICIAL_LOGO_CREST_URL,
    label: {
      ar: 'الشعار الكامل (فاتح — احتياطي)',
      fr: 'Logo Complet (Clair)',
      en: 'Full Logo (Light)',
    },
  },
  {
    key: 'wordmarkDark',
    theme: 'dark',
    defaultPathLabel: OFFICIAL_MONOGRAM_URL,
    label: {
      ar: 'الاسم الذهبي MAISON HARMANE',
      fr: 'Wordmark Doré MAISON HARMANE',
      en: 'Gold Wordmark MAISON HARMANE',
    },
  },
];

export const ASSET_PAIR_FALLBACK: Partial<Record<AssetSlotKey, AssetSlotKey>> = {
  bottleBlackDark: 'bottleBlackLight',
  bottleBlackLight: 'bottleBlackDark',
  bottleBeigeDark: 'bottleBeigeLight',
  bottleBeigeLight: 'bottleBeigeDark',
  logoFullDark: 'logoFullLight',
  logoFullLight: 'logoFullDark',
  monogramDark: 'monogramLight',
  monogramLight: 'monogramDark',
};

export function getBottleSlotKey(bottleColor: BottleColor, theme: Theme): AssetSlotKey {
  if (bottleColor === 'beige') {
    return theme === 'dark' ? 'bottleBeigeDark' : 'bottleBeigeLight';
  }
  return theme === 'dark' ? 'bottleBlackDark' : 'bottleBlackLight';
}

export const BEST_SELLER_SKUS = [
  'MH-BAC-32',
  'MH-KHA-12',
  'MH-DIO-03',
  'MH-CRE-02',
  'MH-KAY-16',
  'MH-YSL-18',
];

export const NEW_ARRIVAL_SKUS = [
  'MH-IMP-27',
  'MH-GHO-31',
  'MH-PRA-23',
  'MH-NIS-10',
  'MH-SCA-33',
  'MH-BOR-28',
  'MH-MOD-29',
  'MH-BUR-25',
];

export interface OccasionCuration {
  id: 'evening' | 'daily' | 'gift' | 'summer';
  title: TrilingualText;
  subtitle: TrilingualText;
  bottlePreview: BottleColor;
  skus: string[];
}

export const OCCASION_CURATIONS: OccasionCuration[] = [
  {
    id: 'evening',
    title: {
      ar: 'للسهرات والمناسبات',
      fr: 'Soirées & Galas',
      en: 'Evening & Occasions',
    },
    subtitle: {
      ar: 'فوحان ملكي وثبات يدوم حتى الصباح',
      fr: 'Sillage royal & tenue intense jusqu’à l’aube',
      en: 'Royal sillage & intense all-night presence',
    },
    bottlePreview: 'black',
    skus: [
      'MH-BAC-32',
      'MH-KHA-12',
      'MH-IMP-27',
      'MH-TOM-06',
      'MH-LAT-26',
      'MH-DIO-03',
      'MH-YSL-18',
      'MH-SCA-33',
      'MH-VER-30',
      'MH-YSL-20',
    ],
  },
  {
    id: 'daily',
    title: {
      ar: 'للعمل واليوميات',
      fr: 'Bureau & Quotidien',
      en: 'Daily & Signature',
    },
    subtitle: {
      ar: 'أناقة متوازنة وحضور راقٍ طوال اليوم',
      fr: 'Élégance maîtrisée du matin au soir',
      en: 'Refined elegance from morning to dusk',
    },
    bottlePreview: 'black',
    skus: [
      'MH-BLE-01',
      'MH-CRE-02',
      'MH-NIS-10',
      'MH-COC-22',
      'MH-DIO-08',
      'MH-BOR-28',
      'MH-AMO-04',
      'MH-PRA-23',
      'MH-MOD-29',
    ],
  },
  {
    id: 'gift',
    title: {
      ar: 'هدايا فاخرة',
      fr: 'Idées Cadeaux',
      en: 'Luxury Gifting',
    },
    subtitle: {
      ar: 'اختيارات فاخرة مضمونة الإعجاب',
      fr: 'Valeurs sûres élégantes et raffinées',
      en: 'Universally loved luxury fragrance icons',
    },
    bottlePreview: 'beige',
    skus: [
      'MH-BAC-32',
      'MH-KAY-16',
      'MH-KHA-12',
      'MH-GHO-31',
      'MH-CRE-02',
      'MH-PRA-23',
      'MH-YSL-18',
      'MH-BUR-25',
    ],
  },
  {
    id: 'summer',
    title: {
      ar: 'انتعاش الصيف',
      fr: 'Fraîcheur d’Été',
      en: 'Summer & Fresh',
    },
    subtitle: {
      ar: 'حمضيات صقلية وزهور مشرقة للأجواء الدافئة',
      fr: 'Agrumes de Sicile & notes marines lumineuses',
      en: 'Sicilian citrus & crisp luminous accords',
    },
    bottlePreview: 'beige',
    skus: [
      'MH-ACQ-07',
      'MH-LIG-13',
      'MH-ESC-14',
      'MH-LIM-15',
      'MH-FLO-17',
      'MH-DIO-19',
      'MH-BLE-01',
      'MH-NIS-10',
      'MH-MOD-29',
    ],
  },
];

export const SCENT_FAMILIES: ScentFamily[] = [
  {
    id: 'oud',
    season: {
      ar: 'شتوي · مسائي ملكي',
      fr: 'Hiver · Soirée Royale',
      en: 'Winter · Royal Evening',
    },
    title: {
      ar: 'العود والشرقيات',
      fr: 'Oud & Orientaux',
      en: 'Oud & Oriental',
    },
    desc: {
      ar: 'نفحات العود الفاخر، الزعفران، العنبر الداكن والبخور الأصيل.',
      fr: 'Oud précieux, safran, ambre sombre et encens raffiné.',
      en: 'Rich oud wood, saffron, dark amber, and noble incense.',
    },
    skus: [
      'MH-TOM-06',
      'MH-LAT-26',
      'MH-IMP-27',
      'MH-BAC-32',
      'MH-BVL-05',
      'MH-KHA-12',
      'MH-GHO-31',
    ],
  },
  {
    id: 'vanilla',
    season: {
      ar: 'دافئ · جذاب طوال اليوم',
      fr: 'Chaud · Gourmand Addictif',
      en: 'Warm · All-Day Gourmand',
    },
    title: {
      ar: 'الفانيليا والكراميل',
      fr: 'Vanille & Gourmand',
      en: 'Vanilla & Gourmand',
    },
    desc: {
      ar: 'فانيليا مدغشقر، القهوة المحمصة، التوفي، العسل والتونكا الدافئة.',
      fr: 'Vanille de Madagascar, café torréfié, toffee, miel et tonka.',
      en: 'Madagascar vanilla, roasted coffee, toffee, honey, and tonka.',
    },
    skus: [
      'MH-KAY-16',
      'MH-YSL-20',
      'MH-DIO-21',
      'MH-STR-11',
      'MH-AZZ-09',
      'MH-KHA-12',
      'MH-BUR-25',
      'MH-SCA-33',
      'MH-PRA-23',
      'MH-YSL-18',
      'MH-GHO-31',
    ],
  },
  {
    id: 'fresh',
    season: {
      ar: 'صيفي · منعش يومي',
      fr: 'Été · Frais & Quotidien',
      en: 'Summer · Crisp Daily',
    },
    title: {
      ar: 'الحمضيات والانتعاش',
      fr: 'Agrumes & Fraîcheur',
      en: 'Fresh & Citrus',
    },
    desc: {
      ar: 'البرغموت، ليمون صقلية، نسيم البحر، الأناناس والزهور المشرقة.',
      fr: 'Bergamote, citron de Sicile, notes marines, ananas et fleurs.',
      en: 'Bergamot, Sicilian lemon, sea breeze, pineapple, and bright florals.',
    },
    skus: [
      'MH-BLE-01',
      'MH-CRE-02',
      'MH-ACQ-07',
      'MH-LIG-13',
      'MH-ESC-14',
      'MH-LIM-15',
      'MH-FLO-17',
      'MH-DIO-19',
      'MH-NIS-10',
      'MH-BOR-28',
      'MH-MOD-29',
      'MH-COC-22',
    ],
  },
  {
    id: 'woody',
    season: {
      ar: 'خريفي · رسمي وأنيق',
      fr: 'Automne · Élégant & Boisé',
      en: 'Autumn · Formal & Woody',
    },
    title: {
      ar: 'الأخشاب والتوابل',
      fr: 'Boisés & Épicés',
      en: 'Woody & Spicy',
    },
    desc: {
      ar: 'خشب الأرز، الصندل، نجيل الهند، الهيل والقرفة الفاخرة.',
      fr: 'Cèdre, bois de santal, vétiver, cardamome et cannelle noble.',
      en: 'Cedarwood, sandalwood, vetiver, cardamom, and noble spices.',
    },
    skus: [
      'MH-DIO-03',
      'MH-AMO-04',
      'MH-BVL-05',
      'MH-TOM-06',
      'MH-DIO-08',
      'MH-BOR-28',
      'MH-LIN-24',
      'MH-VER-30',
      'MH-IMP-27',
      'MH-NIS-10',
    ],
  },
];

export const PACK_PRESETS: PackPreset[] = [
  {
    id: 'PACK4-DISCOVERY-30',
    featured: true,
    size: '30ml',
    price: 200,
    regularPrice: 200,
    bottlePreview: 'mixed',
    skus: ['MH-BAC-32', 'MH-KHA-12', 'MH-DIO-03', 'MH-KAY-16'],
    tag: {
      ar: 'العرض الأكثر طلباً · توصيل مجاني',
      fr: 'Offre Best-Seller · Livraison Gratuite',
      en: 'Most Popular Offer · Free Shipping',
    },
    title: {
      ar: 'باك الاكتشاف الرباعي (4 عطور)',
      fr: 'Pack Découverte Quatuor (4 Parfums)',
      en: 'Discovery Quad Pack (4 Perfumes)',
    },
    desc: {
      ar: '4 قنينات بحجم 30ml من أشهر عطورنا بتركيز Extrait de Parfum مع توصيل مجاني لجميع مدن المغرب.',
      fr: '4 flacons 30ml de nos icônes en Extrait de Parfum avec livraison gratuite partout au Maroc.',
      en: '4 iconic 30ml Extrait de Parfum bottles with complimentary shipping across Morocco.',
    },
  },
  {
    id: 'PACK4-COUPLE-50',
    featured: false,
    size: '50ml',
    price: 280,
    regularPrice: 320,
    bottlePreview: 'couple',
    skus: ['MH-BLE-01', 'MH-CRE-02', 'MH-YSL-18', 'MH-COC-22'],
    tag: {
      ar: 'وفّر 40 درهم · توصيل مجاني',
      fr: 'Économisez 40 MAD · Livraison Gratuite',
      en: 'Save 40 MAD · Free Shipping',
    },
    title: {
      ar: 'باك له ولها الرباعي (4 × 50ml)',
      fr: 'Pack Lui & Elle Quatuor (4 × 50ml)',
      en: 'His & Hers Quad Pack (4 × 50ml)',
    },
    desc: {
      ar: 'عطران رجاليان + عطران نسائيان بحجم 50ml — مثالي للثنائي والهدايا الفاخرة.',
      fr: '2 parfums Homme + 2 parfums Femme en 50ml — idéal pour offrir.',
      en: '2 Men scents + 2 Women scents in 50ml — ideal for couples & gifting.',
    },
  },
  {
    id: 'PACK4-ROYAL-100',
    featured: false,
    size: '100ml',
    price: 420,
    regularPrice: 480,
    bottlePreview: 'royal',
    skus: ['MH-TOM-06', 'MH-IMP-27', 'MH-PRA-23', 'MH-STR-11'],
    tag: {
      ar: 'وفّر 60 درهم · تغليف هدية مجاني',
      fr: 'Économisez 60 MAD · Coffret Cadeau',
      en: 'Save 60 MAD · Free Gift Wrap',
    },
    title: {
      ar: 'باك التميز الملكي (4 × 100ml)',
      fr: 'Pack Excellence Royale (4 × 100ml)',
      en: 'Royal Collection Pack (4 × 100ml)',
    },
    desc: {
      ar: '4 قنينات كبيرة 100ml تدوم لشهور طويلة بتركيز Extrait de Parfum مع توصيل مجاني وتغليف فاخر.',
      fr: '4 grands flacons 100ml longue tenue en Extrait de Parfum avec livraison gratuite.',
      en: '4 full-size 100ml Extrait de Parfum bottles for months of luxury + free shipping.',
    },
  },
];

export interface MaisonHarmaneReview {
  id: number;
  customerName: string;
  city: string;
  channel: string;
  rating: number;
  comment: string;
}

export const maisonHarmaneReviews: MaisonHarmaneReview[] = [
  {
    id: 1,
    customerName: 'أم تاج الدين',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      'السلام أختي، كيف دايرة بخير لاباس عليك؟ بغيت نشكرك على هادوك الروائح، الصراحة شهادة حق والله جاو واعرين، كيستاهلوا أكثر من الثمن اللي كتبيعيهم به، والله إلا رخاص والله، شكراً بزاف.',
  },
  {
    id: 2,
    customerName: 'سائق طاكسي',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      'السلام عليكم، الله يبارك فيك أخويا، بغيت نشكرك عليها بزاف، لا لا أخويا تبارك الله زوينة زوينة اللهم بارك.',
  },
  {
    id: 3,
    customerName: 'هند',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      'سلام أختي، كيف دايرة لاباس عليك بخير؟ الصراحة أختي هاديك الريحة اللي خديت من عندك أختي زوينة الصراحة، والله إلا شي حاجة مزيانة، الله يسهل عليك أختي. بالعكس والله إلا قنعاتني قسماً بالله، أنا كون ما كانتش قنعاتني كاع ما نقولها لك كاع. الصراحة أختي الله يعطيك الصحة.',
  },
  {
    id: 4,
    customerName: 'شيماء أم طه',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      'بصراحة أختي روائحك فنين واعرين بزاف عجبوني خطيرين، والله حتى البنات اللي خداو عندك شكروا روائحك بزاف.',
  },
  {
    id: 5,
    customerName: 'زينب',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      'سلام، نزهة؟ كي دايرا؟ لاباس؟ بخير؟ كلشي مزيان؟ أختي، داكشي اللي كنت باغا راني لقيت حسن منو. وشنو هاد الروايح غزالين! أويلي، ما كنتش عارفة عندك هاد الروايح. وفنين، بقيت غي تانهز تنقول لماما. دابا خديت أربعة. ماما خدات وحدة، حيت ما تتشمش، مشا ليها الشم. كلشي زوين، كلشي غزال. غنشوف صحاباتي، غنشوف صحابات ماما. تبارك الله عليك، و حق الله.',
  },
  {
    id: 6,
    customerName: 'زينب',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      "Bonsoir madame bghit nchkrek 3la les parfums franchement 3jbuni bzaaaf !!! il est encore mieux que ce a quoi je m'attendais lay3tik s7a tibqaw on dirait les originaux 🥰",
  },
  {
    id: 7,
    customerName: 'زبون ••• 622',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment: 'شهادة حق نقولها واعرة بحالا أوريجنال ❤️',
  },
  {
    id: 8,
    customerName: 'فاطمة',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      'La tabraklah walh riha zawina oga3 rawyah wlh oana fch rachtaha liya sara oba9at dakchi lch galt lik jibiha liya',
  },
  {
    id: 9,
    customerName: 'أم تاج الدين',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment:
      'لبنات شهادة حق والله مكنعرف هاد السيدة وليوم خديت من عندها والله حتا واعرين ورخاص يستاهلو كتر من تمنهم',
  },
  {
    id: 10,
    customerName: 'سهيلة',
    city: 'الدار البيضاء',
    channel: 'واتساب',
    rating: 5.0,
    comment: 'صراحة روايح ديالك زوينين وشي حاجة لي ماكتفرقش بين اروجينال',
  },
];

export const FAQ_DATA: Array<{ q: TrilingualText; a: TrilingualText }> = [
  {
    q: {
      ar: 'كم تدوم مدة ثبات عطور دار حرمن؟',
      fr: 'Quelle est la tenue des parfums Maison Harmane ?',
      en: 'How long do Maison Harmane perfumes last?',
    },
    a: {
      ar: 'جميع عطورنا مُحضّرة بتركيز 30% Extrait de Parfum، مما يمنحها ثباتاً قوياً يتراوح عادةً بين 8 إلى 12 ساعة على البشرة وقد يصل إلى 24 ساعة على الملابس حسب نوع القماش.',
      fr: 'Tous nos parfums sont formulés en Extrait de Parfum (30%), offrant une tenue moyenne de 8 à 12 heures sur peau et jusqu’à 24 heures sur textile selon le tissu.',
      en: 'All our fragrances are crafted in 30% Extrait de Parfum, offering 8–12 hours on skin and up to 24 hours on fabrics depending on skin chemistry and material.',
    },
  },
  {
    q: {
      ar: 'ما هي الأحجام والأسعار المتوفرة حالياً للطلب؟',
      fr: 'Quels formats et prix sont actuellement disponibles ?',
      en: 'Which bottle sizes and prices are currently available to order?',
    },
    a: {
      ar: 'يتوفر حالياً للطلب الفوري عبر جميع العطور الـ 33 حجم 30ml بـ 50 درهم، وباقة 4 عطور × 30ml بـ 200 درهم مع توصيل مجاني، وصندوق التجربة الملكي (10 عطور × 5ml) بـ 130 درهم. أما حجما 50ml (80 درهم) و100ml (120 درهم) فهما قريباً.',
      fr: 'Sont disponibles immédiatement sur nos 33 parfums : le format 30ml à 50 MAD, le Pack 4×30ml à 200 MAD (livraison offerte) et le Coffret Découverte (10×5ml) à 130 MAD. Les formats 50ml (80 MAD) et 100ml (120 MAD) arrivent prochainement.',
      en: 'Available for immediate COD order across all 33 perfumes: 30ml bottles (50 MAD), 4×30ml Pack (200 MAD with free delivery), and the Royal Discovery Box (10×5ml for 130 MAD). 50ml (80 MAD) and 100ml (120 MAD) bottles are coming soon.',
    },
  },
  {
    q: {
      ar: 'كم تكلفة التوصيل وكم تستغرق مدة الشحن في المغرب؟',
      fr: 'Quels sont les frais et délais de livraison au Maroc ?',
      en: 'How much is shipping and how long does delivery take in Morocco?',
    },
    a: {
      ar: 'التوصيل مجاني لجميع مدن المغرب للطلبات ابتداءً من 200 درهم (بما في ذلك باقات 4 عطور). للطلبات أقل من 200 درهم، التوصيل هو 20 درهم داخل الدار البيضاء و40 درهم لباقي المدن خلال 24 إلى 72 ساعة عمل.',
      fr: 'La livraison est offerte partout au Maroc dès 200 MAD (y compris les packs de 4 parfums). En dessous de 200 MAD, les frais sont de 20 MAD à Casablanca et 40 MAD dans les autres villes sous 24h à 72h ouvrées.',
      en: 'Shipping is free across Morocco on orders of 200 MAD or more (including all 4-perfume packs). Under 200 MAD, delivery is 20 MAD in Casablanca and 40 MAD nationwide within 24–72 business hours.',
    },
  },
  {
    q: {
      ar: 'هل يمكن فحص الطلبية قبل الدفع عند الاستلام؟',
      fr: 'Puis-je vérifier mon colis avant de payer à la livraison ?',
      en: 'Can I inspect my parcel before paying on delivery?',
    },
    a: {
      ar: 'نعم بالتأكيد! نعتمد الدفع نقداً عند الاستلام (Cash on Delivery) بدون بطاقة بنكية في جميع مدن المغرب، مع حق المعاينة البصرية للطرد والتأكد من مطابقة أسماء العطور وسلامة القنينات المغلقة قبل الدفع للموزّع (دون فتح أو رش القنينات).',
      fr: 'Oui absolument ! Vous réglez en espèces à la livraison sans carte bancaire, avec droit de vérification visuelle du colis (conformité des références et intégrité des flacons scellés, sans vaporiser) avant de payer le livreur.',
      en: 'Yes! You pay cash on delivery with no bank card required, with the right to visually inspect your parcel to verify correct fragrance names and intact sealed bottles before paying the courier (without unsealing or spraying).',
    },
  },
  {
    q: {
      ar: 'ما هي الفئات العطرية وهل عطور دار حرمن مستقلة؟',
      fr: 'Quelles catégories proposez-vous et les créations sont-elles indépendantes ?',
      en: 'What fragrance categories do you offer and are they independent?',
    },
    a: {
      ar: 'تضم مجموعتنا 33 تركيبة عطرية خاصة بدار حرمن بتركيز 30% Extrait de Parfum: 11 عطراً للرجال، 16 عطراً للنساء، و6 عطور للجنسين (Unisex). دار حرمن علامة مغربية مستقلة تماماً تقدم عطورها بأسمائها وعبواتها الحصرية دون أي ارتباط بماركات خارجية.',
      fr: 'Notre collection réunit 33 créations Maison Harmane en Extrait de Parfum 30% : 11 pour Homme, 16 pour Femme et 6 Unisexe. Maison Harmane est une maison marocaine totalement indépendante, sans affiliation avec des marques tierces.',
      en: 'Our collection features 33 proprietary Maison Harmane 30% Extrait de Parfum creations: 11 Men, 16 Women, and 6 Unisex. Maison Harmane is a fully independent Moroccan perfume house with no affiliation with third-party brands.',
    },
  },
  {
    q: {
      ar: 'هل يمكنني استبدال أو إرجاع العطر بعد الاستلام وكيف يتم استرداد المبلغ؟',
      fr: 'Puis-je échanger ou retourner un parfum et comment fonctionne le remboursement ?',
      en: 'Can I return or exchange a bottle after delivery and how do refunds work?',
    },
    a: {
      ar: 'نعم، وفق قانون حماية المستهلك (31-08) يمكنك طلب استبدال أو إرجاع أي قنينة غير مفتوحة وفي غلافها الأصلي خلال 7 أيام من الاستلام عبر التواصل على +212 750 110 111. في حال وجود كسر أو خطأ في الطلب يكون الاستبدال مجانياً 100%؛ وفي حال تغيير الرأي يتحمل الزبون رسوم شحن الإرجاع (20–40 درهم) ويُردّ المبلغ عبر تحويل بنكي أو وكالة تحويل خلال 15 يوماً كحد أقصى.',
      fr: 'Oui, selon la loi 31-08, tout flacon non ouvert dans son emballage scellé peut être échangé ou retourné sous 7 jours via le +212 750 110 111. Tout article endommagé ou erroné est remplacé 100% gratuitement ; pour un simple changement d’avis, les frais de retour (20–40 MAD) restent à votre charge et le remboursement est effectué par virement ou transfert sous 15 jours maximum.',
      en: 'Yes, under Law 31-08, any unopened bottle in original sealed packaging can be returned or exchanged within 7 days by contacting +212 750 110 111. Damaged or wrong items are replaced 100% free; for change-of-mind returns, return shipping (20–40 MAD) applies and refunds are sent via bank or cash transfer within 15 days.',
    },
  },
  {
    q: {
      ar: 'كيف يتم تأكيد الطلب وماذا يحدث إذا فاتتني مكالمة الموزّع؟',
      fr: 'Comment la commande est-elle confirmée et que faire en cas d’appel manqué du livreur ?',
      en: 'How is my order confirmed and what if I miss the courier call?',
    },
    a: {
      ar: 'بعد إرسال الطلب يتواصل معك فريقنا خلال ساعات العمل عبر الهاتف أو الواتساب (+212 750 110 111) لتأكيد العنوان والعطور قبل الشحن. وعند الوصول، يتصل بك الموزّع قبل التسليم؛ وإذا فاتتك المكالمة يمكنك معاودة الاتصال به أو مراسلتنا على الواتساب لإعادة جدولة التسليم مجاناً.',
      fr: 'Après votre commande, notre équipe vous contacte aux heures ouvrées par téléphone ou WhatsApp (+212 750 110 111) pour confirmer l’adresse avant expédition. Le livreur vous appelle avant son arrivée ; en cas d’appel manqué, contactez-nous sur WhatsApp pour reprogrammer gratuitement.',
      en: 'After ordering, our team calls or messages you on WhatsApp (+212 750 110 111) during business hours to confirm before dispatch. The courier calls ahead of arrival; if you miss the call, message us on WhatsApp to reschedule at no extra fee.',
    },
  },
  {
    q: {
      ar: 'ماذا أفعل إذا نسيت رقم تتبع طلبي؟',
      fr: 'Que faire si j’ai perdu mon code de suivi de commande ?',
      en: 'What if I lost my order tracking code?',
    },
    a: {
      ar: 'إذا لم تجد رمز الطلب الذي يبدأ بـ MH-، يكفي مراسلتنا برقم هاتفك عبر الواتساب الرسمي (+212 750 110 111) أو الضغط على زر «استرجعه فوراً عبر واتساب» في قسم تتبع الطلب لنزودك فوراً بحالة الشحنة.',
      fr: 'Si vous avez perdu votre code commençant par MH-, envoyez simplement votre numéro de téléphone sur notre WhatsApp officiel (+212 750 110 111) ou cliquez sur « Récupérer sur WhatsApp » dans la section suivi.',
      en: 'If you misplaced your MH- order code, simply send your phone number on our official WhatsApp (+212 750 110 111) or tap "Recover via WhatsApp" in the Order Tracking section for an immediate status update.',
    },
  },
  {
    q: {
      ar: 'هل العطور آمنة على البشرة الحساسة وما هي طريقة الاستخدام المثلى؟',
      fr: 'Les parfums conviennent-ils aux peaux sensibles et comment bien les appliquer ?',
      en: 'Are the perfumes safe for sensitive skin and how should they be applied?',
    },
    a: {
      ar: 'تُحضّر تركيباتنا بزيوت عطرية عالية النقاء وكحول عطري تجميلي مخصّص للعطور. لأصحاب البشرة الحساسة، نوصي باختبار رشة صغيرة على المعصم أولاً أو رش العطر مباشرة على الملابس من مسافة 15–20 سم مع تجنب ملامسة العينين.',
      fr: 'Nos formules associent huiles parfumées de haute pureté et alcool cosmétique dédié à la parfumerie. Pour les peaux sensibles, nous conseillons un test sur une petite zone du poignet ou une vaporisation sur les vêtements à 15–20 cm, loin des yeux.',
      en: 'Our blends use high-purity fragrance oils and cosmetic-grade perfumery alcohol. For sensitive skin, we recommend a small wrist patch test first or spraying onto clothing from 15–20 cm away while avoiding eye contact.',
    },
  },
];

export const PERFUMES: Perfume[] = [
  // A) MEN (11 — Black Bottle)
  {
    sku: 'MH-BLE-01',
    name: 'Harmane Bleu',
    localizedName: { ar: 'حرمن بلو', fr: 'Harmane Bleu', en: 'Harmane Bleu' },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'الجريب فروت، الليمون، النعناع، الفلفل الوردي',
      fr: 'Pamplemousse, Citron, Menthe, Poivre rose',
      en: 'Grapefruit, Lemon, Mint, Pink Pepper',
    },
    heart: {
      ar: 'الزنجبيل، جوزة الطيب، الياسمين',
      fr: 'Gingembre, Noix de muscade, Jasmin',
      en: 'Ginger, Nutmeg, Jasmine',
    },
    base: {
      ar: 'البخور، العنبر، خشب الأرز، خشب الصندل، الباتشولي',
      fr: 'Encens, Ambre, Cèdre, Bois de santal, Patchouli',
      en: 'Incense, Amber, Cedar, Sandalwood, Patchouli',
    },
  },
  {
    sku: 'MH-CRE-02',
    name: 'Harmane Aventus',
    localizedName: { ar: 'حرمن أفينتوس', fr: 'Harmane Aventus', en: 'Harmane Aventus' },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'الأناناس، البرغموت، الكشمش الأسود، التفاح',
      fr: 'Ananas, Bergamote, Cassis, Pomme',
      en: 'Pineapple, Bergamot, Black Currant, Apple',
    },
    heart: {
      ar: 'خشب البتولا، الباتشولي، الياسمين المغربي، الورد',
      fr: 'Bouleau, Patchouli, Jasmin marocain, Rose',
      en: 'Birch, Patchouli, Moroccan Jasmine, Rose',
    },
    base: {
      ar: 'المسك، طحلب البلوط، الآمبرغريس، الفانيليا',
      fr: 'Musc, Mousse de chêne, Ambre gris, Vanille',
      en: 'Musk, Oakmoss, Ambergris, Vanilla',
    },
  },
  {
    sku: 'MH-DIO-03',
    name: 'Harmane Sauvage Elixir',
    localizedName: {
      ar: 'حرمن سوفاج إلكسير',
      fr: 'Harmane Sauvage Élixir',
      en: 'Harmane Sauvage Elixir',
    },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'القرفة، جوزة الطيب، الهيل، الجريب فروت',
      fr: 'Cannelle, Noix de muscade, Cardamome, Pamplemousse',
      en: 'Cinnamon, Nutmeg, Cardamom, Grapefruit',
    },
    heart: { ar: 'الخزامى (اللافندر)', fr: 'Lavande', en: 'Lavender' },
    base: {
      ar: 'عرق السوس، خشب الصندل، العنبر، الباتشولي، نجيل الهند',
      fr: 'Réglisse, Bois de santal, Ambre, Patchouli, Vétiver',
      en: 'Licorice, Sandalwood, Amber, Patchouli, Vetiver',
    },
  },
  {
    sku: 'MH-AMO-04',
    name: 'Harmane Reflection',
    localizedName: { ar: 'حرمن ريفليكشن', fr: 'Harmane Réflexion', en: 'Harmane Reflection' },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'إكليل الجبل، الفلفل الوردي، أوراق البرتقال المر',
      fr: "Romarin, Poivre rose, Feuilles d'oranger amer",
      en: 'Rosemary, Pink Pepper, Bitter Orange Leaves',
    },
    heart: {
      ar: 'الياسمين، زهر البرتقال (النيرولي)، جذور السوسن',
      fr: "Jasmin, Néroli, Racine d'iris",
      en: 'Jasmine, Neroli, Orris Root',
    },
    base: {
      ar: 'خشب الصندل، نجيل الهند، خشب الأرز، الباتشولي',
      fr: 'Bois de santal, Vétiver, Cèdre, Patchouli',
      en: 'Sandalwood, Vetiver, Cedar, Patchouli',
    },
  },
  {
    sku: 'MH-BVL-05',
    name: 'Harmane Man In Black',
    localizedName: {
      ar: 'حرمن مان إن بلاك',
      fr: 'Harmane Man In Black',
      en: 'Harmane Man In Black',
    },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'التوابل الدافئة، التبغ، نفحات العنبر الداكنة',
      fr: 'Épices chaudes, Tabac, Notes ambrées sombres',
      en: 'Warm Spices, Tobacco, Dark Amber Notes',
    },
    heart: {
      ar: 'الجلد، زهر مسك الروم، السوسن',
      fr: 'Cuir, Tubéreuse, Iris',
      en: 'Leather, Tuberose, Iris',
    },
    base: {
      ar: 'حبوب التونكا، خشب الغاياك، الجاوي (البنزوين)',
      fr: 'Fève tonka, Bois de gaïac, Benjoin',
      en: 'Tonka Bean, Guaiac Wood, Benzoin',
    },
  },
  {
    sku: 'MH-TOM-06',
    name: 'Harmane Oud Wood',
    localizedName: { ar: 'حرمن عود وود', fr: 'Harmane Oud Wood', en: 'Harmane Oud Wood' },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'الهيل، خشب الورد البرازيلي، الفلفل الصيني',
      fr: 'Cardamome, Bois de rose, Poivre du Sichuan',
      en: 'Cardamom, Brazilian Rosewood, Sichuan Pepper',
    },
    heart: {
      ar: 'خشب العود، خشب الصندل، نجيل الهند',
      fr: 'Bois de oud, Bois de santal, Vétiver',
      en: 'Agarwood (Oud), Sandalwood, Vetiver',
    },
    base: {
      ar: 'حبوب التونكا، الفانيليا، العنبر',
      fr: 'Fève tonka, Vanille, Ambre',
      en: 'Tonka Bean, Vanilla, Amber',
    },
  },
  {
    sku: 'MH-ACQ-07',
    name: 'Harmane Aqua Profumo',
    localizedName: {
      ar: 'حرمن أكوا بروفومو',
      fr: 'Harmane Aqua Profumo',
      en: 'Harmane Aqua Profumo',
    },
    category: 'men',
    defaultBottle: 'black',
    top: { ar: 'نسيم البحر، البرغموت', fr: 'Notes marines, Bergamote', en: 'Sea Notes, Bergamot' },
    heart: {
      ar: 'إكليل الجبل، المريمية، إبرة الراعي',
      fr: 'Romarin, Sauge, Géranium',
      en: 'Rosemary, Sage, Geranium',
    },
    base: { ar: 'البخور، الباتشولي', fr: 'Encens, Patchouli', en: 'Incense, Patchouli' },
  },
  {
    sku: 'MH-DIO-08',
    name: 'Harmane Homme Intense',
    localizedName: {
      ar: 'حرمن أوم إنتنس',
      fr: 'Harmane Homme Intense',
      en: 'Harmane Homme Intense',
    },
    category: 'men',
    defaultBottle: 'black',
    top: { ar: 'الخزامى (اللافندر)', fr: 'Lavande', en: 'Lavender' },
    heart: {
      ar: 'السوسن، الأمبريت (مسك النبات)، الكمثرى',
      fr: 'Iris, Ambrette, Poire',
      en: 'Iris, Ambrette (Musk Mallow), Pear',
    },
    base: {
      ar: 'خشب الأرز من فرجينيا، نجيل الهند',
      fr: 'Cèdre de Virginie, Vétiver',
      en: 'Virginia Cedar, Vetiver',
    },
  },
  {
    sku: 'MH-AZZ-09',
    name: 'Harmane Most Wanted',
    localizedName: { ar: 'حرمن موست وانتد', fr: 'Harmane Most Wanted', en: 'Harmane Most Wanted' },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'الهيل الأخضر الحار',
      fr: 'Cardamome verte épicée',
      en: 'Spicy Green Cardamom',
    },
    heart: {
      ar: 'التوفي (الكراميل الدافئ)',
      fr: 'Toffee (Caramel chaud)',
      en: 'Warm Toffee Caramel',
    },
    base: { ar: 'خشب العنبر', fr: 'Bois ambré', en: 'Amberwood' },
  },
  {
    sku: 'MH-STR-11',
    name: 'Harmane Stronger Intensely',
    localizedName: {
      ar: 'حرمن سترونجر إنتنسلي',
      fr: 'Harmane Stronger Intensely',
      en: 'Harmane Stronger Intensely',
    },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'الفلفل الوردي، العرعر، البنفسج',
      fr: 'Poivre rose, Genévrier, Violette',
      en: 'Pink Pepper, Juniper, Violet',
    },
    heart: {
      ar: 'التوفي، القرفة، الخزامى، المريمية',
      fr: 'Toffee, Cannelle, Lavande, Sauge',
      en: 'Toffee, Cinnamon, Lavender, Sage',
    },
    base: {
      ar: 'الفانيليا، العنبر، حبوب التونكا، الجلد المدبوغ',
      fr: 'Vanille, Ambre, Fève tonka, Daim',
      en: 'Vanilla, Amber, Tonka Bean, Suede',
    },
  },
  {
    sku: 'MH-BOR-28',
    name: 'Harmane Roma Uomo',
    localizedName: { ar: 'حرمن روما أومو', fr: 'Harmane Roma Uomo', en: 'Harmane Roma Uomo' },
    category: 'men',
    defaultBottle: 'black',
    top: {
      ar: 'النوتات المعدنية، أوراق البنفسج، الملح',
      fr: 'Notes minérales, Feuille de violette, Sel',
      en: 'Mineral Notes, Violet Leaf, Salt',
    },
    heart: { ar: 'الزنجبيل، المريمية', fr: 'Gingembre, Sauge', en: 'Ginger, Sage' },
    base: {
      ar: 'النوتات الخشبية، نجيل الهند',
      fr: 'Notes boisées, Vétiver',
      en: 'Woody Notes, Vetiver',
    },
  },

  // B) WOMEN (16 — Champagne Beige Bottle)
  {
    sku: 'MH-LIG-13',
    name: 'Harmane Light Blue',
    localizedName: { ar: 'حرمن لايت بلو', fr: 'Harmane Light Blue', en: 'Harmane Light Blue' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'ليمون صقلية، التفاح الأخضر، خشب الأرز، زهرة الجرس',
      fr: 'Citron de Sicile, Pomme verte, Cèdre, Campanule',
      en: 'Sicilian Lemon, Green Apple, Cedar, Bellflower',
    },
    heart: {
      ar: 'الخيزران، الياسمين، الورد الأبيض',
      fr: 'Bambou, Jasmin, Rose blanche',
      en: 'Bamboo, Jasmine, White Rose',
    },
    base: {
      ar: 'خشب الأرز، المسك، العنبر',
      fr: 'Cèdre, Musc, Ambre',
      en: 'Cedar, Musk, Amber',
    },
  },
  {
    sku: 'MH-ESC-14',
    name: 'Harmane Taj Sunset',
    localizedName: { ar: 'حرمن تاج صنست', fr: 'Harmane Taj Sunset', en: 'Harmane Taj Sunset' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'المانجو، النكتارين، البرتقال الأحمر',
      fr: 'Mangue, Nectarine, Orange sanguine',
      en: 'Mango, Nectarine, Blood Orange',
    },
    heart: {
      ar: 'توت العليق، التفاح النجمي، زنبق الماء، اللوتس',
      fr: 'Framboise, Carambole, Nénuphar, Lotus',
      en: 'Raspberry, Star Apple, Water Lily, Lotus',
    },
    base: {
      ar: 'جوز الهند، المسك، خشب الصندل',
      fr: 'Noix de coco, Musc, Bois de santal',
      en: 'Coconut, Musk, Sandalwood',
    },
  },
  {
    sku: 'MH-LIM-15',
    name: "Harmane L'Impératrice",
    localizedName: {
      ar: 'حرمن الإمبراطورة',
      fr: "Harmane L'Impératrice",
      en: "Harmane L'Impératrice",
    },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الكيوي، الراوند، الفلفل الوردي',
      fr: 'Kiwi, Rhubarbe, Poivre rose',
      en: 'Kiwi, Rhubarb, Pink Pepper',
    },
    heart: {
      ar: 'البطيخ، بخور مريم، الياسمين',
      fr: 'Pastèque, Cyclamen, Jasmin',
      en: 'Watermelon, Cyclamen, Jasmine',
    },
    base: {
      ar: 'شجر الليمون، المسك، خشب الصندل',
      fr: 'Citronnier, Musc, Bois de santal',
      en: 'Lemon Tree, Musk, Sandalwood',
    },
  },
  {
    sku: 'MH-KAY-16',
    name: 'Harmane Vanilla 28',
    localizedName: { ar: 'حرمن فانيليا 28', fr: 'Harmane Vanilla 28', en: 'Harmane Vanilla 28' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'أوركيد الفانيليا، الياسمين الكريمي',
      fr: 'Orchidée vanille, Jasmin crémeux',
      en: 'Vanilla Orchid, Creamy Jasmine',
    },
    heart: {
      ar: 'السكر البني، حبوب التونكا',
      fr: 'Sucre brun, Fève tonka',
      en: 'Brown Sugar, Tonka Bean',
    },
    base: {
      ar: 'العنبر، خشب العنبر، المسك، الباتشولي',
      fr: 'Ambre, Bois ambré, Musc, Patchouli',
      en: 'Amber, Amberwood, Musk, Patchouli',
    },
  },
  {
    sku: 'MH-FLO-17',
    name: 'Harmane Flora',
    localizedName: { ar: 'حرمن فلورا', fr: 'Harmane Flora', en: 'Harmane Flora' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الفاوانيا، الحمضيات، اليوسفي',
      fr: 'Pivoine, Agrumes, Mandarine',
      en: 'Peony, Citruses, Mandarin Orange',
    },
    heart: { ar: 'الأوسمانثوس، الورد', fr: 'Osmanthus, Rose', en: 'Osmanthus, Rose' },
    base: {
      ar: 'خشب الصندل، الباتشولي، الفلفل الوردي',
      fr: 'Bois de santal, Patchouli, Poivre rose',
      en: 'Sandalwood, Patchouli, Pink Pepper',
    },
  },
  {
    sku: 'MH-YSL-18',
    name: 'Harmane Libre Intense',
    localizedName: {
      ar: 'حرمن ليبر إنتنس',
      fr: 'Harmane Libre Intense',
      en: 'Harmane Libre Intense',
    },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الخزامى، اليوسفي، البرغموت',
      fr: 'Lavande, Mandarine, Bergamote',
      en: 'Lavender, Mandarin Orange, Bergamot',
    },
    heart: {
      ar: 'الخزامى، زهر البرتقال التونسي، الياسمين، الأوركيد',
      fr: "Lavande, Fleur d'oranger, Jasmin, Orchidée",
      en: 'Lavender, Tunisian Orange Blossom, Jasmine, Orchid',
    },
    base: {
      ar: 'فانيليا مدغشقر، حبوب التونكا، الآمبرغريس، نجيل الهند',
      fr: 'Vanille de Madagascar, Fève tonka, Ambre gris, Vétiver',
      en: 'Madagascar Vanilla, Tonka Bean, Ambergris, Vetiver',
    },
  },
  {
    sku: 'MH-DIO-19',
    name: "Harmane J'adore",
    localizedName: { ar: 'حرمن جادور', fr: "Harmane J'adore", en: "Harmane J'adore" },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الكمثرى، الشمام، الماغنوليا، الخوخ، اليوسفي، البرغموت',
      fr: 'Poire, Melon, Magnolia, Pêche, Mandarine, Bergamote',
      en: 'Pear, Melon, Magnolia, Peach, Mandarin, Bergamot',
    },
    heart: {
      ar: 'الياسمين، زنبق الوادي، مسك الروم، الفريزيا، الورد، الأوركيد',
      fr: 'Jasmin, Muguet, Tubéreuse, Freesia, Rose, Orchidée',
      en: 'Jasmine, Lily-of-the-Valley, Tuberose, Freesia, Rose, Orchid',
    },
    base: {
      ar: 'المسك، الفانيليا، خشب الأرز، توت العليق',
      fr: 'Musc, Vanille, Cèdre, Mûre',
      en: 'Musk, Vanilla, Cedar, Blackberry',
    },
  },
  {
    sku: 'MH-YSL-20',
    name: 'Harmane Black Opium',
    localizedName: { ar: 'حرمن بلاك أوبيوم', fr: 'Harmane Black Opium', en: 'Harmane Black Opium' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الكمثرى، الفلفل الوردي، زهر البرتقال',
      fr: "Poire, Poivre rose, Fleur d'oranger",
      en: 'Pear, Pink Pepper, Orange Blossom',
    },
    heart: {
      ar: 'القهوة، الياسمين، اللوز المر، عرق السوس',
      fr: 'Café, Jasmin, Amande amère, Réglisse',
      en: 'Coffee, Jasmine, Bitter Almond, Licorice',
    },
    base: {
      ar: 'الفانيليا، الباتشولي، خشب الأرز، خشب الكشمير',
      fr: 'Vanille, Patchouli, Cèdre, Bois de cachemire',
      en: 'Vanilla, Patchouli, Cedar, Cashmere Wood',
    },
  },
  {
    sku: 'MH-DIO-21',
    name: 'Harmane Hypnotic',
    localizedName: { ar: 'حرمن هيبنوتيك', fr: 'Harmane Hypnotic', en: 'Harmane Hypnotic' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'جوز الهند، البرقوق، المشمش',
      fr: 'Noix de coco, Prune, Abricot',
      en: 'Coconut, Plum, Apricot',
    },
    heart: {
      ar: 'خشب الورد البرازيلي، الياسمين، الكراوية، مسك الروم، الورد',
      fr: 'Bois de rose, Jasmin, Carvi, Tubéreuse, Rose',
      en: 'Brazilian Rosewood, Jasmine, Caraway, Tuberose, Rose',
    },
    base: {
      ar: 'الفانيليا، اللوز، خشب الصندل، المسك',
      fr: 'Vanille, Amande, Bois de santal, Musc',
      en: 'Vanilla, Almond, Sandalwood, Musk',
    },
  },
  {
    sku: 'MH-COC-22',
    name: 'Harmane Mademoiselle',
    localizedName: {
      ar: 'حرمن مادموزيل',
      fr: 'Harmane Mademoiselle',
      en: 'Harmane Mademoiselle',
    },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'البرتقال، اليوسفي، البرغموت، زهر البرتقال',
      fr: "Orange, Mandarine, Bergamote, Fleur d'oranger",
      en: 'Orange, Mandarin, Bergamot, Orange Blossom',
    },
    heart: {
      ar: 'الورد التركي، الياسمين، الميموزا، الإيلنغ',
      fr: 'Rose de Turquie, Jasmin, Mimosa, Ylang-ylang',
      en: 'Turkish Rose, Jasmine, Mimosa, Ylang-Ylang',
    },
    base: {
      ar: 'الباتشولي، المسك الأبيض، الفانيليا، نجيل الهند، حبوب التونكا',
      fr: 'Patchouli, Musc blanc, Vanille, Vétiver, Fève tonka',
      en: 'Patchouli, White Musk, Vanilla, Vetiver, Tonka Bean',
    },
  },
  {
    sku: 'MH-PRA-23',
    name: 'Harmane Paradoxe',
    localizedName: { ar: 'حرمن بارادوكس', fr: 'Harmane Paradoxe', en: 'Harmane Paradoxe' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الكمثرى، اليوسفي، البرغموت',
      fr: 'Poire, Mandarine, Bergamote',
      en: 'Pear, Tangerine, Bergamot',
    },
    heart: {
      ar: 'زهر البرتقال، خلاصة النيرولي، ياسمين سامباك',
      fr: "Fleur d'oranger, Essence de néroli, Jasmin sambac",
      en: 'Orange Blossom, Neroli Essence, Jasmine Sambac',
    },
    base: {
      ar: 'فانيليا بوربون، المسك الأبيض، العنبر، الجاوي',
      fr: 'Vanille Bourbon, Musc blanc, Ambre, Benjoin',
      en: 'Bourbon Vanilla, White Musk, Amber, Benzoin',
    },
  },
  {
    sku: 'MH-LIN-24',
    displaySku: 'MH-24',
    name: 'Harmane Interdit Rouge',
    localizedName: {
      ar: 'حرمن إنتردي روج',
      fr: 'Harmane Interdit Rouge',
      en: 'Harmane Interdit Rouge',
    },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'البرتقال الأحمر، الزنجبيل',
      fr: 'Orange sanguine, Gingembre',
      en: 'Blood Orange, Ginger',
    },
    heart: {
      ar: 'مسك الروم، الياسمين، أوراق الفلفل الحلو',
      fr: 'Tubéreuse, Jasmin, Feuille de piment',
      en: 'Tuberose, Jasmine, Pimento Leaf',
    },
    base: {
      ar: 'خشب الصندل، الباتشولي، نجيل الهند',
      fr: 'Bois de santal, Patchouli, Vétiver',
      en: 'Sandalwood, Patchouli, Vetiver',
    },
  },
  {
    sku: 'MH-BUR-25',
    name: 'Harmane Her Elixir',
    localizedName: { ar: 'حرمن هير إلكسير', fr: 'Harmane Her Élixir', en: 'Harmane Her Elixir' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الفراولة، توت العليق الأسود',
      fr: 'Fraise, Mûre',
      en: 'Strawberry, Blackberry',
    },
    heart: { ar: 'الياسمين', fr: 'Jasmin', en: 'Jasmine' },
    base: {
      ar: 'الفانيليا، العنبر، خشب الصندل',
      fr: 'Vanille, Ambre, Bois de santal',
      en: 'Vanilla, Amber, Sandalwood',
    },
  },
  {
    sku: 'MH-MOD-29',
    name: 'Harmane Modhela',
    localizedName: { ar: 'حرمن مذهلة', fr: 'Harmane Modhela', en: 'Harmane Modhela' },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الحمضيات المنعشة، الفواكه الناعمة',
      fr: 'Agrumes frais, Fruits doux',
      en: 'Fresh Citruses, Soft Fruits',
    },
    heart: {
      ar: 'الياسمين، الورد الأبيض، زهور الفانيليا',
      fr: 'Jasmin, Rose blanche, Fleurs de vanille',
      en: 'Jasmine, White Rose, Vanilla Blossoms',
    },
    base: {
      ar: 'المسك الأبيض، خشب الصندل، العنبر الناعم',
      fr: 'Musc blanc, Bois de santal, Ambre doux',
      en: 'White Musk, Sandalwood, Soft Amber',
    },
  },
  {
    sku: 'MH-VER-30',
    name: 'Harmane Crystal Noir',
    localizedName: {
      ar: 'حرمن كريستال نوار',
      fr: 'Harmane Crystal Noir',
      en: 'Harmane Crystal Noir',
    },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'الفلفل، الزنجبيل، الهيل',
      fr: 'Poivre, Gingembre, Cardamome',
      en: 'Pepper, Ginger, Cardamom',
    },
    heart: {
      ar: 'جوز الهند، الغاردينيا، زهر البرتقال، الفاوانيا',
      fr: "Noix de coco, Gardénia, Fleur d'oranger, Pivoine",
      en: 'Coconut, Gardenia, Orange Blossom, Peony',
    },
    base: {
      ar: 'خشب الصندل، المسك، العنبر',
      fr: 'Bois de santal, Musc, Ambre',
      en: 'Sandalwood, Musk, Amber',
    },
  },
  {
    sku: 'MH-SCA-33',
    name: 'Harmane Scandal Night',
    localizedName: {
      ar: 'حرمن سكاندال نايت',
      fr: 'Harmane Scandal Night',
      en: 'Harmane Scandal Night',
    },
    category: 'women',
    defaultBottle: 'beige',
    top: {
      ar: 'العسل، البرتقال المر، الحمضيات',
      fr: 'Miel, Orange amère, Agrumes',
      en: 'Honey, Bitter Orange, Citruses',
    },
    heart: {
      ar: 'الكرز، مسك الروم، زهر البرتقال، الكمثرى',
      fr: "Cerise, Tubéreuse, Fleur d'oranger, Poire",
      en: 'Cherry, Tuberose, Orange Blossom, Pear',
    },
    base: {
      ar: 'حبوب التونكا، الفانيليا، الباتشولي، خشب الصندل، المسك الأبيض',
      fr: 'Fève tonka, Vanille, Patchouli, Santal, Musc blanc',
      en: 'Tonka Bean, Vanilla, Patchouli, Sandalwood, White Musk',
    },
  },

  // C) UNISEX (6 — Selectable Black or Champagne Beige Bottle)
  {
    sku: 'MH-NIS-10',
    name: 'Harmane Hacivat',
    localizedName: { ar: 'حرمن هاسيفات', fr: 'Harmane Hacivat', en: 'Harmane Hacivat' },
    category: 'unisex',
    defaultBottle: 'black',
    top: {
      ar: 'الأناناس، الجريب فروت، البرغموت',
      fr: 'Ananas, Pamplemousse, Bergamote',
      en: 'Pineapple, Grapefruit, Bergamot',
    },
    heart: {
      ar: 'خشب الأرز، الباتشولي، الياسمين',
      fr: 'Cèdre, Patchouli, Jasmin',
      en: 'Cedar, Patchouli, Jasmine',
    },
    base: {
      ar: 'طحلب البلوط، الأخشاب الجافة',
      fr: 'Mousse de chêne, Bois secs',
      en: 'Oakmoss, Dry Woods',
    },
  },
  {
    sku: 'MH-KHA-12',
    name: 'Harmane Khamrah Qahwa',
    localizedName: {
      ar: 'حرمن خمرة قهوة',
      fr: 'Harmane Khamrah Qahwa',
      en: 'Harmane Khamrah Qahwa',
    },
    category: 'unisex',
    defaultBottle: 'black',
    top: {
      ar: 'القرفة، الهيل، الزنجبيل',
      fr: 'Cannelle, Cardamome, Gingembre',
      en: 'Cinnamon, Cardamom, Ginger',
    },
    heart: {
      ar: 'البرالين، الفواكه المسكرة، الزهور البيضاء',
      fr: 'Praliné, Fruits confits, Fleurs blanches',
      en: 'Praline, Candied Fruits, White Flowers',
    },
    base: {
      ar: 'القهوة المحمصة، الفانيليا، حبوب التونكا، الجاوي، المسك',
      fr: 'Café torréfié, Vanille, Fève tonka, Benjoin, Musc',
      en: 'Roasted Coffee, Vanilla, Tonka Bean, Benzoin, Musk',
    },
  },
  {
    sku: 'MH-LAT-26',
    name: 'Harmane Oud Mood',
    localizedName: { ar: 'حرمن عود مود', fr: 'Harmane Oud Mood', en: 'Harmane Oud Mood' },
    category: 'unisex',
    defaultBottle: 'black',
    top: {
      ar: 'الورد، الزعفران، الفلفل الحلو',
      fr: 'Rose, Safran, Piment doux',
      en: 'Rose, Saffron, Pimento',
    },
    heart: {
      ar: 'العود، الكراميل، النوتات الزهرية، الباتشولي',
      fr: 'Oud, Caramel, Notes florales, Patchouli',
      en: 'Agarwood (Oud), Caramel, Floral Notes, Patchouli',
    },
    base: {
      ar: 'الراتنجات، العنبر، الأخشاب، البخور، المسك',
      fr: 'Résines, Ambre, Bois, Encens, Musc',
      en: 'Resins, Amber, Woods, Incense, Musk',
    },
  },
  {
    sku: 'MH-IMP-27',
    name: 'Harmane Imperial Valley',
    localizedName: {
      ar: 'حرمن إمبريال فالي',
      fr: 'Harmane Imperial Valley',
      en: 'Harmane Imperial Valley',
    },
    category: 'unisex',
    defaultBottle: 'black',
    top: {
      ar: 'البرغموت الصقلي، الفلفل الوردي، الدافانا',
      fr: 'Bergamote de Sicile, Poivre rose, Davana',
      en: 'Sicilian Bergamot, Pink Pepper, Davana',
    },
    heart: {
      ar: 'العود الأبيض، العنبر، إكليل الجبل',
      fr: 'Oud blanc, Ambre, Romarin',
      en: 'White Oud, Amber, Rosemary',
    },
    base: {
      ar: 'الجلد، المسك، نجيل الهند من هايتي',
      fr: "Cuir, Musc, Vétiver d'Haïti",
      en: 'Leather, Musk, Haitian Vetiver',
    },
  },
  {
    sku: 'MH-GHO-31',
    name: 'Harmane Ghobare Dahab',
    localizedName: {
      ar: 'حرمن غبار الذهب',
      fr: 'Harmane Ghobare Dahab',
      en: 'Harmane Ghobare Dahab',
    },
    category: 'unisex',
    defaultBottle: 'beige',
    top: {
      ar: 'البرغموت، الفواكه الاستوائية الحلوة',
      fr: 'Bergamote, Fruits tropicaux doux',
      en: 'Bergamot, Sweet Tropical Fruits',
    },
    heart: {
      ar: 'الياسمين، الزهور البيضاء، لمسات التوابل الناعمة',
      fr: "Jasmin, Fleurs blanches, Touches d'épices douces",
      en: 'Jasmine, White Flowers, Soft Spices',
    },
    base: {
      ar: 'الفانيليا، المسك، العنبر الذهبي، الأخشاب الدافئة',
      fr: 'Vanille, Musc, Ambre doré, Bois chauds',
      en: 'Vanilla, Musk, Golden Amber, Warm Woods',
    },
  },
  {
    sku: 'MH-BAC-32',
    name: 'Harmane Rouge 540',
    localizedName: { ar: 'حرمن روج 540', fr: 'Harmane Rouge 540', en: 'Harmane Rouge 540' },
    category: 'unisex',
    defaultBottle: 'beige',
    top: { ar: 'الزعفران، الياسمين', fr: 'Safran, Jasmin', en: 'Saffron, Jasmine' },
    heart: {
      ar: 'خشب العنبر، الآمبرغريس',
      fr: 'Bois ambré, Ambre gris',
      en: 'Amberwood, Ambergris',
    },
    base: {
      ar: 'راتنج التنوب، خشب الأرز',
      fr: 'Résine de sapin, Cèdre',
      en: 'Fir Resin, Cedar',
    },
  },
];

export const STATIC_PERFUMES: ReadonlyArray<Perfume> = PERFUMES.map((p) => ({
  ...p,
  localizedName: p.localizedName ? { ...p.localizedName } : undefined,
  top: { ...p.top },
  heart: { ...p.heart },
  base: { ...p.base },
}));

export const STATIC_BEST_SELLER_SKUS: ReadonlyArray<string> = [...BEST_SELLER_SKUS];
export const STATIC_NEW_ARRIVAL_SKUS: ReadonlyArray<string> = [...NEW_ARRIVAL_SKUS];

const THIRD_PARTY_HOUSE_REGEX =
  /\b(chanel|dior|creed|tom ford|ysl|yves saint laurent|saint laurent|gucci|prada|burberry|versace|bvlgari|amouage|nishane|azzaro|armani|escada|dolce|gabbana|givenchy|jean paul|gaultier|valentino|lattafa|kayali|kurkdjian|lanc[oô]me|baccarat|coco mademoiselle|acqua di gio)\b/i;

export function getPerfumeDisplayName(
  perfume: Pick<Perfume, 'name' | 'localizedName'>,
  lang: 'ar' | 'fr' | 'en'
): string {
  return perfume.localizedName?.[lang] || perfume.name;
}

function resolveCompliantOverrideName(
  overrideName: string | undefined,
  fallbackName: string
): string {
  const trimmed = (overrideName || '').trim();
  if (!trimmed) return fallbackName;
  if (THIRD_PARTY_HOUSE_REGEX.test(trimmed)) return fallbackName;
  return trimmed;
}

/**
 * Merges live Firestore perfume overrides & custom additions into the exported
 * PERFUMES, BEST_SELLER_SKUS, and NEW_ARRIVAL_SKUS arrays in-place so all
 * storefront views stay automatically synchronized without prop-drilling.
 */
export function getPerfumeImageForTheme(
  perfume:
    | Pick<Perfume, 'customImageUrl' | 'customImageUrlDark' | 'customImageUrlLight'>
    | undefined
    | null,
  theme: Theme
): string | undefined {
  if (!perfume) return undefined;
  if (theme === 'light') {
    return (
      perfume.customImageUrlLight ||
      perfume.customImageUrl ||
      perfume.customImageUrlDark ||
      undefined
    );
  }
  return (
    perfume.customImageUrlDark ||
    perfume.customImageUrl ||
    perfume.customImageUrlLight ||
    undefined
  );
}

export function getPerfumeSizePrice(
  perfume: Pick<Perfume, 'price30Mad' | 'price50Mad' | 'price100Mad'> | undefined,
  size: BottleSize
): number {
  if (perfume) {
    if (size === '30ml' && perfume.price30Mad && perfume.price30Mad > 0) {
      return perfume.price30Mad;
    }
    if (size === '50ml' && perfume.price50Mad && perfume.price50Mad > 0) {
      return perfume.price50Mad;
    }
    if (size === '100ml' && perfume.price100Mad && perfume.price100Mad > 0) {
      return perfume.price100Mad;
    }
  }
  return STORE_CONFIG.prices[size];
}

export function syncDynamicPerfumesIntoCatalog(
  records: DynamicPerfumeRecord[]
): Perfume[] {
  const bySku = new Map<string, DynamicPerfumeRecord>();
  for (const rec of records) {
    bySku.set(rec.sku.toUpperCase(), rec);
  }

  const mergedVisible: Array<{ perfume: Perfume; order: number; origIdx: number }> = [];
  const nextBestSellers: string[] = [];
  const nextNewArrivals: string[] = [];

  const mapExtended = (rec: DynamicPerfumeRecord) => ({
    customImageUrl: rec.customImageUrl || undefined,
    customImageUrlDark: rec.customImageUrlDark || undefined,
    customImageUrlLight: rec.customImageUrlLight || undefined,
    size30Available: rec.size30Available !== false,
    size50Available: rec.size50Available !== false,
    size100Available: rec.size100Available !== false,
    costPriceMad: rec.costPriceMad,
    price30Mad: rec.price30Mad && rec.price30Mad > 0 ? rec.price30Mad : undefined,
    price50Mad: rec.price50Mad && rec.price50Mad > 0 ? rec.price50Mad : undefined,
    price100Mad: rec.price100Mad && rec.price100Mad > 0 ? rec.price100Mad : undefined,
    compareAt50Mad: rec.compareAt50Mad && rec.compareAt50Mad > 0 ? rec.compareAt50Mad : undefined,
    inspiredBy: undefined,
    scentFamily: rec.scentFamily,
    season: rec.season,
    longevityScore: rec.longevityScore,
    sillageScore: rec.sillageScore,
    displayOrder: rec.displayOrder,
    marketingHook: rec.marketingHook,
    imageAlt: rec.imageAlt,
    imageTitle: rec.imageTitle,
    imageCaption: rec.imageCaption,
    seoTitle: rec.seoTitle,
    seoDescription: rec.seoDescription,
    seoImageFilename: rec.seoImageFilename,
    seoKeywords: rec.seoKeywords,
  });

  const mergeNotes = (
    overrideNotes: TrilingualText | undefined,
    fallbackNotes: TrilingualText
  ): TrilingualText => ({
    ar: overrideNotes?.ar?.trim() || fallbackNotes.ar,
    fr: overrideNotes?.fr?.trim() || fallbackNotes.fr,
    en: overrideNotes?.en?.trim() || fallbackNotes.en,
  });

  STATIC_PERFUMES.forEach((basePerfume, idx) => {
    const override = bySku.get(basePerfume.sku.toUpperCase());
    if (override) {
      if (!override.hidden) {
        const resolvedName = resolveCompliantOverrideName(override.name, basePerfume.name);
        const keepBaseLocalized = resolvedName === basePerfume.name;
        const resolvedLocalizedName = override.localizedName
          ? {
              ar:
                override.localizedName.ar?.trim() ||
                (keepBaseLocalized ? basePerfume.localizedName?.ar : '') ||
                resolvedName,
              fr:
                override.localizedName.fr?.trim() ||
                (keepBaseLocalized ? basePerfume.localizedName?.fr : '') ||
                resolvedName,
              en:
                override.localizedName.en?.trim() ||
                (keepBaseLocalized ? basePerfume.localizedName?.en : '') ||
                resolvedName,
            }
          : keepBaseLocalized
            ? basePerfume.localizedName
            : undefined;
        mergedVisible.push({
          perfume: {
            ...basePerfume,
            displaySku: override.displaySku || basePerfume.displaySku,
            name: resolvedName,
            localizedName: resolvedLocalizedName,
            category: override.category || basePerfume.category,
            defaultBottle: override.defaultBottle || basePerfume.defaultBottle,
            top: mergeNotes(override.top, basePerfume.top),
            heart: mergeNotes(override.heart, basePerfume.heart),
            base: mergeNotes(override.base, basePerfume.base),
            inStock: override.inStock,
            hidden: false,
            isCustom: false,
            ...mapExtended(override),
          },
          order: typeof override.displayOrder === 'number' ? override.displayOrder : 500,
          origIdx: idx + 100,
        });
        if (override.isBestSeller) nextBestSellers.push(basePerfume.sku);
        if (override.isNewArrival) nextNewArrivals.push(basePerfume.sku);
      }
      bySku.delete(basePerfume.sku.toUpperCase());
    } else {
      mergedVisible.push({
        perfume: {
          ...basePerfume,
          inStock: true,
          hidden: false,
          isCustom: false,
        },
        order: 500,
        origIdx: idx + 100,
      });
      if (STATIC_BEST_SELLER_SKUS.includes(basePerfume.sku)) {
        nextBestSellers.push(basePerfume.sku);
      }
      if (STATIC_NEW_ARRIVAL_SKUS.includes(basePerfume.sku)) {
        nextNewArrivals.push(basePerfume.sku);
      }
    }
  });

  // Append newly created custom perfumes from Maison Harmane Studio
  let customIdx = 0;
  for (const customRec of bySku.values()) {
    if (customRec.hidden) continue;
    mergedVisible.push({
      perfume: {
        sku: customRec.sku,
        displaySku: customRec.displaySku || customRec.sku,
        name: customRec.name,
        localizedName: customRec.localizedName,
        category: customRec.category,
        defaultBottle: customRec.defaultBottle,
        top: customRec.top,
        heart: customRec.heart,
        base: customRec.base,
        inStock: customRec.inStock,
        hidden: false,
        isCustom: true,
        ...mapExtended(customRec),
      },
      order: typeof customRec.displayOrder === 'number' ? customRec.displayOrder : 100,
      origIdx: customIdx++,
    });
    if (customRec.isBestSeller) nextBestSellers.unshift(customRec.sku);
    if (customRec.isNewArrival) nextNewArrivals.unshift(customRec.sku);
  }

  mergedVisible.sort((a, b) => a.order - b.order || a.origIdx - b.origIdx);
  const finalPerfumes = mergedVisible.map((m) => m.perfume);

  PERFUMES.splice(0, PERFUMES.length, ...finalPerfumes);
  BEST_SELLER_SKUS.splice(
    0,
    BEST_SELLER_SKUS.length,
    ...(nextBestSellers.length > 0 ? nextBestSellers : STATIC_BEST_SELLER_SKUS)
  );
  NEW_ARRIVAL_SKUS.splice(
    0,
    NEW_ARRIVAL_SKUS.length,
    ...(nextNewArrivals.length > 0 ? nextNewArrivals : STATIC_NEW_ARRIVAL_SKUS)
  );

  return finalPerfumes;
}

const NEUTRAL_SKU_MAP = new Map<string, string>(
  STATIC_PERFUMES.map((p, idx) => [p.sku, `MH-${String(idx + 1).padStart(2, '0')}`])
);

const LEGACY_BRAND_SKU_REGEX =
  /^MH-(BLE|CRE|DIO|AMO|BVL|TOM|ACQ|AZZ|STR|BOR|LIG|ESC|LIM|KAY|GUC|YSL|COC|PRA|LIN|BUR|MOD|VER|SCA|NIS|KHA|LAT|IMP|GHO|BAC)-/i;

export function getDisplaySku(item: Perfume): string {
  const candidate = item.displaySku?.trim();
  if (candidate && !LEGACY_BRAND_SKU_REGEX.test(candidate)) {
    return candidate;
  }
  const neutral = NEUTRAL_SKU_MAP.get(item.sku);
  if (neutral) return neutral;
  if (!LEGACY_BRAND_SKU_REGEX.test(item.sku)) return item.sku;
  const idx = PERFUMES.findIndex((p) => p.sku === item.sku);
  return `MH-${String(idx >= 0 ? idx + 1 : 99).padStart(2, '0')}`;
}

export function getPerfumeSlug(perfume: Perfume): string {
  return perfume.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getPerfumePath(perfume: Perfume): string {
  return `/perfume/${getPerfumeSlug(perfume)}`;
}

export function getPerfumeBySku(sku: string): Perfume | undefined {
  return PERFUMES.find((p) => p.sku === sku);
}

export function getPerfumeBySlugOrSku(identifier: string): Perfume | undefined {
  let cleaned = identifier;
  try {
    cleaned = decodeURIComponent(identifier);
  } catch {
    cleaned = identifier;
  }
  const trimmed = cleaned.trim();
  if (!trimmed) return undefined;
  const bySku = PERFUMES.find(
    (p) => p.sku.toLowerCase() === trimmed.toLowerCase()
  );
  if (bySku) return bySku;
  const normalizedSlug = trimmed.toLowerCase().replace(/^\/+|\/+$/g, '');
  return PERFUMES.find((p) => getPerfumeSlug(p) === normalizedSlug);
}

export {
  MOROCCAN_CITIES,
  MOROCCO_LOCATIONS,
  findMoroccanCityLocation,
  searchMoroccanCities,
  type MoroccanCityLocation,
} from './moroccoLocations.ts';

const ARABIC_INDIC_DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function toAsciiDigits(raw: string): string {
  return raw.replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_INDIC_DIGIT_MAP[ch] ?? ch);
}

/**
 * Normalizes Moroccan phone inputs such as:
 * - "6 12 34 56 78" -> "0612-345678"
 * - "+212 612 345 678" or "00212612345678" -> "0612-345678"
 * - "٠٦١٢٣٤٥٦٧٨" -> "0612-345678"
 * Returns a clean formatted string without fighting partial user input while typing.
 */
export function normalizeMoroccanPhoneInput(raw: string, finalize = false): string {
  const ascii = toAsciiDigits(raw);
  const stripped = ascii.replace(/[^\d+]/g, '');
  let digits = stripped.replace(/^\+/, '');

  if (digits.startsWith('00212') && digits.length >= 14) {
    digits = `0${digits.slice(5)}`;
  } else if (digits.startsWith('212') && digits.length >= 12) {
    digits = `0${digits.slice(3)}`;
  } else if (/^[567]\d{8}$/.test(digits)) {
    digits = `0${digits}`;
  }

  if (/^0[567]\d{8}$/.test(digits)) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }

  if (finalize) {
    return digits || ascii.trim();
  }

  // While typing, preserve clean digits/plus/dashes/spaces without interrupting editing
  return ascii.replace(/[^\d+\-\s()]/g, '');
}

export function validateMoroccanPhone(raw: string): boolean {
  const ascii = toAsciiDigits(raw);
  const cleaned = ascii.replace(/[\s\-().]/g, '');
  if (/^(?:(?:\+|00)?212|0)[567]\d{8}$/.test(cleaned)) {
    return true;
  }
  return /^[567]\d{8}$/.test(cleaned);
}

export interface PerfumePerformanceProfile {
  longevityPct: number;
  longevityHours: string;
  longevityScore: number;
  sillagePct: number;
  sillageScore: number;
  sillageLevel: 'strong' | 'veryStrong' | 'moderateStrong';
  bestTime: 'day' | 'night' | 'both';
  bestSeason: 'summer' | 'winter' | 'all';
}

function clampFiveScale(val: number | undefined, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(1, Math.min(5, Math.round(val)));
}

export function getPerfumeProfile(perfume: Perfume): PerfumePerformanceProfile {
  const oudSkus = SCENT_FAMILIES.find((f) => f.id === 'oud')?.skus || [];
  const vanillaSkus = SCENT_FAMILIES.find((f) => f.id === 'vanilla')?.skus || [];
  const freshSkus = SCENT_FAMILIES.find((f) => f.id === 'fresh')?.skus || [];

  if (oudSkus.includes(perfume.sku)) {
    const longevityScore = clampFiveScale(perfume.longevityScore, 5);
    const sillageScore = clampFiveScale(perfume.sillageScore, 5);
    return {
      longevityPct: longevityScore * 20,
      longevityHours: `${longevityScore}/5`,
      longevityScore,
      sillagePct: sillageScore * 20,
      sillageScore,
      sillageLevel: 'veryStrong',
      bestTime: 'night',
      bestSeason: 'winter',
    };
  }
  if (vanillaSkus.includes(perfume.sku)) {
    const longevityScore = clampFiveScale(perfume.longevityScore, 5);
    const sillageScore = clampFiveScale(perfume.sillageScore, 4);
    return {
      longevityPct: longevityScore * 20,
      longevityHours: `${longevityScore}/5`,
      longevityScore,
      sillagePct: sillageScore * 20,
      sillageScore,
      sillageLevel: 'strong',
      bestTime: 'night',
      bestSeason: 'winter',
    };
  }
  if (freshSkus.includes(perfume.sku)) {
    const longevityScore = clampFiveScale(perfume.longevityScore, 4);
    const sillageScore = clampFiveScale(perfume.sillageScore, 3);
    return {
      longevityPct: longevityScore * 20,
      longevityHours: `${longevityScore}/5`,
      longevityScore,
      sillagePct: sillageScore * 20,
      sillageScore,
      sillageLevel: 'moderateStrong',
      bestTime: 'day',
      bestSeason: 'summer',
    };
  }
  const longevityScore = clampFiveScale(perfume.longevityScore, 4);
  const sillageScore = clampFiveScale(perfume.sillageScore, 4);
  return {
    longevityPct: longevityScore * 20,
    longevityHours: `${longevityScore}/5`,
    longevityScore,
    sillagePct: sillageScore * 20,
    sillageScore,
    sillageLevel: 'strong',
    bestTime: 'both',
    bestSeason: 'all',
  };
}

export interface PerfumeAccord {
  id: string;
  label: TrilingualText;
  pct: number;
  barClass: string;
}

const ACCORD_RULES: Array<{
  id: string;
  keywords: string[];
  label: TrilingualText;
  barClass: string;
}> = [
  {
    id: 'oud',
    keywords: ['oud', 'agarwood', 'عود', 'بخور', 'incense'],
    label: { ar: 'عودي شرقي', fr: 'Oud & Oriental', en: 'Oud & Oriental' },
    barClass: 'from-[#6E4A16] via-[#B98B2B] to-[#E5C158]',
  },
  {
    id: 'amber',
    keywords: ['amber', 'ambre', 'عنبر', 'آمبرغريس', 'راتنج', 'resin', 'benzoin', 'جاوي'],
    label: { ar: 'عنبري دافئ', fr: 'Ambré Chaud', en: 'Warm Amber' },
    barClass: 'from-[#9A5316] via-[#D48A28] to-[#F3C167]',
  },
  {
    id: 'vanilla',
    keywords: ['vanilla', 'vanille', 'فانيليا', 'فانيلا', 'tonka', 'تونكا', 'caramel', 'كراميل', 'praline', 'برالين', 'coffee', 'قهوة', 'عسل', 'honey'],
    label: { ar: 'فانيلا وغورماند', fr: 'Vanille & Gourmand', en: 'Vanilla & Gourmand' },
    barClass: 'from-[#8C6239] via-[#C99B62] to-[#EED29E]',
  },
  {
    id: 'woody',
    keywords: ['wood', 'bois', 'خشب', 'أخشاب', 'cedar', 'أرز', 'sandal', 'صندل', 'vetiver', 'نجيل', 'patchouli', 'باتشولي', 'oakmoss'],
    label: { ar: 'خشبي فاخر', fr: 'Boisé Noble', en: 'Noble Woody' },
    barClass: 'from-[#4B3621] via-[#7A5835] to-[#B68D5B]',
  },
  {
    id: 'spicy',
    keywords: ['saffron', 'زعفران', 'pepper', 'فلفل', 'cinnamon', 'قرفة', 'cardamom', 'هيل', 'ginger', 'زنجبيل', 'spice', 'توابل'],
    label: { ar: 'متبّل وزعفران', fr: 'Épicé & Safran', en: 'Spicy & Saffron' },
    barClass: 'from-[#7E241C] via-[#B7432B] to-[#E07B4E]',
  },
  {
    id: 'citrus',
    keywords: ['bergamot', 'برغموت', 'lemon', 'ليمون', 'orange', 'برتقال', 'mandarin', 'يوسفي', 'grapefruit', 'جريب', 'citrus', 'حمضيات', 'apple', 'تفاح', 'pineapple', 'أناناس'],
    label: { ar: 'منعش وحمضي', fr: 'Frais & Agrumes', en: 'Fresh & Citrus' },
    barClass: 'from-[#3E6B48] via-[#679B68] to-[#A6C98B]',
  },
  {
    id: 'floral',
    keywords: ['rose', 'ورد', 'jasmine', 'ياسمين', 'iris', 'سوسن', 'lavender', 'خزامى', 'orange blossom', 'زهر', 'floral', 'زهور', 'violet', 'بنفسج'],
    label: { ar: 'زهري مخملي', fr: 'Floral Velouté', en: 'Velvet Floral' },
    barClass: 'from-[#7C3A52] via-[#B45D78] to-[#DFA0B1]',
  },
  {
    id: 'leather',
    keywords: ['leather', 'cuir', 'جلد', 'suede', 'tobacco', 'تبغ', 'smoke', 'دخان'],
    label: { ar: 'جلدي فخم', fr: 'Cuir Intense', en: 'Rich Leather' },
    barClass: 'from-[#3D2618] via-[#6B442B] to-[#9E6E4D]',
  },
  {
    id: 'musk',
    keywords: ['musk', 'musc', 'مسك', 'ambroxan', 'أمبروكسان'],
    label: { ar: 'مسكي نقي', fr: 'Musqué Pur', en: 'Clean Musk' },
    barClass: 'from-[#5B554C] via-[#8F8678] to-[#C8BFA8]',
  },
];

export function getPerfumeAccords(perfume: Perfume): PerfumeAccord[] {
  const combined = [
    perfume.top.en,
    perfume.heart.en,
    perfume.base.en,
    perfume.top.ar,
    perfume.heart.ar,
    perfume.base.ar,
  ]
    .join(' ')
    .toLowerCase();

  const scored: Array<{ rule: (typeof ACCORD_RULES)[number]; hits: number }> = [];
  for (const rule of ACCORD_RULES) {
    let hits = 0;
    for (const kw of rule.keywords) {
      if (combined.includes(kw)) hits += 1;
    }
    if (hits > 0) {
      scored.push({ rule, hits });
    }
  }

  scored.sort((a, b) => b.hits - a.hits);

  // Ensure at least 4 rich accords for every perfume
  const fallbackIds = ['amber', 'woody', 'musk', 'spicy'];
  for (const fid of fallbackIds) {
    if (scored.length >= 4) break;
    if (!scored.some((s) => s.rule.id === fid)) {
      const rule = ACCORD_RULES.find((r) => r.id === fid);
      if (rule) scored.push({ rule, hits: 1 });
    }
  }

  const basePcts = [94, 83, 72, 61, 52];
  return scored.slice(0, 5).map((item, idx) => ({
    id: item.rule.id,
    label: item.rule.label,
    pct: Math.min(98, basePcts[idx] + Math.min(4, item.hits)),
    barClass: item.rule.barClass,
  }));
}

const EXPRESS_24H_CITIES = new Set([
  'الدار البيضاء',
  'الرباط',
  'سلا',
  'تمارة',
  'المحمدية',
  'مراكش',
  'طنجة',
  'فاس',
  'مكناس',
  'القنيطرة',
  'أكادير',
  'الجديدة',
  'سطات',
  'تطوان',
  'وجدة',
  'casablanca',
  'rabat',
  'marrakech',
  'tanger',
  'tangier',
  'fes',
  'fès',
  'agadir',
  'kenitra',
  'meknes',
  'mohammedia',
  'sale',
  'temara',
]);

export function getCityDeliveryEta(city: string): {
  isExpress24h: boolean;
  windowLabel: TrilingualText;
} {
  const normalized = city.trim().toLowerCase();
  const isExpress24h =
    !normalized ||
    EXPRESS_24H_CITIES.has(city.trim()) ||
    EXPRESS_24H_CITIES.has(normalized);

  if (isExpress24h) {
    return {
      isExpress24h: true,
      windowLabel: {
        ar: '24 ساعة (توصيل سريع مباشر)',
        fr: '24h (Livraison Express)',
        en: '24h Express Delivery',
      },
    };
  }
  return {
    isExpress24h: false,
    windowLabel: {
      ar: '24 إلى 72 ساعة',
      fr: '24 à 72 heures',
      en: '24 to 72 hours',
    },
  };
}


