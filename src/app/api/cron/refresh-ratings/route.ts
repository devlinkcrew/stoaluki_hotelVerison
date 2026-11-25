import { createServiceClient } from "@/lib/supabase/server";
import { fetchPlaceDetails } from "@/lib/google-places";
import { NextRequest, NextResponse } from "next/server";

// 古いGoogle評価キャッシュを定期的に再取得するバッチ処理。
// Vercel Cronから呼ばれる想定（vercel.json参照）。
// - 1回あたりの上限件数でAPI呼び出し回数を予測可能にする
// - 鮮度しきい値はGoogleのToS上限(30日)より短くして余裕を持たせる
// - ユーザーに見える公開中(published)の店舗だけを再取得し、API課金を抑える
// - 再取得しない非公開店舗の評価はToS上限を超えたらDB上で消去する（API呼び出しなし）
export const dynamic = "force-dynamic";

const STALE_DAYS = 25;
const BATCH_LIMIT = 100;
const CACHE_MAX_DAYS = 30;

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const serviceClient = createServiceClient();

  // 公開中の店舗から参照されているplace_idのうち、last_fetched_atが古いものだけ対象
  // （place_details_cacheとrestaurantsの間にFK制約が無くPostgRESTの自動JOINが
  //  使えないため、参照中のgoogle_place_id一覧を先に取得してから絞り込む）
  // 下書き・非表示の店舗は公開後、評価が古いため翌日のcronで自然に再取得される
  const { data: publishedRestaurants, error: restaurantsError } =
    await serviceClient
      .from("restaurants")
      .select("google_place_id")
      .eq("status", "published")
      .not("google_place_id", "is", null);

  if (restaurantsError) {
    console.error("Failed to load published place ids:", restaurantsError);
    return NextResponse.json(
      { error: restaurantsError.message },
      { status: 500 }
    );
  }

  const publishedPlaceIds = Array.from(
    new Set(
      (publishedRestaurants ?? [])
        .map((r) => r.google_place_id)
        .filter((id): id is string => !!id)
    )
  );

  // 再取得対象外となった評価のうちToS上限(30日)を超えたものを消去する。
  // last_fetched_atは変更しないため、公開されれば再取得対象として拾われる
  const expiredThreshold = new Date(
    Date.now() - CACHE_MAX_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: expiredEntries, error: expiredError } = await serviceClient
    .from("place_details_cache")
    .select("place_id")
    .not("rating", "is", null)
    .lt("last_fetched_at", expiredThreshold);

  if (expiredError) {
    console.error("Failed to load expired cache entries:", expiredError);
    return NextResponse.json({ error: expiredError.message }, { status: 500 });
  }

  const publishedPlaceIdSet = new Set(publishedPlaceIds);
  const expiredPlaceIds = (expiredEntries ?? [])
    .map((entry) => entry.place_id)
    .filter((id) => !publishedPlaceIdSet.has(id));

  let cleared = 0;
  if (expiredPlaceIds.length > 0) {
    const { error: clearError } = await serviceClient
      .from("place_details_cache")
      .update({ rating: null, user_ratings_total: null })
      .in("place_id", expiredPlaceIds);

    if (clearError) {
      console.error("Failed to clear expired ratings:", clearError);
      return NextResponse.json({ error: clearError.message }, { status: 500 });
    }
    cleared = expiredPlaceIds.length;
  }

  if (publishedPlaceIds.length === 0) {
    return NextResponse.json({ checked: 0, refreshed: 0, cleared, errors: [] });
  }

  const staleThreshold = new Date(
    Date.now() - STALE_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: staleEntries, error } = await serviceClient
    .from("place_details_cache")
    .select("place_id")
    .in("place_id", publishedPlaceIds)
    .lt("last_fetched_at", staleThreshold)
    .order("last_fetched_at", { ascending: true })
    .limit(BATCH_LIMIT);

  if (error) {
    console.error("Failed to load stale cache entries:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const placeIds = Array.from(
    new Set((staleEntries ?? []).map((entry) => entry.place_id))
  );

  let refreshed = 0;
  const errors: { place_id: string; error: string }[] = [];

  for (const placeId of placeIds) {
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

      refreshed += 1;
    } catch (err) {
      errors.push({
        place_id: placeId,
        error: err instanceof Error ? err.message : "取得に失敗しました",
      });
    }
  }

  return NextResponse.json({
    checked: placeIds.length,
    refreshed,
    cleared,
    errors,
  });
}
