import type { CategoryId, Perfume, ScentFamilyId, TrilingualText } from '../types/store';

export interface SeoCollectionLanding {
  slug: string;
  kind?: 'category' | 'city' | 'note' | 'comparison';
  filterCategory: CategoryId;
  filterFamily?: ScentFamilyId;
  filterSkus?: string[];
  highlightPack?: boolean;
  cityLabel?: TrilingualText;
  deliverySpeed?: string;
  eyebrow: TrilingualText;
  h1: TrilingualText;
  lead: TrilingualText;
  seoTitle: TrilingualText;
  seoDescription: TrilingualText;
  keywords: string[];
  comparisonSummary?: TrilingualText;
}

export const SEO_COLLECTION_LANDINGS: SeoCollectionLanding[] = [
  {
    slug: 'men-perfumes-morocco',
    filterCategory: 'men',
    eyebrow: {
      ar: 'مجموعة العطور الرجالية — Extrait 30%',
      fr: 'Collection Homme — Extrait 30%',
      en: 'Men’s Collection — 30% Extrait',
    },
    h1: {
      ar: 'أفضل العطور الرجالية الثابتة في المغرب',
      fr: 'Meilleurs Parfums Homme Longue Tenue au Maroc',
      en: 'Best Long-Lasting Men’s Extrait Perfumes in Morocco',
    },
    lead: {
      ar: 'تشكيلة عطور رجالية مركّزة بنسبة 30% (Extrait de Parfum) بثبات طويل يدوم لساعات على البشرة والملابس، ابتداءً من 50 درهم مع الدفع عند الاستلام وفحص الطرد قبل الأداء.',
      fr: 'Une sélection masculine en Extrait de Parfum 30% longue tenue, dès 50 MAD avec paiement à la livraison partout au Maroc.',
      en: 'Curated 30% Extrait de Parfum men’s fragrances crafted for long-lasting wear, starting from 50 MAD with Cash on Delivery nationwide in Morocco.',
    },
    seoTitle: {
      ar: 'أفضل العطور الرجالية في المغرب Extrait 30% | دار حرمن ابتداءً من 50 درهم',
      fr: 'Meilleurs Parfums Homme au Maroc dès 50 MAD | Extrait 30% Maison Harmane',
      en: 'Best Men’s Perfumes in Morocco from 50 MAD | 30% Extrait Maison Harmane',
    },
    seoDescription: {
      ar: 'تسوق أفضل العطور الرجالية الفاخرة في المغرب بتركيز 30% Extrait de Parfum من دار حرمن (حرمن بلو، حرمن أفينتوس، حرمن سوفاج) مع الدفع عند الاستلام.',
      fr: 'Commandez les meilleurs parfums homme au Maroc en Extrait 30% dès 50 MAD. Pack 4×30ml à 200 MAD livraison gratuite. Paiement à la livraison.',
      en: 'Shop Morocco’s top long-lasting men’s Extrait de Parfum from 50 MAD. Free nationwide delivery on 4×30ml packs (200 MAD). Cash on Delivery.',
    },
    keywords: [
      'عطور رجالية في المغرب',
      'أفضل عطر رجالي ثابت المغرب',
      'parfum homme maroc prix',
      'extrait de parfum homme casablanca',
    ],
  },
  {
    slug: 'women-perfumes-morocco',
    filterCategory: 'women',
    eyebrow: {
      ar: 'مجموعة العطور النسائية — Extrait 30%',
      fr: 'Collection Femme — Extrait 30%',
      en: 'Women’s Collection — 30% Extrait',
    },
    h1: {
      ar: 'أفضل العطور النسائية الفاخرة في المغرب',
      fr: 'Meilleurs Parfums Femme de Luxe au Maroc',
      en: 'Best Luxury Women’s Extrait Perfumes in Morocco',
    },
    lead: {
      ar: 'عطور نسائية راقية بالفانيليا، الياسمين، العنبر والأزهار الشرقية بتركيز Extrait 30% — مثالية للاستعمال اليومي والسهرات والأعراس ابتداءً من 50 درهم.',
      fr: 'Parfums femme élégants vanille, jasmin, ambre et fleurs en Extrait 30% — tenue remarquable dès 50 MAD avec livraison rapide au Maroc.',
      en: 'Refined women’s vanilla, floral, amber, and oriental 30% Extrait de Parfum creations starting at 50 MAD with fast delivery across Morocco.',
    },
    seoTitle: {
      ar: 'أفضل العطور النسائية الفاخرة في المغرب | دار حرمن Extrait 30%',
      fr: 'Meilleurs Parfums Femme au Maroc dès 50 MAD | Extrait 30% Maison Harmane',
      en: 'Best Women’s Perfumes in Morocco from 50 MAD | Maison Harmane',
    },
    seoDescription: {
      ar: 'اكتشفي تشكيلة العطور النسائية الراقية من دار حرمن (حرمن ليبر، حرمن بلاك أوبيوم، حرمن فانيليا 28) بتركيز Extrait 30% والدفع عند الاستلام.',
      fr: 'Découvrez les parfums femme les plus demandés au Maroc en Extrait de Parfum 30% dès 50 MAD. Livraison gratuite dès 200 MAD.',
      en: 'Discover Morocco’s favorite women’s 30% Extrait perfumes starting at 50 MAD with Cash on Delivery and parcel inspection.',
    },
    keywords: [
      'عطور نسائية في المغرب',
      'أفضل عطر نسائي ثابت المغرب',
      'parfum femme maroc livraison gratuite',
      'عطور فانيليا نسائية المغرب',
    ],
  },
  {
    slug: 'pack-4-perfumes-morocco',
    filterCategory: 'all',
    highlightPack: true,
    eyebrow: {
      ar: 'العرض الذهبي الأكثر طلباً في المغرب',
      fr: 'Offre Best-Seller au Maroc',
      en: 'Morocco’s #1 Fragrance Bundle',
    },
    h1: {
      ar: 'باك 4 عطور × 30ml بـ 200 درهم مع توصيل مجاني بالمغرب',
      fr: 'Pack 4 Parfums × 30ml à 200 MAD — Livraison Gratuite Maroc',
      en: 'Custom 4 × 30ml Extrait Perfume Pack — 200 MAD Free Shipping',
    },
    lead: {
      ar: 'صمّم باقتك الخاصة واختر 4 عطور مختلفة من أصل 33 عطراً فاخراً (رجالي، نسائي، أو للجنسين) بسعر 200 درهم فقط شامل التوصيل المجاني لجميع المدن المغربية.',
      fr: 'Composez votre coffret sur-mesure de 4 parfums Extrait 30% (homme, femme ou unisexe) à seulement 200 MAD avec livraison gratuite partout au Maroc.',
      en: 'Build your bespoke 4 × 30ml Extrait de Parfum gift box from 33 scents for just 200 MAD with complimentary nationwide delivery across Morocco.',
    },
    seoTitle: {
      ar: 'باك 4 عطور بـ 200 درهم وتوصيل مجاني في المغرب | دار حرمن',
      fr: 'Pack 4 Parfums 200 DH Livraison Gratuite Maroc | Maison Harmane',
      en: '4-Perfume Pack 200 MAD Free Delivery Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'اختر 4 عطور Extrait de Parfum 30% بحجم 30ml بـ 200 درهم فقط مع شحن مجاني للدار البيضاء والرباط ومراكش وطنجة وكل المغرب والدفع عند الاستلام.',
      fr: 'Choisissez 4 parfums Extrait 30% format 30ml pour 200 MAD avec livraison offerte dans tout le Maroc et vérification avant paiement.',
      en: 'Pick any 4 luxury 30ml Extrait de Parfum bottles for 200 MAD including free nationwide shipping and Cash on Delivery across Morocco.',
    },
    keywords: [
      'باك 4 عطور 200 درهم',
      'pack 4 parfums 200 dh maroc',
      'coffret parfum cadeau maroc',
      'باقة عطور هدية المغرب',
    ],
  },
  {
    slug: 'extrait-de-parfum-morocco',
    filterCategory: 'unisex',
    eyebrow: {
      ar: 'عطور النيش والعود للجنسين — Extrait 30%',
      fr: 'Haute Parfumerie & Niche Unisexe — Extrait 30%',
      en: 'Niche & Unisex Haute Parfumerie — 30% Extrait',
    },
    h1: {
      ar: 'عطور نيش وعود Extrait de Parfum 30% في المغرب',
      fr: 'Parfums de Niche & Oud Extrait 30% au Maroc',
      en: 'Luxury Niche & Oud 30% Extrait Perfumes in Morocco',
    },
    lead: {
      ar: 'استمتع بعطور النيش الفاخرة والعود والعنبر والزعفران من دار حرمن (حرمن روج 540، حرمن خمرة قهوة، حرمن إمبريال فالي) بتركيز Extrait 30% وفوحان ملكي.',
      fr: 'Plongez dans l’univers niche, oud, ambre et safran en Extrait de Parfum 30% au Maroc — sillage royal et prix juste.',
      en: 'Experience iconic niche, oud, saffron, and amber 30% Extrait de Parfum creations crafted for extraordinary longevity in Morocco.',
    },
    seoTitle: {
      ar: 'عطور النيش والعود Extrait de Parfum 30% في المغرب | دار حرمن',
      fr: 'Parfums de Niche & Oud Extrait 30% au Maroc | Maison Harmane',
      en: 'Niche & Oud 30% Extrait de Parfum in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'تشكيلة عطور النيش والعود للجنسين في المغرب بتركيز Extrait de Parfum 30% وثبات طويل الأمد ابتداءً من 50 درهم مع الدفع عند الاستلام.',
      fr: 'Parfums de niche unisexe Extrait 30% au Maroc (oud, ambre, vanille, safran) dès 50 MAD. Paiement à la livraison.',
      en: 'Shop unisex niche & oud 30% Extrait de Parfum in Morocco starting at 50 MAD with fast nationwide COD shipping.',
    },
    keywords: [
      'عطور نيش في المغرب',
      'عطور العود المغرب',
      'parfum niche maroc extrait',
      'harmane rouge 540 maroc prix',
    ],
  },
];

