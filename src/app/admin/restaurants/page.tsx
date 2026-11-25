import { createServiceClient } from "@/lib/supabase/server";
import Link from "next/link";
import { DeleteRestaurantButton } from "@/components/admin/delete-restaurant-button";

export const dynamic = "force-dynamic";

interface SearchParams {
  status?: string;
  search?: string;
  page?: string;
}

export default async function AdminRestaurantsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const supabase = createServiceClient();

  const status = params.status;
  const search = params.search;
  const page = parseInt(params.page ?? "1");
  const perPage = 20;

  let query = supabase
    .from("restaurants")
    .select("*", {
      count: "exact",
    });

  if (status) {
    query = query.eq("status", status);
  }

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  const { data: restaurants, count, error } = await query
    .order("created_at", { ascending: false })
    .range((page - 1) * perPage, page * perPage - 1);

  if (error) {
    console.error("Error fetching restaurants:", error);
  }

  const totalPages = Math.ceil((count ?? 0) / perPage);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#2d5a4c] rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">ホテル・旅館管理</h1>
            <p className="mt-1 text-sm text-white/80">
              登録されているホテル・旅館の一覧と管理
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/restaurants/import"
              className="inline-flex items-center gap-2 rounded-lg bg-white/20 backdrop-blur px-4 py-2 text-sm font-medium text-white hover:bg-white/30 transition-colors"
            >
              <ImportIcon className="w-4 h-4" />
              CSVインポート
            </Link>
            <Link
              href="/admin/restaurants/new"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-[#2d5a4c] hover:bg-gray-50 transition-colors shadow-md"
            >
              <PlusIcon className="w-4 h-4" />
              新規追加
            </Link>
          </div>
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
                placeholder="ホテル・旅館名で検索..."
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
              <option value="published">公開中</option>
              <option value="draft">下書き</option>
              <option value="hidden">非表示</option>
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
              href="/admin/restaurants"
              className="px-4 py-2 text-gray-500 hover:text-gray-700"
            >
              クリア
            </Link>
          )}
        </form>
      </div>

      {/* Results count */}
      <div className="text-sm text-gray-500">
        {count ?? 0}件のホテル・旅館
        {status && ` (${statusLabel(status)})`}
        {search && ` - "${search}" の検索結果`}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-emerald-50 border-b border-emerald-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  ホテル・旅館
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  ステータス
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  評価
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  Google Place ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  追加日
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {restaurants && restaurants.length > 0 ? (
                restaurants.map((restaurant) => (
                  <tr key={restaurant.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center text-[#2d5a4c]">
                          <RestaurantIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <Link
                            href={`/admin/restaurants/${restaurant.id}`}
                            className="font-medium text-gray-900 hover:text-[#2d5a4c]"
                          >
                            {restaurant.name}
                          </Link>
                          {restaurant.cuisine_type && (
                            <p className="text-sm text-gray-500">
                              {restaurant.cuisine_type}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={restaurant.status} />
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-400">-</span>
                    </td>
                    <td className="px-6 py-4">
                      {restaurant.google_place_id ? (
                        <span className="text-sm text-gray-500 font-mono">
                          {restaurant.google_place_id.slice(0, 20)}...
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">未設定</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(restaurant.created_at).toLocaleDateString(
                        "ja-JP"
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/admin/restaurants/${restaurant.id}`}
                          className="p-2 text-gray-400 hover:text-[#2d5a4c]"
                          title="編集"
                        >
                          <EditIcon className="w-4 h-4" />
                        </Link>
                        <DeleteRestaurantButton
                          restaurantId={restaurant.id}
                          restaurantName={restaurant.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                      <div className="w-16 h-16 mx-auto mb-4 bg-emerald-100 rounded-full flex items-center justify-center">
                        <RestaurantIcon className="w-8 h-8 text-[#2d5a4c]" />
                      </div>
                      <p className="font-medium text-gray-700">
                        ホテル・旅館が見つかりません
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        新しいホテル・旅館を追加してください
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {(page - 1) * perPage + 1} - {Math.min(page * perPage, count ?? 0)}{" "}
              / {count}件
            </p>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  href={`/admin/restaurants?page=${page - 1}${
                    status ? `&status=${status}` : ""
                  }${search ? `&search=${search}` : ""}`}
                  className="px-3 py-1 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
                >
                  前へ
                </Link>
              )}
              <span className="text-sm text-gray-700">
                {page} / {totalPages}
              </span>
              {page < totalPages && (
                <Link
                  href={`/admin/restaurants?page=${page + 1}${
                    status ? `&status=${status}` : ""
                  }${search ? `&search=${search}` : ""}`}
                  className="px-3 py-1 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
                >
                  次へ
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    published: "公開中",
    draft: "下書き",
    hidden: "非表示",
  };
  return labels[status] ?? status;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-green-100 text-green-700",
    draft: "bg-yellow-100 text-yellow-700",
    hidden: "bg-gray-100 text-gray-700",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        styles[status] ?? "bg-gray-100 text-gray-700"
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

function EditIcon({ className }: { className?: string }) {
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
        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
      />
    </svg>
  );
}
