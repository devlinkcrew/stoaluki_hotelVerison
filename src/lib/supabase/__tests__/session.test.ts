import { describe, expect, it } from "vitest";
import {
  SESSION_REFRESH_MARGIN_SECONDS,
  shouldRefreshSession,
} from "@/lib/supabase/session";

describe("shouldRefreshSession", () => {
  const now = Date.UTC(2026, 0, 1, 0, 0, 0); // 2026-01-01T00:00:00Z
  const nowSeconds = Math.floor(now / 1000);

  it("有効期限が未設定の場合は更新しない", () => {
    expect(shouldRefreshSession(null, now)).toBe(false);
    expect(shouldRefreshSession(undefined, now)).toBe(false);
    expect(shouldRefreshSession(0, now)).toBe(false);
  });

  it("十分に余裕がある場合は更新しない", () => {
    const expiresAt = nowSeconds + SESSION_REFRESH_MARGIN_SECONDS + 60;
    expect(shouldRefreshSession(expiresAt, now)).toBe(false);
  });

  it("有効期限がマージン以内に迫っている場合は更新する", () => {
    const expiresAt = nowSeconds + SESSION_REFRESH_MARGIN_SECONDS - 1;
    expect(shouldRefreshSession(expiresAt, now)).toBe(true);
  });

  it("有効期限ちょうどの場合は更新する", () => {
    const expiresAt = nowSeconds + SESSION_REFRESH_MARGIN_SECONDS;
    expect(shouldRefreshSession(expiresAt, now)).toBe(true);
  });

  it("すでに期限切れの場合は更新する", () => {
    expect(shouldRefreshSession(nowSeconds - 1, now)).toBe(true);
  });
});
