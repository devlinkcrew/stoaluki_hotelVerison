"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

type EmailOtpLoginProps = {
  /** `login-form`（白カード）か `login-overlay`（ブランドカラー背景）かで見た目を切り替える */
  theme: "page" | "overlay";
  /** `onSuccess` 未指定時の遷移先 */
  redirectTo: string;
  /** 指定時はセッション確立後にこれだけ呼ぶ（オーバーレイ閉じる等） */
  onSuccess?: () => void;
};

export function EmailOtpLogin({
  theme,
  redirectTo,
  onSuccess,
}: EmailOtpLoginProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [phase, setPhase] = useState<"email" | "otp">("email");
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOverlay = theme === "overlay";

  const labelClass = isOverlay
    ? "block text-sm font-medium text-white/90 mb-1.5"
    : "block text-sm font-medium text-gray-700 mb-1.5";

  const inputClass = isOverlay
    ? "w-full px-4 py-3 rounded-xl bg-white text-[#171717] placeholder:text-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-white/80"
    : "w-full px-4 py-3 rounded-xl border border-emerald-200 bg-white text-[#171717] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/40";

  const secondaryBtnClass = isOverlay
    ? "text-sm text-white/90 hover:text-white underline-offset-2 hover:underline"
    : "text-sm text-[#2d5a4c] hover:text-emerald-800 underline-offset-2 hover:underline";

  const primaryBtnClass = isOverlay
    ? "w-full flex items-center justify-center px-4 py-3 rounded-xl bg-white text-gray-800 font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#2d5a4c] focus:ring-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
    : "w-full flex items-center justify-center px-4 py-3 rounded-xl font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm";

  const primaryBtnStyle =
    theme === "page" ? { backgroundColor: "#2d5a4c" } : undefined;

  const hintClass = isOverlay ? "text-xs text-white/75" : "text-xs text-gray-500";

  const finishLogin = useCallback(() => {
    if (onSuccess) {
      onSuccess();
      return;
    }
    router.push(redirectTo);
    router.refresh();
  }, [onSuccess, redirectTo, router]);

  const handleSendOtp = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setError("メールアドレスを入力してください。");
      return;
    }

    setError(null);
    setIsSending(true);

    const supabase = createClient();
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: {
        shouldCreateUser: true,
        data: { otp_type: "email" },
        // 新規ユーザーでSupabaseが確認メール（token_hashリンク）を送る場合の戻り先
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setIsSending(false);

    if (otpError) {
      setError(`送信エラー: ${otpError.message}`);
      return;
    }

    setPhase("otp");
    setOtpCode("");
  };

  const handleVerifyOtp = async () => {
    const trimmedEmail = email.trim();
    const token = otpCode.trim();

    if (!trimmedEmail) {
      setError("メールアドレスを入力してください。");
      return;
    }
    if (!/^\d{6,8}$/.test(token)) {
      setError("メールに届いたコード（6〜8桁の数字）を入力してください。");
      return;
    }

    setError(null);
    setIsVerifying(true);

    const supabase = createClient();
    const {
      data: verifyData,
      error: verifyError,
    } = await supabase.auth.verifyOtp({
      email: trimmedEmail,
      token,
      type: "email",
    });

    setIsVerifying(false);

    if (verifyError) {
      setError(
        `認証エラー: メールに届いたコードが間違っているか、有効期限が切れています。${verifyError.message}`
      );
      return;
    }

    // セッション（リフレッシュトークン）が確立できたことを確認してからログイン完了とする
    if (!verifyData.session) {
      setError(
        "ログイン状態を保存できませんでした。ブラウザの Cookie 設定を確認して、もう一度お試しください。"
      );
      return;
    }

    finishLogin();
  };

  const handleBackToEmail = () => {
    setPhase("email");
    setOtpCode("");
    setError(null);
  };

  return (
    <div
      className={`space-y-4 pt-2 border-t ${isOverlay ? "border-white/25" : "border-emerald-200/80"}`}
    >
      <p
        className={
          isOverlay
            ? "text-center text-sm text-white/80"
            : "text-center text-sm text-gray-500"
        }
      >
        または
      </p>

      <div>
        <h3
          className={
            isOverlay
              ? "text-sm font-semibold text-white mb-3"
              : "text-sm font-semibold text-gray-800 mb-3"
          }
        >
          メールでログイン
        </h3>

        {phase === "email" ? (
          <div className="space-y-3">
            <div>
              <label htmlFor="otp-email" className={labelClass}>
                メールアドレス
              </label>
              <input
                id="otp-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSending}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={isSending}
              className={primaryBtnClass}
              style={primaryBtnStyle}
            >
              {isSending ? "送信中..." : "認証コードを送る"}
            </button>
            <p className={hintClass}>
              メールに届いたコードを入力してログインします。マジックリンクではなく数字のコードを使ってください。一度ログインすると、次回以降はログイン状態が保持されます。
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className={isOverlay ? "text-sm text-white/90" : "text-sm text-gray-600"}>
              <span className="font-medium">{email.trim()}</span>{" "}
              に認証コードを送信しました。メールに届いたコードを入力してください。
            </p>
            <div>
              <label htmlFor="otp-code" className={labelClass}>
                認証コード
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                disabled={isVerifying}
                placeholder="12345678"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={isVerifying}
              className={primaryBtnClass}
              style={primaryBtnStyle}
            >
              {isVerifying ? "確認中..." : "ログイン"}
            </button>
            <button
              type="button"
              onClick={handleBackToEmail}
              disabled={isVerifying}
              className={`w-full text-center ${secondaryBtnClass}`}
            >
              メールアドレスを変更
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          className={
            isOverlay
              ? "p-3 bg-red-100 border border-red-200 rounded-lg text-red-800 text-sm"
              : "p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
          }
        >
          {error}
        </div>
      )}
    </div>
  );
}
