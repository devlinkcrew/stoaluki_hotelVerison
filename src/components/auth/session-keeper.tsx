"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { shouldRefreshSession } from "@/lib/supabase/session";

/** 連続する focus イベントで何度も確認しないための最小間隔 */
const MIN_CHECK_INTERVAL_MS = 30 * 1000;
/** 画面表示中の定期確認間隔 */
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

/**
 * ログイン状態を維持するためのセッション管理コンポーネント。
 *
 * モバイルアプリ（特に Android の WebView / アプリ内ブラウザ）では、
 * バックグラウンド中に JS のタイマーが停止してアクセストークンの自動更新が
 * 走らないことがある。そのまま復帰すると期限切れトークンで API を呼び、
 * ログインし直しを求められるため、復帰時・オンライン復帰時・一定間隔で
 * セッションを確認し、期限切れ間近ならリフレッシュトークンで更新する。
 */
export function SessionKeeper() {
  useEffect(() => {
    const supabase = createClient();
    let disposed = false;
    let inFlight = false;
    let lastCheckedAt = 0;

    const refreshIfNeeded = async () => {
      if (disposed || inFlight) return;
      // 非表示中は無駄な通信をしない（表示に戻ったときのイベントで再確認する）
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastCheckedAt < MIN_CHECK_INTERVAL_MS) return;

      lastCheckedAt = Date.now();
      inFlight = true;

      try {
        // バックグラウンド中に停止していた自動更新タイマーを再開する
        await supabase.auth.startAutoRefresh();

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session && shouldRefreshSession(session.expires_at)) {
          await supabase.auth.refreshSession();
        }
      } catch {
        // オフライン時などは失敗する。次回の復帰・オンライン復帰イベントで再試行する。
        lastCheckedAt = 0;
      } finally {
        inFlight = false;
      }
    };

    const handleResume = () => {
      void refreshIfNeeded();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshIfNeeded();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleResume);
    window.addEventListener("pageshow", handleResume);
    window.addEventListener("online", handleResume);

    void refreshIfNeeded();

    const intervalId = window.setInterval(() => {
      void refreshIfNeeded();
    }, CHECK_INTERVAL_MS);

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleResume);
      window.removeEventListener("pageshow", handleResume);
      window.removeEventListener("online", handleResume);
      window.clearInterval(intervalId);
    };
  }, []);

  return null;
}
