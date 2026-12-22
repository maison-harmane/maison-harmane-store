import type { SeoArticleRecord } from '../types/store';
import { EXPANDED_SEO_ARTICLES } from './seoArticlesCatalog.ts';

const FLAGSHIP_SEO_ARTICLES: SeoArticleRecord[] = [
  {
    slug: 'extrait-de-parfum-30-percent-morocco',
    category: 'longevity',
    readTimeMin: 4,
    eyebrow: {
      ar: 'ثقافة التركيز العطري',
      fr: 'Concentration & Tenue',
      en: 'Concentration & Longevity',
    },
    title: {
      ar: 'لماذا نعتمد تركيز Extrait de Parfum (30%) في جميع عطور دار حرمن؟',
      fr: 'Pourquoi l’Extrait de Parfum (30%) change tout pour la tenue au Maroc ?',
      en: 'Why 30% Extrait de Parfum Delivers Unmatched Longevity in Morocco',
    },
    excerpt: {
      ar: 'الفرق الحقيقي بين ماء العطر التقليدي وخلاصة العطر المركّزة على البشرة والملابس في الأجواء المغربية.',
      fr: 'La vraie différence entre Eau de Parfum classique et Extrait haute concentration sous le climat marocain.',
      en: 'The real difference between standard Eau de Parfum and pure 30% Extrait concentration.',
    },
    seoTitle: {
      ar: 'الفرق بين Extrait de Parfum و Eau de Parfum | دليل الثبات في المغرب',
      fr: 'Extrait de Parfum 30% vs Eau de Parfum : Guide Tenue au Maroc | Maison Harmane',
      en: '30% Extrait de Parfum vs Eau de Parfum Longevity Guide | Maison Harmane',
    },
    seoDescription: {
      ar: 'اكتشف لماذا يدوم تركيز Extrait de Parfum بنسبة 30% حتى 24 ساعة على الملابس في المغرب، وكيف تختار أقوى العطور ثباتاً بأسعار تبدأ من 50 درهم.',
      fr: 'Découvrez pourquoi l’Extrait de Parfum à 30% tient plus de 24h sur textile au Maroc, dès 50 MAD avec paiement à la livraison.',
      en: 'Learn why 30% Extrait de Parfum lasts 8-12h on skin and 24h+ on fabric in Morocco, starting from 50 MAD with Cash on Delivery.',
    },
    keywords: [
      'Extrait de Parfum المغرب',
      'أفضل عطر ثابت في المغرب',
      'الفرق بين اكستريت دو بارفان واو دو بارفان',
      'عطور دار حرمن',
      'parfum longue tenue maroc',
      'extrait de parfum 30 pourcent',
    ],
    featuredSkus: ['MH-BAC-32', 'MH-DIO-03', 'MH-KHA-12'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'ما هو تركيز Extrait de Parfum ولماذا يتفوق على Eau de Parfum؟',
          fr: 'Qu’est-ce que l’Extrait de Parfum et pourquoi surpasse-t-il l’Eau de Parfum ?',
          en: 'What Is Extrait de Parfum and Why Does It Outperform Eau de Parfum?',
        },
        body: {
          ar: 'تحتوي أغلب العطور المتداولة في السوق على تركيز يتراوح بين 10% و15% فقط من الزيت العطري النقي، مما يجعلها تتبخر بسرعة خلال 3 إلى 4 ساعات خصوصاً في الطقس الدافئ. في دار حرمن، تُحضّر جميع تركيباتنا العطرية بتركيز Extrait de Parfum بنسبة 30% من الخلاصة العطرية مع تعتيق متوازن يمنحك فوحاناً مخملياً وثباتاً يتراوح بين 8 إلى 12 ساعة على البشرة وأكثر من 24 ساعة على الملابس.',
          fr: 'La majorité des parfums classiques contiennent seulement 10% à 15% d’essence aromatique, s’évaporant en 3 à 4 heures sous la chaleur. Chez Maison Harmane, toutes nos créations sont dosées à 30% en Extrait de Parfum avec macération maîtrisée : un sillage raffiné de 8 à 12 heures sur peau et plus de 24 heures sur textile.',
          en: 'Most commercial fragrances contain just 10%–15% perfume oil, fading after 3–4 hours in warm weather. Every Maison Harmane creation is formulated at 30% Extrait de Parfum with balanced maceration for 8–12 hours on skin and 24+ hours on clothes.',
        },
      },
      {
        heading: {
          ar: 'ثبات عالٍ بدون إزعاج: التوازن بين الفوحان والأناقة',
          fr: 'Haute tenue sans lourdeur : l’équilibre du sillage',
          en: 'High Longevity Without Overwhelming Sillage',
        },
        body: {
          ar: 'العطر الفاخر لا يُقاس بحدّته في الدقائق الأولى فقط، بل بقدرته على التدرّج السلس من المقدمة المنعشة إلى القلب الدافئ ثم القاعدة العميقة. تركيز 30% يجعل الجزيئات العطرية تلتصق بالبشرة ببطء لتصنع هالة راقية تلفت الأنظار طوال اليوم والليل بـ 3 إلى 5 رشات فقط.',
          fr: 'Un grand parfum ne se juge pas seulement à son départ, mais à son évolution harmonieuse entre notes de tête, cœur et fond. La concentration 30% libère les essences progressivement pour une aura élégante en 3 à 5 pulvérisations seulement.',
          en: 'True luxury perfumery unfolds gradually across top, heart, and base notes. Our 30% oil concentration anchors smoothly to skin so just 3 to 5 sprays carry an unmistakable refined trail all day.',
        },
      },
      {
        heading: {
          ar: 'كيف تستفيد من أفضل قيمة في المغرب؟',
          fr: 'Comment profiter du meilleur rapport qualité-prix au Maroc ?',
          en: 'How to Get Maximum Value in Morocco',
        },
        body: {
          ar: 'نعتمد سياسة أسعار موحدة وشفافة لجميع عطورنا: 30ml بـ 50 درهم، 50ml بـ 80 درهم، و100ml بـ 120 درهم — مع إمكانية فحص الطرد قبل الدفع عند الاستلام في جميع مدن المغرب.',
          fr: 'Nous appliquons des tarifs transparents : 30ml à 50 MAD, 50ml à 80 MAD et 100ml à 120 MAD — avec vérification du colis avant paiement à la livraison partout au Maroc.',
          en: 'Our pricing stays transparent across the collection: 30ml for 50 MAD, 50ml for 80 MAD, and 100ml for 120 MAD — always with parcel inspection before Cash on Delivery.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'كم رشة تكفي من عطر بتركيز 30%؟',
          fr: 'Combien de pulvérisations suffisent avec un Extrait 30% ?',
          en: 'How many sprays are enough for a 30% Extrait?',
        },
        answer: {
          ar: 'تكفي 4 رشات على نقاط النبض (الرقبة، المعصمين، وخلف الأذن) ورشة خفيفة على الملابس لضمان ثبات طوال اليوم.',
          fr: '4 pulvérisations sur les points de pulsation (cou, poignets, nuque) et une touche sur les vêtements suffisent pour toute la journée.',
          en: '4 sprays on pulse points plus 1 light spray on fabric easily last all day.',
        },
      },
      {
        question: {
          ar: 'هل يترك تركيز Extrait بقعاً على الملابس البيضاء؟',
          fr: 'L’Extrait de Parfum tache-t-il les vêtements blancs ?',
          en: 'Does Extrait de Parfum stain white clothes?',
        },
        answer: {
          ar: 'ننصح بالرش من مسافة 15 إلى 20 سنتيمتر حتى يتوزع الرذاذ بشكل متجانس دون ترك أي أثر على الأقمشة الفاتحة.',
          fr: 'Vaporisez à 15–20 cm pour une brume fine et homogène qui respecte les tissus clairs.',
          en: 'Spray from 15–20 cm away for an even mist that stays clean on light fabrics.',
        },
      },
    ],
  },
  {
    slug: 'best-perfumes-morocco-summer-winter-guide',
    category: 'seasons',
    readTimeMin: 5,
    eyebrow: {
      ar: 'دليل الفصول في المغرب',
      fr: 'Guide des Saisons au Maroc',
      en: 'Moroccan Seasons Guide',
    },
    title: {
      ar: 'كيف تختار عطرك المثالي بين صيف الدار البيضاء وأمسيات الشتاء المغربية؟',
      fr: 'Comment choisir son parfum entre étés lumineux et soirées d’hiver au Maroc ?',
      en: 'Matching Your Fragrance to Bright Moroccan Days & Cool Evenings',
    },
    excerpt: {
      ar: 'توازن الحمضيات والنسيم البحري للنهار، أمام العود والزعفران والفانيليا للسهرات والمناسبات.',
      fr: 'Agrumes et notes marines en journée, oud, safran et vanille dès la nuit tombée.',
      en: 'Crisp citrus & marine notes for daytime, oud, saffron & vanilla for evening presence.',
    },
    seoTitle: {
      ar: 'أفضل العطور الصيفية والشتوية في المغرب 2026 | دليل دار حرمن',
      fr: 'Meilleurs Parfums Été & Hiver au Maroc 2026 | Guide Maison Harmane',
      en: 'Best Summer & Winter Perfumes in Morocco 2026 | Maison Harmane',
    },
    seoDescription: {
      ar: 'دليل اختيار العطر المناسب لمناخ المغرب: أفضل العطور الصيفية المنعشة للنهار وعطور العود والعنبر الدافئة للشتاء والسهرات.',
      fr: 'Choisissez le parfum idéal pour le climat marocain : agrumes frais pour l’été et oud ambré pour les soirées d’hiver.',
      en: 'Pick the ideal fragrance for Morocco’s climate: crisp citrus scents for sunny days and warm oud & amber for evenings.',
    },
    keywords: [
      'أفضل عطر صيفي للرجال المغرب',
      'عطور شتوية ثابتة المغرب',
      'عطور الدار البيضاء',
      'meilleur parfum ete maroc',
      'parfum hiver homme maroc',
    ],
    featuredSkus: ['MH-BLE-01', 'MH-CRE-02', 'MH-TOM-06', 'MH-IMP-27'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'عطور الصيف والنهار في المدن الساحلية (الدار البيضاء، الرباط، طنجة، أكادير)',
          fr: 'Parfums d’été et de journée pour Casablanca, Rabat, Tanger et Agadir',
          en: 'Daytime & Summer Fragrances for Coastal Moroccan Cities',
        },
        body: {
          ar: 'عندما ترتفع الحرارة، تزداد سرعة تبخّر الزيوت العطرية وتصبح الروائح السكرية الثقيلة متعبة في النهار. لذلك تتألق نوتات البرغموت، الأناناس، الجريب فروت، والأخشاب النظيفة لأنها تمنحك انتعاشاً أنيقاً يرافقك في العمل والاجتماعات.',
          fr: 'Sous la chaleur estivale, les notes d’agrumes, d’ananas, de pamplemousse et de bois propres offrent une fraîcheur élégante, idéale pour le bureau et les journées ensoleillées.',
          en: 'In warm sunshine, bergamot, pineapple, grapefruit, and crisp woody notes shine with effortless elegance at work and outdoors.',
        },
      },
      {
        heading: {
          ar: 'عطور الشتاء والسهرات الملكية في مراكش وفاس ومكناس',
          fr: 'Parfums d’hiver et de soirée à Marrakech, Fès et Meknès',
          en: 'Winter & Evening Signatures for Marrakech, Fes & Formal Nights',
        },
        body: {
          ar: 'مع برودة المساء والمناسبات المغربية، حان وقت الفخامة العميقة: العود، العنبر الذهبي، الزعفران، القرفة، القهوة المحمصة وفانيليا مدغشقر تمنحك حضوراً مهيباً يترك انطباعاً قوياً يدوم حتى اليوم الموالي.',
          fr: 'Dès que les soirées rafraîchissent, l’oud, l’ambre doré, le safran, la cannelle et la vanille de Madagascar créent un sillage majestueux et mémorable.',
          en: 'When evening air cools, deep oud, saffron, roasted coffee, cinnamon, and Madagascar vanilla command attention with opulent warmth.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'ما هو أفضل عطر يصلح لجميع فصول السنة في المغرب؟',
          fr: 'Quel parfum convient à toutes les saisons au Maroc ?',
          en: 'Which perfume works year-round in Morocco?',
        },
        answer: {
          ar: 'تركيبات دار حرمن الخشبية العنبرية المتوازنة مثل Harmane Bleu وHarmane Aventus وHarmane Bois Impérial تعمل بامتياز صيفاً وشتاءً ونهاراً وليلاً.',
          fr: 'Les créations boisées ambrées équilibrées de Maison Harmane comme Harmane Bleu, Harmane Aventus ou Harmane Bois Impérial s’adaptent parfaitement toute l’année.',
          en: 'Balanced woody-amber Maison Harmane creations like Harmane Bleu, Harmane Aventus, and Harmane Bois Impérial perform seamlessly across all four seasons.',
        },
      },
    ],
  },
  {
    slug: 'best-womens-long-lasting-perfumes-morocco',
    category: 'guide',
    readTimeMin: 4,
    eyebrow: {
      ar: 'بصمة الأنوثة الراقية',
      fr: 'Signatures Féminines',
      en: 'Feminine Signatures',
    },
    title: {
      ar: 'دليل أفضل العطور النسائية الثابتة للعمل والمناسبات والأعراس في المغرب',
      fr: 'Les meilleurs parfums féminins longue tenue pour le bureau et les cérémonies',
      en: 'Best Long-Lasting Women’s Perfumes for Work, Evenings & Celebrations',
    },
    excerpt: {
      ar: 'من نعومة الفانيليا وزهر البرتقال إلى فخامة الورد التركي والباتشولي لتختاري بصمتك الأنثوية.',
      fr: 'De la vanille crémeuse et fleur d’oranger aux sillages chyprés iconiques pour chaque occasion.',
      en: 'From creamy vanilla & orange blossom to iconic rose-patchouli classics.',
    },
    seoTitle: {
      ar: 'أفضل العطور النسائية الثابتة في المغرب للعمل والأعراس | دار حرمن',
      fr: 'Meilleurs Parfums Femme Longue Tenue au Maroc | Maison Harmane',
      en: 'Best Long-Lasting Women Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'تعرّفي على أكثر العطور النسائية طلباً وثباتاً في المغرب بتركيز Extrait de Parfum: عطور الفانيليا والياسمين وزهر البرتقال ابتداءً من 50 درهم.',
      fr: 'Découvrez les parfums féminins les plus commandés au Maroc en Extrait de Parfum dès 50 MAD, livraison rapide partout au Maroc.',
      en: 'Discover Morocco’s most requested long-lasting women’s Extrait de Parfum fragrances starting from 50 MAD.',
    },
    keywords: [
      'أفضل عطر نسائي ثابت المغرب',
      'عطور نسائية للأعراس والمناسبات',
      'عطر فانيليا نسائي المغرب',
      'parfum femme longue tenue maroc',
      'meilleur parfum femme casablanca',
    ],
    featuredSkus: ['MH-KAY-16', 'MH-YSL-18', 'MH-COC-22', 'MH-PRA-23'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'عطور العمل والأناقة اليومية الهادئة',
          fr: 'Parfums de bureau et chic quotidien',
          en: 'Refined Daytime & Office Perfumes',
        },
        body: {
          ar: 'لإطلالة ناعمة وراقية طوال ساعات العمل، اختاري روائح زهر البرتقال التونسي، الياسمين الأبيض، المسك النظيف ولمسة باتشولي ناعمة تمنحك حضوراً فرنسياً كلاسيكياً يليق بكل الفصول.',
          fr: 'Pour le bureau, privilégiez la fleur d’oranger, le jasmin blanc et un fond musqué-patchouli élégant qui accompagne votre journée sans jamais saturer.',
          en: 'For effortless daytime polish, orange blossom, white jasmine, and clean musk deliver classic sophistication.',
        },
      },
      {
        heading: {
          ar: 'عطور السهرات والأعراس المغربية ذات الفوحان الآسر',
          fr: 'Parfums de soirées et mariages marocains au sillage envoûtant',
          en: 'Glamorous Evening & Moroccan Wedding Signatures',
        },
        body: {
          ar: 'في الأعراس والسهرات، تتصدر العطور الغورماند الشرقية الغنية بفانيليا مدغشقر، السكر البني، القهوة والعنبر الدافئ، فهي تمتزج بروعة مع القفطان المغربي وتترك بصمة أنثوية لا تُنسى.',
          fr: 'Pour les mariages et soirées, les accords gourmands et orientaux mêlant vanille de Madagascar, sucre brun, café et ambre subliment chaque apparition.',
          en: 'For celebrations and weddings, warm gourmand trails of Madagascar vanilla, brown sugar, coffee, and golden amber make an unforgettable statement.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'ما هو أكثر عطر نسائي مبيعاً في دار حرمن؟',
          fr: 'Quel est le parfum féminin le plus vendu chez Maison Harmane ?',
          en: 'What is Maison Harmane’s best-selling women’s perfume?',
        },
        answer: {
          ar: 'تتصدر عطور حرمن فانيليا 28 وحرمن ليبر إنتنس وحرمن مادموزيل وحرمن بارادوكس قائمة الأكثر طلباً لدى زبوناتنا في المغرب.',
          fr: 'Harmane Vanilla 28, Harmane Libre Intense, Harmane Mademoiselle et Harmane Paradoxe figurent en tête des commandes féminines au Maroc.',
          en: 'Harmane Vanilla 28, Harmane Libre Intense, Harmane Mademoiselle, and Harmane Paradoxe consistently lead our women’s bestseller rankings.',
        },
      },
    ],
  },
  {
    slug: 'how-to-make-perfume-last-24-hours-morocco',
    category: 'longevity',
    readTimeMin: 4,
    eyebrow: {
      ar: 'أسرار ثبات العطر',
      fr: 'Secrets de Tenue 24h',
      en: '24-Hour Longevity Secrets',
    },
    title: {
      ar: '7 أسرار احترافية لتجعل عطرك يدوم 24 ساعة كاملة حتى في حرارة الصيف',
      fr: '7 astuces de parfumeur pour faire tenir votre parfum 24h même en été',
      en: '7 Master Perfumer Secrets to Make Your Fragrance Last 24 Hours',
    },
    excerpt: {
      ar: 'أماكن الرش الذهبية، قاعدة الترطيب قبل العطر، والأخطاء الشائعة التي تقتل ثبات العطر دون أن تشعر.',
      fr: 'Zones de pulsation, hydratation préalable et erreurs à éviter pour prolonger votre sillage.',
      en: 'Pulse-point placement, skin hydration prep, and the #1 mistake that ruins fragrance longevity.',
    },
    seoTitle: {
      ar: 'كيف تجعل العطر يدوم 24 ساعة؟ 7 أسرار لثبات وفوحان قوي | دار حرمن',
      fr: 'Comment faire tenir son parfum 24h ? 7 Secrets d’Experts | Maison Harmane',
      en: 'How to Make Perfume Last 24 Hours: 7 Expert Tips | Maison Harmane',
    },
    seoDescription: {
      ar: 'تعلّم الطريقة الصحيحة لرش العطر وزيادة ثباته وفوحانه طوال اليوم في المغرب، وتجنّب فرك المعصمين الذي يدمّر نوتات الافتتاحية.',
      fr: 'Découvrez où vaporiser votre Extrait de Parfum pour maximiser sa tenue 24h et éviter les erreurs qui cassent les notes.',
      en: 'Master pulse-point spraying, moisturizing prep, and layering tricks to extend perfume longevity past 24 hours.',
    },
    keywords: [
      'كيف اجعل العطر ثابت',
      'اماكن رش العطر الصحيحة',
      'طريقة ثبات العطر 24 ساعة',
      'faire tenir parfum longtemps',
      'astuces parfum tenue maroc',
    ],
    featuredSkus: ['MH-BAC-32', 'MH-STR-11', 'MH-GHO-31'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: '1. لا تفرك المعصمين أبداً بعد الرش + رطّب بشرتك أولاً',
          fr: '1. Ne frottez jamais vos poignets et hydratez votre peau',
          en: '1. Never Rub Your Wrists & Always Moisturize First',
        },
        body: {
          ar: 'فرك المعصمين يولّد حرارة واحتكاكاً يكسّر جزيئات مقدمة العطر خلال ثوانٍ. بدلاً من ذلك، رش العطر على بشرة مرطّبة بكريم غير معطّر أو قطرة فازلين خفيفة، فالبشرة المرطّبة تمسك بالزيوت العطرية لضعف المدة.',
          fr: 'Frotter les poignets chauffe et brise les notes de tête en quelques secondes. Appliquez plutôt votre parfum sur peau hydratée avec une crème neutre : la tenue est immédiatement doublée.',
          en: 'Rubbing your wrists breaks delicate top-note molecules immediately. Apply unscented moisturizer before spraying so fragrance oils lock onto skin twice as long.',
        },
      },
      {
        heading: {
          ar: '2. خريطة نقاط النبض الذهبية والرش الذكي على الملابس',
          fr: '2. Les points de pulsation stratégiques et le textile',
          en: '2. Strategic Pulse Points & Fabric Anchoring',
        },
        body: {
          ar: 'ركّز على جوانب الرقبة، خلف الأذنين، داخل المرفقين، وخلف الرقبة (نقطة الفوحان الخلفي عند المشي). ثم أضف رشة خفيفة على ياقة القميص أو السترة من مسافة 20 سم لأن الألياف القطنية والصوفية تحتفظ بنفحات Extrait de Parfum لساعات ممتدة.',
          fr: 'Ciblez les côtés du cou, derrière les oreilles, le creux des coudes et la nuque pour le sillage. Ajoutez une brume à 20 cm sur le col ou la veste : les fibres textiles retiennent l’Extrait pendant de longues heures.',
          en: 'Target the sides of your neck, behind the ears, inner elbows, and nape for trailing sillage, then mist jacket collars from 20 cm away for extended textile retention.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'أين يجب حفظ قارورة العطر في المنزل؟',
          fr: 'Où conserver ses flacons de parfum à la maison ?',
          en: 'Where should I store my perfume bottles at home?',
        },
        answer: {
          ar: 'احفظ القوارير في مكان بارد ومظلم بعيداً عن أشعة الشمس ورطوبة الحمام للحفاظ على نقاء الزيت العطري لسنوات.',
          fr: 'Rangez vos flacons à l’abri de la lumière directe et de l’humidité de la salle de bain pour préserver leur intensité.',
          en: 'Keep bottles in a cool, dark drawer away from direct sunlight and bathroom humidity.',
        },
      },
    ],
  },
  {
    slug: 'oud-amber-niche-perfumes-morocco-guide',
    category: 'niche',
    readTimeMin: 4,
    eyebrow: {
      ar: 'عالم عطور النيش والعود',
      fr: 'Univers Niche & Oud',
      en: 'Niche & Oud Universe',
    },
    title: {
      ar: 'أقوى عطور العود والعنبر والنيش للجنسين في المغرب (فخامة ملكية بسعر ذكي)',
      fr: 'Les meilleurs parfums Niche, Oud et Ambre Unisexe au Maroc',
      en: 'Best Oud, Amber & Niche Unisex Perfumes in Morocco',
    },
    excerpt: {
      ar: 'دليلك لاكتشاف عطور النيش الأكثر هيبة وتميزاً في المغرب: الزعفران، العود الكمبودي، العنبر والفانيليا المدخنة.',
      fr: 'Découvrez les créations niche les plus charismatiques : safran, oud, ambre doré et vanille fumée.',
      en: 'Explore Morocco’s most charismatic niche icons blending saffron, oud, ambergris, and smoky vanilla.',
    },
    seoTitle: {
      ar: 'أفضل عطور النيش والعود والعنبر في المغرب | دار حرمن',
      fr: 'Meilleurs Parfums Niche & Oud au Maroc | Maison Harmane',
      en: 'Best Niche & Oud Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'اكتشف أرقى عطور النيش والعود والعنبر للجنسين بتركيز 30% في المغرب مع توصيل سريع والدفع عند الاستلام وفحص الطرد.',
      fr: 'Explorez nos Extraits de Parfum Niche, Oud et Ambre Unisexe à 30% au Maroc dès 50 MAD avec paiement à la livraison.',
      en: 'Shop 30% Extrait de Parfum Niche, Oud & Amber Unisex fragrances in Morocco with Cash on Delivery.',
    },
    keywords: [
      'عطور نيش في المغرب',
      'أفضل عطر عود المغرب',
      'عطور للجنسين unisex المغرب',
      'parfum niche maroc',
      'parfum oud ambre maroc',
    ],
    featuredSkus: ['MH-BAC-32', 'MH-KHA-12', 'MH-NIS-10', 'MH-TOM-06'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'لماذا يعشق المغاربة عطور النيش والـ Unisex؟',
          fr: 'Pourquoi les parfums Niche et Unisexe séduisent-ils autant au Maroc ?',
          en: 'Why Niche & Unisex Perfumes Captivate Moroccan Fragrance Lovers',
        },
        body: {
          ar: 'في ثقافتنا المغربية العريقة المرتبطة بالعود والعنبر والزعفران والمسك، تمنحك عطور النيش توقيعاً شخصياً فريداً لا يشبه العطور العادية المكرّرة. والأجمل أن عطور الـ Unisex تتفاعل مع كيمياء بشرة كل شخص لتعطي نتيجة مختلفة ومميزة.',
          fr: 'Ancrée dans la noblesse de l’oud, du safran et de l’ambre, la parfumerie niche offre une signature rare et charismatique qui se révèle différemment sur chaque peau.',
          en: 'Rooted in Morocco’s rich heritage of oud, saffron, and amber, niche unisex perfumery offers an unmistakable personal signature that evolves uniquely on every skin.',
        },
      },
      {
        heading: {
          ar: 'فن دمج العطور (Layering) لصناعة رائحتك الحصرية',
          fr: 'L’art du Layering pour créer votre signature exclusive',
          en: 'The Art of Fragrance Layering',
        },
        body: {
          ar: 'جرّب رش قاعدة عطرية من العود أو الفانيليا أولاً ثم أضف فوقها رشة خفيفة من عطر عنبري أو حمضي منعش. هذه التقنية تضاعف العمق وتجعل الجميع يسألك عن اسم عطرك في كل مناسبة.',
          fr: 'Superposez une base d’oud ou de vanille avec une touche d’agrumes ou d’ambre : vous obtenez un sillage unique qui suscite les compliments.',
          en: 'Layer a warm oud or vanilla base beneath a bright citrus or amber spritz to craft a bespoke signature that draws compliments everywhere.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'هل عطور النيش مناسبة كهدية فاخرة؟',
          fr: 'Les parfums Niche sont-ils une bonne idée cadeau ?',
          en: 'Are niche perfumes great for luxury gifting?',
        },
        answer: {
          ar: 'نعم، عطور النيش Unisex مثل حرمن روج 540 وحرمن خمرة قهوة وحرمن إمبريال فالي تأتي بتغليف ملكي فاخر وتناسب الرجال والنساء معاً، مع إمكانية إضافة بطاقة إهداء مجانية.',
          fr: 'Oui, nos créations Unisex comme Harmane Rouge 540, Harmane Khamrah Qahwa et Harmane Imperial Valley séduisent hommes et femmes avec carte cadeau offerte.',
          en: 'Yes—unisex niche icons like Harmane Rouge 540, Harmane Khamrah Qahwa, and Harmane Imperial Valley come in refined presentation with a complimentary gift note.',
        },
      },
    ],
  },
  {
    slug: 'pack-4-perfumes-vs-discovery-box-morocco',
    category: 'gifting',
    readTimeMin: 3,
    eyebrow: {
      ar: 'التسوّق الذكي والهدايا',
      fr: 'Offres & Coffrets Cadeaux',
      en: 'Smart Gifting & Packs',
    },
    title: {
      ar: 'باقة 4 عطور بـ 200 درهم أم صندوق التجربة 10×5ml؟ أيهما أنسب لك؟',
      fr: 'Pack 4 Parfums (200 MAD) ou Coffret Découverte 10×5ml : que choisir ?',
      en: '4-Perfume Pack vs. 10×5ml Discovery Box: Choosing Your Ideal Order',
    },
    excerpt: {
      ar: 'مقارنة ذكية بين أفضل عرضين في دار حرمن للاستفادة من التوصيل المجاني وفحص الطرد قبل الدفع.',
      fr: 'Comparatif clair pour choisir entre le Pack 4×30ml livraison gratuite et le Coffret 10×5ml.',
      en: 'A clear comparison between our free-shipping 4×30ml Pack and 10×5ml Royal Discovery Box.',
    },
    seoTitle: {
      ar: 'باقة 4 عطور بـ 200 درهم وتوصيل مجاني المغرب | مقارنة صندوق التجربة',
      fr: 'Pack 4 Parfums 200 MAD Livraison Gratuite Maroc vs Coffret 10×5ml',
      en: '4-Perfume Pack 200 MAD Free Shipping Morocco vs 10×5ml Discovery Box',
    },
    seoDescription: {
      ar: 'اكتشف أيهما أفضل لك: باقة 4 عطور × 30ml بـ 200 درهم مع توصيل مجاني لجميع مدن المغرب أو صندوق التجربة 10 عطور × 5ml بـ 130 درهم.',
      fr: 'Comparez le Pack 4×30ml à 200 MAD (livraison gratuite Maroc) et le Coffret Découverte 10×5ml à 130 MAD.',
      en: 'Compare Maison Harmane’s 200 MAD 4×30ml Pack (free Morocco delivery) vs the 130 MAD 10×5ml Discovery Box.',
    },
    keywords: [
      'باقة 4 عطور 200 درهم المغرب',
      'صندوق تجربة العطور المغرب',
      'هدايا عطور فاخرة المغرب',
      'pack 4 parfums maroc 200 dh',
      'coffret decouverte parfum maroc',
    ],
    featuredSkus: ['MH-GHO-31', 'MH-NIS-10', 'MH-STR-11', 'MH-YSL-20'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'متى تختار باقة 4 عطور (200 درهم + توصيل مجاني)؟',
          fr: 'Quand choisir le Pack 4 Parfums (200 MAD + Livraison Gratuite) ?',
          en: 'When to Choose the 4-Perfume Pack (200 MAD + Free Shipping)',
        },
        body: {
          ar: 'إذا كنت تريد خزانة عطرية متكاملة (عطر للعمل، عطر للسهرات، عطر للصيف، وعطر كهدية أو للرياضة)، فإن باقة 4×30ml تمنحك 120ml إجمالاً من 4 روائح مختلفة مع توصيل مجاني لجميع مدن المغرب.',
          fr: 'Si vous voulez une garde-robe complète (travail, soirée, été et cadeau), le Pack 4×30ml vous offre 120ml au total avec livraison gratuite partout au Maroc.',
          en: 'If you want a complete 4-scent wardrobe (work, evening, daytime, and gift), the 4×30ml Pack delivers 120ml total with free nationwide Morocco shipping.',
        },
      },
      {
        heading: {
          ar: 'متى تختار صندوق التجربة الملكي (10 عطور × 5ml بـ 130 درهم)؟',
          fr: 'Quand opter pour le Coffret Découverte 10×5ml (130 MAD) ?',
          en: 'When to Pick the 10×5ml Royal Discovery Box (130 MAD)',
        },
        body: {
          ar: 'إذا كانت هذه أول تجربة لك مع دار حرمن وتحب اختبار 10 روائح مختلفة على بشرتك قبل اقتناء قنينات 100ml، فصندوق التجربة يمنحك أكثر من 600 رشة متنوعة لتختار عطرك المفضل بثقة تامة.',
          fr: 'Idéal pour une première commande : testez 10 fragrances sur votre peau (plus de 600 pulvérisations) avant de passer au format 100ml.',
          en: 'Ideal for first-time explorers—test 10 fragrances on your skin (600+ sprays total) before committing to full 100ml bottles.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'هل يمكنني اختيار أي 4 عطور أريدها داخل الباقة؟',
          fr: 'Puis-je choisir librement mes 4 parfums dans le pack ?',
          en: 'Can I freely mix men’s, women’s, and unisex scents in the 4-pack?',
        },
        answer: {
          ar: 'نعم بالتأكيد! يمكنك المزج بحرية بين العطور الرجالية والنسائية والجنسين في نفس الباقة وبنفس السعر الموحد.',
          fr: 'Oui ! Mixez librement parfums Homme, Femme et Unisexe dans le même pack au même tarif.',
          en: 'Yes! Mix any men’s, women’s, or unisex perfumes freely in one pack at the exact same price.',
        },
      },
    ],
  },
  {
    slug: 'olfactory-families-search-guide-morocco',
    category: 'guide',
    readTimeMin: 5,
    eyebrow: {
      ar: 'دليل اختيار العائلة العطرية',
      fr: 'Guide des Familles Olfactives',
      en: 'Olfactory Profile Guide',
    },
    title: {
      ar: 'كيف تختار عطرك في دار حرمن إذا كنت تبحث عن طابع بلو أو أفينتوس أو سوفاج أو ريفليكشن؟',
      fr: 'Comment choisir votre Extrait Maison Harmane selon votre famille olfactive préférée au Maroc ?',
      en: 'How to Match Your Favorite Scent Direction in Morocco with Maison Harmane Extraits',
    },
    excerpt: {
      ar: 'دليل واضح يوجّهك حسب العائلة العطرية والنوتات التي تحبها لاكتشاف تركيبة دار حرمن المستقلة الأنسب لذوقك بتركيز 30%.',
      fr: 'Un guide olfactif clair pour orienter les amateurs de boisés bleus, chyprés fumés, élixirs épicés ou boisés floraux vers nos créations indépendantes.',
      en: 'A clear olfactory guide helping lovers of blue woody, smoky fruity chypre, spiced elixir, and floral-woody styles discover our independent 30% Extraits.',
    },
    seoTitle: {
      ar: 'دليل اختيار العطور حسب النوتات والعائلة العطرية في المغرب | دار حرمن',
      fr: 'Guide Olfactif : Trouver Votre Style de Parfum au Maroc | Maison Harmane',
      en: 'Olfactory Style Guide for Luxury Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'تبحث عن عطر خشبي حمضي أو فاكهي مدخّن أو متبّل بالخزامى أو زهري خشبي في المغرب؟ اكتشف تركيبات دار حرمن المستقلة بتركيز Extrait de Parfum 30%.',
      fr: 'Vous aimez les profils boisés bleus, ananas fumé, lavande épicée ou floral boisé au Maroc ? Découvrez les créations indépendantes Maison Harmane en Extrait 30%.',
      en: 'Searching for woody-citrus, smoky pineapple, spiced lavender, or crisp floral-woody perfumes in Morocco? Explore Maison Harmane independent 30% Extraits.',
    },
    keywords: [
      'بديل بلو شانيل المغرب',
      'عطر يشبه كريد افينتوس المغرب',
      'عطر بطابع ديور سوفاج الكسير المغرب',
      'عطر يشبه ريفليكشن المغرب',
      'parfum style bleu aventus sauvage reflection maroc',
      'عطور فاخرة في المغرب دار حرمن',
    ],
    featuredSkus: ['MH-BLE-01', 'MH-CRE-02', 'MH-DIO-03', 'MH-AMO-04'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: '1) لمحبي العطور الخشبية الحمضية الزرقاء (طابع بلو الأنيق)',
          fr: '1) Pour les amateurs de boisés-agrumes bleus élégants',
          en: '1) For Lovers of Crisp Blue Woody-Citrus Scents',
        },
        body: {
          ar: 'إذا كنت تبحث عادةً عن روائح الجريب فروت والنعناع والزنجبيل مع البخور وخشب الأرز على شاكلة العطور الخشبية الزرقاء الكلاسيكية (مثل طابع بلو شانيل المعروف في السوق)، فإن تركيبة Harmane Bleu المستقلة من دار حرمن تمنحك هذا التوازن النظيف للعمل والاجتماعات وكل الفصول بتركيز Extrait de Parfum 30%.',
          fr: 'Si vous recherchez un profil frais et propre mêlant pamplemousse, gingembre, encens et bois de cèdre dans l’esprit des grands boisés bleus (type Bleu de Chanel), notre création indépendante Harmane Bleu offre une signature polyvalente en Extrait 30%.',
          en: 'If you love clean grapefruit, ginger, incense, and cedarwood profiles in the classic blue woody direction, Maison Harmane’s independent Harmane Bleu delivers effortless all-season elegance in 30% Extrait concentration.',
        },
      },
      {
        heading: {
          ar: '2) لمحبي الأناناس المدخّن والأخشاب القيادية (طابع أفينتوس) أو التوابل القوية (طابع سوفاج)',
          fr: '2) Pour les amateurs d’ananas fumé boisé ou d’élixirs épicés intenses',
          en: '2) For Lovers of Smoky Pineapple Woody or Bold Spiced Elixirs',
        },
        body: {
          ar: 'لمن يبحث عن حضور قيادي يجمع بين الأناناس والبرغموت والبتولا المدخّنة (المعروف لدى محبي طابع كريد أفينتوس)، نرشّح تركيبتنا الخاصة Harmane Aventus. أما إذا كنت تميل إلى القرفة وجوزة الطيب والخزامى الدافئة للسهرات الباردة (طابع ديور سوفاج إلكسير)، فإن Harmane Sauvage Elixir تركيبة مستقلة من دار حرمن تمنحك فوحاناً مسائياً قوياً.',
          fr: 'Pour une allure charismatique autour de l’ananas, la bergamote et le bouleau fumé (esprit Aventus), découvrez notre création propre Harmane Aventus. Pour une signature nocturne épicée à la cannelle et lavande (esprit Sauvage Élixir), Harmane Sauvage Elixir signe vos soirées.',
          en: 'For charismatic smoky pineapple, bergamot, and birch profiles, explore our independent Harmane Aventus. For rich evening spice with cinnamon, nutmeg, and lavender, Harmane Sauvage Elixir brings commanding nighttime presence.',
        },
      },
      {
        heading: {
          ar: '3) لمحبي النيش الزهري الخشبي النظيف (طابع ريفليكشن)',
          fr: '3) Pour les amateurs de niche floral-boisé raffiné (esprit Reflection)',
          en: '3) For Lovers of Clean Floral-Woody Niche Refinement',
        },
        body: {
          ar: 'إذا كان ذوقك يميل إلى الهدوء الملكي الذي يجمع إكليل الجبل والياسمين وزهر البرتقال فوق خشب الصندل الأنيق (المألوف لدى الباحثين عن طابع ريفليكشن)، فإن Harmane Reflection من دار حرمن تقدّم لك هذا الاتجاه العطري النقي بتركيز 30% وفي قنينتنا الخاصة المستقلة.',
          fr: 'Si vous appréciez l’élégance propre du romarin, du néroli, du jasmin et du bois de santal (dans la famille olfactive de Reflection), notre formulation indépendante Harmane Reflection incarne ce raffinement en Extrait de Parfum 30%.',
          en: 'If you gravitate toward refined rosemary, neroli, jasmine, and sandalwood freshness, our independent Harmane Reflection captures that luminous floral-woody direction in 30% Extrait de Parfum.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'هل عطور دار حرمن تابعة للعلامات العالمية أم هي تركيبات مستقلة؟',
          fr: 'Les parfums Maison Harmane sont-ils affiliés aux marques citées ?',
          en: 'Are Maison Harmane perfumes affiliated with third-party designer brands?',
        },
        answer: {
          ar: 'دار حرمن علامة مغربية مستقلة بالكامل ولا تربطها أي شراكة أو تبعية بأي دار عالمية؛ ذكر العائلات والاتجاهات العطرية في المقالات يهدف فقط لمساعدة الزائر على فهم الطابع العطري والنوتات المناسبة لذوقه.',
          fr: 'Non, Maison Harmane est une maison marocaine totalement indépendante. Les familles et styles olfactifs sont cités uniquement à titre d’orientation pour aider nos visiteurs à choisir les notes adaptées à leurs goûts.',
          en: 'No. Maison Harmane is a 100% independent Moroccan fragrance house. Olfactory styles are referenced solely to help readers understand the scent family and notes that match their personal taste.',
        },
      },
    ],
  },
  {
    slug: 'parfum-maroc-guide-complet-prix-tenue-2026',
    category: 'guide',
    readTimeMin: 6,
    eyebrow: {
      ar: 'دليل شراء العطور في المغرب',
      fr: 'Guide Parfum Maroc 2026',
      en: 'Morocco Perfume Buyer Guide',
    },
    title: {
      ar: 'دليل شراء العطور المستوحاة في المغرب 2026: السعر الحقيقي، الثبات، وفحص الطرد',
      fr: 'Parfum Maroc 2026 : Comment choisir un Extrait de Parfum inspiré longue tenue dès 50 MAD',
      en: 'Buying Inspired Extrait Perfumes in Morocco (2026): Price, Longevity & COD Guide',
    },
    excerpt: {
      ar: 'كل ما تحتاج معرفته قبل شراء عطر أونلاين في المغرب: الفرق بين التركيزات، السعر العادل بالدرهم، وكيف تضمن جودة الثبات.',
      fr: 'Tout savoir avant d’acheter un parfum en ligne au Maroc : concentration 30%, prix juste en MAD et paiement à la livraison.',
      en: 'Everything you need to know before ordering fragrance online in Morocco: 30% Extrait concentration, fair MAD pricing, and COD inspection.',
    },
    seoTitle: {
      ar: 'دليل شراء العطور المستوحاة في المغرب 2026 (ابتداءً من 50 درهم) | دار حرمن',
      fr: 'Parfum Maroc 2026 : Guide Prix, Tenue & Extrait de Parfum 30% | Maison Harmane',
      en: 'Perfume Morocco Buying Guide 2026 — 30% Extraits from 50 MAD | Maison Harmane',
    },
    seoDescription: {
      ar: 'دليل شامل لشراء العطور المستوحاة بتركيز 30% Extrait في المغرب بـ 50 درهم لـ 30ml، باقة 4 عطور بـ 200 درهم مع توصيل مجاني والدفع عند الاستلام.',
      fr: 'Guide complet pour acheter un parfum inspiré au Maroc en Extrait 30% dès 50 MAD, Pack 4 parfums à 200 MAD livraison offerte et paiement à la livraison.',
      en: 'Complete Morocco perfume guide: 30% inspired Extraits from 50 MAD, 4-perfume pack at 200 MAD with free delivery and Cash on Delivery.',
    },
    keywords: [
      'عطور مستوحاة المغرب',
      'parfum maroc',
      'parfum inspiré maroc',
      'ثمن العطور في المغرب',
      'عطور ب 50 درهم المغرب',
    ],
    featuredSkus: ['MH-BLE-01', 'MH-BAC-32', 'MH-YSL-18'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'ما الذي يجعل العطر المستوحى ناجحاً في السوق المغربي؟',
          fr: 'Ce qui distingue un véritable Extrait inspiré au Maroc',
          en: 'What Separates a Quality Inspired Extrait in Morocco',
        },
        body: {
          ar: 'نجاح أي عطر في المغرب لا يتعلق بالثمن المرتفع أو الإعلانات الصاخبة، بل بنسبة الزيت العطري وجودة التعتيق. في دار حرمن نلتزم بتركيز Extrait de Parfum بنسبة 30% وبسعر موحد 50 درهم لحجم 30ml حتى يستمتع الزبون المغربي بثبات واضح من 8 إلى 12 ساعة دون تكلفة مبالغ فيها.',
          fr: 'La réussite d’un parfum au Maroc dépend de sa concentration en essence et de la qualité de sa macération. Chez Maison Harmane, chaque création est dosée à 30% en Extrait de Parfum au prix juste de 50 MAD en 30ml pour une tenue de 8 à 12 heures.',
          en: 'A memorable perfume in Morocco relies on oil quality and maceration rather than inflated retail markups. Every Maison Harmane creation is formulated at 30% Extrait at a flat 50 MAD for 30ml.',
        },
      },
      {
        heading: {
          ar: 'كيف تختار بين الشراء الفردي وباقة 4 عطور بـ 200 درهم؟',
          fr: 'Flacon unique 30ml ou Pack 4 Parfums à 200 MAD ?',
          en: 'Single 30ml Bottle vs 4-Perfume Pack at 200 MAD',
        },
        body: {
          ar: 'إذا أردت تجربة عطر واحد لأول مرة، يمكنك البدء بقنينة 30ml بـ 50 درهم. أما إذا كنت تبحث عن أفضل قيمة وتوصيل مجاني لجميع مدن المغرب، فإن باقة 4 عطور × 30ml بـ 200 درهم تتيح لك تنويع عطورك بين النهار والعمل والسهرات بدون أي مصاريف شحن إضافية.',
          fr: 'Pour un premier essai, le flacon 30ml à 50 MAD est idéal. Pour le meilleur rapport qualité-prix avec livraison offerte partout au Maroc, le Pack 4 × 30ml à 200 MAD vous permet de varier entre bureau, journée et soirée sans frais de port.',
          en: 'Start with a 30ml bottle at 50 MAD for a single scent, or pick the 4 × 30ml Pack at 200 MAD to cover daytime, office, and evening wear with automatic free nationwide shipping.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'هل يمكنني فحص الطلبية قبل الدفع للموزع؟',
          fr: 'Puis-je vérifier ma commande avant de payer le livreur ?',
          en: 'Can I inspect my order before paying the courier?',
        },
        answer: {
          ar: 'نعم، جميع طلبات دار حرمن تُسلّم بالدفع نقداً عند الاستلام مع حق التحقق من الطرد ومطابقة العطور وسلامة القنينات قبل الأداء.',
          fr: 'Oui, toutes nos livraisons au Maroc incluent la vérification du colis avant paiement en espèces.',
          en: 'Yes, all Morocco Cash on Delivery parcels may be inspected for accuracy and bottle safety before paying.',
        },
      },
    ],
  },
  {
    slug: 'parfums-inspires-vs-originaux-maroc-verite',
    category: 'guide',
    readTimeMin: 5,
    eyebrow: {
      ar: 'مقارنة شفافة',
      fr: 'Transparence Olfactive',
      en: 'Honest Comparison',
    },
    title: {
      ar: 'العطور المستوحاة مقابل العطور العالمية في المغرب: الحقيقة الكاملة حول الثبات والسعر',
      fr: 'Parfums inspirés vs parfums de marque au Maroc : la vérité sur la tenue et le prix',
      en: 'Inspired Extraits vs Designer Perfumes in Morocco: The Honest Breakdown',
    },
    excerpt: {
      ar: 'مقارنة صادقة وشفافة بين العطور المستوحاة بتركيز 30% Extrait والعطور التقليدية، وكيف تختار بذكاء حسب ميزانيتك.',
      fr: 'Une comparaison honnête entre Extraits inspirés 30% et parfums classiques vendus en boutique au Maroc.',
      en: 'A transparent look at 30% inspired Extraits versus boutique Eau de Parfum pricing and longevity in Morocco.',
    },
    seoTitle: {
      ar: 'العطور المستوحاة في المغرب: الفرق الحقيقي في الثبات والثمن | دار حرمن',
      fr: 'Parfums Inspirés vs Originaux au Maroc : Tenue & Prix Réel | Maison Harmane',
      en: 'Inspired vs Designer Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'تعرف بشفافية على الفرق بين العطور المستوحاة بتركيز 30% Extrait والعطور العالمية في المغرب من حيث السعر، التركيز، ومدة الثبات.',
      fr: 'Découvrez la vraie différence entre parfums inspirés en Extrait 30% et parfums classiques au Maroc : prix, concentration et tenue.',
      en: 'Understand the real difference between 30% inspired Extraits and traditional perfumes in Morocco.',
    },
    keywords: [
      'الفرق بين العطور المستوحاة والأصلية',
      'parfum inspiré maroc avis',
      'بديل العطور العالمية في المغرب',
      'extrait de parfum 30 maroc',
    ],
    featuredSkus: ['MH-CRE-02', 'MH-DIO-03', 'MH-COC-22'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'الشفافية أولاً: ماذا تشتري بالضبط؟',
          fr: 'La transparence avant tout : que payez-vous vraiment ?',
          en: 'Transparency First: What Are You Actually Paying For?',
        },
        body: {
          ar: 'في العطور التجارية غالية الثمن، يذهب الجزء الأكبر من السعر للحملات الإعلانية، الوسطاء، وتغليف التجزئة الفاخر. أما في دار حرمن فنُركّز الميزانية على التركيبة العطرية نفسها بتركيز 30% Extrait مع قارورة أنيقة وبسيطة، لنقدم عطراً مستقلاً مستوحى بثمن 50 درهم لـ 30ml دون أي ادعاء بالانتساب لعلامات تجارية أخرى.',
          fr: 'Dans la parfumerie traditionnelle, une grande partie du prix couvre la publicité et la distribution. Chez Maison Harmane, nous investissons dans l’essence concentrée à 30% Extrait dans un flacon sobre, afin de proposer des créations inspirées indépendantes à 50 MAD les 30ml.',
          en: 'In traditional retail perfumery, most of the price pays for global ad campaigns and middlemen. Maison Harmane focuses on 30% Extrait juice inside a clean bottle at 50 MAD per 30ml, crafted independently.',
        },
      },
    ],
    faq: [
      {
        question: {
          ar: 'هل عطور دار حرمن تقليد رخيص؟',
          fr: 'Les parfums Maison Harmane sont-ils des contrefaçons ?',
          en: 'Are Maison Harmane scents counterfeits?',
        },
        answer: {
          ar: 'لا إطلاقاً. دار حرمن علامة مغربية مستقلة تحمل اسمها وهويتها الخاصة ولا تبيع أي منتجات مقلّدة أو بشعارات شركات أخرى.',
          fr: 'Jamais. Maison Harmane est une maison marocaine indépendante vendant uniquement ses propres créations sous sa propre marque.',
          en: 'Never. Maison Harmane is an independent Moroccan house selling exclusively under its own brand identity.',
        },
      },
    ],
  },
  {
    slug: 'meilleurs-parfums-ete-chaleur-maroc',
    category: 'seasons',
    readTimeMin: 4,
    eyebrow: {
      ar: 'عطور الصيف والحرارة',
      fr: 'Sélection Été Maroc',
      en: 'Moroccan Summer Edit',
    },
    title: {
      ar: 'أفضل عطور الصيف المنعشة والثابتة في حرارة المغرب (الدار البيضاء، مراكش وأكادير)',
      fr: 'Meilleurs Parfums d’Été au Maroc : Fraîcheur & Tenue sous la Chaleur',
      en: 'Best Summer Perfumes for Moroccan Heat: Fresh Extraits That Actually Last',
    },
    excerpt: {
      ar: 'كيف تختار عطراً صيفياً منعشاً بالبرغموت والحمضيات والنوتات البحرية يدوم فعلاً في طقس المغرب الحار.',
      fr: 'Agrumes, notes marines et muscs propres en Extrait 30% : les meilleures compositions pour l’été au Maroc.',
      en: 'Citrus, marine, and crisp woody 30% Extraits that stay luminous through warm Moroccan afternoons.',
    },
    seoTitle: {
      ar: 'أفضل عطور الصيف في المغرب 2026 — ثبات عالي في الحرارة | دار حرمن',
      fr: 'Meilleurs Parfums Été Maroc — Fraîcheur Longue Tenue 30% | Maison Harmane',
      en: 'Best Summer Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'اكتشف أفضل عطور الصيف الرجالية والنسائية في المغرب بتركيز 30% Extrait من دار حرمن ابتداءً من 50 درهم مع توصيل سريع لجميع المدن.',
      fr: 'Découvrez notre sélection des meilleurs parfums d’été homme et femme au Maroc en Extrait 30% dès 50 MAD.',
      en: 'Explore the top fresh summer 30% Extraits for men and women in Morocco from 50 MAD.',
    },
    keywords: [
      'أفضل عطر صيفي المغرب',
      'parfum été maroc',
      'عطور منعشة ثابتة في الحر',
      'parfum frais longue tenue maroc',
    ],
    featuredSkus: ['MH-ACQ-07', 'MH-LIG-13', 'MH-BLE-01', 'MH-LIM-15'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'لماذا تتبخر العطور الصيفية بسرعة وكيف نحل المشكلة؟',
          fr: 'Pourquoi les parfums frais s’évaporent vite en été ?',
          en: 'Why Fresh Scents Fade Fast in Summer — And How 30% Extrait Helps',
        },
        body: {
          ar: 'النوتات الحمضية والبحرية بطبيعتها خفيفة وتتبخر بسرعة تحت أشعة الشمس في مراكش أو أكادير. الحل هو اختيار تركيبة بتركيز 30% Extrait ترتكز على قاعدة نظيفة من خشب الأرز والمسك الأبيض والأمبروكسان لتثبيت الانتعاش لساعات طويلة.',
          fr: 'Les agrumes et notes aquatiques sont naturellement volatils sous le soleil de Marrakech ou d’Agadir. Une concentration Extrait 30% ancrée sur le cèdre, le musc blanc et l’ambroxan prolonge cette fraîcheur toute la journée.',
          en: 'Citrus and aquatic molecules evaporate quickly in high heat. Anchoring them at 30% Extrait concentration over cedarwood, ambroxan, and white musk preserves crispness for hours.',
        },
      },
    ],
  },
  {
    slug: 'meilleurs-parfums-mariage-soiree-maroc',
    category: 'guide',
    readTimeMin: 5,
    eyebrow: {
      ar: 'عطور الأعراس والسهرات',
      fr: 'Mariages & Soirées au Maroc',
      en: 'Weddings & Evening Scents',
    },
    title: {
      ar: 'أفخم عطور الأعراس والسهرات في المغرب: العود، العنبر والزعفران بثبات ملكي',
      fr: 'Meilleurs Parfums de Mariage et de Soirée au Maroc : Oud, Ambre & Safran',
      en: 'Best Perfumes for Moroccan Weddings & Evenings: Oud, Amber & Saffron',
    },
    excerpt: {
      ar: 'اختيارات عطرية فاخرة بتركيز 30% Extrait للرجال والنساء تمنحك حضوراً راقياً في الأعراس والمناسبات المغربية الكبرى.',
      fr: 'Notre sélection d’Extraits 30% intenses (oud, safran, vanille ambrée) pour briller lors des mariages et soirées au Maroc.',
      en: 'Rich 30% Extrait creations built around oud, saffron, and warm vanilla for unforgettable Moroccan evenings.',
    },
    seoTitle: {
      ar: 'أفضل عطور الأعراس والسهرات في المغرب — عود وعنبر وزعفران | دار حرمن',
      fr: 'Meilleurs Parfums Mariage & Soirée Maroc (Extrait 30%) | Maison Harmane',
      en: 'Best Wedding & Evening Perfumes in Morocco | Maison Harmane',
    },
    seoDescription: {
      ar: 'تصفح أفضل عطور السهرات والأعراس المغربية للرجال والنساء بتركيز Extrait de Parfum (30%) بـ 50 درهم لـ 30ml مع توصيل لجميع المدن.',
      fr: 'Découvrez les meilleurs parfums de mariage et soirée au Maroc en Extrait 30% : oud, ambre, safran et vanille dès 50 MAD.',
      en: 'Shop the finest evening and wedding 30% Extraits in Morocco from 50 MAD with Cash on Delivery.',
    },
    keywords: [
      'عطور الأعراس المغرب',
      'أفضل عطر للسهرات المغرب',
      'parfum mariage maroc',
      'parfum oud ambre maroc',
    ],
    featuredSkus: ['MH-BAC-32', 'MH-KHA-12', 'MH-TOM-06', 'MH-YSL-20'],
    authorName: 'خبراء دار حرمن للعطور',
    published: true,
    isBuiltIn: true,
    sections: [
      {
        heading: {
          ar: 'العود والزعفران والفانيليا الدافئة: توقيع السهرة المغربية',
          fr: 'Oud, safran et vanille ambrée : le sillage des grandes soirées',
          en: 'Oud, Saffron & Warm Vanilla: The Signature of Grand Evenings',
        },
        body: {
          ar: 'في الأعراس والسهرات المغربية، تحتاج إلى عطر يوازن بين الفخامة الشرقية والنعومة الراقية حتى يبقى أثره حاضراً طوال الليل دون إزعاج. تركيبات الزعفران والعنبر والعود المخملي بتركيز 30% Extrait تمنحك هذا التوقيع الفريد مع ثبات قوي على القفطان والبدلة الرسمية.',
          fr: 'Lors d’un mariage ou d’une grande soirée au Maroc, un Extrait 30% riche en safran, ambre et oud velouté offre une présence noble qui tient toute la nuit sur un caftan ou un costume.',
          en: 'Moroccan celebrations call for rich, velvet-smooth trails. Our 30% Extrait compositions featuring saffron, amber, and polished oud hold beautifully on eveningwear all night.',
        },
      },
    ],
  },
];

