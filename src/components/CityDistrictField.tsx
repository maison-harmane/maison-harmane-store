import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search, X } from 'lucide-react';
import {
  MOROCCO_LOCATIONS,
  findMoroccanCityLocation,
  normalizeLocationQuery,
  searchMoroccanCities,
} from '../data/moroccoLocations';
import { translate } from '../data/translations';
import type { Language } from '../types/store';

interface CityDistrictFieldsProps {
  lang: Language;
  datalistId: string;
  city: string;
  address: string;
  phoneInputNode: React.ReactNode;
  onCityChange: (city: string) => void;
  onAddressChange: (address: string) => void;
}

const POPULAR_CITY_AR_NAMES = [
  'الدار البيضاء',
  'الرباط',
  'مراكش',
  'طنجة',
  'فاس',
  'أكادير',
  'سلا',
  'تمارة',
  'مكناس',
  'وجدة',
  'القنيطرة',
  'تطوان',
];

export function CityDistrictFields({
  lang,
  datalistId,
  city,
  address,
  phoneInputNode,
  onCityChange,
  onAddressChange,
}: CityDistrictFieldsProps) {
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [districtFilter, setDistrictFilter] = useState('');
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);

  const matchedCity = useMemo(() => findMoroccanCityLocation(city), [city]);

  const popularCities = useMemo(
    () =>
      POPULAR_CITY_AR_NAMES.map((arName) =>
        MOROCCO_LOCATIONS.find((loc) => loc.ar === arName)
      ).filter((loc): loc is NonNullable<typeof loc> => Boolean(loc)),
    []
  );

  // If the current input exactly equals a selected city's canonical label, show all cities when reopening
  const cityDropdownList = useMemo(() => {
    if (matchedCity && normalizeLocationQuery(city) === normalizeLocationQuery(matchedCity.canonical)) {
      return MOROCCO_LOCATIONS;
    }
    return searchMoroccanCities(city);
  }, [city, matchedCity]);

  const filteredDistricts = useMemo(() => {
    if (!matchedCity) return [];
    const q = normalizeLocationQuery(districtFilter);
    if (!q) return matchedCity.districts;
    return matchedCity.districts.filter((d) =>
      normalizeLocationQuery(d).includes(q)
    );
  }, [matchedCity, districtFilter]);

  useEffect(() => {
    const handlePointerOutside = (e: MouseEvent | TouchEvent) => {
      if (
        dropdownContainerRef.current &&
        !dropdownContainerRef.current.contains(e.target as Node)
      ) {
        setCityDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerOutside);
    document.addEventListener('touchstart', handlePointerOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handlePointerOutside);
      document.removeEventListener('touchstart', handlePointerOutside);
    };
  }, []);

  const handleSelectCity = (canonical: string) => {
    const prevCity = findMoroccanCityLocation(city);
    const nextCity = findMoroccanCityLocation(canonical);
    const localizedValue = nextCity
      ? lang === 'ar'
        ? nextCity.ar
        : nextCity.fr
      : canonical;
    onCityChange(localizedValue);
    setCityDropdownOpen(false);
    setDistrictFilter('');
    // If previous address was a single auto-filled district from another city, clear it cleanly
    if (prevCity && prevCity.canonical !== canonical) {
      if (prevCity.districts.includes(address.trim())) {
        onAddressChange('');
      }
    }
  };

  const handleSelectDistrict = (district: string) => {
    onAddressChange(district);
  };

  const getCityDisplayLabel = (loc: (typeof MOROCCO_LOCATIONS)[number]) =>
    lang === 'ar' ? loc.ar : loc.fr;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {phoneInputNode}

        {/* Searchable Dropdown City Picker covering all 91 Moroccan Cities */}
        <div ref={dropdownContainerRef} className="relative">
          <label
            htmlFor={`${datalistId}-city-input`}
            className="block text-xs font-bold text-theme-secondary mb-1.5"
          >
            {translate(lang, 'fieldCity')}
          </label>
          <div className="relative">
            <input
              id={`${datalistId}-city-input`}
              type="text"
              required
              autoComplete="off"
              placeholder={
                lang === 'ar'
                  ? 'ابحث أو اختر مدينتك (مثلاً: الدار البيضاء)'
                  : lang === 'fr'
                    ? 'Recherchez votre ville (ex: Casablanca)'
                    : 'Search or pick your city (e.g. Casablanca)'
              }
              value={city}
              onFocus={() => setCityDropdownOpen(true)}
              onChange={(e) => {
                onCityChange(e.target.value);
                setCityDropdownOpen(true);
                setDistrictFilter('');
              }}
              className="w-full ps-4 pe-9 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
            />
            {city ? (
              <button
                type="button"
                aria-label="Clear city"
                onClick={() => {
                  onCityChange('');
                  setDistrictFilter('');
                  setCityDropdownOpen(true);
                }}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-theme-muted hover:text-theme-gold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <ChevronDown className="w-4 h-4 text-theme-muted absolute top-1/2 -translate-y-1/2 end-3 pointer-events-none" />
            )}
          </div>

          {cityDropdownOpen && (
            <div className="absolute z-40 inset-x-0 mt-1.5 max-h-56 overflow-y-auto overscroll-contain rounded-2xl border border-theme-strong bg-theme-elevated shadow-2xl divide-y divide-[var(--border-subtle)]">
              {cityDropdownList.length > 0 ? (
                cityDropdownList.map((loc) => {
                  const isSelected = matchedCity?.canonical === loc.canonical;
                  return (
                    <button
                      key={loc.canonical}
                      type="button"
                      onClick={() => handleSelectCity(loc.canonical)}
                      className={`w-full min-h-[42px] px-3.5 py-2.5 text-start flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#D4AF37]/15 text-theme-gold font-extrabold'
                          : 'text-theme-primary hover:bg-theme-card font-semibold'
                      }`}
                    >
                      <span className="truncate">
                        {loc.ar} <span className="text-theme-muted font-normal">· {loc.fr}</span>
                      </span>
                      <span className="text-[10px] text-theme-gold shrink-0 tabular-nums">
                        {loc.districts.length}{' '}
                        {lang === 'ar' ? 'حي' : lang === 'fr' ? 'quartiers' : 'areas'}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="px-3.5 py-3 text-xs text-theme-muted text-center">
                  {lang === 'ar'
                    ? 'يمكنك كتابة اسم مدينتك مباشرة وسيتم قبولها'
                    : lang === 'fr'
                      ? 'Vous pouvez saisir directement le nom de votre ville'
                      : 'You can type your city name directly'}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick 1-Tap Popular Moroccan Cities */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-theme-muted">
          {lang === 'ar'
            ? `اختيار سريع للمدن الرئيسية (متوفر ${MOROCCO_LOCATIONS.length} مدينة مغربية):`
            : lang === 'fr'
              ? `Villes principales (${MOROCCO_LOCATIONS.length} villes marocaines disponibles) :`
              : `Quick tap cities (${MOROCCO_LOCATIONS.length} Moroccan cities available):`}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {popularCities.map((loc) => {
            const isSelected = matchedCity?.canonical === loc.canonical;
            return (
              <button
                key={loc.canonical}
                type="button"
                onClick={() => handleSelectCity(loc.canonical)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                    : 'border-theme bg-theme-card text-theme-secondary hover:border-theme-strong hover:text-theme-primary'
                }`}
              >
                {getCityDisplayLabel(loc)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Neighborhoods / Districts Panel for the Selected City */}
      <div className="space-y-2.5">
        {matchedCity && matchedCity.districts.length > 0 && (
          <div className="rounded-2xl border border-theme-strong bg-theme-card p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-theme-gold">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? `اختر الحي في ${matchedCity.ar} بضغطة واحدة:`
                    : lang === 'fr'
                      ? `Choisissez votre quartier à ${matchedCity.fr} :`
                      : `Tap your district in ${matchedCity.fr}:`}
                </span>
              </div>
              <span className="text-[10px] font-bold text-theme-muted tabular-nums">
                {filteredDistricts.length} / {matchedCity.districts.length}
              </span>
            </div>

            {/* Inline Quick Filter for Big Cities (> 10 districts) */}
            {matchedCity.districts.length > 10 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-theme-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? `ابحث بسرعة عن حي في ${matchedCity.ar}...`
                      : lang === 'fr'
                        ? `Filtrer un quartier à ${matchedCity.fr}...`
                        : `Quick filter district in ${matchedCity.fr}...`
                  }
                  className="w-full ps-8 pe-8 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
                />
                {districtFilter && (
                  <button
                    type="button"
                    aria-label="Clear district search"
                    onClick={() => setDistrictFilter('')}
                    className="absolute top-1/2 -translate-y-1/2 end-2 p-0.5 text-theme-muted hover:text-theme-gold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pe-1">
              {filteredDistricts.map((district) => {
                const isSelected =
                  address.trim() === district ||
                  address.trim().startsWith(`${district} —`) ||
                  address.trim().startsWith(`${district}،`);
                return (
                  <button
                    key={district}
                    type="button"
                    onClick={() => handleSelectDistrict(district)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-sm'
                        : 'border-theme bg-theme-elevated text-theme-primary hover:border-[#D4AF37] hover:text-theme-gold'
                    }`}
                  >
                    {district}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor={`${datalistId}-address-input`}
            className="block text-xs font-bold text-theme-secondary mb-1.5"
          >
            {translate(lang, 'fieldAddress')}
          </label>
          <textarea
            id={`${datalistId}-address-input`}
            rows={2}
            required
            placeholder={
              matchedCity
                ? lang === 'ar'
                  ? 'اضغط على الحي أعلاه للاختيار الفوري، ويمكنك إضافة رقم الشارع إن رغبت...'
                  : lang === 'fr'
                    ? 'Cliquez sur un quartier ci-dessus ou précisez votre rue...'
                    : 'Tap a district above or add optional street details...'
                : lang === 'ar'
                  ? 'اختر مدينتك أولاً لتظهر الأحياء جاهزة للاختيار، أو اكتب عنوانك...'
                  : lang === 'fr'
                    ? 'Choisissez votre ville pour voir les quartiers, ou saisissez votre adresse...'
                    : 'Pick your city to see districts, or type your address...'
            }
            value={address}
            onChange={(e) => onAddressChange(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
      </div>
    </>
  );
}
