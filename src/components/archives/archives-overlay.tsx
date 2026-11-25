"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useOverlay } from "@/contexts/overlay-context";
import type { RestaurantWithDetails } from "@/types/database";

interface ArchivedRestaurant extends RestaurantWithDetails {
  archived_at: string;
}

export function ArchivesOverlay() {
  const { activeOverlay, closeOverlay, openOverlay } = useOverlay();
  const [restaurants, setRestaurants] = useState<ArchivedRestaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isOpen = activeOverlay === "archives";

  const fetchArchivedRestaurants = async () => {
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setRestaurants([]);
        return;
      }

      // Get user's archives
      const { data: archives, error } = await supabase
        .from("user_archives")
        .select("restaurant_id, archived_at")
        .eq("user_id", user.id)
        .order("archived_at", { ascending: false });

      if (error || !archives || archives.length === 0) {
        setRestaurants([]);
        return;
      }

      const restaurantIds = archives.map((a) => a.restaurant_id);

      // Get restaurant details
      const { data: restaurantsData, error: restError } = await supabase
        .from("restaurants_with_details")
        .select("*")
        .in("id", restaurantIds)
        .eq("status", "published");

      if (restError || !restaurantsData) {
        setRestaurants([]);
        return;
      }

      // Combine archives with restaurant details
      const archiveMap = new Map(
        archives.map((a) => [a.restaurant_id, a.archived_at])
      );

      const combined = restaurantsData
        .map((r) => ({
          ...r,
          archived_at: archiveMap.get(r.id) || "",
        }))
        .sort(
          (a, b) =>
            new Date(b.archived_at).getTime() - new Date(a.archived_at).getTime()
        ) as ArchivedRestaurant[];

      setRestaurants(combined);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      fetchArchivedRestaurants();
    }
  }, [isOpen]);

  const handleRemove = async (restaurantId: string) => {
    if (!confirm("お気に入りから削除しますか？")) {
      return;
    }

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

    // Update local state
    setRestaurants((prev) => prev.filter((r) => r.id !== restaurantId));
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-20">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={closeOverlay}
      />

      {/* Overlay Content */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="h-full pt-20 pb-8 px-4 overflow-y-auto">
          <div
            className="max-w-4xl mx-auto bg-[#2d5a4c] backdrop-blur-lg rounded-2xl shadow-2xl p-6 pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300"
          >
            {/* Page Header */}
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white">お気に入り</h1>
                <p className="text-sm text-white/80 mt-1">
                  {isLoading
                    ? "読み込み中..."
                    : restaurants.length > 0
                    ? `${restaurants.length}件の宿を保存しています`
                    : "保存した宿がありません"}
                </p>
              </div>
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
              <div className="grid gap-4 sm:grid-cols-2">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="bg-white/30 rounded-xl h-64 animate-pulse"
                  />
                ))}
              </div>
            ) : restaurants.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {restaurants.map((restaurant) => (
                  <RestaurantCard
                    key={restaurant.id}
                    restaurant={restaurant}
                    onRemove={handleRemove}
                    onViewDetail={(id) => {
                      closeOverlay();
                      // Small delay to allow archives overlay to close first
                      setTimeout(() => {
                        openOverlay("restaurant-detail", id);
                      }, 100);
                    }}
                  />
                ))}
              </div>
            ) : (
              <EmptyState onClose={closeOverlay} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RestaurantCard({
  restaurant,
  onRemove,
  onViewDetail,
}: {
  restaurant: ArchivedRestaurant;
  onRemove: (id: string) => void;
  onViewDetail: (id: string) => void;
}) {
  const photoUrl = restaurant.photo_url || null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
      <button
        className="block w-full text-left"
        onClick={() => onViewDetail(restaurant.id)}
      >
        {/* Photo */}
        <div className="relative h-40 bg-gray-100">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- 管理者入力または Google Places の任意ドメインの写真URL
            <img
              src={photoUrl}
              alt={restaurant.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-gray-400">No Image</span>
            </div>
          )}
          {restaurant.is_featured && (
            <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#2d5a4c] text-white text-xs font-medium rounded">
              おすすめ
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-bold text-gray-900 line-clamp-1">
            {restaurant.name}
          </h3>

          {/* Price and Facility Type */}
          <div className="flex items-center gap-3 mt-1.5 text-sm">
            {restaurant.price_range && (
              <span className="text-gray-600">
                {"¥".repeat(restaurant.price_range)}
              </span>
            )}
            {restaurant.cuisine_type && (
              <span className="text-gray-500">{restaurant.cuisine_type}</span>
            )}
          </div>

          {/* Address */}
          {restaurant.manual_address && (
            <p className="text-xs text-gray-500 mt-2 line-clamp-1">
              {restaurant.manual_address}
            </p>
          )}
        </div>
      </button>

      {/* Actions */}
      <div className="px-4 pb-4 flex items-center justify-between">
        <span className="text-xs text-gray-400">
          {formatDate(restaurant.archived_at)}に保存
        </span>
        <button
          onClick={() => onRemove(restaurant.id)}
          className="text-xs text-gray-500 hover:text-red-600 transition-colors"
        >
          削除
        </button>
      </div>
    </div>
  );
}

function EmptyState({ onClose }: { onClose: () => void }) {
  return (
    <div className="text-center py-16">
      <div className="w-16 h-16 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center">
        <HeartIcon className="w-8 h-8 text-white" />
      </div>
      <h3 className="text-lg font-medium text-white mb-2">
        まだお気に入りがありません
      </h3>
      <p className="text-white/80 mb-6">
        気になるホテル・旅館を見つけたら、ハートボタンで保存しましょう
      </p>
      <button
        onClick={onClose}
        className="inline-flex items-center gap-2 px-4 py-2 bg-white text-[#2d5a4c] rounded-lg hover:bg-gray-50 transition-colors font-medium"
      >
        宿を探す
      </button>
    </div>
  );
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return "今日";
  } else if (diffDays === 1) {
    return "昨日";
  } else if (diffDays < 7) {
    return `${diffDays}日前`;
  } else if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks}週間前`;
  } else {
    return date.toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
}

// Icons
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
