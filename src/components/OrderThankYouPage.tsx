import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Instagram,
  Lock,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  TicketPercent,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { STORE_CONFIG, getBottleSlotKey } from '../data/products';
import { isValidEmailAddress } from '../firebase';
import type {
  CustomAssetsMap,
  Language,
  OrderRecord,
  Theme,
} from '../types/store';
import { buildWhatsAppClubUrl, buildWhatsAppUrl } from '../utils/assetDb';
import { clearCustomerMemory } from '../utils/customerMemory';
import { SmartAssetImage } from './BrandVisuals';
import { LUXURY_EASE } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface OrderThankYouPageProps {
  order: OrderRecord;
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
  blendLogos: boolean;
  onContinueShopping: () => void;
  onTrackOrder: () => void;
  onSubscribeEmail: (params: {
    email: string;
    name?: string;
    city?: string;
    orderCode?: string;
    source: 'thank_you';
  }) => Promise<boolean>;
}

const COPY = {
  ar: {
    eyebrow: 'تأكيد رسمي من دار حرمن',
    titlePrefix: 'شكراً لثقتك بنا يا',
    subtitle:
      'تم تسجيل طلبك بنجاح في نظام دار حرمن، وسيتواصل معك فريقنا قريباً لتأكيد التوصيل. الدفع نقداً بكل أمان عند استلام عطرك.',
    orderCodeLabel: 'رقم طلبك (احتفظ به لتتبع الشحنة)',
    copyCode: 'نسخ الرقم',
    copiedCode: 'تم النسخ ✓',
    codBadge: 'الدفع عند الاستلام (COD)',
    dateLabel: 'تاريخ الطلب',
    fastWaBtn: 'تأكيد سريع عبر الواتساب الآن',
    trackOrderBtn: 'تتبع حالة طلبي',
    continueBtn: 'العودة إلى المتجر',
    roadmapTitle: 'مراحل تجهيز وتوصيل طلبك',
    step1Title: 'تم استلام الطلب',
    step1Desc: 'طلبك مسجل بنجاح في نظام الدار',
    step2Title: 'التأكيد الهاتفي / واتساب',
    step2Desc: 'نتواصل معك لتأكيد العنوان وموعد التسليم',
    step3Title: 'التغليف والشحن (24–72 ساعة)',
    step3Desc: 'تغليف فاخر وإرسال سريع نحو مدينتك',
    step4Title: 'الاستلام والدفع نقداً',
    step4Desc: 'تستلم عطرك أولاً ثم تدفع نقداً عند الباب',
    summaryTitle: 'تفاصيل طلبك الكاملة',
    itemsCountSuffix: 'منتج',
    subtotal: 'المجموع الفرعي',
    couponDiscount: 'خصم الكوبون',
    shipping: 'التوصيل السريع',
    freeShipping: 'مجاني',
    totalCod: 'الإجمالي عند الاستلام',
    deliveryTitle: 'معلومات المستلم والتوصيل',
    nameLabel: 'الاسم الكامل',
    phoneLabel: 'رقم الهاتف / الواتساب',
    cityLabel: 'المدينة',
    addressLabel: 'الحي / العنوان',
    giftNoteLabel: 'بطاقة الإهداء المجانية المرفقة',
    guaranteesTitle: 'التزامات دار حرمن',
    g1: 'تركيز Extrait de Parfum عالي الثبات',
    g2: 'الدفع نقداً عند الاستلام بدون أي رسوم مسبقة',
    g3: 'تغليف ملكي فاخر جاهز للإهداء',
    g4: 'مرافقة وخدمة زبناء مباشرة عبر الواتساب',
    gmailEyebrow: 'القائمة الذهبية · اشتراك Gmail',
    gmailTitle: 'اشترك عبر البريد الإلكتروني (Gmail) لخصومات وكوبونات حصرية',
    gmailDesc:
      'أضف بريدك الإلكتروني لتتوصل بأكواد الخصم السرية لطلبك القادم، وإشعارات الإصدارات الجديدة والعروض الموسمية الخاصة قبل الجميع.',
    gmailPlaceholder: 'example@gmail.com',
    gmailBtn: 'اشترك الآن بالبريد الإلكتروني',
    gmailSubmitting: 'جاري التسجيل...',
    gmailInvalid: 'يرجى إدخال بريد إلكتروني صحيح (مثل name@gmail.com).',
    gmailSuccessTitle: 'تم تسجيل بريدك الإلكتروني بنجاح!',
    gmailSuccessDesc:
      'أنت الآن ضمن القائمة الذهبية لدار حرمن. ستصلك قريباً أقوى العروض وكوبونات الخصم الخاصة.',
    gmailPrivacy: 'نحترم خصوصيتك بالكامل — لا رسائل مزعجة، فقط عروض وكوبونات حصرية.',
    waClubEyebrow: 'مجموعات منفصلة تماماً بدون اختلاط',
    waClubTitle: 'انضم الآن إلى نادي الواتساب الخاص بزبناء دار حرمن',
    waClubDesc:
      'لأننا نحرص على خصوصيتك وراحتك، أنشأنا نادياً خاصاً بالرجال ونادياً خاصاً بالنساء. أعضاء النادي يستفيدون من كوبونات خصم سرية لطلبهم القادم وعروض حصرية لا تُنشر للعموم.',
    menTag: 'خاص بالرجال فقط · بدون اختلاط',
    menTitle: 'نادي الرجال الخاص',
    menDesc: 'عطور العود والجلد والأخشاب القوية، مع كوبونات خصم حصرية لطلبك القادم.',
    menBtn: 'انضم لنادي الرجال عبر الواتساب',
    womenTag: 'خاص بالنساء فقط · بدون اختلاط',
    womenTitle: 'نادي النساء الخاص',
    womenDesc: 'أرقى العطور النسائية الراقية، وتخفيضات سرية مخصصة للعضوات فقط.',
    womenBtn: 'انضمّي لنادي النساء عبر الواتساب',
    vipNoteTitle: 'مزايا حصرية لأعضاء نادي الواتساب والقائمة البريدية',
    vipNoteBody:
      'بمجرد انضمامك، ستحصل على كود خصم VIP لطلبك القادم، وأولوية تجربة الإصدارات الجديدة والعروض الخاطفة.',
    socialTitle: 'تابع عالم دار حرمن على شبكات التواصل',
    socialSub: 'اكتشف أحدث إصدارات الدار وتجارب الزبناء اليومية.',
  },
  fr: {
    eyebrow: 'Confirmation Officielle · Maison Harmane',
    titlePrefix: 'Merci pour votre confiance,',
    subtitle:
      'Votre commande est enregistrée dans notre système. Notre équipe vous contactera très vite pour confirmer la livraison. Paiement en espèces à la réception.',
    orderCodeLabel: 'Votre numéro de commande (pour le suivi)',
    copyCode: 'Copier le code',
    copiedCode: 'Copié ✓',
    codBadge: 'Paiement à la livraison (COD)',
    dateLabel: 'Date de commande',
    fastWaBtn: 'Confirmer rapidement sur WhatsApp',
    trackOrderBtn: 'Suivre ma commande',
    continueBtn: 'Retour à la boutique',
    roadmapTitle: 'Étapes de préparation et de livraison',
    step1Title: 'Commande reçue',
    step1Desc: 'Enregistrée dans notre atelier',
    step2Title: 'Confirmation Appel / WhatsApp',
    step2Desc: 'Validation rapide de votre adresse',
    step3Title: 'Emballage & Livraison (24–72h)',
    step3Desc: 'Coffret soigné expédié vers votre ville',
    step4Title: 'Réception & Paiement COD',
    step4Desc: 'Vous recevez puis réglez en espèces',
    summaryTitle: 'Récapitulatif complet de votre commande',
    itemsCountSuffix: 'article(s)',
    subtotal: 'Sous-total',
    couponDiscount: 'Remise Coupon',
    shipping: 'Livraison rapide',
    freeShipping: 'Gratuite',
    totalCod: 'Total à payer à la livraison',
    deliveryTitle: 'Coordonnées de livraison',
    nameLabel: 'Nom complet',
    phoneLabel: 'Téléphone / WhatsApp',
    cityLabel: 'Ville',
    addressLabel: 'Quartier / Adresse',
    giftNoteLabel: 'Carte cadeau offerte incluse',
    guaranteesTitle: 'Engagements Maison Harmane',
    g1: 'Extrait de Parfum haute tenue',
    g2: 'Paiement à la livraison sans avance',
    g3: 'Présentation élégante prête à offrir',
    g4: 'Service client direct sur WhatsApp',
    gmailEyebrow: 'Liste Privée · Inscription Gmail',
    gmailTitle: 'Inscrivez votre Gmail pour recevoir vos coupons VIP',
    gmailDesc:
      'Recevez par e-mail nos codes promo secrets pour votre prochaine commande, les avant-premières et nos offres privées.',
    gmailPlaceholder: 'exemple@gmail.com',
    gmailBtn: 'Rejoindre la liste VIP par Gmail',
    gmailSubmitting: 'Inscription...',
    gmailInvalid: 'Veuillez saisir une adresse e-mail valide (ex: nom@gmail.com).',
    gmailSuccessTitle: 'Votre adresse e-mail est enregistrée !',
    gmailSuccessDesc:
      'Bienvenue dans le cercle privé Maison Harmane. Vos offres et codes secrets arriveront bientôt.',
    gmailPrivacy: 'Strictement confidentiel — aucun spam, uniquement des offres privées.',
    waClubEyebrow: 'Clubs Séparés · Confidentialité Totale',
    waClubTitle: 'Rejoignez le Club Privé WhatsApp Maison Harmane',
    waClubDesc:
      'Deux espaces distincts (Hommes et Femmes) pour garantir votre confort. Les membres profitent de coupons secrets et de remises exclusives.',
    menTag: 'Réservé aux Hommes uniquement',
    menTitle: 'Club Privé Hommes',
    menDesc: 'Créations oud, cuir & bois intenses avec remises exclusives membres.',
    menBtn: 'Rejoindre le Club Hommes WhatsApp',
    womenTag: 'Réservé aux Femmes uniquement',
    womenTitle: 'Club Privé Femmes',
    womenDesc: 'Fragrances raffinées et coupons secrets dédiés aux membres.',
    womenBtn: 'Rejoindre le Club Femmes WhatsApp',
    vipNoteTitle: 'Avantages exclusifs Club WhatsApp & Liste Gmail',
    vipNoteBody:
      'Accédez à des coupons de réduction VIP sur votre prochaine commande et aux lancements en avant-première.',
    socialTitle: 'Suivez l’univers Maison Harmane',
    socialSub: 'Découvrez nos nouveautés, avis clients et inspirations olfactives.',
  },
  en: {
    eyebrow: 'Official Confirmation · Maison Harmane',
    titlePrefix: 'Thank you for your order,',
    subtitle:
      'Your order has been safely recorded in Maison Harmane’s system. Our concierge will reach out shortly to confirm delivery. Pay cash upon delivery.',
    orderCodeLabel: 'Your Order Number (keep for live tracking)',
    copyCode: 'Copy Code',
    copiedCode: 'Copied ✓',
    codBadge: 'Cash on Delivery (COD)',
    dateLabel: 'Order Date',
    fastWaBtn: 'Fast Confirm on WhatsApp Now',
    trackOrderBtn: 'Track My Order',
    continueBtn: 'Back to Store',
    roadmapTitle: 'Your Order & Delivery Journey',
    step1Title: 'Order Received',
    step1Desc: 'Confirmed in Maison Harmane system',
    step2Title: 'Phone / WhatsApp Confirmation',
    step2Desc: 'Quick address verification with our team',
    step3Title: 'Packaging & Shipping (24–72h)',
    step3Desc: 'Luxury packaging dispatched to your city',
    step4Title: 'Delivery & Cash Payment',
    step4Desc: 'Receive your fragrance first, then pay cash',
    summaryTitle: 'Complete Order Summary',
    itemsCountSuffix: 'item(s)',
    subtotal: 'Subtotal',
    couponDiscount: 'Coupon Discount',
    shipping: 'Express Shipping',
    freeShipping: 'Free',
    totalCod: 'Total Payable on Delivery',
    deliveryTitle: 'Recipient & Delivery Information',
    nameLabel: 'Full Name',
    phoneLabel: 'Phone / WhatsApp',
    cityLabel: 'City',
    addressLabel: 'District / Address',
    giftNoteLabel: 'Complimentary Gift Card Included',
    guaranteesTitle: 'Maison Harmane Commitments',
    g1: 'High-longevity Extrait de Parfum',
    g2: 'Cash on Delivery — zero upfront fees',
    g3: 'Signature gift-ready luxury presentation',
    g4: 'Direct WhatsApp concierge assistance',
    gmailEyebrow: 'Golden List · Gmail Subscription',
    gmailTitle: 'Subscribe via Gmail for Secret VIP Coupons & Drops',
    gmailDesc:
      'Enter your Gmail or email address to receive secret discount codes for your next order, early access to new scents, and private offers.',
    gmailPlaceholder: 'yourname@gmail.com',
    gmailBtn: 'Subscribe via Gmail Now',
    gmailSubmitting: 'Subscribing...',
    gmailInvalid: 'Please enter a valid email address (e.g. name@gmail.com).',
    gmailSuccessTitle: 'You are subscribed to the VIP List!',
    gmailSuccessDesc:
      'Welcome to Maison Harmane’s inner circle. Exclusive coupons and new releases will arrive in your inbox.',
    gmailPrivacy: 'Strictly private — zero spam, only exclusive offers & VIP coupons.',
    waClubEyebrow: 'Separate Men’s & Women’s Clubs',
    waClubTitle: 'Join the Private Maison Harmane WhatsApp Club',
    waClubDesc:
      'We maintain strictly separate Men’s and Women’s WhatsApp groups for total privacy. Members unlock secret discount coupons and private offers.',
    menTag: 'Men Only · Strictly Separate',
    menTitle: 'Men’s Private Club',
    menDesc: 'Oud, leather & woody icons plus exclusive VIP coupons for your next order.',
    menBtn: 'Join Men’s Club on WhatsApp',
    womenTag: 'Women Only · Strictly Separate',
    womenTitle: 'Women’s Private Club',
    womenDesc: 'Signature feminine creations and members-only secret discount codes.',
    womenBtn: 'Join Women’s Club on WhatsApp',
    vipNoteTitle: 'VIP Member Privileges',
    vipNoteBody:
      'Members receive private discount coupons for future orders and early access to limited fragrance drops.',
    socialTitle: 'Follow Maison Harmane on Social Media',
    socialSub: 'Explore fragrance stories, daily customer reviews, and new launches.',
  },
} as const;

