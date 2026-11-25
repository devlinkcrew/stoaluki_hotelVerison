import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { RestaurantWithDetails } from "@/types/database";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: collectionId } = await params;
    const supabase = await createClient();

    // Verify collection exists and is active
    const { data: collection, error: collectionError } = await supabase
      .from("collections")
      .select("id, title, status")
      .eq("id", collectionId)
      .eq("status", "active")
      .single();

    if (collectionError || !collection) {
      return NextResponse.json(
        { error: "コレクションが見つかりません" },
        { status: 404 }
      );
    }

    // Get restaurant IDs in this collection
    const { data: collectionRestaurants } = await supabase
      .from("collection_restaurants")
      .select("restaurant_id")
      .eq("collection_id", collectionId)
      .order("display_order", { ascending: true });

    if (!collectionRestaurants || collectionRestaurants.length === 0) {
      return NextResponse.json({ restaurants: [] });
    }

    const restaurantIds = collectionRestaurants.map((cr) => cr.restaurant_id);

    // Get restaurant details
    const { data: restaurants, error } = await supabase
      .from("restaurants_with_details")
      .select("*")
      .eq("status", "published")
      .in("id", restaurantIds);

    if (error) {
      console.error("Error fetching restaurants:", error);
      return NextResponse.json(
        { error: "ホテル・旅館の取得に失敗しました" },
        { status: 500 }
      );
    }

    // Sort restaurants by their order in the collection
    const sortedRestaurants = restaurantIds
      .map((id) => restaurants?.find((r) => r.id === id))
      .filter((r): r is RestaurantWithDetails => r !== undefined);

    return NextResponse.json({ restaurants: sortedRestaurants });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "サーバーエラーが発生しました" },
      { status: 500 }
    );
  }
}
