import { createClient, createServiceClient } from "@/lib/supabase/server";
import { searchPlaceByText } from "@/lib/google-places";
import { NextRequest, NextResponse } from "next/server";

interface SearchQuery {
  name: string;
  address?: string;
}

interface SearchResult {
  name: string;
  place_id?: string;
  latitude?: number;
  longitude?: number;
  rating?: number | null;
  user_ratings_total?: number | null;
  error?: string;
}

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
    const queries: SearchQuery[] = body.queries;

    if (!queries || !Array.isArray(queries) || queries.length === 0) {
      return NextResponse.json(
        { error: "検索クエリが必要です" },
        { status: 400 }
      );
    }

    const results: SearchResult[] = [];

    for (const query of queries) {
      if (!query.name) {
        results.push({ name: "", error: "店舗名が必要です" });
        continue;
      }

      try {
        const textQuery = query.address
          ? `${query.name} ${query.address}`
          : query.name;
        const place = await searchPlaceByText(textQuery);

        // Cache coordinates + rating
        await serviceClient.from("place_details_cache").upsert(
          {
            place_id: place.placeId,
            latitude: place.latitude,
            longitude: place.longitude,
            rating: place.rating,
            user_ratings_total: place.userRatingsTotal,
            last_fetched_at: new Date().toISOString(),
          },
          { onConflict: "place_id" }
        );

        results.push({
          name: query.name,
          place_id: place.placeId,
          latitude: place.latitude,
          longitude: place.longitude,
          rating: place.rating,
          user_ratings_total: place.userRatingsTotal,
        });
      } catch (err) {
        results.push({
          name: query.name,
          error: err instanceof Error ? err.message : "検索に失敗しました",
        });
      }
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Place search error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "予期しないエラーが発生しました",
      },
      { status: 500 }
    );
  }
}
