"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useOverlay } from "@/contexts/overlay-context";
import { formatRating, getBookingSiteLabel } from "@/lib/rating";
import type { RestaurantWithDetails } from "@/types/database";

export function RestaurantDetailOverlay() {
  const { activeOverlay, selectedRestaurantId, closeOverlay } = useOverlay();
  const [restaurant, setRestaurant] = useState<RestaurantWithDetails | null>(null);
  const [isArchived, setIsArchived] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isArchiving, setIsArchiving] = useState(false);

  const isOpen = activeOverlay === "restaurant-detail" && selectedRestaurantId;

  const fetchRestaurant = async (id: string) => {
    try {
      const supabase = createClient();

      // Fetch restaurant
      const { data: restaurantData, error } = await supabase
        .from("restaurants_with_details")
        .select("*")
        .eq("id", id)
        .eq("status", "published")
        .single();

      if (error || !restaurantData) {
        setRestaurant(null);
        return;
      }

      setRestaurant(restaurantData as RestaurantWithDetails);

      // Check if archived
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: archiveData } = await supabase
          .from("user_archives")
          .select("id")
          .eq("user_id", user.id)
          .eq("restaurant_id", id)
          .single();

        setIsArchived(!!archiveData);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && selectedRestaurantId) {
      setIsLoading(true);
      fetchRestaurant(selectedRestaurantId);
    }
  }, [isOpen, selectedRestaurantId]);

  const handleArchiveToggle = async () => {
    if (!restaurant) return;

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      // Redirect to login
      window.location.href = `/auth/login?redirectTo=/restaurants/${restaurant.id}`;
      return;
    }

    setIsArchiving(true);

    if (isArchived) {
      await supabase
        .from("user_archives")
        .delete()
        .eq("user_id", user.id)
        .eq("restaurant_id", restaurant.id);
      setIsArchived(false);
    } else {
      await supabase
        .from("user_archives")
        .insert({ user_id: user.id, restaurant_id: restaurant.id });
      setIsArchived(true);
    }

    setIsArchiving(false);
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
        <div className="h-full pt-16 pb-20 px-4 max-md:overflow-hidden md:overflow-y-auto">
          <div className="max-w-3xl mx-auto pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
            {isLoading ? (
              <LoadingSkeleton />
            ) : restaurant ? (
              <RestaurantContent
                restaurant={restaurant}
                isArchived={isArchived}
                isArchiving={isArchiving}
                onArchiveToggle={handleArchiveToggle}
                onClose={closeOverlay}
              />
            ) : (
              <div className="bg-[#2d5a4c] rounded-2xl shadow-2xl p-6 text-center text-white">
                <p>宿泊施設が見つかりませんでした</p>
                <button
                  onClick={closeOverlay}
                  className="mt-4 px-4 py-2 bg-white text-[#2d5a4c] rounded-lg"
                >
                  閉じる
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="bg-[#2d5a4c] rounded-2xl shadow-2xl overflow-hidden max-md:flex max-md:flex-col max-md:max-h-[calc(100dvh-9rem)]">
      <div className="h-64 flex-shrink-0 bg-white/20 animate-pulse" />
      <div className="p-6 space-y-4 max-md:min-h-0 max-md:flex-1 max-md:overflow-y-auto">
        <div className="h-8 bg-white/20 rounded animate-pulse w-3/4" />
        <div className="h-4 bg-white/20 rounded animate-pulse w-1/2" />
        <div className="h-20 bg-white/20 rounded animate-pulse" />
      </div>
    </div>
  );
}

