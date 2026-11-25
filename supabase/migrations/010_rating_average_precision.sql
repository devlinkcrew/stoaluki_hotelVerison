-- ============================================
-- Migration: average_rating の丸め精度を小数第2位に変更
-- Google評価・食べログ評価はいずれも小数第1位のため、平均は
-- 小数第2位が"5"になる場合のみ発生する（例: (3.1+3.4)/2=3.25）。
-- 表示側で「2桁目が5の時だけ2桁表示」を行うため、DB側では
-- 小数第1位で丸めず第2位までの値を渡す。
-- ============================================

CREATE OR REPLACE VIEW restaurants_with_details AS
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
