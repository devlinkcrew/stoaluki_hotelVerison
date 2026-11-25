-- ============================================
-- Migration: 003_collection_display.sql
-- Add is_displayed column to collections table
-- Only one collection can be displayed at a time
-- ============================================

-- Add is_displayed column (only one collection can be true)
ALTER TABLE collections
ADD COLUMN is_displayed BOOLEAN NOT NULL DEFAULT FALSE;

-- Create index for quick lookup of displayed collection
CREATE INDEX idx_collections_is_displayed ON collections(is_displayed) WHERE is_displayed = TRUE;

-- Function to ensure only one collection is displayed at a time
CREATE OR REPLACE FUNCTION ensure_single_displayed_collection()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_displayed = TRUE THEN
    -- Set all other collections to not displayed
    UPDATE collections
    SET is_displayed = FALSE
    WHERE id != NEW.id AND is_displayed = TRUE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to enforce single displayed collection
CREATE TRIGGER collections_single_displayed
  BEFORE INSERT OR UPDATE OF is_displayed ON collections
  FOR EACH ROW
  WHEN (NEW.is_displayed = TRUE)
  EXECUTE FUNCTION ensure_single_displayed_collection();
