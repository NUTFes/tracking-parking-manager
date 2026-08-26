import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CredentialResponse } from "@react-oauth/google";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import { api, ApiError } from "../api/client";
import { useParkingLotAdjust } from "./useParkingLotAdjust";
import type { ParkingLot } from "../api/types";

function makeIdToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

const VALID_CREDENTIAL: CredentialResponse = { credential: makeIdToken({ email: "25.m.kitano.nutfes@gmail.com" }) };

function lot(overrides: Partial<ParkingLot> = {}): ParkingLot {
  return {
    id: 1,
    name: "テスト駐車場",
    capacity: 10,
    current_count: 4,
    system_count: 0,
    has_device: false,
    x_percent: 50,
    y_percent: 50,
    created_at: "2026-08-15T00:00:00",
    ...overrides,
  };
}

function renderAdjust(onAdjusted = vi.fn()) {
  return renderHook(
    () => {
      const auth = useAuth();
      const adjust = useParkingLotAdjust(1, onAdjusted);
      return { auth, adjust };
    },
    { wrapper: AuthProvider },
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useParkingLotAdjust", () => {
  it("未サインイン状態ではcanAdjustがfalseになり、adjust()を呼んでもAPIを呼び出さないことを確認する", async () => {
    const spy = vi.spyOn(api, "adjustParkingLot");
    const { result } = renderAdjust();

    expect(result.current.adjust.canAdjust).toBe(false);

    await act(async () => {
      await result.current.adjust.adjust(1);
    });

    expect(spy).not.toHaveBeenCalled();
  });

  it("サインイン済みでadjustが成功すると、onAdjustedコールバックが呼ばれエラーは出ないことを確認する", async () => {
    const onAdjusted = vi.fn();
    vi.spyOn(api, "adjustParkingLot").mockResolvedValue(lot());
    const { result } = renderAdjust(onAdjusted);
    act(() => {
      result.current.auth.login(VALID_CREDENTIAL);
    });
    expect(result.current.adjust.canAdjust).toBe(true);

    await act(async () => {
      await result.current.adjust.adjust(1);
    });

    expect(onAdjusted).toHaveBeenCalledTimes(1);
    expect(result.current.adjust.error).toBeNull();
  });

  it("サインイン済みユーザーのidTokenを使ってAPIを呼び出すことを確認する", async () => {
    const spy = vi.spyOn(api, "adjustParkingLot").mockResolvedValue(lot());
    const { result } = renderAdjust();
    act(() => {
      result.current.auth.login(VALID_CREDENTIAL);
    });

    await act(async () => {
      await result.current.adjust.adjust(-1);
    });

    expect(spy).toHaveBeenCalledWith(1, { delta: -1 }, VALID_CREDENTIAL.credential);
  });

  it("Google IDトークンの期限切れ（401）の場合、自動的にサインアウトし、AuthContext側に再サインインを促すメッセージがセットされることを確認する", async () => {
    vi.spyOn(api, "adjustParkingLot").mockRejectedValue(new ApiError("invalid Google ID token", 401));
    const { result } = renderAdjust();
    act(() => {
      result.current.auth.login(VALID_CREDENTIAL);
    });
    expect(result.current.auth.user).not.toBeNull();

    await act(async () => {
      await result.current.adjust.adjust(1);
    });

    expect(result.current.auth.user).toBeNull();
    expect(result.current.auth.error).toBe("サインインの有効期限が切れました。もう一度サインインしてください");
  });

  it("401以外のエラーの場合はサインアウトさせず、フック自身のerrorにメッセージをセットすることを確認する", async () => {
    vi.spyOn(api, "adjustParkingLot").mockRejectedValue(new ApiError("parking lot not found", 404));
    const { result } = renderAdjust();
    act(() => {
      result.current.auth.login(VALID_CREDENTIAL);
    });

    await act(async () => {
      await result.current.adjust.adjust(1);
    });

    expect(result.current.auth.user).not.toBeNull();
    expect(result.current.adjust.error).toBe("parking lot not found");
  });
});
