import { useState } from "react";
import { api, ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export function useParkingLotAdjust(lotId: number, onAdjusted: () => void) {
  const { user, logout } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const adjust = async (delta: number) => {
    if (!user) return;
    setPending(true);
    setError(null);
    try {
      await api.adjustParkingLot(lotId, { delta }, user.idToken);
      onAdjusted();
    } catch (err) {
      // The Google ID token is captured once at sign-in and reused for every
      // adjust call (see AuthContext) — it can expire mid-session. Sign the
      // user out so the login screen comes back instead of every click
      // failing with the same stale-token error. The message goes through
      // AuthContext (shown on the login screen), not local state — this
      // component unmounts as soon as logout() clears `user`.
      if (err instanceof ApiError && err.status === 401) {
        logout("サインインの有効期限が切れました。もう一度サインインしてください");
      } else {
        setError((err as Error).message);
      }
    } finally {
      setPending(false);
    }
  };

  return { canAdjust: !!user, pending, error, adjust };
}
