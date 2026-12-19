import type { Language, Perfume } from '../types/store';

export type TimeMomentId = 'dawn' | 'noon' | 'evening' | 'night';

export interface TimeMomentConfig {
  id: TimeMomentId;
  hoursLabel: Record<Language, string>;
  shortLabel: Record<Language, string>;
  title: Record<Language, string>;
  poeticLine: Record<Language, string>;
  wearNote: Record<Language, string>;
  /** Coordinates along the CelestialSkyArc viewBox="0 0 420 132" */
  arcX: number;
  arcY: number;
  isNightCelestial: boolean;
  /** Curated signature SKUs for this hour of day */
  skus: string[];
}

export const TIME_MOMENTS: TimeMomentConfig[] = [
  {
    id: 'dawn',
    hoursLabel: { ar: '05:00 – 11:00', fr: '05h – 11h', en: '05:00 – 11:00' },
    shortLabel: { ar: 'الفجر', fr: 'L’Aube', en: 'Dawn' },
    title: { ar: 'الفجر والصباح', fr: 'L’Aube & le Matin', en: 'Dawn & Morning' },
    poeticLine: {
      ar: 'نسيمٌ صافٍ يوقظ الحواس ببداياتٍ مشرقةٍ وخفيفة.',
      fr: 'Une brise claire qui éveille les sens avec légèreté.',
      en: 'A crisp luminous veil that awakens the senses gently.',
    },
    wearNote: {
      ar: 'حمضيات نظيفة، انتعاش بحري وأزهار ندية',
      fr: 'Agrumes limpides, fraîcheur marine et fleurs de rosée',
      en: 'Crisp citrus, airy marine notes & dewy blossoms',
    },
    arcX: 74,
    arcY: 84,
    isNightCelestial: false,
    skus: ['MH-BLE-01', 'MH-ACQ-07', 'MH-LIG-13', 'MH-NIS-10', 'MH-ESC-14', 'MH-FLO-17'],
  },
  {
    id: 'noon',
    hoursLabel: { ar: '11:00 – 16:00', fr: '11h – 16h', en: '11:00 – 16:00' },
    shortLabel: { ar: 'الظهيرة', fr: 'Midi', en: 'Noon' },
    title: { ar: 'الظهيرة والعمل', fr: 'Midi & Présence', en: 'Noon & Daytime' },
    poeticLine: {
      ar: 'أناقةٌ متزنةٌ وحضورٌ واثقٌ يرافقك تحت شمس النهار.',
      fr: 'Une élégance assurée qui vous accompagne sous le soleil.',
      en: 'Poised elegance and crisp presence under the midday sun.',
    },
    wearNote: {
      ar: 'أخشاب مشرقة، أروماتيك فاخر وثبات أنيق للعمل',
      fr: 'Bois lumineux, aromatiques nobles et tenue maîtrisée',
      en: 'Sunlit woods, refined aromatics & office-ready longevity',
    },
    arcX: 168,
    arcY: 42,
    isNightCelestial: false,
    skus: ['MH-CRE-02', 'MH-COC-22', 'MH-AMO-04', 'MH-PRA-23', 'MH-DIO-19', 'MH-LIM-15'],
  },
  {
    id: 'evening',
    hoursLabel: { ar: '16:00 – 20:00', fr: '16h – 20h', en: '16:00 – 20:00' },
    shortLabel: { ar: 'المساء', fr: 'Le Soir', en: 'Evening' },
    title: { ar: 'المساء والغروب', fr: 'Soir & Crépuscule', en: 'Evening & Sunset' },
    poeticLine: {
      ar: 'دفءٌ ذهبيٌّ يذيب المسافة بين آخر ضوءٍ وبداية الأمسية.',
      fr: 'Une chaleur dorée entre les derniers rayons et la soirée.',
      en: 'Golden warmth bridging the sunset light and evening gatherings.',
    },
    wearNote: {
      ar: 'فانيليا مخملية، عنبر دافئ وتوابل ناعمة',
      fr: 'Vanille veloutée, ambre chaleureux et épices douces',
      en: 'Velvet vanilla, glowing amber & soft spices',
    },
    arcX: 266,
    arcY: 48,
    isNightCelestial: false,
    skus: ['MH-YSL-18', 'MH-KAY-16', 'MH-AZZ-09', 'MH-STR-11', 'MH-DIO-08', 'MH-BOR-28', 'MH-BUR-25', 'MH-LIN-24'],
  },
  {
    id: 'night',
    hoursLabel: { ar: '20:00 – 05:00', fr: '20h – 05h', en: '20:00 – 05:00' },
    shortLabel: { ar: 'الليل', fr: 'La Nuit', en: 'Night' },
    title: { ar: 'الليل والسهرات', fr: 'La Nuit & Soirées', en: 'Night & Soirées' },
    poeticLine: {
      ar: 'عمقٌ مهيبٌ من العود والزعفران يترك أثراً لا يُنسى.',
      fr: 'La profondeur du oud et du safran pour un sillage inoubliable.',
      en: 'Majestic depth of oud and saffron for an unforgettable trail.',
    },
    wearNote: {
      ar: 'عود ملكي، زعفران، بخور وإكسير كثيف للسهرات',
      fr: 'Oud royal, safran, encens et élixirs intenses',
      en: 'Royal oud, saffron, incense & deep nocturnal elixirs',
    },
    arcX: 350,
    arcY: 88,
    isNightCelestial: true,
    skus: ['MH-BAC-32', 'MH-KHA-12', 'MH-TOM-06', 'MH-DIO-03', 'MH-YSL-20', 'MH-IMP-27', 'MH-LAT-26', 'MH-VER-30', 'MH-SCA-33', 'MH-GHO-31', 'MH-BVL-05', 'MH-DIO-21', 'MH-MOD-29'],
  },
];

