-- ============================================
-- Migration: Restaurant ratings (Google + 食べログ平均)
-- Google評価: place_details_cache に再導入し、定期バッチ（cron）で鮮度管理
-- 食べログ評価: 公式APIが無く規約でスクレイピング禁止のため管理者が手動入力
-- ============================================

-- Google評価（変動するデータのため定期的な再取得が必要。004で一度削除したが、
-- ratingのみ復活させ、既存のGoogle Places APIコールに相乗りして取得する）
ALTER TABLE place_details_cache
  ADD COLUMN IF NOT EXISTS rating DECIMAL(2, 1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5)),
  ADD COLUMN IF NOT EXISTS user_ratings_total INTEGER CHECK (user_ratings_total IS NULL OR user_ratings_total >= 0);

COMMENT ON COLUMN place_details_cache.rating IS 'Google平均評価。last_fetched_atを鮮度の基準としてcronで定期再取得する';
COMMENT ON COLUMN place_details_cache.user_ratings_total IS 'Googleのレビュー件数';

-- 食べログ評価（管理者が食べログページを見て手動入力）
ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS tabelog_rating DECIMAL(2, 1) CHECK (tabelog_rating IS NULL OR (tabelog_rating >= 0 AND tabelog_rating <= 5));

COMMENT ON COLUMN restaurants.tabelog_rating IS '食べログの評価（食べログは規約でスクレイピング不可のため管理者が手動入力）';

-- restaurants_with_details ビューを再作成し、Google評価・食べログ評価・平均評価を追加
DROP VIEW IF EXISTS restaurants_with_details;

CREATE VIEW restaurants_with_details AS
SELECT
  r.*,
  -- Coordinates: prefer cache (from Google), fallback to manual
  COALESCE(p.latitude, r.manual_latitude) AS latitude,
  COALESCE(p.longitude, r.manual_longitude) AS longitude,
  -- Google評価（cronで定期更新されるキャッシュ値）
  p.rating AS google_rating,
  p.user_ratings_total AS google_rating_count,
  p.last_fetched_at AS google_rating_fetched_at,
  -- 表示用の平均評価（Google評価・食べログ評価のうちNULLでない方の平均を都度計算）
  ROUND(
    (COALESCE(p.rating, 0) + COALESCE(r.tabelog_rating, 0))
    / NULLIF(
        (CASE WHEN p.rating IS NOT NULL THEN 1 ELSE 0 END)
        + (CASE WHEN r.tabelog_rating IS NOT NULL THEN 1 ELSE 0 END),
        0
      ),
    1
  ) AS average_rating,
  -- AI analysis
  ai.summary_ja AS ai_summary,
  ai.scores AS ai_scores,
  ai.highlights AS ai_highlights,
  ai.recommended_for AS ai_recommended_for
FROM restaurants r
LEFT JOIN place_details_cache p ON r.google_place_id = p.place_id
LEFT JOIN ai_analysis ai ON r.id = ai.restaurant_id;
