#!/usr/bin/env node
// Backfill photo_url for hotels/ryokans that are missing photos but have a valid Google place_id.
// Usage: node --env-file=.env scripts/fill-missing-photos.mjs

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

const PHOTO_MAX_WIDTH = 1600;
const FETCH_DELAY_MS = 120;
const PLACE_ID_REGEX = /^[A-Za-z0-9_-]{10,}$/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function buildProxyUrl(photoName) {
  return `/api/photos-v1?name=${encodeURIComponent(photoName)}&maxWidth=${PHOTO_MAX_WIDTH}`;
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
    throw new Error(`${res.status}: ${txt.substring(0, 200)}`);
  }
  const data = await res.json();
  return data.photos?.[0]?.name ?? null;
}

async function main() {
  const { data: rows, error } = await supabase
    .from("restaurants")
    .select("id, name, google_place_id")
    .is("photo_url", null);
  if (error) throw new Error(error.message);

  console.log(`${rows.length} hotels/ryokans have null photo_url.`);

  const stats = { updated: 0, skipped: 0, missing: 0, errors: 0 };

  for (const r of rows) {
    const placeId = r.google_place_id?.trim();
    if (!placeId || !PLACE_ID_REGEX.test(placeId)) {
      console.log(`  - ${r.name}: skip (no valid place_id)`);
      stats.skipped++;
      continue;
    }

    try {
      const photoName = await fetchFirstPhotoName(placeId);
      if (!photoName) {
        console.log(`  - ${r.name}: no photo on Google`);
        stats.missing++;
        continue;
      }
      const photoUrl = buildProxyUrl(photoName);
      const { error: upErr } = await supabase
        .from("restaurants")
        .update({ photo_url: photoUrl })
        .eq("id", r.id);
      if (upErr) throw new Error(upErr.message);
      console.log(`  ✓ ${r.name}`);
      stats.updated++;
    } catch (err) {
      console.error(`  ! ${r.name}: ${err.message}`);
      stats.errors++;
    }

    await sleep(FETCH_DELAY_MS);
  }

  console.log(
    `\nDone. updated=${stats.updated}, skipped=${stats.skipped}, no_photo=${stats.missing}, errors=${stats.errors}`,
  );
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
