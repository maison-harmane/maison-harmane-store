import type { CategoryId, TrilingualText } from '../types/store';

export interface SeoCollectionLanding {
  slug: string;
  filterCategory: CategoryId;
  highlightPack?: boolean;
  cityLabel?: TrilingualText;
  deliverySpeed?: string;
  eyebrow: TrilingualText;
  h1: TrilingualText;
  lead: TrilingualText;
  seoTitle: TrilingualText;
  seoDescription: TrilingualText;
  keywords: string[];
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
];

export function findSeoCollectionBySlug(slug: string): SeoCollectionLanding | undefined {
  const clean = slug.trim().toLowerCase();
  return (
    SEO_COLLECTION_LANDINGS.find((c) => c.slug === clean) ||
    SEO_CITY_LANDINGS.find((c) => c.slug === clean)
  );
}
