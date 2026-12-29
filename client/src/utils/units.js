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

// [smallest, largest] as entered; a listing with one size has both equal.
const plotRange = (property) => {
  const min = Number(property.plotSize) || 0;
  if (!min) return null;
  return [min, Math.max(min, Number(property.plotSizeMax) || 0)];
};

// Does any size the listing offers fall between `from` and `to` (either may be empty)?
export const plotMatches = (property, from, to, unit, measurement) => {
  const range = plotRange(property);
  if (!range) return false;
  const [low, high] = range.map((size) => convertArea(size, property.plotUnit || 'sqyd', unit, measurement));
  if (low === null) return false;
  const slack = 1e-6; // unit conversion rounding
  return (!from || high >= Number(from) - slack) && (!to || low <= Number(to) + slack);
};

// The listing's size in the visitor's chosen unit, or as entered when that conversion is not possible.
export const plotDisplay = (property, preferred, measurement) => {
  const original = property.plotUnit || 'sqyd';
  const range = plotRange(property);
  if (!range) return { text: 'On request', unit: original, size: null };
  const converted = preferred ? range.map((v) => convertArea(v, original, preferred, measurement)) : [null];
  const unit = converted[0] === null ? original : preferred;
  const [min, max] = converted[0] === null ? range : converted;
  const size = max > min ? `${formatNumber(min)} – ${formatNumber(max)}` : formatNumber(min);
  const region = unit === 'bigha' && measurement?.bighaRegion ? ` (${measurement.bighaRegion})` : '';
  return { unit, size, text: `${size} ${UNIT_LABELS[unit]}${region}` };
};
