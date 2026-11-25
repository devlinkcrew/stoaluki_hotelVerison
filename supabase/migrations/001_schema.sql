-- ============================================
-- すとあるき (Storewalk) Database Schema
-- Migration: 001_schema.sql
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ENUM TYPES
-- ============================================

CREATE TYPE user_role AS ENUM ('admin', 'member');
CREATE TYPE collection_status AS ENUM ('draft', 'active', 'archived');
CREATE TYPE restaurant_status AS ENUM ('draft', 'published', 'hidden');

-- ============================================
-- HELPER FUNCTION: Auto-update updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TABLE 1: profiles
-- Links to Supabase Auth (auth.users)
-- ============================================

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_role ON profiles(role);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE 2: collections
-- Monthly themed collections for restaurants
-- ============================================

CREATE TABLE collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  cover_image_url TEXT,
  status collection_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_collections_status ON collections(status);
CREATE INDEX idx_collections_slug ON collections(slug);

CREATE TRIGGER collections_updated_at
  BEFORE UPDATE ON collections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE 3: restaurants
-- Permanent admin-curated restaurant data
-- NOT derived from Google, so no cache expiry
-- ============================================

CREATE TABLE restaurants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Google Places identification (nullable for manual entries)
  google_place_id TEXT UNIQUE,

  -- Admin-curated data (permanent, not from Google)
  name TEXT NOT NULL,
  official_url TEXT,
  instagram_url TEXT,
  tabelog_url TEXT,

  -- Curation metadata
  selection_reason TEXT,
  curator_notes TEXT,

  -- Categorization
  theme_category TEXT[],
  cuisine_type TEXT,
  price_range INTEGER CHECK (price_range BETWEEN 1 AND 4),

  -- Status and visibility
  status restaurant_status NOT NULL DEFAULT 'draft',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,

  -- Manual location (if no Google place_id or override needed)
  manual_address TEXT,
  manual_latitude DECIMAL(10, 8),
  manual_longitude DECIMAL(11, 8),

  -- Audit fields
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_restaurants_google_place_id ON restaurants(google_place_id);
CREATE INDEX idx_restaurants_status ON restaurants(status);
CREATE INDEX idx_restaurants_theme_category ON restaurants USING GIN(theme_category);
CREATE INDEX idx_restaurants_is_featured ON restaurants(is_featured) WHERE is_featured = TRUE;

CREATE TRIGGER restaurants_updated_at
  BEFORE UPDATE ON restaurants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE 4: collection_restaurants
-- Junction table linking collections to restaurants
-- ============================================

CREATE TABLE collection_restaurants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  highlight_text TEXT,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  added_by UUID REFERENCES profiles(id) ON DELETE SET NULL,

  UNIQUE(collection_id, restaurant_id)
);

CREATE INDEX idx_collection_restaurants_collection ON collection_restaurants(collection_id);
CREATE INDEX idx_collection_restaurants_restaurant ON collection_restaurants(restaurant_id);

-- ============================================
-- TABLE 5: place_details_cache
-- Google Places API cached data (30-day limit)
-- ============================================

CREATE TABLE place_details_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Google Places identification
  place_id TEXT UNIQUE NOT NULL,

  -- Basic info (from Google)
  name TEXT,
  formatted_address TEXT,
  formatted_phone_number TEXT,
  website TEXT,

  -- Location data
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),

  -- Ratings and reviews
  rating DECIMAL(2, 1),
  user_ratings_total INTEGER,
  price_level INTEGER,

  -- Status
  business_status TEXT,

  -- Opening hours (JSONB for flexibility)
  opening_hours JSONB,

  -- Photo references (NOT URLs - must use Places Photos API)
  photo_references JSONB,

  -- Reviews from Google
  reviews JSONB,

  -- Google Maps URL
  url TEXT,

  -- Cache management (CRITICAL for Google compliance)
  last_fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fetch_count INTEGER NOT NULL DEFAULT 1,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_place_details_cache_place_id ON place_details_cache(place_id);
