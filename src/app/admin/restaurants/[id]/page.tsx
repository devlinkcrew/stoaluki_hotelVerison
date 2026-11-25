import { createServiceClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { RestaurantForm } from "@/components/admin/restaurant-form";
import Link from "next/link";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditRestaurantPage({ params }: Props) {
  const { id } = await params;
  const supabase = createServiceClient();

  const { data: restaurant, error } = await supabase
    .from("restaurants_with_details")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !restaurant) {
    notFound();
  }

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
            <p className="text-sm text-white/80 mb-1">ホテル・旅館編集</p>
            <h1 className="text-2xl font-bold text-white">{restaurant.name}</h1>
          </div>
        </div>
      </div>

      <RestaurantForm restaurant={restaurant} />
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
