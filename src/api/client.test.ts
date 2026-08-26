import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "./client";
import type { ParkingLot } from "./types";

function mockFetchOnce(init: { ok: boolean; status: number; json?: () => Promise<unknown>; text?: () => Promise<string> }) {
  const fetchMock = vi.fn().mockResolvedValue(init as unknown as Response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function lot(overrides: Partial<ParkingLot> = {}): ParkingLot {
  return {
    id: 1,
    name: "テスト駐車場",
    capacity: 10,
    current_count: 3,
    system_count: 3,
    has_device: false,
    x_percent: 50,
    y_percent: 50,
    created_at: "2026-08-15T00:00:00+09:00",
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api.listParkingLots", () => {
  it("駐車場一覧を取得できることを確認する", async () => {
    const lots = [lot()];
    mockFetchOnce({ ok: true, status: 200, json: async () => lots });

    await expect(api.listParkingLots()).resolves.toEqual(lots);
  });
});

describe("api.adjustParkingLot", () => {
  it("正しいURL・メソッド・Authorizationヘッダー・ボディでリクエストすることを確認する", async () => {
    const updated = lot({ current_count: 4 });
    const fetchMock = mockFetchOnce({ ok: true, status: 200, json: async () => updated });

    const result = await api.adjustParkingLot(1, { delta: 1 }, "id-token-abc");

    expect(result).toEqual(updated);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/parking-lots/1/adjust",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer id-token-abc" },
        body: JSON.stringify({ delta: 1 }),
      }),
    );
  });

  it("401エラー時、ApiErrorとしてstatusとメッセージ両方を保持することを確認する", async () => {
    mockFetchOnce({ ok: false, status: 401, text: async () => JSON.stringify({ detail: "invalid Google ID token" }) });

    const error = await api.adjustParkingLot(1, { delta: 1 }, "expired-token").catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect((error as ApiError).message).toBe("invalid Google ID token");
  });

  it("バリデーションエラー配列（detailが配列）を返した場合、msgを' / 'で連結したメッセージにすることを確認する", async () => {
    mockFetchOnce({
      ok: false,
      status: 422,
      text: async () => JSON.stringify({ detail: [{ msg: "delta must not be zero" }] }),
    });

    await expect(api.adjustParkingLot(1, { delta: 0 }, "token")).rejects.toThrow("delta must not be zero");
  });

  it("レスポンスボディがJSONでない場合、ステータスコードを含む汎用メッセージにフォールバックすることを確認する", async () => {
    mockFetchOnce({ ok: false, status: 500, text: async () => "" });

    await expect(api.adjustParkingLot(1, { delta: 1 }, "token")).rejects.toThrow("エラーが発生しました（500）");
  });

  it("detailが配列だが有効なmsgが1件もない場合、生のレスポンスボディにフォールバックすることを確認する", async () => {
    const body = JSON.stringify({ detail: [{}, { msg: "" }] });
    mockFetchOnce({ ok: false, status: 422, text: async () => body });

    await expect(api.adjustParkingLot(1, { delta: 1 }, "token")).rejects.toThrow(body);
  });

  it("detailが文字列でも配列でもない場合、生のレスポンスボディにフォールバックすることを確認する", async () => {
    const body = JSON.stringify({ detail: { code: "internal_error" } });
    mockFetchOnce({ ok: false, status: 500, text: async () => body });

    await expect(api.adjustParkingLot(1, { delta: 1 }, "token")).rejects.toThrow(body);
  });
});
