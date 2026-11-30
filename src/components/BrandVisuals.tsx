import { useState } from 'react';
import {
  ASSET_PAIR_FALLBACK,
  DEFAULT_BRAND_ASSETS,
  OFFICIAL_MONOGRAM_URL,
} from '../data/products';
import type {
  AssetSlotKey,
  BottleColor,
  CustomAssetsMap,
  Theme,
} from '../types/store';

const LEGACY_BAKED_BOTTLE_URLS = new Set<string>([
  'https://i.ibb.co/YB5Lhgkz/16-png-7ce5c088-2-K.jpg',
  'https://i.ibb.co/jvbCRChQ/16-png-bbe0d23b-2-K.jpg',
  'https://i.ibb.co/gMMWvcMD/download.png',
  'https://i.ibb.co/zhQjCV29/download-1.png',
]);

function isLegacyBakedBottle(slotKey: AssetSlotKey, url?: string): boolean {
  return Boolean(url && slotKey.startsWith('bottle') && LEGACY_BAKED_BOTTLE_URLS.has(url));
}

export function resolveAssetSource(
  slotKey: AssetSlotKey,
  customAssets: CustomAssetsMap
): { src?: string; isCustom: boolean } {
  if (customAssets[slotKey] && !isLegacyBakedBottle(slotKey, customAssets[slotKey])) {
    return { src: customAssets[slotKey], isCustom: true };
  }
  const pairKey = ASSET_PAIR_FALLBACK[slotKey];
  if (pairKey && customAssets[pairKey] && !isLegacyBakedBottle(pairKey, customAssets[pairKey])) {
    return { src: customAssets[pairKey], isCustom: true };
  }
  if (DEFAULT_BRAND_ASSETS[slotKey]) {
    return { src: DEFAULT_BRAND_ASSETS[slotKey], isCustom: false };
  }
  return { src: undefined, isCustom: false };
}

export function MonogramSvg({ className = 'w-full h-full p-1.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="mhGoldMono"
          x1="0"
          y1="0"
          x2="100"
          y2="100"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F2D785" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9A7318" />
        </linearGradient>
      </defs>
      <rect
        x="38"
        y="14"
        width="24"
        height="8"
        rx="2"
        stroke="url(#mhGoldMono)"
        strokeWidth="2.5"
      />
      <rect
        x="30"
        y="24"
        width="40"
        height="58"
        rx="8"
        stroke="url(#mhGoldMono)"
        strokeWidth="2.5"
      />
      <path
        d="M16 32V76M84 32V76M16 54H30M70 54H84"
        stroke="url(#mhGoldMono)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M18 26L50 64L82 26"
        stroke="url(#mhGoldMono)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 67C50 67 45 74 45 77C45 79.8 47.2 82 50 82C52.8 82 55 79.8 55 77C55 74 50 67 50 67Z"
        fill="url(#mhGoldMono)"
      />
    </svg>
  );
}

export function FullArchLogoSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 260"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Maison Harmane Crest"
    >
      <defs>
        <linearGradient
          id="mhArchGold"
          x1="0"
          y1="0"
          x2="260"
          y2="260"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F4DB8D" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#987216" />
        </linearGradient>
      </defs>
      <path
        d="M52 175V120L66 112C64 78 88 46 130 22C172 46 196 78 194 112L208 120V175"
        stroke="url(#mhArchGold)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g transform="translate(80, 62)">
        <rect
          x="38"
          y="14"
          width="24"
          height="8"
          rx="2"
          stroke="url(#mhArchGold)"
          strokeWidth="2.5"
        />
        <rect
          x="30"
          y="24"
          width="40"
          height="58"
          rx="8"
          stroke="url(#mhArchGold)"
          strokeWidth="2.5"
        />
        <path
          d="M16 32V76M84 32V76M16 54H30M70 54H84"
          stroke="url(#mhArchGold)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M18 26L50 64L82 26"
          stroke="url(#mhArchGold)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M50 67C50 67 45 74 45 77C45 79.8 47.2 82 50 82C52.8 82 55 79.8 55 77C55 74 50 67 50 67Z"
          fill="url(#mhArchGold)"
        />
      </g>
      <text
        x="130"
        y="206"
        textAnchor="middle"
        fill="url(#mhArchGold)"
        fontFamily="Cormorant Garamond, serif"
        fontSize="23"
        fontWeight="700"
        letterSpacing="4"
      >
        MAISON HARMANE
      </text>
      <text
        x="130"
        y="228"
        textAnchor="middle"
        fill="#B89B54"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontSize="8.5"
        letterSpacing="2"
      >
        BORN IN MOROCCO · CRAFTED FOR THE WORLD
      </text>
    </svg>
  );
}

