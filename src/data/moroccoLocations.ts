export interface MoroccanCityLocation {
  ar: string;
  fr: string;
  canonical: string;
  aliases: string[];
  districts: string[];
}

interface RawCityEntry {
  ar: string;
  fr: string;
  extraAliases?: string[];
  districts: string[];
}

const RAW_MOROCCO_LOCATIONS: RawCityEntry[] = [
  {
    ar: 'الدار البيضاء',
    fr: 'Casablanca',
    extraAliases: ['كازا', 'البيضاء', 'casa'],
    districts: [
      'الألفة',
      'الرحمة',
      'عين السبع',
      'البرنوصي',
      'أناسي',
      'المعاريف',
      'أنفا',
      'الحي المحمدي',
      'الحي الحسني',
      'سيدي معروف',
      'عين الشق',
      'ليساسفة',
      'الصخور السوداء',
      'بورغون',
      'غوتييه',
      'بلفدير',
      'بوسيجور',
      'حي السلام (CIL)',
      'الإنارة',
      'كاليفورنيا',
      'حي النخيل',
      'حي الهناء',
      'درب السلطان',
      'الفداء',
      'سباتة',
      'بن مسيك',
      'مولاي رشيد',
      'سيدي عثمان',
      'سيدي مومن',
      'درب غلف',
      'الهراويين',
      'الوازيس',
      'الرميلة',
      'الحبوس',
      'طريق الجديدة',
      'عين الذئاب',
      '2 مارس',
      'بوسكورة',
      'دار بوعزة',
      'المدينة القديمة',
    ],
  },
  {
    ar: 'الرباط',
    fr: 'Rabat',
    extraAliases: ['رباط'],
    districts: [
      'أكدال',
      'حسان',
      'حي الرياض',
      'السويسي',
      'اليوسفية',
      'العكاري',
      'التقدم',
      'المدينة القديمة',
      'حي الليمون',
      'حي الفتح',
      'حي النهضة',
      'الأوداية',
      'يعقوب المنصور',
      'ديور الجامع',
      'حي المحيط',
      'حي الأمل',
      'المسيرة',
      'حي الرشاد',
    ],
  },
  {
    ar: 'سلا',
    fr: 'Salé',
    districts: [
      'تابريكت',
      'بطانة',
      'العيايدة',
      'سلا الجديدة',
      'المريسة',
      'حي السلام',
      'القرية',
      'حي الرحمة',
      'باب لمريسة',
      'حي الانبعاث',
      'سيدي موسى',
      'حي الشيخ المفضل',
    ],
  },
  {
    ar: 'تمارة',
    fr: 'Témara',
    districts: [
      'الوفاق',
      'المسيرة 1',
      'المسيرة 2',
      'حي الفردوس',
      'المدينة القديمة',
      'سيدي يحيى زعير',
      'حي النصر',
      'حي الأمل',
      'الهرهورة',
    ],
  },
  {
    ar: 'الصخيرات',
    fr: 'Skhirat',
    districts: ['المركز', 'حي الرياض', 'الوفاء', 'المنزه', 'المدينة'],
  },
  {
    ar: 'القنيطرة',
    fr: 'Kénitra',
    extraAliases: ['قنيطرة'],
    districts: [
      'المعمورة',
      'الخبازة',
      'أولاد أوجيه',
      'ميموزا',
      'الساكنية',
      'مهدية',
      'المدينة العليا',
      'الوفاء',
      'حي السلام',
      'حي المغرب العربي',
      'بئر الرامي',
      'سيدي الطيبي',
    ],
  },
  {
    ar: 'سيدي قاسم',
    fr: 'Sidi Kacem',
    districts: ['المدينة', 'حي السلام', 'الرياض', 'الحي الإداري', 'أولاد بنسباع'],
  },
  {
    ar: 'سيدي سليمان',
    fr: 'Sidi Slimane',
    districts: ['المركز', 'الحي الإداري', 'حي النهضة', 'الوفاء', 'أولاد حميدان'],
  },
  {
    ar: 'الخميسات',
    fr: 'Khémisset',
    districts: ['المدينة', 'الحي الإداري', 'حي السلام', 'تجزئة الوفاق', 'حي الرياض'],
  },
  {
    ar: 'تيفلت',
    fr: 'Tiflet',
    districts: ['المركز', 'حي الأمل', 'حي الفرح', 'الحي الصناعي', 'الوفاء'],
  },
  {
    ar: 'مراكش',
    fr: 'Marrakech',
    extraAliases: ['marrakesh'],
    districts: [
      'جليز',
      'الحي الشتوي (إيفرناج)',
      'المدينة القديمة',
      'سيدي يوسف بن علي',
      'المحاميد',
      'المسيرة',
      'الداوديات',
      'النخيل',
      'طريق أمزميز',
      'طريق تحناوت',
      'الازدهار',
      'المبروك',
      'سيدي غانم',
      'العزوزية',
      'أبواب مراكش',
      'تاركة',
      'إزيكي',
      'تامنصورت',
    ],
  },
  {
    ar: 'آسفي',
    fr: 'Safi',
    districts: [
      'المدينة القديمة',
      'حي السعادة',
      'الجريفات',
      'البياضة',
      'الكورس',
      'بلاطو',
      'سيدي بوزيد',
      'حي المطار',
      'الحي الصناعي',
    ],
  },
  {
    ar: 'الصويرة',
    fr: 'Essaouira',
    districts: ['المدينة العتيقة', 'حي الغزالة', 'درب لكناوة', 'الحي الإداري', 'ديور جديد'],
  },
  {
    ar: 'قلعة السراغنة',
    fr: 'El Kelâa des Sraghna',
    extraAliases: ['قلعة'],
    districts: ['المركز', 'الحي الإداري', 'حي السلام', 'تجزئة الوفاق', 'العطاوية (قريب)'],
  },
  {
    ar: 'بنجرير',
    fr: 'Benguérir',
    extraAliases: ['بن جرير'],
    districts: ['المدينة الخضراء محمد السادس', 'الحي الإداري', 'الرياض', 'الوفاء', 'حي النهضة'],
  },
  {
    ar: 'اليوسفية',
    fr: 'Youssoufia',
    districts: ['المركز', 'الحي الإداري', 'حي الفوسفاط', 'الوفاء'],
  },
  {
    ar: 'شيشاوة',
    fr: 'Chichaoua',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'إمنتانوت',
    fr: 'Imintanoute',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'أيت أورير',
    fr: 'Aït Ourir',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'تحناوت',
    fr: 'Tahannaout',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'طنجة',
    fr: 'Tanger',
    extraAliases: ['tangier'],
    districts: [
      'مالاباطا',
      'وسط المدينة',
      'مغوغة',
      'العوامة',
      'بني مكادة',
      'البرانس',
      'طنجة البالية',
      'المرس',
      'طريق الرباط',
      'كاب سبارطيل',
      'أشقار',
      'حي المصلى',
      'بئر الشفاء',
      'مسنانة',
      'درادب',
      'القصبة',
      'المدينة العتيقة',
      'فال فلوري',
      'بوخالف',
      'السواني',
    ],
  },
  {
    ar: 'تطوان',
    fr: 'Tétouan',
    districts: [
      'المدينة العتيقة',
      'الولاية',
      'حي كويلمة',
      'السواني',
      'الطوابل',
      'حي بوجراح',
      'المرسى',
      'حي المحنش',
      'الرمال',
      'المضيق / كابو نيغرو (قريب)',
    ],
  },
  {
    ar: 'الفنيدق',
    fr: 'Fnideq',
    districts: ['المركز', 'حي الرياض', 'المسيرة', 'رأس لوطا', 'المدينة'],
  },
  {
    ar: 'المضيق',
    fr: 'M’diq',
    extraAliases: ['mdiq'],
    districts: ['المركز', 'الكورنيش', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'مارتيل',
    fr: 'Martil',
    extraAliases: ['مرتيل'],
    districts: ['الكورنيش', 'المدينة', 'حي البريد', 'الأندلس', 'الوفاء'],
  },
  {
    ar: 'شفشاون',
    fr: 'Chefchaouen',
    extraAliases: ['الشاون'],
    districts: ['المدينة العتيقة', 'رأس الماء', 'العيون', 'الحي الإداري', 'الأندلس'],
  },
  {
    ar: 'العرائش',
    fr: 'Larache',
    districts: ['المدينة القديمة', 'حي المنار', 'الحي الإداري', 'المسيرة', 'الوفاء'],
  },
  {
    ar: 'القصر الكبير',
    fr: 'Ksar El Kébir',
    districts: ['المركز', 'المدينة القديمة', 'حي السلام', 'الوفاء', 'أولاد حمو'],
  },
  {
    ar: 'وزان',
    fr: 'Ouazzane',
    districts: ['المركز', 'المدينة العتيقة', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'الحسيمة',
    fr: 'Al Hoceïma',
    districts: ['المركز', 'ميرادور', 'صباديلا', 'الحي الإداري', 'أجدير (قريب)'],
  },
  {
    ar: 'إمزورن',
    fr: 'Imzouren',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'بني بوعياش',
    fr: 'Bni Bouayach',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'أصيلة',
    fr: 'Asilah',
    districts: ['المدينة العتيقة', 'الكورنيش', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'فاس',
    fr: 'Fès',
    extraAliases: ['fez'],
    districts: [
      'أكدال',
      'فاس البالي (المدينة القديمة)',
      'فاس الجديد',
      'نرجس',
      'طريق إيموزار',
      'سايس',
      'مونفلوري',
      'المرجة',
      'بنسودة',
      'زواغة',
      'العدوة',
      'حي البطحاء',
      'طريق صفرو',
      'حي الأمل',
      'العوينات / عين الشقف',
    ],
  },
  {
    ar: 'مكناس',
    fr: 'Meknès',
    districts: [
      'حمرية',
      'المدينة القديمة',
      'البساتين',
      'الزيتون',
      'سيدي بوزكري',
      'كامليا',
      'مرجان',
      'المنصور',
      'الوليدية',
      'الحي الإداري',
      'تولال',
      'ويسلان',
    ],
  },
  {
    ar: 'تازة',
    fr: 'Taza',
    districts: ['المدينة العليا', 'المدينة السفلى', 'القدس', 'الحي الإداري', 'حي الأمل'],
  },
  {
    ar: 'صفرو',
    fr: 'Sefrou',
    districts: ['المدينة القديمة', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'إفران',
    fr: 'Ifrane',
    districts: ['المركز', 'الحي الإداري', 'ميشليفن / الأطلس', 'الوفاء'],
  },
  {
    ar: 'أزرو',
    fr: 'Azrou',
    districts: ['المركز', 'الحي الإداري', 'حي الأمل', 'الوفاء'],
  },
  {
    ar: 'ميسور',
    fr: 'Missour',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'مولاي إدريس زرهون',
    fr: 'Moulay Idriss Zerhoun',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'تاونات',
    fr: 'Taounate',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'وجدة',
    fr: 'Oujda',
    districts: [
      'المدينة القديمة',
      'حي القدس',
      'حي الأمل',
      'لازاري',
      'حي سيدي يحيى',
      'الحي الإداري',
      'بوكندور',
      'المحطة الطرقية',
      'الوفاء',
    ],
  },
  {
    ar: 'الناظور',
    fr: 'Nador',
    districts: [
      'المركز',
      'لعراصي / العريض',
      'تاويمة',
      'حي المطار',
      'الحي الإداري',
      'بني أنصار (قريب)',
      'العروي (قريب)',
      'سلوان (قريب)',
    ],
  },
  {
    ar: 'بركان',
    fr: 'Berkane',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام', 'أكليم (قريب)'],
  },
  {
    ar: 'تاوريرت',
    fr: 'Taourirt',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي النهضة'],
  },
  {
    ar: 'جرسيف',
    fr: 'Guercif',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي الأمل'],
  },
  {
    ar: 'جرادة',
    fr: 'Jerada',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'السعيدية',
    fr: 'Saïdia',
    districts: ['الكورنيش', 'المارينا', 'المركز', 'الوفاء'],
  },
  {
    ar: 'العروي',
    fr: 'El Aroui',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'بني أنصار',
    fr: 'Beni Ansar',
    districts: ['المركز', 'الميناء', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'زايو',
    fr: 'Zaïo',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'فكيك',
    fr: 'Figuig',
    districts: ['المركز', 'الواحة', 'الحي الإداري'],
  },
  {
    ar: 'بوعرفة',
    fr: 'Bouarfa',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'أكادير',
    fr: 'Agadir',
    districts: [
      'الداخلة',
      'تالبورجت',
      'حي السلام',
      'الحي المحمدي',
      'بنسركاو',
      'الفرح',
      'الهدى',
      'المسيرة',
      'تيكيوين',
      'أنزا',
      'فونتي',
      'أكادير إدا وتنان',
      'أيت ملول (قريب)',
      'إنزكان (قريب)',
      'تغازوت (قريب)',
      'أورير (قريب)',
    ],
  },
  {
    ar: 'إنزكان',
    fr: 'Inezgane',
    districts: ['المركز', 'الجرف', 'الحي الإداري', 'الوفاء', 'حي الرياض'],
  },
  {
    ar: 'أيت ملول',
    fr: 'Aït Melloul',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'تارودانت',
    fr: 'Taroudant',
    districts: ['المدينة القديمة', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'أولاد تايمة',
    fr: 'Oulad Teïma',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي الأمل'],
  },
  {
    ar: 'تيزنيت',
    fr: 'Tiznit',
    districts: ['المدينة العتيقة', 'الحي الإداري', 'الوفاء', 'حي الأمل'],
  },
  {
    ar: 'ورزازات',
    fr: 'Ouarzazate',
    districts: ['المركز', 'الحي الإداري', 'تاوريرت', 'الوفاء'],
  },
  {
    ar: 'زاكورة',
    fr: 'Zagora',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'طاطا',
    fr: 'Tata',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'سيدي إفني',
    fr: 'Sidi Ifni',
    districts: ['المركز', 'الكورنيش', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'بني ملال',
    fr: 'Béni Mellal',
    districts: ['الحي الإداري', 'المدينة القديمة', 'حي الأمل', 'الرياض', 'الوفاء', 'أولاد حمدان'],
  },
  {
    ar: 'خريبكة',
    fr: 'Khouribga',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام', 'حي الفوسفاط'],
  },
  {
    ar: 'وادي زم',
    fr: 'Oued Zem',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي الأمل'],
  },
  {
    ar: 'الفقيه بن صالح',
    fr: 'Fquih Ben Salah',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'سوق السبت أولاد النمة',
    fr: 'Souk Sebt Oulad Nemma',
    extraAliases: ['سوق السبت'],
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'أزيلال',
    fr: 'Azilal',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'دمنات',
    fr: 'Demnate',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'قصبة تادلة',
    fr: 'Kasba Tadla',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'المحمدية',
    fr: 'Mohammédia',
    districts: [
      'الراشيدية',
      'المدينة القديمة',
      'العالية',
      'حي السلام',
      'الوفاء',
      'الكورنيش',
      'القصبة',
    ],
  },
  {
    ar: 'الجديدة',
    fr: 'El Jadida',
    extraAliases: ['jadida'],
    districts: [
      'المدينة البرتغالية',
      'الكورنيش',
      'المطار',
      'الحي الإداري',
      'الوفاء',
      'سيدي موسى',
      'حي السلام',
    ],
  },
  {
    ar: 'أزمور',
    fr: 'Azemmour',
    districts: ['المدينة العتيقة', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'سيدي بنور',
    fr: 'Sidi Bennour',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'سطات',
    fr: 'Settat',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام', 'حي الأمل'],
  },
  {
    ar: 'برشيد',
    fr: 'Berrechid',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'بن أحمد',
    fr: 'Ben Ahmed',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'الكارة',
    fr: 'El Gara',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'الراشيدية',
    fr: 'Errachidia',
    extraAliases: ['الرشيدية'],
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام', 'الواحة'],
  },
  {
    ar: 'ميدلت',
    fr: 'Midelt',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'أرفود',
    fr: 'Erfoud',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'الريصاني',
    fr: 'Rissani',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'كلميم',
    fr: 'Guelmim',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'طانطان',
    fr: 'Tan-Tan',
    extraAliases: ['tantan'],
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'الوطية (قريب)'],
  },
  {
    ar: 'سيدي يحيى الغرب',
    fr: 'Sidi Yahya El Gharb',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'العيون',
    fr: 'Laâyoune',
    districts: ['المركز', 'الحي الإداري', 'المسيرة', 'الوفاء', 'المرسى (قريب)'],
  },
  {
    ar: 'الداخلة',
    fr: 'Dakhla',
    districts: ['المركز', 'الحي الإداري', 'الوفاء', 'حي السلام'],
  },
  {
    ar: 'السمارة',
    fr: 'Smara',
    extraAliases: ['es-smara'],
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
  {
    ar: 'بوجدور',
    fr: 'Boujdour',
    districts: ['المركز', 'الحي الإداري', 'الوفاء'],
  },
];

export function normalizeLocationQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/['’\-_/]/g, ' ')
    .replace(/\s+/g, ' ');
}

export const MOROCCO_LOCATIONS: MoroccanCityLocation[] = RAW_MOROCCO_LOCATIONS.map(
  (item) => ({
    ar: item.ar,
    fr: item.fr,
    canonical: `${item.ar} / ${item.fr}`,
    aliases: [item.ar, item.fr, ...(item.extraAliases || [])],
    districts: item.districts,
  })
);

export const MOROCCAN_CITIES: string[] = MOROCCO_LOCATIONS.map((c) => c.canonical);

export function findMoroccanCityLocation(
  cityInput: string
): MoroccanCityLocation | undefined {
  const q = normalizeLocationQuery(cityInput);
  if (q.length < 2) return undefined;

  // 1. Exact alias or canonical match first
  const exact = MOROCCO_LOCATIONS.find((loc) => {
    if (normalizeLocationQuery(loc.canonical) === q) return true;
    return loc.aliases.some((a) => normalizeLocationQuery(a) === q);
  });
  if (exact) return exact;

  // 2. Prefix / substring match
  return MOROCCO_LOCATIONS.find((loc) => {
    const normCanonical = normalizeLocationQuery(loc.canonical);
    if (normCanonical.includes(q)) return true;
    return loc.aliases.some((a) => {
      const na = normalizeLocationQuery(a);
      return q.includes(na) || na.startsWith(q);
    });
  });
}

export function searchMoroccanCities(query: string): MoroccanCityLocation[] {
  const q = normalizeLocationQuery(query);
  if (!q) return MOROCCO_LOCATIONS;

  return MOROCCO_LOCATIONS.filter((loc) => {
    if (normalizeLocationQuery(loc.canonical).includes(q)) return true;
    return loc.aliases.some((a) => normalizeLocationQuery(a).includes(q));
  });
}

export function getLocalizedCityName(
  cityInput: string,
  lang: 'ar' | 'fr' | 'en'
): string {
  const trimmed = (cityInput || '').trim();
  if (!trimmed) return '';
  const match = findMoroccanCityLocation(trimmed);
  if (match) {
    return lang === 'ar' ? match.ar : match.fr;
  }
  if (trimmed.includes('/')) {
    const parts = trimmed
      .split('/')
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return lang === 'ar' ? parts[0] : parts[1];
    }
  }
  return trimmed;
}