export const BUILTIN_SEO_ARTICLES: SeoArticleRecord[] = (() => {
  const seen = new Set<string>();
  const all: SeoArticleRecord[] = [];
  for (const art of [...FLAGSHIP_SEO_ARTICLES, ...EXPANDED_SEO_ARTICLES]) {
    if (!seen.has(art.slug)) {
      seen.add(art.slug);
      all.push(art);
    }
  }
  return all;
})();

export const SEO_ARTICLE_TOPIC_IDEAS: Array<{ ar: string; keyword: string }> = [
  {
    ar: 'أفضل 5 عطور رجالية صيفية ثابتة في المغرب لعام 2026',
    keyword: 'أفضل عطر رجالي صيفي المغرب',
  },
  {
    ar: 'كيف تختار هدية عطر فاخرة للزوج أو الزوجة في المغرب؟',
    keyword: 'هدايا عطور فاخرة المغرب',
  },
  {
    ar: 'دليل عطور العروس المغربية: أرقى الروائح لليلة العمر',
    keyword: 'أفضل عطر للعروس المغرب',
  },
  {
    ar: 'الفرق بين النوتات الشرقية والخشبية والحمضية وكيف تقرأ الهرم العطري',
    keyword: 'الهرم العطري للنوتات',
  },
  {
    ar: 'أفضل عطور الفانيليا والغورماند التي تدوم أكثر من 24 ساعة',
    keyword: 'أفضل عطر فانيليا ثابت',
  },
  {
    ar: 'لماذا يعتبر الشراء بالدفع عند الاستلام مع فحص الطرد الأضمن لشراء العطور في المغرب؟',
    keyword: 'شراء العطور اونلاين في المغرب الدفع عند الاستلام',
  },
];

