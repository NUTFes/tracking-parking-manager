import { render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CredentialResponse } from "@react-oauth/google";
import App from "./App";
import { api } from "./api/client";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import type { ParkingLot } from "./api/types";

// See auth/LoginForm.test.tsx for why GoogleLogin is stubbed out.
vi.mock("@react-oauth/google", () => ({
  GoogleLogin: () => <div>mock-google-login</div>,
}));

function makeIdToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

function AutoLogin() {
  const { login } = useAuth();
  useEffect(() => {
    login({ credential: makeIdToken({ email: "25.m.kitano.nutfes@gmail.com" }) } as CredentialResponse);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("App", () => {
  it("未サインインの場合、ログインフォームを表示することを確認する", () => {
    render(
      <AuthProvider>
        <App />
      </AuthProvider>,
    );

    expect(screen.getByText("Tracking-Parking 駐車場管理者")).toBeInTheDocument();
    expect(screen.getByText("mock-google-login")).toBeInTheDocument();
  });

  it("サインイン済みの場合、ダッシュボード（駐車場一覧）を表示することを確認する", async () => {
    const lots: ParkingLot[] = [
      {
        id: 1,
        name: "イチョウ通り",
        capacity: 10,
        current_count: 3,
        system_count: 0,
        has_device: false,
        x_percent: 4.8,
        y_percent: 35.5,
        created_at: "2026-08-15T00:00:00",
      },
    ];
    vi.spyOn(api, "listParkingLots").mockResolvedValue(lots);

    render(
      <AuthProvider>
        <AutoLogin />
        <App />
      </AuthProvider>,
    );

    expect(await screen.findByText("イチョウ通り")).toBeInTheDocument();
  });
});