CREATE INDEX idx_place_details_cache_last_fetched ON place_details_cache(last_fetched_at ASC);

CREATE TRIGGER place_details_cache_updated_at
  BEFORE UPDATE ON place_details_cache
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE 6: user_archives
-- User's saved/favorited restaurants
-- ============================================

CREATE TABLE user_archives (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  personal_note TEXT,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id, restaurant_id)
);

CREATE INDEX idx_user_archives_user ON user_archives(user_id);
CREATE INDEX idx_user_archives_restaurant ON user_archives(restaurant_id);
CREATE INDEX idx_user_archives_user_archived ON user_archives(user_id, archived_at DESC);

CREATE TRIGGER user_archives_updated_at
  BEFORE UPDATE ON user_archives
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE 7: ai_analysis
-- Gemini AI-generated content
-- ============================================

CREATE TABLE ai_analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,

  -- AI-generated content
  summary_ja TEXT,

  -- AI-generated scores (JSONB for flexibility)
  scores JSONB,

  -- Detailed analysis
  highlights TEXT[],
  recommended_for TEXT[],

  -- AI metadata
  model_version TEXT,
  prompt_version TEXT,

  -- Generation tracking
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_analysis_restaurant ON ai_analysis(restaurant_id);
CREATE UNIQUE INDEX idx_ai_analysis_restaurant_unique ON ai_analysis(restaurant_id);

CREATE TRIGGER ai_analysis_updated_at
  BEFORE UPDATE ON ai_analysis
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VIEW: restaurants_with_details
-- Convenience view joining restaurants with cache
-- ============================================

CREATE VIEW restaurants_with_details AS
SELECT
  r.*,
  p.name AS google_name,
  p.formatted_address,
  p.formatted_phone_number,
  p.latitude,
  p.longitude,
  p.rating AS google_rating,
  p.user_ratings_total,
  p.opening_hours,
  p.photo_references,
  p.business_status,
  p.last_fetched_at AS cache_last_fetched,
  CASE
    WHEN p.last_fetched_at < NOW() - INTERVAL '30 days' THEN TRUE
    ELSE FALSE
  END AS cache_is_stale,
  ai.summary_ja AS ai_summary,
  ai.scores AS ai_scores,
  ai.highlights AS ai_highlights
FROM restaurants r
LEFT JOIN place_details_cache p ON r.google_place_id = p.place_id
LEFT JOIN ai_analysis ai ON r.id = ai.restaurant_id;

-- ============================================
-- FUNCTION: Auto-create profile on user signup
-- ============================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      split_part(NEW.email, '@', 1)
    ),
    'member'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- ============================================
-- FUNCTION: Get stale cache entries needing refresh
-- ============================================

CREATE OR REPLACE FUNCTION get_stale_cache_entries(limit_count INTEGER DEFAULT 100)
RETURNS TABLE (
  place_id TEXT,
  restaurant_id UUID,
  last_fetched_at TIMESTAMPTZ,
  days_stale INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.place_id,
    r.id AS restaurant_id,
    p.last_fetched_at,
    EXTRACT(DAY FROM NOW() - p.last_fetched_at)::INTEGER AS days_stale
  FROM place_details_cache p
  INNER JOIN restaurants r ON r.google_place_id = p.place_id
  WHERE p.last_fetched_at < NOW() - INTERVAL '30 days'
  ORDER BY p.last_fetched_at ASC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- FUNCTION: Toggle restaurant archive status
-- ============================================

CREATE OR REPLACE FUNCTION toggle_archive(p_restaurant_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM user_archives
    WHERE user_id = auth.uid() AND restaurant_id = p_restaurant_id
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM user_archives
    WHERE user_id = auth.uid() AND restaurant_id = p_restaurant_id;
    RETURN FALSE;
  ELSE
    INSERT INTO user_archives (user_id, restaurant_id)
    VALUES (auth.uid(), p_restaurant_id);
    RETURN TRUE;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
