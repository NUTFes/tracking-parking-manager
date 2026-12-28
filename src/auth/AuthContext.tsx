import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { CredentialResponse } from "@react-oauth/google";
import { keycloakLogin } from "./keycloak";

export type GoogleUser = {
  email: string;
  idToken: string;
};

type AuthContextValue = {
  user: GoogleUser | null;
  error: string | null;
  // Keycloak only: still finding out whether someone is already signed in.
  isBootstrapping: boolean;
  login: (credential: CredentialResponse) => void;
  // `reason`, if given, is shown on the login screen the user is returned to
  // (e.g. "your session expired, please sign in again").
  logout: (reason?: string) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const SESSION_EXPIRED_MESSAGE = "サインインの有効期限が切れました。もう一度サインインしてください";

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
  // stateless (no AT/RT pair issued, unlike admin-web). With Keycloak, a
  // reload picks the sign-in up again from the Keycloak session instead.
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(keycloakLogin !== null);

  const signIn = (idToken: string) => {
    const email = decodeEmail(idToken);
    if (!NUTFES_EMAIL_PATTERN.test(email)) {
      setUser(null);
      setError("このGoogleアカウントではサインインできません");
      return;
    }
    setError(null);
    setUser({ email, idToken });
  };

  const login = (credential: CredentialResponse) => {
    if (!credential.credential) {
      setError("Googleからの応答が不正です");
      return;
    }
    signIn(credential.credential);
  };

  const logout = (reason?: string) => {
    setUser(null);
    setError(reason ?? null);
    // Only when the person asked for it (no reason given): this ends their
    // Keycloak session as well, not just this app's sign-in.
    if (reason === undefined) keycloakLogin?.logout();
  };

  useEffect(() => {
    if (!keycloakLogin) return;
    keycloakLogin.onSessionEnd(() => logout(SESSION_EXPIRED_MESSAGE));
    keycloakLogin
      .restore()
      .then((idToken) => {
        if (idToken) signIn(idToken);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setIsBootstrapping(false));
  }, []);

  return (
    <AuthContext.Provider value={{ user, error, isBootstrapping, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