export function BottleFallbackSvg({
  bottleColor,
  theme,
  sizeLabel = '50 ml',
}: {
  bottleColor: BottleColor;
  theme: Theme;
  sizeLabel?: string;
}) {
  const isBlack = bottleColor === 'black';
  const labelBg = isBlack ? '#090909' : '#F4EAD7';
  const labelInk = isBlack ? '#DFC06A' : '#15120E';
  const frameBg = theme === 'dark' ? '#0D0B08' : '#EFE6D8';

  return (
    <svg
      viewBox="0 0 220 280"
      className="w-full h-full"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mhJuiceGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F6D365" />
          <stop offset="50%" stopColor="#D49B2A" />
          <stop offset="100%" stopColor="#8C5E10" />
        </linearGradient>
        <linearGradient id="mhCapGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9A721A" />
          <stop offset="50%" stopColor="#F4DA84" />
          <stop offset="100%" stopColor="#A1781D" />
        </linearGradient>
      </defs>
      <rect width="220" height="280" fill={frameBg} />
      <ellipse cx="110" cy="252" rx="64" ry="9" fill="rgba(0,0,0,0.3)" />
      <rect
        x="74"
        y="24"
        width="72"
        height="36"
        rx="8"
        fill="rgba(255,255,255,0.16)"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.5"
      />
      <rect x="98" y="30" width="24" height="30" rx="3" fill="url(#mhCapGold)" />
      <rect x="86" y="60" width="48" height="16" rx="3" fill="url(#mhCapGold)" />
      <rect x="52" y="76" width="116" height="14" rx="5" fill="url(#mhCapGold)" />
      <rect
        x="46"
        y="90"
        width="128"
        height="156"
        rx="14"
        fill="url(#mhJuiceGrad)"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="2"
      />
      <rect
        x="60"
        y="102"
        width="100"
        height="122"
        rx="3"
        fill={labelBg}
        stroke="#D4AF37"
        strokeWidth="1.3"
      />
      <text
        x="110"
        y="148"
        textAnchor="middle"
        fill={labelInk}
        fontFamily="Cormorant Garamond, serif"
        fontSize="18"
        fontWeight="700"
      >
        MH
      </text>
      <text
        x="110"
        y="174"
        textAnchor="middle"
        fill={labelInk}
        fontFamily="Cormorant Garamond, serif"
        fontSize="10.5"
        fontWeight="700"
        letterSpacing="1.2"
      >
        MAISON HARMANE
      </text>
      <text
        x="110"
        y="196"
        textAnchor="middle"
        fill={labelInk}
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontSize="6.8"
        opacity="0.85"
      >
        Extrait de Parfum
      </text>
      <text
        x="110"
        y="212"
        textAnchor="middle"
        fill={labelInk}
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontSize="7.5"
        fontWeight="600"
      >
        {sizeLabel}
      </text>
    </svg>
  );
}

