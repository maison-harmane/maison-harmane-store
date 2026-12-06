import { Check, Lock, ShieldCheck, TicketPercent } from 'lucide-react';
import { motion } from 'motion/react';
import { STORE_CONFIG, getBottleSlotKey } from '../data/products';
import { translate } from '../data/translations';
import type { CustomAssetsMap, Language, Theme } from '../types/store';
import { buildWhatsAppUrl } from '../utils/assetDb';
import { SmartAssetImage } from './BrandVisuals';
import { LUXURY_EASE, RevealSection } from './LuxuryMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface WhatsAppAtelierClubProps {
  lang: Language;
  theme: Theme;
  customAssets: CustomAssetsMap;
}

function HandHoldingPhoneWhatsAppIllustration({
  lang,
  theme,
}: {
  lang: Language;
  theme: Theme;
}) {
  const isDark = theme === 'dark';
  const strokeGold = isDark ? '#D4AF37' : '#A67C18';
  const screenBg = isDark ? '#0B0D0B' : '#F4F1EA';
  const phoneFrame = isDark ? '#181612' : '#1E1B16';
  const bubbleUser = isDark ? '#134E3A' : '#DCF8C6';
  const bubbleReply = isDark ? '#1B1813' : '#FFFFFF';
  const handStroke = isDark ? '#E8CC75' : '#8F6A14';
  const handFill = isDark ? '#1A1610' : '#EFE5D4';

  const userLine1 = 'Harmane Rouge 540 · 50ml';
  const userLine2 =
    lang === 'ar' ? 'الدار البيضاء' : lang === 'fr' ? 'Casablanca' : 'Casablanca';

  const replyLine1 =
    lang === 'ar'
      ? 'تم تأكيد طلبك ✓'
      : lang === 'fr'
        ? 'Confirmé · COD ✓'
        : 'Confirmed · COD ✓';
  const replyLine2 =
    lang === 'ar'
      ? 'الدفع عند الاستلام'
      : lang === 'fr'
        ? 'Livraison 24h–72h'
        : 'Delivery 24h–72h';

  return (
    <div className="relative w-full max-w-[290px] sm:max-w-[300px] mx-auto">
      <div className="arch-niche border border-theme-strong bg-theme-card p-2.5 shadow-luxury">
        <div
          dir="ltr"
          className="relative arch-niche border border-theme bottle-stage-bg pt-6 pb-3 px-4 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1.5 arch-niche border border-[#D4AF37]/20"
          />

          <motion.svg
            viewBox="0 0 280 330"
            direction="ltr"
            style={{ direction: 'ltr' }}
            className="w-full h-auto relative z-10"
            role="img"
            aria-label={translate(lang, 'waGuideTitle')}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: LUXURY_EASE }}
          >
            <defs>
              <radialGradient id="waGoldGlow" cx="50%" cy="38%" r="52%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
              </radialGradient>
              <clipPath id="waPhoneScreenClip">
                <rect x="90" y="46" width="100" height="200" rx="14" />
              </clipPath>
            </defs>

            {/* Ambient Aura */}
            <circle cx="140" cy="135" r="110" fill="url(#waGoldGlow)" />

            {/* Stylized Hand Holding Smartphone */}
            <path
              d="M95 276 C84 260, 74 238, 72 204 C70 182, 74 166, 82 158 L82 238 C82 254, 96 266, 114 270 L176 270 C196 266, 208 248, 212 222 L218 178 C220 166, 208 160, 200 172 L196 196 L196 286 C196 306, 186 320, 174 330 L108 330 C102 314, 100 294, 95 276 Z"
              fill={handFill}
              stroke={handStroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Smartphone Body */}
            <rect
              x="82"
              y="34"
              width="116"
              height="226"
              rx="22"
              fill={phoneFrame}
              stroke={strokeGold}
              strokeWidth="2.2"
            />

            {/* Phone Screen */}
            <rect
              x="90"
              y="46"
              width="100"
              height="200"
              rx="14"
              fill={screenBg}
              stroke={strokeGold}
              strokeOpacity="0.3"
              strokeWidth="1"
            />

            {/* All Screen Content Clipped Strictly Inside Phone Display */}
            <g clipPath="url(#waPhoneScreenClip)">
              {/* Speaker Notch */}
              <rect
                x="124"
                y="52"
                width="32"
                height="4"
                rx="2"
                fill={strokeGold}
                fillOpacity="0.55"
              />

              {/* WhatsApp Header Strip inside Phone */}
              <rect x="90" y="62" width="100" height="24" fill="#075E54" />
              <circle cx="102" cy="74" r="5.5" fill="#25D366" />
              <path
                d="M100 74.2 L101.6 75.8 L104.5 72.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text
                x="148"
                y="76.5"
                textAnchor="middle"
                direction="ltr"
                unicodeBidi="bidi-override"
                fill="#FFFFFF"
                fontSize="6.6"
                fontWeight="700"
                fontFamily="serif"
              >
                Maison Harmane
              </text>

              {/* Incoming Customer Chat Bubble (Guaranteed inside bubble bounds) */}
              <motion.g
                initial={{ opacity: 0, x: -8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: 0.25 }}
              >
                <rect
                  x="100"
                  y="96"
                  width="84"
                  height="34"
                  rx="9"
                  fill={bubbleUser}
                  stroke="#25D366"
                  strokeOpacity="0.45"
                  strokeWidth="0.8"
                />
                <text
                  x="142"
                  y="110"
                  textAnchor="middle"
                  direction="ltr"
                  fill={isDark ? '#F5EFE6' : '#141210'}
                  fontSize="5.4"
                  fontWeight="700"
                >
                  {userLine1}
                </text>
                <text
                  x="142"
                  y="121"
                  textAnchor="middle"
                  fill={isDark ? '#D7E7DF' : '#3F4A44'}
                  fontSize="5.2"
                >
                  {userLine2}
                </text>
              </motion.g>

              {/* Maison Harmane Confirmation Bubble */}
              <motion.g
                initial={{ opacity: 0, x: 8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: 0.45 }}
              >
                <rect
                  x="96"
                  y="138"
                  width="84"
                  height="34"
                  rx="9"
                  fill={bubbleReply}
                  stroke={strokeGold}
                  strokeOpacity="0.5"
                  strokeWidth="0.9"
                />
                <text
                  x="138"
                  y="153"
                  textAnchor="middle"
                  fill={strokeGold}
                  fontSize="5.6"
                  fontWeight="700"
                >
                  {replyLine1}
                </text>
                <text
                  x="138"
                  y="164"
                  textAnchor="middle"
                  fill={isDark ? '#C8BDAE' : '#4A4238'}
                  fontSize="5.2"
                >
                  {replyLine2}
                </text>
              </motion.g>
            </g>

            {/* Typing Input Bar + Animated Typing Dots */}
            <rect
              x="96"
              y="214"
              width="70"
              height="18"
              rx="9"
              fill={isDark ? '#181612' : '#FFFFFF'}
              stroke={strokeGold}
              strokeOpacity="0.35"
              strokeWidth="0.9"
            />
            <motion.circle
              cx="114"
              cy="223"
              r="2.2"
              fill={strokeGold}
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0 }}
            />
            <motion.circle
              cx="123"
              cy="223"
              r="2.2"
              fill={strokeGold}
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
            />
            <motion.circle
              cx="132"
              cy="223"
              r="2.2"
              fill={strokeGold}
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.4 }}
            />
            <circle cx="177" cy="223" r="9" fill="#25D366" />
            <path d="M174 223 L180.5 220 L178.5 226.5 L176.8 224 Z" fill="#FFFFFF" />

            {/* Thumb & Wrapping Fingers Resting Over Phone Edge */}
            <motion.path
              d="M196 168 C210 172, 214 190, 200 202 C188 212, 170 218, 160 212 C154 208, 158 197, 170 192 C180 187, 188 176, 196 168 Z"
              fill={handFill}
              stroke={handStroke}
              strokeWidth="2"
              strokeLinejoin="round"
              animate={{ y: [0, -2.5, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <rect
              x="71"
              y="108"
              width="14"
              height="18"
              rx="7"
              fill={handFill}
              stroke={handStroke}
              strokeWidth="1.8"
            />
            <rect
              x="70"
              y="130"
              width="15"
              height="18"
              rx="7"
              fill={handFill}
              stroke={handStroke}
              strokeWidth="1.8"
            />
            <rect
              x="72"
              y="152"
              width="14"
              height="17"
              rx="7"
              fill={handFill}
              stroke={handStroke}
              strokeWidth="1.8"
            />

            {/* Floating Official WhatsApp Emblem Badge Top-Right */}
            <motion.g
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle
                cx="224"
                cy="66"
                r="22"
                fill="#25D366"
                stroke={strokeGold}
                strokeWidth="1.8"
              />
              <path
                d="M224 55 C217.9 55 213 59.8 213 65.8 C213 68 213.7 70.1 214.9 71.8 L213.5 76.8 L218.7 75.4 C220.3 76.3 222.1 76.7 224 76.7 C230.1 76.7 235 71.9 235 65.9 C235 59.8 230.1 55 224 55 Z M229.1 70.1 C228.8 70.8 227.6 71.5 227 71.6 C226.4 71.7 225.7 71.7 224.9 71.4 C223.2 70.8 220.8 68.7 219.5 66.8 C218.8 65.8 218.5 64.5 218.5 63.7 C218.5 62.9 218.9 62.3 219.3 61.9 C219.6 61.6 220 61.5 220.3 61.5 L221 61.5 C221.3 61.5 221.6 61.6 221.8 62.2 C222.1 62.9 222.8 64.4 222.8 64.6 C222.9 64.8 222.9 65 222.7 65.3 C222.5 65.6 222.2 65.9 222 66.2 C221.8 66.4 221.7 66.6 221.9 66.9 C222.4 67.7 223.2 68.5 224.2 69.1 C224.7 69.4 225.2 69.5 225.5 69.2 C225.9 68.8 226.4 68.1 226.7 67.8 C227 67.5 227.3 67.6 227.7 67.7 C228.1 67.9 229.6 68.6 229.9 68.8 C230.2 69 230.4 69.1 230.4 69.3 C230.4 69.5 229.5 69.4 229.1 70.1 Z"
                fill="#FFFFFF"
              />
            </motion.g>
          </motion.svg>
        </div>
      </div>
    </div>
  );
}

export function WhatsAppAtelierClub({
  lang,
  theme,
  customAssets,
}: WhatsAppAtelierClubProps) {
  const expressOrderMsg =
    lang === 'ar'
      ? 'السلام عليكم Maison Harmane / ميزون حرمن، أرغب في طلب عطر عبر الواتساب والاستفادة من الدفع عند الاستلام.'
      : lang === 'fr'
        ? 'Bonjour Maison Harmane, je souhaite passer une commande de parfum via WhatsApp (paiement à la livraison).'
        : 'Hello Maison Harmane, I would like to place a fragrance order via WhatsApp (Cash on Delivery).';

  const joinMenClubMsg =
    lang === 'ar'
      ? 'السلام عليكم Maison Harmane، أرغب في الانضمام إلى [نادي الرجال الخاص عبر الواتساب] للاستفادة من الخصومات الحصرية وكوبونات الأعضاء.'
      : lang === 'fr'
        ? 'Bonjour Maison Harmane, je souhaite rejoindre le [Club Privé Hommes WhatsApp] pour recevoir les remises et coupons exclusifs.'
        : 'Hello Maison Harmane, I would like to join the [Men’s Private WhatsApp Club] for exclusive member discounts and coupons.';

  const joinWomenClubMsg =
    lang === 'ar'
      ? 'السلام عليكم Maison Harmane، أرغب في الانضمام إلى [نادي النساء الخاص عبر الواتساب] للاستفادة من الخصومات الحصرية وكوبونات العضوات.'
      : lang === 'fr'
        ? 'Bonjour Maison Harmane, je souhaite rejoindre le [Club Privé Femmes WhatsApp] pour recevoir les remises et coupons exclusifs.'
        : 'Hello Maison Harmane, I would like to join the [Women’s Private WhatsApp Club] for exclusive member discounts and coupons.';

  const orderSteps = [
    {
      num: '01',
      title: translate(lang, 'waStep1Title'),
      desc: translate(lang, 'waStep1Desc'),
    },
    {
      num: '02',
      title: translate(lang, 'waStep2Title'),
      desc: translate(lang, 'waStep2Desc'),
    },
    {
      num: '03',
      title: translate(lang, 'waStep3Title'),
      desc: translate(lang, 'waStep3Desc'),
    },
  ];

  const clubs = [
    {
      id: 'men-club',
      tag: translate(lang, 'waClubMenTag'),
      title: translate(lang, 'waClubMenTitle'),
      desc: translate(lang, 'waClubMenDesc'),
      perks: [
        translate(lang, 'waClubMenPerk1'),
        translate(lang, 'waClubMenPerk2'),
      ],
      cta: translate(lang, 'waClubMenBtn'),
      bottleColor: 'black' as const,
      waUrl: buildWhatsAppUrl(STORE_CONFIG.whatsappPrimary, joinMenClubMsg),
    },
    {
      id: 'women-club',
      tag: translate(lang, 'waClubWomenTag'),
      title: translate(lang, 'waClubWomenTitle'),
      desc: translate(lang, 'waClubWomenDesc'),
      perks: [
        translate(lang, 'waClubWomenPerk1'),
        translate(lang, 'waClubWomenPerk2'),
      ],
      cta: translate(lang, 'waClubWomenBtn'),
      bottleColor: 'beige' as const,
      waUrl: buildWhatsAppUrl(STORE_CONFIG.whatsappPrimary, joinWomenClubMsg),
    },
  ];

  return (
    <section
      id="whatsappClubSection"
      className="py-14 sm:py-20 border-b border-theme bg-theme-page"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14 sm:space-y-16">
        {/* PART 1: HOW TO ORDER ON WHATSAPP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <HandHoldingPhoneWhatsAppIllustration lang={lang} theme={theme} />
          </div>

          <RevealSection className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold tracking-widest uppercase text-theme-gold">
                {translate(lang, 'waGuideEyebrow')}
              </span>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
                {translate(lang, 'waGuideTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed max-w-2xl">
                {translate(lang, 'waGuideSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {orderSteps.map((step) => (
                <div
                  key={step.num}
                  className="rounded-2xl border border-theme bg-theme-card p-4 space-y-1.5"
                >
                  <span className="font-serif-luxury text-2xl font-bold text-theme-gold tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="text-sm font-bold text-theme-primary">
                    {step.title}
                  </h3>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <a
                href={buildWhatsAppUrl(STORE_CONFIG.whatsappPrimary, expressOrderMsg)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-600/20 transition-all hover:-translate-y-0.5 text-center"
              >
                <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span>{translate(lang, 'waOrderNowBtn')}</span>
              </a>
              <span
                dir="ltr"
                className="text-xs font-mono font-bold text-theme-muted tabular-nums"
              >
                {STORE_CONFIG.whatsappPrimaryDisplay}
              </span>
            </div>
          </RevealSection>
        </div>

        {/* PART 2: PRIVATE SEPARATE WHATSAPP CLUBS (MEN'S CLUB & WOMEN'S CLUB) */}
        <div className="pt-12 border-t border-theme space-y-8">
          <RevealSection className="text-center max-w-3xl mx-auto space-y-2.5">
            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-bold tracking-widest uppercase text-theme-gold">
              <Lock className="w-3.5 h-3.5" />
              <span>{translate(lang, 'waClubEyebrow')}</span>
            </span>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-theme-primary [text-wrap:balance]">
              {translate(lang, 'waClubTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
              {translate(lang, 'waClubSubtitle')}
            </p>
          </RevealSection>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {clubs.map((club, idx) => (
              <motion.article
                key={club.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: LUXURY_EASE }}
                className="rounded-3xl border border-theme-strong bg-theme-card p-5 sm:p-7 shadow-luxury flex flex-col justify-between gap-6"
              >
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                  <div className="w-24 h-30 sm:w-28 sm:h-34 arch-niche border border-theme-strong bottle-stage-bg p-2 pt-3 flex items-center justify-center shrink-0 overflow-hidden">
                    <SmartAssetImage
                      slotKey={getBottleSlotKey(club.bottleColor, theme)}
                      customAssets={customAssets}
                      alt={club.title}
                      className="w-full h-full object-contain object-center"
                      fallbackType={
                        club.bottleColor === 'beige' ? 'bottleBeige' : 'bottleBlack'
                      }
                      theme={theme}
                    />
                  </div>

                  <div className="space-y-2.5 text-center sm:text-start flex-1 min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-theme-gold">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{club.tag}</span>
                    </div>
                    <h3 className="font-serif-luxury text-2xl font-bold text-theme-primary">
                      {club.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                      {club.desc}
                    </p>
                    <ul className="space-y-1.5 pt-1 text-xs text-theme-secondary text-start">
                      {club.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Rich WhatsApp Green Button with Official WhatsApp Logo */}
                <a
                  href={club.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-5 rounded-2xl bg-[#1EA952] hover:bg-[#199347] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/20 transition-all hover:-translate-y-0.5 text-center"
                >
                  <WhatsAppIcon className="w-5 h-5 shrink-0" />
                  <span>{club.cta}</span>
                </a>
              </motion.article>
            ))}
          </div>

          {/* EXCLUSIVE DISCOUNTS & SECRET COUPONS MESSAGE BANNER */}
          <RevealSection className="rounded-3xl border border-theme-strong bg-theme-elevated p-5 sm:p-7 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 max-w-3xl">
                <div className="w-11 h-11 rounded-2xl border border-theme-strong bg-theme-badge text-theme-gold flex items-center justify-center shrink-0">
                  <TicketPercent className="w-5 h-5" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold text-theme-gold">
                    {translate(lang, 'waVipMessageTitle')}
                  </h3>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {translate(lang, 'waVipMessageBody')}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-theme flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-theme-primary">
              <span>{translate(lang, 'waVipPerk1')}</span>
              <span aria-hidden="true" className="text-theme-gold">·</span>
              <span>{translate(lang, 'waVipPerk2')}</span>
              <span aria-hidden="true" className="text-theme-gold">·</span>
              <span>{translate(lang, 'waVipPerk3')}</span>
              <span aria-hidden="true" className="text-theme-gold">·</span>
              <span>{translate(lang, 'waVipPerk4')}</span>
            </div>
          </RevealSection>
        </div>
      </div>
    </section>
  );
}
