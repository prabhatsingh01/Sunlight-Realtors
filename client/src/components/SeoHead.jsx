import { useEffect } from 'react';
import { useSite } from '../context/SiteContext';

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://sunlightrealtors.in';

const upsertMeta = (attrName, attrValue, content) => {
  if (!content) return;
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
};

const upsertCanonical = (href) => {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

export const SeoHead = ({
  title,
  description,
  path = '/',
  image = '/images/hero-home.jpg',
  schema = null,
  breadcrumbs = null,
}) => {
  const brand = useSite().siteContent?.brand;

  useEffect(() => {
    const fullTitle = title || 'Sunlight Realtors — We Deliver Promises';
    const fullDesc =
      description ||
      'Trusted real-estate company in Gurugram & Sohna dedicated to helping clients buy, sell, and rent verified residential and commercial properties.';
    const canonicalUrl = `${SITE_URL.replace(/\/$/, '')}${path}`;
    const absoluteImg = image.startsWith('http') ? image : `${SITE_URL.replace(/\/$/, '')}${image}`;

    document.title = fullTitle;
    upsertMeta('name', 'description', fullDesc);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', fullDesc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', absoluteImg);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', fullDesc);
    upsertMeta('name', 'twitter:image', absoluteImg);
    upsertCanonical(canonicalUrl);

    const oldScripts = document.querySelectorAll('script[data-sunlight-schema="true"]');
    oldScripts.forEach((s) => s.remove());

    const baseOrganization = {
      '@context': 'https://schema.org',
      '@type': ['RealEstateAgent', 'LocalBusiness'],
      name: 'Sunlight Realtors',
      logo: `${SITE_URL.replace(/\/$/, '')}/images/sunlight-logo-2026.jpg`,
      description: 'We Deliver Promises — Residential & Commercial Real Estate Advisors in Gurugram & Sohna.',
      url: SITE_URL,
      telephone: brand?.topPhone || '+91-8210025303',
      email: brand?.topEmail || 'sunlightrealtors@gmail.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '1214 Sec 52',
        addressLocality: 'Gurugram',
        addressRegion: 'Haryana',
        addressCountry: 'IN',
      },
      foundingDate: '2008',
      sameAs: [brand?.facebookUrl, brand?.instagramUrl, brand?.youtubeUrl].filter(Boolean),
    };

    const schemasToMount = [baseOrganization];
    if (breadcrumbs && breadcrumbs.length > 0) {
      schemasToMount.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: `${SITE_URL.replace(/\/$/, '')}${b.path}`,
        })),
      });
    }
    if (schema) {
      schemasToMount.push(schema);
    }

    schemasToMount.forEach((obj) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.sunlightSchema = 'true';
      script.textContent = JSON.stringify(obj);
      document.head.appendChild(script);
    });
  }, [title, description, path, image, schema, breadcrumbs, brand]);

  return null;
};