export function getLiveHour(): number {
  try {
    const hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Casablanca',
      hour: '2-digit',
      hour12: false,
    }).format(new Date());
    const h = Number(hourStr);
    if (Number.isFinite(h) && h >= 0 && h <= 23) return h;
  } catch {
    // Fallback to browser local hour
  }
  return new Date().getHours();
}

export function getLiveTimeMoment(): TimeMomentId {
  const h = getLiveHour();
  if (h >= 5 && h < 11) return 'dawn';
  if (h >= 11 && h < 16) return 'noon';
  if (h >= 16 && h < 20) return 'evening';
  return 'night';
}

export function getLiveClockDisplay(lang: Language): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA' : lang === 'fr' ? 'fr-MA' : 'en-GB', {
      timeZone: 'Africa/Casablanca',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}

export function getTimeMomentById(id: TimeMomentId): TimeMomentConfig {
  return TIME_MOMENTS.find((m) => m.id === id) || TIME_MOMENTS[0];
}

export interface RawMaterialFilter {
  id: string;
  label: Record<Language, string>;
  keywords: string[];
}

export const RAW_MATERIALS: RawMaterialFilter[] = [
  {
    id: 'amber_honey',
    label: { ar: 'العنبر والعسل', fr: 'Ambre & Miel', en: 'Amber & Honey' },
    keywords: [
      'عنبر',
      'عسل',
      'أمبروكسان',
      'كهرمان',
      'ambre',
      'amber',
      'ambroxan',
      'miel',
      'honey',
      'بنزوين',
      'benzoin',
      'لابدانوم',
      'labdanum',
    ],
  },
  {
    id: 'oud_wood',
    label: { ar: 'العود والخشب', fr: 'Oud & Bois', en: 'Oud & Woods' },
    keywords: [
      'عود',
      'خشب',
      'أخشاب',
      'صندل',
      'أرز',
      'نجيل',
      'باتشولي',
      'oud',
      'agarwood',
      'bois',
      'wood',
      'santal',
      'sandal',
      'cèdre',
      'cedar',
      'vetiver',
      'patchouli',
    ],
  },
  {
    id: 'saffron_spice',
    label: { ar: 'التوابل والزعفران', fr: 'Épices & Safran', en: 'Spices & Saffron' },
    keywords: [
      'زعفران',
      'قرفة',
      'هيل',
      'فلفل',
      'توابل',
      'قرنفل',
      'جوزة الطيب',
      'زنجبيل',
      'safran',
      'saffron',
      'cannelle',
      'cinnamon',
      'cardamom',
      'cardamome',
      'poivre',
      'pepper',
      'épice',
      'spice',
      'gingembre',
      'ginger',
    ],
  },
  {
    id: 'floral_jasmine',
    label: { ar: 'الزهور والياسمين', fr: 'Fleurs & Jasmin', en: 'Florals & Jasmine' },
    keywords: [
      'ورد',
      'ياسمين',
      'زهر',
      'زهور',
      'سوسن',
      'خزامى',
      'نيرولي',
      'توبيروز',
      'فريزيا',
      'فاوانيا',
      'rose',
      'jasmin',
      'jasmine',
      'fleur',
      'floral',
      'iris',
      'lavande',
      'lavender',
      'neroli',
      'tuberose',
      'peony',
    ],
  },
  {
    id: 'citrus_fresh',
    label: { ar: 'الحمضيات والانتعاش', fr: 'Agrumes & Fraîcheur', en: 'Citrus & Fresh' },
    keywords: [
      'برغموت',
      'ليمون',
      'برتقال',
      'مندرين',
      'جريب',
      'نعناع',
      'بحري',
      'مائي',
      'تفاح',
      'أناناس',
      'bergamote',
      'bergamot',
      'citron',
      'lemon',
      'orange',
      'mandarin',
      'citrus',
      'menthe',
      'mint',
      'marine',
      'aqua',
      'pineapple',
    ],
  },
  {
    id: 'musk_incense',
    label: { ar: 'المسك والبخور', fr: 'Musc & Encens', en: 'Musk & Incense' },
    keywords: [
      'مسك',
      'بخور',
      'جلد',
      'تبغ',
      'دخان',
      'لبان',
      'musc',
      'musk',
      'encens',
      'incense',
      'cuir',
      'leather',
      'tabac',
      'tobacco',
      'oliban',
    ],
  },
  {
    id: 'vanilla_coffee',
    label: { ar: 'الفانيليا والقهوة', fr: 'Vanille & Café', en: 'Vanilla & Coffee' },
    keywords: [
      'فانيليا',
      'فانيلا',
      'قهوة',
      'كاكاو',
      'كراميل',
      'تونكا',
      'لوز',
      'برالين',
      'vanille',
      'vanilla',
      'café',
      'coffee',
      'cacao',
      'caramel',
      'tonka',
      'praline',
      'almond',
    ],
  },
];

export function perfumeMatchesRawMaterial(perfume: Perfume, keywords: string[]): boolean {
  const haystack = [
    perfume.top.ar,
    perfume.top.fr,
    perfume.top.en,
    perfume.heart.ar,
    perfume.heart.fr,
    perfume.heart.en,
    perfume.base.ar,
    perfume.base.fr,
    perfume.base.en,
    perfume.seoDescription?.ar || '',
    perfume.seoDescription?.fr || '',
    perfume.seoDescription?.en || '',
  ]
    .join(' ')
    .toLowerCase();
  return keywords.some((kw) => haystack.includes(kw.toLowerCase()));
}
