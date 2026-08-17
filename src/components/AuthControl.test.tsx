import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { describe, expect, it } from "vitest";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import { AuthControl } from "./AuthControl";

function makeIdToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

function AutoLogin({ email }: { email: string }) {
  const { login } = useAuth();
  useEffect(() => {
    login({ credential: makeIdToken({ email }) });
    // Intentionally run once on mount only — `login` isn't memoized in
    // AuthProvider, so including it here would re-fire on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email]);
  return null;
}

describe("AuthControl", () => {
  it("未サインイン時は何も描画しないことを確認する", () => {
    render(
      <AuthProvider>
        <AuthControl />
      </AuthProvider>,
    );

    expect(screen.queryByText("サインアウト")).not.toBeInTheDocument();
  });

  it("サインイン済みの場合、メールアドレスとサインアウトボタンを表示することを確認する", async () => {
    render(
      <AuthProvider>
        <AutoLogin email="25.m.kitano.nutfes@gmail.com" />
        <AuthControl />
      </AuthProvider>,
    );

    expect(await screen.findByText("25.m.kitano.nutfes@gmail.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "サインアウト" })).toBeInTheDocument();
  });

  it("サインアウトボタンを押すとサインアウトし、表示が消えることを確認する", async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AutoLogin email="25.m.kitano.nutfes@gmail.com" />
        <AuthControl />
      </AuthProvider>,
    );
    await screen.findByRole("button", { name: "サインアウト" });

    await user.click(screen.getByRole("button", { name: "サインアウト" }));

    await waitFor(() => expect(screen.queryByText("サインアウト")).not.toBeInTheDocument());
  });
});
