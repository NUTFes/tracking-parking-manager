import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "./Dashboard";
import { api } from "./api/client";
import { AuthProvider } from "./auth/AuthContext";

afterEach(() => {
  vi.restoreAllMocks();
});

function renderDashboard() {
  return render(
    <AuthProvider>
      <Dashboard />
    </AuthProvider>,
  );
}

describe("Dashboard", () => {
  it("取得に失敗した場合、エラーメッセージをアラート表示することを確認する", async () => {
    vi.spyOn(api, "listParkingLots").mockRejectedValue(new Error("サーバーに接続できません"));

    renderDashboard();

    expect(await screen.findByText("サーバーに接続できません")).toBeInTheDocument();
  });

  it("駐車場が1件も登録されていない場合、その旨のメッセージを表示することを確認する", async () => {
    vi.spyOn(api, "listParkingLots").mockResolvedValue([]);

    renderDashboard();

    expect(await screen.findByText("登録済みの駐車場がありません")).toBeInTheDocument();
  });
});