export function LuxuryStudioStage({
  shelfHeightClass = 'h-[23%]',
}: {
  shelfHeightClass?: string;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className="absolute inset-0 mh-studio-backdrop pointer-events-none select-none"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 mh-studio-aura pointer-events-none select-none"
      />
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 ${shelfHeightClass} mh-studio-shelf pointer-events-none select-none`}
      />
    </>
  );
}

interface SmartAssetImageProps {
  slotKey: AssetSlotKey;
  customAssets: CustomAssetsMap;
  alt: string;
  className?: string;
  isLogo?: boolean;
  blendLogos?: boolean;
  eager?: boolean;
  fallbackType: 'monogram' | 'fullLogo' | 'bottleBlack' | 'bottleBeige' | 'hero';
  theme: Theme;
  sizeLabel?: string;
  noBackdrop?: boolean;
  bottlePaddingClass?: string;
}

export function SmartAssetImage({
  slotKey,
  customAssets,
  alt,
  className = 'w-full h-full object-cover',
  isLogo = false,
  blendLogos = false,
  eager = false,
  fallbackType,
  theme,
  sizeLabel,
  noBackdrop = false,
  bottlePaddingClass = 'px-[13%] pt-[9%] pb-[12%]',
}: SmartAssetImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const { src } = resolveAssetSource(slotKey, customAssets);
  const showImage = Boolean(src) && failedSrc !== src;
  const isLoaded = loadedSrc === src;
  const shouldLoadEager = eager || isLogo || fallbackType === 'hero';
  const blendClass =
    isLogo && blendLogos && src !== OFFICIAL_MONOGRAM_URL ? 'logo-blend-enabled' : '';

  const isBottleSlot =
    fallbackType === 'bottleBlack' || fallbackType === 'bottleBeige';

  if (showImage && src) {
    if (isBottleSlot) {
      const isCutoutBottle =
        src.includes('/assets/bottles/') ||
        /\.webp(\?|$)/i.test(src) ||
        /\.png(\?|$)/i.test(src);

      if (isCutoutBottle) {
        const bottleMotionClass = className
          .replace(/\bobject-cover\b/g, 'object-contain')
          .replace(/\bobject-center\b/g, 'object-bottom');

        return (
          <span className="relative block w-full h-full overflow-hidden">
            {!isLoaded && (
              <span
                aria-hidden="true"
                className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none z-10"
              />
            )}

            {/* Layer 1: 100% Fixed Architectural Luxury Studio Backdrop (Never Moves, Zero Seams) */}
            {!noBackdrop && <LuxuryStudioStage />}

            {/* Layer 2: Independent Transparent Bottle Cutout + Grounded Contact Shadow */}
            <span
              className={`relative z-[2] flex items-end justify-center w-full h-full ${
                noBackdrop ? '' : bottlePaddingClass
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full mh-bottle-shadow transition-all duration-500 group-hover:scale-90 group-hover:opacity-65 ${
                  noBackdrop
                    ? 'bottom-[1%] w-[76%] h-[8%]'
                    : 'bottom-[9%] w-[52%] h-[6.5%]'
                }`}
              />
              <img
                src={src}
                alt={alt}
                loading={shouldLoadEager ? 'eager' : 'lazy'}
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedSrc(src)}
                onError={() => setFailedSrc(src)}
                className={`relative z-[2] ${bottleMotionClass} object-contain object-bottom mh-bottle-cutout-img select-none transition-all duration-500 ${
                  isLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </span>
          </span>
        );
      }

      // Fallback for custom opaque JPG photos uploaded manually by the store owner
      return (
        <span className="relative block w-full h-full overflow-hidden">
          {!isLoaded && (
            <span
              aria-hidden="true"
              className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none z-10"
            />
          )}
          {!noBackdrop && <LuxuryStudioStage />}
          <img
            src={src}
            alt={alt}
            loading={shouldLoadEager ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoadedSrc(src)}
            onError={() => setFailedSrc(src)}
            className={`relative z-[1] ${className} transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </span>
      );
    }

    return (
      <span className="relative block w-full h-full">
        {!isLoaded && !isLogo && (
          <span
            aria-hidden="true"
            className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none"
          />
        )}
        <img
          src={src}
          alt={alt}
          loading={shouldLoadEager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={`${className} ${blendClass} transition-opacity duration-300 ${
            isLoaded || isLogo ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </span>
    );
  }

  if (fallbackType === 'monogram') {
    return <MonogramSvg />;
  }
  if (fallbackType === 'fullLogo') {
    return <FullArchLogoSvg />;
  }
  if (fallbackType === 'bottleBlack') {
    return <BottleFallbackSvg bottleColor="black" theme={theme} sizeLabel={sizeLabel} />;
  }
  if (fallbackType === 'bottleBeige') {
    return <BottleFallbackSvg bottleColor="beige" theme={theme} sizeLabel={sizeLabel} />;
  }

  return (
    <div
      className={`w-full h-full ${
        theme === 'dark'
          ? 'bg-gradient-to-br from-[#1b1409] via-[#0d0a06] to-[#050505]'
          : 'bg-gradient-to-br from-[#efe4d2] via-[#f7f1e8] to-[#fcf9f4]'
      }`}
    />
  );
}