export function OrderThankYouPage({
  order,
  lang,
  theme,
  customAssets,
  blendLogos,
  onContinueShopping,
  onTrackOrder,
  onSubscribeEmail,
}: OrderThankYouPageProps) {
  const t = COPY[lang];
  const [copied, setCopied] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submittingEmail, setSubmittingEmail] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);
  const [referralCopied, setReferralCopied] = useState(false);

  const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);

  const referralShareText =
    lang === 'ar'
      ? `أنصحك بتجربة عطور دار حرمن (Maison Harmane — Extrait de Parfum) ✦ للتو طلبت منهم، عندهم ثبات رائع والدفع عند الاستلام في جميع مدن المغرب: ${STORE_CONFIG.website}`
      : lang === 'fr'
        ? `Je te recommande Maison Harmane (Extrait de Parfum) ✦ Je viens de commander chez eux — tenue incroyable & paiement à la livraison partout au Maroc : ${STORE_CONFIG.website}`
        : `I just ordered from Maison Harmane (Extrait de Parfum) ✦ Incredible longevity & Cash on Delivery across Morocco: ${STORE_CONFIG.website}`;

  const referralWaShareUrl = `https://wa.me/?text=${encodeURIComponent(referralShareText)}`;

  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralShareText);
    } catch {
      // Fallback
    }
    setReferralCopied(true);
    window.setTimeout(() => setReferralCopied(false), 2400);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (!isValidEmailAddress(cleaned)) {
      setEmailError(t.gmailInvalid);
      return;
    }
    setEmailError(null);
    setSubmittingEmail(true);
    const ok = await onSubscribeEmail({
      email: cleaned,
      name: order.customer.name,
      city: order.customer.city,
      orderCode: order.id,
      source: 'thank_you',
    });
    setSubmittingEmail(false);
    if (ok) {
      setSubscribedEmail(cleaned);
      setEmailInput('');
    }
  };

  const [savedInfoCleared, setSavedInfoCleared] = useState(false);

  const handleClearDeviceInfo = () => {
    clearCustomerMemory();
    setSavedInfoCleared(true);
  };

  const itemsTextLines = order.items
    .map((item, idx) => {
      const sizeText = item.displaySku.startsWith('MH-DISC')
        ? `${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}`
        : item.size;
      return `${idx + 1}. ${item.name} (${sizeText} × ${item.qty})${
        item.packSummary ? ` [${item.packSummary}]` : ''
      } = ${item.unitPrice * item.qty} MAD`;
    })
    .join('\n');

  const waConfirmMessage = [
    'السلام عليكم Maison Harmane / دار حرمن ✦',
    `أؤكد طلبي رقم: #${order.id}`,
    `الاسم: ${order.customer.name}`,
    `الهاتف: ${order.customer.phone}`,
    `المدينة: ${order.customer.city}`,
    `العنوان: ${order.customer.address}`,
    '',
    'المنتجات:',
    itemsTextLines,
    '',
    order.couponCode && order.discount
      ? `كوبون الخصم (${order.couponCode}): -${order.discount} MAD`
      : null,
    `التوصيل: ${order.shipping === 0 ? 'مجاني' : `${order.shipping} MAD`}`,
    `الإجمالي عند الاستلام: ${order.total} MAD`,
    order.customer.giftNote ? `رسالة الإهداء: ${order.customer.giftNote}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const waConfirmUrl = buildWhatsAppUrl(
    STORE_CONFIG.whatsappPrimary,
    waConfirmMessage
  );

  const joinMenClubUrl = buildWhatsAppClubUrl(
    'men',
    STORE_CONFIG.whatsappPrimary,
    lang === 'ar'
      ? `السلام عليكم Maison Harmane، أتممت طلبي رقم #${order.id} وأرغب في الانضمام إلى [نادي الرجال الخاص عبر الواتساب] للاستفادة من الخصومات وكوبونات الأعضاء.`
      : lang === 'fr'
        ? `Bonjour Maison Harmane, je viens de passer la commande #${order.id} et je souhaite rejoindre le [Club Privé Hommes WhatsApp] pour les coupons exclusifs.`
        : `Hello Maison Harmane, I just placed order #${order.id} and would like to join the [Men’s Private WhatsApp Club] for exclusive member coupons.`,
    STORE_CONFIG.whatsappClubMenUrl
  );

  const joinWomenClubUrl = buildWhatsAppClubUrl(
    'women',
    STORE_CONFIG.whatsappPrimary,
    lang === 'ar'
      ? `السلام عليكم Maison Harmane، أتممت طلبي رقم #${order.id} وأرغب في الانضمام إلى [نادي النساء الخاص عبر الواتساب] للاستفادة من الخصومات وكوبونات العضوات.`
      : lang === 'fr'
        ? `Bonjour Maison Harmane, je viens de passer la commande #${order.id} et je souhaite rejoindre le [Club Privé Femmes WhatsApp] pour les coupons exclusifs.`
        : `Hello Maison Harmane, I just placed order #${order.id} and would like to join the [Women’s Private WhatsApp Club] for exclusive member coupons.`,
    STORE_CONFIG.whatsappClubWomenUrl
  );

  const timelineSteps = [
    {
      num: '01',
      title: t.step1Title,
      desc: t.step1Desc,
      icon: CheckCircle2,
      done: true,
    },
    {
      num: '02',
      title: t.step2Title,
      desc: t.step2Desc,
      icon: Phone,
      done: false,
    },
    {
      num: '03',
      title: t.step3Title,
      desc: t.step3Desc,
      icon: Truck,
      done: false,
    },
    {
      num: '04',
      title: t.step4Title,
      desc: t.step4Desc,
      icon: PackageCheck,
      done: false,
    },
  ];

  const ReturnArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div className="py-10 sm:py-16 bg-theme-page">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* 1. CELEBRATORY MOROCCAN ARCH HERO CARD */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: LUXURY_EASE }}
          className="relative overflow-hidden rounded-[2rem] border border-theme-strong bg-theme-elevated p-6 sm:p-10 shadow-luxury text-center space-y-6"
        >
          {/* Ambient Gold Radial Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-[20rem] rounded-full bg-[#D4AF37]/12 blur-3xl"
          />

          {/* Arch Monogram + Verified Seal */}
          <div className="relative flex flex-col items-center justify-center gap-3">
            <div className="relative w-24 h-28 arch-niche border border-theme-strong bottle-stage-bg flex items-center justify-center p-3 shadow-lg">
              <SmartAssetImage
                slotKey={theme === 'dark' ? 'monogramDark' : 'monogramLight'}
                customAssets={customAssets}
                alt="Maison Harmane"
                className="w-14 h-16 object-contain"
                isLogo
                blendLogos={blendLogos}
                fallbackType="monogram"
                theme={theme}
              />
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.4, ease: LUXURY_EASE }}
                className="absolute -bottom-2.5 -end-2.5 w-9 h-9 rounded-full bg-emerald-500 text-white border-2 border-[var(--bg-elevated)] flex items-center justify-center shadow-lg"
              >
                <Check className="w-5 h-5 stroke-[2.8]" />
              </motion.div>
            </div>

            <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold pt-1">
              {t.eyebrow}
            </span>
          </div>

          <div className="relative space-y-3 max-w-2xl mx-auto">
            <h1 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary leading-tight [text-wrap:balance]">
              {t.titlePrefix}{' '}
              <span className="text-theme-gold">{order.customer.name}</span>
            </h1>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          {/* Copyable Order Code Plaque */}
          <div className="relative max-w-xl mx-auto rounded-2xl border border-theme-strong bg-theme-card p-4 sm:p-5 space-y-3">
            <div className="text-[11px] font-bold text-theme-muted">
              {t.orderCodeLabel}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span
                dir="ltr"
                className="font-mono text-xl sm:text-2xl font-extrabold text-theme-gold tracking-wider tabular-nums"
              >
                #{order.id}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  copied
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-500'
                    : 'border-theme-strong bg-theme-badge text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505]'
                }`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{copied ? t.copiedCode : t.copyCode}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-2 border-t border-theme text-[11px] text-theme-secondary">
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-500">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{t.codBadge}</span>
              </span>
              <span aria-hidden="true" className="text-theme-muted">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                <span>{t.dateLabel}:</span>
                <span className="font-mono tabular-nums" dir="ltr">
                  {order.date}
                </span>
              </span>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="relative max-w-xl mx-auto space-y-2.5 pt-1">
            <a
              href={waConfirmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 px-5 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/20 transition-all hover:-translate-y-0.5"
            >
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <span>{t.fastWaBtn}</span>
            </a>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onTrackOrder}
                className="w-full py-3 px-4 rounded-2xl border border-theme-strong bg-theme-card hover:border-[#D4AF37] text-theme-gold font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <PackageCheck className="w-4 h-4 shrink-0" />
                <span>{t.trackOrderBtn}</span>
              </button>
              <button
                type="button"
                onClick={onContinueShopping}
                className="w-full py-3 px-4 rounded-2xl border border-theme bg-theme-card hover:border-theme-strong text-theme-primary font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ReturnArrow className="w-4 h-4 shrink-0" />
                <span>{t.continueBtn}</span>
              </button>
            </div>
          </div>
        </motion.section>

        {/* 2. 4-STAGE DELIVERY ROADMAP */}
        <section className="rounded-3xl border border-theme bg-theme-card p-5 sm:p-7 space-y-5">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-theme-gold shrink-0" />
            <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
              {t.roadmapTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {timelineSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={`rounded-2xl border p-4 space-y-2 transition-colors ${
                    step.done
                      ? 'border-emerald-500/45 bg-emerald-500/8'
                      : 'border-theme bg-theme-elevated'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        step.done
                          ? 'bg-emerald-500 text-white'
                          : 'border border-theme-strong bg-theme-badge text-theme-gold'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`font-serif-luxury text-lg font-bold tabular-nums ${
                        step.done ? 'text-emerald-500' : 'text-theme-muted'
                      }`}
                    >
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-theme-primary">
                    {step.title}
                  </h3>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. COMPLETE ORDER RECEIPT & DELIVERY INFO */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Ordered Items & Financial Summary */}
          <div className="lg:col-span-7 rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-theme">
                <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary">
                  {t.summaryTitle}
                </h2>
                <span className="text-xs font-bold text-theme-gold tabular-nums">
                  {totalQty} {t.itemsCountSuffix}
                </span>
              </div>

              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.displaySku}-${item.size}-${idx}`}
                    className="rounded-2xl border border-theme bg-theme-elevated p-3.5 flex items-center gap-3.5"
                  >
                    <div className="w-14 h-18 rounded-xl overflow-hidden border border-theme bottle-stage-bg p-1 shrink-0 flex items-center justify-center">
                      <SmartAssetImage
                        slotKey={getBottleSlotKey(item.bottleColor, theme)}
                        customAssets={customAssets}
                        alt={item.name}
                        className="w-full h-full object-contain"
                        fallbackType={
                          item.bottleColor === 'beige' ? 'bottleBeige' : 'bottleBlack'
                        }
                        theme={theme}
                        sizeLabel={item.size}
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="text-sm font-bold text-theme-primary">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-theme-muted tabular-nums">
                        {item.displaySku.startsWith('MH-DISC')
                          ? `${STORE_CONFIG.discoveryBox.count} × ${STORE_CONFIG.discoveryBox.vialSize}`
                          : item.size}{' '}
                        · ×{item.qty} ·{' '}
                        <span className="font-mono" dir="ltr">
                          {item.displaySku}
                        </span>
                      </div>
                      {item.packSummary && (
                        <p className="text-[11px] text-theme-secondary leading-relaxed">
                          {item.packSummary}
                        </p>
                      )}
                    </div>
                    <div className="text-sm font-extrabold text-theme-gold tabular-nums shrink-0">
                      {item.unitPrice * item.qty} MAD
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="pt-4 border-t border-theme space-y-2 text-xs sm:text-sm tabular-nums">
              <div className="flex items-center justify-between text-theme-secondary">
                <span>{t.subtotal}</span>
                <span className="font-bold text-theme-primary">
                  {order.subtotal} MAD
                </span>
              </div>

              {order.couponCode && order.discount && order.discount > 0 && (
                <div className="flex items-center justify-between text-emerald-500 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {t.couponDiscount} (
                      <span className="font-mono" dir="ltr">
                        {order.couponCode}
                      </span>
                      )
                    </span>
                  </span>
                  <span>-{order.discount} MAD</span>
                </div>
              )}

              <div className="flex items-center justify-between text-theme-secondary">
                <span>{t.shipping}</span>
                <span
                  className={`font-bold ${
                    order.shipping === 0 ? 'text-emerald-500' : 'text-theme-primary'
                  }`}
                >
                  {order.shipping === 0 ? t.freeShipping : `${order.shipping} MAD`}
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-theme text-base sm:text-lg font-extrabold">
                <span className="text-theme-primary">{t.totalCod}</span>
                <span className="text-theme-gold">{order.total} MAD</span>
              </div>
            </div>
          </div>

          {/* Right: Customer Delivery Details + Guarantees */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-theme bg-theme-card p-5 sm:p-6 space-y-4">
              <h2 className="font-serif-luxury text-xl font-bold text-theme-primary pb-3 border-b border-theme">
                {t.deliveryTitle}
              </h2>

              <dl className="space-y-3 text-xs sm:text-sm">
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <dt className="text-[11px] text-theme-muted">{t.nameLabel}</dt>
                    <dd className="font-bold text-theme-primary">
                      {order.customer.name}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <dt className="text-[11px] text-theme-muted">{t.phoneLabel}</dt>
                    <dd
                      dir="ltr"
                      className="font-mono font-bold text-theme-primary tabular-nums text-start"
                    >
                      {order.customer.phone}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <dt className="text-[11px] text-theme-muted">
                      {t.cityLabel} · {t.addressLabel}
                    </dt>
                    <dd className="font-bold text-theme-primary leading-relaxed">
                      {order.customer.city} — {order.customer.address}
                    </dd>
                  </div>
                </div>

                {order.customer.giftNote && (
                  <div className="rounded-2xl border border-theme-strong bg-theme-badge p-3.5 flex items-start gap-2.5">
                    <Gift className="w-4 h-4 text-theme-gold shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <dt className="text-[11px] font-bold text-theme-gold">
                        {t.giftNoteLabel}
                      </dt>
                      <dd className="text-xs text-theme-primary leading-relaxed mt-0.5">
                        “{order.customer.giftNote}”
                      </dd>
                    </div>
                  </div>
                )}
              </dl>

              <div className="pt-3 border-t border-theme flex items-center justify-between gap-2">
                {savedInfoCleared ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-500">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'تم مسح بياناتك المحفوظة من هذا الجهاز.'
                        : lang === 'fr'
                          ? 'Vos données enregistrées ont été effacées de cet appareil.'
                          : 'Your saved info has been cleared from this device.'}
                    </span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleClearDeviceInfo}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-theme-muted hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'مسح بياناتي المحفوظة من هذا الجهاز'
                        : lang === 'fr'
                          ? 'Effacer mes données enregistrées sur cet appareil'
                          : 'Clear my saved info from this device'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-theme bg-theme-card p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-bold text-theme-gold flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{t.guaranteesTitle}</span>
              </h3>
              <ul className="space-y-2 text-xs text-theme-secondary">
                {[t.g1, t.g2, t.g3, t.g4].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 4. GMAIL / EMAIL VIP SUBSCRIPTION CARD */}
        <section className="rounded-3xl border border-theme-strong bg-theme-elevated p-6 sm:p-8 shadow-luxury">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-theme-gold">
                <Mail className="w-4 h-4 shrink-0" />
                <span>{t.gmailEyebrow}</span>
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary [text-wrap:balance]">
                {t.gmailTitle}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {t.gmailDesc}
              </p>
            </div>

            <div className="lg:col-span-5">
              {subscribedEmail ? (
                <div className="rounded-2xl border border-emerald-500/45 bg-emerald-500/10 p-5 space-y-2 text-center">
                  <div className="w-11 h-11 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center">
                    <Check className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-extrabold text-emerald-500">
                    {t.gmailSuccessTitle}
                  </h3>
                  <p className="font-mono text-xs text-theme-primary" dir="ltr">
                    {subscribedEmail}
                  </p>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    {t.gmailSuccessDesc}
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleEmailSubmit(e)}
                  className="rounded-2xl border border-theme bg-theme-card p-4 sm:p-5 space-y-3"
                >
                  <div className="relative">
                    <Mail className="w-4 h-4 text-theme-gold absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (emailError) setEmailError(null);
                      }}
                      placeholder={t.gmailPlaceholder}
                      className={`w-full ps-10 pe-4 py-3 rounded-xl border bg-theme-input text-theme-primary text-sm focus:outline-none ${
                        emailError
                          ? 'border-red-500'
                          : 'border-theme focus:border-[#D4AF37]'
                      }`}
                    />
                  </div>
                  {emailError && (
                    <p className="text-[11px] font-semibold text-red-400">
                      {emailError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submittingEmail || !emailInput.trim()}
                    className="w-full btn-gold py-3.5 px-4 rounded-xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-55"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>{submittingEmail ? t.gmailSubmitting : t.gmailBtn}</span>
                  </button>
                  <p className="text-[11px] text-theme-muted text-center leading-relaxed">
                    {t.gmailPrivacy}
                  </p>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* 5. PRIVATE WHATSAPP CLUBS (MEN'S & WOMEN'S SEPARATE — NO MIXING) */}
        <section className="rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-8 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-bold tracking-widest uppercase text-theme-gold">
              <Lock className="w-3.5 h-3.5" />
              <span>{t.waClubEyebrow}</span>
            </span>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary [text-wrap:balance]">
              {t.waClubTitle}
            </h2>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
              {t.waClubDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Men's Private Club */}
            <article className="rounded-2xl border border-theme-strong bg-theme-elevated p-5 flex flex-col justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-20 h-24 arch-niche border border-theme-strong bottle-stage-bg p-1.5 pt-2.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <SmartAssetImage
                    slotKey={getBottleSlotKey('black', theme)}
                    customAssets={customAssets}
                    alt={t.menTitle}
                    className="w-full h-full object-contain"
                    fallbackType="bottleBlack"
                    theme={theme}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold text-theme-gold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.menTag}</span>
                  </div>
                  <h3 className="font-serif-luxury text-xl font-bold text-theme-primary">
                    {t.menTitle}
                  </h3>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    {t.menDesc}
                  </p>
                </div>
              </div>
              <a
                href={joinMenClubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>{t.menBtn}</span>
              </a>
            </article>

            {/* Women's Private Club */}
            <article className="rounded-2xl border border-theme-strong bg-theme-elevated p-5 flex flex-col justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-20 h-24 arch-niche border border-theme-strong bottle-stage-bg p-1.5 pt-2.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <SmartAssetImage
                    slotKey={getBottleSlotKey('beige', theme)}
                    customAssets={customAssets}
                    alt={t.womenTitle}
                    className="w-full h-full object-contain"
                    fallbackType="bottleBeige"
                    theme={theme}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold text-theme-gold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.womenTag}</span>
                  </div>
                  <h3 className="font-serif-luxury text-xl font-bold text-theme-primary">
                    {t.womenTitle}
                  </h3>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    {t.womenDesc}
                  </p>
                </div>
              </div>
              <a
                href={joinWomenClubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 rounded-xl bg-[#1EA952] hover:bg-[#199347] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>{t.womenBtn}</span>
              </a>
            </article>
          </div>

          <div className="rounded-2xl border border-theme bg-theme-elevated p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl border border-theme-strong bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
              <TicketPercent className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs sm:text-sm font-bold text-theme-gold">
                {t.vipNoteTitle}
              </div>
              <p className="text-xs text-theme-secondary leading-relaxed">
                {t.vipNoteBody}
              </p>
            </div>
          </div>
        </section>

        {/* 5.5 REFER-A-FRIEND WHATSAPP SHARE CARD */}
        <section className="rounded-3xl border border-[#D4AF37]/50 bg-theme-card p-6 sm:p-8 shadow-luxury flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
              <Share2 className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'برنامج ادعُ صديقك · Refer-a-Friend'
                  : lang === 'fr'
                    ? 'Parrainez un Proche'
                    : 'Refer a Friend'}
              </span>
            </div>
            <h2 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-primary [text-wrap:balance]">
              {lang === 'ar'
                ? 'شارك تجربة دار حرمن مع صديقك عبر الواتساب'
                : lang === 'fr'
                  ? 'Partagez Maison Harmane avec vos proches sur WhatsApp'
                  : 'Share Maison Harmane With Friends on WhatsApp'}
            </h2>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
              {lang === 'ar'
                ? 'هل تعرف صديقاً أو قريباً يعشق العطور الفاخرة؟ أرسل له توصيتك الجاهزة بضغطة واحدة عبر الواتساب واستفد من عروض الأعضاء في طلبك القادم.'
                : lang === 'fr'
                  ? 'Faites découvrir nos Extraits de Parfum à vos amis en un clic sur WhatsApp.'
                  : 'Know someone who loves luxury Extrait fragrances? Send your ready-made WhatsApp recommendation in one tap.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <a
              href={referralWaShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 px-5 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'مشاركة مع صديق عبر الواتساب'
                  : lang === 'fr'
                    ? 'Partager sur WhatsApp'
                    : 'Share on WhatsApp'}
              </span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyReferral()}
              className="py-3.5 px-4 rounded-2xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-gold font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {referralCopied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span className="text-emerald-500">
                    {lang === 'ar' ? 'تم نسخ الدعوة ✓' : 'Copied ✓'}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>
                    {lang === 'ar' ? 'نسخ رسالة الدعوة' : 'Copy Invite'}
                  </span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* 6. SOCIAL MEDIA & RETURN FOOTER CARD */}
        <section className="rounded-3xl border border-theme bg-theme-elevated p-6 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="text-center md:text-start space-y-1">
            <h3 className="font-serif-luxury text-lg sm:text-xl font-bold text-theme-primary">
              {t.socialTitle}
            </h3>
            <p className="text-xs text-theme-secondary">{t.socialSub}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="https://www.instagram.com/maisonharmane"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Maison Harmane"
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://www.tiktok.com/@maisonharmane"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok Maison Harmane"
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
              </svg>
            </a>
            <a
              href="https://www.facebook.com/maisonharmane"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook Maison Harmane"
              title="Facebook"
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
              </svg>
            </a>
            <a
              href="https://x.com/maisonharmane"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X (Twitter) Maison Harmane"
              title="X"
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://www.snapchat.com/add/maisonharmane"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Snapchat Maison Harmane"
              title="Snapchat"
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12.206 2.17c2.448.032 4.696 1.484 5.388 4.027.184.677.223 1.454.172 2.426l-.022.404c.192-.054.415-.097.658-.097.49 0 .938.202 1.158.596.22.393.153.946-.328 1.29-.356.256-.808.438-1.174.59-.154.063-.294.12-.39.17-.08.04-.114.084-.108.163.047.588.625 2.094 2.273 2.944.365.188.78.327 1.168.427.32.083.524.33.5.647-.026.356-.34.62-.918.773-.444.118-.872.2-1.224.287-.164.04-.266.153-.332.42-.073.297-.15.612-.413.79-.244.165-.56.178-.984.132-.482-.052-1.087-.065-1.747.17-.685.244-1.278.698-1.883 1.072-.683.421-1.39.79-2.297.79-.908 0-1.615-.369-2.298-.79-.605-.374-1.198-.828-1.883-1.072-.66-.235-1.265-.222-1.747-.17-.424.046-.74.033-.984-.132-.263-.178-.34-.493-.413-.79-.066-.267-.168-.38-.332-.42-.352-.087-.78-.169-1.224-.287-.578-.153-.892-.417-.918-.773-.024-.317.18-.564.5-.647.388-.1.803-.239 1.168-.427 1.648-.85 2.226-2.356 2.273-2.944.006-.079-.028-.123-.108-.163-.096-.05-.236-.107-.39-.17-.366-.152-.818-.334-1.174-.59-.481-.344-.548-.897-.328-1.29.22-.394.668-.596 1.158-.596.243 0 .466.043.658.097l-.022-.404c-.051-.972-.012-1.75.172-2.426.692-2.543 2.94-3.995 5.388-4.027h.21Z" />
              </svg>
            </a>
            <a
              href="https://www.threads.net/@maisonharmane"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Threads Maison Harmane"
              title="Threads"
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
              </svg>
            </a>
            <a
              href={`https://wa.me/${STORE_CONFIG.whatsappPrimary}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Maison Harmane"
              title={`WhatsApp ${STORE_CONFIG.whatsappPrimaryDisplay}`}
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#1EA952] text-theme-secondary hover:text-[#1EA952] flex items-center justify-center transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4" />
            </a>
            <a
              href={`tel:${STORE_CONFIG.phonePrimary}`}
              aria-label="Phone Maison Harmane"
              title={STORE_CONFIG.phonePrimaryDisplay}
              className="w-10 h-10 rounded-xl border border-theme bg-theme-card hover:border-[#D4AF37] text-theme-secondary hover:text-theme-gold flex items-center justify-center transition-colors"
            >
              <Phone className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onContinueShopping}
              className="btn-gold px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <ReturnArrow className="w-4 h-4 shrink-0" />
              <span>{t.continueBtn}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
