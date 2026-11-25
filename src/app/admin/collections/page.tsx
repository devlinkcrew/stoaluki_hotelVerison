import { createServiceClient } from "@/lib/supabase/server";
import Link from "next/link";
import type { Collection } from "@/types/database";
import { SetDisplayedCollectionButton } from "@/components/admin/set-displayed-collection-button";

export const dynamic = "force-dynamic";

interface CollectionWithCount extends Collection {
  restaurant_count: number;
}

interface SearchParams {
  status?: string;
  search?: string;
}

export default async function AdminCollectionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const supabase = createServiceClient();

  const status = params.status;
  const search = params.search;

  // Get collections with restaurant count
  let query = supabase.from("collections").select(`
    *,
    collection_restaurants(count)
  `);

  if (status) {
    query = query.eq("status", status);
  }

  if (search) {
    query = query.ilike("title", `%${search}%`);
  }

  const { data: collections } = await query.order("display_order", {
    ascending: true,
  });

  // Transform data to include restaurant count
  const collectionsWithCount: CollectionWithCount[] = (collections ?? []).map(
    (collection) => ({
      ...collection,
      restaurant_count: Array.isArray(collection.collection_restaurants)
        ? collection.collection_restaurants[0]?.count ?? 0
        : 0,
    })
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#2d5a4c] rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">コレクション管理</h1>
            <p className="mt-1 text-sm text-white/80">
              宿泊特集コレクションの作成と管理
            </p>
          </div>
          <Link
            href="/admin/collections/new"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-[#2d5a4c] hover:bg-gray-50 transition-colors shadow-md"
          >
            <PlusIcon className="w-4 h-4" />
            新規作成
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <form className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="search" className="sr-only">
              検索
            </label>
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                id="search"
                name="search"
                defaultValue={search}
                placeholder="コレクション名で検索..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
            </div>
          </div>
          <div>
            <label htmlFor="status" className="sr-only">
              ステータス
            </label>
            <select
              id="status"
              name="status"
              defaultValue={status}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            >
              <option value="">すべてのステータス</option>
              <option value="active">公開中</option>
              <option value="draft">下書き</option>
              <option value="archived">アーカイブ</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            検索
          </button>
          {(status || search) && (
            <Link
              href="/admin/collections"
              className="px-4 py-2 text-gray-500 hover:text-gray-700"
            >
              クリア
            </Link>
          )}
        </form>
      </div>

      {/* Results count */}
      <div className="text-sm text-gray-500">
        {collectionsWithCount.length}件のコレクション
        {status && ` (${statusLabel(status)})`}
        {search && ` - "${search}" の検索結果`}
      </div>

      {/* Collection Cards */}
      {collectionsWithCount.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collectionsWithCount.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-emerald-100 rounded-full flex items-center justify-center">
            <CollectionIcon className="w-8 h-8 text-[#2d5a4c]" />
          </div>
          <p className="font-medium text-gray-700">
            コレクションが見つかりません
          </p>
          <p className="mt-1 text-sm text-gray-500">
            新しいコレクションを作成してください
          </p>
          <Link
            href="/admin/collections/new"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-[#2d5a4c] text-white rounded-lg hover:bg-emerald-800 transition-colors text-sm font-medium"
          >
            <PlusIcon className="w-4 h-4" />
            コレクションを作成
          </Link>
        </div>
      )}
    </div>
  );
}

function CollectionCard({ collection }: { collection: CollectionWithCount }) {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      {/* Cover Image */}
      <div className="relative h-32 bg-gradient-to-br from-[#2d5a4c] to-teal-700">
        {collection.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- 管理者が任意のURLを入力するためnext/imageのremotePatterns許可リストに収まらない
          <img
            src={collection.cover_image_url}
            alt={collection.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <CollectionIcon className="w-12 h-12 text-white/50" />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <StatusBadge status={collection.status} />
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-gray-900">{collection.title}</h3>
        {collection.description && (
          <p className="mt-1 text-sm text-gray-500 line-clamp-2">
            {collection.description}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between text-sm">
          <div className="flex items-center gap-4 text-gray-500">
            <span className="flex items-center gap-1">
              <RestaurantIcon className="w-4 h-4" />
              {collection.restaurant_count}件
            </span>
            <span>順序: {collection.display_order}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <SetDisplayedCollectionButton
            collectionId={collection.id}
            isDisplayed={collection.is_displayed}
          />
        </div>

        <div className="mt-3">
          <Link
            href={`/admin/collections/${collection.id}`}
            className="block text-center py-2 bg-[#2d5a4c] text-white text-sm font-medium rounded-lg hover:bg-emerald-800 transition-colors"
          >
            編集
          </Link>
        </div>
      </div>
    </div>
  );
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    active: "公開中",
    draft: "下書き",
    archived: "アーカイブ",
  };
  return labels[status] ?? status;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-green-500 text-white",
    draft: "bg-yellow-500 text-white",
    archived: "bg-gray-500 text-white",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
        styles[status] ?? "bg-gray-500 text-white"
      }`}
    >
      {statusLabel(status)}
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
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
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
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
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

