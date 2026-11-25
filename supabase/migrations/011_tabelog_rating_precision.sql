-- ============================================
-- Migration: 食べログ評価を小数第2位まで入力可能にする
-- DECIMAL(2,1)（小数第1位まで）だと2桁目が四捨五入で消えるため、
-- DECIMAL(3,2)（例: 3.25, 5.00）に広げる
--
-- restaurants_with_details ビューがこの列に依存しているため、
-- 先にビューを削除してからカラム型を変更し、同じ定義で再作成する
-- ============================================

DROP VIEW IF EXISTS restaurants_with_details;

ALTER TABLE restaurants
  ALTER COLUMN tabelog_rating TYPE DECIMAL(3, 2);

CREATE VIEW restaurants_with_details AS
SELECT
  r.*,
  COALESCE(p.latitude, r.manual_latitude) AS latitude,
  COALESCE(p.longitude, r.manual_longitude) AS longitude,
  p.rating AS google_rating,
  p.user_ratings_total AS google_rating_count,
  p.last_fetched_at AS google_rating_fetched_at,
  ROUND(
    (COALESCE(p.rating, 0) + COALESCE(r.tabelog_rating, 0))
    / NULLIF(
        (CASE WHEN p.rating IS NOT NULL THEN 1 ELSE 0 END)
        + (CASE WHEN r.tabelog_rating IS NOT NULL THEN 1 ELSE 0 END),
        0
      ),
    2
  ) AS average_rating,
  ai.summary_ja AS ai_summary,
  ai.scores AS ai_scores,
  ai.highlights AS ai_highlights,
  ai.recommended_for AS ai_recommended_for
FROM restaurants r
LEFT JOIN place_details_cache p ON r.google_place_id = p.place_id
LEFT JOIN ai_analysis ai ON r.id = ai.restaurant_id;