export const SEO_CITY_LANDINGS: SeoCollectionLanding[] = [
  {
    slug: 'parfum-casablanca',
    filterCategory: 'all',
    cityLabel: { ar: 'الدار البيضاء', fr: 'Casablanca', en: 'Casablanca' },
    deliverySpeed: '24h',
    eyebrow: {
      ar: 'توصيل سريع 24 ساعة في الدار البيضاء · الدفع عند الاستلام',
      fr: 'Livraison Express 24h à Casablanca · Paiement à la livraison',
      en: '24h Express Delivery in Casablanca · Cash on Delivery',
    },
    h1: {
      ar: 'عطور فاخرة Extrait 30% في الدار البيضاء — توصيل 24 ساعة',
      fr: 'Parfums de Luxe Extrait 30% à Casablanca — Livraison 24h',
      en: 'Luxury 30% Extrait Perfumes in Casablanca — 24h Delivery',
    },
    lead: {
      ar: 'اطلب عطور دار حرمن المركّزة (Extrait de Parfum 30%) مباشرة من الدار البيضاء مع توصيل سريع خلال 24 ساعة لجميع الأحياء (المعاريف، أنفا، عين الذئاب، سيدي معروف…) وفحص الطرد قبل الدفع.',
      fr: 'Commandez vos Extraits de Parfum 30% Maison Harmane à Casablanca avec livraison express sous 24h (Maârif, Anfa, Aïn Diab, Sidi Maârouf…) et vérification du colis avant paiement.',
      en: 'Order Maison Harmane 30% Extrait de Parfum directly in Casablanca with 24h express delivery across all districts and parcel inspection before paying.',
    },
    seoTitle: {
      ar: 'عطور فاخرة في الدار البيضاء Extrait 30% وتوصيل 24 ساعة | دار حرمن',
      fr: 'Parfum Casablanca Extrait 30% Livraison 24h dès 50 MAD | Maison Harmane',
      en: 'Luxury Perfume Casablanca 24h Delivery from 50 MAD | Maison Harmane',
    },
    seoDescription: {
      ar: 'تسوق أفضل العطور الرجالية والنسائية والنيش بتركيز 30% في الدار البيضاء ابتداءً من 50 درهم. توصيل 24 ساعة مجاني للباك 4 عطور والدفع عند الاستلام.',
      fr: 'Parfums homme, femme et niche Extrait 30% à Casablanca dès 50 MAD. Livraison 24h gratuite dès 200 MAD et paiement à la livraison.',
      en: 'Shop 30% Extrait men, women & niche perfumes in Casablanca from 50 MAD. Free 24h shipping on 4-packs and Cash on Delivery.',
    },
    keywords: ['عطور الدار البيضاء', 'parfum casablanca livraison 24h', 'extrait de parfum casablanca'],
  },
  {
    slug: 'parfum-rabat',
    filterCategory: 'all',
    cityLabel: { ar: 'الرباط', fr: 'Rabat', en: 'Rabat' },
    deliverySpeed: '24h',
    eyebrow: {
      ar: 'توصيل سريع 24 ساعة في الرباط وسلا وتمارة',
      fr: 'Livraison Rapide 24h à Rabat, Salé & Témara',
      en: '24h Fast Delivery in Rabat, Salé & Témara',
    },
    h1: {
      ar: 'عطور Extrait de Parfum 30% في الرباط — توصيل سريع',
      fr: 'Parfums Extrait de Parfum 30% à Rabat — Livraison Express',
      en: '30% Extrait Perfumes in Rabat — Express Delivery',
    },
    lead: {
      ar: 'اكتشف 33 عطراً فاخراً بتركيز 30% تصلك إلى الرباط (أكدال، حي الرياض، حسان، السويسي) خلال 24 ساعة عمل مع حق فتح الطرد والتأكد قبل الأداء نقداً.',
      fr: 'Découvrez nos 33 Extraits de Parfum 30% livrés à Rabat (Agdal, Hay Riad, Hassan, Souissi) en 24h ouvrées avec paiement à la livraison.',
      en: 'Explore 33 luxury 30% Extrait perfumes delivered to Rabat (Agdal, Hay Riad, Hassan, Souissi) within 24 business hours with COD inspection.',
    },
    seoTitle: {
      ar: 'شراء عطور فاخرة في الرباط Extrait 30% | دار حرمن ابتداءً من 50 درهم',
      fr: 'Parfum Rabat Extrait 30% Livraison 24h | Maison Harmane',
      en: 'Buy Luxury Perfumes in Rabat 24h Delivery | Maison Harmane',
    },
    seoDescription: {
      ar: 'اطلب عطور دار حرمن الثابتة في الرباط وسلا وتمارة بتركيز 30% ابتداءً من 50 درهم. باك 4 عطور بـ 200 درهم مع توصيل مجاني.',
      fr: 'Commandez des parfums longue tenue Extrait 30% à Rabat dès 50 MAD. Pack 4×30ml à 200 MAD livraison gratuite.',
      en: 'Order long-lasting 30% Extrait perfumes in Rabat starting at 50 MAD with free shipping on 4-perfume packs.',
    },
    keywords: ['عطور الرباط', 'parfum rabat agdal', 'livraison parfum rabat'],
  },
  {
    slug: 'parfum-marrakech',
    filterCategory: 'all',
    cityLabel: { ar: 'مراكش', fr: 'Marrakech', en: 'Marrakech' },
    deliverySpeed: '24–48h',
    eyebrow: {
      ar: 'شحن سريع 24–48 ساعة إلى مراكش · الدفع عند الاستلام',
      fr: 'Livraison 24–48h à Marrakech · Paiement à la livraison',
      en: '24–48h Delivery to Marrakech · Cash on Delivery',
    },
    h1: {
      ar: 'أفضل العطور الثابتة في مراكش — Extrait de Parfum 30%',
      fr: 'Meilleurs Parfums Longue Tenue à Marrakech — Extrait 30%',
      en: 'Best Long-Lasting Extrait Perfumes in Marrakech',
    },
    lead: {
      ar: 'عطور مركّزة بنسبة 30% تتحمّل حرارة مراكش وتدوم طوال اليوم والسهرات، بتوصيل سريع خلال 24–48 ساعة إلى جليز، النخيل والمدينة مع فحص الطرد قبل الأداء.',
      fr: 'Des Extraits 30% pensés pour tenir sous le soleil de Marrakech du matin aux soirées — livraison 24–48h à Guéliz, Hivernage et partout à Marrakech.',
      en: 'High-concentration 30% Extraits crafted to last through Marrakech sun and evenings — 24–48h delivery with inspect-before-paying COD.',
    },
    seoTitle: {
      ar: 'عطور فاخرة ثابتة في مراكش Extrait 30% | دار حرمن',
      fr: 'Parfum Marrakech Extrait 30% Longue Tenue | Maison Harmane',
      en: 'Luxury Perfumes in Marrakech 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'تسوق عطور دار حرمن بتركيز Extrait 30% في مراكش ابتداءً من 50 درهم مع توصيل سريع خلال 24–48 ساعة والدفع عند الاستلام.',
      fr: 'Parfums Extrait 30% livrés à Marrakech en 24–48h dès 50 MAD. Pack 4 parfums à 200 MAD livraison offerte.',
      en: 'Shop 30% Extrait perfumes in Marrakech from 50 MAD with 24–48h delivery and Cash on Delivery.',
    },
    keywords: ['عطور مراكش', 'parfum marrakech gueliz', 'extrait parfum marrakech'],
  },
  {
    slug: 'parfum-tanger',
    filterCategory: 'all',
    cityLabel: { ar: 'طنجة', fr: 'Tanger', en: 'Tangier' },
    deliverySpeed: '24–48h',
    eyebrow: {
      ar: 'توصيل سريع 24–48 ساعة إلى طنجة والشمال',
      fr: 'Livraison Express 24–48h à Tanger & Nord du Maroc',
      en: '24–48h Delivery to Tangier & Northern Morocco',
    },
    h1: {
      ar: 'عطور فاخرة في طنجة بتركيز 30% — دار حرمن',
      fr: 'Parfums de Luxe à Tanger Extrait 30% — Maison Harmane',
      en: 'Luxury 30% Extrait Perfumes in Tangier — Maison Harmane',
    },
    lead: {
      ar: 'استمتع بـ 33 عطراً فاخراً بتركيز Extrait 30% مع توصيل سريع خلال 24–48 ساعة إلى طنجة (ملاباطا، إيبيريا، وسط المدينة) وتطوان مع الدفع نقداً عند الاستلام.',
      fr: 'Nos 33 créations Extrait de Parfum 30% livrées en 24–48h à Tanger (Malabata, Iberia, Centre-ville) avec vérification avant paiement.',
      en: 'All 33 Maison Harmane 30% Extrait creations delivered to Tangier within 24–48h with parcel verification before payment.',
    },
    seoTitle: {
      ar: 'شراء عطور فاخرة في طنجة Extrait 30% | دار حرمن',
      fr: 'Parfum Tanger Extrait 30% Livraison 24–48h | Maison Harmane',
      en: 'Luxury Perfumes in Tangier 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'عطور رجالية ونسائية ونيش ثابتة في طنجة ابتداءً من 50 درهم مع توصيل سريع خلال 24–48 ساعة والدفع عند الاستلام.',
      fr: 'Commandez vos parfums Extrait 30% à Tanger dès 50 MAD avec livraison rapide et paiement à la livraison.',
      en: 'Order 30% Extrait perfumes in Tangier starting at 50 MAD with 24–48h Cash on Delivery shipping.',
    },
    keywords: ['عطور طنجة', 'parfum tanger livraison', 'extrait de parfum tanger'],
  },
  {
    slug: 'parfum-fes',
    filterCategory: 'all',
    cityLabel: { ar: 'فاس', fr: 'Fès', en: 'Fes' },
    deliverySpeed: '24–48h',
    eyebrow: {
      ar: 'توصيل سريع 24–48 ساعة إلى فاس ومكناس',
      fr: 'Livraison 24–48h à Fès & Meknès · Paiement à la livraison',
      en: '24–48h Delivery to Fes & Meknes · Cash on Delivery',
    },
    h1: {
      ar: 'عطور فاخرة Extrait 30% في فاس — الدفع عند الاستلام',
      fr: 'Parfums de Luxe Extrait 30% à Fès — Paiement à la Livraison',
      en: 'Luxury 30% Extrait Perfumes in Fes — Cash on Delivery',
    },
    lead: {
      ar: 'اختر عطرك المفضل أو باك 4 عطور بـ 200 درهم شامل الشحن المجاني إلى فاس ومكناس، مع توصيل خلال 24–48 ساعة وفحص الطرد قبل الأداء.',
      fr: 'Choisissez votre fragrance ou le Pack 4×30ml à 200 MAD livraison offerte sur Fès et Meknès en 24–48h avec vérification du colis.',
      en: 'Choose your signature scent or our 200 MAD 4-perfume pack with free shipping to Fes & Meknes in 24–48h and COD inspection.',
    },
    seoTitle: {
      ar: 'عطور فاخرة في فاس Extrait 30% وتوصيل سريع | دار حرمن',
      fr: 'Parfum Fès Extrait 30% dès 50 MAD | Maison Harmane',
      en: 'Luxury Perfumes in Fes 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'تسوق عطور دار حرمن الفاخرة في فاس ومكناس بتركيز 30% ابتداءً من 50 درهم مع توصيل سريع والدفع عند الاستلام.',
      fr: 'Parfums longue tenue Extrait 30% livrés à Fès en 24–48h dès 50 MAD avec paiement à la livraison.',
      en: 'Shop long-lasting 30% Extrait perfumes in Fes from 50 MAD with 24–48h Cash on Delivery.',
    },
    keywords: ['عطور فاس', 'parfum fes livraison', 'عطور مكناس'],
  },
  {
    slug: 'parfum-agadir',
    filterCategory: 'all',
    cityLabel: { ar: 'أكادير', fr: 'Agadir', en: 'Agadir' },
    deliverySpeed: '24–48h',
    eyebrow: {
      ar: 'توصيل سريع 24–48 ساعة إلى أكادير وسوس',
      fr: 'Livraison 24–48h à Agadir & Souss · Paiement à la livraison',
      en: '24–48h Delivery to Agadir & Souss · Cash on Delivery',
    },
    h1: {
      ar: 'عطور Extrait 30% في أكادير — توصيل لباب المنزل',
      fr: 'Parfums Extrait 30% à Agadir — Livraison à Domicile',
      en: '30% Extrait Perfumes in Agadir — Doorstep Delivery',
    },
    lead: {
      ar: 'من العطور المنعشة الساحلية إلى عطور العود والعنبر الفاخرة — توصيل سريع خلال 24–48 ساعة إلى أكادير، إنزكان وآيت ملول مع الدفع عند الاستلام.',
      fr: 'Des fragrances fraîches aux accords ambre et oud — livraison 24–48h à Agadir, Inezgane et Aït Melloul avec paiement à la livraison.',
      en: 'From breezy coastal scents to rich amber and oud — 24–48h doorstep delivery across Agadir with Cash on Delivery.',
    },
    seoTitle: {
      ar: 'شراء عطور فاخرة في أكادير Extrait 30% | دار حرمن',
      fr: 'Parfum Agadir Extrait 30% Livraison 24–48h | Maison Harmane',
      en: 'Luxury Perfumes in Agadir 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'اطلب عطور دار حرمن الثابتة في أكادير بتركيز Extrait 30% ابتداءً من 50 درهم. باك 4 عطور بـ 200 درهم مع توصيل مجاني.',
      fr: 'Commandez vos Extraits de Parfum 30% à Agadir dès 50 MAD. Pack 4 parfums 200 MAD livraison offerte.',
      en: 'Order long-lasting 30% Extrait perfumes in Agadir from 50 MAD with free shipping on 4-perfume packs.',
    },
    keywords: ['عطور أكادير', 'parfum agadir livraison', 'extrait de parfum agadir'],
  },
  {
    slug: 'parfum-meknes',
    kind: 'city',
    filterCategory: 'all',
    cityLabel: { ar: 'مكناس', fr: 'Meknès', en: 'Meknes' },
    deliverySpeed: '24–48h',
    eyebrow: {
      ar: 'توصيل سريع 24–48 ساعة إلى مكناس · الدفع عند الاستلام',
      fr: 'Livraison 24–48h à Meknès · Paiement à la livraison',
      en: '24–48h Delivery to Meknes · Cash on Delivery',
    },
    h1: {
      ar: 'عطور فاخرة Extrait 30% في مكناس — توصيل سريع',
      fr: 'Parfums de Luxe Extrait 30% à Meknès — Livraison Rapide',
      en: 'Luxury 30% Extrait Perfumes in Meknes — Fast Delivery',
    },
    lead: {
      ar: 'اطلب عطور دار حرمن المركّزة بنسبة 30% إلى مكناس (حمرية، مرجان، وسط المدينة) خلال 24–48 ساعة مع فحص الطرد قبل الأداء نقداً.',
      fr: 'Commandez vos Extraits 30% livrés à Meknès (Hamria, Marjane, Centre) en 24–48h avec vérification du colis avant paiement.',
      en: 'Order 30% Extrait perfumes delivered to Meknes within 24–48h with parcel verification before paying cash.',
    },
    seoTitle: {
      ar: 'شراء عطور فاخرة في مكناس Extrait 30% | دار حرمن',
      fr: 'Parfum Meknès Extrait 30% Livraison 24–48h | Maison Harmane',
      en: 'Buy Luxury Perfumes in Meknes 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'عطور رجالية ونسائية ونيش بتركيز Extrait 30% في مكناس ابتداءً من 50 درهم مع توصيل مجاني لباقة 4 عطور والدفع عند الاستلام.',
      fr: 'Parfums homme, femme et niche Extrait 30% à Meknès dès 50 MAD. Pack 4 parfums 200 MAD livraison offerte.',
      en: 'Shop 30% Extrait perfumes in Meknes from 50 MAD with free delivery on 4-perfume packs and COD.',
    },
    keywords: ['عطور مكناس', 'parfum meknes livraison', 'extrait de parfum meknes'],
  },
  {
    slug: 'parfum-oujda',
    kind: 'city',
    filterCategory: 'all',
    cityLabel: { ar: 'وجدة', fr: 'Oujda', en: 'Oujda' },
    deliverySpeed: '24–72h',
    eyebrow: {
      ar: 'شحن موثوق 24–72 ساعة إلى وجدة والجهة الشرقية',
      fr: 'Livraison 24–72h à Oujda & Oriental · Paiement à la livraison',
      en: '24–72h Delivery to Oujda & Eastern Morocco · COD',
    },
    h1: {
      ar: 'عطور فاخرة ثابتة في وجدة — Extrait de Parfum 30%',
      fr: 'Parfums Longue Tenue Extrait 30% à Oujda — Maison Harmane',
      en: 'Long-Lasting 30% Extrait Perfumes in Oujda',
    },
    lead: {
      ar: 'تشكيلة دار حرمن الكاملة بتركيز 30% تصلك إلى وجدة والناظور وبركان خلال 24 إلى 72 ساعة مع توصيل مجاني للباقة الرباعية وفحص الطرد قبل الأداء.',
      fr: 'Toute la collection Maison Harmane 30% livrée à Oujda, Nador et Berkane sous 24–72h avec paiement à la livraison.',
      en: 'Full Maison Harmane 30% Extrait catalog delivered to Oujda and Eastern Morocco within 24–72h with COD.',
    },
    seoTitle: {
      ar: 'شراء عطور فاخرة في وجدة Extrait 30% | دار حرمن',
      fr: 'Parfum Oujda Extrait 30% Paiement à la Livraison | Maison Harmane',
      en: 'Buy Luxury Perfumes in Oujda 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'اطلب عطور دار حرمن المركزة بنسبة 30% في وجدة والشرق ابتداءً من 50 درهم مع توصيل سريع والدفع عند الاستلام.',
      fr: 'Commandez vos Extraits de Parfum 30% à Oujda dès 50 MAD avec livraison rapide et paiement à la réception.',
      en: 'Order 30% Extrait perfumes in Oujda starting at 50 MAD with Cash on Delivery.',
    },
    keywords: ['عطور وجدة', 'parfum oujda livraison', 'عطور الشرق المغرب'],
  },
  {
    slug: 'parfum-kenitra',
    kind: 'city',
    filterCategory: 'all',
    cityLabel: { ar: 'القنيطرة', fr: 'Kénitra', en: 'Kenitra' },
    deliverySpeed: '24–48h',
    eyebrow: {
      ar: 'توصيل سريع 24–48 ساعة إلى القنيطرة · الدفع عند الاستلام',
      fr: 'Livraison 24–48h à Kénitra · Paiement à la livraison',
      en: '24–48h Delivery to Kenitra · Cash on Delivery',
    },
    h1: {
      ar: 'عطور Extrait de Parfum 30% في القنيطرة — توصيل سريع',
      fr: 'Parfums Extrait 30% à Kénitra — Livraison Express',
      en: '30% Extrait Perfumes in Kenitra — Express Delivery',
    },
    lead: {
      ar: 'تسوق 33 عطراً فاخراً بتركيز 30% مع توصيل سريع إلى القنيطرة ومهدية خلال 24 إلى 48 ساعة وحق فحص الطرد قبل الدفع نقداً.',
      fr: 'Découvrez nos 33 Extraits 30% livrés à Kénitra et Mehdia en 24–48h avec vérification avant paiement.',
      en: 'Shop 33 luxury 30% Extrait perfumes delivered to Kenitra in 24–48h with inspect-before-paying COD.',
    },
    seoTitle: {
      ar: 'عطور فاخرة في القنيطرة Extrait 30% وتوصيل سريع | دار حرمن',
      fr: 'Parfum Kénitra Extrait 30% dès 50 MAD | Maison Harmane',
      en: 'Luxury Perfumes in Kenitra 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'اطلب أفضل العطور الرجالية والنسائية والنيش في القنيطرة بتركيز 30% ابتداءً من 50 درهم وتوصيل مجاني لباك 4 عطور.',
      fr: 'Parfums homme, femme et niche Extrait 30% à Kénitra dès 50 MAD. Livraison gratuite dès 200 MAD.',
      en: 'Order long-lasting 30% Extrait perfumes in Kenitra from 50 MAD with free shipping from 200 MAD.',
    },
    keywords: ['عطور القنيطرة', 'parfum kenitra livraison', 'extrait de parfum kenitra'],
  },
  {
    slug: 'parfum-tetouan',
    kind: 'city',
    filterCategory: 'all',
    cityLabel: { ar: 'تطوان', fr: 'Tétouan', en: 'Tetouan' },
    deliverySpeed: '24–48h',
    eyebrow: {
      ar: 'توصيل سريع 24–48 ساعة إلى تطوان ومرتيل والمضيق',
      fr: 'Livraison 24–48h à Tétouan, Martil & M’diq',
      en: '24–48h Delivery to Tetouan, Martil & M’diq',
    },
    h1: {
      ar: 'عطور فاخرة Extrait 30% في تطوان — الدفع عند الاستلام',
      fr: 'Parfums de Luxe Extrait 30% à Tétouan — Maison Harmane',
      en: 'Luxury 30% Extrait Perfumes in Tetouan',
    },
    lead: {
      ar: 'عطور فاخرة مركّزة بنسبة 30% تصلك إلى تطوان ومرتيل والفنيدق خلال 24 إلى 48 ساعة مع فحص الطرد قبل الدفع نقداً للموزّع.',
      fr: 'Extraits de Parfum 30% livrés à Tétouan, Martil et Fnideq sous 24–48h avec vérification du colis.',
      en: 'Luxury 30% Extrait perfumes delivered to Tetouan and northern coastal towns in 24–48h with COD.',
    },
    seoTitle: {
      ar: 'شراء عطور فاخرة في تطوان Extrait 30% | دار حرمن',
      fr: 'Parfum Tétouan Extrait 30% Livraison Rapide | Maison Harmane',
      en: 'Buy Luxury Perfumes in Tetouan 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'تسوق عطور دار حرمن المركزة بنسبة 30% في تطوان ابتداءً من 50 درهم. باك 4 عطور بـ 200 درهم شامل الشحن المجاني.',
      fr: 'Commandez vos parfums Extrait 30% à Tétouan dès 50 MAD. Pack 4 parfums 200 MAD livraison gratuite.',
      en: 'Shop 30% Extrait perfumes in Tetouan from 50 MAD with free shipping on 4-perfume packs.',
    },
    keywords: ['عطور تطوان', 'parfum tetouan livraison', 'عطور مرتيل'],
  },
];

