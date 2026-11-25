/**
 * セッションの有効期限が近づいているかを判定する。
 *
 * モバイル（特に Android の WebView / アプリ内ブラウザ）ではバックグラウンド中に
 * JS のタイマーが停止し、自動更新が走らないことがある。復帰時にこの判定を使って
 * 期限切れ間近（既定では10分以内）のセッションを能動的に更新する。
 *
 * @param expiresAt セッションの有効期限（UNIX 秒）。未設定の場合は更新不要とみなす。
 * @param nowMs 現在時刻（ミリ秒）。テスト用に差し替え可能。
 */
export const SESSION_REFRESH_MARGIN_SECONDS = 10 * 60;

export function shouldRefreshSession(
  expiresAt: number | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!expiresAt) return false;
  return expiresAt * 1000 - nowMs <= SESSION_REFRESH_MARGIN_SECONDS * 1000;
}
