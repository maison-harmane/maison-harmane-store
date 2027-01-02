import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, MapPin, Search, X } from 'lucide-react';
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
  nameInputNode?: React.ReactNode;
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

function splitDistrictAndDetail(
  rawAddress: string,
  districts: string[]
): { district: string; detail: string } {
  const trimmed = rawAddress.trim();
  if (!trimmed || districts.length === 0) {
    return { district: '', detail: trimmed };
  }

  // Sort longest first so specific district names match before shorter prefixes
  const sorted = [...districts].sort((a, b) => b.length - a.length);

  for (const d of sorted) {
    if (trimmed === d) {
      return { district: d, detail: '' };
    }
    const separators = [' — ', '، ', ', ', ' - '];
    for (const sep of separators) {
      if (trimmed.startsWith(`${d}${sep}`)) {
        return {
          district: d,
          detail: trimmed.slice(d.length + sep.length).trim(),
        };
      }
    }
  }

  return { district: '', detail: trimmed };
}

function composeAddress(district: string, detail: string): string {
  const d = district.trim();
  const extra = detail.trim();
  if (d && extra) return `${d} — ${extra}`;
  return d || extra;
}

export function CityDistrictFields({
  lang,
  datalistId,
  city,
  address,
  nameInputNode,
  phoneInputNode,
  onCityChange,
  onAddressChange,
}: CityDistrictFieldsProps) {
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [districtDropdownOpen, setDistrictDropdownOpen] = useState(false);
  const [districtFilter, setDistrictFilter] = useState('');
  const [extraDetail, setExtraDetail] = useState('');
  const [showCustomAddress, setShowCustomAddress] = useState(false);

  const cityContainerRef = useRef<HTMLDivElement | null>(null);
  const districtContainerRef = useRef<HTMLDivElement | null>(null);
  const cityInputRef = useRef<HTMLInputElement | null>(null);
  const districtSearchRef = useRef<HTMLInputElement | null>(null);

  const matchedCity = useMemo(() => findMoroccanCityLocation(city), [city]);

  const parsedAddress = useMemo(
    () => splitDistrictAndDetail(address, matchedCity?.districts ?? []),
    [address, matchedCity]
  );

  const selectedDistrict = parsedAddress.district;

  // Keep optional street/landmark input synced when returning-customer autofill or external reset changes `address`
  useEffect(() => {
    if (selectedDistrict) {
      setExtraDetail(parsedAddress.detail);
      setShowCustomAddress(false);
    } else if (!address.trim()) {
      setExtraDetail('');
    }
  }, [selectedDistrict, parsedAddress.detail, address]);

  const popularCities = useMemo(
    () =>
      POPULAR_CITY_AR_NAMES.map((arName) =>
        MOROCCO_LOCATIONS.find((loc) => loc.ar === arName)
      ).filter((loc): loc is NonNullable<typeof loc> => Boolean(loc)),
    []
  );

  // If the current input exactly equals a selected city's name, show all cities when reopening
  const cityDropdownList = useMemo(() => {
    if (
      matchedCity &&
      (normalizeLocationQuery(city) === normalizeLocationQuery(matchedCity.canonical) ||
        normalizeLocationQuery(city) === normalizeLocationQuery(matchedCity.ar) ||
        normalizeLocationQuery(city) === normalizeLocationQuery(matchedCity.fr))
    ) {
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
      const target = e.target as Node;
      if (cityContainerRef.current && !cityContainerRef.current.contains(target)) {
        setCityDropdownOpen(false);
      }
      if (
        districtContainerRef.current &&
        !districtContainerRef.current.contains(target)
      ) {
        setDistrictDropdownOpen(false);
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

    const changedCity = prevCity?.canonical !== nextCity?.canonical;

    onCityChange(localizedValue);
    setCityDropdownOpen(false);
    setDistrictFilter('');
    setShowCustomAddress(false);

    if (changedCity) {
      onAddressChange('');
      setExtraDetail('');
    }

    // Immediately show the chosen city's districts in the field directly below
    if (nextCity && nextCity.districts.length > 0) {
      setDistrictDropdownOpen(true);
      window.setTimeout(() => {
        districtContainerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }, 60);
    } else {
      setDistrictDropdownOpen(false);
    }
  };

  const handleSelectDistrict = (district: string) => {
    const nextAddress = composeAddress(district, extraDetail);
    onAddressChange(nextAddress);
    setDistrictFilter('');
    setShowCustomAddress(false);
    // Immediately hide all districts, leaving only the selected district drawn inside the field
    setDistrictDropdownOpen(false);
  };

  const handleClearDistrict = () => {
    setExtraDetail('');
    onAddressChange('');
    setDistrictFilter('');
    setShowCustomAddress(false);
    setDistrictDropdownOpen(true);
  };

  const handleExtraDetailChange = (val: string) => {
    setExtraDetail(val);
    onAddressChange(composeAddress(selectedDistrict, val));
  };

  const handleOpenCityPicker = () => {
    setDistrictDropdownOpen(false);
    setCityDropdownOpen(true);
  };

  const handleOpenDistrictPicker = () => {
    if (!matchedCity || matchedCity.districts.length === 0) {
      setCityDropdownOpen(true);
      cityInputRef.current?.focus();
      return;
    }
    setCityDropdownOpen(false);
    setDistrictFilter('');
    setDistrictDropdownOpen((prev) => !prev);
  };

  const getCityDisplayLabel = (loc: (typeof MOROCCO_LOCATIONS)[number]) =>
    lang === 'ar' ? loc.ar : loc.fr;

  const hasDistrictList = Boolean(matchedCity && matchedCity.districts.length > 0);
  const districtLabelText =
    lang === 'ar'
      ? 'الحي / المنطقة'
      : lang === 'fr'
        ? 'Quartier'
        : 'District / Neighborhood';

  return (
    <div className="space-y-3">
      {/* Row 1: Customer Name & Phone (2-col on desktop when nameInputNode provided) */}
      {nameInputNode ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {nameInputNode}
          {phoneInputNode}
        </div>
      ) : (
        phoneInputNode
      )}

      {/* Row 2: City Picker (always directly above the District field) */}
      <div ref={cityContainerRef} className="relative">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor={`${datalistId}-city-input`}
            className="block text-xs font-bold text-theme-secondary"
          >
            {translate(lang, 'fieldCity')}
          </label>
          {matchedCity && !cityDropdownOpen && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
              <CheckCircle2 className="w-3 h-3 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'تم اختيار المدينة'
                  : lang === 'fr'
                    ? 'Ville choisie'
                    : 'Selected'}
              </span>
            </span>
          )}
        </div>

        <div className="relative">
          <MapPin
            aria-hidden="true"
            className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none transition-colors ${
              matchedCity ? 'text-theme-gold' : 'text-theme-muted'
            }`}
          />
          <input
            ref={cityInputRef}
            id={`${datalistId}-city-input`}
            type="text"
            required
            autoComplete="off"
            placeholder={
              lang === 'ar'
                ? 'اضغط لاختيار مدينتك (مثلاً: الدار البيضاء)'
                : lang === 'fr'
                  ? 'Appuyez pour choisir votre ville (ex : Casablanca)'
                  : 'Tap to choose your city (e.g. Casablanca)'
            }
            value={city}
            onFocus={handleOpenCityPicker}
            onClick={handleOpenCityPicker}
            onChange={(e) => {
              const val = e.target.value;
              onCityChange(val);
              setCityDropdownOpen(true);
              setDistrictDropdownOpen(false);
              setDistrictFilter('');
              if (!val.trim()) {
                onAddressChange('');
                setExtraDetail('');
              }
            }}
            className={`w-full ps-10 pe-10 py-3 rounded-xl border bg-theme-input text-theme-primary text-sm font-semibold focus:outline-none transition-colors cursor-pointer ${
              cityDropdownOpen
                ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/30'
                : matchedCity
                  ? 'border-[#D4AF37]/65'
                  : 'border-theme focus:border-[#D4AF37]'
            }`}
          />
          {city ? (
            <button
              type="button"
              aria-label={lang === 'ar' ? 'مسح المدينة' : 'Clear city'}
              onClick={() => {
                onCityChange('');
                onAddressChange('');
                setExtraDetail('');
                setDistrictFilter('');
                setDistrictDropdownOpen(false);
                setCityDropdownOpen(true);
                cityInputRef.current?.focus();
              }}
              className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-theme-muted hover:text-theme-gold cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <ChevronDown
              aria-hidden="true"
              className={`w-4 h-4 text-theme-muted absolute top-1/2 -translate-y-1/2 end-3 pointer-events-none transition-transform duration-200 ${
                cityDropdownOpen ? 'rotate-180 text-theme-gold' : ''
              }`}
            />
          )}
        </div>

        {/* Cities Dropdown List (opens when pressing City) */}
        {cityDropdownOpen && (
          <div className="mt-1.5 rounded-2xl border border-[#D4AF37]/55 bg-theme-elevated shadow-2xl overflow-hidden">
            {/* Popular quick-tap cities bar inside the open dropdown */}
            {!city.trim() || matchedCity ? (
              <div className="px-3 py-2.5 border-b border-theme bg-theme-card space-y-1.5">
                <div className="text-[10.5px] font-bold text-theme-gold">
                  {lang === 'ar'
                    ? `المدن الأكثر طلباً (${MOROCCO_LOCATIONS.length} مدينة متوفرة):`
                    : lang === 'fr'
                      ? `Villes principales (${MOROCCO_LOCATIONS.length} villes) :`
                      : `Popular cities (${MOROCCO_LOCATIONS.length} total):`}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {popularCities.map((loc) => {
                    const isSelected = matchedCity?.canonical === loc.canonical;
                    return (
                      <button
                        key={loc.canonical}
                        type="button"
                        onClick={() => handleSelectCity(loc.canonical)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505]'
                            : 'border-theme bg-theme-elevated text-theme-primary hover:border-[#D4AF37] hover:text-theme-gold'
                        }`}
                      >
                        {getCityDisplayLabel(loc)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="max-h-52 overflow-y-auto overscroll-contain divide-y divide-[var(--border-subtle)]">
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
                        {loc.ar}{' '}
                        <span className="text-theme-muted font-normal">· {loc.fr}</span>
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
          </div>
        )}
      </div>

      {/* Row 3: District / Neighborhood Picker (directly below City) */}
      <div ref={districtContainerRef} className="space-y-2">
        {hasDistrictList && matchedCity && !showCustomAddress ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${datalistId}-address-input`}
                className="block text-xs font-bold text-theme-secondary"
              >
                {districtLabelText}
              </label>
              {selectedDistrict && !districtDropdownOpen && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'تم تحديد الحي'
                      : lang === 'fr'
                        ? 'Quartier choisi'
                        : 'Selected'}
                  </span>
                </span>
              )}
            </div>

            {/* District Selector Box: When chosen, ONLY the chosen district is drawn cleanly inside */}
            <div className="relative">
              <input
                id={`${datalistId}-address-input`}
                type="text"
                required
                tabIndex={-1}
                value={selectedDistrict}
                onChange={() => {}}
                onInvalid={(e) => {
                  e.preventDefault();
                  setDistrictDropdownOpen(true);
                  districtContainerRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                }}
                aria-hidden="true"
                className="sr-only pointer-events-none"
              />

              {selectedDistrict && !districtDropdownOpen ? (
                <div className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#D4AF37]/80 bg-[#D4AF37]/10 flex items-center justify-between gap-2.5 shadow-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-[#D4AF37] text-[#050505] flex items-center justify-center shrink-0">
                      <MapPin className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm font-extrabold text-theme-primary truncate">
                      {selectedDistrict}
                    </span>
                    <span className="text-[11px] font-semibold text-theme-muted hidden sm:inline shrink-0">
                      ({lang === 'ar' ? matchedCity.ar : matchedCity.fr})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDistrictFilter('');
                        setDistrictDropdownOpen(true);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-[#D4AF37]/50 bg-theme-elevated hover:border-[#D4AF37] text-[11px] font-bold text-theme-gold transition-colors cursor-pointer"
                    >
                      {lang === 'ar' ? 'تغيير' : lang === 'fr' ? 'Changer' : 'Change'}
                    </button>
                    <button
                      type="button"
                      aria-label={lang === 'ar' ? 'إزالة الحي' : 'Clear district'}
                      onClick={handleClearDistrict}
                      className="p-1 rounded-lg text-theme-muted hover:text-theme-gold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenDistrictPicker}
                  className={`w-full min-h-[48px] px-3.5 py-3 rounded-xl border bg-theme-input text-start flex items-center justify-between gap-2 text-sm transition-colors cursor-pointer ${
                    districtDropdownOpen
                      ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/30'
                      : 'border-theme hover:border-[#D4AF37]/70'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MapPin
                      className={`w-4 h-4 shrink-0 ${
                        selectedDistrict || districtDropdownOpen
                          ? 'text-theme-gold'
                          : 'text-theme-muted'
                      }`}
                    />
                    <span
                      className={`truncate ${
                        selectedDistrict
                          ? 'text-theme-primary font-bold'
                          : 'text-theme-muted font-medium'
                      }`}
                    >
                      {selectedDistrict ||
                        (lang === 'ar'
                          ? `اضغط لاختيار الحي في ${matchedCity.ar}`
                          : lang === 'fr'
                            ? `Choisir un quartier à ${matchedCity.fr}`
                            : `Select a district in ${matchedCity.fr}`)}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-theme-muted shrink-0 transition-transform duration-200 ${
                      districtDropdownOpen ? 'rotate-180 text-theme-gold' : ''
                    }`}
                  />
                </button>
              )}
            </div>

            {/* Districts List Panel — IMMEDIATELY hides when customer clicks a district */}
            {districtDropdownOpen && (
              <div className="rounded-2xl border border-[#D4AF37]/55 bg-theme-elevated p-3 space-y-2.5 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-theme-gold inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `أحياء ${matchedCity.ar} — اضغط على حيك:`
                        : lang === 'fr'
                          ? `Quartiers de ${matchedCity.fr} :`
                          : `Districts in ${matchedCity.fr}:`}
                    </span>
                  </span>
                  <span className="text-[10px] font-bold text-theme-muted tabular-nums">
                    {filteredDistricts.length} / {matchedCity.districts.length}
                  </span>
                </div>

                {matchedCity.districts.length > 6 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-theme-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                      ref={districtSearchRef}
                      type="text"
                      value={districtFilter}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? `ابحث بسرعة عن حي في ${matchedCity.ar}...`
                          : lang === 'fr'
                            ? `Filtrer un quartier à ${matchedCity.fr}...`
                            : `Search district in ${matchedCity.fr}...`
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

                <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto overscroll-contain pe-0.5">
                  {filteredDistricts.length > 0 ? (
                    filteredDistricts.map((district) => {
                      const isSelected = selectedDistrict === district;
                      return (
                        <button
                          key={district}
                          type="button"
                          onClick={() => handleSelectDistrict(district)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050505] shadow-sm'
                              : 'border-theme bg-theme-card text-theme-primary hover:border-[#D4AF37] hover:text-theme-gold'
                          }`}
                        >
                          {district}
                        </button>
                      );
                    })
                  ) : (
                    <div className="w-full py-2 text-center space-y-2">
                      <p className="text-[11px] text-theme-muted">
                        {lang === 'ar'
                          ? 'لم يظهر هذا الحي في القائمة.'
                          : lang === 'fr'
                            ? 'Ce quartier ne figure pas dans la liste.'
                            : 'District not listed.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onAddressChange(districtFilter.trim());
                          setDistrictDropdownOpen(false);
                          setShowCustomAddress(true);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#D4AF37]/60 text-[11px] font-bold text-theme-gold hover:bg-[#D4AF37] hover:text-[#050505] transition-colors cursor-pointer"
                      >
                        {lang === 'ar'
                          ? 'اكتب اسم الحي يدوياً'
                          : lang === 'fr'
                            ? 'Saisir manuellement'
                            : 'Type manually'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-1 border-t border-theme flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDistrictDropdownOpen(false);
                      setShowCustomAddress(true);
                    }}
                    className="text-[11px] font-semibold text-theme-muted hover:text-theme-gold transition-colors cursor-pointer"
                  >
                    {lang === 'ar'
                      ? 'حيي غير موجود؟ اكتب العنوان يدوياً'
                      : lang === 'fr'
                        ? 'Quartier absent ? Saisir manuellement'
                        : 'Not listed? Type manually'}
                  </button>
                </div>
              </div>
            )}

            {/* Optional subtle street/building field shown only after a district is picked */}
            {selectedDistrict && !districtDropdownOpen && (
              <input
                type="text"
                value={extraDetail}
                onChange={(e) => handleExtraDetailChange(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'تفاصيل إضافية للموزّع: شارع / عمارة / علامة قريبة (اختياري)'
                    : lang === 'fr'
                      ? 'Rue / immeuble / repère proche (optionnel)'
                      : 'Street / building / landmark (optional)'
                }
                className="w-full px-3.5 py-2 rounded-xl border border-theme bg-theme-input text-theme-primary text-xs focus:outline-none focus:border-[#D4AF37]"
              />
            )}
          </>
        ) : (
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor={`${datalistId}-address-input`}
                className="block text-xs font-bold text-theme-secondary"
              >
                {translate(lang, 'fieldAddress')}
              </label>
              {hasDistrictList && matchedCity && showCustomAddress && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomAddress(false);
                    setDistrictDropdownOpen(true);
                  }}
                  className="text-[11px] font-bold text-theme-gold hover:underline cursor-pointer"
                >
                  {lang === 'ar'
                    ? `عرض أحياء ${matchedCity.ar}`
                    : lang === 'fr'
                      ? `Voir quartiers (${matchedCity.fr})`
                      : `Show districts`}
                </button>
              )}
            </div>
            <input
              id={`${datalistId}-address-input`}
              type="text"
              required
              placeholder={
                matchedCity
                  ? lang === 'ar'
                    ? 'اكتب اسم الحي والعنوان...'
                    : lang === 'fr'
                      ? 'Saisissez votre quartier et adresse...'
                      : 'Enter your district and address...'
                  : lang === 'ar'
                    ? 'اختر مدينتك أولاً لتظهر أحياءها، أو اكتب عنوانك'
                    : lang === 'fr'
                      ? 'Choisissez votre ville pour voir ses quartiers, ou saisissez l’adresse'
                      : 'Pick your city first to see districts, or enter address'
              }
              value={address}
              onFocus={() => {
                if (!matchedCity && !address.trim()) {
                  setCityDropdownOpen(true);
                }
              }}
              onChange={(e) => onAddressChange(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-theme bg-theme-input text-theme-primary text-sm focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
