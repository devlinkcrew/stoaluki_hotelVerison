import { RestaurantForm } from "@/components/admin/restaurant-form";
import Link from "next/link";

export default function NewRestaurantPage() {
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
            <h1 className="text-2xl font-bold text-white">
              ホテル・旅館新規登録
            </h1>
            <p className="mt-1 text-sm text-white/80">
              新しいホテル・旅館の情報を入力してください
            </p>
          </div>
        </div>
      </div>

      <RestaurantForm />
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
