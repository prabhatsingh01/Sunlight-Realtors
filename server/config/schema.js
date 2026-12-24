const initSchema = async (pool) => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'editor')),
      last_login_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS auth_codes (
      user_id TEXT NOT NULL,
      purpose TEXT NOT NULL CHECK (purpose IN ('otp', 'reset')),
      code_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, purpose)
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      builder TEXT NOT NULL DEFAULT 'Sunlight Partners',
      price_display TEXT NOT NULL,
      price_numeric_lakhs DOUBLE PRECISION NOT NULL DEFAULT 0,
      location TEXT NOT NULL,
      bedrooms TEXT NOT NULL DEFAULT 'NA',
      bathrooms TEXT NOT NULL DEFAULT 'NA',
      parking TEXT NOT NULL DEFAULT 'NA',
      configuration TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'NEW LAUNCH',
      unit_details TEXT NOT NULL DEFAULT 'NA',
      published_date TEXT NOT NULL DEFAULT '',
      agent_email TEXT NOT NULL DEFAULT 'sunlightrealtors@gmail.com',
      whatsapp_number TEXT NOT NULL DEFAULT '918210025303',
      featured BOOLEAN NOT NULL DEFAULT TRUE,
      cover_image TEXT NOT NULL DEFAULT '/images/apartments.jpg',
      hero_banner_image TEXT NOT NULL DEFAULT '/images/gic-township.jpg',
      gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
      video_walkthrough_url TEXT NOT NULL DEFAULT '',
      floor_plan_preview_image TEXT NOT NULL DEFAULT '/images/floorplan-preview.svg',
      floor_plan_brochure_url TEXT NOT NULL DEFAULT '',
      overview_title TEXT NOT NULL DEFAULT 'Project Overview',
      overview_image TEXT NOT NULL DEFAULT '/images/hero-home.jpg',
      overview_points JSONB NOT NULL DEFAULT '[]'::jsonb,
      concept_tagline TEXT NOT NULL DEFAULT '',
      concept_title TEXT NOT NULL DEFAULT 'Project Concept',
      concept_description TEXT NOT NULL DEFAULT '',
      concept_image TEXT NOT NULL DEFAULT '/images/builder-floors.jpg',
      highlights_title TEXT NOT NULL DEFAULT 'HIGHLIGHTS',
      highlights_image TEXT NOT NULL DEFAULT '/images/commercial-hub.jpg',
      highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
      location_title TEXT NOT NULL DEFAULT 'Location',
      map_embed_url TEXT NOT NULL DEFAULT 'https://maps.google.com/maps?q=Sector+52+Gurugram&t=&z=13&ie=UTF8&iwloc=&output=embed',
      location_advantages JSONB NOT NULL DEFAULT '[]'::jsonb,
      development_title TEXT NOT NULL DEFAULT 'Development Details',
      development_image TEXT NOT NULL DEFAULT '/images/gic-township.jpg',
      development_details JSONB NOT NULL DEFAULT '[]'::jsonb,
      amenities_title TEXT NOT NULL DEFAULT 'Sports & Outdoor Amenities',
      amenities_image TEXT NOT NULL DEFAULT '/images/hero-home.jpg',
      amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      views_count INTEGER NOT NULL DEFAULT 0,
      enquiries_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_properties_category ON properties (category);
    CREATE INDEX IF NOT EXISTS idx_properties_builder ON properties (builder);
    CREATE INDEX IF NOT EXISTS idx_properties_price ON properties (price_numeric_lakhs);
    CREATE INDEX IF NOT EXISTS idx_properties_location ON properties (location);
    CREATE INDEX IF NOT EXISTS idx_properties_status ON properties (status);
    CREATE INDEX IF NOT EXISTS idx_properties_featured ON properties (featured);

    CREATE TABLE IF NOT EXISTS site_contents (
      id TEXT PRIMARY KEY,
      key TEXT NOT NULL UNIQUE DEFAULT 'main',
      brand JSONB NOT NULL DEFAULT '{}'::jsonb,
      home_hero JSONB NOT NULL DEFAULT '{}'::jsonb,
      pillars JSONB NOT NULL DEFAULT '[]'::jsonb,
      building_dreams JSONB NOT NULL DEFAULT '{}'::jsonb,
      why_choose_us JSONB NOT NULL DEFAULT '{}'::jsonb,
      feedback_section JSONB NOT NULL DEFAULT '{}'::jsonb,
      contact_page JSONB NOT NULL DEFAULT '{}'::jsonb,
      categories JSONB NOT NULL DEFAULT '[]'::jsonb,
      builders JSONB NOT NULL DEFAULT '[]'::jsonb,
      footer JSONB NOT NULL DEFAULT '{}'::jsonb,
      smtp_config JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      mobile_number TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      source_page TEXT NOT NULL DEFAULT 'Contact Us',
      property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
      property_title TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'closed')),
      replies JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries (status);
    CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON enquiries (created_at DESC);

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL CHECK (event_type IN ('page_view', 'property_view', 'whatsapp_click', 'floorplan_request', 'enquiry_submit')),
      path TEXT NOT NULL DEFAULT '/',
      property_slug TEXT NOT NULL DEFAULT '',
      property_title TEXT NOT NULL DEFAULT '',
      referrer TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events (event_type);
    CREATE INDEX IF NOT EXISTS idx_analytics_property_slug ON analytics_events (property_slug);
    CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events (created_at DESC);
  `);
};

module.exports = { initSchema };
