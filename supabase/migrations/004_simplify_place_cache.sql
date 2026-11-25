-- ============================================
-- Migration: Simplify place_details_cache for Google ToS compliance
-- Only store data that can be cached indefinitely:
-- - place_id (required for API calls)
-- - latitude/longitude (geographic coordinates)
-- ============================================

-- First, drop the view that depends on place_details_cache columns
DROP VIEW IF EXISTS restaurants_with_details;

-- Drop columns that require 30-day refresh
ALTER TABLE place_details_cache
  DROP COLUMN IF EXISTS name,
  DROP COLUMN IF EXISTS formatted_address,
  DROP COLUMN IF EXISTS formatted_phone_number,
  DROP COLUMN IF EXISTS website,
  DROP COLUMN IF EXISTS rating,
  DROP COLUMN IF EXISTS user_ratings_total,
  DROP COLUMN IF EXISTS price_level,
  DROP COLUMN IF EXISTS business_status,
  DROP COLUMN IF EXISTS opening_hours,
  DROP COLUMN IF EXISTS photo_references,
  DROP COLUMN IF EXISTS reviews,
  DROP COLUMN IF EXISTS url;

-- Keep: id, place_id, latitude, longitude, last_fetched_at, fetch_count, created_at, updated_at

-- Add comment explaining the schema
COMMENT ON TABLE place_details_cache IS 'Stores only Google Place ID and coordinates (data that can be cached indefinitely per Google ToS). Other restaurant details should be manually curated in the restaurants table.';

-- ============================================
-- Add manual curation fields to restaurants table
-- (Previously fetched from Google, now manually managed)
-- ============================================

-- Phone number
ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS phone_number TEXT;

-- Opening hours (text description, e.g., "11:00-22:00, 日曜定休")
ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS opening_hours TEXT;

-- Photo URL (manually uploaded or external URL)
ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- Short description (manually written)
ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS description TEXT;

COMMENT ON COLUMN restaurants.phone_number IS 'Manually entered phone number';
COMMENT ON COLUMN restaurants.opening_hours IS 'Manually entered opening hours (e.g., 11:00-22:00, 日曜定休)';
COMMENT ON COLUMN restaurants.photo_url IS 'Manually uploaded photo URL or external image URL';
COMMENT ON COLUMN restaurants.description IS 'Manually written short description of the restaurant';

-- ============================================
-- Recreate restaurants_with_details view
-- Now uses manual fields from restaurants + coordinates from cache
-- ============================================

CREATE VIEW restaurants_with_details AS
SELECT
  r.*,
  -- Coordinates: prefer cache (from Google), fallback to manual
  COALESCE(p.latitude, r.manual_latitude) AS latitude,
  COALESCE(p.longitude, r.manual_longitude) AS longitude,
  -- AI analysis
  ai.summary_ja AS ai_summary,
  ai.scores AS ai_scores,
  ai.highlights AS ai_highlights,
  ai.recommended_for AS ai_recommended_for
FROM restaurants r
LEFT JOIN place_details_cache p ON r.google_place_id = p.place_id
LEFT JOIN ai_analysis ai ON r.id = ai.restaurant_id;
