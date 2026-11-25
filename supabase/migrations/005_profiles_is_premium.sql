-- Premium subscription flag (updated by Stripe webhooks)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_premium BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN profiles.is_premium IS 'Stripe プレミアムサブスク有効時 true（Webhook で更新）';
