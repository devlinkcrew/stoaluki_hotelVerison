"use client";

import {
  AdvancedMarker,
  InfoWindow,
  useAdvancedMarkerRef,
} from "@vis.gl/react-google-maps";
import { useOverlay } from "@/contexts/overlay-context";
import { formatRating } from "@/lib/rating";
import type { RestaurantWithDetails } from "@/types/database";

interface RestaurantMarkerProps {
  restaurant: RestaurantWithDetails;
  position: google.maps.LatLngLiteral;
  isSelected: boolean;
  onClick: () => void;
  onInfoWindowClose: () => void;
}

export function RestaurantMarker({
  restaurant,
  position,
  isSelected,
  onClick,
  onInfoWindowClose,
}: RestaurantMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isOnsenOrRyokan =
    restaurant.cuisine_type?.includes("旅館") ||
    restaurant.cuisine_type?.includes("温泉") ||
    restaurant.cuisine_type?.includes("古民家");

  return (
    <>
      <AdvancedMarker ref={markerRef} position={position} onClick={onClick}>
        <div
          className={`flex items-center justify-center bg-[#2d5a4c] border-2 border-white/90 rounded-full shadow-lg transition-transform ${isSelected ? "scale-125" : "scale-100"}`}
          style={{ width: 40, height: 40 }}
        >
          {isOnsenOrRyokan ? (
            <OnsenIcon className="w-5 h-5 text-white" />
          ) : (
            <HotelBedIcon className="w-5 h-5 text-white" />
          )}
        </div>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          onClose={onInfoWindowClose}
          maxWidth={260}
          minWidth={260}
          headerDisabled
        >
          <MarkerInfoContent
            restaurant={restaurant}
            onClose={onInfoWindowClose}
          />
        </InfoWindow>
      )}
    </>
  );
}

function MarkerInfoContent({
  restaurant,
  onClose,
}: {
  restaurant: RestaurantWithDetails;
  onClose: () => void;
}) {
  const { openOverlay, isAvailable: hasOverlay } = useOverlay();
  const photoUrl = restaurant.photo_url || null;

  const handleViewDetails = () => {
    if (hasOverlay) {
      onClose();
      openOverlay("restaurant-detail", restaurant.id);
    } else {
      window.location.href = `/restaurants/${restaurant.id}`;
    }
  };

  return (
    <div className="w-[260px] relative bg-gradient-to-br from-[#2d5a4c] to-teal-800 rounded-xl overflow-hidden shadow-lg">
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-2 right-2 z-10 w-7 h-7 flex items-center justify-center bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
        aria-label="閉じる"
      >
        <CloseIcon className="w-4 h-4 text-white" />
      </button>

      {/* Photo */}
      {photoUrl && (
        <div className="relative w-full h-32 mb-3 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- 管理者入力または Google Places の任意ドメインの写真URL */}
          <img
            src={photoUrl}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Content */}
      <div className="space-y-2 p-3 pt-1">
        <h3 className="font-bold text-white text-base line-clamp-2">
          {restaurant.name}
        </h3>

        {/* Rating & Price */}
        <div className="flex items-center gap-3 text-sm">
          {restaurant.average_rating != null && (
            <span className="inline-flex items-center gap-1 text-white font-medium">
              <StarIcon className="w-3.5 h-3.5 text-yellow-300" />
              {formatRating(restaurant.average_rating)}
            </span>
          )}
          {restaurant.price_range && (
            <span className="text-white font-medium">
              {"¥".repeat(restaurant.price_range)}
            </span>
          )}
        </div>

        {/* Facility Type */}
        {restaurant.cuisine_type && (
          <span className="inline-block px-2.5 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs text-white font-medium">
            {restaurant.cuisine_type}
          </span>
        )}

        {/* AI Summary (truncated) */}
        {restaurant.ai_summary && (
          <p className="text-xs text-white/80 line-clamp-2">
            {restaurant.ai_summary}
          </p>
        )}

        {/* View Details Button */}
        <button
          onClick={handleViewDetails}
          className="block w-full text-center py-2.5 mt-3 bg-white text-[#2d5a4c] text-sm font-bold rounded-lg hover:bg-emerald-50 transition-all shadow-md cursor-pointer"
        >
          詳細を見る
        </button>
      </div>
    </div>
  );
}

function HotelBedIcon({ className }: { className?: string }) {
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
        d="M3 7v11m0-4h18m0 4v-7a3 3 0 00-3-3h-8v6m-4-3h.01"
      />
    </svg>
  );
}

function OnsenIcon({ className }: { className?: string }) {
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
        d="M8 3c-1.5 2 1.5 3 0 5M12 2c-1.5 2 1.5 3 0 5M16 3c-1.5 2 1.5 3 0 5M4 13c0 4 3.582 7 8 7s8-3 8-7H4z"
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

// Close icon component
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
