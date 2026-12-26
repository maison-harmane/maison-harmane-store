import type { Language, Perfume } from '../types/store';

export interface ScentAffinityProfile {
  sku: string;
  aliases: string[];
  vibe: Record<Language, string>;
  reason: Record<Language, string>;
}

export interface ScentMatchResult {
  perfume: Perfume;
  score: number;
  vibe: Record<Language, string>;
  reason: Record<Language, string>;
}

export const POPULAR_MATCH_CHIPS: Array<{
  query: string;
  label: Record<Language, string>;
}> = [
  {
    query: 'Bleu de Chanel',
    label: { ar: 'بلو شانيل', fr: 'Bleu de Chanel', en: 'Bleu de Chanel' },
  },
  {
    query: 'Creed Aventus',
    label: { ar: 'كريد أفينتوس', fr: 'Creed Aventus', en: 'Creed Aventus' },
  },
  {
    query: 'Dior Sauvage',
    label: { ar: 'ديور سوفاج', fr: 'Dior Sauvage', en: 'Dior Sauvage' },
  },
  {
    query: 'Reflection',
    label: { ar: 'ريفليكسيون', fr: 'Amouage Reflection', en: 'Reflection' },
  },
  {
    query: 'Baccarat Rouge 540',
    label: { ar: 'بكرات روج 540', fr: 'Baccarat Rouge 540', en: 'Baccarat Rouge 540' },
  },
  {
    query: 'Oud Wood',
    label: { ar: 'عود وود', fr: 'Tom Ford Oud Wood', en: 'Oud Wood' },
  },
  {
    query: 'YSL Libre',
    label: { ar: 'ليبر النسائي', fr: 'YSL Libre', en: 'YSL Libre' },
  },
  {
    query: 'Stronger With You',
    label: { ar: 'سترونغر ويد يو', fr: 'Stronger With You', en: 'Stronger With You' },
  },
  {
    query: 'Black Opium',
    label: { ar: 'بلاك أوبيوم', fr: 'Black Opium', en: 'Black Opium' },
  },
  {
    query: 'Khamrah',
    label: { ar: 'خمرة قهوة', fr: 'Khamrah Qahwa', en: 'Khamrah Qahwa' },
  },
];

