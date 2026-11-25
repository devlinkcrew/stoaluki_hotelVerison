"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

interface ArchiveButtonProps {
  restaurantId: string;
  initialArchived?: boolean;
}

export function ArchiveButton({
  restaurantId,
  initialArchived = false,
}: ArchiveButtonProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isArchived, setIsArchived] = useState(initialArchived);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });
  }, []);

  const handleToggle = async () => {
    if (!user) {
      // Redirect to login
      window.location.href = `/auth/login?redirectTo=/restaurants/${restaurantId}`;
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      if (isArchived) {
        // Remove from archives
        await supabase
          .from("user_archives")
          .delete()
          .eq("user_id", user.id)
          .eq("restaurant_id", restaurantId);
        setIsArchived(false);
      } else {
        // Add to archives
        await supabase.from("user_archives").insert({
          user_id: user.id,
          restaurant_id: restaurantId,
        });
        setIsArchived(true);
      }
    } catch (error) {
      console.error("Archive toggle error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isLoading}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
        isArchived
          ? "bg-red-50 text-red-600 hover:bg-red-100"
          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
      } disabled:opacity-50`}
    >
      <HeartIcon className="w-5 h-5" filled={isArchived} />
      <span className="hidden sm:inline">
        {isArchived ? "保存済み" : "保存する"}
      </span>
    </button>
  );
}

function HeartIcon({
  className,
  filled,
}: {
  className?: string;
  filled?: boolean;
}) {
  if (filled) {
    return (
      <svg className={className} fill="currentColor" viewBox="0 0 24 24">
        <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
      </svg>
    );
  }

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
        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
      />
    </svg>
  );
}
