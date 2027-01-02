import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ASSET_PAIR_FALLBACK,
  DEFAULT_BRAND_ASSETS,
  OFFICIAL_MONOGRAM_URL,
  getBottleSlotKey,
  getPerfumeBySku,
  getPerfumeImageForTheme,
} from '../data/products';
import type {
  AssetSlotKey,
  BottleColor,
  CustomAssetsMap,
  Perfume,
  Theme,
} from '../types/store';
import {
  analyzeAndUnifyPerfumeImage,
  getCachedUnifiedPerfumeImage,
  getPerfumeImagesSyncVersion,
  isPerfumeImagesSynced,
  subscribePerfumeImagesSynced,
  type UnifiedPerfumeImageResult,
} from '../utils/perfumeImageStage';
import { withBuildVersion } from '../utils/assetVersion';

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

export function MaisonHarmaneWordmark({
  className = 'h-9 sm:h-11 w-auto',
  useGoldGradient = false,
  gradientId = 'mhWordmarkGold',
}: {
  className?: string;
  useGoldGradient?: boolean;
  gradientId?: string;
}) {
  const fill = useGoldGradient ? `url(#${gradientId})` : 'currentColor';
  return (
    <svg
      viewBox="0 0 276 76"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="MAISON HARMANE"
    >
      {useGoldGradient && (
        <defs>
          <linearGradient
            id={gradientId}
            x1="0"
            y1="0"
            x2="276"
            y2="76"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F6E098" />
            <stop offset="48%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#A67E1E" />
          </linearGradient>
        </defs>
      )}

      {/* LINE 1: M A I S O N (with subtle bottle-label descending flourish on N) */}
      <g fill={fill}>
        {/* M */}
        <path d="M58.4 4.0 H63.6 L70.1 18.6 L76.6 4.0 H81.6 V4.9 C80.2 5.0 79.7 5.5 79.9 7.1 L81.4 21.8 C81.6 23.0 82.0 23.3 83.2 23.4 V24.2 H76.2 V23.4 C77.5 23.3 77.9 22.9 77.8 21.6 L76.8 8.9 L70.2 23.6 H69.5 L62.9 8.9 L61.9 21.6 C61.8 22.9 62.2 23.3 63.5 23.4 V24.2 H57.8 V23.4 C59.0 23.3 59.5 22.9 59.7 21.7 L61.2 7.1 C61.4 5.5 60.8 5.0 58.4 4.9 Z" />
        {/* A */}
        <path
          fillRule="evenodd"
          d="M100.3 3.4 H101.2 L109.1 21.9 C109.6 23.1 110.1 23.4 111.3 23.4 V24.2 H104.2 V23.4 C105.5 23.4 105.9 23.0 105.5 21.8 L103.9 17.9 H96.7 L95.1 21.8 C94.6 23.0 95.0 23.4 96.4 23.4 V24.2 H90.7 V23.4 C91.8 23.4 92.4 23.0 92.9 21.9 Z M97.3 16.5 H103.3 L100.3 9.0 Z"
        />
        {/* I */}
        <path d="M120.2 4.0 H126.8 V4.8 C125.4 4.9 124.9 5.4 124.9 6.8 V21.4 C124.9 22.8 125.4 23.3 126.8 23.4 V24.2 H120.2 V23.4 C121.6 23.3 122.1 22.8 122.1 21.4 V6.8 C122.1 5.4 121.6 4.9 120.2 4.8 Z" />
        {/* S */}
        <path d="M142.3 3.6 C144.8 3.6 146.7 4.2 148.0 4.8 L147.6 8.4 H146.8 C146.2 6.2 144.7 4.9 142.3 4.9 C140.1 4.9 138.8 6.1 138.8 7.9 C138.8 9.8 140.2 10.9 143.1 12.1 C146.8 13.6 149.1 15.2 149.1 18.6 C149.1 22.2 146.1 24.6 141.7 24.6 C139.2 24.6 137.0 23.9 135.7 23.1 L136.3 19.0 H137.1 C137.7 21.6 139.5 23.2 142.0 23.2 C144.6 23.2 146.2 21.8 146.2 19.7 C146.2 17.6 144.8 16.4 141.6 15.1 C138.2 13.7 136.1 12.1 136.1 9.0 C136.1 5.7 138.7 3.6 142.3 3.6 Z" />
        {/* O */}
        <path
          fillRule="evenodd"
          d="M169.5 3.6 C175.6 3.6 180.1 8.0 180.1 14.1 C180.1 20.2 175.6 24.6 169.5 24.6 C163.4 24.6 158.9 20.2 158.9 14.1 C158.9 8.0 163.4 3.6 169.5 3.6 Z M169.5 5.0 C165.1 5.0 162.1 8.8 162.1 14.1 C162.1 19.4 165.1 23.2 169.5 23.2 C173.9 23.2 176.9 19.4 176.9 14.1 C176.9 8.8 173.9 5.0 169.5 5.0 Z"
        />
        {/* N (with delicate right-descending calligraphic swash tail) */}
        <path d="M189.0 4.0 H194.2 L207.8 20.1 V6.8 C207.8 5.4 207.3 4.9 205.8 4.8 V4.0 H211.6 V4.8 C210.2 4.9 209.6 5.4 209.6 6.8 V22.1 C211.5 24.1 214.4 25.9 218.8 26.7 C219.2 26.8 219.2 27.3 218.7 27.4 C213.7 27.9 209.9 26.2 206.9 22.8 L193.9 7.6 V21.4 C193.9 22.8 194.5 23.3 195.9 23.4 V24.2 H190.1 V23.4 C191.5 23.3 192.1 22.8 192.1 21.4 V6.7 C192.1 5.4 191.4 4.9 189.0 4.8 Z" />
      </g>

      {/* LINE 2: H A R M A N E (matching perfume label: sweeping descending swashes on R and N) */}
      <g fill={fill}>
        {/* H */}
        <path d="M13.6 33.0 H21.6 V34.0 C19.9 34.1 19.3 34.7 19.3 36.4 V45.4 H32.7 V36.4 C32.7 34.7 32.1 34.1 30.4 34.0 V33.0 H38.4 V34.0 C36.7 34.1 36.1 34.7 36.1 36.4 V56.6 C36.1 58.3 36.7 58.9 38.4 59.0 V60.0 H30.4 V59.0 C32.1 58.9 32.7 58.3 32.7 56.6 V47.2 H19.3 V56.6 C19.3 58.3 19.9 58.9 21.6 59.0 V60.0 H13.6 V59.0 C15.3 58.9 15.9 58.3 15.9 56.6 V36.4 C15.9 34.7 15.3 34.1 13.6 34.0 Z" />

        {/* A */}
        <path
          fillRule="evenodd"
          d="M60.8 32.3 H62.0 L72.4 56.8 C73.0 58.4 73.7 58.9 75.3 59.0 V60.0 H66.1 V59.0 C67.9 58.9 68.4 58.3 67.8 56.7 L65.6 51.4 H56.0 L53.8 56.7 C53.2 58.3 53.8 58.9 55.6 59.0 V60.0 H48.2 V59.0 C49.7 58.9 50.4 58.4 51.0 56.8 Z M56.8 49.6 H64.8 L60.8 39.5 Z"
        />

        {/* R (with signature sweeping descending calligraphic tail below baseline) */}
        <path
          fillRule="evenodd"
          d="M84.8 33.0 H98.4 C104.8 33.0 108.4 35.8 108.4 40.3 C108.4 44.2 105.6 46.8 101.2 47.6 C103.0 49.4 105.1 52.7 107.8 56.8 C111.7 62.7 115.6 67.4 123.6 69.8 C124.2 70.0 124.1 70.7 123.4 70.9 C117.1 72.1 111.8 70.1 107.4 64.9 C104.2 61.1 101.5 55.8 97.4 49.5 C96.7 48.5 96.0 48.2 94.4 48.2 H90.7 V56.6 C90.7 58.3 91.3 58.9 93.1 59.0 V60.0 H84.8 V59.0 C86.6 58.9 87.2 58.3 87.2 56.6 V36.4 C87.2 34.7 86.6 34.1 84.8 34.0 Z M90.7 34.7 V46.6 H96.9 C101.8 46.6 104.6 44.3 104.6 40.6 C104.6 36.8 101.8 34.7 97.1 34.7 Z"
        />

        {/* M */}
        <path d="M120.8 33.0 H127.6 L136.5 52.8 L145.4 33.0 H152.1 V34.0 C150.2 34.1 149.6 34.8 149.9 36.9 L151.9 56.7 C152.1 58.3 152.7 58.9 154.3 59.0 V60.0 H145.1 V59.0 C146.8 58.9 147.4 58.3 147.2 56.6 L145.9 39.4 L136.8 59.4 H135.8 L126.7 39.4 L125.4 56.6 C125.2 58.3 125.8 58.9 127.5 59.0 V60.0 H120.1 V59.0 C121.6 58.9 122.3 58.3 122.5 56.7 L124.5 36.9 C124.8 34.8 124.1 34.1 120.8 34.0 Z" />

        {/* A */}
        <path
          fillRule="evenodd"
          d="M175.8 32.3 H177.0 L187.4 56.8 C188.0 58.4 188.7 58.9 190.3 59.0 V60.0 H181.1 V59.0 C182.9 58.9 183.4 58.3 182.8 56.7 L180.6 51.4 H171.0 L168.8 56.7 C168.2 58.3 168.8 58.9 170.6 59.0 V60.0 H163.2 V59.0 C164.7 58.9 165.4 58.4 166.0 56.8 Z M171.8 49.6 H179.8 L175.8 39.5 Z"
        />

        {/* N (with signature flared entry serif & sweeping descending calligraphic tail beneath E) */}
        <path d="M197.4 33.4 C199.4 32.7 201.9 32.5 204.7 33.0 L223.4 54.4 V36.4 C223.4 34.7 222.8 34.1 221.0 34.0 V33.0 H228.4 V34.0 C226.6 34.1 225.9 34.7 225.9 36.4 V57.3 C229.6 61.9 233.6 67.6 246.2 70.1 C246.9 70.3 246.8 71.0 246.1 71.2 C236.8 73.0 229.8 70.1 224.2 63.4 L204.8 40.3 V56.6 C204.8 58.3 205.5 58.9 207.3 59.0 V60.0 H199.8 V59.0 C201.6 58.9 202.3 58.3 202.3 56.6 V36.6 C202.3 35.1 201.2 34.2 197.6 34.2 C197.0 34.2 196.9 33.6 197.4 33.4 Z" />

        {/* E */}
        <path d="M239.2 33.0 H261.2 L261.7 38.0 H260.7 C260.1 35.7 259.2 34.8 256.3 34.8 H245.1 V45.4 H254.6 C256.8 45.4 257.4 44.8 257.9 43.2 H258.8 V49.4 H257.9 C257.4 47.8 256.8 47.2 254.6 47.2 H245.1 V58.2 H256.7 C259.6 58.2 260.8 57.1 261.6 54.6 H262.6 L261.9 60.0 H239.2 V59.0 C241.0 58.9 241.6 58.3 241.6 56.6 V36.4 C241.6 34.7 241.0 34.1 239.2 34.0 Z" />
      </g>
    </svg>
  );
}

