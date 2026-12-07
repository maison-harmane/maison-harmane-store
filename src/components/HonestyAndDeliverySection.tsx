import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  MOROCCAN_CITIES,
  OFFICIAL_BOTTLE_BEIGE_CUTOUT,
  OFFICIAL_BOTTLE_BLACK_CUTOUT,
  STORE_CONFIG,
  getCityDeliveryEta,
  getDiscoveryBoxShippingFee,
} from '../data/products';
import type { Language } from '../types/store';
import { LuxuryStudioStage } from './BrandVisuals';
import { RevealSection } from './LuxuryMotion';

interface HonestyAndDeliverySectionProps {
  lang: Language;
  shippingFee: number;
  onScrollToPacks: () => void;
  onScrollToDiscoveryBox: () => void;
}

type DeliveryCalcMode = 'single' | 'discovery' | 'packOrFree';

export function HonestyAndDeliverySection({
  lang,
  shippingFee,
  onScrollToPacks,
  onScrollToDiscoveryBox,
}: HonestyAndDeliverySectionProps) {
  const [selectedCity, setSelectedCity] = useState<string>('الدار البيضاء');
  const [calcMode, setCalcMode] = useState<DeliveryCalcMode>('single');

  const isCasablanca =
    getDiscoveryBoxShippingFee(selectedCity) ===
    STORE_CONFIG.discoveryBox.casablancaShippingFee;

  const computedFee =
    calcMode === 'packOrFree'
      ? 0
      : calcMode === 'discovery'
        ? getDiscoveryBoxShippingFee(selectedCity)
        : isCasablanca
          ? STORE_CONFIG.discoveryBox.casablancaShippingFee
          : Math.max(shippingFee, STORE_CONFIG.discoveryBox.shippingFee);

  const eta = getCityDeliveryEta(selectedCity);

  const charterPoints = [
    {
      icon: Sparkles,
      title: {
        ar: 'تركيبات عطرية خاصة بتركيز 30% Extrait de Parfum',
        fr: 'Créations signature en Extrait de Parfum 30%',
        en: 'Signature 30% Extrait de Parfum Formulations',
      },
      desc: {
        ar: 'كل عطر هو تركيبة خاصة بدار ميزون حرمن بتركيز زيتي عالٍ ونوتات عطرية واضحة، بسعر عادل وموحّد وشفاف بدون أي وساطة.',
        fr: 'Chaque fragrance est une formulation signature Maison Harmane haute concentration aux notes détaillées, à prix juste et transparent.',
        en: 'Every fragrance is an independent Maison Harmane high-concentration formulation highlighting pure olfactory notes at fair unified pricing.',
      },
    },
    {
      icon: PackageCheck,
      title: {
        ar: 'حق فحص الطرد قبل دفع أي درهم',
        fr: 'Droit de vérification avant tout paiement',
        en: 'Inspect Your Parcel Before Paying',
      },
      desc: {
        ar: 'تستلم طلبيتك وتتأكد من سلامة القنينات وتطابقها مع طلبك أولاً، ثم تؤدي المبلغ نقداً عند الاستلام بكل راحة بال.',
        fr: 'Vérifiez l’état et la conformité de vos flacons à la réception avant de régler en espèces à la livraison.',
        en: 'Check bottle condition and order accuracy upon arrival before paying Cash on Delivery.',
      },
    },
    {
      icon: RefreshCw,
      title: {
        ar: 'استبدال وإرجاع خلال 7 أيام (للمنتجات المغلقة)',
        fr: 'Échange et retour sous 7 jours (non ouverts)',
        en: '7-Day Exchange & Return Policy (Unopened)',
      },
      desc: {
        ar: 'وفق القانون المغربي 31-08 يمكنك الاستبدال أو الإرجاع خلال 7 أيام للقنينات غير المفتوحة، مع استبدال مجاني فوري عند أي تلف أو خطأ في الشحن.',
        fr: 'Conformément à la loi 31-08, échange ou retour sous 7 jours pour flacons non ouverts, et remplacement gratuit en cas de casse ou erreur.',
        en: 'Under Law 31-08, unopened bottles can be exchanged or returned within 7 days, plus free replacement for any transit damage or error.',
      },
    },
    {
      icon: CheckCircle2,
      title: {
        ar: 'أسعار شفافة بلا رسوم خفية أو عروض وهمية',
        fr: 'Prix transparents, zéro frais cachés',
        en: 'Transparent Pricing, Zero Hidden Fees',
      },
      desc: {
        ar: '50 درهم (30ml) · 80 درهم (50ml) · 120 درهم (100ml) · صندوق التجربة (10 × 5ml) بـ 130 درهم — كل شيء واضح أمامك.',
        fr: '50 MAD (30ml) · 80 MAD (50ml) · 120 MAD (100ml) · Coffret Découverte (10 × 5ml) à 130 MAD.',
        en: '50 MAD (30ml) · 80 MAD (50ml) · 120 MAD (100ml) · Discovery Box (10 × 5ml) at 130 MAD.',
      },
    },
  ];

  return (
    <section
      id="honestyCharterSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-page scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealSection className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* LEFT / START: Honest Commerce Charter */}
          <div className="lg:col-span-7 rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-8 shadow-luxury flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'ميثاق الشفافية والأمانة · وعد ميزون حرمن'
                    : lang === 'fr'
                      ? 'Charte de Transparence · Promesse Maison Harmane'
                      : 'Transparency Charter · The Maison Harmane Promise'}
                </span>
              </div>
              <h2 className="font-serif-luxury text-2xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                {lang === 'ar'
                  ? 'تجارة صادقة وواضحة قبل كل شيء'
                  : lang === 'fr'
                    ? 'Une Parfumerie Sincère Avant Tout'
                    : 'Honest, Transparent Commerce Above All'}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? 'نؤمن في ميزون حرمن أن البركة في الصدق والوضوح مع الزبون. إليك التزامنا الكامل في كل طلبية:'
                  : lang === 'fr'
                    ? 'Chez Maison Harmane, la confiance passe par la clarté totale sur nos produits, nos prix et la livraison :'
                    : 'At Maison Harmane, trust is built on complete honesty across our fragrances, pricing, and delivery:'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {charterPoints.map((pt, idx) => {
                const Icon = pt.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-theme bg-theme-elevated p-4 space-y-2"
                  >
                    <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/45 bg-theme-badge text-theme-gold flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-theme-primary leading-snug">
                      {pt.title[lang]}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-theme-secondary leading-relaxed">
                      {pt.desc[lang]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT / END: Moroccan City Delivery Cost & ETA Calculator */}
          <div
            id="deliveryCalculatorSection"
            className="lg:col-span-5 rounded-3xl border border-[#D4AF37]/45 bg-theme-card p-6 sm:p-8 shadow-luxury flex flex-col justify-between gap-6 scroll-mt-24"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-theme-gold">
                <Truck className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'حاسبة التوصيل حسب المدينة'
                    : lang === 'fr'
                      ? 'Calculateur de Livraison par Ville'
                      : 'Moroccan City Delivery Calculator'}
                </span>
              </div>
              <h3 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary">
                {lang === 'ar'
                  ? 'اعرف ثمن ومدة التوصيل لمدينتك'
                  : lang === 'fr'
                    ? 'Tarif & Délai pour Votre Ville'
                    : 'Check Shipping Fee & ETA'}
              </h3>
              <p className="text-xs text-theme-secondary leading-relaxed">
                {lang === 'ar'
                  ? 'اختر مدينتك ونوع الطلب لتعرف التكلفة الحقيقية والوقت المتوقع قبل الوصول للسلة.'
                  : lang === 'fr'
                    ? 'Sélectionnez votre ville et le type de commande pour connaître le tarif exact avant le panier.'
                    : 'Pick your city and order type to see exact delivery cost and arrival window upfront.'}
              </p>
            </div>

            <div className="space-y-4">
              {/* City Picker */}
              <div className="space-y-1.5">
                <label
                  htmlFor="mh-city-calc-select"
                  className="flex items-center gap-1.5 text-xs font-bold text-theme-secondary"
                >
                  <MapPin className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? `مدينتك (${MOROCCAN_CITIES.length} مدينة مغربية):`
                      : lang === 'fr'
                        ? `Votre ville (${MOROCCAN_CITIES.length} villes) :`
                        : `Your City (${MOROCCAN_CITIES.length} Moroccan cities):`}
                  </span>
                </label>
                <select
                  id="mh-city-calc-select"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-theme-strong bg-theme-input text-theme-primary text-xs sm:text-sm font-bold focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                >
                  {MOROCCAN_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              {/* Order Type Toggle */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-theme-secondary">
                  {lang === 'ar'
                    ? 'نوع الطلبية:'
                    : lang === 'fr'
                      ? 'Type de commande :'
                      : 'Order Type:'}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      {
                        id: 'single',
                        label: {
                          ar: 'طلب فردي (أقل من 200 درهم)',
                          fr: 'Commande simple (< 200 MAD)',
                          en: 'Single order (under 200 MAD)',
                        },
                      },
                      {
                        id: 'discovery',
                        label: {
                          ar: 'صندوق التجربة الملكي (10 × 5ml — 130 درهم)',
                          fr: 'Coffret Découverte (10 × 5ml — 130 MAD)',
                          en: 'Royal Discovery Box (10 × 5ml — 130 MAD)',
                        },
                      },
                      {
                        id: 'packOrFree',
                        label: {
                          ar: 'باقة 4 عطور أو طلب 200 درهم فأكثر',
                          fr: 'Pack 4 Parfums ou commande ≥ 200 MAD',
                          en: '4-Perfume Pack or 200+ MAD order',
                        },
                      },
                    ] as Array<{
                      id: DeliveryCalcMode;
                      label: Record<Language, string>;
                    }>
                  ).map((opt) => {
                    const active = calcMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCalcMode(opt.id)}
                        className={`px-3.5 py-2.5 rounded-xl border text-start text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-elevated text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                        }`}
                      >
                        {opt.label[lang]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Result Card */}
              <div className="rounded-2xl border border-theme-strong bg-theme-elevated p-4 space-y-3 tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-theme-secondary font-semibold">
                    {lang === 'ar'
                      ? 'تكلفة التوصيل:'
                      : lang === 'fr'
                        ? 'Frais de livraison :'
                        : 'Shipping Fee:'}
                  </span>
                  <span
                    className={`text-lg font-extrabold ${
                      computedFee === 0 ? 'text-emerald-500' : 'text-theme-gold'
                    }`}
                  >
                    {computedFee === 0
                      ? lang === 'ar'
                        ? 'مجاني (0 درهم)'
                        : lang === 'fr'
                          ? 'Gratuite (0 MAD)'
                          : 'Free (0 MAD)'
                      : `${computedFee} ${lang === 'ar' ? 'درهم' : 'MAD'}`}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-theme">
                  <span className="text-xs text-theme-secondary font-semibold inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-theme-gold shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'المدة المتوقعة:'
                        : lang === 'fr'
                          ? 'Délai estimé :'
                          : 'Estimated ETA:'}
                    </span>
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-theme-primary">
                    {eta.windowLabel[lang]}
                  </span>
                </div>

                {calcMode === 'discovery' && (
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-theme text-xs">
                    <span className="text-theme-secondary font-semibold">
                      {lang === 'ar'
                        ? 'المجموع النهائي عند الاستلام:'
                        : lang === 'fr'
                          ? 'Total à la livraison :'
                          : 'Total Cash on Delivery:'}
                    </span>
                    <span className="font-extrabold text-theme-gold">
                      {STORE_CONFIG.discoveryBox.price + computedFee}{' '}
                      {lang === 'ar' ? 'درهم' : 'MAD'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onScrollToPacks}
                className="py-2.5 px-3 rounded-xl btn-gold font-extrabold text-xs cursor-pointer text-center"
              >
                {lang === 'ar'
                  ? 'باقة التوصيل المجاني'
                  : lang === 'fr'
                    ? 'Packs Livraison Gratuite'
                    : 'Free-Ship Packs'}
              </button>
              <button
                type="button"
                onClick={onScrollToDiscoveryBox}
                className="py-2.5 px-3 rounded-xl border border-theme-strong bg-theme-elevated hover:border-[#D4AF37] text-theme-gold font-bold text-xs cursor-pointer text-center transition-colors"
              >
                {lang === 'ar'
                  ? 'صندوق التجربة (130 د.م)'
                  : lang === 'fr'
                    ? 'Coffret 130 MAD'
                    : 'Discovery Box'}
              </button>
            </div>
          </div>
        </RevealSection>

        {/* MAISON PHILOSOPHY (WHY ONE UNIFIED FLACON?) + VISUAL PARCEL UNBOXING PREVIEW */}
        <RevealSection className="mt-6 lg:mt-8 rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-8 shadow-luxury">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Visual Studio Pair of Transparent Signature Flacons */}
            <div className="lg:col-span-4">
              <div className="relative arch-niche border-2 border-[#D4AF37]/60 overflow-hidden aspect-[4/4.2] max-w-[290px] mx-auto shadow-luxury">
                <LuxuryStudioStage shelfHeightClass="h-[26%]" />
                <div className="relative z-[2] h-full flex items-end justify-center px-6 pt-5 pb-7">
                  <img
                    src={OFFICIAL_BOTTLE_BLACK_CUTOUT}
                    alt="Maison Harmane Black Signature Flacon"
                    loading="lazy"
                    className="h-[88%] w-auto object-contain mh-bottle-cutout-img -me-4 relative z-[2]"
                  />
                  <img
                    src={OFFICIAL_BOTTLE_BEIGE_CUTOUT}
                    alt="Maison Harmane Beige Signature Flacon"
                    loading="lazy"
                    className="h-[82%] w-auto object-contain mh-bottle-cutout-img -ms-4 relative z-[1]"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/30 z-10"
                />
              </div>
            </div>

            {/* Philosophy + 4-Item Unboxing Checklist */}
            <div className="lg:col-span-8 space-y-5">
              <div className="space-y-2">
                <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-theme-gold">
                  {lang === 'ar'
                    ? 'قصة الدار · فلسفة القارورة الموحّدة ومعاينة الطرد'
                    : lang === 'fr'
                      ? 'Philosophie Maison · Flacon Unique & Contenu du Colis'
                      : 'House Philosophy · Why One Signature Flacon & Unboxing'}
                </span>
                <h3 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-theme-primary [text-wrap:balance]">
                  {lang === 'ar'
                    ? 'لماذا نعتمد قارورة موحّدة فاخرة؟ وماذا يصلك بالضبط في الطرد؟'
                    : lang === 'fr'
                      ? 'Pourquoi un flacon signature unique — et ce que vous recevez'
                      : 'Why One Architectural Flacon — And What Arrives at Your Door'}
                </h3>
                <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                  {lang === 'ar'
                    ? 'بدلاً من إنفاق 70% من السعر على زجاجات دعائية مختلفة وإعلانات باهظة، نعتمد في ميزون حرمن قارورتين موحّدتين (السوداء والبيج) بجودة زجاج سميك وبخاخ دقيق، ونوجّه كامل الاستثمار إلى تركيز الزيت العطري (Extrait de Parfum 30%) لتدفع ثمن العطر الحقيقي فقط.'
                    : lang === 'fr'
                      ? 'Plutôt que de facturer des emballages publicitaires coûteux, Maison Harmane adopte un flacon signature en verre épais afin d’investir l’essentiel dans nos huiles Extrait de Parfum (30%).'
                      : 'Instead of charging you for flashy celebrity packaging, Maison Harmane uses one heavy-glass architectural flacon so your money goes straight into 30% Extrait de Parfum oils.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      num: '01',
                      title: {
                        ar: 'قنينة زجاجية ثقيلة بختم الأمان',
                        fr: 'Flacon en verre épais scellé',
                        en: 'Heavy-glass sealed flacon',
                      },
                      desc: {
                        ar: 'معبّأة بعناية بتركيز Extrait de Parfum مع ملصق ميزون حرمن الرسمي.',
                        fr: 'Rempli en Extrait de Parfum avec l’étiquette officielle Maison Harmane.',
                        en: 'Filled in Extrait de Parfum concentration with official Maison Harmane crest.',
                      },
                    },
                    {
                      num: '02',
                      title: {
                        ar: 'تغليف واقٍ مزدوج ضد الصدمات',
                        fr: 'Protection renforcée antichoc',
                        en: 'Double shock-proof protection',
                      },
                      desc: {
                        ar: 'حماية محكمة تضمن وصول القنينات سليمة إلى باب بيتك في أي مدينة مغربية.',
                        fr: 'Emballage sécurisé garantissant l’arrivée intacte dans toutes les villes.',
                        en: 'Secured cushioned wrap ensuring safe arrival anywhere across Morocco.',
                      },
                    },
                    {
                      num: '03',
                      title: {
                        ar: 'بطاقة الإهداء المطبوعة (مجاناً)',
                        fr: 'Carte cadeau imprimée (Offerte)',
                        en: 'Printed gift card (Complimentary)',
                      },
                      desc: {
                        ar: 'عند كتابة رسالة إهداء في السلة نطبعها ونرفقها داخل الطرد بدون أي تكلفة إضافية.',
                        fr: 'Votre message personnalisé imprimé et glissé dans le colis sans frais.',
                        en: 'Any gift note you add at checkout is printed and tucked inside free of charge.',
                      },
                    },
                    {
                      num: '04',
                      title: {
                        ar: 'معاينة الطرد قبل الدفع + حق الاستبدال 7 أيام',
                        fr: 'Vérification avant paiement + Retour 7 jours',
                        en: 'Inspect before paying + 7-day return policy',
                      },
                      desc: {
                        ar: 'افحص طلبيتك أمام المندوب أولاً ثم ادفع نقداً، مع حق الاستبدال أو الإرجاع خلال 7 أيام للقنينات غير المفتوحة.',
                        fr: 'Vérifiez votre colis devant le livreur avant de payer, avec retour ou échange sous 7 jours (non ouvert).',
                        en: 'Check your parcel with the courier before paying cash, backed by a 7-day unopened return policy.',
                      },
                    },
                  ] as Array<{
                    num: string;
                    title: Record<Language, string>;
                    desc: Record<Language, string>;
                  }>
                ).map((step) => (
                  <div
                    key={step.num}
                    className="rounded-2xl border border-theme bg-theme-elevated p-3.5 flex items-start gap-3"
                  >
                    <span className="font-serif-luxury text-sm font-extrabold text-theme-gold tabular-nums shrink-0 mt-0.5">
                      {step.num}
                    </span>
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-theme-primary">
                        {step.title[lang]}
                      </div>
                      <p className="text-[11px] text-theme-secondary leading-relaxed">
                        {step.desc[lang]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
