export const DEFAULT_LOGO = '/images/sunlight-logo-2026.jpg';

const LEGACY_LOGOS = ['/images/sunlight-logo.svg', '/images/sunlight-logo.jpg'];

export const getLogoUrl = (logoUrl) => (!logoUrl || LEGACY_LOGOS.includes(logoUrl) ? DEFAULT_LOGO : logoUrl);
