"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Collection, Restaurant, CollectionRestaurant } from "@/types/database";

interface CollectionRestaurantWithDetails extends CollectionRestaurant {
  restaurant: Restaurant;
}

export default function EditCollectionPage() {
  const router = useRouter();
  const params = useParams();
  const collectionId = params.id as string;

  const [collection, setCollection] = useState<Collection | null>(null);
  const [collectionRestaurants, setCollectionRestaurants] = useState<CollectionRestaurantWithDetails[]>([]);
  const [availableRestaurants, setAvailableRestaurants] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddRestaurant, setShowAddRestaurant] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();

      // Fetch collection
      const { data: collectionData, error: collectionError } = await supabase
        .from("collections")
        .select("*")
        .eq("id", collectionId)
        .single();

      if (collectionError) {
        setError("コレクションが見つかりません");
        return;
      }

      setCollection(collectionData);

      // Fetch collection restaurants
      const { data: crData } = await supabase
        .from("collection_restaurants")
        .select(`
          *,
          restaurant:restaurants(*)
        `)
        .eq("collection_id", collectionId)
        .order("display_order", { ascending: true });

      setCollectionRestaurants((crData as CollectionRestaurantWithDetails[]) ?? []);

      // Fetch available restaurants (published ones not in this collection)
      const { data: allRestaurants } = await supabase
        .from("restaurants")
        .select("*")
        .eq("status", "published")
        .order("name", { ascending: true });

      const usedIds = new Set((crData ?? []).map((cr) => cr.restaurant_id));
      setAvailableRestaurants(
        (allRestaurants ?? []).filter((r) => !usedIds.has(r.id))
      );
    } finally {
      setIsLoading(false);
    }
  }, [collectionId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const supabase = createClient();

    const { error: updateError } = await supabase
      .from("collections")
      .update({
        title: formData.get("title") as string,
        slug: formData.get("slug") as string,
        description: (formData.get("description") as string) || null,
        status: formData.get("status") as string,
        display_order: parseInt(formData.get("display_order") as string) || 0,
        cover_image_url: (formData.get("cover_image_url") as string) || null,
      })
      .eq("id", collectionId);

    if (updateError) {
      setError(updateError.message);
      setIsSaving(false);
      return;
    }

    setIsSaving(false);
    router.refresh();
  };

  const handleAddRestaurant = async (restaurantId: string) => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const maxOrder = Math.max(
      0,
      ...collectionRestaurants.map((cr) => cr.display_order)
    );

    const { data, error } = await supabase
      .from("collection_restaurants")
      .insert({
        collection_id: collectionId,
        restaurant_id: restaurantId,
        display_order: maxOrder + 1,
        added_by: user?.id || null,
      })
      .select(`
        *,
        restaurant:restaurants(*)
      `)
      .single();

    if (!error && data) {
      setCollectionRestaurants([...collectionRestaurants, data as CollectionRestaurantWithDetails]);
      setAvailableRestaurants(
        availableRestaurants.filter((r) => r.id !== restaurantId)
      );
    }
  };

  const handleRemoveRestaurant = async (crId: string) => {
    if (!confirm("このホテル・旅館をコレクションから削除しますか？")) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("collection_restaurants")
      .delete()
      .eq("id", crId);

    if (!error) {
      const removedCr = collectionRestaurants.find((cr) => cr.id === crId);
      setCollectionRestaurants(
        collectionRestaurants.filter((cr) => cr.id !== crId)
      );
      if (removedCr) {
        setAvailableRestaurants([...availableRestaurants, removedCr.restaurant]);
      }
    }
  };

  const handleDeleteCollection = async () => {
    if (!confirm("このコレクションを削除しますか？この操作は取り消せません。")) return;

    setIsDeleting(true);
    const supabase = createClient();

    // Delete collection_restaurants first
    await supabase
      .from("collection_restaurants")
      .delete()
      .eq("collection_id", collectionId);

    // Delete collection
    const { error } = await supabase
      .from("collections")
      .delete()
      .eq("id", collectionId);

    if (error) {
      setError(error.message);
      setIsDeleting(false);
      return;
    }

    router.push("/admin/collections");
  };

  const filteredRestaurants = availableRestaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.cuisine_type?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2d5a4c]" />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">{error || "コレクションが見つかりません"}</p>
        <Link
          href="/admin/collections"
          className="mt-4 inline-block text-[#2d5a4c] hover:text-emerald-800"
        >
          一覧に戻る
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#2d5a4c] rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/collections"
              className="p-2 bg-white/20 rounded-lg text-white hover:bg-white/30 transition-colors"
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </Link>
            <div>
              <p className="text-sm text-white/80 mb-1">コレクション編集</p>
              <h1 className="text-2xl font-bold text-white">
                {collection.title}
              </h1>
            </div>
          </div>
          <button
            onClick={handleDeleteCollection}
            disabled={isDeleting}
            className="px-4 py-2 bg-white/20 text-white hover:bg-white/30 rounded-lg transition-colors disabled:opacity-50"
          >
            {isDeleting ? "削除中..." : "削除"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Collection Details Form */}
        <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm p-6 space-y-6">
          <h2 className="font-semibold text-[#2d5a4c] pb-4 border-b border-emerald-100">基本情報</h2>

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              タイトル
            </label>
            <input
              type="text"
              id="title"
              name="title"
              required
              defaultValue={collection.title}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {/* Slug */}
          <div>
            <label htmlFor="slug" className="block text-sm font-medium text-gray-700 mb-1">
              スラッグ
            </label>
            <input
              type="text"
              id="slug"
              name="slug"
              required
              pattern="^[a-z0-9-]+$"
              defaultValue={collection.slug}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              説明
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              defaultValue={collection.description || ""}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {/* Cover Image URL */}
          <div>
            <label htmlFor="cover_image_url" className="block text-sm font-medium text-gray-700 mb-1">
              カバー画像URL
            </label>
            <input
              type="url"
              id="cover_image_url"
              name="cover_image_url"
              defaultValue={collection.cover_image_url || ""}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {/* Status */}
          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
              ステータス
            </label>
            <select
              id="status"
              name="status"
              defaultValue={collection.status}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            >
              <option value="draft">下書き</option>
              <option value="active">公開</option>
              <option value="archived">アーカイブ</option>
            </select>
          </div>

          {/* Display Order */}
          <div>
            <label htmlFor="display_order" className="block text-sm font-medium text-gray-700 mb-1">
              表示順序
            </label>
            <input
              type="number"
              id="display_order"
              name="display_order"
              defaultValue={collection.display_order}
              min={0}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          <div className="pt-4 border-t border-emerald-100">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full px-4 py-2 bg-[#2d5a4c] text-white font-medium rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50"
            >
              {isSaving ? "保存中..." : "保存"}
            </button>
          </div>
        </form>

        {/* Restaurants in Collection */}
        <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-emerald-100">
            <h2 className="font-semibold text-[#2d5a4c]">
              ホテル・旅館 ({collectionRestaurants.length}件)
            </h2>
            <button
              onClick={() => setShowAddRestaurant(!showAddRestaurant)}
              className="px-3 py-1.5 bg-[#2d5a4c] text-white text-sm font-medium rounded-lg hover:bg-emerald-800 transition-colors"
            >
              {showAddRestaurant ? "閉じる" : "追加"}
            </button>
          </div>

          {/* Add Restaurant Modal */}
          {showAddRestaurant && (
            <div className="rounded-lg p-4 bg-emerald-50 space-y-3">
              <input
                type="text"
                placeholder="ホテル・旅館を検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 text-sm"
              />
              <div className="max-h-48 overflow-y-auto space-y-2">
                {filteredRestaurants.length > 0 ? (
                  filteredRestaurants.slice(0, 10).map((restaurant) => (
                    <button
                      key={restaurant.id}
                      onClick={() => handleAddRestaurant(restaurant.id)}
                      className="w-full flex items-center justify-between p-2 hover:bg-white rounded-lg transition-colors text-left"
                    >
                      <div>
                        <p className="font-medium text-gray-900 text-sm">
                          {restaurant.name}
                        </p>
                        {restaurant.cuisine_type && (
                          <p className="text-xs text-gray-500">
                            {restaurant.cuisine_type}
                          </p>
                        )}
                      </div>
                      <PlusIcon className="w-4 h-4 text-[#2d5a4c]" />
                    </button>
                  ))
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    追加可能なホテル・旅館がありません
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Restaurant List */}
          <div className="space-y-2">
            {collectionRestaurants.length > 0 ? (
              collectionRestaurants.map((cr, index) => (
                <div
                  key={cr.id}
                  className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-400 w-6">{index + 1}</span>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">
                        {cr.restaurant.name}
                      </p>
                      {cr.restaurant.cuisine_type && (
                        <p className="text-xs text-gray-500">
                          {cr.restaurant.cuisine_type}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveRestaurant(cr.id)}
                    className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                    title="削除"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">
                ホテル・旅館がまだ追加されていません
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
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

function TrashIcon({ className }: { className?: string }) {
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
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  );
}