export const SEO_NOTE_LANDINGS: SeoCollectionLanding[] = [
  {
    slug: 'parfum-oud-maroc',
    kind: 'note',
    filterCategory: 'all',
    filterSkus: ['MH-TOM-06', 'MH-LAT-26', 'MH-IMP-27', 'MH-GHO-31', 'MH-NIS-10', 'MH-BVL-05'],
    eyebrow: {
      ar: 'دليل النوتات العطرية · العود والأخشاب الملكية',
      fr: 'Guide des Notes · Oud & Bois Orientaux',
      en: 'Olfactory Notes Guide · Royal Oud & Woods',
    },
    h1: {
      ar: 'أفضل عطور العود والأخشاب الشرقية في المغرب — Extrait 30%',
      fr: 'Meilleurs Parfums Oud & Bois Orientaux au Maroc — Extrait 30%',
      en: 'Best Oud & Oriental Woody 30% Extrait Perfumes in Morocco',
    },
    lead: {
      ar: 'مجموعة مختارة من أرقى عطور العود المدخن وخشب الصندل والجلد الفاخر بتركيز 30% تمنحك حضوراً مهيباً في المناسبات والأمسيات ابتداءً من 50 درهم.',
      fr: 'Une sélection dédiée au oud velouté, bois de santal et accords cuirés en concentration Extrait 30% dès 50 MAD.',
      en: 'Curated smoky oud, sandalwood, and leather 30% Extrait creations crafted for commanding evening presence from 50 MAD.',
    },
    seoTitle: {
      ar: 'أفضل عطور العود في المغرب Extrait 30% ابتداءً من 50 درهم | دار حرمن',
      fr: 'Meilleurs Parfums Oud au Maroc Extrait 30% dès 50 MAD | Maison Harmane',
      en: 'Best Oud Perfumes in Morocco 30% Extrait from 50 MAD | Maison Harmane',
    },
    seoDescription: {
      ar: 'اكتشف أرقى عطور العود والأخشاب الشرقية الثابتة في المغرب من دار حرمن (حرمن عود وود، عود مود، إمبريال فالي) بتركيز 30% والدفع عند الاستلام.',
      fr: 'Découvrez les meilleurs parfums oud et boisés au Maroc en Extrait 30% (Harmane Oud Wood, Oud Mood, Imperial Valley). Paiement à la livraison.',
      en: 'Explore Morocco’s finest long-lasting oud & woody 30% Extrait perfumes starting at 50 MAD with Cash on Delivery.',
    },
    keywords: ['عطور العود في المغرب', 'أفضل عطر عود رجالي المغرب', 'parfum oud maroc prix', 'عطور خشبية ثابتة'],
  },
  {
    slug: 'parfum-vanille-maroc',
    kind: 'note',
    filterCategory: 'all',
    filterSkus: ['MH-KAY-16', 'MH-KHA-12', 'MH-STR-11', 'MH-AZZ-09', 'MH-YSL-20', 'MH-DIO-21', 'MH-SCA-33', 'MH-BUR-25'],
    eyebrow: {
      ar: 'دليل النوتات العطرية · الفانيليا والغورماند الدافئ',
      fr: 'Guide des Notes · Vanille & Gourmandises',
      en: 'Olfactory Notes Guide · Warm Vanilla & Gourmand',
    },
    h1: {
      ar: 'أفضل عطور الفانيليا والقهوة والغورماند في المغرب — Extrait 30%',
      fr: 'Meilleurs Parfums Vanille & Gourmands au Maroc — Extrait 30%',
      en: 'Best Vanilla, Coffee & Gourmand 30% Extrait Perfumes in Morocco',
    },
    lead: {
      ar: 'توليفات دافئة وجذابة تمزج الفانيليا الغنية بالتونكا والقرفة والقهوة المحمصة والعسل بتركيز 30% وثبات يأسر الحواس طوال المساء.',
      fr: 'Des créations enveloppantes mêlant vanille intense, fève tonka, café torréfié et miel en Extrait 30% longue tenue.',
      en: 'Addictive warm blends of rich vanilla, tonka bean, roasted coffee, and honey in 30% Extrait concentration.',
    },
    seoTitle: {
      ar: 'أفضل عطور الفانيليا والغورماند في المغرب Extrait 30% | دار حرمن',
      fr: 'Meilleurs Parfums Vanille & Gourmands au Maroc | Maison Harmane',
      en: 'Best Vanilla & Gourmand Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'تسوّق أجمل عطور الفانيليا النسائية والرجالية والجنسين في المغرب (فانيليا 28، خمرة قهوة، سترونغر، بلاك أوبيوم) ابتداءً من 50 درهم.',
      fr: 'Commandez les meilleurs parfums vanille et gourmands au Maroc dès 50 MAD en Extrait 30% avec livraison rapide.',
      en: 'Shop Morocco’s top vanilla and gourmand 30% Extrait perfumes starting from 50 MAD with Cash on Delivery.',
    },
    keywords: ['عطور الفانيليا في المغرب', 'عطور نسائية بالفانيليا', 'parfum vanille maroc', 'parfum gourmand maroc'],
  },
  {
    slug: 'parfum-ambre-safran-maroc',
    kind: 'note',
    filterCategory: 'all',
    filterSkus: ['MH-BAC-32', 'MH-GHO-31', 'MH-IMP-27', 'MH-LAT-26', 'MH-YSL-18', 'MH-VER-30', 'MH-LIN-24'],
    eyebrow: {
      ar: 'دليل النوتات العطرية · العنبر الملكي والزعفران',
      fr: 'Guide des Notes · Ambre Royal & Safran',
      en: 'Olfactory Notes Guide · Royal Amber & Saffron',
    },
    h1: {
      ar: 'عطور العنبر والزعفران الفاخرة في المغرب — Extrait 30%',
      fr: 'Parfums Ambre & Safran de Luxe au Maroc — Extrait 30%',
      en: 'Luxury Amber & Saffron 30% Extrait Perfumes in Morocco',
    },
    lead: {
      ar: 'إبداعات راقية تتألق بالزعفران الذهبي وخشب العنبر والمسك الأبيض لمن يبحث عن بصمة نيش لا تُنسى وفوحان استثنائي.',
      fr: 'Des signatures niche sublimées par le safran doré, l’ambre gris et les bois précieux en Extrait de Parfum 30%.',
      en: 'Unforgettable niche creations illuminated by golden saffron, amberwood, and velvet musks in 30% Extrait.',
    },
    seoTitle: {
      ar: 'أفضل عطور العنبر والزعفران في المغرب Extrait 30% | دار حرمن',
      fr: 'Parfums Ambre & Safran Extrait 30% au Maroc | Maison Harmane',
      en: 'Best Amber & Saffron Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'تشكيلة عطور العنبر والزعفران المركزة 30% في المغرب (حرمن روج 540، غبار الذهب، إمبريال فالي) ابتداءً من 50 درهم والدفع عند الاستلام.',
      fr: 'Explorez nos parfums ambre et safran Extrait 30% au Maroc dès 50 MAD avec livraison gratuite dès 200 MAD.',
      en: 'Discover luxury amber & saffron 30% Extrait perfumes in Morocco from 50 MAD with Cash on Delivery.',
    },
    keywords: ['عطور العنبر والزعفران المغرب', 'parfum ambre safran maroc', 'عطور نيش عنبرية'],
  },
  {
    slug: 'parfum-agrumes-frais-maroc',
    kind: 'note',
    filterCategory: 'all',
    filterSkus: ['MH-BLE-01', 'MH-ACQ-07', 'MH-LIG-13', 'MH-CRE-02', 'MH-NIS-10', 'MH-ESC-14', 'MH-LIM-15', 'MH-AMO-04'],
    eyebrow: {
      ar: 'دليل النوتات العطرية · الحمضيات والانتعاش الصيفي',
      fr: 'Guide des Notes · Agrumes & Fraîcheur Estivale',
      en: 'Olfactory Notes Guide · Fresh Citrus & Summer',
    },
    h1: {
      ar: 'أفضل عطور الحمضيات والانتعاش الصيفي الثابتة في المغرب',
      fr: 'Meilleurs Parfums Frais & Agrumes Longue Tenue au Maroc',
      en: 'Best Long-Lasting Fresh Citrus & Summer Perfumes in Morocco',
    },
    lead: {
      ar: 'عطور مشرقة بالبرغموت والجريب فروت والنفحات البحرية النقية بتركيز Extrait 30% تصمد في حرارة الصيف المغربي وأيام العمل.',
      fr: 'Des fragrances lumineuses à la bergamote, pamplemousse et notes marines en Extrait 30% conçues pour résister à la chaleur marocaine.',
      en: 'Crisp bergamot, grapefruit, and marine 30% Extrait creations engineered to stay fresh through Moroccan summer days.',
    },
    seoTitle: {
      ar: 'أفضل العطور الصيفية المنعشة في المغرب Extrait 30% | دار حرمن',
      fr: 'Meilleurs Parfums Frais & Été au Maroc Extrait 30% | Maison Harmane',
      en: 'Best Fresh Summer Perfumes in Morocco 30% Extrait | Maison Harmane',
    },
    seoDescription: {
      ar: 'اكتشف أقوى العطور الصيفية والمنعشة بالحمضيات والبرغموت في المغرب بتركيز 30% (حرمن بلو، أكوا بروفومو، لايت بلو، أفينتوس) ابتداءً من 50 درهم.',
      fr: 'Commandez les meilleurs parfums frais et agrumes au Maroc en Extrait 30% dès 50 MAD avec paiement à la livraison.',
      en: 'Shop long-lasting fresh & citrus 30% Extrait summer perfumes in Morocco starting at 50 MAD.',
    },
    keywords: ['عطور صيفية منعشة المغرب', 'عطور الحمضيات والبرغموت', 'parfum frais ete maroc'],
  },
];

