// Text and sections added to the CMS. Stored values win; anything never saved falls back to these,
// so existing websites look the same until the admin changes something.
const PAGE_TEXT = {
  featuredHeading: 'Featured Projects',
  featuredSubtitle: 'Verified residential apartments, builder floors & townships across Gurugram & Sohna.',
  projectsBannerTitle: 'Feature Projects',
  projectsBannerText:
    'Explore carefully verified luxury floors, residential apartments, and new-launch townships across Gurugram, Manesar & Sohna.',
  categoriesBannerTitle: 'Our Project Categories',
  categoriesBannerText: 'Choose from curated residential and commercial real-estate verticals across Gurugram, Sohna & NCR.',
  buildersBannerTitle: 'Partner Builders & Developers',
  buildersBannerText:
    'We collaborate exclusively with reputed real-estate developers delivering timely possession and verified developments across Gurugram and Sohna.',
  searchHeading: 'Find your property',
  galleryHeading: 'GALLERY',
  videoHeading: '360° Walkthrough Video',
  videoRequestLabel: 'Request Live Virtual Walkthrough',
  floorPlanHeading: 'Floor Plans',
  downloadHeading: 'Download Floor Plan',
  downloadText: 'Get detailed unit floor plans, carpet area dimensions, and updated payment plans for',
  downloadButton: 'Download Floor Plan',
  priceListHeading: 'Price List',
  faqHeading: 'Frequently Asked Questions',
  emiHeading: 'EMI Calculator',
  relatedHeading: 'Properties You May Like',
};

const CONTENT_DEFAULTS = {
  services: { heading: 'Services & Facilities', subtitle: '', items: [] },
  faqSection: { items: [] },
  pageText: PAGE_TEXT,
  legal: {
    terms: [
      {
        title: '1. Informational Purpose',
        body: 'All property pricing, specifications, visuals, floor plans, and availability statuses published on Sunlight Realtors are indicative and subject to revision by respective developers and authorities without prior notice.',
      },
      {
        title: '2. RERA Verification',
        body: 'Buyers and investors are advised to independently verify RERA registration numbers, payment schedules, and allotment terms prior to making booking decisions.',
      },
    ],
    privacy: [
      {
        title: '1. Information We Collect',
        body: 'When you submit a contact inquiry or request a project floor plan on Sunlight Realtors, we collect your Full Name, Email Address, Mobile Number, and property preferences solely to respond to your advisory request.',
      },
      {
        title: '2. Communication & Data Protection',
        body: 'We do not sell or rent client contact information to unrelated third parties. For privacy requests or data removal, write to sunlightrealtors@gmail.com.',
      },
    ],
  },
  enquiryForm: {
    modalSubtitle: 'We will email & WhatsApp the verified details right away.',
    successMessage: 'Thank you! Your inquiry has been received. Our team will get back to you shortly.',
    whatsappTemplate: 'Hello Sunlight Realtors, I am interested in {property} ({location}). Please share details and price list.',
  },
  measurement: { bighaSqYards: '', bighaRegion: '' },
  featuredSettings: { heading: '', maxItems: 6 },
};

const EXTRA_KEYS = Object.keys(CONTENT_DEFAULTS);

const withDefaults = (content = {}) => {
  const out = { ...content };
  for (const key of EXTRA_KEYS) out[key] = { ...CONTENT_DEFAULTS[key], ...(content[key] || {}) };
  return out;
};

module.exports = { CONTENT_DEFAULTS, EXTRA_KEYS, withDefaults };
