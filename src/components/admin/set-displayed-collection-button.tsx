"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface SetDisplayedCollectionButtonProps {
  collectionId: string;
  isDisplayed: boolean;
}

export function SetDisplayedCollectionButton({
  collectionId,
  isDisplayed,
}: SetDisplayedCollectionButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = async () => {
    if (isDisplayed) return; // Already displayed, no action needed

    setIsLoading(true);
    try {
      const supabase = createClient();

      // Set this collection as displayed
      // The database trigger will automatically unset other collections
      const { error } = await supabase
        .from("collections")
        .update({ is_displayed: true })
        .eq("id", collectionId);

      if (error) {
        throw error;
      }

      router.refresh();
    } catch (err: unknown) {
      console.error("Error setting displayed collection:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      alert(`表示設定に失敗しました: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  if (isDisplayed) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-medium">
        <MapIcon className="w-3.5 h-3.5" />
        表示中
      </div>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={isLoading}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-xs font-medium hover:bg-emerald-100 hover:text-[#2d5a4c] transition-colors disabled:opacity-50"
      title="マップに表示"
    >
      <MapIcon className="w-3.5 h-3.5" />
      {isLoading ? "設定中..." : "マップに表示"}
    </button>
  );
}

function MapIcon({ className }: { className?: string }) {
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
        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
      />
    </svg>
  );
}
