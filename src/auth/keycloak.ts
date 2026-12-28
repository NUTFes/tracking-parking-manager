import Keycloak from "keycloak-js";
import type { KeycloakLoginOptions } from "keycloak-js";

// Sign-in through the NUTMEG common auth platform (Keycloak). Only used when
// VITE_KC_PUBLIC_URL is set at build time — without it the app keeps using
// Google Sign-In. The API must be switched at the same time (KC_PUBLIC_URL).
const KC_PUBLIC_URL = import.meta.env.VITE_KC_PUBLIC_URL;
const REALM = "nutfes";
const CLIENT_ID = "trapa-manager";

// Keycloak only redirects to URLs registered for this client, compared
// exactly: this one and silent-check-sso.html next to it.
const APP_URL = `${window.location.origin}/`;

// keycloak-js can wait forever for the hidden iframe's answer (e.g. when its
// URL isn't registered), which would leave the app stuck loading.
const RESTORE_TIMEOUT_MS = 15_000;

// Tokens last 5 minutes. Renew one with less than this left, so that it can't
// expire on its way to the API.
const MIN_VALIDITY_SECONDS = 30;

// Keycloak passes this on to Google, which then shows its account chooser.
// Without it, a browser with a single Google account goes straight through, so
// nobody could switch to another one. A standard OpenID Connect value that
// keycloak-js's types don't list.
const SELECT_ACCOUNT = "select_account" as string as KeycloakLoginOptions["prompt"];

function createKeycloakLogin(url: string) {
  const keycloak = new Keycloak({ url, realm: REALM, clientId: CLIENT_ID });
  let restoring: Promise<string | null> | null = null;

  async function restoreOnce(): Promise<string | null> {
    let timer: number | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error("timeout")), RESTORE_TIMEOUT_MS);
    });
    try {
      const init = keycloak.init({
        onLoad: "check-sso",
        silentCheckSsoRedirectUri: `${APP_URL}silent-check-sso.html`,
        redirectUri: APP_URL,
        // Logging out elsewhere is noticed at the next renewal instead of by
        // polling a Keycloak cookie, which browsers may block.
        checkLoginIframe: false,
      });
      await Promise.race([init, timeout]);
      return keycloak.idToken ?? null;
    } catch {
      throw new Error("共通認証（Keycloak）でサインインできませんでした。時間をおいてもう一度お試しください");
    } finally {
      window.clearTimeout(timer);
    }
  }

  return {
    // On page load: finishes the sign-in Keycloak just redirected back from,
    // or picks up an existing one (single sign-on). Resolves to the ID token,
    // or null if nobody is signed in. Runs once however often it's called —
    // keycloak-js can't be initialized twice, and StrictMode runs effects twice.
    restore: () => (restoring ??= restoreOnce()),

    // An ID token that is still valid when it reaches the API. Tokens are only
    // ever kept in memory, inside keycloak-js.
    freshIdToken: async (): Promise<string> => {
      try {
        await keycloak.updateToken(MIN_VALIDITY_SECONDS);
      } catch {
        throw new Error("共通認証（Keycloak）に接続できませんでした。時間をおいてもう一度お試しください");
      }
      return keycloak.idToken as string; // there whenever a renewal succeeded
    },

    // Called when Keycloak refuses to renew: signed out elsewhere, account
    // disabled, or the session ran out. Not called if it can't be reached.
    onSessionEnd: (callback: () => void) => {
      keycloak.onAuthLogout = callback;
    },

    isLoggedIn: () => keycloak.authenticated,
    login: () => keycloak.login({ redirectUri: APP_URL, prompt: SELECT_ACCOUNT }),
    // Ends the Keycloak session too, i.e. signs out of every NUTFes product.
    logout: () => keycloak.logout({ redirectUri: APP_URL }),
  };
}

export type KeycloakLogin = ReturnType<typeof createKeycloakLogin>;

export const keycloakLogin = KC_PUBLIC_URL ? createKeycloakLogin(KC_PUBLIC_URL) : null;
