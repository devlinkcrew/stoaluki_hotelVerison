import { createClient, createServiceClient } from "@/lib/supabase/server";
import { fetchPlaceDetails } from "@/lib/google-places";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const serviceClient = createServiceClient();

    // Auth check
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "認証が必要です" },
        { status: 401 }
      );
    }

    // Admin check
    const { data: profile } = await serviceClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { error: "管理者権限が必要です" },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Batch mode: { place_ids: string[] }
    if (body.place_ids && Array.isArray(body.place_ids)) {
      const placeIds = body.place_ids.filter(
        (id: unknown) => typeof id === "string" && id.trim()
      ) as string[];

      if (placeIds.length === 0) {
        return NextResponse.json(
          { error: "有効なPlace IDがありません" },
          { status: 400 }
        );
      }

      // Check cache for all place_ids
      const { data: cached } = await serviceClient
        .from("place_details_cache")
        .select("place_id, latitude, longitude")
        .in("place_id", placeIds);

      const cachedMap = new Map(
        (cached ?? []).map((c) => [c.place_id, c])
      );

      const results: Record<
        string,
        { latitude: number; longitude: number } | { error: string }
      > = {};

      for (const placeId of placeIds) {
        const cachedEntry = cachedMap.get(placeId);
        if (cachedEntry?.latitude && cachedEntry?.longitude) {
          results[placeId] = {
            latitude: Number(cachedEntry.latitude),
            longitude: Number(cachedEntry.longitude),
          };
          continue;
        }

        try {
          const details = await fetchPlaceDetails(placeId);

          await serviceClient.from("place_details_cache").upsert(
            {
              place_id: placeId,
              latitude: details.latitude,
              longitude: details.longitude,
              rating: details.rating,
              user_ratings_total: details.userRatingsTotal,
              last_fetched_at: new Date().toISOString(),
            },
            { onConflict: "place_id" }
          );

          results[placeId] = {
            latitude: details.latitude,
            longitude: details.longitude,
          };
        } catch (err) {
          results[placeId] = {
            error: err instanceof Error ? err.message : "取得に失敗しました",
          };
        }
      }

      return NextResponse.json({ results });
    }

    // Single mode: { place_id: string, force?: boolean }
    const placeId = body.place_id;
    if (!placeId || typeof placeId !== "string") {
      return NextResponse.json(
        { error: "Place IDが必要です" },
        { status: 400 }
      );
    }

    const force = body.force === true;

    if (!force) {
      // Check cache
      const { data: cached } = await serviceClient
        .from("place_details_cache")
        .select("latitude, longitude, rating, user_ratings_total, last_fetched_at")
        .eq("place_id", placeId)
        .single();

      if (cached?.latitude && cached?.longitude) {
        return NextResponse.json({
          latitude: Number(cached.latitude),
          longitude: Number(cached.longitude),
          rating: cached.rating !== null ? Number(cached.rating) : null,
          user_ratings_total: cached.user_ratings_total,
          fetched_at: cached.last_fetched_at,
          cached: true,
        });
      }
    }

    // Fetch from Google Places API (fresh, or forced refresh)
    const details = await fetchPlaceDetails(placeId);
    const fetchedAt = new Date().toISOString();

    // Store in cache
    await serviceClient.from("place_details_cache").upsert(
      {
        place_id: placeId,
        latitude: details.latitude,
        longitude: details.longitude,
        rating: details.rating,
        user_ratings_total: details.userRatingsTotal,
        last_fetched_at: fetchedAt,
      },
      { onConflict: "place_id" }
    );

    return NextResponse.json({
      latitude: details.latitude,
      longitude: details.longitude,
      rating: details.rating,
      user_ratings_total: details.userRatingsTotal,
      fetched_at: fetchedAt,
      cached: false,
    });
  } catch (error) {
    console.error("Coordinates fetch error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "予期しないエラーが発生しました" },
      { status: 500 }
    );
  }
}
