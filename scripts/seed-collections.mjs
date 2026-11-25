#!/usr/bin/env node
// Seed 5 hotel & ryokan collections via Google Places Text Search (New).
// Usage:
//   node --env-file=.env scripts/seed-collections.mjs
//   node --env-file=.env scripts/seed-collections.mjs --dry-run

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const IS_DRY_RUN = process.argv.includes("--dry-run");

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Run with `node --env-file=.env ...`.");
  process.exit(1);
}
if (!PLACES_API_KEY) {
  console.error("Missing GOOGLE_PLACES_API_KEY in .env.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const TARGET_PER_COLLECTION = 30;
const PAGE_SIZE = 20;
const MAX_PAGES_PER_QUERY = 2;
const NEXT_PAGE_DELAY_MS = 2100; // Google requires short wait before nextPageToken is valid

const THEMES = [
  {
    slug: "hakone-izu-onsen-ryokan",
    title: "箱根・伊豆の隠れ家温泉宿",
    description: "箱根・熱海・伊豆エリアで極上の温泉とおもてなしを楽しめる隠れ家旅館を厳選。",
    cuisine_type: "温泉旅館",
    theme_category: ["露天風呂付き客室", "源泉かけ流し", "隠れ家・離れ"],
    locationBias: {
      circle: {
        center: { latitude: 35.15, longitude: 139.05 },
        radius: 35000,
      },
    },
    queries: [
      "箱根 温泉旅館",
      "強羅 露天風呂付き旅館",
      "熱海 高級旅館",
      "湯河原 温泉旅館",
      "修善寺 温泉旅館",
      "伊豆高原 隠れ家宿",
    ],
  },
  {
    slug: "kyoto-luxury-hotels",
    title: "京都の町家宿・ラグジュアリーホテル",
    description: "歴史情緒あふれる京都の老舗旅館や町家ステイ、洗練されたラグジュアリーホテル特集。",
    cuisine_type: "旅館",
    theme_category: ["歴史・老舗", "記念日・カップル向け"],
    locationBias: {
      circle: {
        center: { latitude: 35.0116, longitude: 135.7681 },
        radius: 15000,
      },
    },
    queries: [
      "京都 高級旅館",
      "祇園 町家ホテル",
      "嵐山 温泉旅館",
      "東山 ラグジュアリーホテル",
      "京都 ブティックホテル",
    ],
  },
  {
    slug: "tokyo-city-luxury",
    title: "東京の夜景ラグジュアリーホテル",
    description: "記念日やご褒美ステイに最適な、都内の高層シティホテル＆ブティックホテルをセレクション。",
    cuisine_type: "シティホテル",
    theme_category: ["絶景・オーシャンビュー", "記念日・カップル向け", "サウナ・スパ充実"],
    locationBias: {
      circle: {
        center: { latitude: 35.6812, longitude: 139.7671 },
        radius: 15000,
      },
    },
    queries: [
      "丸の内 高級ホテル",
      "六本木 ラグジュアリーホテル",
      "汐留 高層ホテル",
      "銀座 シティホテル",
      "渋谷 ブティックホテル",
      "新宿 ラグジュアリーホテル",
    ],
  },
  {
    slug: "karuizawa-resort-auberge",
    title: "軽井沢の森のリゾート＆オーベルジュ",
    description: "豊かな自然に包まれて美食と静寂を味わう、軽井沢エリアのリゾートホテル＆オーベルジュ。",
    cuisine_type: "リゾートホテル",
    theme_category: ["美食・オーベルジュ", "隠れ家・離れ", "ワーケーション向け"],
    locationBias: {
      circle: {
        center: { latitude: 36.3489, longitude: 138.6347 },
        radius: 20000,
      },
    },
    queries: [
      "軽井沢 リゾートホテル",
      "軽井沢 オーベルジュ",
      "軽井沢 ヴィラ ホテル",
      "中軽井沢 温泉旅館",
      "旧軽井沢 クラシックホテル",
    ],
  },
  {
    slug: "okinawa-ocean-resort",
    title: "沖縄・離島の絶景オーシャンリゾート",
    description: "エメラルドグリーンの海を望む沖縄本島・宮古島・石垣島の極上リゾートホテル特集。",
    cuisine_type: "リゾートホテル",
    theme_category: ["絶景・オーシャンビュー", "ファミリー歓迎", "記念日・カップル向け"],
    locationBias: {
      circle: {
        center: { latitude: 26.5, longitude: 127.85 },
        radius: 50000,
      },
    },
    queries: [
      "恩納村 リゾートホテル",
      "読谷村 高級リゾート",
      "名護 オーシャンビュー ホテル",
      "宮古島 ヴィラ リゾート",
      "石垣島 リゾートホテル",
    ],
  },
];

const PRICE_LEVEL_MAP = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.location",
  "places.formattedAddress",
  "places.websiteUri",
  "places.internationalPhoneNumber",
  "places.priceLevel",
  "places.rating",
  "places.userRatingCount",
  "nextPageToken",
].join(",");

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

async function placesTextSearch(textQuery, locationBias, pageToken) {
  const body = {
    textQuery,
    languageCode: "ja",
    regionCode: "JP",
    pageSize: PAGE_SIZE,
    locationBias,
  };
  if (pageToken) body.pageToken = pageToken;

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": PLACES_API_KEY,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Places API ${res.status}: ${err || res.statusText}`);
  }
  return res.json();
}

