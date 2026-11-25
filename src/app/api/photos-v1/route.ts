import { NextRequest, NextResponse } from "next/server";

// Proxies Google Places API (v1) photo media.
// photo_url fields store `/api/photos-v1?name=places/{placeId}/photos/{photoId}&maxWidth=1600`
// so the browser fetches the image through this route and Google's short-lived URL is never exposed.

const PHOTO_NAME_REGEX = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name");
  const maxWidth = request.nextUrl.searchParams.get("maxWidth") ?? "1600";

  if (!name || !PHOTO_NAME_REGEX.test(name)) {
    return NextResponse.json({ error: "valid `name` required" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Google Places API key not configured" },
      { status: 500 },
    );
  }

  const upstream = `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${encodeURIComponent(
    maxWidth,
  )}&key=${apiKey}`;

  try {
    const res = await fetch(upstream);

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to fetch photo" },
        { status: res.status },
      );
    }

    const buffer = await res.arrayBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": res.headers.get("Content-Type") ?? "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=604800",
      },
    });
  } catch (error) {
    console.error("photos-v1 proxy error:", error);
    return NextResponse.json({ error: "proxy failure" }, { status: 500 });
  }
}
