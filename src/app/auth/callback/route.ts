import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

/**
 * Auth callback - 2種類のフローに対応
 * 1. PKCE (Google OAuth等): `?code=xxx` を exchangeCodeForSession で処理
 * 2. OTP / Email confirmation (メールリンク): `?token_hash=xxx&type=yyy` を verifyOtp で処理
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const redirectTo = searchParams.get("redirectTo") || "/";

  const supabase = await createClient();

  const buildRedirect = (target: string) => {
    const forwardedHost = request.headers.get("x-forwarded-host");
    const isLocalEnv = process.env.NODE_ENV === "development";
    if (isLocalEnv) {
      return NextResponse.redirect(`${origin}${target}`);
    } else if (forwardedHost) {
      return NextResponse.redirect(`https://${forwardedHost}${target}`);
    } else {
      return NextResponse.redirect(`${origin}${target}`);
    }
  };

  // 1. PKCE フロー（Google OAuth）
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return buildRedirect(redirectTo);
    }
  }

  // 2. OTP / Email 確認フロー（サインアップ時の「Confirm your mail」リンク等）
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return buildRedirect(redirectTo);
    }
  }

  // 失敗時
  return NextResponse.redirect(`${origin}/auth/login?error=auth_failed`);
}
