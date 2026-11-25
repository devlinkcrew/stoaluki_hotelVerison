"use client";

import { createClient } from "@/lib/supabase/client";
import { EmailOtpLogin } from "@/components/auth/email-otp-login";
import { useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";

function LoginFormContent() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Googleログインボタンは一時的に非表示（下記JSXコメントアウト参照）だがハンドラは維持
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/";

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Googleログインボタンは一時的に非表示（下記JSXコメントアウト参照）だがハンドラは維持
  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?redirectTo=${encodeURIComponent(redirectTo)}`,
        },
      });

      if (error) {
        throw error;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログインに失敗しました");
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white/85 backdrop-blur-lg rounded-2xl shadow-2xl p-6 pointer-events-auto">
      {/* Page Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ログイン</h1>
          <p className="text-sm text-gray-500 mt-1">
            アカウントにログインしてください
          </p>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 px-4 py-2 bg-[#2d5a4c] text-white rounded-full hover:bg-emerald-800 transition-colors text-sm font-medium shadow-lg"
        >
          <CloseIcon className="w-4 h-4" />
          閉じる
        </Link>
      </div>

      {/* Login Content */}
      <div className="space-y-6">
        {/* Logo */}
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl overflow-hidden">
            <Image
              src="/logo.png"
              alt="やどあるき"
              width={64}
              height={64}
              className="w-full h-full object-cover"
            />
          </div>
          <p className="text-gray-600">厳選されたホテル・旅館を発見しよう</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <EmailOtpLogin theme="page" redirectTo={redirectTo} />

        {/* Info */}
        <div className="p-4 bg-emerald-50 rounded-xl">
          <h3 className="text-sm font-medium text-emerald-900 mb-2">
            ログインするとできること
          </h3>
          <ul className="text-sm text-emerald-800 space-y-1">
            <li className="flex items-center gap-2">
              <HeartIcon className="w-4 h-4" />
              お気に入りのホテル・旅館を保存
            </li>
            <li className="flex items-center gap-2">
              <UserIcon className="w-4 h-4" />
              プロフィールの設定
            </li>
          </ul>
        </div>

        {/* Skip Login */}
        <div className="text-center">
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-gray-700 underline"
          >
            ログインせずに続ける
          </Link>
        </div>
      </div>
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto bg-white/85 backdrop-blur-lg rounded-2xl shadow-2xl p-6 pointer-events-auto">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2d5a4c]"></div>
          </div>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
      />
    </svg>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );
}
