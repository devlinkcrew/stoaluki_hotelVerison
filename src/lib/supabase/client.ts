import { createBrowserClient } from "@supabase/ssr";

/**
 * ブラウザ用 Supabase クライアント。
 *
 * ログイン状態を長期間保持するため、以下を明示的に有効化する。
 * - persistSession: セッションを Cookie に保存する（@supabase/ssr の既定値は maxAge 400 日）
 * - autoRefreshToken: アクセストークンを期限切れ前に自動更新する
 * - detectSessionInUrl: メール内リンクからのセッション復元に対応する
 *
 * Cookie はミドルウェア・サーバーコンポーネントでも参照されるため、
 * localStorage ではなく Cookie をストレージとして使用する。
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      isSingleton: true,
      cookieOptions: {
        path: "/",
        sameSite: "lax",
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }
  );
}
