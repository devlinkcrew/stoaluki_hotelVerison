"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatRating } from "@/lib/rating";
import { normalizeUrl } from "@/lib/import-restaurants";

interface Restaurant {
  id: string;
  name: string;
  google_place_id: string | null;
  official_url: string | null;
  instagram_url: string | null;
  x_url: string | null;
  tiktok_url: string | null;
  tabelog_url: string | null;
  selection_reason: string | null;
  curator_notes: string | null;
  theme_category: string[] | null;
  cuisine_type: string | null;
  price_range: number | null;
  status: string;
  is_featured: boolean;
  manual_address: string | null;
  manual_latitude: number | null;
  manual_longitude: number | null;
  phone_number: string | null;
  opening_hours: string | null;
  photo_url: string | null;
  description: string | null;
  tabelog_rating: number | null;
  google_rating?: number | null;
  google_rating_count?: number | null;
  google_rating_fetched_at?: string | null;
}

interface RestaurantFormProps {
  restaurant?: Restaurant;
}

const cuisineTypes = [
  "旅館",
  "温泉旅館",
  "リゾートホテル",
  "シティホテル",
  "ブティックホテル",
  "オーベルジュ",
  "グランピング",
  "ヴィラ・コテージ",
  "古民家・町家",
  "民宿・ペンション",
  "ビジネスホテル",
  "その他",
];

const themeCategories = [
  "露天風呂付き客室",
  "源泉かけ流し",
  "サウナ・スパ充実",
  "絶景・オーシャンビュー",
  "記念日・カップル向け",
  "ファミリー歓迎",
  "一人旅歓迎",
  "美食・オーベルジュ",
  "隠れ家・離れ",
  "歴史・老舗",
  "ペット可",
  "ワーケーション向け",
];

