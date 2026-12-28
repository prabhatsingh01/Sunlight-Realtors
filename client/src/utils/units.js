// Square metres in one of each unit (international yard and pound definitions).
const SQM_PER = {
  sqft: 0.09290304,
  sqyd: 0.83612736,
  sqm: 1,
  acre: 4046.8564224,
  hectare: 10000,
};

export const UNIT_LABELS = {
  sqft: 'Sq. Ft.',
  sqyd: 'Sq. Yards',
  sqm: 'Sq. Meters',
  acre: 'Acres',
  hectare: 'Hectares',
  bigha: 'Bigha',
};

export const isPlot = (category) => /plot/i.test(category || '');

// Bigha differs from region to region, so it exists only once the admin sets the local value.
const sqmPer = (unit, measurement) => {
  if (unit === 'bigha') {
    const sqYards = Number(measurement?.bighaSqYards);
    return sqYards > 0 ? sqYards * SQM_PER.sqyd : 0;
  }
  return SQM_PER[unit] || 0;
};

export const availableUnits = (measurement) =>
  Object.keys(UNIT_LABELS).filter((unit) => sqmPer(unit, measurement) > 0);

export const convertArea = (size, from, to, measurement) => {
  const a = sqmPer(from, measurement);
  const b = sqmPer(to, measurement);
  return a && b ? (Number(size) * a) / b : null;
};

const formatNumber = (value) => {
  const digits = value >= 100 ? 2 : value >= 1 ? 3 : 5;
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(value);
};

// The listing's size in the visitor's chosen unit, or as entered when that conversion is not possible.
export const plotDisplay = (property, preferred, measurement) => {
  const original = property.plotUnit || 'sqyd';
  if (!property.plotSize) return { text: 'On request', unit: original, size: null };
  const converted = preferred ? convertArea(property.plotSize, original, preferred, measurement) : null;
  const unit = converted === null ? original : preferred;
  const size = converted === null ? Number(property.plotSize) : converted;
  const region = unit === 'bigha' && measurement?.bighaRegion ? ` (${measurement.bighaRegion})` : '';
  return { unit, size: formatNumber(size), text: `${formatNumber(size)} ${UNIT_LABELS[unit]}${region}` };
};
