import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import type { CredentialResponse } from "@react-oauth/google";

export type GoogleUser = {
  email: string;
  idToken: string;
};

type AuthContextValue = {
  user: GoogleUser | null;
  error: string | null;
  login: (credential: CredentialResponse) => void;
  // `reason`, if given, is shown on the login screen the user is returned to
  // (e.g. "your session expired, please sign in again").
  logout: (reason?: string) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Same format the server enforces (services/api/app/google_auth.py). Checking
// it here too is purely a UX shortcut — it lets us reject a non-NUTFes
// account immediately after Google sign-in instead of silently showing the
// adjust controls and only failing once the user actually tries to use them.
// The server re-verifies on every real request regardless; this check carries
// no security weight on its own.
const NUTFES_EMAIL_PATTERN = /^\d{2}\.[a-z]+\.[a-z]+\.nutfes@gmail\.com$/;

// Decoded purely for display/format-checking — never trusted for
// authorization. The server re-verifies the raw ID token's signature on every
// /adjust request; this is just reading the same JWT's payload client-side.
function decodeEmail(idToken: string): string {
  try {
    const [, payloadB64] = idToken.split(".");
    const payload = JSON.parse(atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  } catch {
    return "";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // In-memory only, no session of ours: there's nothing to persist across a
  // reload — the user just signs in with Google again if they want to adjust
  // a count. See services/api README's "一般ユーザー認証" for why this is
  // stateless (no AT/RT pair issued, unlike admin-web).
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const login = (credential: CredentialResponse) => {
    const idToken = credential.credential;
    if (!idToken) {
      setError("Googleからの応答が不正です");
      return;
    }
    const email = decodeEmail(idToken);
    if (!NUTFES_EMAIL_PATTERN.test(email)) {
      setUser(null);
      setError("このGoogleアカウントではサインインできません");
      return;
    }
    setError(null);
    setUser({ email, idToken });
  };

  const logout = (reason?: string) => {
    setUser(null);
    setError(reason ?? null);
  };

  return <AuthContext.Provider value={{ user, error, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
