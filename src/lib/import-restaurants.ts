export interface ParsedRestaurant {
  name: string;
  google_place_id?: string;
  cuisine_type?: string;
  price_range?: number;
  selection_reason?: string;
  official_url?: string;
  instagram_url?: string;
  x_url?: string;
  tiktok_url?: string;
  tabelog_url?: string;
  description?: string;
  phone_number?: string;
  opening_hours?: string;
  photo_url?: string;
  manual_address?: string;
  theme_category?: string[];
}

export interface ImportResult {
  success: number;
  failed: number;
  coordsFetched?: number;
  placeIdFound?: number;
  placeIdNotFound?: number;
}

export interface ParseCSVResult {
  data: ParsedRestaurant[];
  error: string | null;
}

export function normalizeUrl(
  url: string | null | undefined,
  type?: "x" | "tiktok" | "instagram" | "general"
): string | null {
  if (!url) return null;
  const trimmed = url.trim().replace(/^["'](.*)["']$/, "$1").trim();
  if (!trimmed) return null;

  if (type === "x") {
    if (trimmed.startsWith("@")) {
      return `https://x.com/${trimmed.slice(1)}`;
    }
    if (trimmed.startsWith("twitter.com/") || trimmed.startsWith("x.com/")) {
      return `https://${trimmed}`;
    }
  }

  if (type === "tiktok") {
    if (trimmed.startsWith("@")) {
      return `https://www.tiktok.com/${trimmed}`;
    }
    if (trimmed.startsWith("tiktok.com/")) {
      return `https://www.${trimmed}`;
    }
    if (trimmed.startsWith("www.tiktok.com/")) {
      return `https://${trimmed}`;
    }
  }

  if (type === "instagram") {
    if (trimmed.startsWith("@")) {
      return `https://www.instagram.com/${trimmed.slice(1)}`;
    }
    if (trimmed.startsWith("instagram.com/")) {
      return `https://www.${trimmed}`;
    }
    if (trimmed.startsWith("www.instagram.com/")) {
      return `https://${trimmed}`;
    }
  }

  if (!/^https?:\/\//i.test(trimmed) && trimmed.includes(".")) {
    return `https://${trimmed}`;
  }

  return trimmed;
}

export function parseCSV(content: string): ParseCSVResult {
  const lines = content.trim().split("\n");
  if (lines.length < 2) {
    return { data: [], error: "CSVには少なくともヘッダー行と1行のデータが必要です" };
  }

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const nameIndex = headers.indexOf("name");

  if (nameIndex === -1) {
    return { data: [], error: "'name' 列が必要です" };
  }

  const data: ParsedRestaurant[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim().replace(/^["'](.*)["']$/, "$1").trim());
    if (values.length < headers.length) continue;

    const restaurant: ParsedRestaurant = {
      name: values[nameIndex],
    };

    headers.forEach((header, index) => {
      const value = values[index];
      if (!value) return;

      switch (header) {
        case "google_place_id":
          restaurant.google_place_id = value;
          break;
        case "cuisine_type":
          restaurant.cuisine_type = value;
          break;
        case "price_range": {
          const priceRange = parseInt(value);
          if (priceRange >= 1 && priceRange <= 4) {
            restaurant.price_range = priceRange;
          }
          break;
        }
        case "selection_reason":
          restaurant.selection_reason = value;
          break;
        case "official_url":
        case "公式サイト":
        case "公式url":
        case "hp":
        case "ホームページ":
        case "website":
          restaurant.official_url = normalizeUrl(value, "general") || undefined;
          break;
        case "instagram_url":
        case "instagram":
        case "インスタ":
        case "インスタグラム":
        case "insta":
        case "ig":
        case "instagram_link":
          restaurant.instagram_url = normalizeUrl(value, "instagram") || undefined;
          break;
        case "x_url":
        case "twitter_url":
        case "x":
        case "twitter":
        case "x（twitter）":
        case "x(twitter)":
        case "ツイッター":
        case "x_link":
        case "twitter_link":
        case "xurl":
        case "twitterurl":
          restaurant.x_url = normalizeUrl(value, "x") || undefined;
          break;
        case "tiktok_url":
        case "tiktok":
        case "tik_tok":
        case "ティックトック":
        case "tiktok_link":
        case "tiktokurl":
          restaurant.tiktok_url = normalizeUrl(value, "tiktok") || undefined;
          break;
        case "tabelog_url":
        case "booking_url":
        case "宿泊予約サイト":
        case "予約サイト":
        case "予約サイトurl":
        case "食べログ":
        case "食べログurl":
        case "tabelog":
          restaurant.tabelog_url = normalizeUrl(value, "general") || undefined;
          break;
        case "description":
          restaurant.description = value;
          break;
        case "phone_number":
          restaurant.phone_number = value;
          break;
        case "opening_hours":
          restaurant.opening_hours = value;
          break;
        case "photo_url":
          restaurant.photo_url = value;
          break;
        case "manual_address":
          restaurant.manual_address = value;
          break;
        case "theme_category":
          restaurant.theme_category = value
            .split("|")
            .map((v) => v.trim())
            .filter((v) => v);
          break;
      }
    });

    if (restaurant.name) {
      data.push(restaurant);
    }
  }

  if (data.length === 0) {
    return { data: [], error: "有効なデータが見つかりませんでした" };
  }

  return { data, error: null };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseClient = { from: (table: string) => any };

type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export async function importRestaurants(
  parsedData: ParsedRestaurant[],
  supabase: SupabaseClient,
  fetchFn: FetchFn = fetch,
): Promise<ImportResult> {
  let success = 0;
  let failed = 0;

  // Step 1: DB挿入
  for (const restaurant of parsedData) {
    const { error } = await supabase.from("restaurants").insert({
      name: restaurant.name,
      google_place_id: restaurant.google_place_id || null,
      cuisine_type: restaurant.cuisine_type || null,
      price_range: restaurant.price_range || 2,
      selection_reason: restaurant.selection_reason || null,
      official_url: restaurant.official_url || null,
      instagram_url: restaurant.instagram_url || null,
      x_url: restaurant.x_url || null,
      tiktok_url: restaurant.tiktok_url || null,
      tabelog_url: restaurant.tabelog_url || null,
      description: restaurant.description || null,
      phone_number: restaurant.phone_number || null,
      opening_hours: restaurant.opening_hours || null,
      photo_url: restaurant.photo_url || null,
      manual_address: restaurant.manual_address || null,
      theme_category: restaurant.theme_category?.length
        ? restaurant.theme_category
        : null,
      status: "draft",
    });

    if (error) {
      failed++;
    } else {
      success++;
    }
  }

  // Step 2: Place IDが空の行 → 店舗名+住所でPlace IDを自動検索
  const needsSearch = parsedData.filter((r) => !r.google_place_id && r.name);
  let placeIdFound = 0;
  let placeIdNotFound = 0;
  const foundPlaceIds: string[] = [];

  if (needsSearch.length > 0) {
    try {
      const searchRes = await fetchFn("/api/admin/places/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          queries: needsSearch.map((r) => ({
            name: r.name,
            address: r.manual_address,
          })),
        }),
      });

      if (searchRes.ok) {
        const searchData = await searchRes.json();
        for (const result of searchData.results) {
          if (result.place_id) {
            placeIdFound++;
            foundPlaceIds.push(result.place_id);
            await supabase
              .from("restaurants")
              .update({ google_place_id: result.place_id })
              .eq("name", result.name)
              .is("google_place_id", null);
          } else {
            placeIdNotFound++;
          }
        }
      }
    } catch {
      // Place search error - continue with import
    }
  }

  // Step 3: CSVに元々あったPlace ID + 自動検索で見つかったPlace IDを統合
  const csvPlaceIds = parsedData
    .map((r) => r.google_place_id)
    .filter((id): id is string => !!id);
  const allPlaceIds = [...new Set([...csvPlaceIds, ...foundPlaceIds])];

  let coordsFetched = 0;
  if (allPlaceIds.length > 0) {
    try {
      const coordsRes = await fetchFn("/api/admin/places/coordinates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_ids: allPlaceIds }),
      });

      if (coordsRes.ok) {
        const coordsData = await coordsRes.json();
        coordsFetched = Object.values(coordsData.results).filter(
          (r: unknown) =>
            r &&
            typeof r === "object" &&
            "latitude" in (r as Record<string, unknown>),
        ).length;
      }
    } catch {
      // Coordinates fetch error - continue
    }
  }

  return { success, failed, coordsFetched, placeIdFound, placeIdNotFound };
}