export const SEO_COMPARISON_LANDINGS: SeoCollectionLanding[] = [
  {
    slug: 'comparatif-bleu-vs-sauvage-vs-aventus',
    kind: 'comparison',
    filterCategory: 'men',
    filterSkus: ['MH-BLE-01', 'MH-DIO-03', 'MH-CRE-02', 'MH-AMO-04'],
    eyebrow: {
      ar: 'مقارنة خبراء العطور · أي عطر رجالي يناسبك؟',
      fr: 'Comparatif Expert · Quel Parfum Homme Choisir ?',
      en: 'Expert Comparison · Which Men’s Icon Fits You?',
    },
    h1: {
      ar: 'مقارنة أشهر العطور الرجالية: حرمن بلو ضد سوفاج إلكسير ضد أفينتوس ضد ريفليكسيون',
      fr: 'Comparatif Homme : Harmane Bleu vs Sauvage Elixir vs Aventus vs Reflection',
      en: 'Men’s Icons Compared: Harmane Bleu vs Sauvage Elixir vs Aventus vs Reflection',
    },
    lead: {
      ar: 'هل تحتار بين أقوى 4 عطور رجالية طلباً في المغرب؟ قارن بين النوتات ووقت الاستعمال وقوة الفوحان لتختار الأنسب لشخصيتك أو تجمعها الأربعة في باقة واحدة بـ 200 درهم.',
      fr: 'Vous hésitez entre nos 4 best-sellers masculins ? Comparez leurs notes, moments idéaux et sillage, ou réunissez-les en un seul Pack 4 à 200 MAD.',
      en: 'Torn between our 4 top men’s creations? Compare notes, ideal occasions, and projection side by side — or take all 4 together for 200 MAD.',
    },
    comparisonSummary: {
      ar: 'حرمن بلو هو الأكثر أماناً وأناقة للعمل اليومي والاجتماعات، وحرمن أفينتوس يمنحك هيبة الفواكه المدخنة المميزة لكل الفصول، وحرمن سوفاج إلكسير يتفوّق في الفوحان الشتوي والسهرات، بينما يبرع حرمن ريفليكسيون في النقاء الأرستقراطي والمناسبات الرسمية.',
      fr: 'Harmane Bleu brille par sa polyvalence bureau/quotidien, Aventus impose son caractère ananas fumé en toute saison, Sauvage Elixir domine les soirées par son sillage intense, et Reflection incarne l’élégance propre des grandes occasions.',
      en: 'Harmane Bleu excels for daily office elegance, Aventus delivers smoky charismatic versatility year-round, Sauvage Elixir leads evening projection, and Reflection defines refined formal purity.',
    },
    seoTitle: {
      ar: 'مقارنة أفضل العطور الرجالية في المغرب: بلو ضد سوفاج ضد أفينتوس | دار حرمن',
      fr: 'Comparatif Parfums Homme Maroc : Bleu vs Sauvage vs Aventus | Maison Harmane',
      en: 'Best Men’s Perfumes Compared in Morocco: Bleu vs Sauvage vs Aventus | Maison Harmane',
    },
    seoDescription: {
      ar: 'مقارنة شاملة بين أشهر العطور الرجالية بتركيز 30% في المغرب (حرمن بلو، سوفاج إلكسير، أفينتوس، ريفليكسيون) من حيث الثبات والفوحان والمناسبة.',
      fr: 'Comparatif détaillé entre Harmane Bleu, Sauvage Elixir, Aventus et Reflection en Extrait 30% au Maroc : tenue, sillage et saisons.',
      en: 'Side-by-side comparison of Morocco’s 4 top 30% Extrait men’s fragrances by notes, longevity, sillage, and occasion.',
    },
    keywords: ['مقارنة بلو شانيل وسوفاج وأفينتوس', 'أيهما أفضل حرمن بلو أم أفينتوس', 'comparatif parfum homme maroc'],
  },
  {
    slug: 'comparatif-libre-vs-black-opium-vs-vanilla-28',
    kind: 'comparison',
    filterCategory: 'women',
    filterSkus: ['MH-YSL-18', 'MH-YSL-20', 'MH-KAY-16', 'MH-COC-22'],
    eyebrow: {
      ar: 'مقارنة خبراء العطور · أي عطر نسائي يشبهك؟',
      fr: 'Comparatif Expert · Quel Parfum Femme Choisir ?',
      en: 'Expert Comparison · Which Women’s Icon Fits You?',
    },
    h1: {
      ar: 'مقارنة أشهر العطور النسائية: ليبر إنتنس ضد بلاك أوبيوم ضد فانيليا 28 ضد مادموازيل',
      fr: 'Comparatif Femme : Libre Intense vs Black Opium vs Vanilla 28 vs Mademoiselle',
      en: 'Women’s Icons Compared: Libre Intense vs Black Opium vs Vanilla 28 vs Mademoiselle',
    },
    lead: {
      ar: 'مقارنة عملية تساعدك على اختيار العطر النسائي المثالي للنهار أو السهرة أو الأعراس بين أكثر 4 عطور نسائية مبيعاً في دار حرمن بتركيز 30%.',
      fr: 'Un comparatif clair entre nos 4 best-sellers féminins Extrait 30% pour choisir selon votre style, la saison et vos soirées.',
      en: 'Compare our 4 most-loved women’s 30% Extrait scents to match your daily signature, celebrations, and evening wear.',
    },
    comparisonSummary: {
      ar: 'حرمن ليبر إنتنس يجمع بين قوة الخزامى وأنوثة الفانيليا للحضور الواثق، وبلاك أوبيوم خيار السهرات الساحر بالقهوة والأزهار البيضاء، وفانيليا 28 دافئ وحلو مثالي لعاشقات الغورماند واللايرينغ، أما مادموازيل فهو رمز الأناقة الكلاسيكية النهارية.',
      fr: 'Libre Intense allie lavande affirmée et vanille élégante, Black Opium séduit en soirée par son duo café-vanille, Vanilla 28 enveloppe d’une douceur gourmande idéale en layering, et Mademoiselle incarne le chic intemporel de jour.',
      en: 'Libre Intense balances bold lavender and warm vanilla, Black Opium owns evening glamour with coffee-vanilla, Vanilla 28 delivers cozy gourmand warmth, and Mademoiselle defines timeless daytime chic.',
    },
    seoTitle: {
      ar: 'مقارنة أشهر العطور النسائية في المغرب: ليبر ضد بلاك أوبيوم ضد فانيليا 28 | دار حرمن',
      fr: 'Comparatif Parfums Femme Maroc : Libre vs Black Opium vs Vanilla 28 | Maison Harmane',
      en: 'Women’s Perfumes Compared in Morocco: Libre vs Black Opium vs Vanilla 28 | Maison Harmane',
    },
    seoDescription: {
      ar: 'قارني بين حرمن ليبر إنتنس وبلاك أوبيوم وفانيليا 28 ومادموازيل بتركيز Extrait 30% لمعرفة الأنسب للعمل والسهرات والأعراس في المغرب.',
      fr: 'Comparez Harmane Libre Intense, Black Opium, Vanilla 28 et Mademoiselle en Extrait 30% au Maroc : tenue, notes et occasions.',
      en: 'Compare Harmane Libre Intense, Black Opium, Vanilla 28, and Mademoiselle 30% Extrait perfumes side by side.',
    },
    keywords: ['مقارنة عطور نسائية المغرب', 'ليبر ضد بلاك أوبيوم', 'comparatif parfum femme maroc'],
  },
  {
    slug: 'comparatif-rouge-540-vs-khamrah-vs-oud-wood',
    kind: 'comparison',
    filterCategory: 'all',
    filterSkus: ['MH-BAC-32', 'MH-KHA-12', 'MH-TOM-06', 'MH-IMP-27'],
    eyebrow: {
      ar: 'مقارنة عطور النيش الفاخرة · اختيار الذواقة',
      fr: 'Comparatif Haute Parfumerie & Niche · Extrait 30%',
      en: 'Niche Haute Parfumerie Comparison · 30% Extrait',
    },
    h1: {
      ar: 'مقارنة عطور النيش والعود: روج 540 ضد خمرة قهوة ضد عود وود ضد إمبريال فالي',
      fr: 'Comparatif Niche : Rouge 540 vs Khamrah Qahwa vs Oud Wood vs Imperial Valley',
      en: 'Niche Icons Compared: Rouge 540 vs Khamrah Qahwa vs Oud Wood vs Imperial Valley',
    },
    lead: {
      ar: 'مقارنة دقيقة بين أقوى 4 إبداعات نيش للجنسين بتركيز 30% في دار حرمن لمحبي الزعفران والعنبر والقهوة والعود الملكي.',
      fr: 'Comparez nos 4 créations niche unisexe les plus demandées en Extrait 30% : safran ambré, café épicé, oud velouté et cuir royal.',
      en: 'Compare our 4 boldest unisex niche 30% Extrait creations across saffron amber, spiced coffee, velvety oud, and leather.',
    },
    comparisonSummary: {
      ar: 'حرمن روج 540 يتألق بهالة زعفران وعنبر كريستالية تثير الإعجاب في كل الفصول، وخمرة قهوة يمنح دفئاً شرقياً مذهلاً بالقهوة المحمصة والقرفة، وعود وود يقدم عوداً ناعماً وراقياً يسهل ارتداؤه، بينما يفرض إمبريال فالي فخامة جلدية وعودية استثنائية.',
      fr: 'Rouge 540 rayonne par son aura safran-ambre cristalline toute l’année, Khamrah Qahwa enveloppe de café épicé chaleureux, Oud Wood offre un bois de oud raffiné et maîtrisé, et Imperial Valley impose un cuir-oud majestueux.',
      en: 'Rouge 540 radiates luminous saffron-amber year-round, Khamrah Qahwa brings cozy spiced coffee depth, Oud Wood delivers refined wearable oud, and Imperial Valley commands attention with regal leather-oud.',
    },
    seoTitle: {
      ar: 'مقارنة أفضل عطور النيش والعود في المغرب: روج 540 ضد خمرة ضد عود وود | دار حرمن',
      fr: 'Comparatif Parfums Niche Maroc : Rouge 540 vs Khamrah vs Oud Wood | Maison Harmane',
      en: 'Niche Perfumes Compared in Morocco: Rouge 540 vs Khamrah vs Oud Wood | Maison Harmane',
    },
    seoDescription: {
      ar: 'قارن بين أقوى عطور النيش بتركيز 30% في المغرب (حرمن روج 540، خمرة قهوة، عود وود، إمبريال فالي) واختر توقيعك العطري أو اجمعها في باقة واحدة.',
      fr: 'Comparatif des meilleurs parfums niche Extrait 30% au Maroc : Rouge 540, Khamrah Qahwa, Oud Wood et Imperial Valley.',
      en: 'Compare Morocco’s top unisex niche 30% Extrait perfumes side by side by scent profile, longevity, and occasion.',
    },
    keywords: ['مقارنة عطور النيش المغرب', 'بكرات روج ضد خمرة', 'comparatif parfum niche maroc'],
  },
];

export const ALL_SEO_LANDINGS: SeoCollectionLanding[] = [
  ...SEO_COLLECTION_LANDINGS,
  ...SEO_CITY_LANDINGS,
  ...SEO_NOTE_LANDINGS,
  ...SEO_COMPARISON_LANDINGS,
];

export function getMatchingPerfumesForCollection(
  col: SeoCollectionLanding,
  perfumes: Perfume[]
): Perfume[] {
  if (col.filterSkus && col.filterSkus.length > 0) {
    const ordered = col.filterSkus
      .map((sku) => perfumes.find((p) => p.sku === sku))
      .filter((p): p is Perfume => Boolean(p));
    if (ordered.length > 0) return ordered;
  }
  if (col.filterFamily && col.filterFamily !== 'all') {
    return perfumes.filter((p) => p.scentFamily === col.filterFamily);
  }
  if (col.filterCategory === 'all') return perfumes;
  return perfumes.filter((p) => p.category === col.filterCategory);
}

export function findSeoCollectionBySlug(slug: string): SeoCollectionLanding | undefined {
  const clean = slug.trim().toLowerCase();
  return ALL_SEO_LANDINGS.find((c) => c.slug === clean);
}

