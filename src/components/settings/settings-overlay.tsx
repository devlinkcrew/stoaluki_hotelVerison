"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useOverlay } from "@/contexts/overlay-context";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";

export function SettingsOverlay() {
  const { activeOverlay, closeOverlay } = useOverlay();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [archiveCount, setArchiveCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const isOpen = activeOverlay === "settings";

  useEffect(() => {
    if (isOpen) {
      fetchUserData();
    }
  }, [isOpen]);

  const fetchUserData = async () => {
    setIsLoading(true);
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setUser(null);
      setProfile(null);
      setIsLoading(false);
      return;
    }

    setUser(user);

    // Get profile
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    setProfile(profileData);

    // Get archive count
    const { count } = await supabase
      .from("user_archives")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);

    setArchiveCount(count ?? 0);
    setIsLoading(false);
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handlePremiumCheckout = async () => {
    setCheckoutError(null);
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok) {
        setCheckoutError(data.error ?? "決済の準備に失敗しました");
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setCheckoutError("決済ページの URL を取得できませんでした");
    } catch {
      setCheckoutError("通信エラーが発生しました");
    } finally {
      setCheckoutLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={closeOverlay}
      />

      {/* Overlay Content */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="h-full pt-20 pb-8 px-4 flex items-center justify-center overflow-y-auto">
          <div className="max-w-md w-full bg-[#2d5a4c] backdrop-blur-lg rounded-2xl shadow-2xl p-6 pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
            {/* Header */}
            <div className="mb-6 flex items-center justify-between">
              <h1 className="text-2xl font-bold text-white">設定</h1>
              <button
                onClick={closeOverlay}
                className="flex items-center gap-2 px-4 py-2 bg-white text-[#2d5a4c] rounded-full hover:bg-gray-50 transition-colors text-sm font-medium shadow-lg"
              >
                <CloseIcon className="w-4 h-4" />
                閉じる
              </button>
            </div>

            {/* Content */}
            {isLoading ? (
              <div className="space-y-4">
                <div className="bg-white/30 rounded-xl h-20 animate-pulse" />
                <div className="bg-white/30 rounded-xl h-24 animate-pulse" />
                <div className="bg-white/30 rounded-xl h-16 animate-pulse" />
              </div>
            ) : user && profile ? (
              <div className="space-y-6">
                {/* Avatar and Basic Info */}
                <div className="flex items-center gap-4 p-4 bg-white/20 rounded-xl">
                  {user.user_metadata?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Googleアカウント等の任意ドメインのアバターURL
                    <img
                      src={user.user_metadata.avatar_url}
                      alt=""
                      className="w-16 h-16 rounded-full"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-white/30 rounded-full flex items-center justify-center">
                      <UserIcon className="w-8 h-8 text-white" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate text-lg">
                      {profile.display_name || "名前未設定"}
                    </p>
                    <p className="text-sm text-white/80 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                {/* Account Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-white rounded-xl">
                    <p className="text-2xl font-bold text-[#2d5a4c]">
                      {archiveCount}
                    </p>
                    <p className="text-sm text-gray-600">お気に入り</p>
                  </div>
                  <div className="p-4 bg-white/20 rounded-xl">
                    <p className="text-sm font-medium text-white">
                      {profile.created_at
                        ? new Date(profile.created_at).toLocaleDateString(
                            "ja-JP",
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            }
                          )
                        : "-"}
                    </p>
                    <p className="text-sm text-white/80">登録日</p>
                  </div>
                </div>

                {/* Account Info */}
                <div className="space-y-3">
                  <h2 className="text-sm font-medium text-white/90">
                    アカウント情報
                  </h2>
                  <div className="bg-white/20 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-white/80">
                        メールアドレス
                      </span>
                      <span className="text-sm text-white">{user.email}</span>
                    </div>
                  </div>
                </div>

                {/* Logout Button */}
                <form action="/auth/signout" method="POST">
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white text-red-600 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                  >
                    <LogoutIcon className="w-5 h-5" />
                    ログアウト
                  </button>
                </form>
                {/* Delete Account Link */}
                <div className="pt-2 text-center">
                  <a
                    href="/settings/delete-account"
                    className="text-sm text-white/60 hover:text-white/90 underline transition-colors"
                  >
                    アカウントを削除する
                  </a>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-white/80">ログインしていません</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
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

function LogoutIcon({ className }: { className?: string }) {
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
        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
      />
    </svg>
  );
}
