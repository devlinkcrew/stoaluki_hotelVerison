"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface ArchiveRemoveButtonProps {
  restaurantId: string;
}

export function ArchiveRemoveButton({ restaurantId }: ArchiveRemoveButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleRemove = async () => {
    if (!confirm("お気に入りから削除しますか？")) {
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      await supabase
        .from("user_archives")
        .delete()
        .eq("user_id", user.id)
        .eq("restaurant_id", restaurantId);

      router.refresh();
    } catch (error) {
      console.error("Remove archive error:", error);
      alert("削除に失敗しました");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleRemove}
      disabled={isLoading}
      className="text-xs text-gray-500 hover:text-red-600 transition-colors disabled:opacity-50"
    >
      {isLoading ? "削除中..." : "削除"}
    </button>
  );
}
