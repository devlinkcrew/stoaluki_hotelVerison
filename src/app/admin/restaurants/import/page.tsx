"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import {
  parseCSV as parseCSVLib,
  importRestaurants,
  type ParsedRestaurant,
} from "@/lib/import-restaurants";

const exampleCSV = `name,google_place_id,cuisine_type,price_range,theme_category,description,phone_number,opening_hours,manual_address,selection_reason,official_url,instagram_url,x_url,tiktok_url,tabelog_url,photo_url
箱根 吟遊,ChIJxxxxxxxx,温泉旅館,4,露天風呂付き客室|記念日・カップル向け,箱根連山を望む全室露天風呂付きの隠れ家温泉旅館。,0460-82-3355,IN 14:00 / OUT 11:00,神奈川県足柄下郡箱根町宮ノ下100-1,絶景の露天風呂と極上のおもてなし,https://example.com/ginyu,https://instagram.com/hakone_ginyu,https://x.com/hakone_ginyu,https://tiktok.com/@hakone_ginyu,https://www.ikyu.com/xxx,https://example.com/photo1.jpg
熱海ふふ,ChIJyyyyyyyy,リゾートホテル,4,源泉かけ流し|美食・オーベルジュ,森に佇む全室スイートのスモールラグジュアリーリゾート。,0557-86-3646,IN 15:00 / OUT 11:00,静岡県熱海市水口町11-48,プライベート空間と旬の日本料理,https://example.com/fufu,https://instagram.com/atami_fufu,https://x.com/atami_fufu,https://tiktok.com/@atami_fufu,https://travel.rakuten.co.jp/HOTEL/yyy,https://example.com/photo2.jpg`;

