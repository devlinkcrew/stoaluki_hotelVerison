import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { RestaurantWithDetails } from "@/types/database";
import { ArchiveButton } from "@/components/restaurant/archive-button";
import { getBookingSiteLabel } from "@/lib/rating";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getRestaurant(id: string): Promise<RestaurantWithDetails | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("restaurants_with_details")
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .single();

  if (error || !data) {
    return null;
  }

  return data as RestaurantWithDetails;
}

async function checkUserArchive(restaurantId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return false;

  const { data } = await supabase
    .from("user_archives")
    .select("id")
    .eq("user_id", user.id)
    .eq("restaurant_id", restaurantId)
    .single();

  return !!data;
}

export default async function RestaurantDetailPage({ params }: PageProps) {
  const { id } = await params;
  const restaurant = await getRestaurant(id);

  if (!restaurant) {
    notFound();
  }

  const isArchived = await checkUserArchive(id);
  const bookingLabel = getBookingSiteLabel(restaurant.tabelog_url);

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="pt-14">
        {/* Hero Image */}
        <div className="relative h-64 md:h-80 bg-gray-200">
          {restaurant.photo_url && (
            // eslint-disable-next-line @next/next/no-img-element -- 管理者が任意のURLを入力するためnext/imageのremotePatterns許可リストに収まらない
            <img
              src={restaurant.photo_url}
              alt={restaurant.name}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

          {/* Back button */}
          <Link
            href="/ranking"
            className="absolute top-4 left-4 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-sm hover:bg-white transition-colors"
          >
            <ChevronLeftIcon className="w-5 h-5 text-gray-700" />
          </Link>
        </div>

        {/* Content */}
        <div className="max-w-3xl mx-auto px-4 pb-8 -mt-16 relative z-10">
          <div className="bg-white rounded-xl shadow-sm border border-emerald-200 overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {restaurant.name}
                  </h1>

                  {/* Rating and Price */}
                  <div className="flex items-center gap-4 mt-2">
                    {restaurant.price_range && (
                      <span className="text-gray-600 font-medium">
                        {"¥".repeat(restaurant.price_range)}
                      </span>
                    )}
                    {restaurant.cuisine_type && (
                      <span className="px-2 py-0.5 bg-emerald-50 rounded text-sm text-[#2d5a4c] font-medium">
                        {restaurant.cuisine_type}
                      </span>
                    )}
                  </div>
                </div>

                {/* Archive Button */}
                <ArchiveButton
                  restaurantId={restaurant.id}
                  initialArchived={isArchived}
                />
              </div>
            </div>

            {/* AI Summary */}
            {restaurant.ai_summary && (
              <div className="p-6 border-b border-gray-100 bg-emerald-50/40">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  AI による紹介
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  {restaurant.ai_summary}
                </p>
                {restaurant.ai_highlights && restaurant.ai_highlights.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {restaurant.ai_highlights.map((highlight, i) => (
                      <span
                        key={i}
                        className="px-2 py-1 bg-white rounded-full text-xs text-[#2d5a4c] border border-emerald-200"
                      >
                        {highlight}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Selection Reason */}
            {restaurant.selection_reason && (
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  選定理由
                </h2>
                <p className="text-gray-700">{restaurant.selection_reason}</p>
              </div>
            )}

            {/* Info Section */}
            <div className="p-6 space-y-4">
              {/* Address */}
              {restaurant.manual_address && (
                <div className="flex items-start gap-3">
                  <MapPinIcon className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-gray-700">{restaurant.manual_address}</p>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.manual_address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#2d5a4c] hover:underline"
                    >
                      Google マップで開く
                    </a>
                  </div>
                </div>
              )}

              {/* Phone */}
              {restaurant.phone_number && (
                <div className="flex items-center gap-3">
                  <PhoneIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  <a
                    href={`tel:${restaurant.phone_number}`}
                    className="text-gray-700 hover:text-[#2d5a4c]"
                  >
                    {restaurant.phone_number}
                  </a>
                </div>
              )}

              {/* Check-in / Check-out */}
              {restaurant.opening_hours && (
                <div className="flex items-start gap-3">
                  <ClockIcon className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-500 mb-0.5">チェックイン / チェックアウト</p>
                    <p className="text-sm text-gray-700 whitespace-pre-line">
                      {restaurant.opening_hours}
                    </p>
                  </div>
                </div>
              )}

              {/* External Links */}
              <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
                {restaurant.official_url && (
                  <a
                    href={restaurant.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-lg text-sm text-gray-700 hover:bg-gray-200 transition-colors"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 rounded-lg text-sm text-[#2d5a4c] font-medium hover:bg-emerald-100 transition-colors"
                  >
                    {bookingLabel}
                  </a>
                )}
                {restaurant.instagram_url && (
                  <a
                    href={restaurant.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-pink-50 rounded-lg text-sm text-pink-700 hover:bg-pink-100 transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {restaurant.x_url && (
                  <a
                    href={restaurant.x_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-lg text-sm text-gray-700 hover:bg-gray-200 transition-colors"
                  >
                    X
                  </a>
                )}
                {restaurant.tiktok_url && (
                  <a
                    href={restaurant.tiktok_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-900/5 rounded-lg text-sm text-gray-900 hover:bg-gray-900/10 transition-colors"
                  >
                    TikTok
                  </a>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>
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
