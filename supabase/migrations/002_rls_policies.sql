-- ============================================
-- すとあるき (Storewalk) RLS Policies
-- Migration: 002_rls_policies.sql
-- ============================================

-- ============================================
-- HELPER FUNCTION: Check if current user is admin
-- ============================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================
-- Enable RLS on all tables
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_details_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_archives ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_analysis ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PROFILES POLICIES
-- ============================================

-- Users can view all profiles (for display purposes)
CREATE POLICY "profiles_select_all"
  ON profiles FOR SELECT
  TO authenticated
  USING (TRUE);

-- Users can only update their own profile (except role)
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())
  );

-- Only admins can change roles
CREATE POLICY "profiles_admin_update_role"
  ON profiles FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Profile creation handled by trigger
CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- ============================================
-- COLLECTIONS POLICIES
-- ============================================

-- Anyone can view active collections
CREATE POLICY "collections_select_active"
  ON collections FOR SELECT
  TO anon, authenticated
  USING (status = 'active');

-- Admins can view all collections
CREATE POLICY "collections_select_admin"
  ON collections FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only admins can manage collections
CREATE POLICY "collections_insert_admin"
  ON collections FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "collections_update_admin"
  ON collections FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "collections_delete_admin"
  ON collections FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================
-- RESTAURANTS POLICIES
-- ============================================

-- Anyone can view published restaurants
CREATE POLICY "restaurants_select_published"
  ON restaurants FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

-- Admins can view all restaurants
CREATE POLICY "restaurants_select_admin"
  ON restaurants FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only admins can manage restaurants
CREATE POLICY "restaurants_insert_admin"
  ON restaurants FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "restaurants_update_admin"
  ON restaurants FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "restaurants_delete_admin"
  ON restaurants FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================
-- COLLECTION_RESTAURANTS POLICIES
-- ============================================

-- Anyone can view links to published restaurants in active collections
CREATE POLICY "collection_restaurants_select_public"
  ON collection_restaurants FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM collections c
      WHERE c.id = collection_id AND c.status = 'active'
    )
    AND EXISTS (
      SELECT 1 FROM restaurants r
      WHERE r.id = restaurant_id AND r.status = 'published'
    )
  );

-- Admins can view all
CREATE POLICY "collection_restaurants_select_admin"
  ON collection_restaurants FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only admins can manage
CREATE POLICY "collection_restaurants_insert_admin"
  ON collection_restaurants FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "collection_restaurants_update_admin"
  ON collection_restaurants FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "collection_restaurants_delete_admin"
  ON collection_restaurants FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================
-- PLACE_DETAILS_CACHE POLICIES
-- ============================================

-- Anyone can read cache (needed for displaying restaurant details)
CREATE POLICY "place_details_cache_select_public"
  ON place_details_cache FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Only admins can write to cache
CREATE POLICY "place_details_cache_insert_admin"
  ON place_details_cache FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "place_details_cache_update_admin"
  ON place_details_cache FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "place_details_cache_delete_admin"
  ON place_details_cache FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================
-- USER_ARCHIVES POLICIES
-- ============================================

-- Users can only view their own archives
CREATE POLICY "user_archives_select_own"
  ON user_archives FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can only insert to their own archives
CREATE POLICY "user_archives_insert_own"
  ON user_archives FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can only update their own archives
CREATE POLICY "user_archives_update_own"
  ON user_archives FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can only delete from their own archives
CREATE POLICY "user_archives_delete_own"
  ON user_archives FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Admins can view all archives (for analytics)
CREATE POLICY "user_archives_select_admin"
  ON user_archives FOR SELECT
  TO authenticated
  USING (is_admin());

-- ============================================
-- AI_ANALYSIS POLICIES
-- ============================================

-- Anyone can read AI analysis for published restaurants
CREATE POLICY "ai_analysis_select_public"
  ON ai_analysis FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM restaurants r
      WHERE r.id = restaurant_id AND r.status = 'published'
    )
  );

-- Admins can view all AI analysis
CREATE POLICY "ai_analysis_select_admin"
  ON ai_analysis FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only admins can manage AI analysis
CREATE POLICY "ai_analysis_insert_admin"
  ON ai_analysis FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "ai_analysis_update_admin"
  ON ai_analysis FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "ai_analysis_delete_admin"
  ON ai_analysis FOR DELETE
  TO authenticated
  USING (is_admin());
