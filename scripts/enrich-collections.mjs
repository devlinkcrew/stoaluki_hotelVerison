#!/usr/bin/env node
// Enrich the hotel & ryokan collections:
// 1. Target the 5 hotel/ryokan collections by slug.
// 2. For each stay, fetch a Google Places photo (v1) and set photo_url to the
//    proxy path + set tabelog_url (booking site URL) to a Rakuten Travel search URL if missing.
// 3. Set each collection's cover_image_url to its first stay's photo.
//
// Usage: node --env-file=.env scripts/enrich-collections.mjs

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !PLACES_API_KEY) {
  console.error("Missing env. Run with `node --env-file=.env ...`.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const TARGET_SLUGS = [
  "hakone-izu-onsen-ryokan",
  "kyoto-luxury-hotels",
  "tokyo-city-luxury",
  "karuizawa-resort-auberge",
  "okinawa-ocean-resort",
];

const PHOTO_MAX_WIDTH = 1600;
const FETCH_DELAY_MS = 120; // small delay to be polite to Places API

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function buildProxyUrl(photoName) {
  return `/api/photos-v1?name=${encodeURIComponent(photoName)}&maxWidth=${PHOTO_MAX_WIDTH}`;
}

function buildBookingSearchUrl(hotelName) {
  return `https://search.travel.rakuten.co.jp/ds/undirected/search?f_query=${encodeURIComponent(hotelName)}`;
}

async function fetchFirstPhotoName(placeId) {
  const res = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
    method: "GET",
    headers: {
      "X-Goog-Api-Key": PLACES_API_KEY,
      "X-Goog-FieldMask": "photos",
    },
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Places details ${res.status}: ${txt.substring(0, 200)}`);
  }
  const data = await res.json();
  return data.photos?.[0]?.name ?? null;
}

async function fetchTargetCollections() {
  console.log("\n=== Step 1: Fetch hotel & ryokan collections ===");
  const { data, error } = await supabase
    .from("collections")
    .select("id, slug, title")
    .in("slug", TARGET_SLUGS);
  if (error) throw new Error(`collections select failed: ${error.message}`);
  for (const c of data ?? []) {
    console.log(`  found: ${c.slug} (${c.title})`);
  }
  return data ?? [];
}

async function enrichHotelsInCollections(collectionIds) {
  console.log("\n=== Step 2: Enrich hotels/ryokans (photo + booking URL) ===");

  const { data: links, error: linkErr } = await supabase
    .from("collection_restaurants")
    .select("collection_id, restaurant_id, display_order")
    .in("collection_id", collectionIds)
    .order("display_order", { ascending: true });
  if (linkErr) throw new Error(`collection_restaurants select failed: ${linkErr.message}`);

  const hotelIds = [...new Set(links.map((l) => l.restaurant_id))];
  console.log(`  targeting ${hotelIds.length} unique hotels/ryokans`);

  const { data: hotels, error: resErr } = await supabase
    .from("restaurants")
    .select("id, name, google_place_id, photo_url, tabelog_url")
    .in("id", hotelIds);
  if (resErr) throw new Error(`restaurants select failed: ${resErr.message}`);

  const stats = { photoFetched: 0, photoSkippedHad: 0, photoMissing: 0, photoError: 0, bookingUrlSet: 0 };

  for (const h of hotels) {
    let photoUrl = h.photo_url;

    if (!photoUrl && h.google_place_id) {
      try {
        const photoName = await fetchFirstPhotoName(h.google_place_id);
        if (photoName) {
          photoUrl = buildProxyUrl(photoName);
          stats.photoFetched++;
        } else {
          stats.photoMissing++;
        }
      } catch (err) {
        console.error(`  ! ${h.name}: ${err.message}`);
        stats.photoError++;
      }
      await sleep(FETCH_DELAY_MS);
    } else if (photoUrl) {
      stats.photoSkippedHad++;
    }

    const bookingUrl = h.tabelog_url ?? buildBookingSearchUrl(h.name);
    if (!h.tabelog_url) stats.bookingUrlSet++;

    const { error } = await supabase
      .from("restaurants")
      .update({ photo_url: photoUrl ?? null, tabelog_url: bookingUrl })
      .eq("id", h.id);
    if (error) console.error(`  ! update ${h.name}: ${error.message}`);
  }

  console.log(
    `  photoFetched=${stats.photoFetched}, skipped(had)=${stats.photoSkippedHad}, missing=${stats.photoMissing}, errors=${stats.photoError}, bookingUrlSet=${stats.bookingUrlSet}`,
  );

  // Return mapping of collection_id -> first stay's photo_url (post-update)
  const { data: updated } = await supabase
    .from("restaurants")
    .select("id, photo_url")
    .in("id", hotelIds);
  const photoById = new Map((updated ?? []).map((r) => [r.id, r.photo_url]));
  const coverByCid = new Map();
  for (const link of links) {
    if (coverByCid.has(link.collection_id)) continue;
    const p = photoById.get(link.restaurant_id);
    if (p) coverByCid.set(link.collection_id, p);
  }
  return coverByCid;
}

async function setCollectionCovers(coverByCid) {
  console.log("\n=== Step 3: Set collection cover_image_url ===");
  for (const [cid, cover] of coverByCid) {
    const { error } = await supabase
      .from("collections")
      .update({ cover_image_url: cover })
      .eq("id", cid);
    if (error) console.error(`  ! ${cid}: ${error.message}`);
    else console.log(`  ${cid}: cover set`);
  }
}

async function main() {
  console.log(`Target Supabase: ${SUPABASE_URL}`);
  const collections = await fetchTargetCollections();
  const ids = collections.map((c) => c.id).filter(Boolean);
  if (ids.length === 0) {
    console.error("No target hotel collections found. Run `npm run seed:collections` first.");
    process.exit(1);
  }
  const coverByCid = await enrichHotelsInCollections(ids);
  await setCollectionCovers(coverByCid);
  console.log("\nDone.");
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
