'use client';

import { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import { getStates, getLGAsByState } from '@some19ice/nigeria-geo-core';

interface GeoStateOption {
  id: string;
  name: string;
  lgas: string[];
}

let cachedNigeriaStates: GeoStateOption[] | null = null;

export function getNigeriaStateOptions(): GeoStateOption[] {
  if (cachedNigeriaStates) return cachedNigeriaStates;
  const raw = getStates() || [];
  cachedNigeriaStates = raw
    .map((st: { id: string; name: string }) => {
      const displayName =
        st.name === 'Federal Capital Territory' ? 'Abuja (FCT)' : st.name;
      const lgas = (getLGAsByState(st.id) || [])
        .map((lga: { name: string }) => String(lga.name || '').trim())
        .filter(Boolean)
        .sort((a: string, b: string) => a.localeCompare(b));
      return { id: String(st.id), name: displayName, lgas };
    })
    .sort((a: GeoStateOption, b: GeoStateOption) => a.name.localeCompare(b.name));
  return cachedNigeriaStates;
}

function normState(val: string): string {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+state$/i, '')
    .replace(/\s*\(fct\)$/i, '')
    .replace(/^federal capital territory$/i, 'abuja')
    .replace(/\s+/g, ' ');
}

export function composeShopAddressLabel(
  shopState: string,
  shopLga: string,
  streetAddress: string
): string {
  const st = String(shopState || '').trim();
  const lga = String(shopLga || '').trim();
  const street = String(streetAddress || '').trim();
  const geoPart = [lga, st].filter(Boolean).join(', ');
  if (street && geoPart) return `${street}, ${geoPart}`;
  if (geoPart) return geoPart;
  return street;
}

export function parseInitialShopLocation(user: {
  shop_state?: string | null;
  shop_lga?: string | null;
  shop_street_address?: string | null;
  shop_address?: string | null;
}): { state: string; lga: string; street: string } {
  const states = getNigeriaStateOptions();
  const savedStateRaw = String(user?.shop_state || '').trim();
  const savedLgaRaw = String(user?.shop_lga || '').trim();
  const savedStreetRaw = String(user?.shop_street_address || '').trim();

  if (savedStateRaw || savedLgaRaw || savedStreetRaw) {
    const matched = states.find(
      (s) =>
        s.name.toLowerCase() === savedStateRaw.toLowerCase() ||
        normState(s.name) === normState(savedStateRaw)
    );
    const resolvedState = matched ? matched.name : savedStateRaw;
    const resolvedLga =
      matched && savedLgaRaw
        ? matched.lgas.find((l) => l.toLowerCase() === savedLgaRaw.toLowerCase()) || savedLgaRaw
        : savedLgaRaw;
    return { state: resolvedState, lga: resolvedLga, street: savedStreetRaw };
  }

  // Fallback parse from legacy single-string shop_address
  const legacy = String(user?.shop_address || '').trim();
  if (!legacy || legacy.toLowerCase() === 'nigeria') {
    return { state: '', lga: '', street: '' };
  }

  const parts = legacy
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  for (let i = parts.length - 1; i >= 0; i--) {
    const partNorm = normState(parts[i]);
    const matchedState = states.find((s) => normState(s.name) === partNorm);
    if (matchedState) {
      let matchedLga = '';
      let lgaIdx = -1;
      for (let j = i - 1; j >= 0; j--) {
        const lgaHit = matchedState.lgas.find(
          (l) => l.toLowerCase() === parts[j].toLowerCase()
        );
        if (lgaHit) {
          matchedLga = lgaHit;
          lgaIdx = j;
          break;
        }
      }
      const remaining = parts.filter((_, idx) => idx !== i && idx !== lgaIdx);
      return {
        state: matchedState.name,
        lga: matchedLga,
        street: remaining.join(', '),
      };
    }
  }

  return { state: '', lga: '', street: legacy };
}

interface ShopLocationFieldsProps {
  stateValue: string;
  lgaValue: string;
  streetValue: string;
  onStateChange: (val: string) => void;
  onLgaChange: (val: string) => void;
  onStreetChange: (val: string) => void;
  compact?: boolean;
  label?: string;
  helperText?: string;
}

export default function ShopLocationFields({
  stateValue,
  lgaValue,
  streetValue,
  onStateChange,
  onLgaChange,
  onStreetChange,
  compact = false,
  label = 'Shop Location',
  helperText,
}: ShopLocationFieldsProps) {
  const states = useMemo(() => getNigeriaStateOptions(), []);

  const selectedStateObj = useMemo(
    () =>
      states.find(
        (s) =>
          s.name.toLowerCase() === stateValue.trim().toLowerCase() ||
          normState(s.name) === normState(stateValue)
      ) || null,
    [states, stateValue]
  );

  const lgaOptions = selectedStateObj?.lgas || [];

  const selectClass = compact
    ? 'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs bg-white focus:outline-none focus:border-brand-orange transition'
    : 'w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange transition';

  const textareaClass = compact
    ? 'w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white focus:outline-none focus:border-brand-orange transition resize-none'
    : 'w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange transition';

  return (
    <div
      className={
        compact
          ? 'rounded-xl border border-gray-200 bg-gray-50/80 p-3 space-y-2.5'
          : 'rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-3'
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-600 uppercase">
          <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
          {label}
        </span>
        {stateValue && (
          <span className="text-[10px] font-semibold text-gray-500 truncate max-w-[180px]">
            {[lgaValue, stateValue].filter(Boolean).join(', ')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
            State
          </label>
          <select
            value={selectedStateObj ? selectedStateObj.name : stateValue}
            onChange={(e) => {
              const nextState = e.target.value;
              onStateChange(nextState);
              onLgaChange('');
            }}
            className={selectClass}
          >
            <option value="">Select State</option>
            {states.map((st) => (
              <option key={st.id} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
            Local Government Area (LGA)
          </label>
          <select
            value={lgaValue}
            disabled={!selectedStateObj}
            onChange={(e) => onLgaChange(e.target.value)}
            className={`${selectClass} disabled:bg-gray-100 disabled:text-gray-400`}
          >
            <option value="">
              {selectedStateObj ? `Select LGA (${lgaOptions.length})` : 'Select State first'}
            </option>
            {lgaOptions.map((lga) => (
              <option key={lga} value={lga}>
                {lga}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
          Shop / Street Address
        </label>
        <textarea
          rows={2}
          value={streetValue}
          onChange={(e) => onStreetChange(e.target.value)}
          placeholder="e.g. Shop 14, Banex Plaza, Aminu Kano Crescent, Wuse 2..."
          className={textareaClass}
        />
      </div>

      {helperText && (
        <p className="text-[10.5px] text-gray-500 leading-snug">{helperText}</p>
      )}
    </div>
  );
}