export const MOROCCO_SEO_DELIVERY_CITIES: Array<{ ar: string; fr: string; en: string; eta: string }> = [
  { ar: 'الدار البيضاء', fr: 'Casablanca', en: 'Casablanca', eta: '24h' },
  { ar: 'الرباط', fr: 'Rabat', en: 'Rabat', eta: '24h' },
  { ar: 'مراكش', fr: 'Marrakech', en: 'Marrakech', eta: '24h' },
  { ar: 'طنجة', fr: 'Tanger', en: 'Tangier', eta: '24h' },
  { ar: 'فاس', fr: 'Fès', en: 'Fes', eta: '24h' },
  { ar: 'أكادير', fr: 'Agadir', en: 'Agadir', eta: '24h' },
  { ar: 'مكناس', fr: 'Meknès', en: 'Meknes', eta: '24h' },
  { ar: 'وجدة', fr: 'Oujda', en: 'Oujda', eta: '24-48h' },
  { ar: 'القنيطرة', fr: 'Kénitra', en: 'Kenitra', eta: '24h' },
  { ar: 'تطوان', fr: 'Tétouan', en: 'Tetouan', eta: '24-48h' },
  { ar: 'المحمدية', fr: 'Mohammedia', en: 'Mohammedia', eta: '24h' },
  { ar: 'الجديدة', fr: 'El Jadida', en: 'El Jadida', eta: '24h' },
];
