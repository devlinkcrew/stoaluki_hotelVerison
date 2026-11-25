import { describe, it, expect, vi, beforeEach } from "vitest";
import { parseCSV, importRestaurants, type ParsedRestaurant } from "../import-restaurants";

// --- parseCSV ---

describe("parseCSV", () => {
  it("ヘッダー+データ行を正しく解析する", () => {
    const csv = "name,cuisine_type,price_range\n銀座 すし処,寿司,4";
    const { data, error } = parseCSV(csv);

    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    expect(data[0]).toEqual({
      name: "銀座 すし処",
      cuisine_type: "寿司",
      price_range: 4,
    });
  });

  it("name列がない場合はエラー", () => {
    const csv = "cuisine_type,price_range\n寿司,4";
    const { data, error } = parseCSV(csv);

    expect(error).toBe("'name' 列が必要です");
    expect(data).toHaveLength(0);
  });

  it("ヘッダー行のみの場合はエラー", () => {
    const csv = "name";
    const { data, error } = parseCSV(csv);

    expect(error).toBe("CSVには少なくともヘッダー行と1行のデータが必要です");
    expect(data).toHaveLength(0);
  });

  it("theme_categoryの|区切りを配列に変換", () => {
    const csv = "name,theme_category\nテスト店,デート向け|接待向け";
    const { data } = parseCSV(csv);

    expect(data[0].theme_category).toEqual(["デート向け", "接待向け"]);
  });

  it("google_place_idを正しく取得", () => {
    const csv = "name,google_place_id\nテスト店,ChIJxxxxxxxx";
    const { data } = parseCSV(csv);

    expect(data[0].google_place_id).toBe("ChIJxxxxxxxx");
  });

  it("列数が足りない行はスキップ", () => {
    const csv = "name,cuisine_type,price_range\n銀座 すし処,寿司,4\n不完全";
    const { data } = parseCSV(csv);

    expect(data).toHaveLength(1);
  });

  it("price_rangeが範囲外の場合は無視", () => {
    const csv = "name,price_range\nテスト店,5";
    const { data } = parseCSV(csv);

    expect(data[0].price_range).toBeUndefined();
  });

  it("SNS URL（X・TikTok・Instagram・公式サイト・食べログ）を正しく取得", () => {
    const csv =
      "name,x_url,tiktok_url,instagram_url,official_url,tabelog_url\n" +
      'テスト店,"https://x.com/test",https://tiktok.com/@test,https://instagram.com/test,https://example.com,https://tabelog.com/test';
    const { data } = parseCSV(csv);

    expect(data[0].x_url).toBe("https://x.com/test");
    expect(data[0].tiktok_url).toBe("https://tiktok.com/@test");
    expect(data[0].instagram_url).toBe("https://instagram.com/test");
    expect(data[0].official_url).toBe("https://example.com");
    expect(data[0].tabelog_url).toBe("https://tabelog.com/test");
  });

  it("日本語ヘッダーや別名ヘッダーでSNS URLを解析できる", () => {
    const csv =
      "name,twitter,ティックトック,インスタ,公式サイト,食べログ\n" +
      "テスト店,https://twitter.com/test,https://tiktok.com/@test,https://instagram.com/test,https://example.com,https://tabelog.com/test";
    const { data } = parseCSV(csv);

    expect(data[0].x_url).toBe("https://twitter.com/test");
    expect(data[0].tiktok_url).toBe("https://tiktok.com/@test");
    expect(data[0].instagram_url).toBe("https://instagram.com/test");
    expect(data[0].official_url).toBe("https://example.com");
    expect(data[0].tabelog_url).toBe("https://tabelog.com/test");
  });

  it("宿泊予約サイト用のヘッダー別名（booking_url / 宿泊予約サイト）を解析できる", () => {
    const csv1 = "name,booking_url\n箱根 吟遊,https://www.ikyu.com/xxx";
    const csv2 = "name,宿泊予約サイト\n熱海ふふ,https://travel.rakuten.co.jp/HOTEL/yyy";

    expect(parseCSV(csv1).data[0].tabelog_url).toBe("https://www.ikyu.com/xxx");
    expect(parseCSV(csv2).data[0].tabelog_url).toBe("https://travel.rakuten.co.jp/HOTEL/yyy");
  });

  it("@アカウント名やプロトコルなしURLを正規化してURLに変換する", () => {
    const csv =
      "name,x_url,tiktok_url,instagram_url,official_url\n" +
      "テスト店,@twitter_user,@tiktok_user,@insta_user,example.com";
    const { data } = parseCSV(csv);

    expect(data[0].x_url).toBe("https://x.com/twitter_user");
    expect(data[0].tiktok_url).toBe("https://www.tiktok.com/@tiktok_user");
    expect(data[0].instagram_url).toBe("https://www.instagram.com/insta_user");
    expect(data[0].official_url).toBe("https://example.com");
  });

  it("全列をサポート", () => {
    const csv =
      "name,google_place_id,cuisine_type,price_range,description,phone_number,opening_hours,manual_address,selection_reason,official_url,instagram_url,x_url,tiktok_url,tabelog_url,photo_url,theme_category\n" +
      "テスト店,ChIJ123,寿司,3,説明文,03-1234-5678,11:00-22:00,東京都渋谷区,おすすめ,https://example.com,https://instagram.com/test,https://x.com/test,https://tiktok.com/@test,https://tabelog.com/test,https://photo.com/test.jpg,デート向け";
    const { data } = parseCSV(csv);

    expect(data[0]).toEqual({
      name: "テスト店",
      google_place_id: "ChIJ123",
      cuisine_type: "寿司",
      price_range: 3,
      description: "説明文",
      phone_number: "03-1234-5678",
      opening_hours: "11:00-22:00",
      manual_address: "東京都渋谷区",
      selection_reason: "おすすめ",
      official_url: "https://example.com",
      instagram_url: "https://instagram.com/test",
      x_url: "https://x.com/test",
      tiktok_url: "https://tiktok.com/@test",
      tabelog_url: "https://tabelog.com/test",
      photo_url: "https://photo.com/test.jpg",
      theme_category: ["デート向け"],
    });
  });
});