async function collectPlacesForTheme(theme) {
  const collected = [];
  const seen = new Set();

  for (const query of theme.queries) {
    if (collected.length >= TARGET_PER_COLLECTION) break;

    let pageToken = undefined;
    for (let page = 0; page < MAX_PAGES_PER_QUERY; page++) {
      if (collected.length >= TARGET_PER_COLLECTION) break;

      let data;
      try {
        data = await placesTextSearch(query, theme.locationBias, pageToken);
      } catch (err) {
        console.error(`  ! query="${query}" page=${page + 1} failed: ${err.message}`);
        break;
      }

      const places = data.places ?? [];
      let added = 0;
      for (const place of places) {
        if (!place.id || seen.has(place.id)) continue;
        if (!place.location?.latitude || !place.location?.longitude) continue;
        seen.add(place.id);
        collected.push(place);
        added++;
        if (collected.length >= TARGET_PER_COLLECTION) break;
      }
      console.log(
        `  query="${query}"${page > 0 ? ` (page ${page + 1})` : ""}: +${added} (running ${collected.length}/${TARGET_PER_COLLECTION})`,
      );

      if (!data.nextPageToken) break;
      pageToken = data.nextPageToken;
      await sleep(NEXT_PAGE_DELAY_MS);
    }
  }

  return collected;
}

async function upsertCollection(theme, displayOrder) {
  const { data, error } = await supabase
    .from("collections")
    .upsert(
      {
        slug: theme.slug,
        title: theme.title,
        description: theme.description,
        status: "active",
        display_order: displayOrder,
      },
      { onConflict: "slug" },
    )
    .select("id, slug, title")
    .single();
  if (error) throw new Error(`collection upsert failed: ${error.message}`);
  return data;
}

async function fetchExistingByPlaceId(placeIds) {
  if (!placeIds.length) return new Map();
  const { data, error } = await supabase
    .from("restaurants")
    .select("id, google_place_id")
    .in("google_place_id", placeIds);
  if (error) throw new Error(`restaurants select failed: ${error.message}`);
  return new Map((data ?? []).map((r) => [r.google_place_id, r.id]));
}

async function upsertPlaceCache(place) {
  const { error } = await supabase.from("place_details_cache").upsert(
    {
      place_id: place.id,
      latitude: place.location.latitude,
      longitude: place.location.longitude,
      rating: typeof place.rating === "number" ? Math.round(place.rating * 10) / 10 : null,
      user_ratings_total: typeof place.userRatingCount === "number" ? place.userRatingCount : null,
      last_fetched_at: new Date().toISOString(),
    },
    { onConflict: "place_id" },
  );
  if (error) throw new Error(`place_details_cache upsert failed (${place.id}): ${error.message}`);
}