export default function ImportRestaurantsPage() {
  const router = useRouter();
  const [csvContent, setCsvContent] = useState("");
  const [parsedData, setParsedData] = useState<ParsedRestaurant[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: number;
    failed: number;
    coordsFetched?: number;
    placeIdFound?: number;
    placeIdNotFound?: number;
  } | null>(null);

  const parseCSV = useCallback((content: string) => {
    setParseError(null);
    setParsedData([]);

    const { data, error } = parseCSVLib(content);
    if (error) {
      setParseError(error);
      return;
    }

    setParsedData(data);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setCsvContent(content);
      parseCSV(content);
    };
    reader.readAsText(file);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const content = e.target.value;
    setCsvContent(content);
    if (content.trim()) {
      parseCSV(content);
    } else {
      setParsedData([]);
      setParseError(null);
    }
  };

  const handleImport = async () => {
    if (parsedData.length === 0) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const supabase = createClient();
      const result = await importRestaurants(parsedData, supabase);
      setImportResult(result);

      if (result.success > 0) {
        setTimeout(() => {
          router.push("/admin/restaurants");
          router.refresh();
        }, 2000);
      }
    } catch {
      setImportResult({ success: 0, failed: parsedData.length });
    } finally {
      setIsImporting(false);
    }
  };

  const loadExample = () => {
    setCsvContent(exampleCSV);
    parseCSV(exampleCSV);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Page Header */}
      <div className="bg-[#2d5a4c] rounded-2xl shadow-lg p-6">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/restaurants"
            className="p-2 bg-white/20 rounded-lg text-white hover:bg-white/30 transition-colors"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">CSVインポート</h1>
            <p className="mt-1 text-sm text-white/80">
              CSVファイルから複数のホテル・旅館を一括登録
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Instructions */}
        <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
          <h3 className="font-medium text-[#2d5a4c] mb-2">CSV形式について</h3>
          <p className="text-sm text-emerald-900 mb-2">
            以下の列がサポートされています（name は必須）:
          </p>
          <div className="grid md:grid-cols-2 gap-x-4 gap-y-1 text-sm text-emerald-900">
            <div><code className="bg-emerald-100 px-1 rounded">name</code> - ホテル・旅館名（必須）</div>
            <div><code className="bg-emerald-100 px-1 rounded">google_place_id</code> - Place ID</div>
            <div><code className="bg-emerald-100 px-1 rounded">cuisine_type</code> - 施設タイプ</div>
            <div><code className="bg-emerald-100 px-1 rounded">price_range</code> - 価格帯 (1-4)</div>
            <div><code className="bg-emerald-100 px-1 rounded">theme_category</code> - テーマ（|区切り）</div>
            <div><code className="bg-emerald-100 px-1 rounded">description</code> - 施設説明</div>
            <div><code className="bg-emerald-100 px-1 rounded">phone_number</code> - 電話番号</div>
            <div><code className="bg-emerald-100 px-1 rounded">opening_hours</code> - チェックイン / チェックアウト</div>
            <div><code className="bg-emerald-100 px-1 rounded">manual_address</code> - 住所</div>
            <div><code className="bg-emerald-100 px-1 rounded">selection_reason</code> - 選定理由</div>
            <div><code className="bg-emerald-100 px-1 rounded">official_url</code> - 公式サイト</div>
            <div><code className="bg-emerald-100 px-1 rounded">instagram_url</code> - Instagram</div>
            <div><code className="bg-emerald-100 px-1 rounded">x_url</code> - X (Twitter)</div>
            <div><code className="bg-emerald-100 px-1 rounded">tiktok_url</code> - TikTok</div>
            <div><code className="bg-emerald-100 px-1 rounded">tabelog_url</code> - 宿泊予約サイト（booking_url 可）</div>
            <div><code className="bg-emerald-100 px-1 rounded">photo_url</code> - 写真URL</div>
          </div>
          <button
            type="button"
            onClick={loadExample}
            className="mt-3 text-sm text-[#2d5a4c] hover:text-emerald-800 underline font-medium"
          >
            サンプルデータを読み込む
          </button>
        </div>

        {/* File Upload */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#2d5a4c] mb-4">
            ファイルアップロード
          </h2>
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-emerald-200 rounded-lg cursor-pointer hover:border-[#2d5a4c] hover:bg-emerald-50 transition-colors">
            <div className="flex flex-col items-center justify-center">
              <UploadIcon className="w-8 h-8 text-gray-400 mb-2" />
              <span className="text-sm text-gray-600">
                CSVファイルをドラッグ＆ドロップまたはクリックして選択
              </span>
            </div>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Text Input */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-[#2d5a4c] mb-4">
            または直接入力
          </h2>
          <textarea
            rows={8}
            value={csvContent}
            onChange={handleTextChange}
            placeholder="name,cuisine_type,price_range,selection_reason&#10;箱根 吟遊,温泉旅館,4,絶景の露天風呂と極上のおもてなし&#10;..."
            className="w-full px-4 py-3 border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 font-mono text-sm"
          />
        </div>

        {/* Parse Error */}
        {parseError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {parseError}
          </div>
        )}

        {/* Preview */}
        {parsedData.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-emerald-50">
              <h2 className="font-semibold text-[#2d5a4c]">
                プレビュー ({parsedData.length}件)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-emerald-50 border-b border-emerald-100">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-[#2d5a4c]">
                      #
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-[#2d5a4c]">
                      施設名
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-[#2d5a4c]">
                      施設タイプ
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-[#2d5a4c]">
                      価格帯
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-[#2d5a4c]">
                      選定理由
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {parsedData.slice(0, 10).map((item, index) => (
                    <tr key={index}>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-2 text-sm font-medium text-gray-900">
                        {item.name}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        {item.cuisine_type || "-"}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        {item.price_range
                          ? "¥".repeat(item.price_range)
                          : "-"}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500 max-w-[200px] truncate">
                        {item.selection_reason || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedData.length > 10 && (
                <div className="px-4 py-2 text-sm text-gray-500 border-t">
                  他 {parsedData.length - 10} 件...
                </div>
              )}
            </div>
          </div>
        )}

        {/* Import Result */}
        {importResult && (
          <div
            className={`rounded-lg p-4 ${
              importResult.failed === 0
                ? "bg-green-50 border border-green-200 text-green-700"
                : "bg-yellow-50 border border-yellow-200 text-yellow-700"
            }`}
          >
            <p className="font-medium">
              インポート完了: {importResult.success}件成功
              {importResult.failed > 0 && `、${importResult.failed}件失敗`}
            </p>
            {((importResult.placeIdFound ?? 0) > 0 || (importResult.coordsFetched ?? 0) > 0) && (
              <p className="text-sm mt-1">
                {(importResult.placeIdFound ?? 0) > 0 &&
                  `Place ID自動検索: ${importResult.placeIdFound}件見つかりました`}
                {(importResult.placeIdFound ?? 0) > 0 && (importResult.placeIdNotFound ?? 0) > 0 && "、"}
                {(importResult.placeIdNotFound ?? 0) > 0 &&
                  `${importResult.placeIdNotFound}件見つかりませんでした`}
                {(importResult.coordsFetched ?? 0) > 0 &&
                  `　座標取得: ${importResult.coordsFetched}件`}
              </p>
            )}
            {importResult.success > 0 && (
              <p className="text-sm mt-1">
                ホテル・旅館一覧にリダイレクトします...
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Link
            href="/admin/restaurants"
            className="px-6 py-2 border border-emerald-200 rounded-lg text-gray-700 hover:bg-emerald-50 transition-colors"
          >
            キャンセル
          </Link>
          <button
            type="button"
            onClick={handleImport}
            disabled={parsedData.length === 0 || isImporting}
            className="px-6 py-2 bg-[#2d5a4c] text-white rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isImporting
              ? "インポート中..."
              : `${parsedData.length}件をインポート`}
          </button>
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

function UploadIcon({ className }: { className?: string }) {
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
