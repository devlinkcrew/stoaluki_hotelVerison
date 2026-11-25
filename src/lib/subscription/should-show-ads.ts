import { createClient } from "@/lib/supabase/server";

/** 広告を表示するか（プレミアム会員・未ログイン以外は true） */
export async function shouldShowAds(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return true;

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_premium")
    .eq("id", user.id)
    .single();

  return !profile?.is_premium;
}
