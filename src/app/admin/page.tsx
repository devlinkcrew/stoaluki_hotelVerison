import { createServiceClient } from "@/lib/supabase/server";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const supabase = createServiceClient();

  // Get statistics and displayed collection
  const [
    { count: totalRestaurants },
    { count: publishedRestaurants },
    { count: draftRestaurants },
    { count: totalCollections },
    { count: activeCollections },
    { count: totalArchives },
    { data: recentRestaurants },
    { data: displayedCollection },
  ] = await Promise.all([
    supabase.from("restaurants").select("*", { count: "exact", head: true }),
    supabase
      .from("restaurants")
      .select("*", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("restaurants")
      .select("*", { count: "exact", head: true })
      .eq("status", "draft"),
    supabase.from("collections").select("*", { count: "exact", head: true }),
    supabase
      .from("collections")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
    supabase.from("user_archives").select("*", { count: "exact", head: true }),
    supabase
      .from("restaurants")
      .select("id, name, status, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("collections")
      .select("id, title, slug, collection_restaurants(count)")
      .eq("is_displayed", true)
      .single(),
  ]);

  const stats = [
    {
      name: "ホテル・旅館総数",
      value: totalRestaurants ?? 0,
      href: "/admin/restaurants",
    },
    {
      name: "公開中",
      value: publishedRestaurants ?? 0,
      href: "/admin/restaurants?status=published",
    },
    {
      name: "下書き",
      value: draftRestaurants ?? 0,
      href: "/admin/restaurants?status=draft",
    },
    {
      name: "コレクション",
      value: totalCollections ?? 0,
      href: "/admin/collections",
    },
    {
      name: "アクティブ",
      value: activeCollections ?? 0,
      href: "/admin/collections?status=active",
    },
    {
      name: "保存数",
      value: totalArchives ?? 0,
      href: "#",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#2d5a4c] rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">ダッシュボード</h1>
            <p className="mt-1 text-sm text-white/80">
              やどあるきの管理画面へようこそ
            </p>
          </div>
          <Link
            href="/admin/restaurants/new"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-[#2d5a4c] hover:bg-gray-50 transition-colors shadow-md"
          >
            <PlusIcon className="w-4 h-4" />
            新規ホテル・旅館
          </Link>
        </div>
      </div>

      {/* Currently Displayed Collection */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#2d5a4c] to-teal-700 shadow-lg shadow-emerald-900/30 flex items-center justify-center">
              <MapIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">現在マップに表示中</p>
              {displayedCollection ? (
                <p className="text-lg font-bold text-gray-900">{displayedCollection.title}</p>
              ) : (
                <p className="text-lg font-medium text-gray-400">未設定</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {displayedCollection && (
              <span className="text-sm text-gray-500">
                {Array.isArray(displayedCollection.collection_restaurants)
                  ? displayedCollection.collection_restaurants[0]?.count ?? 0
                  : 0}件の宿
              </span>
            )}
            <Link
              href="/admin/collections"
              className="px-4 py-2 bg-emerald-100 text-[#2d5a4c] rounded-lg text-sm font-medium hover:bg-emerald-200 transition-colors"
            >
              {displayedCollection ? "変更" : "設定する"}
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((stat) => (
          <Link
            key={stat.name}
            href={stat.href}
            className="bg-white rounded-xl shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
          >
            <span className="text-sm font-medium text-gray-500">{stat.name}</span>
            <p className="mt-2 text-3xl font-bold text-[#2d5a4c]">
              {stat.value}
            </p>
          </Link>
        ))}
      </div>

      {/* Recent Restaurants */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-emerald-50 flex items-center justify-between">
          <h2 className="font-semibold text-[#2d5a4c]">最近追加されたホテル・旅館</h2>
          <Link
            href="/admin/restaurants"
            className="text-sm text-[#2d5a4c] hover:text-emerald-800 font-medium"
          >
            すべて見る
          </Link>
        </div>
        <div className="divide-y divide-gray-100">
          {recentRestaurants && recentRestaurants.length > 0 ? (
            recentRestaurants.map((restaurant) => (
              <Link
                key={restaurant.id}
                href={`/admin/restaurants/${restaurant.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <RestaurantIcon className="w-5 h-5 text-[#2d5a4c]" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {restaurant.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(restaurant.created_at).toLocaleDateString(
                        "ja-JP"
                      )}
                    </p>
                  </div>
                </div>
                <StatusBadge status={restaurant.status} />
              </Link>
            ))
          ) : (
            <div className="px-6 py-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-emerald-100 rounded-full flex items-center justify-center">
                <RestaurantIcon className="w-8 h-8 text-[#2d5a4c]" />
              </div>
              <p className="font-medium text-gray-700">ホテル・旅館がまだ登録されていません</p>
              <p className="mt-1 text-sm text-gray-500">新しいホテル・旅館を追加してください</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="font-semibold text-[#2d5a4c] mb-5">クイックアクション</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/admin/restaurants/new"
            className="group flex items-center gap-4 p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 transition-all duration-200"
          >
            <div className="w-12 h-12 rounded-xl bg-[#2d5a4c] shadow-lg shadow-emerald-900/30 flex items-center justify-center group-hover:scale-105 transition-transform">
              <PlusIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">ホテル・旅館追加</p>
              <p className="text-sm text-gray-500">新しい宿泊施設を登録</p>
            </div>
          </Link>
          <Link
            href="/admin/restaurants/import"
            className="group flex items-center gap-4 p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 transition-all duration-200"
          >
            <div className="w-12 h-12 rounded-xl bg-teal-600 shadow-lg shadow-teal-600/30 flex items-center justify-center group-hover:scale-105 transition-transform">
              <ImportIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">CSVインポート</p>
              <p className="text-sm text-gray-500">一括でホテル・旅館を追加</p>
            </div>
          </Link>
          <Link
            href="/admin/collections/new"
            className="group flex items-center gap-4 p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 transition-all duration-200"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-700 shadow-lg shadow-emerald-700/30 flex items-center justify-center group-hover:scale-105 transition-transform">
              <CollectionIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">コレクション作成</p>
              <p className="text-sm text-gray-500">新しい宿泊特集を作成</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles = {
    published: "bg-emerald-100 text-emerald-700",
    draft: "bg-amber-100 text-amber-700",
    hidden: "bg-gray-100 text-gray-600",
  };

  const labels = {
    published: "公開中",
    draft: "下書き",
    hidden: "非表示",
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
        styles[status as keyof typeof styles] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {labels[status as keyof typeof labels] ?? status}
    </span>
  );
}

function PlusIcon({ className }: { className?: string }) {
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
        d="M12 4v16m8-8H4"
      />
    </svg>
  );
}

function ImportIcon({ className }: { className?: string }) {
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
        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
      />
    </svg>
  );
}

function CollectionIcon({ className }: { className?: string }) {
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
        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
      />
    </svg>
  );
}

function RestaurantIcon({ className }: { className?: string }) {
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
        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
      />
    </svg>
  );
}

function MapIcon({ className }: { className?: string }) {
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
        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
      />
    </svg>
  );
}
