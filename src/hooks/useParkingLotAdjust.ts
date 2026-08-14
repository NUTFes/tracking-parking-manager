import { useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export function useParkingLotAdjust(lotId: number, onAdjusted: () => void) {
  const { user } = useAuth();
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
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  };

  return { canAdjust: !!user, pending, error, adjust };
}