// --- importRestaurants ---

function createMockSupabase() {
  const insertMock = vi.fn().mockResolvedValue({ error: null });
  const isMock = vi.fn().mockResolvedValue({ error: null });
  const eqMock = vi.fn().mockReturnValue({ is: isMock });
  const updateMock = vi.fn().mockReturnValue({ eq: eqMock });

  return {
    client: {
      from: vi.fn().mockReturnValue({
        insert: insertMock,
        update: updateMock,
      }),
    },
    insertMock,
    updateMock,
    eqMock,
    isMock,
  };
}

function createMockFetch(searchResults: unknown[], coordsResults: Record<string, unknown>) {
  return vi.fn().mockImplementation((url: string) => {
    if (url.includes("/api/admin/places/search")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ results: searchResults }),
      });
    }
    if (url.includes("/api/admin/places/coordinates")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ results: coordsResults }),
      });
    }
    return Promise.resolve({ ok: false });
  });
}

describe("importRestaurants", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("パターン1: Place IDあり → DB挿入 + 座標取得", async () => {
    const data: ParsedRestaurant[] = [
      { name: "テスト店A", google_place_id: "ChIJ_AAA" },
    ];

    const { client } = createMockSupabase();
    const mockFetch = createMockFetch([], {
      ChIJ_AAA: { latitude: 35.6762, longitude: 139.7674 },
    });

    const result = await importRestaurants(data, client, mockFetch);

    expect(result.success).toBe(1);
    expect(result.failed).toBe(0);
    expect(result.coordsFetched).toBe(1);
    expect(result.placeIdFound).toBe(0);
    expect(result.placeIdNotFound).toBe(0);

    // search APIは呼ばれない（Place IDが既にある）
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0][0]).toContain("/coordinates");
  });

  it("パターン2: Place IDなし + 名前・住所あり → 自動検索 → 座標取得", async () => {
    const data: ParsedRestaurant[] = [
      { name: "テスト店B", manual_address: "東京都渋谷区" },
    ];

    const { client } = createMockSupabase();
    const mockFetch = createMockFetch(
      [{ name: "テスト店B", place_id: "ChIJ_BBB", latitude: 35.66, longitude: 139.70 }],
      { ChIJ_BBB: { latitude: 35.66, longitude: 139.70 } },
    );

    const result = await importRestaurants(data, client, mockFetch);

    expect(result.success).toBe(1);
    expect(result.placeIdFound).toBe(1);
    expect(result.placeIdNotFound).toBe(0);
    expect(result.coordsFetched).toBe(1);

    // search + coordinates 両方呼ばれる
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toContain("/search");
    expect(mockFetch.mock.calls[1][0]).toContain("/coordinates");
  });

  it("パターン3: Place IDなし + 名前のみ → 自動検索 → 座標取得", async () => {
    const data: ParsedRestaurant[] = [{ name: "テスト店C" }];

    const { client } = createMockSupabase();
    const mockFetch = createMockFetch(
      [{ name: "テスト店C", place_id: "ChIJ_CCC", latitude: 35.67, longitude: 139.76 }],
      { ChIJ_CCC: { latitude: 35.67, longitude: 139.76 } },
    );

    const result = await importRestaurants(data, client, mockFetch);

    expect(result.success).toBe(1);
    expect(result.placeIdFound).toBe(1);
    expect(result.coordsFetched).toBe(1);
  });

  it("混在パターン: Place IDあり + Place IDなし → 全Place IDで座標取得", async () => {
    const data: ParsedRestaurant[] = [
      { name: "テスト店A", google_place_id: "ChIJ_AAA" },
      { name: "テスト店B", manual_address: "東京都渋谷区" },
    ];

    const { client } = createMockSupabase();
    const mockFetch = createMockFetch(
      [{ name: "テスト店B", place_id: "ChIJ_BBB", latitude: 35.66, longitude: 139.70 }],
      {
        ChIJ_AAA: { latitude: 35.6762, longitude: 139.7674 },
        ChIJ_BBB: { latitude: 35.66, longitude: 139.70 },
      },
    );

    const result = await importRestaurants(data, client, mockFetch);

    expect(result.success).toBe(2);
    expect(result.placeIdFound).toBe(1);
    expect(result.coordsFetched).toBe(2);

    // coordinates APIに両方のPlace IDが渡される
    const coordsCall = mockFetch.mock.calls.find((c: string[]) =>
      c[0].includes("/coordinates"),
    );
    const body = JSON.parse(coordsCall![1].body);
    expect(body.place_ids).toContain("ChIJ_AAA");
    expect(body.place_ids).toContain("ChIJ_BBB");
  });

  it("Place ID検索で見つからなかった行のカウント", async () => {
    const data: ParsedRestaurant[] = [
      { name: "存在しない店" },
    ];

    const { client } = createMockSupabase();
    const mockFetch = createMockFetch(
      [{ name: "存在しない店", error: "店舗が見つかりませんでした" }],
      {},
    );

    const result = await importRestaurants(data, client, mockFetch);

    expect(result.success).toBe(1);
    expect(result.placeIdFound).toBe(0);
    expect(result.placeIdNotFound).toBe(1);
    expect(result.coordsFetched).toBe(0);

    // coordinatesは呼ばれない（Place IDがない）
    const coordsCalls = mockFetch.mock.calls.filter((c: string[]) =>
      c[0].includes("/coordinates"),
    );
    expect(coordsCalls).toHaveLength(0);
  });

  it("DB挿入失敗のカウント", async () => {
    const data: ParsedRestaurant[] = [
      { name: "テスト店A", google_place_id: "ChIJ_AAA" },
      { name: "テスト店B", google_place_id: "ChIJ_BBB" },
    ];

    const insertMock = vi
      .fn()
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { message: "duplicate" } });
    const mockSupabase = {
      from: vi.fn().mockReturnValue({ insert: insertMock, update: vi.fn() }),
    };
    const mockFetch = createMockFetch([], {
      ChIJ_AAA: { latitude: 35.67, longitude: 139.76 },
      ChIJ_BBB: { latitude: 35.68, longitude: 139.77 },
    });

    const result = await importRestaurants(data, mockSupabase, mockFetch);

    expect(result.success).toBe(1);
    expect(result.failed).toBe(1);
  });

  it("重複Place IDは統合される", async () => {
    const data: ParsedRestaurant[] = [
      { name: "テスト店A", google_place_id: "ChIJ_SAME" },
      { name: "テスト店B" },
    ];

    const { client } = createMockSupabase();
    const mockFetch = createMockFetch(
      [{ name: "テスト店B", place_id: "ChIJ_SAME" }],
      { ChIJ_SAME: { latitude: 35.67, longitude: 139.76 } },
    );

    const result = await importRestaurants(data, client, mockFetch);

    // 同じPlace IDなのでcoordinatesは1件分
    const coordsCall = mockFetch.mock.calls.find((c: string[]) =>
      c[0].includes("/coordinates"),
    );
    const body = JSON.parse(coordsCall![1].body);
    expect(body.place_ids).toHaveLength(1);
    expect(body.place_ids[0]).toBe("ChIJ_SAME");
    expect(result.coordsFetched).toBe(1);
  });

  it("SNS URL（x_url, tiktok_url）がDBに正しく渡される", async () => {
    const data: ParsedRestaurant[] = [
      {
        name: "テスト店SNS",
        google_place_id: "ChIJ_SNS",
        x_url: "https://x.com/test_sns",
        tiktok_url: "https://tiktok.com/@test_sns",
      },
    ];

    const { client, insertMock } = createMockSupabase();
    const mockFetch = createMockFetch([], {
      ChIJ_SNS: { latitude: 35.67, longitude: 139.76 },
    });

    const result = await importRestaurants(data, client, mockFetch);

    expect(result.success).toBe(1);
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "テスト店SNS",
        x_url: "https://x.com/test_sns",
        tiktok_url: "https://tiktok.com/@test_sns",
      }),
    );
  });
});
