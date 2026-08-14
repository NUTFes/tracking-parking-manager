import type { ParkingLot } from "../api/types";

type AvailabilityColor = "error" | "warning" | "success" | "primary";

function colorForRatio(ratio: number): AvailabilityColor {
  if (ratio <= 0.05) return "error";
  if (ratio <= 0.2) return "warning";
  return "success";
}

export function useParkingLotAvailability(lot: ParkingLot) {
  const hasCapacity = lot.capacity > 0;
  const available = hasCapacity ? Math.max(0, lot.capacity - lot.current_count) : null;
  const ratio = hasCapacity ? available! / lot.capacity : 0;
  const color: AvailabilityColor = hasCapacity ? colorForRatio(ratio) : "primary";
  const isFull = hasCapacity && available === 0;

  return { hasCapacity, available, ratio, color, isFull };
}
