import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "../api/client";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import { ParkingLotTile } from "./ParkingLotTile";
import type { ParkingLot } from "../api/types";

function makeIdToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

function AutoLogin() {
  const { login } = useAuth();
  useEffect(() => {
    login({ credential: makeIdToken({ email: "25.m.kitano.nutfes@gmail.com" }) });
    // Run once on mount only: `login` isn't memoized in AuthProvider, so it's
    // a new function reference after every state update it causes — putting
    // it in the deps array would re-fire this effect on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function lot(overrides: Partial<ParkingLot> = {}): ParkingLot {
  return {
    id: 1,
    name: "イチョウ通り",
    capacity: 10,
    current_count: 3,
    system_count: 0,
    has_device: false,
    x_percent: 50,
    y_percent: 50,
    created_at: "2026-08-15T00:00:00",
    ...overrides,
  };
}

function renderTile(props: Partial<{ lot: ParkingLot; onAdjusted: () => void; signedIn: boolean }> = {}) {
  const onAdjusted = props.onAdjusted ?? vi.fn();
  return {
    onAdjusted,
    ...render(
      <AuthProvider>
        {props.signedIn !== false && <AutoLogin />}
        <ParkingLotTile lot={props.lot ?? lot()} onAdjusted={onAdjusted} />
      </AuthProvider>,
    ),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ParkingLotTile", () => {
  it("駐車場名と現在の台数/収容台数を表示することを確認する", () => {
    renderTile({ lot: lot({ name: "イチョウ通り", current_count: 3, capacity: 10 }), signedIn: false });

    expect(screen.getByText("イチョウ通り")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("/ 10")).toBeInTheDocument();
  });

  it("サインインしていない場合、増減ボタンを表示しないことを確認する", () => {
    renderTile({ signedIn: false });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("サインイン済みの場合、増減ボタンを表示することを確認する", async () => {
    renderTile({ lot: lot({ name: "イチョウ通り" }) });

    expect(await screen.findByRole("button", { name: "イチョウ通りを1台増やす" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "イチョウ通りを1台減らす" })).toBeInTheDocument();
  });

  it("増やすボタンを押すとAPIが+1で呼ばれ、成功後にonAdjustedが呼ばれることを確認する", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(api, "adjustParkingLot").mockResolvedValue(lot({ current_count: 4 }));
    const { onAdjusted } = renderTile({ lot: lot({ name: "イチョウ通り" }) });

    await user.click(await screen.findByRole("button", { name: "イチョウ通りを1台増やす" }));

    await waitFor(() => expect(onAdjusted).toHaveBeenCalledTimes(1));
    expect(spy).toHaveBeenCalledWith(1, { delta: 1 }, expect.any(String));
  });

  it("減らすボタンを押すとAPIが-1で呼ばれることを確認する", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(api, "adjustParkingLot").mockResolvedValue(lot({ current_count: 2 }));
    renderTile({ lot: lot({ name: "イチョウ通り" }) });

    await user.click(await screen.findByRole("button", { name: "イチョウ通りを1台減らす" }));

    await waitFor(() => expect(spy).toHaveBeenCalledWith(1, { delta: -1 }, expect.any(String)));
  });

  it("hasDeviceがtrueの場合、システム集計の台数も表示することを確認する", () => {
    renderTile({ lot: lot({ has_device: true, system_count: 7 }), signedIn: false });

    expect(screen.getByText("システム集計: 7 台")).toBeInTheDocument();
  });

  it("hasDeviceがfalseの場合、システム集計を表示しないことを確認する", () => {
    renderTile({ lot: lot({ has_device: false, system_count: 7 }), signedIn: false });

    expect(screen.queryByText(/システム集計/)).not.toBeInTheDocument();
  });

  it("調整に失敗した場合、エラーメッセージをアラート表示することを確認する", async () => {
    const user = userEvent.setup();
    vi.spyOn(api, "adjustParkingLot").mockRejectedValue(new ApiError("parking lot not found", 404));
    renderTile({ lot: lot({ name: "イチョウ通り" }) });

    await user.click(await screen.findByRole("button", { name: "イチョウ通りを1台増やす" }));

    expect(await screen.findByText("parking lot not found")).toBeInTheDocument();
  });

  it("満車ちょうどの場合、超過台数なしの「満車」チップを表示することを確認する", () => {
    renderTile({ lot: lot({ current_count: 10, capacity: 10 }), signedIn: false });

    expect(screen.getByText("満車")).toBeInTheDocument();
    expect(screen.queryByText(/満車＋/)).not.toBeInTheDocument();
  });

  it("収容台数を超えている場合、「満車＋N」チップを表示することを確認する", () => {
    renderTile({ lot: lot({ current_count: 12, capacity: 10 }), signedIn: false });

    expect(screen.getByText("満車＋2")).toBeInTheDocument();
  });

  it("収容台数が0の場合、割合表示ではなく「台 駐車中」の簡易表示になることを確認する", () => {
    renderTile({ lot: lot({ current_count: 5, capacity: 0 }), signedIn: false });

    expect(screen.getByText("台 駐車中")).toBeInTheDocument();
  });
});
