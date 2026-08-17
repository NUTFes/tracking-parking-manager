import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CredentialResponse } from "@react-oauth/google";
import { AuthProvider } from "./AuthContext";
import { LoginForm } from "./LoginForm";

// @react-oauth/google renders a real Google-hosted iframe widget — nothing
// jsdom can meaningfully render or that a test should depend on. Replace it
// with plain buttons that trigger the same onSuccess/onError callbacks
// LoginForm wires up, so we can test LoginForm's own logic in isolation.
vi.mock("@react-oauth/google", () => ({
  GoogleLogin: ({
    onSuccess,
    onError,
  }: {
    onSuccess: (credential: CredentialResponse) => void;
    onError: () => void;
  }) => (
    <div>
      <button onClick={() => onSuccess({ credential: makeIdToken({ email: "25.m.kitano.nutfes@gmail.com" }) })}>
        mock-google-success
      </button>
      <button onClick={() => onSuccess({ credential: makeIdToken({ email: "not-nutfes@gmail.com" }) })}>
        mock-google-success-invalid-email
      </button>
      <button onClick={onError}>mock-google-error</button>
    </div>
  ),
}));

function makeIdToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

function renderLoginForm() {
  return render(
    <AuthProvider>
      <LoginForm />
    </AuthProvider>,
  );
}

describe("LoginForm", () => {
  it("案内文とタイトルを表示し、初期状態ではエラーを表示しないことを確認する", () => {
    renderLoginForm();

    expect(screen.getByText("Tracking-Parking 駐車場管理者")).toBeInTheDocument();
    expect(screen.getByText("実行委員のGoogleアカウントでサインインしてください")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("NUTFes形式のアカウントでのサインインに成功した場合、エラーを表示しないことを確認する", async () => {
    const user = userEvent.setup();
    renderLoginForm();

    await user.click(screen.getByText("mock-google-success"));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("NUTFes形式に合致しないアカウントの場合、エラーメッセージを表示することを確認する", async () => {
    const user = userEvent.setup();
    renderLoginForm();

    await user.click(screen.getByText("mock-google-success-invalid-email"));

    expect(await screen.findByText("このGoogleアカウントではサインインできません")).toBeInTheDocument();
  });

  it("Googleサインイン自体が失敗した場合（ポップアップブロック等）、専用のエラーメッセージを表示することを確認する", async () => {
    const user = userEvent.setup();
    renderLoginForm();

    await user.click(screen.getByText("mock-google-error"));

    expect(await screen.findByText("Googleサインインに失敗しました")).toBeInTheDocument();
  });

  it("Googleサインイン失敗後に改めてサインインに成功した場合、前回のエラーメッセージが消えることを確認する", async () => {
    const user = userEvent.setup();
    renderLoginForm();
    await user.click(screen.getByText("mock-google-error"));
    expect(await screen.findByText("Googleサインインに失敗しました")).toBeInTheDocument();

    await user.click(screen.getByText("mock-google-success"));

    expect(screen.queryByText("Googleサインインに失敗しました")).not.toBeInTheDocument();
  });
});
