"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SettingsOverlay } from "@/components/settings/settings-overlay";
import { useOverlay } from "@/contexts/overlay-context";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SidebarMenuItem {
  label: string;
  href: string;
}

const MENU_ITEMS: SidebarMenuItem[] = [
  {
    label: "ランキング",
    href: "/ranking",
  },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { openOverlay, isAvailable: hasOverlay } = useOverlay();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="サイドバーを閉じる"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      <aside
        className={`fixed top-0 left-0 z-50 h-full w-72 max-w-[85vw] bg-white border-r border-emerald-200 shadow-lg transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!isOpen}
      >
        <div
          className="h-16 px-5 flex items-center text-white font-semibold text-lg"
          style={{ backgroundColor: "#2d5a4c" }}
        >
          メニュー
        </div>

        <nav className="px-3 py-4">
          <ul className="space-y-1">
            {MENU_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700 active:bg-emerald-100 active:text-emerald-800"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              {hasOverlay ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openOverlay("settings");
                  }}
                  className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700 active:bg-emerald-100 active:text-emerald-800 text-left"
                >
                  <SettingsIcon className="w-4 h-4" />
                  設定
                </button>
              ) : (
                <Link
                  href="/settings"
                  onClick={onClose}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700 active:bg-emerald-100 active:text-emerald-800"
                >
                  <SettingsIcon className="w-4 h-4" />
                  設定
                </Link>
              )}
            </li>
            <li className="pt-2 border-t border-emerald-200 mt-2">
              {user ? (
                <div className="space-y-1">
                  <p className="px-3 py-1 text-xs text-gray-500 truncate">
                    {user.user_metadata?.full_name || user.email}
                  </p>
                  <form action="/auth/signout" method="POST">
                    <button
                      type="submit"
                      className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-emerald-50 active:bg-emerald-100 active:text-emerald-800 text-left"
                    >
                      <LogoutIcon className="w-4 h-4" />
                      ログアウト
                    </button>
                  </form>
                </div>
              ) : hasOverlay ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openOverlay("login");
                  }}
                  className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white transition-colors hover:brightness-90 active:brightness-75"
                  style={{ backgroundColor: "#2d5a4c" }}
                >
                  <UserIcon className="w-4 h-4" />
                  ログイン
                </button>
              ) : (
                <Link
                  href="/auth/login"
                  onClick={onClose}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white transition-colors hover:brightness-90 active:brightness-75"
                  style={{ backgroundColor: "#2d5a4c" }}
                >
                  <UserIcon className="w-4 h-4" />
                  ログイン
                </Link>
              )}
            </li>
          </ul>
        </nav>
      </aside>

      <SettingsOverlay />
    </>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  );
}

function SettingsIcon({ className }: { className?: string }) {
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
        d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
      />
    </svg>
  );
}