export function FullArchLogoSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 270"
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
          y2="270"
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
      <g transform="translate(26, 178) scale(0.755)" fill="url(#mhArchGold)">
        <path d="M58.4 4.0 H63.6 L70.1 18.6 L76.6 4.0 H81.6 V4.9 C80.2 5.0 79.7 5.5 79.9 7.1 L81.4 21.8 C81.6 23.0 82.0 23.3 83.2 23.4 V24.2 H76.2 V23.4 C77.5 23.3 77.9 22.9 77.8 21.6 L76.8 8.9 L70.2 23.6 H69.5 L62.9 8.9 L61.9 21.6 C61.8 22.9 62.2 23.3 63.5 23.4 V24.2 H57.8 V23.4 C59.0 23.3 59.5 22.9 59.7 21.7 L61.2 7.1 C61.4 5.5 60.8 5.0 58.4 4.9 Z" />
        <path
          fillRule="evenodd"
          d="M100.3 3.4 H101.2 L109.1 21.9 C109.6 23.1 110.1 23.4 111.3 23.4 V24.2 H104.2 V23.4 C105.5 23.4 105.9 23.0 105.5 21.8 L103.9 17.9 H96.7 L95.1 21.8 C94.6 23.0 95.0 23.4 96.4 23.4 V24.2 H90.7 V23.4 C91.8 23.4 92.4 23.0 92.9 21.9 Z M97.3 16.5 H103.3 L100.3 9.0 Z"
        />
        <path d="M120.2 4.0 H126.8 V4.8 C125.4 4.9 124.9 5.4 124.9 6.8 V21.4 C124.9 22.8 125.4 23.3 126.8 23.4 V24.2 H120.2 V23.4 C121.6 23.3 122.1 22.8 122.1 21.4 V6.8 C122.1 5.4 121.6 4.9 120.2 4.8 Z" />
        <path d="M142.3 3.6 C144.8 3.6 146.7 4.2 148.0 4.8 L147.6 8.4 H146.8 C146.2 6.2 144.7 4.9 142.3 4.9 C140.1 4.9 138.8 6.1 138.8 7.9 C138.8 9.8 140.2 10.9 143.1 12.1 C146.8 13.6 149.1 15.2 149.1 18.6 C149.1 22.2 146.1 24.6 141.7 24.6 C139.2 24.6 137.0 23.9 135.7 23.1 L136.3 19.0 H137.1 C137.7 21.6 139.5 23.2 142.0 23.2 C144.6 23.2 146.2 21.8 146.2 19.7 C146.2 17.6 144.8 16.4 141.6 15.1 C138.2 13.7 136.1 12.1 136.1 9.0 C136.1 5.7 138.7 3.6 142.3 3.6 Z" />
        <path
          fillRule="evenodd"
          d="M169.5 3.6 C175.6 3.6 180.1 8.0 180.1 14.1 C180.1 20.2 175.6 24.6 169.5 24.6 C163.4 24.6 158.9 20.2 158.9 14.1 C158.9 8.0 163.4 3.6 169.5 3.6 Z M169.5 5.0 C165.1 5.0 162.1 8.8 162.1 14.1 C162.1 19.4 165.1 23.2 169.5 23.2 C173.9 23.2 176.9 19.4 176.9 14.1 C176.9 8.8 173.9 5.0 169.5 5.0 Z"
        />
        <path d="M189.0 4.0 H194.2 L207.8 20.1 V6.8 C207.8 5.4 207.3 4.9 205.8 4.8 V4.0 H211.6 V4.8 C210.2 4.9 209.6 5.4 209.6 6.8 V22.1 C211.5 24.1 214.4 25.9 218.8 26.7 C219.2 26.8 219.2 27.3 218.7 27.4 C213.7 27.9 209.9 26.2 206.9 22.8 L193.9 7.6 V21.4 C193.9 22.8 194.5 23.3 195.9 23.4 V24.2 H190.1 V23.4 C191.5 23.3 192.1 22.8 192.1 21.4 V6.7 C192.1 5.4 191.4 4.9 189.0 4.8 Z" />
        <path d="M13.6 33.0 H21.6 V34.0 C19.9 34.1 19.3 34.7 19.3 36.4 V45.4 H32.7 V36.4 C32.7 34.7 32.1 34.1 30.4 34.0 V33.0 H38.4 V34.0 C36.7 34.1 36.1 34.7 36.1 36.4 V56.6 C36.1 58.3 36.7 58.9 38.4 59.0 V60.0 H30.4 V59.0 C32.1 58.9 32.7 58.3 32.7 56.6 V47.2 H19.3 V56.6 C19.3 58.3 19.9 58.9 21.6 59.0 V60.0 H13.6 V59.0 C15.3 58.9 15.9 58.3 15.9 56.6 V36.4 C15.9 34.7 15.3 34.1 13.6 34.0 Z" />
        <path
          fillRule="evenodd"
          d="M60.8 32.3 H62.0 L72.4 56.8 C73.0 58.4 73.7 58.9 75.3 59.0 V60.0 H66.1 V59.0 C67.9 58.9 68.4 58.3 67.8 56.7 L65.6 51.4 H56.0 L53.8 56.7 C53.2 58.3 53.8 58.9 55.6 59.0 V60.0 H48.2 V59.0 C49.7 58.9 50.4 58.4 51.0 56.8 Z M56.8 49.6 H64.8 L60.8 39.5 Z"
        />
        <path
          fillRule="evenodd"
          d="M84.8 33.0 H98.4 C104.8 33.0 108.4 35.8 108.4 40.3 C108.4 44.2 105.6 46.8 101.2 47.6 C103.0 49.4 105.1 52.7 107.8 56.8 C111.7 62.7 115.6 67.4 123.6 69.8 C124.2 70.0 124.1 70.7 123.4 70.9 C117.1 72.1 111.8 70.1 107.4 64.9 C104.2 61.1 101.5 55.8 97.4 49.5 C96.7 48.5 96.0 48.2 94.4 48.2 H90.7 V56.6 C90.7 58.3 91.3 58.9 93.1 59.0 V60.0 H84.8 V59.0 C86.6 58.9 87.2 58.3 87.2 56.6 V36.4 C87.2 34.7 86.6 34.1 84.8 34.0 Z M90.7 34.7 V46.6 H96.9 C101.8 46.6 104.6 44.3 104.6 40.6 C104.6 36.8 101.8 34.7 97.1 34.7 Z"
        />
        <path d="M120.8 33.0 H127.6 L136.5 52.8 L145.4 33.0 H152.1 V34.0 C150.2 34.1 149.6 34.8 149.9 36.9 L151.9 56.7 C152.1 58.3 152.7 58.9 154.3 59.0 V60.0 H145.1 V59.0 C146.8 58.9 147.4 58.3 147.2 56.6 L145.9 39.4 L136.8 59.4 H135.8 L126.7 39.4 L125.4 56.6 C125.2 58.3 125.8 58.9 127.5 59.0 V60.0 H120.1 V59.0 C121.6 58.9 122.3 58.3 122.5 56.7 L124.5 36.9 C124.8 34.8 124.1 34.1 120.8 34.0 Z" />
        <path
          fillRule="evenodd"
          d="M175.8 32.3 H177.0 L187.4 56.8 C188.0 58.4 188.7 58.9 190.3 59.0 V60.0 H181.1 V59.0 C182.9 58.9 183.4 58.3 182.8 56.7 L180.6 51.4 H171.0 L168.8 56.7 C168.2 58.3 168.8 58.9 170.6 59.0 V60.0 H163.2 V59.0 C164.7 58.9 165.4 58.4 166.0 56.8 Z M171.8 49.6 H179.8 L175.8 39.5 Z"
        />
        <path d="M197.4 33.4 C199.4 32.7 201.9 32.5 204.7 33.0 L223.4 54.4 V36.4 C223.4 34.7 222.8 34.1 221.0 34.0 V33.0 H228.4 V34.0 C226.6 34.1 225.9 34.7 225.9 36.4 V57.3 C229.6 61.9 233.6 67.6 246.2 70.1 C246.9 70.3 246.8 71.0 246.1 71.2 C236.8 73.0 229.8 70.1 224.2 63.4 L204.8 40.3 V56.6 C204.8 58.3 205.5 58.9 207.3 59.0 V60.0 H199.8 V59.0 C201.6 58.9 202.3 58.3 202.3 56.6 V36.6 C202.3 35.1 201.2 34.2 197.6 34.2 C197.0 34.2 196.9 33.6 197.4 33.4 Z" />
        <path d="M239.2 33.0 H261.2 L261.7 38.0 H260.7 C260.1 35.7 259.2 34.8 256.3 34.8 H245.1 V45.4 H254.6 C256.8 45.4 257.4 44.8 257.9 43.2 H258.8 V49.4 H257.9 C257.4 47.8 256.8 47.2 254.6 47.2 H245.1 V58.2 H256.7 C259.6 58.2 260.8 57.1 261.6 54.6 H262.6 L261.9 60.0 H239.2 V59.0 C241.0 58.9 241.6 58.3 241.6 56.6 V36.4 C241.6 34.7 241.0 34.1 239.2 34.0 Z" />
      </g>
      <text
        x="130"
        y="251"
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

