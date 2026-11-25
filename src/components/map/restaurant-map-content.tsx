"use client";

import { useState, useEffect, useCallback } from "react";
import { RestaurantMap } from "./restaurant-map";
import { CollectionSelector } from "./collection-selector";
import type { RestaurantWithDetails } from "@/types/database";

interface RestaurantMapContentProps {
  initialRestaurants: RestaurantWithDetails[];
  initialCollection: { id: string; title: string; description: string | null } | null;
  activeCollections: Array<{ id: string; title: string; description: string | null; cover_image_url: string | null; is_displayed: boolean }>;
  showAds?: boolean;
}

const STORAGE_KEY = "selectedCollectionId";

export function RestaurantMapContent({
  initialRestaurants,
  initialCollection,
  activeCollections,
  showAds = true,
}: RestaurantMapContentProps) {
  const [restaurants, setRestaurants] = useState<RestaurantWithDetails[]>(initialRestaurants);
  const [currentCollection, setCurrentCollection] = useState<{
    id: string;
    title: string;
  } | null>(initialCollection);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const storedCollectionId = localStorage.getItem(STORAGE_KEY);
    if (storedCollectionId && storedCollectionId !== initialCollection?.id) {
      const storedCollection = activeCollections.find((c) => c.id === storedCollectionId);
      if (storedCollection) {
        handleCollectionChange(storedCollectionId, storedCollection.title);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCollectionChange = useCallback(
    async (collectionId: string, title: string) => {
      if (collectionId === currentCollection?.id) return;

      setIsLoading(true);

      try {
        const response = await fetch(`/api/collections/${collectionId}/restaurants`);
        if (!response.ok) {
          throw new Error("Failed to fetch restaurants");
        }
        const data = await response.json();

        setRestaurants(data.restaurants);
        setCurrentCollection({ id: collectionId, title });
        localStorage.setItem(STORAGE_KEY, collectionId);

        const newCenter = calculateCenter(data.restaurants);
        window.dispatchEvent(
          new CustomEvent("moveMapCenter", { detail: newCenter })
        );
      } catch (error) {
        console.error("Error fetching collection restaurants:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [currentCollection?.id]
  );

  const center =
    restaurants.length > 0 ? calculateCenter(restaurants) : { lat: 35.6812, lng: 139.7671 };

  return (
    <div className="absolute inset-0">
      {/* 1. 広告バナー（高さ h-10 に固定） */}
      {showAds && (
        <div className="absolute top-0 left-0 right-0 h-10 bg-white/95 backdrop-blur-sm text-center py-2.5 text-xs font-bold text-gray-700 shadow-md z-[500] border-b border-gray-200">
          【広告枠】プレミアム会員になるとこの広告領域が非表示になります
        </div>
      )}

      {/* 2. マップと UI 要素を広告の有無に応じて位置調整（広告表示時は top-10、非表示時は top-0） */}
      <div className={`absolute left-0 right-0 bottom-0 ${showAds ? "top-10" : "top-0"}`}>
        <RestaurantMap
          restaurants={restaurants}
          initialCenter={center}
        />

        <CollectionSelector
          currentCollectionId={currentCollection?.id ?? null}
          currentCollectionTitle={currentCollection?.title ?? null}
          activeCollections={activeCollections}
          onCollectionChange={handleCollectionChange}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

function calculateCenter(
  restaurants: RestaurantWithDetails[]
): google.maps.LatLngLiteral {
  const validRestaurants = restaurants.filter((r) => {
    const lat = r.latitude ?? r.manual_latitude;
    const lng = r.longitude ?? r.manual_longitude;
    return lat && lng;
  });

  if (validRestaurants.length === 0) {
    return { lat: 35.6812, lng: 139.7671 };
  }

  const sumLat = validRestaurants.reduce((sum, r) => {
    return sum + Number(r.latitude ?? r.manual_latitude);
  }, 0);

  const sumLng = validRestaurants.reduce((sum, r) => {
    return sum + Number(r.longitude ?? r.manual_longitude);
  }, 0);

  return {
    lat: sumLat / validRestaurants.length,
    lng: sumLng / validRestaurants.length,
  };
}