export const SCENT_AFFINITY_MAP: ScentAffinityProfile[] = [
  {
    sku: 'MH-BLE-01',
    aliases: [
      'bleu de chanel',
      'bleu chanel',
      'chanel bleu',
      'بلو شانيل',
      'بلو دو شانيل',
      'شانيل بلو',
      'أزرق منعش',
      'حمضيات وأخشاب',
      'مكتب',
      'يومي رجالي',
    ],
    vibe: {
      ar: 'حمضيات أروماتيك وأخشاب عنبرية راقية',
      fr: 'Hespéridé aromatique & bois ambrés élégants',
      en: 'Refined citrus-aromatic & ambery woods',
    },
    reason: {
      ar: 'يشترك في الافتتاحية المنعشة للجريب فروت والنعناع مع قلب الزنجبيل وقاعدة خشب الأرز والبخور بتركيز 30% ثبات طوال اليوم.',
      fr: 'Partage la fraîcheur pamplemousse-menthe, un cœur gingembre et un fond cèdre-encens en Extrait 30% longue tenue.',
      en: 'Shares crisp grapefruit-mint brightness over ginger and incense-cedar woods in a long-lasting 30% Extrait.',
    },
  },
  {
    sku: 'MH-CRE-02',
    aliases: [
      'creed aventus',
      'aventus',
      'creed',
      'كريد',
      'أفينتوس',
      'كريد أفينتوس',
      'افنتوس',
      'أناناس مدخن',
      'فخم للرجال',
    ],
    vibe: {
      ar: 'أناناس فاكهي مدخّن مع أخشاب البتولا والمسك',
      fr: 'Ananas fruité fumé, bouleau boisé & musc',
      en: 'Smoky pineapple fruit, birch wood & musk',
    },
    reason: {
      ar: 'يمزج حيوية الأناناس والبرغموت مع لمسة البتولا المدخنة والعنبر ليمنحك حضوراً قيادياً فاخراً وثباتاً قوياً.',
      fr: 'Allie ananas et bergamote à un fond bouleau fumé et ambre gris pour un sillage charismatique et durable.',
      en: 'Pairs bright pineapple and bergamot with smoky birch and ambergris for a commanding luxury trail.',
    },
  },
  {
    sku: 'MH-DIO-03',
    aliases: [
      'dior sauvage',
      'sauvage elixir',
      'sauvage',
      'ديور سوفاج',
      'سوفاج',
      'سوفاج إليكسير',
      'سوفاج الكسير',
      'توابل فواحة',
    ],
    vibe: {
      ar: 'توابل دافئة، لافندر أروماتيك وقاعدة خشبية جريئة',
      fr: 'Épices intenses, lavande aromatique & bois puissants',
      en: 'Bold spices, aromatic lavender & intense woods',
    },
    reason: {
      ar: 'يجمع حرارة الهيل والقرفة مع نقاء اللافندر وعمق الصندل والباتشولي لفوحان لافت في الأمسيات والمناسبات.',
      fr: 'Associe cannelle, cardamome et lavande sur un fond santal-patchouli au sillage magnétique.',
      en: 'Blends spiced cardamom and cinnamon with lavender over rich sandalwood and patchouli.',
    },
  },
  {
    sku: 'MH-AMO-04',
    aliases: [
      'amouage reflection',
      'reflection man',
      'reflection',
      'أمواج ريفليكسيون',
      'ريفليكسيون',
      'ريفلكشن',
      'امواج',
      'نظيف ملكي',
      'ياسمين رجالي',
    ],
    vibe: {
      ar: 'أزهار بيضاء ملكية مع إكليل الجبل وخشب الصندل',
      fr: 'Fleurs blanches royales, romarin & bois de santal',
      en: 'Regal white florals, rosemary & smooth sandalwood',
    },
    reason: {
      ar: 'يقدّم أناقة النظافة النيشية عبر زهر البرتقال والياسمين وإكليل الجبل فوق قاعدة صندل وأرز ناعمة وراقية.',
      fr: 'Offre une élégance propre de niche mêlant néroli, jasmin et romarin sur un santal velouté.',
      en: 'Delivers clean niche elegance through neroli, jasmine, and rosemary over creamy sandalwood.',
    },
  },
  {
    sku: 'MH-BVL-05',
    aliases: [
      'bvlgari man in black',
      'man in black',
      'bvlgari',
      'بولغاري',
      'مان إن بلاك',
      'مان ان بلاك',
      'جلد وتوابل',
      'عنبر داكن',
    ],
    vibe: {
      ar: 'توابل شرقية، جلد فاخر وعنبر مسائي دافئ',
      fr: 'Épices orientales, cuir noble & ambre nocturne',
      en: 'Oriental spices, rich leather & warm night amber',
    },
    reason: {
      ar: 'توليفة مسائية عميقة من التوابل الدافئة والجلد وحبوب التونكا لعشاق الطابع الشرقي الجذاب.',
      fr: 'Un accord nocturne profond mêlant épices chaudes, cuir et fève tonka au charme irrésistible.',
      en: 'A deep evening blend of warm spices, supple leather, and roasted tonka bean.',
    },
  },
  {
    sku: 'MH-TOM-06',
    aliases: [
      'tom ford oud wood',
      'oud wood',
      'tom ford',
      'توم فورد',
      'عود وود',
      'عود ناعم',
      'خشب العود',
    ],
    vibe: {
      ar: 'عود خشبي ناعم، هيل وخشب الصندل الفاخر',
      fr: 'Oud boisé raffiné, cardamome & bois de santal',
      en: 'Smooth tailored oud, cardamom & sandalwood',
    },
    reason: {
      ar: 'عود راقٍ غير حاد يمتزج مع الهيل والفانيليا وخشب الورد ليمنحك فخامة هادئة تناسب جميع المناسبات الراقية.',
      fr: 'Un oud élégant et maîtrisé adouci par la cardamome, le bois de rose et une touche de vanille.',
      en: 'Refined, smooth oud balanced with cardamom, rosewood, and creamy vanilla.',
    },
  },
  {
    sku: 'MH-ACQ-07',
    aliases: [
      'acqua di gio',
      'acqua di gio profumo',
      'profumo',
      'armani acqua',
      'أكوا دي جيو',
      'أكوا بروفومو',
      'اكوا دي جيو',
      'بحري منعش',
      'صيفي رجالي',
    ],
    vibe: {
      ar: 'انتعاش بحري مالح مع إكليل الجبل وبخور ناعم',
      fr: 'Fraîcheur marine aromatique, romarin & encens subtil',
      en: 'Crisp marine freshness, rosemary & subtle incense',
    },
    reason: {
      ar: 'انتعاش بحري نقي مدعّم بالبرغموت وإكليل الجبل مع لمسة بخور وباتشولي تزيده ثباتاً ورصانة في الصيف.',
      fr: 'Allie brise marine et bergamote à une touche d’encens et patchouli pour une tenue estivale supérieure.',
      en: 'Combines crisp sea breeze and bergamot with a subtle incense-patchouli depth for summer longevity.',
    },
  },
  {
    sku: 'MH-DIO-08',
    aliases: [
      'dior homme intense',
      'dior homme',
      'homme intense',
      'ديور أوم إنتنس',
      'ديور هوم انتنس',
      'سوسن بودري',
      'رومانسي رجالي',
    ],
    vibe: {
      ar: 'سوسن بودري مخملي مع عنبر وأخشاب دافئة',
      fr: 'Iris poudré velouté, ambrette & bois précieux',
      en: 'Velvety powdery iris, ambrette & refined woods',
    },
    reason: {
      ar: 'توقيع سوسن بودري أنيق ومخملي مع اللافندر وخشب الأرز يناسب الإطلالات الرسمية والأمسيات الخاصة.',
      fr: 'Une signature iris poudré sophistiquée sublimée par la lavande et le cèdre pour vos soirées habillées.',
      en: 'Sophisticated powdery iris paired with lavender and cedarwood for formal wear and date nights.',
    },
  },
  {
    sku: 'MH-AZZ-09',
    aliases: [
      'azzaro most wanted',
      'the most wanted',
      'azzaro',
      'أزارو',
      'موست وونتد',
      'توفي وهيل',
      'سويتي رجالي',
    ],
    vibe: {
      ar: 'هيل حار، كراميل توفي وعنبر خشبي جذاب',
      fr: 'Cardamome épicée, caramel toffee & bois ambrés',
      en: 'Spiced cardamom, sweet toffee & amber woods',
    },
    reason: {
      ar: 'يجمع انتعاش الهيل مع حلاوة الكراميل والتوفي الدافئ ليمنحك جاذبية ليلية قوية ومحبوبة جداً.',
      fr: 'Mêle cardamome vive et caramel toffee chaleureux sur un fond boisé irrésistible en soirée.',
      en: 'Fuses crisp cardamom with warm toffee caramel over amber woods for crowd-pleasing evening allure.',
    },
  },
  {
    sku: 'MH-STR-11',
    aliases: [
      'stronger with you',
      'stronger with you intensely',
      'armani stronger',
      'سترونغر ويد يو',
      'سترونجر ويذ يو',
      'أرماني سترونغر',
      'فانيليا وكستناء',
      'شتوي رجالي',
    ],
    vibe: {
      ar: 'كستناء محمّصة، قرفة دافئة وفانيليا عنبرية',
      fr: 'Châtaigne grillée, cannelle douce & vanille ambrée',
      en: 'Roasted chestnut, warm cinnamon & amber vanilla',
    },
    reason: {
      ar: 'دفء الفانيليا والتوفي مع القرفة والفلفل الوردي يمنحك عطراً شتوياً حميمياً يلتفت إليه الجميع.',
      fr: 'Un cocon gourmand de vanille, toffee et cannelle idéal pour l’automne, l’hiver et les soirées.',
      en: 'A cozy gourmand aura of vanilla, toffee, and cinnamon made for cool evenings and winter wear.',
    },
  },
  {
    sku: 'MH-BOR-28',
    aliases: [
      'valentino born in roma',
      'born in roma',
      'valentino uomo',
      'فالنتينو',
      'بورن إن روما',
      'روما أومو',
      'زنجبيل ومريمية',
    ],
    vibe: {
      ar: 'أوراق البنفسج، زنجبيل معدني ومريمية عصرية',
      fr: 'Feuille de violette, gingembre minéral & sauge moderne',
      en: 'Violet leaf, mineral ginger & modern sage',
    },
    reason: {
      ar: 'طابع عصري شبابي يوازن بين المريمية والزنجبيل والأخشاب المعدنية بلمسة نظيفة تناسب كل يوم.',
      fr: 'Un accord urbain vibrant mêlant sauge, gingembre et bois minéraux pour un style moderne au quotidien.',
      en: 'A vibrant modern blend of sage, ginger, and mineral woods tailored for effortless everyday style.',
    },
  },
  {
    sku: 'MH-LIG-13',
    aliases: [
      'dolce gabbana light blue',
      'light blue',
      'دولتشي لايت بلو',
      'لايت بلو',
      'ليمون صيفي',
      'منعش نسائي',
    ],
    vibe: {
      ar: 'ليمون صقلي، تفاح أخضر وخشب أرز منعش',
      fr: 'Citron de Sicile, pomme croquante & cèdre frais',
      en: 'Sicilian lemon, crisp green apple & airy cedar',
    },
    reason: {
      ar: 'انتعاش صيفي صافٍ بنفحات الليمون الصقلي والتفاح الأخضر والمسك الأبيض لأيام الحر والصباح.',
      fr: 'Une fraîcheur solaire de citron de Sicile, pomme verte et musc blanc parfaite pour les journées chaudes.',
      en: 'Bright Mediterranean freshness with Sicilian lemon, green apple, and clean white musk.',
    },
  },
  {
    sku: 'MH-ESC-14',
    aliases: [
      'escada taj sunset',
      'taj sunset',
      'escada',
      'إسكادا',
      'تاج سانسيت',
      'مانجو وجوز الهند',
      'فواكه صيفية',
    ],
    vibe: {
      ar: 'مانجو استوائي، نكتارين وكريمة جوز الهند',
      fr: 'Mangue tropicale, nectarine & crème de coco',
      en: 'Tropical mango, sweet nectarine & coconut cream',
    },
    reason: {
      ar: 'عبير فاكهي مبهج غني بالمانجو والتوت وجوز الهند يمنحك حيوية وإشراقة صيفية ناعمة.',
      fr: 'Un bouquet fruité lumineux de mangue, framboise et coco pour une énergie joyeuse et solaire.',
      en: 'A radiant fruity blend of juicy mango, raspberry, and creamy coconut.',
    },
  },
  {
    sku: 'MH-LIM-15',
    aliases: [
      'l imperatrice',
      'limperatrice',
      'dolce 3',
      'ليمبيراتريس',
      'الامبراطورة',
      'بطيخ وكيوي',
      'فاكهي ناعم',
    ],
    vibe: {
      ar: 'كيوي منعش، بطيخ وردي وياسمين رقيق',
      fr: 'Kiwi frais, pastèque rosée & jasmin délicat',
      en: 'Fresh kiwi, pink watermelon & delicate jasmine',
    },
    reason: {
      ar: 'انتعاش فاكهي ناعم من البطيخ والكيوي مع مسك نظيف يترك أثراً أنثوياً لطيفاً طوال النهار.',
      fr: 'Un souffle fruité-aérien de pastèque et kiwi adouci par un musc propre très féminin.',
      en: 'Airy watermelon and kiwi freshness softened by sheer jasmine and clean musk.',
    },
  },
  {
    sku: 'MH-KAY-16',
    aliases: [
      'kayali vanilla 28',
      'vanilla 28',
      'kayali',
      'كايالي',
      'فانيليا 28',
      'فانيلا 28',
      'سكر بني وفانيليا',
    ],
    vibe: {
      ar: 'فانيليا مدغشقر، سكر بني دافئ وتونكا عنبرية',
      fr: 'Vanille de Madagascar, sucre brun & tonka ambrée',
      en: 'Madagascar vanilla, warm brown sugar & amber tonka',
    },
    reason: {
      ar: 'فانيليا غنية ومخمليّة ممزوجة بالسكر البني والتونكا لعاشقات العطور الحلوة الدافئة والراقية.',
      fr: 'Une vanille riche et veloutée enrichie de sucre brun et de tonka, idéale seule ou en layering.',
      en: 'Decadent Madagascar vanilla and brown sugar over warm tonka—gorgeous alone or layered.',
    },
  },
  {
    sku: 'MH-FLO-17',
    aliases: [
      'gucci flora',
      'flora gorgeous gardenia',
      'gucci',
      'غوتشي فلورا',
      'فلورا',
      'غاردينيا وزهور',
      'زهري ناعم',
    ],
    vibe: {
      ar: 'غاردينيا بيضاء، زهر الكمثرى ولمسة سكر ناعمة',
      fr: 'Gardénia blanc, fleur de poirier & douceur sucrée',
      en: 'White gardenia, pear blossom & delicate sweetness',
    },
    reason: {
      ar: 'باقة زهرية ناعمة ومشرقة تجمع زهر الكمثرى والغاردينيا والياسمين بإحساس أنثوي أنيق.',
      fr: 'Un bouquet floral lumineux de fleur de poirier, gardénia et jasmin au charme délicat.',
      en: 'A joyful floral bouquet of pear blossom, white gardenia, and luminous jasmine.',
    },
  },
  {
    sku: 'MH-YSL-18',
    aliases: [
      'ysl libre',
      'libre intense',
      'yves saint laurent libre',
      'ليبر',
      'ليبر إنتنس',
      'إيف سان لوران ليبر',
      'خزامى وزهر البرتقال',
    ],
    vibe: {
      ar: 'زهر البرتقال المغربي، خزامى فرنسية وفانيليا دافئة',
      fr: 'Fleur d’oranger du Maroc, lavande & vanille chaude',
      en: 'Moroccan orange blossom, French lavender & warm vanilla',
    },
    reason: {
      ar: 'توقيع أنثوي جريء يجمع زهر البرتقال المغربي بالخزامى والفانيليا والتونكا لثبات فخم وحضور واثق.',
      fr: 'Une signature féminine audacieuse mêlant fleur d’oranger du Maroc, lavande et vanille intense.',
      en: 'A confident feminine signature pairing Moroccan orange blossom with lavender and rich vanilla.',
    },
  },
  {
    sku: 'MH-DIO-19',
    aliases: [
      'dior jadore',
      "j'adore",
      'jadore',
      'جادور',
      'ديور جادور',
      'باقة زهور ذهبية',
    ],
    vibe: {
      ar: 'باقة زهرية ذهبية من الياسمين والكمثرى والورد الدمشقي',
      fr: 'Bouquet floral doré de jasmin, poire & rose de Damas',
      en: 'Golden floral bouquet of jasmine, pear & Damask rose',
    },
    reason: {
      ar: 'أنوثة كلاسيكية مضيئة تجمع الكمثرى والياسمين والورد في تركيبة متناغمة لكل المناسبات.',
      fr: 'Une féminité classique lumineuse unissant poire, jasmin et rose dans un sillage gracieux.',
      en: 'Timeless luminous femininity uniting juicy pear, jasmine, and Damask rose.',
    },
  },
  {
    sku: 'MH-YSL-20',
    aliases: [
      'ysl black opium',
      'black opium',
      'بلاك أوبيوم',
      'بلاك اوبيوم',
      'قهوة وفانيليا نسائي',
      'سهرات نسائي',
    ],
    vibe: {
      ar: 'قهوة سوداء محمّصة، فانيليا كريمية وزهور بيضاء',
      fr: 'Café noir intense, vanille crémeuse & fleurs blanches',
      en: 'Roasted black coffee, creamy vanilla & white florals',
    },
    reason: {
      ar: 'تباين آسر بين حبوب القهوة السوداء وحلاوة الفانيليا وزهر البرتقال لجاذبية مسائية لا تُقاوم.',
      fr: 'Un contraste addictif entre café noir, vanille onctueuse et fleur d’oranger pour la nuit.',
      en: 'An addictive contrast of dark espresso, creamy vanilla, and luminous orange blossom.',
    },
  },
  {
    sku: 'MH-DIO-21',
    aliases: [
      'hypnotic poison',
      'dior hypnotic',
      'هيبنوتيك بويزن',
      'هيبنوتيك',
      'لوز وفانيليا',
      'دافئ مغري',
    ],
    vibe: {
      ar: 'لوز مرّ ناعم، فانيليا كثيفة ومسك دافئ',
      fr: 'Amande douce, vanille enveloppante & musc chaud',
      en: 'Velvety almond, lush vanilla & warm musk',
    },
    reason: {
      ar: 'عطر غامض ودافئ يجمع اللوز وجوز الهند والفانيليا الكثيفة لأثر أنثوي عميق يدوم ساعات طويلة.',
      fr: 'Un sillage sensuel d’amande, noix de coco et vanille profonde à la tenue remarquable.',
      en: 'A hypnotic warm trail of almond, coconut, and deep enveloping vanilla.',
    },
  },
  {
    sku: 'MH-COC-22',
    aliases: [
      'coco mademoiselle',
      'chanel coco',
      'mademoiselle',
      'كوكو مادموازيل',
      'شانيل كوكو',
      'مادموازيل',
      'كلاسيكي راقي نسائي',
    ],
    vibe: {
      ar: 'برتقال مشرق، ورد تركي وباتشولي باريسي راقٍ',
      fr: 'Orange lumineuse, rose turque & patchouli chic',
      en: 'Bright orange, Turkish rose & Parisian patchouli',
    },
    reason: {
      ar: 'توازن فائق الأناقة بين انتعاش البرتقال وقلب الورد والياسمين وقاعدة الباتشولي النظيف لكل الفصول.',
      fr: 'L’équilibre parfait entre agrumes pétillants, cœur rose-jasmin et patchouli clair intemporel.',
      en: 'Timeless elegance balancing sparkling citrus, rose-jasmine heart, and sheer patchouli.',
    },
  },
  {
    sku: 'MH-PRA-23',
    aliases: [
      'prada paradoxe',
      'paradoxe',
      'prada',
      'برادا بارادوكس',
      'بارادوكس',
      'نيرولي وعنبر أبيض',
    ],
    vibe: {
      ar: 'كمثرى، نيرولي مشرق، عنبر أبيض ومسك فانيليا',
      fr: 'Poire, néroli lumineux, ambre blanc & musc vanillé',
      en: 'Pear, radiant neroli, white amber & vanilla musk',
    },
    reason: {
      ar: 'توليفة عصرية مشرقة تمزج زهر النيرولي بالكمثرى والعنبر الدافئ والفانيليا لحضور أنثوي متجدد.',
      fr: 'Un floral-ambré moderne mêlant néroli, poire et vanille bourbon d’une grande finesse.',
      en: 'A modern floral-amber pairing bright neroli and pear with radiant white amber and vanilla.',
    },
  },
  {
    sku: 'MH-LIN-24',
    aliases: [
      'givenchy l interdit',
      "l'interdit rouge",
      'interdit rouge',
      'givenchy',
      'لانترودي روج',
      'جيفنشي',
      'زنجبيل ومسك الروم',
    ],
    vibe: {
      ar: 'برتقال دموي، زنجبيل حار ومسك الروم الجريء',
      fr: 'Orange sanguine, gingembre épicé & tubéreuse intense',
      en: 'Blood orange, fiery ginger & bold tuberose',
    },
    reason: {
      ar: 'طابع أحمر جريء يجمع البرتقال الدموي والزنجبيل مع مسك الروم وخشب الصندل في حضور مسائي لافت.',
      fr: 'Un floral épicé envoûtant unissant orange sanguine, gingembre et tubéreuse sur fond santal.',
      en: 'A daring spiced floral combining blood orange, ginger, and creamy tuberose over sandalwood.',
    },
  },
  {
    sku: 'MH-BUR-25',
    aliases: [
      'burberry her',
      'her elixir',
      'burberry',
      'بربري هير',
      'هير إليكسير',
      'فراولة وتوت كريمي',
    ],
    vibe: {
      ar: 'فراولة ناضجة، توت أحمر وفانيليا كريمية ناعمة',
      fr: 'Fraise gourmande, fruits rouges & vanille crémeuse',
      en: 'Creamy strawberry, red berries & soft vanilla',
    },
    reason: {
      ar: 'عبير حلو وكريمي يجمع الفراولة والتوت الأسود مع الياسمين والفانيليا وخشب الصندل بلمسة ناعمة.',
      fr: 'Une gourmandise soyeuse de fraise, mûre et vanille crémeuse adoucie par le bois de santal.',
      en: 'Silky strawberry and dark berries wrapped in creamy vanilla and smooth sandalwood.',
    },
  },
  {
    sku: 'MH-MOD-29',
    aliases: [
      'modhela',
      'مذهلة',
      'عربي نسائي فاخر',
      'عطور خليجية',
      'مسك وورد شرقي',
    ],
    vibe: {
      ar: 'إشراقة شرقية فاخرة من الورد والمسك والعنبر الناعم',
      fr: 'Éclat oriental raffiné de rose, musc & ambre doux',
      en: 'Refined oriental radiance of rose, musk & soft amber',
    },
    reason: {
      ar: 'توليفة شرقية أنيقة تجمع نعومة الأزهار مع المسك الفاخر والعنبر لإطلالة مميزة في المناسبات.',
      fr: 'Une composition orientale élégante unissant fleurs soyeuses, musc raffiné et ambre chaleureux.',
      en: 'An elegant oriental composition blending velvety florals with fine musk and warm amber.',
    },
  },
  {
    sku: 'MH-VER-30',
    aliases: [
      'versace crystal noir',
      'crystal noir',
      'versace',
      'فيرساتشي كريستال نوار',
      'كريستال نوار',
      'جوز الهند وهيل ليلي',
    ],
    vibe: {
      ar: 'غاردينيا ليلية، هيل ناعم وجوز الهند الكريمي',
      fr: 'Gardénia nocturne, cardamome & coco crémeux',
      en: 'Nocturnal gardenia, soft cardamom & creamy coconut',
    },
    reason: {
      ar: 'عبير مسائي ساحر يمزج التوابل الناعمة والغاردينيا وجوز الهند مع الصندل والعنبر لحضور غامض.',
      fr: 'Un parfum de soirée mystérieux mêlant épices fines, gardénia, coco et santal velouté.',
      en: 'A mysterious evening veil of subtle spice, gardenia, coconut, and creamy sandalwood.',
    },
  },
  {
    sku: 'MH-SCA-33',
    aliases: [
      'jean paul gaultier scandal',
      'scandal by night',
      'scandal',
      'سكاندال',
      'سكاندال باي نايت',
      'عسل وكرز',
    ],
    vibe: {
      ar: 'عسل ذهبي كثيف، كرز ومسك الروم مع تونكا دافئة',
      fr: 'Miel doré intense, cerise, tubéreuse & fève tonka',
      en: 'Rich golden honey, cherry, tuberose & warm tonka',
    },
    reason: {
      ar: 'حلاوة العسل الفاخر ممزوجة بالكرز والتونكا والباتشولي لفوحان مسائي قوي يخطف الأنظار.',
      fr: 'Un miel opulent marié à la cerise, la tubéreuse et la tonka pour un sillage nocturne captivant.',
      en: 'Opulent honey paired with juicy cherry, tuberose, and roasted tonka for a magnetic night trail.',
    },
  },
  {
    sku: 'MH-NIS-10',
    aliases: [
      'nishane hacivat',
      'hacivat',
      'nishane',
      'نيشان هاشيفات',
      'هاشيفات',
      'أناناس وطحلب البلوط',
    ],
    vibe: {
      ar: 'أناناس وجريب فروت حاد فوق طحلب البلوط والأخشاب',
      fr: 'Ananas & pamplemousse vibrants sur mousse de chêne',
      en: 'Vibrant pineapple & grapefruit over crisp oakmoss',
    },
    reason: {
      ar: 'أداء استثنائي يجمع انتعاش الأناناس والجريب فروت مع قاعدة خشبية وطحلب بلوط ذات فوحان طويل جداً.',
      fr: 'Une puissance de niche mêlant ananas, pamplemousse et mousse de chêne à la tenue spectaculaire.',
      en: 'High-impact niche freshness combining pineapple and grapefruit with long-lasting woody oakmoss.',
    },
  },
  {
    sku: 'MH-KHA-12',
    aliases: [
      'lattafa khamrah',
      'khamrah qahwa',
      'khamrah',
      'angels share',
      'kilian angels share',
      'خمرة',
      'خمرة قهوة',
      'أنجلز شير',
      'قرفة وقهوة وتمر',
    ],
    vibe: {
      ar: 'قهوة عربية محمّصة، قرفة، تمر وبرالين فانيليا',
      fr: 'Café torréfié, cannelle, datte & praline vanillée',
      en: 'Roasted Arabic coffee, cinnamon, dates & vanilla praline',
    },
    reason: {
      ar: 'غورماند شرقي فاخر يمزج القهوة المحمصة مع القرفة والهيل والفانيليا برائحة دافئة آسرة تدوم طويلاً.',
      fr: 'Un gourmand oriental enivrant associant café arabica, cannelle, cardamome et praline fondante.',
      en: 'An intoxicating oriental gourmand blending roasted coffee, cinnamon, cardamom, and sweet praline.',
    },
  },
  {
    sku: 'MH-LAT-26',
    aliases: [
      'oud mood',
      'lattafa oud mood',
      'عود مود',
      'عود وكراميل وزعفران',
      'عود شرقي حلو',
    ],
    vibe: {
      ar: 'عود شرقي دافئ، زعفران، كراميل وراتنجات عنبرية',
      fr: 'Oud oriental chaleureux, safran, caramel & résines',
      en: 'Warm oriental oud, saffron, caramel & amber resins',
    },
    reason: {
      ar: 'توليفة عود وعنبر غنية بالزعفران والكراميل تمنحك عبير البخور الشرقي الفاخر بأسلوب متوازن.',
      fr: 'Un oud oriental généreux enrichi de safran, caramel et résines ambrées au sillage royal.',
      en: 'Rich oriental oud sweetened with saffron, caramel, and warm amber resins.',
    },
  },
  {
    sku: 'MH-IMP-27',
    aliases: [
      'imperial valley',
      'gissah imperial valley',
      'gissah',
      'bois imperial',
      'إمبريال فالي',
      'قصة إمبريال',
      'بوا أمبريال',
      'جلد وعود وبخور',
    ],
    vibe: {
      ar: 'دافانا، برغموت، عود أبيض، جلد وبخور ملكي',
      fr: 'Davana, bergamote, oud blanc, cuir & encens royal',
      en: 'Davana, bergamot, white oud, leather & royal incense',
    },
    reason: {
      ar: 'عطر نيش خليجي عالمي يجمع البرغموت والعود الأبيض مع الجلد الفاخر والعنبر بثبات استثنائي.',
      fr: 'Un sillage de niche puissant unissant oud blanc, cuir raffiné, bergamote et ambre gris.',
      en: 'A commanding niche blend of white oud, fine leather, bergamot, and lasting ambergris.',
    },
  },
  {
    sku: 'MH-GHO-31',
    aliases: [
      'ghobare dahab',
      'غبار الذهب',
      'مسك ذهبي',
      'عنبر ناعم للجنسين',
      'بخور وذهب',
    ],
    vibe: {
      ar: 'عنبر ذهبي، مسك مخملي ونفحات شرقية مشرقة',
      fr: 'Ambre doré, musc velouté & nuances orientales lumineuses',
      en: 'Golden amber, velvety musk & radiant oriental nuances',
    },
    reason: {
      ar: 'بريق شرقي فاخر يلفّك بهالة من العنبر الذهبي والمسك الناعم مناسب للرجال والنساء.',
      fr: 'Un voile oriental lumineux d’ambre doré et de musc soyeux taillé pour homme et femme.',
      en: 'A luminous golden-amber and silky-musk aura crafted for both men and women.',
    },
  },
  {
    sku: 'MH-BAC-32',
    aliases: [
      'baccarat rouge 540',
      'baccarat rouge',
      'br540',
      'mfk',
      'maison francis kurkdjian',
      'بكرات روج',
      'باكارا روج',
      'روج 540',
      'زعفران وعنبر كريستالي',
    ],
    vibe: {
      ar: 'زعفران ملكي، عنبر كريستالي، ياسمين وخشب الأرز',
      fr: 'Safran royal, ambre gris cristallin, jasmin & cèdre',
      en: 'Royal saffron, crystalline ambergris, jasmine & cedar',
    },
    reason: {
      ar: 'إشراقة الزعفران والياسمين الممزوجة بالعنبر الكريستالي وخشب الأرز تخلق هالة فاخرة لا تُخطئها الحواس.',
      fr: 'L’éclat iconique du safran et du jasmin sur un ambre gris aérien et un fond de cèdre précieux.',
      en: 'Luminous saffron and jasmine fused with airy crystalline ambergris and warm cedarwood.',
    },
  },
];

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/['’`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchPerfumesByQuery(
  rawQuery: string,
  perfumes: Perfume[],
  limit = 4
): ScentMatchResult[] {
  const normalized = normalizeSearchText(rawQuery);
  if (!normalized) return [];

  const tokens = normalized.split(' ').filter((t) => t.length >= 2);
  const perfumeBySku = new Map(perfumes.map((p) => [p.sku, p]));
  const scored: ScentMatchResult[] = [];

  for (const profile of SCENT_AFFINITY_MAP) {
    const perfume = perfumeBySku.get(profile.sku);
    if (!perfume) continue;

    let score = 0;

    // 1. Direct alias match (highest accuracy for famous perfume directions)
    for (const alias of profile.aliases) {
      const normAlias = normalizeSearchText(alias);
      if (normAlias === normalized) {
        score = Math.max(score, 100);
      } else if (normAlias.includes(normalized) || normalized.includes(normAlias)) {
        score = Math.max(score, 88);
      } else if (tokens.length > 0) {
        const matchedTokens = tokens.filter((tk) => normAlias.includes(tk)).length;
        if (matchedTokens > 0) {
          score = Math.max(score, Math.round(52 + (matchedTokens / tokens.length) * 32));
        }
      }
    }

    // 2. Fallback check against perfume name & notes
    const noteHaystack = normalizeSearchText(
      [
        perfume.name,
        perfume.localizedName?.ar || '',
        perfume.localizedName?.fr || '',
        perfume.top.ar,
        perfume.top.fr,
        perfume.top.en,
        perfume.heart.ar,
        perfume.heart.fr,
        perfume.heart.en,
        perfume.base.ar,
        perfume.base.fr,
        perfume.base.en,
      ].join(' ')
    );

    if (noteHaystack.includes(normalized)) {
      score = Math.max(score, 74);
    } else if (tokens.length > 0) {
      const noteTokenHits = tokens.filter((tk) => noteHaystack.includes(tk)).length;
      if (noteTokenHits > 0) {
        score = Math.max(score, Math.round(35 + (noteTokenHits / tokens.length) * 30));
      }
    }

    if (score >= 45) {
      scored.push({
        perfume,
        score,
        vibe: profile.vibe,
        reason: profile.reason,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
