import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { CredentialResponse } from "@react-oauth/google";
import { AuthProvider, useAuth } from "./AuthContext";

function makeIdToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

describe("AuthContext", () => {
  it("useAuthはAuthProviderの外で使うとエラーを投げることを確認する", () => {
    expect(() => renderHook(() => useAuth())).toThrow("useAuth must be used within AuthProvider");
  });

  it("NUTFes形式のメールアドレスでログインすると、小文字化されたメールとidTokenでuserがセットされることを確認する", () => {
    const { result } = renderAuth();
    const credential: CredentialResponse = { credential: makeIdToken({ email: "25.M.Kitano.nutfes@gmail.com" }) };

    act(() => {
      result.current.login(credential);
    });

    expect(result.current.user).toEqual({ email: "25.m.kitano.nutfes@gmail.com", idToken: credential.credential });
    expect(result.current.error).toBeNull();
  });

  it("NUTFes形式に合致しないメールアドレスの場合、userはnullのままerrorがセットされることを確認する", () => {
    const { result } = renderAuth();
    const credential: CredentialResponse = { credential: makeIdToken({ email: "someone@example.com" }) };

    act(() => {
      result.current.login(credential);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.error).toBe("このGoogleアカウントではサインインできません");
  });

  it("Googleからcredentialが返らなかった場合、専用のエラーメッセージがセットされることを確認する", () => {
    const { result } = renderAuth();

    act(() => {
      result.current.login({});
    });

    expect(result.current.error).toBe("Googleからの応答が不正です");
    expect(result.current.user).toBeNull();
  });

  it("idTokenのペイロードにemailが含まれない場合もエラーになることを確認する", () => {
    const { result } = renderAuth();
    const credential: CredentialResponse = { credential: makeIdToken({ sub: "12345" }) };

    act(() => {
      result.current.login(credential);
    });

    expect(result.current.error).toBe("このGoogleアカウントではサインインできません");
    expect(result.current.user).toBeNull();
  });

  it("idTokenがJWTとして解釈できない不正な形式の場合もエラーになることを確認する", () => {
    const { result } = renderAuth();

    act(() => {
      result.current.login({ credential: "not-a-jwt" });
    });

    expect(result.current.error).toBe("このGoogleアカウントではサインインできません");
    expect(result.current.user).toBeNull();
  });

  it("logout()はuserをクリアし、理由を渡さない場合はerrorもクリアすることを確認する", () => {
    const { result } = renderAuth();
    act(() => {
      result.current.login({ credential: makeIdToken({ email: "25.m.kitano.nutfes@gmail.com" }) });
    });
    expect(result.current.user).not.toBeNull();

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("logout(reason)を呼ぶと、reasonがそのままerrorにセットされることを確認する（セッション切れ時にログイン画面へ理由を引き継ぐ用途）", () => {
    const { result } = renderAuth();

    act(() => {
      result.current.logout("セッションの有効期限が切れました");
    });

    expect(result.current.error).toBe("セッションの有効期限が切れました");
  });
});
