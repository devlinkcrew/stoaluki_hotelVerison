"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useOverlay } from "@/contexts/overlay-context";
import { Sidebar } from "@/components/layout/sidebar";
import type { User } from "@supabase/supabase-js";

interface HeaderProps {
  position?: "top" | "bottom";
  showAds?: boolean;
}

export function Header({ position = "top", showAds = false }: HeaderProps) {
  const isBottom = position === "bottom";
  // 広告バナー（h-10）表示時はメニューボタン等がバナーに隠れないよう下にずらす
  const topOffsetClass = showAds ? "top-14" : "top-4";
  const [user, setUser] = useState<User | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { openOverlay, isAvailable: hasOverlay, activeOverlay } = useOverlay();
  const hideFloatingNav = isSidebarOpen || activeOverlay !== null;

  useEffect(() => {
    const supabase = createClient();

    // Get initial session and check admin role
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
    };

    checkUser();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleCurrentLocation = () => {
    window.dispatchEvent(new Event("requestCurrentLocation"));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsSidebarOpen(true)}
        className={`fixed ${topOffsetClass} left-4 z-50 flex items-center justify-center w-10 h-10 rounded-full shadow-lg hover:brightness-90 transition-colors`}
        style={{ backgroundColor: "#2d5a4c" }}
        aria-label="メニューを開く"
      >
        <HamburgerIcon className="w-5 h-5 text-white" />
      </button>

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Floating Navigation — hidden while sidebar or any overlay is open */}
      {!hideFloatingNav && (
        <div
          className={`fixed ${isBottom ? "bottom-4" : topOffsetClass} left-1/2 -translate-x-1/2 z-50`}
          style={isBottom ? { bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" } : undefined}
        >
          <nav className="flex items-center rounded-full shadow-lg p-1" style={{ backgroundColor: "#2d5a4c" }}>
            <div className="flex items-center px-3 py-1.5">
              <Image
                src="/logo.png"
                alt="やどあるき"
                width={20}
                height={20}
                className="w-5 h-5 rounded"
              />
            </div>
            {user && (
              <>
                <span className="text-white/50">|</span>
                {hasOverlay ? (
                  <button
                    onClick={() => openOverlay("archives")}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20 rounded-full transition-colors"
                  >
                    <HeartIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">お気に入り</span>
                  </button>
                ) : (
                  <Link
                    href="/archives"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20 rounded-full transition-colors"
                  >
                    <HeartIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">お気に入り</span>
                  </Link>
                )}
              </>
            )}
            <span className="text-white/50">|</span>
            <button
              onClick={handleCurrentLocation}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20 rounded-full transition-colors"
            >
              <LocationIcon className="w-4 h-4" />
              <span className="hidden sm:inline">現在地</span>
            </button>
          </nav>
        </div>
      )}
    </>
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

function LocationIcon({ className }: { className?: string }) {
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
        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
      />
    </svg>
  );
}

function HamburgerIcon({ className }: { className?: string }) {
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
        d="M4 7h16M4 12h16M4 17h16"
      />
    </svg>
  );
}
