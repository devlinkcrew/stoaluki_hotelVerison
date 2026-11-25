import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { RestaurantWithDetails } from "@/types/database";
import { getPhotoUrl } from "@/lib/utils/photo";

interface RankingItem {
  restaurant: RestaurantWithDetails;
  archiveCount: number;
}

async function getRankingData(): Promise<RankingItem[]> {
  const supabase = await createClient();

  const { data: archives, error: archivesError } = await supabase
    .from("user_archives")
    .select("restaurant_id");

  if (archivesError || !archives || archives.length === 0) return [];

  const countMap = new Map<string, number>();
  for (const archive of archives) {
    countMap.set(
      archive.restaurant_id,
      (countMap.get(archive.restaurant_id) ?? 0) + 1
    );
  }

  const restaurantIds = [...countMap.keys()];

  const { data: restaurants, error: restaurantsError } = await supabase
    .from("restaurants_with_details")
    .select("*")
    .in("id", restaurantIds)
    .eq("status", "published");

  if (restaurantsError || !restaurants) return [];
  const restaurantMap = new Map(restaurants.map((r) => [r.id, r]));

  return restaurantIds
    .map((id) => {
      const restaurant = restaurantMap.get(id);
      if (!restaurant) return null;

      return {
        restaurant,
        archiveCount: countMap.get(id) ?? 0,
      };
    })
    .filter((item): item is RankingItem => item !== null)
    .sort((a, b) => b.archiveCount - a.archiveCount);
}

export default async function RankingPage() {
  const rankingItems = await getRankingData();

  return (
    <div className="min-h-screen bg-emerald-50/60">
      <main className="max-w-5xl mx-auto px-4 pt-20 pb-10">
        <div className="mb-6">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-gray-900">ランキング</h1>
            <Link
              href="/"
              className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm transition-colors hover:bg-emerald-50"
              style={{ color: "#2d5a4c" }}
            >
              ← トップへ
            </Link>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            お気に入り登録数の多いホテル・旅館を表示しています
          </p>
        </div>

        {rankingItems.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 bg-white p-8 text-center text-gray-600">
            ランキングデータがまだありません。
          </div>
        ) : (
          <div className="space-y-3">
            {rankingItems.map((item) => {
              const photoReference = (
                item.restaurant as RestaurantWithDetails & {
                  photo_reference?: string | null;
                }
              ).photo_reference;
              const photoUrl = item.restaurant.photo_url
                ? item.restaurant.photo_url
                : photoReference
                ? getPhotoUrl(photoReference, 800)
                : null;

              return (
                <Link
                  key={item.restaurant.id}
                  href={`/restaurants/${item.restaurant.id}`}
                  className="block rounded-xl border border-emerald-200 bg-white p-3 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white text-sm font-bold"
                      style={{ backgroundColor: "#2d5a4c" }}
                    >
                      {rankingItems.findIndex(r => r.archiveCount === item.archiveCount) + 1}
                    </div>

                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-emerald-100">
                      {photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- 管理者入力または Google Places の任意ドメインの写真URL
                        <img
                          src={photoUrl}
                          alt={item.restaurant.name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-gray-900">
                        {item.restaurant.name}
                      </p>
                      {item.restaurant.cuisine_type ? (
                        <p className="text-xs text-gray-500 mt-0.5">
                          {item.restaurant.cuisine_type}
                        </p>
                      ) : null}
                    </div>

                    <div className="text-right">
                      <p
                        className="text-sm font-bold"
                        style={{ color: "#2d5a4c" }}
                      >
                        {item.archiveCount}件
                      </p>
                      <p className="text-xs text-gray-500">お気に入り</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
