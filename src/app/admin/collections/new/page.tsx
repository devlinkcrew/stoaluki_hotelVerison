"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function NewCollectionPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const title = formData.get("title") as string;
    const slug = formData.get("slug") as string;
    const description = formData.get("description") as string;
    const status = formData.get("status") as string;
    const displayOrder = parseInt(formData.get("display_order") as string) || 0;
    const coverImageUrl = formData.get("cover_image_url") as string;

    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();

    const { data, error: insertError } = await supabase
      .from("collections")
      .insert({
        title,
        slug,
        description: description || null,
        status,
        display_order: displayOrder,
        cover_image_url: coverImageUrl || null,
        created_by: user?.id || null,
      })
      .select()
      .single();

    if (insertError) {
      setError(insertError.message);
      setIsSubmitting(false);
      return;
    }

    router.push(`/admin/collections/${data.id}`);
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-[#2d5a4c] rounded-2xl shadow-lg p-6">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/collections"
            className="p-2 bg-white/20 rounded-lg text-white hover:bg-white/30 transition-colors"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">
              新規コレクション作成
            </h1>
            <p className="mt-1 text-sm text-white/80">
              新しい宿泊特集コレクションを作成します
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
            タイトル <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            required
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="例: 箱根・伊豆の隠れ家温泉宿"
            onChange={(e) => {
              const slugInput = document.getElementById("slug") as HTMLInputElement;
              if (slugInput && !slugInput.dataset.modified) {
                slugInput.value = generateSlug(e.target.value);
              }
            }}
          />
        </div>

        {/* Slug */}
        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-gray-700 mb-1">
            スラッグ（URL用） <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="text-gray-500 text-sm">/collections/</span>
            <input
              type="text"
              id="slug"
              name="slug"
              required
              pattern="^[a-z0-9-]+$"
              className="flex-1 px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              placeholder="hakone-onsen-ryokan"
              onChange={(e) => {
                e.currentTarget.dataset.modified = "true";
              }}
            />
          </div>
          <p className="mt-1 text-xs text-gray-500">
            半角英数字とハイフンのみ使用可能
          </p>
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
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="このコレクションの説明を入力..."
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
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            placeholder="https://..."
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
            defaultValue="draft"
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
            defaultValue={0}
            min={0}
            className="w-full px-4 py-2 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
          />
          <p className="mt-1 text-xs text-gray-500">
            数字が小さいほど上に表示されます
          </p>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-4 pt-4 border-t border-emerald-100">
          <Link
            href="/admin/collections"
            className="px-4 py-2 text-gray-700 hover:text-gray-900"
          >
            キャンセル
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-[#2d5a4c] text-white font-medium rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "作成中..." : "作成する"}
          </button>
        </div>
      </form>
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