export function RestaurantForm({ restaurant }: RestaurantFormProps) {
  const router = useRouter();
  const isEdit = !!restaurant;

  const [formData, setFormData] = useState({
    name: restaurant?.name ?? "",
    google_place_id: restaurant?.google_place_id ?? "",
    official_url: restaurant?.official_url ?? "",
    instagram_url: restaurant?.instagram_url ?? "",
    x_url: restaurant?.x_url ?? "",
    tiktok_url: restaurant?.tiktok_url ?? "",
    tabelog_url: restaurant?.tabelog_url ?? "",
    selection_reason: restaurant?.selection_reason ?? "",
    curator_notes: restaurant?.curator_notes ?? "",
    theme_category: restaurant?.theme_category ?? [],
    cuisine_type: restaurant?.cuisine_type ?? "",
    price_range: restaurant?.price_range ?? 2,
    status: restaurant?.status ?? "draft",
    is_featured: restaurant?.is_featured ?? false,
    manual_address: restaurant?.manual_address ?? "",
    manual_latitude: restaurant?.manual_latitude?.toString() ?? "",
    manual_longitude: restaurant?.manual_longitude?.toString() ?? "",
    phone_number: restaurant?.phone_number ?? "",
    opening_hours: restaurant?.opening_hours ?? "",
    photo_url: restaurant?.photo_url ?? "",
    description: restaurant?.description ?? "",
    tabelog_rating: restaurant?.tabelog_rating?.toString() ?? "",
  });

  const [googleRating, setGoogleRating] = useState<{
    rating: number | null;
    count: number | null;
    fetchedAt: string | null;
  } | null>(
    restaurant?.google_rating != null
      ? {
          rating: restaurant.google_rating,
          count: restaurant.google_rating_count ?? null,
          fetchedAt: restaurant.google_rating_fetched_at ?? null,
        }
      : null
  );
  const [isRefreshingRating, setIsRefreshingRating] = useState(false);
  const [ratingMessage, setRatingMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingCoords, setIsFetchingCoords] = useState(false);
  const [coordsMessage, setCoordsMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      setFormData((prev) => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked,
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleThemeCategoryChange = (category: string) => {
    setFormData((prev) => ({
      ...prev,
      theme_category: prev.theme_category.includes(category)
        ? prev.theme_category.filter((c) => c !== category)
        : [...prev.theme_category, category],
    }));
  };

  const handleFetchCoordinates = async () => {
    const placeId = formData.google_place_id.trim();
    if (!placeId) {
      setCoordsMessage({ type: "error", text: "Place IDを入力してください" });
      return;
    }

    setIsFetchingCoords(true);
    setCoordsMessage(null);

    try {
      const res = await fetch("/api/admin/places/coordinates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_id: placeId }),
      });

      const data = await res.json();

      if (!res.ok) {
        setCoordsMessage({ type: "error", text: data.error || "座標の取得に失敗しました" });
        return;
      }

      setFormData((prev) => ({
        ...prev,
        manual_latitude: String(data.latitude),
        manual_longitude: String(data.longitude),
      }));
      if (data.rating != null) {
        setGoogleRating({
          rating: data.rating,
          count: data.user_ratings_total ?? null,
          fetchedAt: data.fetched_at ?? null,
        });
      }
      setCoordsMessage({
        type: "success",
        text: `座標を取得しました${data.cached ? "（キャッシュ）" : ""}`,
      });
    } catch {
      setCoordsMessage({ type: "error", text: "座標の取得に失敗しました" });
    } finally {
      setIsFetchingCoords(false);
    }
  };

  const handleRefreshGoogleRating = async () => {
    const placeId = formData.google_place_id.trim();
    if (!placeId) {
      setRatingMessage({ type: "error", text: "Place IDを入力してください" });
      return;
    }

    setIsRefreshingRating(true);
    setRatingMessage(null);

    try {
      const res = await fetch("/api/admin/places/coordinates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_id: placeId, force: true }),
      });

      const data = await res.json();

      if (!res.ok) {
        setRatingMessage({ type: "error", text: data.error || "評価の取得に失敗しました" });
        return;
      }

      setGoogleRating({
        rating: data.rating ?? null,
        count: data.user_ratings_total ?? null,
        fetchedAt: data.fetched_at ?? null,
      });
      setRatingMessage({ type: "success", text: "Google評価を更新しました" });
    } catch {
      setRatingMessage({ type: "error", text: "評価の取得に失敗しました" });
    } finally {
      setIsRefreshingRating(false);
    }
  };

  const handleSearchPlace = async () => {
    const name = formData.name.trim();
    if (!name) {
      setCoordsMessage({ type: "error", text: "施設名を入力してください" });
      return;
    }

    setIsFetchingCoords(true);
    setCoordsMessage(null);

    try {
      const res = await fetch("/api/admin/places/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          queries: [{ name, address: formData.manual_address.trim() || undefined }],
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setCoordsMessage({ type: "error", text: data.error || "検索に失敗しました" });
        return;
      }

      const result = data.results?.[0];
      if (!result || result.error) {
        setCoordsMessage({ type: "error", text: result?.error || "施設が見つかりませんでした" });
        return;
      }

      setFormData((prev) => ({
        ...prev,
        google_place_id: result.place_id,
        manual_latitude: String(result.latitude),
        manual_longitude: String(result.longitude),
      }));
      if (result.rating != null) {
        setGoogleRating({
          rating: result.rating,
          count: result.user_ratings_total ?? null,
          fetchedAt: new Date().toISOString(),
        });
      }
      setCoordsMessage({
        type: "success",
        text: `Place IDと座標を取得しました（${result.place_id}）`,
      });
    } catch {
      setCoordsMessage({ type: "error", text: "検索に失敗しました" });
    } finally {
      setIsFetchingCoords(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();

      const data = {
        name: formData.name.trim(),
        google_place_id: formData.google_place_id.trim() || null,
        official_url: normalizeUrl(formData.official_url, "general"),
        instagram_url: normalizeUrl(formData.instagram_url, "instagram"),
        x_url: normalizeUrl(formData.x_url, "x"),
        tiktok_url: normalizeUrl(formData.tiktok_url, "tiktok"),
        tabelog_url: normalizeUrl(formData.tabelog_url, "general"),
        selection_reason: formData.selection_reason.trim() || null,
        curator_notes: formData.curator_notes.trim() || null,
        theme_category:
          formData.theme_category.length > 0 ? formData.theme_category : null,
        cuisine_type: formData.cuisine_type || null,
        price_range: formData.price_range,
        status: formData.status,
        is_featured: formData.is_featured,
        manual_address: formData.manual_address.trim() || null,
        manual_latitude: formData.manual_latitude
          ? parseFloat(formData.manual_latitude)
          : null,
        manual_longitude: formData.manual_longitude
          ? parseFloat(formData.manual_longitude)
          : null,
        phone_number: formData.phone_number.trim() || null,
        opening_hours: formData.opening_hours.trim() || null,
        photo_url: formData.photo_url.trim() || null,
        description: formData.description.trim() || null,
        tabelog_rating: formData.tabelog_rating
          ? parseFloat(formData.tabelog_rating)
          : null,
      };

      if (isEdit) {
        const { error: updateError } = await supabase
          .from("restaurants")
          .update(data)
          .eq("id", restaurant.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("restaurants")
          .insert(data);

        if (insertError) throw insertError;
      }

      router.push("/admin/restaurants");
      router.refresh();
    } catch (err: unknown) {
      console.error("Form submission error:", err);
      const postgrestErr = err as { message?: string; details?: string; hint?: string };
      setError(
        postgrestErr?.message ||
          (err instanceof Error ? err.message : "エラーが発生しました")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!restaurant) return;
    if (!confirm("このホテル・旅館を削除しますか？この操作は取り消せません。")) {
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("restaurants")
        .delete()
        .eq("id", restaurant.id);

      if (deleteError) throw deleteError;

      router.push("/admin/restaurants");
      router.refresh();
    } catch (err) {
      console.error("Delete error:", err);
      setError(
        err instanceof Error ? err.message : "削除に失敗しました"
      );
      setIsSubmitting(false);
    }
  };

  const tabelogRatingNumber = formData.tabelog_rating
    ? parseFloat(formData.tabelog_rating)
    : null;
  const averageRatingPreview = (() => {
    const values = [tabelogRatingNumber, googleRating?.rating ?? null].filter(
      (v): v is number => v != null && !Number.isNaN(v)
    );
    if (values.length === 0) return null;
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  })();

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {error}
        </div>
      )}

      {/* Basic Info */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">基本情報</h2>

        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            ホテル・旅館名 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="例: 箱根 吟遊"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cuisine_type"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              施設タイプ
            </label>
            <select
              id="cuisine_type"
              name="cuisine_type"
              value={formData.cuisine_type}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            >
              <option value="">選択してください</option>
              {cuisineTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="price_range"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              価格帯（1泊1名目安）
            </label>
            <select
              id="price_range"
              name="price_range"
              value={formData.price_range}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            >
              <option value={1}>¥ (〜10,000円)</option>
              <option value={2}>¥¥ (10,000〜25,000円)</option>
              <option value={3}>¥¥¥ (25,000〜50,000円)</option>
              <option value={4}>¥¥¥¥ (50,000円〜)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            テーマカテゴリ
          </label>
          <div className="flex flex-wrap gap-2">
            {themeCategories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleThemeCategoryChange(category)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  formData.theme_category.includes(category)
                    ? "bg-[#2d5a4c] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Facility Details */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">施設詳細情報</h2>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            施設説明
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={formData.description}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="宿の特徴、客室や温泉・料理の魅力..."
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="phone_number"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              電話番号
            </label>
            <input
              type="tel"
              id="phone_number"
              name="phone_number"
              value={formData.phone_number}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              placeholder="0460-82-3355"
            />
          </div>

          <div>
            <label
              htmlFor="opening_hours"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              チェックイン / チェックアウト
            </label>
            <input
              type="text"
              id="opening_hours"
              name="opening_hours"
              value={formData.opening_hours}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              placeholder="IN 15:00 / OUT 11:00"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="photo_url"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            写真URL
          </label>
          <input
            type="url"
            id="photo_url"
            name="photo_url"
            value={formData.photo_url}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="https://..."
          />
          <p className="mt-1 text-xs text-gray-500">
            施設の写真URL（外部URLまたはアップロード済みURL）
          </p>
        </div>
      </div>

      {/* Google Place ID */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">Google Places</h2>
        <p className="text-sm text-gray-500">
          Place IDを設定すると、緯度・経度を自動取得できます
        </p>

        <div>
          <button
            type="button"
            onClick={handleSearchPlace}
            disabled={isFetchingCoords || !formData.name.trim()}
            className="w-full px-4 py-2 border-2 border-dashed border-emerald-300 text-[#2d5a4c] text-sm font-medium rounded-lg hover:bg-emerald-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isFetchingCoords ? "検索中..." : "施設名・住所からPlace IDを検索"}
          </button>
        </div>

        <div>
          <label
            htmlFor="google_place_id"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Google Place ID
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              id="google_place_id"
              name="google_place_id"
              value={formData.google_place_id}
              onChange={(e) => {
                handleChange(e);
                setCoordsMessage(null);
              }}
              className="flex-1 px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 font-mono text-sm"
              placeholder="ChIJ..."
            />
            <button
              type="button"
              onClick={handleFetchCoordinates}
              disabled={isFetchingCoords || !formData.google_place_id.trim()}
              className="px-4 py-2 bg-[#2d5a4c] text-white text-sm font-medium rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isFetchingCoords ? "取得中..." : "座標を取得"}
            </button>
          </div>
          {coordsMessage && (
            <p className={`mt-1 text-sm ${coordsMessage.type === "success" ? "text-green-600" : "text-red-600"}`}>
              {coordsMessage.text}
            </p>
          )}
        </div>
      </div>

      {/* Ratings */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">評価</h2>
        <p className="text-sm text-gray-500">
          Google評価と宿泊予約サイト評価の平均が施設詳細に表示されます
        </p>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <span className="block text-sm font-medium text-gray-700 mb-1">
              Google評価
            </span>
            <div className="px-4 py-2 border border-emerald-200 rounded-lg bg-gray-50 text-gray-700">
              {googleRating?.rating != null ? (
                <span>
                  ★ {formatRating(googleRating.rating)}
                  {googleRating.count != null && (
                    <span className="text-gray-500">
                      {" "}
                      （{googleRating.count}件）
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-gray-400">未取得</span>
              )}
            </div>
            {googleRating?.fetchedAt && (
              <p className="mt-1 text-xs text-gray-500">
                取得日時: {new Date(googleRating.fetchedAt).toLocaleString("ja-JP")}
              </p>
            )}
            <button
              type="button"
              onClick={handleRefreshGoogleRating}
              disabled={isRefreshingRating || !formData.google_place_id.trim()}
              className="mt-2 px-3 py-1.5 border border-emerald-300 text-[#2d5a4c] text-sm font-medium rounded-lg hover:bg-emerald-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isRefreshingRating ? "更新中..." : "今すぐ更新"}
            </button>
            {ratingMessage && (
              <p className={`mt-1 text-sm ${ratingMessage.type === "success" ? "text-green-600" : "text-red-600"}`}>
                {ratingMessage.text}
              </p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Place IDがあれば自動取得され、定期的にバックグラウンドで更新されます
            </p>
          </div>

          <div>
            <label
              htmlFor="tabelog_rating"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              宿泊予約サイト評価（楽天トラベル・一休.com等）
            </label>
            <input
              type="number"
              id="tabelog_rating"
              name="tabelog_rating"
              min={0}
              max={5}
              step={0.01}
              value={formData.tabelog_rating}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              placeholder="4.65"
            />
            <p className="mt-1 text-xs text-gray-500">
              {formData.tabelog_url ? (
                <a
                  href={formData.tabelog_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2d5a4c] underline"
                >
                  予約サイトページ
                </a>
              ) : (
                "予約サイトページ"
              )}
              のクチコミ評価（5点満点）を確認して入力してください
            </p>
          </div>
        </div>

        {averageRatingPreview != null && (
          <p className="text-sm text-gray-600">
            表示される平均評価（プレビュー）: <span className="font-semibold text-[#2d5a4c]">★ {formatRating(averageRatingPreview)}</span>
          </p>
        )}
      </div>

      {/* URLs */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">外部リンク</h2>

        <div>
          <label
            htmlFor="official_url"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            公式サイト
          </label>
          <input
            type="url"
            id="official_url"
            name="official_url"
            value={formData.official_url}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="https://..."
          />
        </div>

        <div>
          <label
            htmlFor="tabelog_url"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            宿泊予約サイト（楽天トラベル / 一休.com / じゃらん等）
          </label>
          <input
            type="text"
            id="tabelog_url"
            name="tabelog_url"
            value={formData.tabelog_url}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="https://travel.rakuten.co.jp/... または https://www.ikkyu.com/..."
          />
        </div>

        <div>
          <label
            htmlFor="instagram_url"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Instagram
          </label>
          <input
            type="text"
            id="instagram_url"
            name="instagram_url"
            value={formData.instagram_url}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="https://instagram.com/... または @アカウント名"
          />
        </div>

        <div>
          <label
            htmlFor="x_url"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            X
          </label>
          <input
            type="text"
            id="x_url"
            name="x_url"
            value={formData.x_url}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="https://x.com/... または @アカウント名"
          />
        </div>

        <div>
          <label
            htmlFor="tiktok_url"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            TikTok
          </label>
          <input
            type="text"
            id="tiktok_url"
            name="tiktok_url"
            value={formData.tiktok_url}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="https://tiktok.com/... または @アカウント名"
          />
        </div>
      </div>

      {/* Curation */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">
          キュレーション情報
        </h2>

        <div>
          <label
            htmlFor="selection_reason"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            選定理由
          </label>
          <textarea
            id="selection_reason"
            name="selection_reason"
            rows={3}
            value={formData.selection_reason}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="この宿を選んだ理由..."
          />
        </div>

        <div>
          <label
            htmlFor="curator_notes"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            キュレーターメモ（内部用）
          </label>
          <textarea
            id="curator_notes"
            name="curator_notes"
            rows={2}
            value={formData.curator_notes}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="内部メモ..."
          />
        </div>
      </div>

      {/* Manual Location */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">
          手動位置情報（オプション）
        </h2>
        <p className="text-sm text-gray-500">
          Google Place IDがない場合、または上書きしたい場合に使用
        </p>

        <div>
          <label
            htmlFor="manual_address"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            住所
          </label>
          <input
            type="text"
            id="manual_address"
            name="manual_address"
            value={formData.manual_address}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="神奈川県足柄下郡箱根町..."
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="manual_latitude"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              緯度
            </label>
            <input
              type="text"
              id="manual_latitude"
              name="manual_latitude"
              value={formData.manual_latitude}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 font-mono"
              placeholder="35.2442"
            />
          </div>
          <div>
            <label
              htmlFor="manual_longitude"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              経度
            </label>
            <input
              type="text"
              id="manual_longitude"
              name="manual_longitude"
              value={formData.manual_longitude}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 font-mono"
              placeholder="139.0597"
            />
          </div>
        </div>
      </div>

      {/* Status */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2d5a4c]">公開設定</h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="status"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              ステータス
            </label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            >
              <option value="draft">下書き</option>
              <option value="published">公開</option>
              <option value="hidden">非表示</option>
            </select>
          </div>

          <div className="flex items-center">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="is_featured"
                checked={formData.is_featured}
                onChange={handleChange}
                className="w-5 h-5 rounded border-gray-300 text-[#2d5a4c] focus:ring-emerald-600"
              />
              <span className="text-sm font-medium text-gray-700">
                おすすめとして表示
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div>
          {isEdit && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSubmitting}
              className="px-4 py-2 text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
            >
              削除
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 border border-emerald-200 rounded-lg text-gray-700 hover:bg-emerald-50 transition-colors"
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-[#2d5a4c] text-white rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? "保存中..." : isEdit ? "更新する" : "登録する"}
          </button>
        </div>
      </div>
    </form>
  );
}
