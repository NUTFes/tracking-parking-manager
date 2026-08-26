import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getOccupancyColor, useParkingLotAvailability } from "./useParkingLotAvailability";
import type { ParkingLot } from "../api/types";

function lot(overrides: Partial<ParkingLot> = {}): ParkingLot {
  return {
    id: 1,
    name: "テスト駐車場",
    capacity: 10,
    current_count: 0,
    system_count: 0,
    has_device: false,
    x_percent: 50,
    y_percent: 50,
    created_at: "2026-08-15T00:00:00",
    ...overrides,
  };
}

describe("getOccupancyColor", () => {
  it("収容台数が0以下の場合はprimary（未設定扱い）を返すことを確認する", () => {
    expect(getOccupancyColor(lot({ capacity: 0, current_count: 5 }))).toBe("primary");
  });

  it("占有率が80%未満の場合はsuccessを返すことを確認する", () => {
    expect(getOccupancyColor(lot({ capacity: 10, current_count: 7 }))).toBe("success");
  });

  it("占有率が80%以上95%未満の場合はwarningを返すことを確認する", () => {
    expect(getOccupancyColor(lot({ capacity: 10, current_count: 8 }))).toBe("warning");
  });

  it("占有率が95%以上の場合はerrorを返すことを確認する", () => {
    expect(getOccupancyColor(lot({ capacity: 10, current_count: 10 }))).toBe("error");
  });
});

describe("useParkingLotAvailability", () => {
  it("占有率が80%未満の場合はsuccess色になることを確認する", () => {
    const { result } = renderHook(() => useParkingLotAvailability(lot({ capacity: 10, current_count: 7 })));
    expect(result.current.color).toBe("success");
  });

  it("占有率が80%以上95%未満の場合はwarning色になることを確認する", () => {
    const { result } = renderHook(() => useParkingLotAvailability(lot({ capacity: 10, current_count: 8 })));
    expect(result.current.color).toBe("warning");
  });

  it("占有率が95%以上の場合はerror色になることを確認する", () => {
    const { result } = renderHook(() => useParkingLotAvailability(lot({ capacity: 10, current_count: 10 })));
    expect(result.current.color).toBe("error");
  });

  it("収容台数を超えている場合、満車判定と超過台数を正しく計算することを確認する", () => {
    const { result } = renderHook(() => useParkingLotAvailability(lot({ capacity: 10, current_count: 12 })));

    expect(result.current.isFull).toBe(true);
    expect(result.current.overCount).toBe(2);
    expect(result.current.ratio).toBeCloseTo(1.2);
  });

  it("収容台数が0の場合、hasCapacityがfalseになりprimary色にフォールバックすることを確認する", () => {
    const { result } = renderHook(() => useParkingLotAvailability(lot({ capacity: 0, current_count: 5 })));

    expect(result.current.hasCapacity).toBe(false);
    expect(result.current.color).toBe("primary");
    expect(result.current.ratio).toBe(0);
    expect(result.current.isFull).toBe(false);
    expect(result.current.overCount).toBe(0);
  });
});
