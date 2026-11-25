-- ============================================
-- Migration: Add x_url and tiktok_url columns to restaurants table
-- ============================================

ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS x_url TEXT,
  ADD COLUMN IF NOT EXISTS tiktok_url TEXT;

COMMENT ON COLUMN restaurants.x_url IS 'Official or curator X (Twitter) URL';
COMMENT ON COLUMN restaurants.tiktok_url IS 'Official or curator TikTok URL';

-- Recreate view to include the new columns
DROP VIEW IF EXISTS restaurants_with_details;

CREATE VIEW restaurants_with_details AS
SELECT
  r.*,
  COALESCE(p.latitude, r.manual_latitude) AS latitude,
  COALESCE(p.longitude, r.manual_longitude) AS longitude,
  ai.summary_ja AS ai_summary,
  ai.scores AS ai_scores,
  ai.highlights AS ai_highlights,
  ai.recommended_for AS ai_recommended_for
FROM restaurants r
LEFT JOIN place_details_cache p ON r.google_place_id = p.place_id
LEFT JOIN ai_analysis ai ON r.id = ai.restaurant_id;
