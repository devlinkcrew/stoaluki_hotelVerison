import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { shouldShowAds } from "@/lib/subscription/should-show-ads"; // ★1. 追加
import { Header } from "@/components/layout/header";
import { MapProvider } from "@/components/map/map-provider";
import { RestaurantMapSkeleton } from "@/components/map/restaurant-map";
import { RestaurantMapContent } from "@/components/map/restaurant-map-content";
import { OverlayProvider } from "@/contexts/overlay-context";
import { ArchivesOverlay } from "@/components/archives/archives-overlay";
import { RestaurantDetailOverlay } from "@/components/restaurant/restaurant-detail-overlay";
import { LoginOverlay } from "@/components/auth/login-overlay";
import type { RestaurantWithDetails } from "@/types/database";

interface DisplayedCollectionData {
  collection: { id: string; title: string; description: string | null } | null;
  restaurants: RestaurantWithDetails[];
  activeCollections: Array<{ id: string; title: string; description: string | null; cover_image_url: string | null; is_displayed: boolean }>;
}

async function getDisplayedCollectionData(): Promise<DisplayedCollectionData> {
  const supabase = await createClient();

  // Get all active collections (for the collection selector)
  const { data: activeCollections } = await supabase
    .from("collections")
    .select("id, title, description, cover_image_url, is_displayed")
    .eq("status", "active")
    .order("display_order", { ascending: true });

  // Get the displayed collection
  const { data: collection } = await supabase
    .from("collections")
    .select("id, title, description")
    .eq("is_displayed", true)
    .single();

  if (!collection) {
    // No collection is displayed, return empty
    return { collection: null, restaurants: [], activeCollections: activeCollections ?? [] };
  }

  // Get restaurant IDs in this collection
  const { data: collectionRestaurants } = await supabase
    .from("collection_restaurants")
    .select("restaurant_id")
    .eq("collection_id", collection.id)
    .order("display_order", { ascending: true });

  if (!collectionRestaurants || collectionRestaurants.length === 0) {
    return { collection, restaurants: [], activeCollections: activeCollections ?? [] };
  }

  const restaurantIds = collectionRestaurants.map((cr) => cr.restaurant_id);

  // Get restaurant details for those in the collection
  const { data: restaurants, error } = await supabase
    .from("restaurants_with_details")
    .select("*")
    .eq("status", "published")
    .in("id", restaurantIds);

  if (error) {
    console.error("Error fetching restaurants:", error);
    return { collection, restaurants: [], activeCollections: activeCollections ?? [] };
  }

  // Sort restaurants by their order in the collection
  const sortedRestaurants = restaurantIds
    .map((id) => restaurants?.find((r) => r.id === id))
    .filter((r): r is RestaurantWithDetails => r !== undefined);

  return { collection, restaurants: sortedRestaurants, activeCollections: activeCollections ?? [] };
}

export default async function HomePage() {
  const { collection, restaurants, activeCollections } = await getDisplayedCollectionData();
  const showAds = await shouldShowAds(); // ★2. 広告を表示すべきか判定（非同期）

  return (
    <OverlayProvider>
      <div className="h-screen w-screen relative">
        {/* Full Screen Map */}
        <MapProvider>
          <Suspense fallback={<RestaurantMapSkeleton />}>
            <RestaurantMapContent
              initialRestaurants={restaurants}
              initialCollection={collection}
              activeCollections={activeCollections}
              showAds={showAds} // ★3. 判定結果を渡す
            />
          </Suspense>
        </MapProvider>

        {/* Navigation at bottom */}
        <Header position="bottom" showAds={showAds} />

        {/* Overlays */}
        <ArchivesOverlay />
        <RestaurantDetailOverlay />
        <LoginOverlay />
      </div>
    </OverlayProvider>
  );
}