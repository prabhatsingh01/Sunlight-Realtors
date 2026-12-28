import React from 'react';
import { useSite } from '../context/SiteContext';
import { UNIT_LABELS, availableUnits } from '../utils/units';

// One choice applies to every plot on the site.
export const UnitSelect = ({ value, className = '' }) => {
  const { siteContent, setAreaUnit } = useSite();
  return (
    <select
      value={value}
      onChange={(e) => setAreaUnit(e.target.value)}
      aria-label="Measurement unit"
      className={`bg-white border border-slate-300 rounded px-1 py-0.5 text-xs font-semibold text-[#0B1E4B] ${className}`}
    >
      {availableUnits(siteContent?.measurement).map((unit) => (
        <option key={unit} value={unit}>
          {UNIT_LABELS[unit]}
        </option>
      ))}
    </select>
  );
};
