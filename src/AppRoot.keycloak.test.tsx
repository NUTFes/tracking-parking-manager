import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoot } from "./AppRoot";
import { api, ApiError } from "./api/client";
import type { ParkingLot } from "./api/types";

// The whole app in Keycloak mode. auth/keycloak.ts (which talks to
// keycloak-js) is replaced; auth/keycloak.test.ts covers it on its own.
const keycloak = vi.hoisted(() => ({
  restore: vi.fn(),
  freshIdToken: vi.fn(),
  onSessionEnd: vi.fn(),
  isLoggedIn: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}));
vi.mock("./auth/keycloak", () => ({ keycloakLogin: keycloak }));

vi.mock("@react-oauth/google", () => ({
  GoogleOAuthProvider: ({ children }: { children: ReactNode }) => <div data-testid="google-provider">{children}</div>,
  GoogleLogin: () => <div>mock-google-login</div>,
}));

const LOT: ParkingLot = {
  id: 1,
  name: "イチョウ通り",
  capacity: 10,
  current_count: 3,
  system_count: 0,
  has_device: false,
  x_percent: 4.8,
  y_percent: 35.5,
  created_at: "2026-08-15T00:00:00",
};

function makeIdToken(email: string): string {
  return `header.${btoa(JSON.stringify({ email }))}.signature`;
}

beforeEach(() => {
  keycloak.restore.mockResolvedValue(null);
  keycloak.isLoggedIn.mockReturnValue(false);
  vi.spyOn(api, "listParkingLots").mockResolvedValue([LOT]);
});

afterEach(() => {
  vi.restoreAllMocks();
  Object.values(keycloak).forEach((fn) => fn.mockReset());
});

async function renderSignedIn() {
  keycloak.restore.mockResolvedValue(makeIdToken("25.m.kitano.nutfes@gmail.com"));
  render(<AppRoot />);
  await screen.findByText("イチョウ通り");
}

describe("共通認証（Keycloak）でのサインイン", () => {
  it("ログイン状態を確認している間は、サインインの画面を出さないことを確認する", () => {
    keycloak.restore.mockReturnValue(new Promise(() => {}));

    render(<AppRoot />);

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "サインイン" })).not.toBeInTheDocument();
  });

  it("未ログインの場合、サインインボタンからKeycloakへ移動し、Googleのボタンは使わないことを確認する", async () => {
    render(<AppRoot />);

    await userEvent.click(await screen.findByRole("button", { name: "サインイン" }));

    expect(keycloak.login).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("mock-google-login")).not.toBeInTheDocument();
    expect(screen.queryByTestId("google-provider")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "別のアカウントを使う" })).not.toBeInTheDocument();
  });

  it("ログイン済みの場合、そのままダッシュボードを表示することを確認する", async () => {
    await renderSignedIn();

    expect(screen.getByText("25.m.kitano.nutfes@gmail.com")).toBeInTheDocument();
  });

  it("NUTFes形式に合わないアカウントの場合、サインインさせず、別のアカウントに切り替えられることを確認する", async () => {
    keycloak.restore.mockResolvedValue(makeIdToken("iinchou.nutfes@gmail.com"));
    keycloak.isLoggedIn.mockReturnValue(true);
    render(<AppRoot />);

    expect(await screen.findByText("このGoogleアカウントではサインインできません")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "別のアカウントを使う" }));

    expect(keycloak.logout).toHaveBeenCalledTimes(1);
  });

  it("Keycloakに届かない場合、その旨を表示し、サインインをやり直せることを確認する", async () => {
    keycloak.restore.mockRejectedValue(new Error("共通認証（Keycloak）でサインインできませんでした"));

    render(<AppRoot />);

    expect(await screen.findByText("共通認証（Keycloak）でサインインできませんでした")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "サインイン" })).toBeInTheDocument();
  });

  it("台数の増減には、最初のトークンではなく、その時点で有効なトークンを使うことを確認する", async () => {
    const adjust = vi.spyOn(api, "adjustParkingLot").mockResolvedValue({ ...LOT, current_count: 4 });
    keycloak.freshIdToken.mockResolvedValue("fresh-id-token");
    await renderSignedIn();

    await userEvent.click(screen.getByRole("button", { name: /増/ }));

    expect(adjust).toHaveBeenCalledWith(1, { delta: 1 }, "fresh-id-token");
  });

  it("トークンを更新できなかった場合（通信エラー）、サインインしたままエラーを表示することを確認する", async () => {
    const adjust = vi.spyOn(api, "adjustParkingLot");
    keycloak.freshIdToken.mockRejectedValue(new Error("共通認証（Keycloak）に接続できませんでした"));
    await renderSignedIn();

    await userEvent.click(screen.getByRole("button", { name: /増/ }));

    expect(await screen.findByText("共通認証（Keycloak）に接続できませんでした")).toBeInTheDocument();
    expect(screen.getByText("25.m.kitano.nutfes@gmail.com")).toBeInTheDocument();
    expect(adjust).not.toHaveBeenCalled();
  });

  it("Keycloakのセッションが終わった場合、サインアウトして理由を表示することを確認する（Keycloakのログアウトは呼ばない）", async () => {
    await renderSignedIn();
    const sessionEnded = keycloak.onSessionEnd.mock.calls[0][0] as () => void;

    act(() => sessionEnded());

    expect(
      await screen.findByText("サインインの有効期限が切れました。もう一度サインインしてください"),
    ).toBeInTheDocument();
    expect(keycloak.logout).not.toHaveBeenCalled();
  });

  it("APIがトークンを拒否した場合（401）も同じ扱いになることを確認する", async () => {
    vi.spyOn(api, "adjustParkingLot").mockRejectedValue(new ApiError("invalid Keycloak ID token", 401));
    keycloak.freshIdToken.mockResolvedValue("fresh-id-token");
    await renderSignedIn();

    await userEvent.click(screen.getByRole("button", { name: /増/ }));

    expect(
      await screen.findByText("サインインの有効期限が切れました。もう一度サインインしてください"),
    ).toBeInTheDocument();
    expect(keycloak.logout).not.toHaveBeenCalled();
  });

  it("サインアウトを押すと、Keycloakからもログアウトすることを確認する", async () => {
    await renderSignedIn();

    await userEvent.click(screen.getByRole("button", { name: "サインアウト" }));

    expect(keycloak.logout).toHaveBeenCalledTimes(1);
  });
});
