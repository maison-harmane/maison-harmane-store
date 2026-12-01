import type { CategoryId, TrilingualText } from '../types/store';

export interface SeoCollectionLanding {
  slug: string;
  filterCategory: CategoryId;
  highlightPack?: boolean;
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
      ar: 'تشكيلة عطور رجالية مركّزة بنسبة 30% (Extrait de Parfum) بثبات يدوم 24 ساعة على الملابس، ابتداءً من 50 درهم مع الدفع عند الاستلام وفحص الطرد قبل الأداء.',
      fr: 'Une sélection masculine en Extrait de Parfum 30% tenue 24h sur vêtements, dès 50 MAD avec paiement à la livraison partout au Maroc.',
      en: 'Curated 30% Extrait de Parfum men’s fragrances with 24h fabric longevity, starting from 50 MAD with Cash on Delivery nationwide in Morocco.',
    },
    seoTitle: {
      ar: 'أفضل العطور الرجالية في المغرب بثبات 24 ساعة | ميزون حرمن ابتداءً من 50 درهم',
      fr: 'Meilleurs Parfums Homme au Maroc dès 50 MAD | Extrait 30% Maison Harmane',
      en: 'Best Men’s Perfumes in Morocco from 50 MAD | 30% Extrait Maison Harmane',
    },
    seoDescription: {
      ar: 'تسوق أفضل العطور الرجالية الفاخرة في المغرب بتركيز Extrait de Parfum 30% (Sauvage، Bleu de Chanel، Aventus، Stronger With You) مع توصيل سريع والدفع عند الاستلام.',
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
      ar: 'أفضل العطور النسائية الفاخرة في المغرب | ميزون حرمن Extrait 30%',
      fr: 'Meilleurs Parfums Femme au Maroc dès 50 MAD | Extrait 30% Maison Harmane',
      en: 'Best Women’s Perfumes in Morocco from 50 MAD | Maison Harmane',
    },
    seoDescription: {
      ar: 'اكتشفي تشكيلة العطور النسائية الأكثر طلباً في المغرب (Libre، Black Opium، La Vie Est Belle، Kayali، Yara) بتركيز Extrait 30% والدفع عند الاستلام.',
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
      ar: 'باك 4 عطور بـ 200 درهم وتوصيل مجاني في المغرب | ميزون حرمن',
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
      ar: 'استمتع بعطور النيش الفاخرة والعود والعنبر والزعفران (Baccarat Rouge 540، Khamrah، Erba Pura، Ombre Nomade) بتركيز Extrait 30% وفوحان ملكي.',
      fr: 'Plongez dans l’univers niche, oud, ambre et safran en Extrait de Parfum 30% au Maroc — sillage royal et prix juste.',
      en: 'Experience iconic niche, oud, saffron, and amber 30% Extrait de Parfum creations crafted for extraordinary longevity in Morocco.',
    },
    seoTitle: {
      ar: 'عطور النيش والعود Extrait de Parfum 30% في المغرب | ميزون حرمن',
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
      'baccarat rouge 540 maroc prix',
    ],
  },
];

export function findSeoCollectionBySlug(slug: string): SeoCollectionLanding | undefined {
  const clean = slug.trim().toLowerCase();
  return SEO_COLLECTION_LANDINGS.find((c) => c.slug === clean);
}
