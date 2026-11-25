// Google Places API (New) helpers shared by admin place search/coordinates
// routes and the ratings refresh cron job. Centralized so that adding a
// field (e.g. rating) only requires updating the field mask in one place
// instead of duplicating fetch logic per route.

export interface PlaceDetails {
  latitude: number;
  longitude: number;
  rating: number | null;
  userRatingsTotal: number | null;
}

function getApiKey(): string {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_PLACES_API_KEY is not configured");
  }
  return apiKey;
}

export async function fetchPlaceDetails(placeId: string): Promise<PlaceDetails> {
  const apiKey = getApiKey();

  const res = await fetch(
    `https://places.googleapis.com/v1/places/${placeId}?fields=location,rating,userRatingCount&key=${apiKey}`
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData?.error?.message || `Google Places API error: ${res.status}`
    );
  }

  const data = await res.json();
  const location = data.location;

  if (!location?.latitude || !location?.longitude) {
    throw new Error("座標情報が取得できませんでした");
  }

  return {
    latitude: location.latitude,
    longitude: location.longitude,
    rating: typeof data.rating === "number" ? data.rating : null,
    userRatingsTotal:
      typeof data.userRatingCount === "number" ? data.userRatingCount : null,
  };
}

export interface PlaceSearchResult {
  placeId: string;
  latitude: number;
  longitude: number;
  rating: number | null;
  userRatingsTotal: number | null;
}

export async function searchPlaceByText(
  textQuery: string
): Promise<PlaceSearchResult> {
  const apiKey = getApiKey();

  const res = await fetch(
    "https://places.googleapis.com/v1/places:searchText",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "places.id,places.location,places.rating,places.userRatingCount",
      },
      body: JSON.stringify({
        textQuery,
        languageCode: "ja",
      }),
    }
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData?.error?.message || `Google Places API error: ${res.status}`
    );
  }

  const data = await res.json();
  const place = data.places?.[0];

  if (!place) {
    throw new Error("店舗が見つかりませんでした");
  }

  const placeId = place.id;
  const location = place.location;

  if (!placeId || !location?.latitude || !location?.longitude) {
    throw new Error("Place IDまたは座標が取得できませんでした");
  }

  return {
    placeId,
    latitude: location.latitude,
    longitude: location.longitude,
    rating: typeof place.rating === "number" ? place.rating : null,
    userRatingsTotal:
      typeof place.userRatingCount === "number" ? place.userRatingCount : null,
  };
}
