import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import type { CredentialResponse } from "@react-oauth/google";

export type GoogleUser = {
  email: string;
  idToken: string;
};

type AuthContextValue = {
  user: GoogleUser | null;
  login: (credential: CredentialResponse) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Decoded purely for display (showing "signed in as ...") — never trusted for
// authorization. The server re-verifies the raw ID token's signature on every
// /adjust request; this is just reading the same JWT's payload client-side.
function decodeEmail(idToken: string): string {
  try {
    const [, payloadB64] = idToken.split(".");
    const payload = JSON.parse(atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.email === "string" ? payload.email : "";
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

  const login = (credential: CredentialResponse) => {
    const idToken = credential.credential;
    if (!idToken) return;
    setUser({ email: decodeEmail(idToken), idToken });
  };

  const logout = () => setUser(null);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
