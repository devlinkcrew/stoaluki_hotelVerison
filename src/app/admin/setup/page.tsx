"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface AdminStatus {
  isLoggedIn: boolean;
  isAdmin: boolean;
  hasAnyAdmin: boolean;
  userId?: string;
  email?: string;
  error?: string;
}

export default function AdminSetupPage() {
  const router = useRouter();
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const res = await fetch("/api/admin/setup");
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus({ isLoggedIn: false, isAdmin: false, hasAnyAdmin: false });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetup = async () => {
    setIsSettingUp(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/setup", { method: "POST" });
      const data = await res.json();

      if (data.error) {
        setMessage(data.error);
      } else {
        setMessage(data.message);
        // Redirect to admin dashboard after 2 seconds
        setTimeout(() => {
          router.push("/admin");
        }, 2000);
      }
    } catch {
      setMessage("エラーが発生しました");
    } finally {
      setIsSettingUp(false);
      checkStatus();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            管理者セットアップ
          </h1>
          <p className="text-gray-500">やどあるき管理画面の初期設定</p>
        </div>

        {!status?.isLoggedIn ? (
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-700">
              管理者を設定するには、まずログインしてください。
            </div>
            <Link
              href="/auth/login?redirectTo=/admin/setup"
              className="block w-full py-3 px-4 bg-[#2d5a4c] text-white text-center rounded-lg font-medium hover:bg-emerald-800 transition-colors"
            >
              ログイン
            </Link>
          </div>
        ) : status?.isAdmin ? (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-700">
              <p className="font-medium">管理者として設定済みです</p>
              <p className="text-sm mt-1">{status.email}</p>
            </div>
            <Link
              href="/admin"
              className="block w-full py-3 px-4 bg-[#2d5a4c] text-white text-center rounded-lg font-medium hover:bg-emerald-800 transition-colors"
            >
              管理画面へ
            </Link>
          </div>
        ) : status?.hasAnyAdmin ? (
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-700">
              <p className="font-medium">既に管理者が存在します</p>
              <p className="text-sm mt-1">
                既存の管理者に権限付与を依頼してください。
              </p>
            </div>
            <div className="text-sm text-gray-500">
              ログイン中: {status.email}
            </div>
            <Link
              href="/"
              className="block w-full py-3 px-4 border border-gray-300 text-gray-700 text-center rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              ホームに戻る
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-blue-700">
              <p className="font-medium">管理者が未設定です</p>
              <p className="text-sm mt-1">
                あなたを最初の管理者として設定できます。
              </p>
            </div>
            <div className="text-sm text-gray-500">
              ログイン中: {status?.email}
            </div>

            {message && (
              <div
                className={`rounded-lg p-4 ${
                  message.includes("エラー") || message.includes("失敗")
                    ? "bg-red-50 border border-red-200 text-red-700"
                    : "bg-green-50 border border-green-200 text-green-700"
                }`}
              >
                {message}
              </div>
            )}

            <button
              onClick={handleSetup}
              disabled={isSettingUp}
              className="w-full py-3 px-4 bg-[#2d5a4c] text-white rounded-lg font-medium hover:bg-emerald-800 transition-colors disabled:opacity-50"
            >
              {isSettingUp ? "設定中..." : "管理者として設定する"}
            </button>
          </div>
        )}

        <div className="mt-8 pt-6 border-t text-center">
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">
            ホームに戻る
          </Link>
        </div>
      </div>
    </div>
  );
}