async function insertHotel(theme, place) {
  const priceRange = PRICE_LEVEL_MAP[place.priceLevel] ?? 3;
  const name = place.displayName?.text?.trim();
  if (!name) throw new Error(`no displayName for place ${place.id}`);

  const { data, error } = await supabase
    .from("restaurants")
    .insert({
      google_place_id: place.id,
      name,
      manual_address: place.formattedAddress ?? null,
      official_url: place.websiteUri ?? null,
      phone_number: place.internationalPhoneNumber ?? null,
      cuisine_type: theme.cuisine_type,
      theme_category: theme.theme_category,
      price_range: priceRange,
      description: `${theme.title}セレクション`,
      selection_reason: `${theme.title}としてセレクト`,
      status: "published",
    })
    .select("id")
    .single();
  if (error) throw new Error(`hotel insert failed (${name}): ${error.message}`);
  return data.id;
}

async function linkCollectionHotel(collectionId, hotelId, displayOrder) {
  const { error } = await supabase
    .from("collection_restaurants")
    .upsert(
      {
        collection_id: collectionId,
        restaurant_id: hotelId,
        display_order: displayOrder,
      },
      { onConflict: "collection_id,restaurant_id" },
    );
  if (error) throw new Error(`collection_restaurants upsert failed: ${error.message}`);
}

async function main() {
  console.log(`Target Supabase: ${SUPABASE_URL}`);
  console.log(
    `Mode: ${IS_DRY_RUN ? "DRY RUN (no DB writes)" : "LIVE WRITE"} — ${THEMES.length} hotel/ryokan collections × up to ${TARGET_PER_COLLECTION} stays each.`,
  );

  let nextOrder = 0;
  if (!IS_DRY_RUN) {
    const { data: maxRow } = await supabase
      .from("collections")
      .select("display_order")
      .order("display_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    nextOrder = (maxRow?.display_order ?? -1) + 1;
  }

  const summary = [];

  for (const theme of THEMES) {
    console.log(`\n=== ${theme.title} (${theme.slug}) ===`);
    const places = await collectPlacesForTheme(theme);
    console.log(`  collected: ${places.length} stays`);

    if (places.length === 0 || IS_DRY_RUN) {
      summary.push({ slug: theme.slug, collected: places.length, linked: 0, inserted: 0, reused: 0 });
      continue;
    }

    const collection = await upsertCollection(theme, nextOrder++);
    console.log(`  collection ready: ${collection.id}`);

    const placeIds = places.map((p) => p.id);
    const existingMap = await fetchExistingByPlaceId(placeIds);

    let inserted = 0;
    let reused = 0;
    let linked = 0;

    for (let i = 0; i < places.length; i++) {
      const place = places[i];
      try {
        await upsertPlaceCache(place);
        let hotelId = existingMap.get(place.id);
        if (!hotelId) {
          hotelId = await insertHotel(theme, place);
          inserted++;
        } else {
          reused++;
        }
        await linkCollectionHotel(collection.id, hotelId, i);
        linked++;
      } catch (err) {
        console.error(`  ! ${place.displayName?.text ?? place.id}: ${err.message}`);
      }
    }

    console.log(`  -> inserted=${inserted}, reused=${reused}, linked=${linked}`);
    summary.push({ slug: theme.slug, collected: places.length, linked, inserted, reused });
  }

  console.log("\n=== Summary ===");
  for (const s of summary) {
    console.log(
      `  ${s.slug}: collected=${s.collected}, inserted=${s.inserted}, reused=${s.reused}, linked=${s.linked}`,
    );
  }
  const totalInserted = summary.reduce((a, s) => a + s.inserted, 0);
  const totalLinked = summary.reduce((a, s) => a + s.linked, 0);
  console.log(`Total: inserted=${totalInserted}, linked=${totalLinked}`);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