function useUnifiedBottleImage(src?: string, skipAnalysis = false): {
  result: UnifiedPerfumeImageResult | null;
  analyzing: boolean;
} {
  const [resolved, setResolved] = useState<{
    key: string;
    value: UnifiedPerfumeImageResult;
  } | null>(() => {
    if (!src || skipAnalysis) return null;
    const cached = getCachedUnifiedPerfumeImage(src);
    return cached ? { key: src, value: cached } : null;
  });

  useEffect(() => {
    if (!src || skipAnalysis) return;
    const cached = getCachedUnifiedPerfumeImage(src);
    if (cached) {
      setResolved({ key: src, value: cached });
      return;
    }
    let cancelled = false;
    analyzeAndUnifyPerfumeImage(src).then((value) => {
      if (!cancelled) {
        setResolved({ key: src, value });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src, skipAnalysis]);

  if (!src) return { result: null, analyzing: false };
  if (skipAnalysis) {
    return { result: { mode: 'transparent', src }, analyzing: false };
  }
  const syncCached = getCachedUnifiedPerfumeImage(src);
  if (syncCached) {
    return { result: syncCached, analyzing: false };
  }
  if (resolved && resolved.key === src) {
    return { result: resolved.value, analyzing: false };
  }
  return { result: null, analyzing: true };
}

interface UnifiedBottleStageRenderProps {
  src: string;
  originalSrc: string;
  frontBottleSrc?: string;
  mode: UnifiedPerfumeImageResult['mode'] | null;
  analyzing: boolean;
  alt: string;
  title?: string;
  className: string;
  customClassName?: string;
  noBackdrop: boolean;
  padWhenNoBackdrop: boolean;
  bottlePaddingClass: string;
  shelfHeightClass?: string;
  shadowClassName?: string;
  eager: boolean;
  onError: () => void;
}

function stripHoverTransformClasses(cls: string): string {
  return cls
    .replace(/\b(?:group-hover|hover):[^\s]+/g, '')
    .replace(/\bmh-arch-cinema\b/g, '')
    .replace(/\bobject-cover\b/g, 'object-contain')
    .replace(/\bobject-center\b/g, 'object-bottom')
    .replace(/\s+/g, ' ')
    .trim();
}

function widenHorizontalPaddingForDuo(paddingClass: string): string {
  const withoutHorizontal = paddingClass
    .replace(/\b(?:px|pl|pr|ps|pe)-\[[^\]]+\]/g, '')
    .replace(/\b(?:px|pl|pr|ps|pe)-\d+(?:\.\d+)?\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return `px-[3.5%] ${withoutHorizontal}`.trim();
}

function UnifiedBottleStageView({
  src,
  originalSrc,
  frontBottleSrc,
  mode,
  analyzing,
  alt,
  title,
  className,
  customClassName,
  noBackdrop,
  padWhenNoBackdrop,
  bottlePaddingClass,
  shelfHeightClass,
  shadowClassName,
  eager,
  onError,
}: UnifiedBottleStageRenderProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [frontLoadedSrc, setFrontLoadedSrc] = useState<string | null>(null);
  const [touchActive, setTouchActive] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const frontImgRef = useRef<HTMLImageElement | null>(null);
  const touchTimerRef = useRef<number | null>(null);

  const displaySrc = withBuildVersion(src);
  const displayOriginalSrc = withBuildVersion(originalSrc);
  const displayFrontSrc = withBuildVersion(frontBottleSrc);

  const isLoaded = Boolean(displaySrc && loadedSrc === displaySrc);
  const isFrontLoaded = Boolean(displayFrontSrc && frontLoadedSrc === displayFrontSrc);

  useEffect(() => {
    const img = imgRef.current;
    if (displaySrc && img && img.complete && img.naturalWidth > 0) {
      setLoadedSrc(displaySrc);
    }
  }, [displaySrc]);

  useEffect(() => {
    const fImg = frontImgRef.current;
    if (displayFrontSrc && fImg && fImg.complete && fImg.naturalWidth > 0) {
      setFrontLoadedSrc(displayFrontSrc);
    }
  }, [displayFrontSrc]);

  useEffect(() => {
    return () => {
      if (touchTimerRef.current !== null) {
        window.clearTimeout(touchTimerRef.current);
      }
    };
  }, []);

  const handleTouchStart = () => {
    if (touchTimerRef.current !== null) {
      window.clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
    setTouchActive(true);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current !== null) {
      window.clearTimeout(touchTimerRef.current);
    }
    touchTimerRef.current = window.setTimeout(() => {
      setTouchActive(false);
      touchTimerRef.current = null;
    }, 650);
  };

  if (analyzing || !mode) {
    return (
      <span className="mh-bottle-stage relative block w-full h-full overflow-hidden">
        {!noBackdrop && <LuxuryStudioStage shelfHeightClass={shelfHeightClass} />}
        <span
          aria-hidden="true"
          className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none z-10"
        />
      </span>
    );
  }

  // Two-Layer Luxury Depth Mode:
  // Uses full arch width (minimal horizontal inset) so BOTH bottles appear generous and crisp:
  // Back reference bottle stands FIXED on the right-back plane (clearly readable yet smaller),
  // while Maison Harmane's official bottle dominates the LEFT-FRONT plane (larger & prominent)
  // and is the ONLY layer that boldly enlarges & approaches on hover or finger touch.
  if (mode === 'transparent' && frontBottleSrc) {
    const shouldPad = !noBackdrop || padWhenNoBackdrop;
    const duoPaddingClass = shouldPad
      ? widenHorizontalPaddingForDuo(bottlePaddingClass)
      : '';

    return (
      <span
        data-touch-active={touchActive ? 'true' : undefined}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className="mh-bottle-stage relative block w-full h-full overflow-hidden"
      >
        {!isLoaded && !isFrontLoaded && (
          <span
            aria-hidden="true"
            className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none z-10"
          />
        )}

        {/* Layer 1: 100% Fixed Architectural Luxury Studio Backdrop (Light / Dark independently) */}
        {!noBackdrop && <LuxuryStudioStage shelfHeightClass={shelfHeightClass} />}

        {/* Stage Coordinate Box (full usable width while preserving vertical clearance for card labels) */}
        <span
          className={`relative z-[2] block w-full h-full ${duoPaddingClass}`}
        >
          <span className="relative block w-full h-full">
            {/* Layer 2: Fixed Smaller Back Reference Bottle (Right-Back plane — NEVER moves) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[74%] -translate-x-1/2 bottom-[5.5%] w-[38%] h-[5%] rounded-full mh-bottle-shadow opacity-72 z-[1]"
            />
            <span className="pointer-events-none absolute right-[1%] bottom-[7%] w-[48%] h-[74%] flex items-end justify-center z-[1]">
              <img
                key={displaySrc}
                ref={imgRef}
                src={displaySrc}
                alt={alt}
                title={title}
                loading={eager ? 'eager' : 'lazy'}
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedSrc(displaySrc)}
                onError={onError}
                className={`w-full h-full object-contain object-bottom mh-back-bottle-img select-none transition-opacity duration-500 ${
                  isLoaded ? 'opacity-94' : 'opacity-0'
                }`}
              />
            </span>

            {/* Layer 3: Prominent Foreground Maison Harmane Bottle (Left-Front plane — ONLY layer that enlarges & approaches) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[35%] bottom-[-3%] w-[56%] h-[7.5%] rounded-full mh-bottle-shadow mh-front-bottle-shadow z-[2]"
            />
            <span className="absolute left-[1%] bottom-[-2%] w-[68%] h-[96%] flex items-end justify-center z-[3]">
              <img
                key={displayFrontSrc}
                ref={frontImgRef}
                src={displayFrontSrc}
                alt={alt}
                title={title}
                loading={eager ? 'eager' : 'lazy'}
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => setFrontLoadedSrc(displayFrontSrc ?? null)}
                className={`w-full h-full object-contain object-bottom mh-bottle-cutout-img mh-front-bottle-motion mh-front-bottle-duo select-none ${
                  isFrontLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </span>
          </span>
        </span>
      </span>
    );
  }

  // Single Transparent Cutout Mode (default Maison Harmane bottle standing centered on the fixed stage)
  if (mode === 'transparent') {
    const rawMotionClass = customClassName ?? className;
    const cleanBottleClass = stripHoverTransformClasses(rawMotionClass);
    const shouldPad = !noBackdrop || padWhenNoBackdrop;

    return (
      <span
        data-touch-active={touchActive ? 'true' : undefined}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className="mh-bottle-stage relative block w-full h-full overflow-hidden"
      >
        {!isLoaded && (
          <span
            aria-hidden="true"
            className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none z-10"
          />
        )}

        {/* Layer 1: 100% Fixed Architectural Luxury Studio Backdrop (Never Moves, Zero Seams) */}
        {!noBackdrop && <LuxuryStudioStage shelfHeightClass={shelfHeightClass} />}

        {/* Layer 2: Independent Transparent Maison Harmane Bottle + Reactive Ground Shadow */}
        <span
          className={`relative z-[2] flex items-end justify-center w-full h-full ${
            shouldPad ? bottlePaddingClass : ''
          }`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 rounded-full mh-bottle-shadow mh-front-bottle-shadow ${
              shadowClassName
                ? shadowClassName
                : shouldPad
                  ? 'bottom-[9%] w-[52%] h-[6.5%]'
                  : 'bottom-[1%] w-[76%] h-[8%]'
            }`}
          />
          <img
            key={displaySrc}
            ref={imgRef}
            src={displaySrc}
            alt={alt}
            title={title}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoadedSrc(displaySrc)}
            onError={onError}
            className={`relative z-[2] ${cleanBottleClass} object-contain object-bottom mh-bottle-cutout-img mh-front-bottle-motion mh-front-bottle-single select-none ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </span>
      </span>
    );
  }

  // Full studio perfume photo (e.g., Harmane Bleu style dark/light studio shots):
  // Displayed razor-sharp edge-to-edge with silky cinematic hover/touch zoom and golden glass sheen.
  const photoBaseClass = stripHoverTransformClasses(className)
    .replace(/\bobject-contain\b/g, 'object-cover')
    .replace(/\bobject-bottom\b/g, 'object-center');

  return (
    <span
      data-touch-active={touchActive ? 'true' : undefined}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="mh-bottle-stage relative block w-full h-full overflow-hidden"
    >
      {!isLoaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none z-10"
        />
      )}
      {!noBackdrop && <LuxuryStudioStage shelfHeightClass={shelfHeightClass} />}
      <img
        key={displayOriginalSrc}
        ref={imgRef}
        src={displayOriginalSrc}
        alt={alt}
        title={title}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoadedSrc(displayOriginalSrc)}
        onError={onError}
        className={`relative z-[1] ${photoBaseClass} object-cover object-center mh-photo-stage-img mh-photo-cinema-motion select-none ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] mh-photo-stage-vignette"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] mh-photo-gold-sheen"
      />
    </span>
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
  padWhenNoBackdrop?: boolean;
  bottlePaddingClass?: string;
  shelfHeightClass?: string;
  shadowClassName?: string;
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
  padWhenNoBackdrop = false,
  bottlePaddingClass = 'px-[13%] pt-[9%] pb-[12%]',
  shelfHeightClass,
  shadowClassName,
}: SmartAssetImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const resolved = resolveAssetSource(slotKey, customAssets);
  const defaultSrc = DEFAULT_BRAND_ASSETS[slotKey];
  const src =
    resolved.src && failedSrc === resolved.src && resolved.isCustom && defaultSrc && defaultSrc !== resolved.src
      ? defaultSrc
      : resolved.src;
  const displaySrc = withBuildVersion(src);
  const showImage = Boolean(src) && failedSrc !== src;
  const isLoaded = Boolean(displaySrc && loadedSrc === displaySrc);
  const shouldLoadEager = eager || isLogo || fallbackType === 'hero';
  const blendClass =
    isLogo && blendLogos && src !== OFFICIAL_MONOGRAM_URL ? 'logo-blend-enabled' : '';

  const isBottleSlot =
    fallbackType === 'bottleBlack' || fallbackType === 'bottleBeige';
  const isBuiltInCutout = Boolean(src && src.includes('/assets/bottles/'));

  const unifiedBottle = useUnifiedBottleImage(
    showImage && isBottleSlot ? src : undefined,
    isBuiltInCutout
  );

  useEffect(() => {
    const img = imgRef.current;
    if (displaySrc && img && img.complete && img.naturalWidth > 0) {
      setLoadedSrc(displaySrc);
    }
  }, [displaySrc]);

  if (showImage && src) {
    if (isBottleSlot) {
      return (
        <UnifiedBottleStageView
          src={unifiedBottle.result?.src ?? src}
          originalSrc={src}
          mode={unifiedBottle.result?.mode ?? null}
          analyzing={unifiedBottle.analyzing}
          alt={alt}
          className={className}
          noBackdrop={noBackdrop}
          padWhenNoBackdrop={padWhenNoBackdrop}
          bottlePaddingClass={bottlePaddingClass}
          shelfHeightClass={shelfHeightClass}
          shadowClassName={shadowClassName}
          eager={shouldLoadEager}
          onError={() => setFailedSrc(src)}
        />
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
          key={displaySrc}
          ref={imgRef}
          src={displaySrc}
          alt={alt}
          loading={shouldLoadEager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(displaySrc ?? null)}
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

interface PerfumeImageProps {
  perfume?: Perfume | null;
  bottleColor?: BottleColor;
  theme: Theme;
  customAssets: CustomAssetsMap;
  alt: string;
  title?: string;
  className?: string;
  customClassName?: string;
  noBackdrop?: boolean;
  padWhenNoBackdrop?: boolean;
  eager?: boolean;
  sizeLabel?: string;
  bottlePaddingClass?: string;
  shelfHeightClass?: string;
  shadowClassName?: string;
}

export function PerfumeImage({
  perfume,
  bottleColor,
  theme,
  customAssets,
  alt,
  title,
  className = 'w-full h-full object-contain object-bottom',
  customClassName,
  noBackdrop = false,
  padWhenNoBackdrop = false,
  eager = false,
  sizeLabel,
  bottlePaddingClass = 'px-[13%] pt-[9%] pb-[12%]',
  shelfHeightClass,
  shadowClassName,
}: PerfumeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const perfumesSynced = useSyncExternalStore(
    subscribePerfumeImagesSynced,
    isPerfumeImagesSynced,
    () => true
  );
  // Subscribe to every live catalog image sync version so even cached perfume refs update immediately
  useSyncExternalStore(
    subscribePerfumeImagesSynced,
    getPerfumeImagesSyncVersion,
    () => 0
  );
  const livePerfume = (perfume?.sku ? getPerfumeBySku(perfume.sku) : undefined) ?? perfume;
  const resolvedBottleColor: BottleColor = bottleColor ?? livePerfume?.defaultBottle ?? 'black';
  const themedSrc =
    getPerfumeImageForTheme(livePerfume, theme) ||
    getPerfumeImageForTheme(perfume, theme);
  const canUseCustom = Boolean(themedSrc) && failedSrc !== themedSrc;

  // Official Maison Harmane foreground cutout (Black or Beige, respecting Light & Dark theme slots)
  const frontSlotKey = getBottleSlotKey(resolvedBottleColor, theme);
  const resolvedFront = resolveAssetSource(frontSlotKey, customAssets);
  const rawFrontBottleSrc =
    resolvedFront.src ||
    DEFAULT_BRAND_ASSETS[frontSlotKey] ||
    (resolvedBottleColor === 'beige'
      ? '/assets/bottles/bottle-beige-cutout.webp'
      : '/assets/bottles/bottle-black-cutout.webp');
  const isFrontBuiltIn = Boolean(rawFrontBottleSrc && rawFrontBottleSrc.includes('/assets/bottles/'));

  const unifiedCustom = useUnifiedBottleImage(canUseCustom ? themedSrc : undefined, false);
  const needsFrontCutout = canUseCustom && unifiedCustom.result?.mode === 'transparent';
  const unifiedFront = useUnifiedBottleImage(
    needsFrontCutout ? rawFrontBottleSrc : undefined,
    isFrontBuiltIn
  );

  if (canUseCustom && themedSrc) {
    const trimmedFrontSrc = unifiedFront.result?.src ?? rawFrontBottleSrc;
    return (
      <UnifiedBottleStageView
        src={unifiedCustom.result?.src ?? themedSrc}
        originalSrc={themedSrc}
        frontBottleSrc={trimmedFrontSrc}
        mode={unifiedCustom.result?.mode ?? null}
        analyzing={unifiedCustom.analyzing || (needsFrontCutout && unifiedFront.analyzing)}
        alt={alt}
        title={title}
        className={className}
        customClassName={customClassName}
        noBackdrop={noBackdrop}
        padWhenNoBackdrop={padWhenNoBackdrop}
        bottlePaddingClass={bottlePaddingClass}
        shelfHeightClass={shelfHeightClass}
        shadowClassName={shadowClassName}
        eager={eager}
        onError={() => setFailedSrc(themedSrc)}
      />
    );
  }

  // Prevent default black/beige bottle from flashing before live Firestore or cached perfume images hydrate
  if (perfume && !perfumesSynced) {
    return (
      <span className="mh-bottle-stage relative block w-full h-full overflow-hidden">
        {!noBackdrop && <LuxuryStudioStage shelfHeightClass={shelfHeightClass} />}
        <span
          aria-hidden="true"
          className="absolute inset-0 mh-gold-skeleton rounded-[inherit] pointer-events-none z-10"
        />
      </span>
    );
  }

  return (
    <SmartAssetImage
      slotKey={frontSlotKey}
      customAssets={customAssets}
      alt={alt}
      noBackdrop={noBackdrop}
      padWhenNoBackdrop={padWhenNoBackdrop}
      eager={eager}
      className={className}
      fallbackType={resolvedBottleColor === 'beige' ? 'bottleBeige' : 'bottleBlack'}
      theme={theme}
      sizeLabel={sizeLabel}
      bottlePaddingClass={bottlePaddingClass}
      shelfHeightClass={shelfHeightClass}
      shadowClassName={shadowClassName}
    />
  );
}