function RestaurantContent({
  restaurant,
  isArchived,
  isArchiving,
  onArchiveToggle,
  onClose,
}: {
  restaurant: RestaurantWithDetails;
  isArchived: boolean;
  isArchiving: boolean;
  onArchiveToggle: () => void;
  onClose: () => void;
}) {
  const bookingLabel = getBookingSiteLabel(restaurant.tabelog_url);

  return (
    <div className="bg-[#2d5a4c] rounded-2xl shadow-2xl overflow-hidden max-md:flex max-md:flex-col max-md:max-h-[calc(100dvh-9rem)]">
      {/* Hero Image */}
      <div className="relative h-64 flex-shrink-0 md:h-80 bg-emerald-900">
        {restaurant.photo_url && (
          // eslint-disable-next-line @next/next/no-img-element -- 管理者が任意のURLを入力するためnext/imageのremotePatterns許可リストに収まらない
          <img
            src={restaurant.photo_url}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 bg-white rounded-full shadow-lg hover:bg-gray-50 transition-colors"
        >
          <ChevronLeftIcon className="w-5 h-5 text-[#2d5a4c]" />
        </button>

        {/* Archive button */}
        <button
          onClick={onArchiveToggle}
          disabled={isArchiving}
          className="absolute top-4 right-4 p-2 bg-white rounded-full shadow-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          <HeartIcon
            className={`w-5 h-5 ${isArchived ? "text-red-500 fill-red-500" : "text-gray-400"}`}
            filled={isArchived}
          />
        </button>

        {/* Title overlay */}
        <div className="absolute bottom-4 left-4 right-4">
          <h1 className="text-2xl font-bold text-white drop-shadow-lg">
            {restaurant.name}
          </h1>
          <div className="flex items-center gap-4 mt-2">
            {restaurant.average_rating != null && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/20 rounded text-sm text-white font-medium">
                <StarIcon className="w-3.5 h-3.5 text-yellow-300" />
                {formatRating(restaurant.average_rating)}
              </span>
            )}
            {restaurant.price_range && (
              <span className="text-white font-medium">
                {"¥".repeat(restaurant.price_range)}
              </span>
            )}
            {restaurant.cuisine_type && (
              <span className="px-2 py-0.5 bg-white/20 rounded text-sm text-white">
                {restaurant.cuisine_type}
              </span>
            )}
          </div>
          {(restaurant.google_rating != null || restaurant.tabelog_rating != null) && (
            <p className="mt-1 text-xs text-white/70">
              {restaurant.google_rating != null && `Google ${formatRating(restaurant.google_rating)}`}
              {restaurant.google_rating != null && restaurant.tabelog_rating != null && " ・ "}
              {restaurant.tabelog_rating != null && `${bookingLabel} ${formatRating(restaurant.tabelog_rating)}`}
            </p>
          )}
        </div>
      </div>

      {/* Content — SP: 選定理由〜ボタンまで縦スクロール */}
      <div className="p-6 space-y-6 max-md:min-h-0 max-md:flex-1 max-md:overflow-y-auto overscroll-contain">
        {/* AI Summary */}
        {restaurant.ai_summary && (
          <div className="bg-white/10 rounded-xl p-4">
            <h2 className="text-sm font-semibold text-white/70 uppercase tracking-wider mb-2">
              AI による紹介
            </h2>
            <p className="text-white leading-relaxed">
              {restaurant.ai_summary}
            </p>
            {restaurant.ai_highlights && restaurant.ai_highlights.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {restaurant.ai_highlights.map((highlight, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 bg-white/20 rounded-full text-xs text-white"
                  >
                    {highlight}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Description */}
        {restaurant.description && (
          <div>
            <h2 className="text-sm font-semibold text-white/70 uppercase tracking-wider mb-2">
              施設の特徴
            </h2>
            <p className="text-white leading-relaxed">{restaurant.description}</p>
          </div>
        )}

        {/* Selection Reason */}
        {restaurant.selection_reason && (
          <div>
            <h2 className="text-sm font-semibold text-white/70 uppercase tracking-wider mb-2">
              選定理由
            </h2>
            <p className="text-white">{restaurant.selection_reason}</p>
          </div>
        )}

        {/* Info Section */}
        <div className="space-y-4">
          {/* Address */}
          {restaurant.manual_address && (
            <div className="flex items-start gap-3">
              <MapPinIcon className="w-5 h-5 text-white/70 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-white">{restaurant.manual_address}</p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.manual_address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-white/80 hover:text-white underline"
                >
                  Google マップで開く
                </a>
              </div>
            </div>
          )}

          {/* Phone */}
          {restaurant.phone_number && (
            <div className="flex items-center gap-3">
              <PhoneIcon className="w-5 h-5 text-white/70 flex-shrink-0" />
              <a
                href={`tel:${restaurant.phone_number}`}
                className="text-white hover:underline"
              >
                {restaurant.phone_number}
              </a>
            </div>
          )}

          {/* Check-in / Check-out */}
          {restaurant.opening_hours && (
            <div className="flex items-start gap-3">
              <ClockIcon className="w-5 h-5 text-white/70 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-white/70 mb-0.5">チェックイン / チェックアウト</p>
                <p className="text-sm text-white">{restaurant.opening_hours}</p>
              </div>
            </div>
          )}

          {/* External Links */}
          <div className="flex flex-wrap gap-3 pt-4 border-t border-white/20">
            {restaurant.official_url && (
              <a
                href={restaurant.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm text-[#2d5a4c] font-medium hover:bg-gray-50 transition-colors"
              >
                <GlobeIcon className="w-4 h-4" />
                公式サイト
              </a>
            )}
            {restaurant.tabelog_url && (
              <a
                href={restaurant.tabelog_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm text-[#2d5a4c] font-medium hover:bg-gray-50 transition-colors"
              >
                {bookingLabel}
              </a>
            )}
            {restaurant.instagram_url && (
              <a
                href={restaurant.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm text-[#2d5a4c] font-medium hover:bg-gray-50 transition-colors"
              >
                Instagram
              </a>
            )}
            {restaurant.x_url && (
              <a
                href={restaurant.x_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm text-[#2d5a4c] font-medium hover:bg-gray-50 transition-colors"
              >
                X
              </a>
            )}
            {restaurant.tiktok_url && (
              <a
                href={restaurant.tiktok_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg text-sm text-[#2d5a4c] font-medium hover:bg-gray-50 transition-colors"
              >
                TikTok
              </a>
            )}
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-3 bg-white text-[#2d5a4c] font-medium rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
        >
          閉じる
        </button>
      </div>
    </div>
  );
}

// Icon components
function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function HeartIcon({ className, filled }: { className?: string; filled?: boolean }) {
  return (
    <svg
      className={className}
      fill={filled ? "currentColor" : "none"}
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

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.958a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.447a1 1 0 00-.363 1.118l1.287 3.958c.3.921-.755 1.688-1.539 1.118l-3.367-2.447a1 1 0 00-1.176 0l-3.367 2.447c-.784.57-1.838-.197-1.539-1.118l1.287-3.958a1 1 0 00-.363-1.118L2.062 9.385c-.783-.57-.38-1.81.588-1.81h4.163a1 1 0 00.95-.69l1.286-3.958z" />
    </svg>
  );
}

function MapPinIcon({ className }: { className?: string }) {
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

function PhoneIcon({ className }: { className?: string }) {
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
        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
      />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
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
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function GlobeIcon({ className }: { className?: string }) {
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
        d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c1.657 0 3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
      />
    </svg>
  );
}
