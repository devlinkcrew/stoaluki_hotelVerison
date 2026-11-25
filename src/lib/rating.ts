// 評価の表示フォーマット。
// 小数第2位まで四捨五入した上で、2位が0の場合は小数第1位までの表示にする
// （例: 3.40 -> "3.4"、3.49 -> "3.49"、3.25 -> "3.25"）。
// 平均値そのものの四捨五入はDB側(restaurants_with_detailsビュー)で行っている。
export function formatRating(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const hasSecondDecimal = Math.round(rounded * 10) !== rounded * 10;
  return hasSecondDecimal ? rounded.toFixed(2) : rounded.toFixed(1);
}

export function getBookingSiteLabel(url?: string | null): string {
  if (!url) return "予約サイト";
  const lower = url.toLowerCase();
  if (lower.includes("rakuten")) return "楽天トラベル";
  if (lower.includes("ikyu") || lower.includes("ikkyu")) return "一休.com";
  if (lower.includes("jalan")) return "じゃらん";
  if (lower.includes("relux") || lower.includes("rlx.jp")) return "Relux";
  if (lower.includes("yahoo")) return "Yahoo!トラベル";
  if (lower.includes("booking.com")) return "Booking.com";
  return "宿泊予約サイト";
}
