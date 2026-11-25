/**
 * Generate photo URL from Google Places photo_reference
 * Routes through our API proxy to hide API key
 */
export function getPhotoUrl(
  photoReference: string,
  maxWidth: number = 400
): string {
  return `/api/photos/${encodeURIComponent(photoReference)}?maxwidth=${maxWidth}`;
}

/**
 * Get placeholder image URL
 */
export function getPlaceholderUrl(width: number = 400, height: number = 300): string {
  return `https://via.placeholder.com/${width}x${height}/e5e7eb/9ca3af?text=No+Image`;
}
