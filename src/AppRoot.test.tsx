import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppRoot } from "./AppRoot";

vi.mock("@react-oauth/google", () => ({
  GoogleOAuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  GoogleLogin: () => <div>mock-google-login</div>,
}));

describe("AppRoot", () => {
  it("未サインイン状態でも異常なく描画できることを確認する", () => {
    render(<AppRoot />);

    expect(screen.getByText("Tracking-Parking 駐車場管理者")).toBeInTheDocument();
  });

  it("OSがダークモード設定の場合でも異常なく描画できることを確認する", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: true,
      media: "(prefers-color-scheme: dark)",
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    } as unknown as MediaQueryList);

    render(<AppRoot />);

    expect(screen.getByText("Tracking-Parking 駐車場管理者")).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
